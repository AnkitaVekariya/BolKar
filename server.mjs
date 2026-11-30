// BolKaro server: serves the PWA and proxies the "brain" (Groq) so the key never reaches the phone.
// Zero dependencies. Starts fine without GROQ_API_KEY: the app then uses its on-device rules.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = +process.env.PORT || 3000;
const KEY = process.env.GROQ_API_KEY || '';
const FAST = process.env.GROQ_MODEL_FAST || 'openai/gpt-oss-20b';
const SMART = process.env.GROQ_MODEL_SMART || 'openai/gpt-oss-120b';
const ROOT = new URL('.', import.meta.url).pathname;
const PUBLIC = ['index.html', 'app.js', 'nlu.js', 'i18n.js', 'i18n.extra.js', 'manifest.webmanifest', 'icon.svg'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

const FACTS = `Facts you may use (do not invent others):
- PM-Kisan: Rs 6,000 per year to eligible farmer families, paid in 3 installments of Rs 2,000 directly to the bank account. Needs Aadhaar linked (seeded) to the bank account and e-KYC. Status can be checked with the registered mobile number and OTP.
- Old age pension (state social security): usually for people aged 60 or above. Needs Aadhaar, bank account with IFSC, age proof, and address (state, district, village). Amount differs by state.
- If a payment is on hold, the common fix is linking Aadhaar to the bank account at the bank branch or a CSC (Common Service Centre) and completing e-KYC.
- BolKaro is not a government service. It never asks for money, UPI PIN or passwords. OTPs are only typed into the official portal.`;

const LANGS = 'hi (Hindi), ta (Tamil), te (Telugu), bn (Bengali), mr (Marathi), gu (Gujarati), kn (Kannada), ml (Malayalam), pa (Punjabi), en (English)';

// Each task = one strict-JSON contract. The state machine in app.js stays in charge of the flow.
const TASKS = {
  route: {
    model: FAST,
    system: `You route requests for BolKaro, a voice assistant that helps Indian citizens use government portals.
Utterances may mix languages (Hinglish, Tanglish) and come from speech recognition, so expect errors.
Numbers are replaced by [NUMBER]. Reply ONLY with JSON:
{"intent": "kisan" | "pension" | "question" | "profile_show" | "profile_delete" | "other",
 "lang": one of ${LANGS} — the language the user speaks,
 "confidence": 0..1}
kisan = checking PM-Kisan installment/payment status. pension = applying for old-age pension / filling the pension form.
question = asking for information (eligibility, amounts, documents, how things work). If the user ASKS something about a scheme (kya chahiye, kitna, kab, kaise, kaun, what, how much, which documents), the intent is question even when it mentions pension or kisan; only a request to check status or to fill/apply is kisan/pension. profile_show = asks what BolKaro remembers about them.
profile_delete = asks to forget / delete their saved details.`,
  },
  answer: {
    model: SMART,
    system: `You are BolKaro, a kind voice assistant for Indian citizens with little reading experience.
Answer the question in at most 2 short spoken sentences, in the language code given as "lang". ALWAYS write in that language's native script (Hindi and Marathi in Devanagari, Tamil in Tamil script, etc.), even if the user typed in Latin letters, because a text-to-speech voice will read it aloud. Write numbers as digits.
Use simple everyday words. No markdown, no lists, no URLs. ${FACTS}
If you do not know, say so and suggest the nearest CSC centre. End with one short sentence in the same language offering to check Kisan status or fill the pension form.
Reply ONLY with JSON: {"answer": "..."}`,
  },
  extract: {
    model: FAST,
    system: `You extract one form field from a speech-recognised utterance (may be any Indian language or mixed, with recognition errors).
Input JSON has "field" (what was asked), optional "options" (allowed values), and "text". Numbers are hidden as [NUMBER].
Rules: For "name"/"relName" return the person's name only, in Latin letters, title case (e.g. "Kamla Devi"), without words like "mera naam", "hai", "ji".
For fields with options return exactly one option string from the list, or "" if unclear.
For "confirm" return "yes", "no" or "" (unclear); if the user says some field is wrong, put that field id in "edit"
(one of name, relName, dob, gender, mobile, aadhaar, state, district, village, account, bank).
Reply ONLY with JSON: {"value": "...", "edit": "", "confidence": 0..1}`,
  },
  translate: {
    model: SMART,
    system: `Translate the JSON values into the target language for a voice assistant used by rural Indian citizens.
Use simple spoken words in native script. Keep {placeholders}, "IFSC", "OTP", "SBI", "CSC", "e-KYC", numbers and the ✓ sign unchanged.
Reply ONLY with JSON with the same keys.`,
  },
};

async function groq(task, payload) {
  const t = TASKS[task];
  const body = {
    model: t.model, temperature: 0, max_completion_tokens: task === 'translate' ? 8000 : 400,
    response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: t.system }, { role: 'user', content: JSON.stringify(payload) }],
  };
  if (t.model.includes('gpt-oss')) body.reasoning_effort = 'low';
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(task === 'translate' ? 60000 : 8000),
  });
  if (!r.ok) throw new Error(`groq ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return JSON.parse((await r.json()).choices[0].message.content);
}

const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

async function readJson(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 64000) throw new Error('too large'); }
  return JSON.parse(s || '{}');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/health') return send(res, 200, { brain: !!KEY, fast: FAST, smart: SMART });
    if (url.pathname === '/api/brain' && req.method === 'POST') {
      if (!KEY) return send(res, 503, { error: 'GROQ_API_KEY not set' });
      const { task, payload } = await readJson(req);
      if (!TASKS[task]) return send(res, 400, { error: 'unknown task' });
      // Second privacy guard: the app already redacts; refuse anything that still carries a long digit run.
      if (task !== 'translate' && /\d{4,}/.test(JSON.stringify(payload))) return send(res, 400, { error: 'raw digits refused' });
      const t0 = Date.now();
      const out = await groq(task, payload);
      return send(res, 200, { ...out, ms: Date.now() - t0, model: TASKS[task].model });
    }
    // static files (only the app's own files)
    let p = normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, '') || 'index.html';
    if (!(PUBLIC.includes(p) || /^portal\/[\w-]+\.(html|css)$/.test(p))) p = 'index.html';
    const buf = await readFile(join(ROOT, p));
    res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch (e) {
    console.error(url.pathname, e.message);
    send(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => console.log(`BolKaro on http://localhost:${PORT}  brain: ${KEY ? `Groq (${FAST} / ${SMART})` : 'off (GROQ_API_KEY not set, using on-device rules)'}`));
