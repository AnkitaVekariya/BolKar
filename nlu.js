// On-device language understanding: transliteration, numbers, dates, fuzzy
// matching, commands. Pure functions. Nothing in this file touches the network.

// ---------- Devanagari / Tamil -> rough Latin ----------
const VOW = { 'अ':'a','आ':'a','इ':'i','ई':'i','उ':'u','ऊ':'u','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऑ':'o','ऍ':'e',
  'அ':'a','ஆ':'a','இ':'i','ஈ':'i','உ':'u','ஊ':'u','எ':'e','ஏ':'e','ஐ':'ai','ஒ':'o','ஓ':'o','ஔ':'au' };
const MAT = { 'ा':'a','ि':'i','ी':'i','ु':'u','ू':'u','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o','ॅ':'e',
  'ா':'a','ி':'i','ீ':'i','ு':'u','ூ':'u','ெ':'e','ே':'e','ை':'ai','ொ':'o','ோ':'o','ௌ':'au' };
const CON = { 'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'n','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n',
  'त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h','ळ':'l',
  'க':'k','ங':'n','ச':'s','ஞ':'n','ட':'t','ண':'n','த':'th','ந':'n','ப':'p','ம':'m','ய':'y','ர':'r','ல':'l','வ':'v','ழ':'zh','ள':'l','ற':'r','ன':'n',
  'ஜ':'j','ஷ':'sh','ஸ':'s','ஹ':'h' };
const NUKTA = { j:'z', d:'r', dh:'rh', ph:'f' };

// Hindi drops the inherent "a" at word end and in V C _ C V position (kamala -> kamla).
function schwa(u) {
  const n = u.length;
  if (n > 1 && u[n - 1].inh) u[n - 1].v = '';
  for (let i = n - 2; i > 0; i--)
    if (u[i].inh && u[i - 1].v && u[i + 1].c && u[i + 1].v) u[i].v = '';
}

// Bengali, Gurmukhi, Gujarati, Odia, Telugu, Kannada, Malayalam share Devanagari's Unicode layout (ISCII order).
const SCRIPT = [[0x0980, 0], [0x0A00, 0], [0x0A80, 0], [0x0B00, 0], [0x0C00, 1], [0x0C80, 1], [0x0D00, 1]];
function toDeva(ch) {
  const cp = ch.codePointAt(0);
  const s = SCRIPT.find(([b]) => cp >= b && cp < b + 0x80);
  return s ? [String.fromCodePoint(cp - s[0] + 0x0900), s[1]] : [ch, 0];
}

export function translit(s) {
  s = String(s ?? '').normalize('NFC');
  let out = '', w = [], tamil = false, aytham = false, drav = false;
  const flush = () => {
    if (w.length) { if (!tamil && !drav) schwa(w); out += w.map(u => u.c + u.v + (u.n || '')).join(''); }
    w = []; tamil = false; drav = false;
  };
  for (let ch of s) {
    let d;
    [ch, d] = toDeva(ch);
    if (d) drav = true; // Telugu/Kannada/Malayalam keep the final vowel

    const last = w[w.length - 1];
    if (CON[ch]) {
      tamil = ch >= '஀';
      w.push({ c: aytham && CON[ch] === 'p' ? 'f' : CON[ch], v: 'a', inh: true });
      aytham = false;
    } else if (VOW[ch]) { tamil = ch >= '஀'; w.push({ c: '', v: VOW[ch] }); }
    else if (MAT[ch] && last) { last.v = MAT[ch]; last.inh = false; }
    else if ((ch === '्' || ch === '்') && last) { last.v = ''; last.inh = false; }
    else if (ch === '़' && last) last.c = NUKTA[last.c] || last.c;
    else if ((ch === 'ं' || ch === 'ँ') && last) { last.n = 'n'; last.inh = false; }
    else if (ch === 'ः' && last) { last.n = 'h'; last.inh = false; }
    else if (ch === 'ஃ') aytham = true;
    else if (ch >= '०' && ch <= '९') { flush(); out += ch.charCodeAt(0) - 0x966; }
    else if (ch >= '௦' && ch <= '௯') { flush(); out += ch.charCodeAt(0) - 0xBE6; }
    else if (ch >= 'ऀ' && ch <= '෿') { /* other Indic marks: ignore */ }
    else { flush(); out += ch; }
  }
  flush();
  return out;
}

// Phonetic key: folds spelling variants (ee/i, w/v, z/j, y/i, doubled letters).
export const key = s => String(s).toLowerCase().replace(/[^a-z]/g, '')
  .replace(/ph/g, 'f').replace(/chh/g, 'ch').replace(/ee/g, 'i').replace(/oo/g, 'u')
  .replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k').replace(/y/g, 'i')
  .replace(/(.)\1+/g, '$1').replace(/([tdkgcspbj]h)\1+/g, '$1');

export const words = s => translit(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const kw = s => words(s).map(key).filter(Boolean);
const keySet = list => new Set(list.map(key));

export function lev(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}
const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

// ---------- numbers ----------
const HI = `shunya|shuny|sunya|sifar|jiro
ek|aek|ik
do
teen|tin
char|chaar
paanch|panch|paach
chhah|chhe|che|chah|chha|chhai|chheh|chhay
saat
aath|aat
nau|nao|nav
das|dus
gyarah|gyara|giyara
barah|bara
terah|tera
chaudah|chauda|chodah
pandrah|pandra|pandhra|pandara
solah|sola
satrah|satra
atharah|athara|athrah|athra
unnis|unees|unis
bees|bis
ikkis|ikkees
bais|baees|baais
teis|teees|teyis
chaubis|chaubees|chobis
pachchis|pachis|pachees
chhabbis|chhabees
sattais|sataees|sattaees
atthais|athais|atthaees
untis|untees|unatis
tees|tis
iktis|iktees|ikatis
battis|battees
taintis|taintees|tentis
chauntis|chauntees|chontis
paintis|paintees|pentis
chhattis|chhattees
saintis|saintees|sentis
artis|adtis|adtees|artees
untalis|untalees|untaalis
chalis|chalees|chaalis
iktalis|iktalees
bayalis|bayalees|byalis
taintalis|taintalees
chavalis|chavalees|chauvalis
paintalis|paintalees
chhiyalis|chhiyalees
saintalis|saintalees
artalis|adtalis|adtalees
unchas|unchaas|unanchas
pachas|pachaas
ikyavan|ikyaavan|ikkyavan
bavan|baavan
tirpan|tirepan|trepan
chauvan|chauvvan
pachpan
chhappan|chappan
sattavan|sattaavan
atthavan|athavan|atthaavan
unsath|unsaath
saath
iksath|iksaath
basath|baasath
tirsath|tiresath
chausath|chaunsath
painsath|paisath
chhiyasath|chhiyaasath
sarsath|sadsath
arsath|adsath
unhattar
sattar
ikhattar|ikahattar
bahattar|behattar
tihattar
chauhattar
pachhattar|pachattar
chhihattar|chhiyattar
sathattar|satattar|satahattar
athhattar|athattar|athahattar
unyasi|unasi|unnasi
assi
ikyasi
bayasi
tirasi
chaurasi
pachasi
chhiyasi
sattasi
atthasi|athasi
navasi|nawasi
nabbe|navve
ikyanbe|ikyanve
banbe|banve
tiranbe|tiranve
chauranbe|chauranve
pachanbe|pachanve
chhiyanbe|chhiyanve
sattanbe|sattanve
atthanbe|atthanve
ninyanbe|ninyanve`.split('\n');
const EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const TA = ['pujyam|pujjiyam|sunyam', 'onnu|ondru|onru|ondu', 'rendu|irandu|irantu|rentu', 'moonu|mundru|munru', 'naalu|nangu|nanku',
  'anju|aindhu|ainthu|aintu|anchu', 'aaru', 'ezhu|elu', 'ettu', 'onbathu|onpathu|ombathu|onbadhu|ombadhu'];
const NUM = new Map();
const add = (list, v, k) => list.split('|').forEach(s => NUM.has(key(s)) || NUM.set(key(s), { v, k }));
EN.forEach((w, v) => add(w, v, v < 10 ? 'unit' : 'n'));
add('oh', 0, 'unit');
Object.entries(EN_TENS).forEach(([w, v]) => add(w, v, 'tens'));
HI.forEach((l, v) => add(l, v, v < 10 ? 'unit' : 'n'));
TA.forEach((l, v) => add(l, v, 'unit'));
add('sau|hundred|handred', 100, 'x100');
add('hazaar|hajar|thousand|tausand|ayiram', 1000, 'x1000');
add('double|dabal|dubal|dabbal', 2, 'x2');
add('triple|tripal|tribal', 3, 'x3');

function numTok(t) {
  if (!t) return null;
  const o = /^(\d+)(st|nd|rd|th)?$/.exec(t);
  if (o) return { v: +o[1], k: 'raw', s: o[1] };
  const k = key(t);
  if (!k) return null;
  if (NUM.has(k)) return NUM.get(k);
  if (k.length < 5) return null;
  let best = null, tie = false;
  for (const [kk, x] of NUM) {
    if (Math.abs(kk.length - k.length) > 1 || lev(k, kk) > 1) continue;
    if (best && best.v !== x.v) tie = true; else best = x;
  }
  return tie ? null : best;
}
export const numValue = t => numTok(words(t)[0])?.v;

const MONTHS = ['january|janvari|janavari|janavri|jan', 'february|farvari|faravari|faravri|febravari|pipravari|feb', 'march|mars',
  'april|aprail|epral|epril|aprel', 'may|mai', 'june|jun', 'july|julai|julay', 'august|agast|agust|akast|akastu|aug',
  'september|sitambar|sitanbar|septambar|septampar|sept', 'october|aktubar|aktobar|oktobar|aktopar|oct',
  'november|navambar|navanbar|navampar|nov', 'december|disambar|disanbar|tisampar|dec'];
const MON = new Map();
MONTHS.forEach((l, i) => l.split('|').forEach(s => MON.set(key(s), i + 1)));
function monFuzzy(t) {
  const k = key(t);
  if (k.length >= 5) for (const [kk, m] of MON) if (kk.length >= 5 && lev(k, kk) <= 2) return m;
  return null;
}

function items(text) {
  const out = [];
  for (const t of words(text)) {
    const m = /^\d/.test(t) ? null : MON.get(key(t));
    if (m) { out.push({ k: 'month', v: m }); continue; }
    const n = numTok(t);
    if (n) { out.push({ ...n }); continue; }
    const fm = monFuzzy(t);
    if (fm) out.push({ k: 'month', v: fm });
  }
  return out;
}

// "unees sau atthavan" -> 1958, "fifty eight" -> 58, "nineteen fifty eight" -> 1958
function combine(its) {
  const r = [];
  for (const x of its) {
    const last = r[r.length - 1];
    if (x.k === 'x2' || x.k === 'x3') continue;
    if (x.k === 'x100' || x.k === 'x1000') {
      if (last && last.k !== 'month' && last.v < 100) { last.v *= x.v; last.k = 'big'; last.open = true; }
      continue;
    }
    if (x.k !== 'month' && last?.open && x.v < 100) { last.v += x.v; if (x.k !== 'tens') last.open = false; continue; }
    if (x.k === 'unit' && x.v > 0 && last?.k === 'tens') { last.v += x.v; last.k = 'n'; continue; }
    r.push(x);
  }
  for (let i = 0; i < r.length - 1; i++) {
    const a = r[i], b = r[i + 1];
    if (a.k !== 'raw' && b.k !== 'raw' && a.k !== 'month' && b.k !== 'month' && a.v >= 18 && a.v <= 20 && b.v >= 10 && b.v < 100) {
      a.v = a.v * 100 + b.v; a.k = 'big'; r.splice(i + 1, 1);
    }
  }
  return r;
}

export function parseDob(text, today = new Date()) {
  const r = combine(items(text));
  const yr = v => (v >= 1000 ? v : v < 100 ? 1900 + v : NaN);
  const vals = a => a.filter(x => x.k !== 'month').map(x => x.v);
  const mi = r.findIndex(x => x.k === 'month');
  let d, m, y, partial = null;
  if (mi >= 0) {
    m = r[mi].v;
    const before = vals(r.slice(0, mi)), after = vals(r.slice(mi + 1));
    if (before.length && after.length) { d = before.at(-1); y = yr(after.at(-1)); }
    else if (after.length >= 2) { d = after[0]; y = yr(after.at(-1)); }
    else if (after.length === 1) { d = 1; y = yr(after[0]); partial = 'day'; }
    else return null;
  } else {
    const n = vals(r);
    if (n.length >= 3) { [d, m] = n; y = yr(n.at(-1)); }
    else if (n.length === 1) { d = 1; m = 1; y = yr(n[0]); partial = 'year'; }
    else return null;
  }
  const dt = new Date(y, m - 1, d);
  if (!(y >= 1900 && y <= today.getFullYear()) || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  const age = today.getFullYear() - y - (today < new Date(today.getFullYear(), m - 1, d) ? 1 : 0);
  return { d, m, y, partial, age };
}

export function extractDigits(text) {
  const ws = words(text);
  let s = '', rep = 1;
  for (let i = 0; i < ws.length; i++) {
    const n = numTok(ws[i]);
    if (!n || n.k === 'x100' || n.k === 'x1000') continue;
    if (n.k === 'x2' || n.k === 'x3') { rep = n.v; continue; }
    let str = n.k === 'raw' ? n.s : String(n.v);
    if (n.k === 'tens') {
      const nx = numTok(ws[i + 1]);
      if (nx?.k === 'unit' && nx.v > 0) { str = String(n.v + nx.v); i++; }
    }
    s += str.length === 1 ? str.repeat(rep) : str;
    rep = 1;
  }
  return s;
}

// ---------- validation ----------
const VD = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],
  [5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const VP = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],
  [4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
export const verhoeff = s => /^\d+$/.test(s) && [...s].reverse().reduce((c, d, i) => VD[c][VP[i % 8][+d]], 0) === 0;
export const validAadhaar = s => /^[2-9]\d{11}$/.test(s) && verhoeff(s);

// ---------- matching ----------
export function matchOption(text, options) {
  const w = kw(text);
  const cands = [...w, ...w.slice(1).map((x, i) => w[i] + x), w.join('')].filter(c => c.length >= 3);
  const scored = options.map(o => ({ o, s: Math.max(0, ...cands.map(c => sim(c, key(o)))) })).sort((a, b) => b.s - a.s);
  const [a, b] = scored;
  if (!a || a.s < 0.55) return { none: true };
  if (b && b.s >= 0.5 && a.s - b.s < 0.12) return { ambiguous: [a.o, b.o] };
  return { value: a.o };
}

export const BANKS = [
  { bank: 'SBI', branch: 'Purnia', ifsc: 'SBIN0PURN01' },
  { bank: 'SBI', branch: 'Jodhpur', ifsc: 'SBIN0JODH01' },
  { bank: 'Indian Bank', branch: 'Chennai', ifsc: 'IDIB0CHEN01' },
];
const BANK_WORDS = { 'SBI': ['sbi', 'esbiai', 'espiai', 'esbi', 'statebank', 'stetbank'], 'Indian Bank': ['indian', 'inthian', 'intian'] };
export function findBank(text) {
  const j = kw(text).join('');
  const said = Object.keys(BANK_WORDS).filter(b => BANK_WORDS[b].some(x => j.includes(x)));
  const r = matchOption(text, [...new Set(BANKS.map(b => b.branch))]);
  return BANKS.find(b => b.branch === r.value && (!said.length || said.includes(b.bank))) || null;
}

const STOP = keySet(['mera', 'meri', 'mere', 'naam', 'name', 'my', 'is', 'hai', 'he', 'hain', 'ka', 'ki', 'ke', 'ji', 'the', 'en', 'peyar', 'peru',
  'pita', 'pati', 'father', 'husband', 'papa', 'appa', 'kanavar', 'unka', 'uska', 'main', 'hoon', 'hu', 'mujhe', 'i', 'am', 'aapka', 'apka', 'of']);
export function cleanName(text) {
  const t = words(text).filter(x => !/\d/.test(x) && !STOP.has(key(x)));
  return t.length ? t.map(x => x[0].toUpperCase() + x.slice(1)).join(' ') : null;
}

const G = {
  Female: keySet(['mahila', 'aurat', 'orat', 'stri', 'istri', 'female', 'lady', 'ladies', 'woman', 'women', 'pen', 'penn', 'ladki']),
  Male: keySet(['purush', 'aadmi', 'admi', 'mard', 'male', 'man', 'men', 'gents', 'aan', 'an', 'ladka']),
  Other: keySet(['anya', 'other', 'tisra', 'transgender', 'tirunangai']),
};
export function gender(text) {
  const w = kw(text);
  return Object.keys(G).find(g => w.some(x => G[g].has(x))) || null;
}

// ---------- intents & commands ----------
export function intent(text) {
  const j = ' ' + kw(text).join(' ') + ' ';
  if (/kisan|kist|kisht|instalment|samanidhi|panam|kasu/.test(j)) return 'kisan';
  if (/pens|pench|vridh|vrdh|budhap|budap|form|forum/.test(j)) return 'pension';
  return null;
}

const TA_MARK = keySet(['vanakkam', 'pannanum', 'pannunga', 'pannu', 'venum', 'vendum', 'sollunga', 'enakku', 'enna', 'illa', 'tamil', 'tamizh',
  'aamaa', 'aamam', 'naan', 'panam', 'kasu', 'ungal', 'paakkanum', 'vanthucha', 'vandhucha', 'vanthatha']);
const HI_MARK = keySet(['hai', 'ki', 'ka', 'ke', 'nahi', 'nahin', 'mera', 'meri', 'mere', 'mujhe', 'kya', 'aayi', 'aaya', 'chahiye', 'bharna',
  'karna', 'hain', 'ho', 'se', 'ko', 'wala', 'wali', 'kist', 'apna', 'apni', 'namaste', 'hindi']);
const EN_MARK = keySet(['hello', 'i', 'want', 'my', 'check', 'please', 'the', 'is', 'what', 'fill', 'apply', 'english', 'need', 'did']);
const SCRIPT_LANG = [[/[\u0B80-\u0BFF]/, 'ta'], [/[\u0C00-\u0C7F]/, 'te'], [/[\u0980-\u09FF]/, 'bn'], [/[\u0A80-\u0AFF]/, 'gu'],
  [/[\u0C80-\u0CFF]/, 'kn'], [/[\u0D00-\u0D7F]/, 'ml'], [/[\u0A00-\u0A7F]/, 'pa']];
export function detectLang(text) {
  const sl = SCRIPT_LANG.find(([re]) => re.test(text));
  if (sl) return sl[1];
  const w = kw(text);
  if (w.some(x => TA_MARK.has(x) || (x.length > 4 && x.endsWith('num')))) return 'ta';
  if (/^[\x00-\x7F]*$/.test(text) && !w.some(x => HI_MARK.has(x)) && w.some(x => EN_MARK.has(x))) return 'en';
  return 'hi';
}

const YES = keySet(['haan', 'han', 'ha', 'haanji', 'hanji', 'ji', 'sahi', 'theek', 'thik', 'bilkul', 'yes', 'yeah', 'yep', 'ok', 'okay', 'correct',
  'right', 'aamaam', 'aama', 'sari', 'bhejo', 'bhej', 'bhejdo', 'send', 'submit', 'anuppu', 'anuppunga', 'zaroor', 'jarur', 'kardo',
  'avunu', 'sare', 'haudu', 'athe', 'sheri', 'hyan', 'ho', 'hoy', 'pathav', 'pampu', 'kalisu', 'ayakku']);
const NO = keySet(['nahi', 'nahin', 'nai', 'na', 'galat', 'no', 'nope', 'illa', 'illai', 'vendam', 'thappu', 'tappu', 'wrong', 'mat',
  'ledu', 'kadu', 'vaddu', 'beda', 'alla', 'venda', 'bhul', 'chuk']);
export function yesNo(text) {
  const w = kw(text);
  if (w.some(x => NO.has(x))) return 'no';
  if (w.some(x => YES.has(x))) return 'yes';
  return null;
}
// Final submit needs an explicit "send": "haan, bhejo" / "aamaam" / "yes, send".
export const strictSubmit = text => yesNo(text) === 'yes' && /bhej|send|submit|anup|amam|ama|jama|kardo/.test(kw(text).join(' '));

const FIELDS = [
  ['aadhaar', ['aadhaar', 'aadhar', 'adhar', 'athar']],
  ['mobile', ['mobile', 'mobail', 'mopail', 'phone', 'fon']],
  ['account', ['khata', 'account', 'akaunt', 'kanakku']],
  ['bank', ['bank', 'baink', 'ifsc', 'branch', 'shakha', 'penk', 'vanki']],
  ['relName', ['pita', 'pati', 'father', 'husband', 'papa', 'appa', 'kanavar']],
  ['name', ['naam', 'name', 'peyar', 'peru']],
  ['dob', ['janam', 'janm', 'tarikh', 'tareekh', 'date', 'birth', 'dob', 'umar', 'age', 'thethi', 'piranta', 'pirantha']],
  ['gender', ['ling', 'gender', 'paalinam']],
  ['state', ['rajya', 'rajy', 'state', 'pradesh', 'maanilam']],
  ['district', ['zila', 'jila', 'district', 'mavattam']],
  ['village', ['gaon', 'ganv', 'gav', 'gram', 'village', 'kiramam', 'giramam']],
  ['captcha', ['code', 'kod', 'captcha', 'kapcha']],
].map(([f, l]) => [f, keySet(l)]);
export function fieldFromText(text) {
  const w = kw(text);
  return FIELDS.find(([, s]) => w.some(x => s.has(x)))?.[0] || null;
}

const has = (w, list) => list.some(x => w.includes(key(x)));
export function command(text) {
  const w = kw(text), j = ' ' + w.join(' ') + ' ';
  if (has(w, ['galat', 'badlo', 'badal', 'badliye', 'change', 'thappu', 'tappu', 'wrong', 'sudharo'])) {
    const f = fieldFromText(text);
    if (f) return { edit: f };
  }
  if (w.length > 5) return null;
  const sw = has(w, ['mein', 'me', 'mai', 'bolo', 'boliye', 'switch', 'speak', 'language', 'bhasha', 'pesunga', 'pesu', 'in', 'lo', 'matladu', 'matladandi', 'bolun', 'bola', 'mathanadu', 'samsarikku', 'kotha']) || w.length === 1;
  if (sw && has(w, ['tamil', 'tamizh', 'thamizh'])) return { lang: 'ta' };
  if (sw && has(w, ['hindi'])) return { lang: 'hi' };
  if (sw && has(w, ['english', 'angrezi'])) return { lang: 'en' };
  for (const [l, names] of [['te', ['telugu']], ['bn', ['bangla', 'bengali']], ['mr', ['marathi']], ['gu', ['gujarati']],
    ['kn', ['kannada']], ['ml', ['malayalam']], ['pa', ['punjabi']]]) if (sw && has(w, names)) return { lang: l };
  if (has(w, ['profile', 'profail', 'jankari', 'details', 'vivaram', 'yaad']) || j.includes(' kya yaad ')) {
    if (has(w, ['mitao', 'mita', 'hatao', 'delete', 'bhool', 'bhul', 'forget', 'aliyunga', 'remove'])) return 'profile_delete';
    if (has(w, ['batao', 'bataiye', 'dikhao', 'show', 'sollu', 'sollunga', 'kya', 'what', 'tell'])) return 'profile_show';
  }
  if (j.includes(' band kar') || has(w, ['cancel', 'raththu', 'rathu', 'khatam'])) return 'cancel';
  if (has(w, ['ruko', 'ruk', 'rukiye', 'rukjao', 'stop', 'wait', 'niruthu', 'niruththu', 'niruthunga', 'thahro'])) return 'pause';
  if (j.includes(' fir se ') || has(w, ['dobara', 'repeat', 'again', 'firse', 'marupadiyum', 'marupatiyum', 'thirumba', 'thirumpa'])) return 'repeat';
  if (has(w, ['peeche', 'piche', 'pichhe', 'back', 'pinnadi', 'pinnati', 'pichla'])) return 'back';
  if (has(w, ['dheere', 'dhire', 'slow', 'slowly', 'mella', 'methuva', 'metuva', 'aaram'])) return 'slow';
  return null;
}

export const wantsAudio = text => has(kw(text), ['awaaz', 'awaz', 'aavaj', 'audio', 'odio', 'aatiyo', 'sunao', 'suno', 'sunaiye', 'sound', 'kelu', 'kekkanum']);

// Strip anything number-like before text could leave the device.
export function redact(text) {
  const t = String(text ?? '').split(/\s+/).filter(Boolean);
  const digit = x => /[\d०-९௦-௯]/.test(x);
  const numWord = x => { const n = numTok(words(x)[0]); return !!n && n.k !== 'raw'; };
  const out = [];
  for (let i = 0; i < t.length;) {
    if (digit(t[i])) { out.push('[NUMBER]'); while (i < t.length && digit(t[i])) i++; continue; }
    let j = i;
    while (j < t.length && numWord(t[j])) j++;
    if (j - i >= 3) { out.push('[NUMBER]'); i = j; } else out.push(t[i++]);
  }
  return out.join(' ');
}
