import * as N from './nlu.js';
import { t, STR, lbl, month, LANGS } from './i18n.js';

const $ = s => document.querySelector(s);
const frame = $('#portal');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const BCP = { hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN', en: 'en-IN' };
const NOISE_RMS = 0.05; // ponytail: one fixed threshold; calibrate per device if it false-alarms
const S = { vadOn: true, floor: 0.01, numeric: false, turn: null, lang: 'hi', locked: false, slow: false, chunk: false, noiseSim: false, mic: 'idle', busy: false, denied: false, queued: null, inbox: [] };
class Cancel extends Error {}
const BACK = { back: true };

// ---------- UI ----------
const L = k => lbl(k, S.lang);
function setMic(m) { S.mic = m; $('#mic').dataset.state = m; }
const caption = s => { $('#caption').textContent = s; };
const heard = s => { $('#heard').textContent = s ? '🗣 ' + s : ''; };
const btn = (attrs, html, cls = '') => `<button class="${cls}" ${Object.entries(attrs).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>${html}</button>`;
const panel = html => { $('#panel').innerHTML = html; };
const panelClear = () => panel('');
const panelTiles = () => panel(`<div class="tiles">
  ${btn({ task: 'kisan' }, `<span class="art">🌾💰</span><span>${L('kisan')}</span>`, 'tile')}
  ${btn({ task: 'pension' }, `<span class="art">👵📝</span><span>${L('pension')}</span>`, 'tile')}</div>`);
const panelYesNo = () => panel(`<div class="yn">${btn({ yes: 1 }, '✓', 'yes')}${btn({ no: 1 }, '✗', 'no')}</div>`);
const panelChoices = list => panel(`<div class="choices">${list.map(o => btn({ choice: o.v }, o.label)).join('')}</div>`);
let pad = '';
const panelKeypad = (top = '') => {
  pad = '';
  panel(`${top}<div class="pad-out" id="padOut"></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => btn({ key: k }, k)).join('')}</div>`);
};
function showReceipt(text) {
  const r = $('#receipt');
  r.hidden = false;
  r.querySelector('pre').textContent = text;
  const a = r.querySelector('a');
  a.href = 'https://wa.me/?text=' + encodeURIComponent(text);
  a.textContent = '🟢 ' + L('whatsapp');
  return a.href;
}
const panelLangs = () => panel(`<div class="choices langs">${Object.entries(LANGS).map(([k, n]) => btn({ setlang: k }, n, k === S.lang ? 'on' : '')).join('')}</div>`);
function renderLang() {
  document.documentElement.lang = S.lang;
  $('#langBtn').textContent = '🌐 ' + LANGS[S.lang];
  if ($('#profiles') && !$('#profiles').hidden) renderProfiles();
  if ($('.tiles')) panelTiles();
  if (!S.busy) caption(t('homeCap', S.lang));
}

$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.task) { if (!deliver({ choice: d.task }) && !S.busy) start(null, d.task); return; }
  if (d.setlang) {
    S.lang = d.setlang; S.locked = true;
    if (beforeLangs != null) { panel(beforeLangs); beforeLangs = null; }
    renderLang();
    if (!deliver({ cmd: 'langpick' }) && !S.busy) panelTiles();
    return;
  }
  if (d.forgetp != null) return forgetProfile(+d.forgetp);
  if (d.yes) return deliver({ yes: true });
  if (d.no) return deliver({ no: true });
  if (d.choice) return deliver({ choice: d.choice });
  if (d.key) {
    if (d.key === '⌫') pad = pad.slice(0, -1);
    else if (d.key === '✓') { if (pad) deliver({ keys: pad }); return; }
    else pad += d.key;
    $('#padOut').textContent = pad;
  }
});
let beforeLangs = null;
$('#langBtn').onclick = () => {
  if ($('.langs')) { panel(beforeLangs ?? ''); beforeLangs = null; return; }
  beforeLangs = $('#panel').innerHTML;
  panelLangs();
};

// ---------- speaking ----------
let speakTok = null;
const keep = [];
function speak(text) {
  return new Promise(res => {
    const tok = speakTok = { done: false };
    const rate = S.slow ? 0.75 : 0.9;
    const finish = () => { if (!tok.done) { tok.done = true; clearTimeout(tok.timer); stopVad(); res(); } };
    tok.finish = finish;
    if (!window.speechSynthesis || !text.trim()) return finish();
    if (speechSynthesis.speaking) speechSynthesis.cancel();
    const parts = text.match(/[^।.?!\n]+[।.?!]?/g) || [text];
    const voices = speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.replace('_', '-') === BCP[S.lang]) || voices.find(v => v.lang.startsWith(S.lang));
    let i = 0;
    const next = () => {
      if (tok.done) return;
      if (i >= parts.length) return finish();
      const u = new SpeechSynthesisUtterance(parts[i++].trim());
      u.lang = BCP[S.lang]; u.rate = rate;
      if (voice) u.voice = voice;
      u.onend = u.onerror = next;
      if (i === 1) u.onstart = () => markTurn('speak');
      keep.push(u); if (keep.length > 20) keep.shift(); // Chrome drops onend if the utterance is GC'd
      speechSynthesis.speak(u);
    };
    tok.timer = setTimeout(finish, 4000 + text.length * 180 / rate); // onend sometimes never fires
    next();
    startVad(tok);
  });
}
function bargeIn() { window.speechSynthesis?.cancel(); speakTok?.finish(); }

// Voice barge-in: while BolKaro talks, watch the mic (echo-cancelled). Sustained speech louder than
// the echo baseline stops the voice at once, and listening starts immediately.
let vad = null;
async function startVad(tok) {
  if (!S.vadOn || S.denied || !SR || !navigator.mediaDevices) return;
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (tok.done) { st.getTracks().forEach(x => x.stop()); return; }
    const ac = new AudioContext(), an = ac.createAnalyser();
    ac.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(an.fftSize), t0 = performance.now();
    let echo = 0, hot = 0;
    stopVad();
    vad = { st, ac, timer: setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length);
      if (performance.now() - t0 < 350) { echo = Math.max(echo, rms); return; } // learn how loud our own voice leaks back
      hot = rms > Math.max(0.05, echo * 2.2, S.floor * 4) ? hot + 1 : 0;
      if (hot >= 5) { latLog(`✋ barge-in (rms ${rms.toFixed(3)}, echo ${echo.toFixed(3)})`); S.barged = true; bargeIn(); }
    }, 50) };
  } catch {}
}
function stopVad() {
  if (!vad) return;
  clearInterval(vad.timer); vad.st.getTracks().forEach(x => x.stop()); vad.ac.close().catch(() => {}); vad = null;
}

// ---------- latency log ----------
function latLog(s) { const el = $('#lat'); el.textContent = (s + '\n' + el.textContent).slice(0, 2000); }
function markTurn(ev) {
  const T = S.turn;
  if (!T || T.done) return;
  T.done = true;
  const now = performance.now();
  latLog(`⏱ ${Math.round(now - T.spoke)}ms user stopped → reply audio  (endpoint ${Math.round(T.got - T.spoke)}ms${T.brain ? `, brain ${Math.round(T.brain)}ms` : ''})`);
}

async function sayText(text) { caption(text); setMic('speak'); await speak(text); }
async function say(key, p = {}, sp = null) {
  caption(t(key, S.lang, p));
  setMic('speak');
  const k = STR[key + '_say'] ? key + '_say' : key;
  await speak(t(k, S.lang, sp ? { ...p, ...sp } : p).replace(/[✓✗"]/g, ''));
}

// ---------- listening ----------
let pendingRes = null, rec = null, resumeRes = null;
function deliver(x) {
  if (!pendingRes) return false;
  const r = pendingRes;
  pendingRes = null;
  stopRec();
  setMic('think');
  r(x);
  return true;
}
function stopRec() { if (rec) { rec.onend = null; try { rec.abort(); } catch {} rec = null; } }
// We decide when the user has finished (not the browser): 0.8s of quiet normally, 1.3s while
// numbers are being read, 2.2s in slow mode. 8s with no speech at all = silence.
const endMs = () => (S.slow ? 2200 : S.numeric ? 1300 : 800);
function startRec() {
  if (!pendingRes || rec) return;
  const r0 = rec = new SR();
  rec.lang = BCP[S.lang]; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
  let finals = [], interim = '', conf = 0, last = 0, timer = setTimeout(() => r0.stop(), 8000);
  rec.onresult = e => {
    finals = []; interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i], tx = r[0].transcript.trim();
      if (!r.isFinal) { interim = tx; continue; }
      // Android repeats earlier finals cumulatively; keep only the longest version.
      if (finals.length && tx.startsWith(finals.at(-1))) finals[finals.length - 1] = tx; else finals.push(tx);
      conf = r[0].confidence;
    }
    heard([...finals, interim].join(' '));
    last = performance.now();
    clearTimeout(timer);
    timer = setTimeout(() => r0.stop(), endMs());
  };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') S.denied = true; };
  rec.onend = () => {
    clearTimeout(timer);
    rec = null;
    const text = [...finals, interim].join(' ').trim();
    if (text) S.turn = { spoke: last, got: performance.now(), brain: 0 };
    deliver(text ? { text, conf, sr: true } : S.denied ? { denied: true } : { silence: true });
  };
  try { rec.start(); } catch { rec = null; deliver({ silence: true }); }
}
function hear(ctx) {
  return new Promise(res => {
    pendingRes = res;
    setMic('listen');
    navigator.vibrate?.(40);
    if (ctx) logStt(ctx);
    if (S.inbox.length) return deliver(S.inbox.shift());
    if (SR && !S.denied) setTimeout(startRec, S.barged ? 0 : 120);
    S.barged = false;
  });
}
const waitTap = () => { setMic('idle'); return new Promise(r => { resumeRes = r; }); };

// Speak a prompt, listen, and handle the commands that work anywhere.
async function ask(key, p = {}, o = {}) {
  let silent = 0;
  const prompt = () => say(key, p, o.sp);
  await prompt();
  for (;;) {
    if (S.queued) { const c = S.queued; S.queued = null; return { cmd: c }; }
    S.numeric = !!o.numeric;
    const r = await hear({ field: o.field || key, options: o.options, lang: BCP[S.lang] });
    if (!r.sr && !r.silence) S.turn = { spoke: performance.now(), got: performance.now(), brain: 0 }; // typed / tapped turns
    if (r.silence) {
      if (++silent === 1) { await say('listening'); continue; }
      await say('idle'); await waitTap(); silent = 0; await prompt(); continue;
    }
    if (r.denied) { await say('micDenied'); continue; }
    silent = 0;
    if (r.text) heard(r.text);
    let c = r.cmd || (r.text ? N.command(r.text) : null);
    if (c?.lang) { S.lang = c.lang; S.locked = true; renderLang(); c = 'repeat'; }
    if (c === 'repeat') { await prompt(); continue; }
    if (c === 'pause') { await say('paused'); await waitTap(); await prompt(); continue; }
    if (c === 'slow') { S.slow = S.chunk = true; $('#slow').checked = true; await say('slowOn'); await prompt(); continue; }
    if (c === 'langpick') { if (o.langpick) return { cmd: c }; c = 'repeat'; }
    if (c === 'profile_show' || c === 'profile_delete') { await profileCmd(c); await prompt(); continue; }
    if (c === 'cancel') throw new Cancel();
    if (c) return { cmd: c };
    return r;
  }
}
const cmdOut = r => (r.cmd === 'back' ? BACK : r.cmd);
const yn = r => (r.yes ? 'yes' : r.no ? 'no' : N.yesNo(r.text || ''));
// Rules first (instant); the brain only when the rules cannot tell. Returns 'yes' | 'no' | {edit} | null.
async function ynB(r) {
  const a = yn(r);
  if (a || !r.text) return a;
  const j = await brain('extract', { field: 'confirm', text: r.text, lang: S.lang });
  if (j?.edit) return { edit: j.edit };
  return j?.value === 'yes' || j?.value === 'no' ? j.value : null;
}

$('#mic').onclick = () => {
  if (S.mic === 'speak') return bargeIn();
  if (S.mic === 'listen') { rec?.stop(); return; }
  if (resumeRes) { const r = resumeRes; resumeRes = null; return r(); }
  if (!S.busy) start();
};
// Android back button = "peeche"
history.pushState({ bk: 1 }, '');
addEventListener('popstate', () => {
  if (!S.busy) return;
  history.pushState({ bk: 1 }, '');
  if (!deliver({ cmd: 'back' })) { S.queued = 'back'; bargeIn(); }
});

// ---------- portal (the "WebView") ----------
const ALLOWED = ['index.html', 'kisan.html', 'pension.html'];
const INJECT_CSS = `.bk-active{outline:4px solid #f9a825!important;background:#fff8e1!important;box-shadow:0 0 0 6px rgba(249,168,37,.35)!important}
.bk-filled{background:#f1f8e9}.bk-big{transform:scale(1.5);transform-origin:left center;margin:16px 90px 16px 0}`;
frame.addEventListener('load', () => {
  try {
    const loc = frame.contentWindow.location;
    if (loc.origin !== location.origin || !ALLOWED.some(p => loc.pathname.endsWith('/portal/' + p))) throw 0;
    const st = pdoc().createElement('style');
    st.textContent = INJECT_CSS;
    pdoc().head.append(st);
  } catch { frame.src = 'portal/index.html'; } // anything outside the sandbox portal is blocked
});
const openPortal = page => new Promise(res => { frame.addEventListener('load', res, { once: true }); frame.src = 'portal/' + page; });
const pdoc = () => frame.contentDocument;
function el(id) {
  const e = pdoc().getElementById(id), pg = e.closest('[data-page]');
  if (pg?.hidden) pdoc().defaultView.showPage(+pg.dataset.page);
  return e;
}
function highlight(id) {
  pdoc().querySelectorAll('.bk-active').forEach(x => x.classList.remove('bk-active'));
  const e = el(id);
  e.classList.add('bk-active');
  e.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function fill(id, v) {
  const e = el(id);
  highlight(id);
  if (e.type === 'checkbox') e.checked = !!v; else e.value = v;
  e.dispatchEvent(new Event('input', { bubbles: true }));
  e.dispatchEvent(new Event('change', { bubbles: true }));
  e.classList.add('bk-filled');
}
const click = id => el(id).click();

const waiters = {};
addEventListener('message', e => {
  if (e.source !== frame.contentWindow) return;
  const m = e.data || {};
  if (m.type === 'sms') showSms(m.text);
  waiters[m.type]?.(m);
  delete waiters[m.type];
});
const waitMsg = (type, ms) => new Promise(r => { waiters[type] = r; setTimeout(r, ms); });
function showSms(text) {
  const s = $('#sms');
  s.textContent = '✉️ SMS · ' + text;
  s.hidden = false;
  clearTimeout(s.t);
  s.t = setTimeout(() => { s.hidden = true; }, 12000);
}

// ---------- privacy log (what an LLM would see) ----------
const llmLog = [];
let BRAIN = false;
fetch('api/health').then(r => (r.ok ? r.json() : null)).then(h => {
  BRAIN = !!h?.brain;
  $('#brainState').textContent = BRAIN ? `🧠 Brain: Groq ${h.fast} / ${h.smart}` : '🧠 Brain: key not set — on-device rules';
}).catch(() => { $('#brainState').textContent = '🧠 Brain: no server — on-device rules'; });
// Everything sent is redacted first; numeric fields never come here at all.
async function brain(task, payload) {
  const safe = { ...payload };
  if (safe.text != null) safe.text = N.redact(safe.text);
  llmLog.push({ task, ...safe, sent: BRAIN });
  renderLog();
  if (!BRAIN) return null;
  setMic('think');
  const t0 = performance.now();
  try {
    const r = await fetch('api/brain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, payload: safe }),
      signal: AbortSignal.timeout(task === 'answer' ? 7000 : 4000) });
    if (!r.ok) return null;
    const j = await r.json(), ms = performance.now() - t0;
    if (S.turn) S.turn.brain += ms;
    latLog(`🧠 ${task} ${Math.round(ms)}ms (${j.model})`);
    return j;
  } catch { return null; }
}
function bypass(field) { llmLog.push({ bypass: field, value: `[${field.toUpperCase()}]`, note: 'parsed on-device, LLM not called' }); renderLog(); }
function renderLog() {
  const sent = llmLog.filter(x => !x.bypass && x.sent);
  const leaks = sent.filter(x => /\d{4,}/.test(JSON.stringify(x))).length;
  $('#leaks').textContent = `LLM requests sent: ${sent.length} · raw sensitive digits sent: ${leaks} ${leaks ? '❌' : '✅'}`;
  $('#log').textContent = llmLog.slice(-30).map(x => JSON.stringify(x)).join('\n');
}
const sttLog = [];
function logStt(ctx) { sttLog.push(ctx); $('#sttlog').textContent = sttLog.slice(-8).map(x => JSON.stringify(x)).join('\n'); }

async function noisy() {
  if (S.noiseSim) return true;
  if (!SR || S.denied || !navigator.mediaDevices) return false;
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ac = new AudioContext(), an = ac.createAnalyser();
    ac.createMediaStreamSource(st).connect(an);
    const buf = new Float32Array(an.fftSize);
    let sum = 0, n = 0;
    for (let i = 0; i < 8; i++) {
      await new Promise(r => setTimeout(r, 60));
      an.getFloatTimeDomainData(buf);
      sum += buf.reduce((a, x) => a + x * x, 0) / buf.length; n++;
    }
    st.getTracks().forEach(x => x.stop());
    ac.close();
    const rms = Math.sqrt(sum / n);
    S.floor = rms;
    $('#rms').textContent = `mic RMS ${rms.toFixed(3)} (noisy > ${NOISE_RMS})`;
    return rms > NOISE_RMS;
  } catch { return false; }
}

// ---------- on-device profile (AES-GCM, key never leaves the browser) ----------
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open('bolkaro', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function kv(k, v) {
  const db = await idb();
  return new Promise((res, rej) => {
    const st = db.transaction('kv', v === undefined ? 'readonly' : 'readwrite').objectStore('kv');
    const q = v === undefined ? st.get(k) : v === null ? st.delete(k) : st.put(v, k);
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
}
async function cryptoKey() {
  let k = await kv('key');
  if (!k) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await kv('key', k); }
  return k;
}
// Memory = a list of people (self, mother, ...). Only name, address, DOB, gender and mobile; never Aadhaar or account.
async function saveProfiles(list) {
  if (!list.length) return kv('profiles', null);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(), new TextEncoder().encode(JSON.stringify(list)));
  await kv('profiles', { iv, ct });
}
async function loadProfiles() {
  try {
    const r = await kv('profiles');
    if (!r) return [];
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, await cryptoKey(), r.ct)));
  } catch { return []; }
}
const profLabel = p => [p.name?.cap || p.mobile?.cap, p.district?.cap].filter(Boolean).join(', ');
async function renderProfiles() {
  const list = await loadProfiles(), box = $('#profList');
  $('#profTitle').textContent = '👤 ' + L('profiles');
  box.replaceChildren(...(list.length ? list.map((p, i) => {
    const d = document.createElement('div');
    d.className = 'prof';
    const rows = [['name', p.name?.cap], ['relName', p.relName?.cap], ['dob', p.dob?.val], ['mobile', p.mobile?.cap],
      ['district', [p.village?.cap, p.district?.cap, p.state?.cap].filter(Boolean).join(', ')]].filter(([, v]) => v);
    d.innerHTML = rows.map(([k]) => `<div><small>${L(k)}</small><b></b></div>`).join('') + btn({ forgetp: i }, '🗑 ' + L('forget'), 'del');
    d.querySelectorAll('b').forEach((b, j) => { b.textContent = rows[j][1]; });
    return d;
  }) : [Object.assign(document.createElement('p'), { textContent: t('profileNone', S.lang) })]));
}
async function forgetProfile(i) {
  const list = await loadProfiles();
  list.splice(i, 1);
  await saveProfiles(list);
  renderProfiles();
}
async function profileCmd(c) {
  const list = await loadProfiles();
  $('#profiles').hidden = false;
  await renderProfiles();
  if (c === 'profile_show') return list.length ? say('profileShow', { list: list.map(profLabel).join('; ') }) : say('profileNone');
  if (!list.length) return say('profileNone');
  panelYesNo();
  const r = await ask('profileDelConfirm');
  panelClear();
  if (!r.cmd && (await ynB(r)) === 'yes') { await saveProfiles([]); await renderProfiles(); await say('profileDeleted'); }
}

// ---------- formatting ----------
const spaced = (d, g) => { const o = []; for (let i = 0; i < d.length; i += g) o.push([...d.slice(i, i + g)].join(' ')); return o.join(', '); };
const showMobile = d => ({ cap: d.slice(0, 5) + '-' + d.slice(5), sp: spaced(d, 5) });
const dateCap = (d, m, y) => `${d} ${month(S.lang, m - 1)} ${y}`;
const fromVal = s => { const [d, m, y] = s.split(/[/-]/).map(Number); return dateCap(d, m, y); };
const spId = id => id.split('-').map(x => [...x].join(' ')).join(', ');

// ---------- field engine ----------
function parse(f, r, opts) {
  const text = r.text || '';
  switch (f.kind) {
    case 'digits': {
      bypass(f.id);
      const d = r.digits ?? r.keys ?? N.extractDigits(text);
      if (f.len ? d.length !== f.len : d.length < f.min || d.length > f.max)
        return { err: 'errDigits', p: { label: L(f.label || f.id), n: f.len || `${f.min}-${f.max}`, got: d.length } };
      if (f.id === 'aadhaar' && !N.validAadhaar(d)) return { err: 'errAadhaar' };
      return { val: d, ...(f.show ? f.show(d) : {}) };
    }
    case 'text': {
      const v = N.cleanName(text);
      return v ? { val: v, cap: v } : { err: 'errName' };
    }
    case 'dob': {
      bypass('dob');
      const x = N.parseDob(text);
      if (!x) return { err: 'errDob' };
      const val = `${String(x.d).padStart(2, '0')}/${String(x.m).padStart(2, '0')}/${x.y}`;
      return { val, cap: dateCap(x.d, x.m, x.y), dob: x };
    }
    case 'gender': {
      const g = r.choice || N.gender(text);
      return g ? { val: g, cap: L(g) } : { err: 'errChoice' };
    }
    case 'choice': {
      if (r.choice) return { val: r.choice, cap: r.choice };
      const m = N.matchOption(text, opts);
      return m.value ? { val: m.value, cap: m.value } : m.ambiguous ? { amb: m.ambiguous } : { err: 'errChoice' };
    }
    case 'bank': {
      const b = r.choice ? N.BANKS.find(x => x.ifsc === r.choice) : N.findBank(text);
      return b ? { val: b.ifsc, bank: b } : { err: 'errBank' };
    }
  }
}

async function confirm(key, p, sp) {
  for (;;) {
    panelYesNo();
    const r = await ask(key, p, { sp });
    if (r.cmd) return r;
    const a = await ynB(r);
    if (a?.edit) return { cmd: a };
    if (a) { panelClear(); return a; }
    await say('yesNoAgain');
  }
}

// One field: highlight, ask, parse, read back, fill. Escalates on failure.
async function askField(f, c) {
  let tries = 0;
  for (;;) {
    highlight(f.el);
    const opts = f.kind === 'choice' ? [...el(f.el).options].filter(o => o.value).map(o => o.value) : null;
    if (f.kind === 'gender') panelChoices(['Female', 'Male', 'Other'].map(v => ({ v, label: L(v) })));
    else if (f.kind === 'bank' && tries) panelChoices(N.BANKS.map(b => ({ v: b.ifsc, label: `${b.bank} ${b.branch}` })));
    else if (opts && tries) panelChoices(opts.map(v => ({ v, label: v })));
    else if (f.kind === 'digits' && tries >= 2) panelKeypad();
    else if (tries === 0) panelClear();

    const r = f.kind === 'digits' && f.len && (S.chunk || tries === 1) ? await chunked(f) : await ask(f.ask, {}, { field: f.id, options: opts, numeric: f.kind === 'digits' || f.kind === 'dob' });
    if (r.cmd) return cmdOut(r);
    if (r.text && r.conf > 0 && r.conf < 0.7 && !f.confirm) { tries++; await say('lowConf'); continue; }

    let res = parse(f, r, opts);
    // Names in long sentences or other scripts, and options the fuzzy matcher missed: ask the brain.
    const wordy = f.kind === 'text' && (r.text || '').split(/\s+/).length > 3;
    const otherScript = f.kind === 'text' && !['hi', 'ta', 'en'].includes(S.lang);
    if (BRAIN && r.text && (res.err || wordy || otherScript) && ['text', 'choice', 'gender', 'bank'].includes(f.kind)) {
      const options = f.kind === 'gender' ? ['Female', 'Male', 'Other'] : f.kind === 'bank' ? N.BANKS.map(b => `${b.bank} ${b.branch}`) : opts;
      const j = await brain('extract', { field: f.id, options, text: r.text, lang: S.lang });
      const v = typeof j?.value === 'string' ? j.value.trim() : '';
      if (v && f.kind === 'text') res = { val: v, cap: v };
      else if (v && options?.includes(v)) res = f.kind === 'bank' ? parse(f, { choice: N.BANKS.find(b => `${b.bank} ${b.branch}` === v).ifsc }) : f.kind === 'gender' ? { val: v, cap: L(v) } : { val: v, cap: v };
    }
    if (res.amb) {
      panelChoices(res.amb.map(v => ({ v, label: v })));
      const r2 = await ask('choose2', { a: res.amb[0], b: res.amb[1] }, { field: f.id, options: res.amb });
      if (r2.cmd) return cmdOut(r2);
      const m2 = N.matchOption(r2.text || '', res.amb);
      const v = r2.choice || m2.value || m2.ambiguous?.[0]; // answering "A or B?": the closer one wins
      res = v ? { val: v, cap: v } : { err: 'errChoice' };
    }
    if (res.err) {
      tries++;
      await say(res.err, res.p);
      if (opts && tries === 1) await say('options', { list: opts.join(', ') });
      if (tries >= 2) await say('family');
      continue;
    }
    if (res.dob?.partial === 'year') await say('dobYearOnly', { d: res.cap });
    if (res.dob && res.dob.age < 60) await say('dobUnder60', { age: res.dob.age });
    if (f.confirm) {
      const a = f.kind === 'bank'
        ? await confirm('bankConfirm', { bank: res.bank.bank, branch: res.bank.branch, ifsc: res.val }, { ifsc: [...res.val].join(' ') })
        : await confirm('confirm', { v: res.cap }, { v: res.sp || res.cap });
      if (a.cmd) return cmdOut(a);
      if (a === 'no') { tries++; await say('okAgain'); continue; }
    }
    fill(f.el, res.val);
    c.v[f.id] = res;
    panelClear();
    if (!f.confirm && res.cap) await say('okVal', { v: res.cap });
    return;
  }
}

// Noisy street / slow speaker: take fixed-length numbers four digits at a time.
async function chunked(f) {
  let acc = '';
  await say(f.ask);
  while (acc.length < f.len) {
    const left = f.len - acc.length, k = Math.min(4, left);
    const r = await ask(!acc ? 'chunkFirst' : left <= 4 ? 'chunkLast' : 'chunkNext', { k }, { field: f.id, options: [`${k} digits`], numeric: true });
    if (r.cmd || r.keys) return r;
    bypass(f.id);
    const d = N.extractDigits(r.text || '');
    if (d.length === k) acc += d;
    else if (!acc && d.length === f.len) return { digits: d };
    else await say('errChunk', { n: k, got: d.length });
    heard(f.id === 'otp' || f.id === 'aadhaar' ? '•'.repeat(acc.length) : acc);
  }
  return { digits: acc };
}

// Fixed step list = the state machine. Steps return BACK, {edit: field} or nothing (= next).
async function runSteps(steps, c) {
  const fieldsOf = s => (s.field ? [].concat(s.field) : null);
  const prefilled = s => fieldsOf(s)?.every(f => c.pre.has(f));
  let i = 0;
  while (i < steps.length) {
    const st = steps[i];
    if (prefilled(st)) { i++; continue; }
    const r = await st.run(c);
    if (r === BACK) {
      let j = i - 1;
      while (j >= 0 && (!fieldsOf(steps[j]) || prefilled(steps[j]))) j--;
      if (j >= 0) i = j;
      c.ret = null; c.editField = null;
      continue;
    }
    if (r?.edit) {
      const j = steps.findIndex(s => fieldsOf(s)?.includes(r.edit));
      if (j >= 0) { c.pre.delete(r.edit); c.editField = r.edit; if (c.ret == null) c.ret = i; i = j; continue; }
    }
    if (c.ret != null && fieldsOf(st)) { i = c.ret; c.ret = null; c.editField = null; continue; }
    i++;
  }
}

// ---------- Kisan status ----------
const KF = { mobile: { id: 'mobile', el: 'k-mobile', kind: 'digits', len: 10, ask: 'askMobile', confirm: true, show: showMobile } };
const KISAN = [
  { field: 'mobile', run: c => askField(KF.mobile, c) },
  { run: async () => { click('k-getotp'); await waitMsg('sms', 2500); } },
  { field: 'otp', run: c => askField({ id: 'otp', el: 'k-otp', kind: 'digits', len: 6, ask: 'otpSent' }, c) },
  { run: kisanResult },
];
async function kisanResult(c) {
  click('k-check');
  const out = pdoc().getElementById('k-result'), st = out.dataset.status;
  if (st === 'badotp' || st === 'nootp') { await say('badOtp'); return { edit: 'otp' }; }
  highlight('k-result');
  const [dd, mm, yy] = (out.dataset.date || '1-1-2026').split('-').map(Number);
  await say(st === 'paid' ? 'kPaid' : st === 'hold' ? 'kHold' : 'kNone', { amt: out.dataset.amount, date: dateCap(dd, mm, yy), bank: out.dataset.bank });
  const mob = c.v.mobile.val;
  await offerShare(['BolKaro receipt (SANDBOX demo)', 'Service: Kisan installment status', `Mobile: XXXXXX${mob.slice(-4)}`,
    `Result: ${out.dataset.summary}`, `Checked: ${new Date().toLocaleString('en-IN')}`].join('\n'));
  await offerSave(c, { mobile: c.v.mobile }, 'saveOfferMobile');
}

// ---------- Pension form ----------
const PF = {
  name: { id: 'name', el: 'p-name', kind: 'text', ask: 'askName', confirm: true },
  relName: { id: 'relName', el: 'p-rel', kind: 'text', ask: 'askRel', confirm: true },
  dob: { id: 'dob', el: 'p-dob', kind: 'dob', ask: 'askDob', confirm: true },
  gender: { id: 'gender', el: 'p-gender', kind: 'gender', ask: 'askGender' },
  mobile: { id: 'mobile', el: 'p-mobile', kind: 'digits', len: 10, ask: 'askMobile', confirm: true, show: showMobile },
  aadhaar: { id: 'aadhaar', el: 'p-aadhaar', kind: 'digits', len: 12, ask: 'askAadhaar', confirm: true, show: d => ({ cap: 'XXXX XXXX ' + d.slice(8), sp: spaced(d, 4) }) },
  state: { id: 'state', el: 'p-state', kind: 'choice', ask: 'askState' },
  district: { id: 'district', el: 'p-district', kind: 'choice', ask: 'askDistrict' },
  village: { id: 'village', el: 'p-village', kind: 'choice', ask: 'askVillage' },
  account: { id: 'account', el: 'p-acc', kind: 'digits', min: 9, max: 18, ask: 'askAccount' },
  account2: { id: 'account2', label: 'account', el: 'p-acc2', kind: 'digits', min: 9, max: 18, ask: 'askAccount2' },
  bank: { id: 'bank', el: 'p-ifsc', kind: 'bank', ask: 'askBank', confirm: true },
};
const fieldStep = id => ({ field: id, run: c => askField(PF[id], c) });
// Dependent dropdowns: changing state resets district and village, so they are one step.
const ADDR = ['state', 'district', 'village'];
async function addressStep(c) {
  let i = Math.max(0, ADDR.indexOf(c.editField));
  c.editField = null;
  for (; i < ADDR.length; i++) {
    const r = await askField(PF[ADDR[i]], c);
    if (r === BACK) { if (i === 0) return BACK; i -= 2; continue; }
    if (r) return r;
  }
}
async function accountStep(c) {
  for (;;) {
    const r = (await askField(PF.account, c)) || (await askField(PF.account2, c));
    if (r) return r;
    if (c.v.account.val === c.v.account2.val) return;
    await say('errAccMatch');
  }
}
function rb(c) {
  const v = id => c.v[id] || {};
  const a4 = v('aadhaar').val?.slice(-4) || '', acc4 = v('account').val?.slice(-4) || '', ifsc = v('bank').val || '';
  return {
    p: { name: v('name').cap, rel: v('relName').cap, dob: v('dob').val ? fromVal(v('dob').val) : '', gender: L(v('gender').val), mobile: v('mobile').cap,
      a4, state: v('state').cap, district: v('district').cap, village: v('village').cap, acc4, bank: v('bank').bank?.bank, branch: v('bank').bank?.branch, ifsc },
    sp: { mobile: v('mobile').sp, a4: spaced(a4, 4), acc4: spaced(acc4, 4), ifsc: [...ifsc].join(' ') },
  };
}
async function whichField(group) {
  for (;;) {
    panelChoices(group.map(id => ({ v: id, label: L(id) })));
    const r = await ask('whatWrong');
    if (r.cmd) return cmdOut(r);
    let f = r.choice || N.fieldFromText(r.text || '');
    if (!f && r.text) f = (await brain('extract', { field: 'confirm', text: r.text + ' (galat hai)', lang: S.lang }))?.edit;
    if (f && (PF[f] || f === 'captcha')) { panelClear(); return { edit: f }; }
    await say('errChoice');
  }
}
async function readback(c, key, group) {
  for (;;) {
    const { p, sp } = rb(c);
    panelYesNo();
    const r = await ask(key, p, { sp });
    if (r.cmd) return cmdOut(r);
    const a = await ynB(r);
    if (a?.edit) { panelClear(); return a; }
    if (a === 'yes') { panelClear(); return; }
    if (a === 'no') return whichField(group);
    await say('yesNoAgain');
  }
}
async function captchaStep() {
  const cv = el('p-cap');
  cv.classList.add('bk-big');
  highlight('p-cap-input');
  let tries = 0;
  for (;;) {
    const img = `<img class="capimg" alt="code" src="${cv.toDataURL()}">`;
    if (tries >= 2) panelKeypad(img); else panel(img);
    const r = await ask('askCaptcha', {}, { field: 'captcha', options: ['5 digits'], numeric: true });
    if (r.cmd) return cmdOut(r);
    if (r.text && N.wantsAudio(r.text)) { click('p-cap-audio'); setMic('think'); await waitMsg('captcha-audio-done', 15000); continue; }
    const v = r.keys || N.extractDigits(r.text || '');
    if (v.length === 5) { fill('p-cap-input', v); panelClear(); return; }
    tries++;
    await say('errChunk', { n: 5, got: v.length });
  }
}
async function submitStep(c) {
  for (;;) {
    panelYesNo();
    const r = await ask('final');
    if (r.cmd) return cmdOut(r);
    if (r.yes || (r.text && N.strictSubmit(r.text))) break; // explicit "haan, bhejo" / "aamaam" / ✓ only
    const a = await ynB(r);
    if (a?.edit) return a;
    if (a === 'no') return whichField(Object.keys(PF).filter(k => k !== 'account2'));
    await say(a === 'yes' ? 'sayBhejo' : 'yesNoAgain');
  }
  panelClear();
  fill('p-declare', true);
  click('p-submit');
  const done = pdoc().getElementById('p-done'), err = pdoc().getElementById('p-err');
  if (done.hidden) {
    if (err.dataset.code === 'captcha') { await say('captchaWrong'); return { edit: 'captcha' }; }
    await say('portalErr', { e: err.textContent });
    return { edit: err.dataset.field in PF ? err.dataset.field : 'name' };
  }
  highlight('p-done');
  const id = done.dataset.appid;
  await say('submitted', { id }, { id: spId(id) });
  await offerShare(['BolKaro receipt (SANDBOX demo)', 'Service: Old age pension application', `Application ID: ${id}`,
    `Applicant: ${c.v.name.cap}`, `District: ${c.v.district.cap}, ${c.v.state.cap}`, `Aadhaar: XXXX XXXX ${c.v.aadhaar.val.slice(-4)}`,
    `Submitted: ${new Date().toLocaleString('en-IN')}`].join('\n'));
  const keepIds = ['name', 'relName', 'dob', 'gender', 'mobile', ...ADDR]; // never Aadhaar or account
  await offerSave(c, Object.fromEntries(keepIds.map(k => [k, c.v[k]])), 'saveOffer');
}
const PENSION = [
  ...['name', 'relName', 'dob', 'gender', 'mobile', 'aadhaar'].map(fieldStep),
  { run: () => click('p-next1') },
  { field: ADDR, run: addressStep },
  { run: () => click('p-next2') },
  { field: ['account', 'account2'], run: accountStep },
  fieldStep('bank'),
  { run: c => readback(c, 'rb1', ['name', 'relName', 'dob', 'gender', 'mobile', 'aadhaar']) },
  { run: c => readback(c, 'rb2', ADDR) },
  { run: c => readback(c, 'rb3', ['account', 'bank']) },
  { field: 'captcha', run: captchaStep },
  { run: submitStep },
];

// ---------- receipts & profile ----------
async function offerShare(text) {
  const url = showReceipt(text);
  panelYesNo();
  const r = await ask('share');
  panelClear();
  if (!r.cmd && (await ynB(r)) === 'yes' && !window.open(url, '_blank')) await say('shareTap');
}
async function offerSave(c, data, key) {
  if (c.usedProfile) return;
  panelYesNo();
  const r = await ask(key);
  panelClear();
  if (r.cmd || (await ynB(r)) !== 'yes') return;
  const list = await loadProfiles();
  // same person (by name, or by mobile for Kisan) is updated, anyone else is added
  const i = list.findIndex(p => (data.name && p.name?.val === data.name.val) || (!data.name && p.mobile?.val === data.mobile?.val));
  if (i >= 0) list[i] = { ...list[i], ...data }; else if (!data.name && list.length === 1 && !list[0].mobile) list[0].mobile = data.mobile; else list.push(data);
  await saveProfiles(list);
  await say(data.name ? 'savedAs' : 'saved', { name: data.name?.cap });
}
async function usePrior(c, task) {
  const ids0 = task === 'pension' ? ['name', 'relName', 'dob', 'gender', 'mobile', ...ADDR] : ['mobile'];
  const list = (await loadProfiles()).filter(p => (task === 'pension' ? p.name : p.mobile));
  if (!list.length) return;
  let pr = null;
  if (list.length === 1) {
    panelYesNo();
    const r = task === 'pension' ? await ask('useProfile', { name: list[0].name.cap, district: list[0].district?.cap || '' })
      : await ask('useMobile', { v: list[0].mobile.cap }, { sp: { v: list[0].mobile.sp } });
    panelClear();
    if (!r.cmd && (await ynB(r)) === 'yes') pr = list[0];
  } else {
    const names = list.map(profLabel);
    panelChoices([...names.map((n, i) => ({ v: 'p' + i, label: n })), { v: 'new', label: '➕ ' + L('newPerson') }]);
    const r = await ask('whoFor', { list: names.join(', ') });
    panelClear();
    if (r.choice) pr = list[+r.choice.slice(1)] || null;
    else if (r.text) { const m = N.matchOption(r.text, names); pr = m.value ? list[names.indexOf(m.value)] : null; }
  }
  if (!pr) return;
  const fields = task === 'kisan' ? KF : PF;
  for (const id of ids0.filter(k => pr[k])) { fill(fields[id].el, pr[id].val); c.v[id] = pr[id]; c.pre.add(id); }
  c.usedProfile = true;
}

// ---------- main ----------
async function runTask(task) {
  panelClear();
  $('#receipt').hidden = true;
  await openPortal(task === 'kisan' ? 'kisan.html' : 'pension.html');
  const c = { v: {}, pre: new Set(), ret: null };
  S.chunk = S.slow;
  if (await noisy()) { S.chunk = true; await say('noise'); }
  await usePrior(c, task);
  await runSteps(task === 'kisan' ? KISAN : PENSION, c);
}

// Understand a free utterance: brain when available (handles any language and questions), else rules.
async function route(text) {
  const script = N.detectLang(text);
  const j = await brain('route', { text });
  if (!S.locked) {
    // A distinct script decides (Tamil, Telugu...). Devanagari or Latin text is ambiguous (Hindi/Marathi/English), so trust the brain there.
    S.lang = !['hi', 'en'].includes(script) ? script : BCP[j?.lang] ? j.lang : script;
    S.locked = true;
    renderLang();
  }
  const intent = j?.intent || N.intent(text);
  if (intent === 'kisan' || intent === 'pension') return intent;
  if (intent === 'profile_show' || intent === 'profile_delete') { await profileCmd(intent); return null; }
  if (intent === 'question' && BRAIN) {
    const a = await brain('answer', { text, lang: S.lang });
    if (a?.answer) { await sayText(a.answer); S.answered = true; return null; }
  }
  if (j && intent === 'other') await say('brainOff');
  return null;
}

async function start(text, task) {
  if (S.busy) return;
  S.busy = true;
  try {
    if (!task) {
      if (!text && !S.locked) {
        panelLangs();
        const r = await ask('greet', {}, { langpick: true });
        task = r.choice; text = r.text;
      }
      for (let n = 0; !task; n++) {
        if (text) task = await route(text);
        if (task || n > 3) break;
        text = null;
        panelTiles();
        const r = await ask(n && !S.answered ? 'menuRetry' : 'menu');
        S.answered = false;
        task = r.choice; text = r.text;
      }
    }
    if (!task) return;
    await runTask(task);
    await say('anythingElse');
  } catch (e) {
    if (e instanceof Cancel) await say('cancelled');
    else { console.error(e); await say('oops'); }
  } finally {
    S.busy = false;
    pendingRes = null; resumeRes = null; S.queued = null;
    setMic('idle');
    panelTiles();
  }
}

// ---------- demo drawer ----------
const drawer = $('#drawer');
let taps = 0;
$('#logo').onclick = () => { if (++taps >= 3) { drawer.hidden = !drawer.hidden; taps = 0; } setTimeout(() => { taps = 0; }, 800); };
if (new URLSearchParams(location.search).has('demo') || !SR) drawer.hidden = false;
$('#noise').onchange = e => { S.noiseSim = e.target.checked; };
$('#slow').onchange = e => { S.slow = S.chunk = e.target.checked; };
$('#forget').onclick = async () => { await saveProfiles([]); renderProfiles(); $('#forget').textContent = 'Forgotten ✓'; };
$('#bargeOn').onchange = e => { S.vadOn = e.target.checked; };
$('#profBtn').onclick = () => { const p = $('#profiles'); p.hidden = !p.hidden; if (!p.hidden) renderProfiles(); };
$('#profClose').onclick = () => { $('#profiles').hidden = true; };
$('#typed').onsubmit = e => {
  e.preventDefault();
  const v = $('#typedIn').value.trim();
  if (!v) return;
  $('#typedIn').value = '';
  heard(v);
  if (deliver({ text: v })) return;
  if (!S.busy) return start(v);
  S.inbox.push({ text: v });
  if (S.mic === 'speak') bargeIn();
  if (resumeRes) { const r = resumeRes; resumeRes = null; r(); }
};

// ---------- first launch ----------
$('#welcome').onclick = async () => {
  $('#welcome').hidden = true;
  window.speechSynthesis?.speak(new SpeechSynthesisUtterance('')); // unlock audio inside the tap
  if (SR && !localStorage.getItem('bk-mic')) {
    say('perm');
    try {
      (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(x => x.stop());
      localStorage.setItem('bk-mic', '1');
    } catch { S.denied = true; }
    bargeIn();
  }
  if (S.denied) { drawer.hidden = false; await say('micDenied'); }
  start();
};
window.speechSynthesis?.getVoices();
renderLang();
panelTiles();
openPortal('index.html');
if (!SR) heard('Speech recognition is not available in this browser. Use Chrome, or type in the demo drawer.');
