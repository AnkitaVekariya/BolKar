# BolKaro (बोलकरो)

**Government websites you can use by speaking.** You say what you need in Hindi, Tamil or English. BolKaro opens the portal, fills the form one field at a time, reads every detail back to you and only submits when you say "haan, bhejo". It then speaks the result.

This is the Round 2 working prototype. It covers two complete tasks on a bundled **sandbox portal**:

| Task | What happens |
|---|---|
| **Kisan installment status** | "Meri kisan wali kist aayi ki nahi?" → mobile number → OTP (fake SMS) → "Achhi khabar! 2,000 rupaye 12 November ko aa gaye" → WhatsApp receipt |
| **Old-age pension form** (3 pages) | Name, father/husband, date of birth, gender, mobile, Aadhaar → state/district/village dropdowns → account (said twice), IFSC from "SBI Purnia", CAPTCHA (enlarged / audio) → read-back in 3 groups → Application ID spoken twice → receipt |

> The portal is a local demo ("SANDBOX – Not a government website"). It uses no real government site, emblem or data.

## Run it (no keys, no .env needed)

```bash
git clone https://github.com/AnkitaVekariya/BolKar.git && cd BolKar
docker compose up --build
```

Open **http://localhost:3000** in **Chrome** (desktop or Android) and tap the big mic.

Without Docker, run `python3 -m http.server 3000` from the repo folder instead.

Speech recognition needs Chrome or Edge on `localhost` or `https`. In other browsers you can type what the user says in the demo drawer. The app uses no environment variables and no API keys.

Tests for the speech parsing (numbers, dates, fuzzy dropdowns, Aadhaar checksum, commands, privacy redaction):

```bash
node test.mjs
```

### Demo data
- Kisan mobiles: `9876543210` (₹2,000 credited 12-11-2026, SBI Purnia), `9123456780` (on hold, Aadhaar not linked). OTP is always `123456`.
- Demo Aadhaar (passes the Verhoeff check): `2345 6789 0124`
- Banks: SBI Purnia, SBI Jodhpur, Indian Bank Chennai

### Hidden demo drawer
Tap the **बोलकरो** logo 3 times, or open `/?demo`. In the drawer you can:
- simulate a noisy street, which triggers the noise warning and 4-digit chunking
- turn on slow mode (0.75× speech)
- type what the user says
- see the **LLM payload log**, with a live counter of raw sensitive digits sent (it stays at 0)
- see the speech context (active field and its options) sent with each listen

## Things to try
- "Meri kisan wali kist aayi ki nahi?" (Hindi; the task is understood, so the menu is skipped)
- "pension form fill pannanum" (Tanglish; replies switch to Tamil)
- Date of birth "unees sau atthavan" → **01/01/1958**, and you are told only the year was used
- District "Arriya" → **"Araria या Arwal?"** with two big buttons
- Say a 9-digit mobile → "Mobile number 10 अंक का होता है, मैंने 9 सुने", then chunks, then the keypad
- During the read-back say "zila galat hai" → only the district is asked again, then the read-back resumes
- At any point: **ruko** (pause), **phir se** (repeat), **peeche** or the Android back button (go back), **dheere** (slower), **band karo** (cancel), "Tamil mein bolo" (switch language)

## How it works

```
 mic ─► speech-to-text (hi-IN / ta-IN / en-IN) ─► on-device NLU (nlu.js) ─► fixed step machine (app.js)
                                                     │                          │
                                     numbers, dates, Aadhaar never leave      fills the portal page via injected JS,
                                     the device; LLM sees only placeholders    highlights the active field in amber
                                                                                │
 speaker ◄── text-to-speech (0.9×, 0.75× slow) ◄── native-script caption ◄─────┘
```

- **Screen:** the portal sits in the top 45% (an iframe standing in for the WebView, locked to the sandbox pages). The voice deck takes the bottom 55%: large captions and an 84px mic whose colour shows the state (blue = idle, green = listening, amber = thinking, purple = speaking).
- **Brain:** a fixed step list ([app.js](app.js)) controls flow, validation, back, edit and retries. Understanding happens on the device ([nlu.js](nlu.js)): Devanagari and Tamil transliteration with Hindi schwa deletion, Hindi/English/Tamil number words ("double five", "unees sau atthavan"), phonetic fuzzy matching for dropdowns, and Verhoeff validation for Aadhaar.
- **When things go wrong:** the mic RMS is checked before each task and a noisy room gets a warning plus chunked numbers. After silence it says "मैं सुन रहा हूँ" and then goes idle without losing progress. Failed answers escalate: a specific error and example first, then chunks or the options read aloud, then the keypad or buttons with "parivaar wale ko phone dijiye". Uncertain values are never filled.
- **Privacy:**
  - Mobile, OTP, Aadhaar, account and date of birth are parsed on the device and bypass the LLM path.
  - Anything that does go to the LLM path is redacted to `[NUMBER]` first.
  - The saved profile is encrypted with AES-GCM (WebCrypto, with a non-extractable key in IndexedDB). Only name, address and mobile are saved, and only after the user agrees. Aadhaar and account numbers are never saved.
  - Nothing is submitted without the user saying "haan, bhejo" / "aamaam" or pressing ✓.
  - The CAPTCHA is shown enlarged and can be played as audio, but the app never solves it.

## What this prototype simplifies (and the production path)

| Round 1 plan | In this prototype | Next step |
|---|---|---|
| React Native + Expo app with a WebView | Installable PWA; the portal runs in an iframe | Wrap the same flow in an Expo WebView (`injectJavaScript`) |
| Wispr Flow streaming STT, given field context | Chrome Web Speech API. The field context is already built and logged for each listen | Send that context to Wispr Flow |
| Sarvam Bulbul TTS | Device `speechSynthesis` at 0.9× / 0.75× | Use Bulbul for natural Hindi and Tamil voices |
| LLM (strict JSON) for intent | Rule-based intent on the device. The redacted payload an LLM would receive is logged | Call the LLM with exactly that payload |
| Android SMS consent for OTP | Fake SMS banner | SMS User Consent API |
| 2.0s / 3.0s end-of-speech timers | The browser's own end-of-speech detection; slow mode adds 4-digit chunking | Streaming STT with custom silence timers |

The Tamil strings are a best effort and still need review by a native speaker.

## Files

```
index.html          app shell and styles
app.js              voice loop, step machine, portal driver, privacy log, encrypted profile
nlu.js              on-device parsing (pure functions)
i18n.js             every spoken line in Hindi / Tamil / English
portal/             bundled sandbox "Demo Seva Portal" (English only)
test.mjs            node test.mjs
```

Not affiliated with any government body. All portal data is fictional.
