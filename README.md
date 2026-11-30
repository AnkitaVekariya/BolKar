# BolKaro (बोलकरो)

**Government websites you can use by speaking.** Say what you need in any of 10 Indian languages. BolKaro opens the portal, fills the form one field at a time, reads every detail back and submits only when you say "haan, bhejo". Then it speaks the result.

This prototype covers two complete tasks on a bundled **sandbox portal**, and can answer questions about the schemes:

| Task | What happens |
|---|---|
| **Kisan installment status** | "Meri kisan wali kist aayi ki nahi?" → mobile number → OTP (fake SMS) → "अच्छी खबर! 2,000 रुपये 12 नवंबर को आ गए" → WhatsApp receipt |
| **Old-age pension form** (3 pages) | Name, father/husband, date of birth, gender, mobile, Aadhaar → state/district/village → account (said twice), IFSC from "SBI Purnia", CAPTCHA (enlarged / audio) → read-back in 3 groups → Application ID spoken twice → receipt |
| **Questions** | "PM kisan mein saal ka kitna paisa milta hai?" → "PM Kisan में हर साल 6,000 रुपये मिलते हैं…" |

> The portal is a local demo ("SANDBOX – Not a government website"). It uses no real government site, emblem or data.

## Run it

```bash
git clone https://github.com/AnkitaVekariya/BolKar.git && cd BolKar
docker compose up --build
```

Open **http://localhost:3000** in **Chrome** (desktop or Android) and tap the big mic.

- **No keys needed.** Without a `.env` file the app starts normally. The demo drawer shows "Brain: key not set" and the on-device rules handle everything.
- **To turn on the brain:** run `cp .env.example .env`, put a free Groq key (https://console.groq.com) in it, and restart.
- **Without Docker:** `npm start` (Node 20.6+).
- Speech recognition needs Chrome or Edge on `localhost` or `https`. In other browsers, type what the user says in the demo drawer.

Tests for the on-device parsing:

```bash
node test.mjs
```

### Demo data

- Kisan mobiles: `9876543210` (₹2,000 credited 12-11-2026, SBI Purnia), `9123456780` (on hold, Aadhaar not linked). The OTP is always `123456`.
- Demo Aadhaar (passes the Verhoeff check): `2345 6789 0124`
- Banks: SBI Purnia, SBI Jodhpur, Indian Bank Chennai

### Demo drawer

Tap the **बोलकरो** logo 3 times, or open `/?demo`. The drawer shows:

- brain status (Groq models, or "key not set")
- a **latency log**: time from the user going quiet to BolKaro's voice starting, the endpoint delay, and brain time
- a voice barge-in switch, a noisy-street simulation and slow mode
- a box to type what the user says
- the **LLM payload log**, with a live counter of raw sensitive digits sent (it stays at 0)

## Things to try

- "Meri kisan wali kist aayi ki nahi?" (Hindi; the menu is skipped because the task is understood)
- "pension form fill pannanum" (Tanglish → Tamil replies), "నా పెన్షన్ ఫారం నింపాలి" (Telugu)
- Ask a question: "pension ke liye kya kya chahiye?"
- Date of birth "unees sau atthavan" → **01/01/1958**, and you're told only the year was used
- District "Arriya" → **"Araria या Arwal?"** with two big buttons
- Say a 9-digit mobile → "मोबाइल नंबर 10 अंक का होता है, मैंने 9 सुने", then 4-digit chunks, then the keypad
- During the read-back say "zila galat hai" → only the district is asked again
- **Talk over BolKaro** while it's speaking → it stops and listens
- **Memory:** finish a pension form and say "haan" to saving. Next time it offers to reuse the details. Save a second person, and it asks "यह किसके लिए है?" with both names. Say "mera profile batao" to hear what it remembers, or "profile mitao" to erase everything. 👤 in the header shows the same list.
- At any point: **ruko** (pause), **phir se** (repeat), **peeche** or the Android back button (go back), **dheere** (slower), **band karo** (cancel), "Tamil mein bolo" / "Telugu lo matladu" (switch language)

## How it works

```text
 mic ─► Chrome speech-to-text (10 languages) ─► BolKaro endpointing (0.8s / 1.3s numbers / 2.2s slow)
                                                   │
                       on-device NLU (nlu.js) ◄────┘  numbers, dates, Aadhaar, OTP: parsed here, never sent
                                │ rules can't tell?
                                ▼
         server.mjs ─► Groq brain (strict JSON): route · answer · extract     ← sees only [NUMBER] placeholders
                                │
         fixed step machine (app.js) ─► fills the portal via injected JS, amber highlight
                                │
 speaker ◄─ text-to-speech (0.9× / 0.75×) ◄─ native-script caption      ✋ voice barge-in stops it instantly
```

- **Screen:** the portal sits in the top 45% (an iframe standing in for the WebView, locked to the sandbox pages). The voice deck takes the bottom 55%, with large captions and an 84px mic: blue = idle, green = listening, amber = thinking, purple = speaking.
- **Flow:** a fixed step list ([app.js](app.js)) owns flow, validation, back, edit and retries. The LLM never drives the form.
- **Brain** ([server.mjs](server.mjs), Groq):
  - `gpt-oss-20b` routes intent and language and extracts fields. It answers in about 0.5s.
  - `gpt-oss-120b` answers questions in about 0.8s, using a fact sheet so it can't invent amounts.
  - The rules run first, so most turns don't call the brain at all.
  - The key lives only on the server. The server also refuses any request that still contains 4 or more digits.
- **Latency and barge-in:**
  - BolKaro decides itself when the user has finished speaking, instead of waiting for Chrome. It ends a turn after 0.8s of quiet normally, 1.3s while numbers are being read, and 2.2s in slow mode.
  - While BolKaro talks, an echo-cancelled mic watches for the user's voice. It learns how loud its own voice leaks back in the first 350ms. Speech that is clearly louder than that stops playback, and listening starts at once.
- **Languages:** Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi and English.
  - Distinct scripts are detected on the device. Devanagari and Latin text, which could be Hindi, Marathi or English, is identified by the brain.
  - Hindi, Tamil and English lines are hand-written. The other 7 languages were machine-translated once with `tools/translate.mjs`, checked for wrong-script letters and missing placeholders with `tools/check-i18n.mjs`, and committed. They need native review.
  - Transliteration covers all 9 Indic scripts.
- **Memory:**
  - Several people can be saved (self, mother…), encrypted with AES-GCM through WebCrypto, using a non-extractable key in IndexedDB.
  - Only name, father/husband, date of birth, gender, mobile and address are kept. **Aadhaar and account numbers are never saved.**
  - Autofilled values are still read back before submitting. "profile mitao" or 🗑 erases them (DPDP right to erasure).
- **When things go wrong:**
  - A noisy room gets a warning, and numbers are taken in 4-digit chunks.
  - After silence it says "मैं सुन रहा हूँ", then goes idle without losing progress.
  - Failed answers escalate: first a specific error with an example, then chunks or the options read aloud, then the keypad or buttons. Uncertain values are never filled.
- **Safety:** nothing is submitted without "haan, bhejo" / "aamaam" or ✓. The CAPTCHA is shown enlarged or played as audio, and the app never solves it.

## What's next (production path)

| Today | Next |
|---|---|
| Chrome speech-to-text | Wispr Flow streaming API (the field-context payload is already built and logged on every listen) or Sarvam Saarika |
| Device text-to-speech | Sarvam Bulbul for natural voices in all languages |
| Installable PWA + iframe portal | Android app (Expo WebView + `injectJavaScript`), with the same flow code |
| Fake SMS banner | Android SMS User Consent API |
| Machine-translated strings for 7 languages | Native-speaker review |

## Files

```text
index.html           app shell and styles
app.js               voice loop, endpointing, barge-in, step machine, portal driver, brain client, memory
nlu.js               on-device parsing (pure functions)
i18n.js              spoken lines (hi/ta/en hand-written) + i18n.extra.js (7 more languages)
server.mjs           static server + Groq brain proxy (zero dependencies)
portal/              bundled sandbox "Demo Seva Portal" (English only)
tools/               translation generator and checker
test.mjs             node test.mjs
```

Not affiliated with any government body. All portal data is fictional.
