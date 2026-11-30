import { EXTRA } from './i18n.extra.js';

// Every spoken line, in Hindi / Tamil / English. {x} = parameter.
// A key ending in _say overrides what is spoken (caption stays as the base key).
export const STR = {
  welcome: { hi: 'नमस्ते • வணக்கம் • Hello', ta: 'नमस्ते • வணக்கம் • Hello', en: 'नमस्ते • வணக்கம் • Hello' },
  perm: { hi: 'नमस्ते! बोलकरो आपकी आवाज़ से काम करता है। माइक के लिए स्क्रीन पर Allow दबाइए।', ta: 'வணக்கம்! மைக்கிற்கு Allow அழுத்துங்க.', en: 'Hello! BolKaro works by voice. Tap Allow for the microphone.' },
  micDenied: { hi: 'माइक की इजाज़त नहीं मिली। नीचे के बटन से भी काम हो सकता है।', ta: 'மைக் அனுமதி கிடைக்கல. கீழே உள்ள பட்டன்களைப் பயன்படுத்தலாம்.', en: 'Microphone permission was denied. You can still use the buttons below.' },
  greet: { hi: 'नमस्ते! வணக்கம்! Hello!\nअपनी भाषा में बोलिए', ta: 'नमस्ते! வணக்கம்! Hello!\nஉங்க மொழியில் பேசுங்க', en: 'नमस्ते! வணக்கம்! Hello!\nSpeak in your language' },
  greet_say: { hi: 'नमस्ते! वणक्कम! हेलो! अपनी भाषा में बोलिए।', ta: 'வணக்கம்! உங்க மொழியில் பேசுங்க.', en: 'Namaste! Vanakkam! Hello! Speak in your language.' },
  homeCap: { hi: 'माइक दबाइए और बोलिए', ta: 'மைக்கை அழுத்தி பேசுங்க', en: 'Tap the mic and speak' },
  menu: { hi: 'किसान किस्त का स्टेटस देखना है, या पेंशन फॉर्म भरना है?', ta: 'கிசான் பணம் ஸ்டேட்டஸ்-ஆ, இல்ல பென்ஷன் ஃபார்ம்-ஆ?', en: 'Kisan installment status, or pension form?' },
  menuRetry: { hi: 'माफ़ कीजिए, समझ नहीं आया। किसान किस्त, या पेंशन फॉर्म बोलिए, या तस्वीर दबाइए।', ta: 'மன்னிக்கவும், புரியல. கிசான் பணம், அல்லது பென்ஷன் ஃபார்ம் சொல்லுங்க, அல்லது படத்தை அழுத்துங்க.', en: "Sorry, I didn't get that. Say Kisan status or Pension form, or tap a picture." },
  noise: { hi: 'शोर ज़्यादा है, फ़ोन मुँह के पास लाइए। नंबर चार-चार अंक करके लूँगा।', ta: 'சத்தம் அதிகமா இருக்கு, போனை வாய்க்கு அருகில் வையுங்க. நம்பரை நாலு நாலு இலக்கமா கேட்கிறேன்.', en: "It's noisy. Hold the phone close to your mouth. I'll take numbers four digits at a time." },
  listening: { hi: 'मैं सुन रहा हूँ।', ta: 'நான் கேட்டுக்கிட்டு இருக்கேன்.', en: "I'm listening." },
  idle: { hi: 'ठीक है, जब तैयार हों तब माइक दबाइए। आपकी जानकारी सुरक्षित है।', ta: 'சரி, தயாரானதும் மைக்கை அழுத்துங்க. உங்க விவரங்கள் பாதுகாப்பா இருக்கு.', en: "Okay, tap the mic when you're ready. Your progress is kept." },
  paused: { hi: 'रुक गया हूँ। आगे के लिए माइक दबाइए।', ta: 'நிறுத்திட்டேன். தொடர மைக்கை அழுத்துங்க.', en: 'Paused. Tap the mic to continue.' },
  slowOn: { hi: 'ठीक है, अब धीरे बोलूँगा।', ta: 'சரி, இனி மெதுவா பேசுறேன்.', en: "Okay, I'll speak slower." },
  cancelled: { hi: 'ठीक है, काम रद्द कर दिया।', ta: 'சரி, ரத்து செய்துவிட்டேன்.', en: 'Okay, cancelled.' },
  oops: { hi: 'कुछ गड़बड़ हो गई। फिर से कोशिश कीजिए।', ta: 'ஏதோ தவறு நடந்தது. மறுபடியும் முயற்சி செய்யுங்க.', en: 'Something went wrong. Please try again.' },
  anythingElse: { hi: 'काम हो गया। और कुछ हो तो माइक दबाइए।', ta: 'வேலை முடிஞ்சது. வேற ஏதாவது வேணும்னா மைக்கை அழுத்துங்க.', en: 'All done. Tap the mic if you need anything else.' },

  confirm: { hi: '{v}। सही है?', ta: '{v}. சரியா?', en: '{v}. Is that correct?' },
  yesNoAgain: { hi: 'हाँ या ना बोलिए, या नीचे बटन दबाइए।', ta: 'ஆமாம் அல்லது இல்லை சொல்லுங்க, அல்லது கீழே பட்டனை அழுத்துங்க.', en: 'Say yes or no, or tap a button below.' },
  okAgain: { hi: 'ठीक है, फिर से बोलिए।', ta: 'சரி, மறுபடியும் சொல்லுங்க.', en: 'Okay, please say it again.' },
  okVal: { hi: 'ठीक है, {v}।', ta: 'சரி, {v}.', en: 'Okay, {v}.' },
  lowConf: { hi: 'ठीक से सुनाई नहीं दिया।', ta: 'சரியா கேட்கல.', en: "I didn't hear that clearly." },
  useProfile: { hi: 'पिछली बार की जानकारी मिली: {name}, {district}। वही इस्तेमाल करूँ?', ta: 'போன முறை விவரம் இருக்கு: {name}, {district}. அதையே பயன்படுத்தட்டுமா?', en: 'I found your saved details: {name}, {district}. Shall I use them?' },
  useMobile: { hi: 'आपका सेव किया नंबर {v} है। वही इस्तेमाल करूँ?', ta: 'சேமித்த நம்பர் {v}. அதையே பயன்படுத்தட்டுமா?', en: 'Your saved number is {v}. Use it?' },

  askMobile: { hi: 'अपना मोबाइल नंबर बोलिए।', ta: 'உங்க மொபைல் நம்பரைச் சொல்லுங்க.', en: 'Please say your mobile number.' },
  otpSent: { hi: 'मैंने OTP मँगवा दिया है। फ़ोन पर आया OTP बोलिए।', ta: 'OTP அனுப்பச் சொல்லிட்டேன். போனில் வந்த OTP-யைச் சொல்லுங்க.', en: "I've requested the OTP. Please say the OTP you received." },
  badOtp: { hi: 'OTP गलत है।', ta: 'OTP தவறு.', en: 'That OTP is wrong.' },
  kPaid: { hi: 'अच्छी खबर! {amt} रुपये {date} को आपके {bank} खाते में आ गए हैं।', ta: 'நல்ல செய்தி! {amt} ரூபாய் {date} அன்று உங்க {bank} கணக்கில் வந்துவிட்டது.', en: 'Good news! Rupees {amt} were credited to your {bank} account on {date}.' },
  kHold: { hi: 'आपकी किस्त अभी रुकी हुई है। कारण: आधार आपके बैंक खाते से जुड़ा नहीं है। अपने बैंक या नज़दीकी CSC केंद्र पर आधार लिंक और e-KYC करवाइए, फिर किस्त आ जाएगी।', ta: 'உங்க தவணை நிறுத்தி வைக்கப்பட்டிருக்கு. காரணம்: ஆதார் உங்க வங்கிக் கணக்குடன் இணைக்கப்படவில்லை. வங்கி அல்லது அருகிலுள்ள CSC மையத்தில் ஆதார் இணைத்து e-KYC செய்யுங்க.', en: 'Your installment is on hold because Aadhaar is not linked to your bank account. Visit your bank or the nearest CSC to link Aadhaar and complete e-KYC.' },
  kNone: { hi: 'इस नंबर पर कोई किसान रिकॉर्ड नहीं मिला।', ta: 'இந்த நம்பரில் எந்தப் பதிவும் இல்லை.', en: 'No Kisan record was found for this number.' },
  share: { hi: 'रसीद व्हाट्सऐप पर परिवार को भेजूँ?', ta: 'ரசீதை வாட்ஸ்அப்பில் குடும்பத்துக்கு அனுப்பட்டுமா?', en: 'Shall I share the receipt with your family on WhatsApp?' },
  shareTap: { hi: 'हरा व्हाट्सऐप बटन दबाइए।', ta: 'பச்சை வாட்ஸ்அப் பட்டனை அழுத்துங்க.', en: 'Tap the green WhatsApp button.' },
  saveOfferMobile: { hi: 'अगली बार के लिए यह मोबाइल नंबर इसी फ़ोन पर सुरक्षित रख लूँ?', ta: 'அடுத்த முறைக்காக இந்த மொபைல் நம்பரை இந்த போனில் வைக்கட்டுமா?', en: 'Shall I keep this mobile number on this phone for next time?' },
  saveOffer: { hi: 'अगली बार के लिए नाम, पता और मोबाइल इसी फ़ोन पर सुरक्षित रख लूँ? आधार और खाता नंबर कभी सेव नहीं होंगे।', ta: 'அடுத்த முறைக்காக பெயர், முகவரி, மொபைல் இந்த போனில் பாதுகாப்பா வைக்கட்டுமா? ஆதார், கணக்கு எண் சேமிக்கப்படாது.', en: 'Shall I keep your name, address and mobile on this phone for next time? Aadhaar and account numbers are never saved.' },
  saved: { hi: 'सेव कर लिया।', ta: 'சேமிச்சிட்டேன்.', en: 'Saved.' },

  askName: { hi: 'आवेदक का पूरा नाम बोलिए।', ta: 'விண்ணப்பதாரரின் முழுப் பெயரைச் சொல்லுங்க.', en: "Please say the applicant's full name." },
  askRel: { hi: 'पिता या पति का नाम बोलिए।', ta: 'அப்பா அல்லது கணவர் பெயரைச் சொல்லுங்க.', en: "Please say the father's or husband's name." },
  askDob: { hi: 'जन्म तारीख बोलिए। जैसे, पंद्रह अगस्त उन्नीस सौ अट्ठावन।', ta: 'பிறந்த தேதியைச் சொல்லுங்க. உதாரணம், பதினைந்து ஆகஸ்ட் 1958.', en: 'Please say the date of birth, like 15 August 1958.' },
  askGender: { hi: 'आप महिला हैं या पुरुष?', ta: 'நீங்க பெண்ணா, ஆணா?', en: 'Are you female or male?' },
  askAadhaar: { hi: 'बारह अंक का आधार नंबर बोलिए।', ta: 'பன்னிரண்டு இலக்க ஆதார் எண்ணைச் சொல்லுங்க.', en: 'Please say your 12-digit Aadhaar number.' },
  askState: { hi: 'कौन सा राज्य? बिहार, राजस्थान या तमिलनाडु?', ta: 'எந்த மாநிலம்? பீகார், ராஜஸ்தான், அல்லது தமிழ்நாடு?', en: 'Which state? Bihar, Rajasthan or Tamil Nadu?' },
  askDistrict: { hi: 'कौन सा ज़िला?', ta: 'எந்த மாவட்டம்?', en: 'Which district?' },
  askVillage: { hi: 'कौन सा गाँव?', ta: 'எந்த கிராமம்?', en: 'Which village?' },
  askAccount: { hi: 'बैंक खाता नंबर बोलिए।', ta: 'வங்கிக் கணக்கு எண்ணைச் சொல்லுங்க.', en: 'Please say your bank account number.' },
  askAccount2: { hi: 'पक्का करने के लिए खाता नंबर एक बार फिर बोलिए।', ta: 'உறுதி செய்ய, கணக்கு எண்ணை இன்னொரு முறை சொல்லுங்க.', en: 'To be sure, please say the account number once more.' },
  askBank: { hi: 'कौन सा बैंक और कौन सी ब्रांच? जैसे, एस बी आई पूर्णिया।', ta: 'எந்த வங்கி, எந்தக் கிளை? உதாரணம், இந்தியன் பேங்க் சென்னை.', en: 'Which bank and branch? For example, SBI Purnia.' },
  bankConfirm: { hi: '{bank}, {branch} ब्रांच, IFSC {ifsc}। सही है?', ta: '{bank}, {branch} கிளை, IFSC {ifsc}. சரியா?', en: '{bank}, {branch} branch, IFSC {ifsc}. Correct?' },
  askCaptcha: { hi: 'स्क्रीन पर बड़े अंकों में एक कोड दिख रहा है। उसे बोलिए। सुनना हो तो आवाज़ बोलिए।', ta: 'திரையில் பெரிய எண்களில் ஒரு குறியீடு தெரியுது. அதைச் சொல்லுங்க. கேட்கணும்னா ஆடியோ சொல்லுங்க.', en: 'A code is shown in large numbers on screen. Please read it out. Say audio to hear it.' },
  captchaWrong: { hi: 'कोड गलत था। नया कोड दिख रहा है।', ta: 'குறியீடு தவறு. புதிய குறியீடு தெரியுது.', en: 'The code was wrong. A new code is shown.' },

  errDigits: { hi: '{label} {n} अंक का होता है, मैंने {got} सुने।', ta: '{label} {n} இலக்கம் இருக்கணும், நான் {got} தான் கேட்டேன்.', en: '{label} should have {n} digits, I heard {got}.' },
  errChunk: { hi: 'मुझे {n} अंक चाहिए, मैंने {got} सुने।', ta: '{n} இலக்கம் வேண்டும், நான் {got} கேட்டேன்.', en: 'I need {n} digits, I heard {got}.' },
  errAadhaar: { hi: 'यह आधार नंबर सही नहीं लगता, शायद एक अंक गलत सुना।', ta: 'இந்த ஆதார் எண் சரியா தெரியல, ஒரு இலக்கம் தவறா இருக்கலாம்.', en: "That Aadhaar number doesn't look valid; a digit may be wrong." },
  errAccMatch: { hi: 'दोनों खाता नंबर मेल नहीं खाते। फिर से बोलिए।', ta: 'இரண்டு கணக்கு எண்களும் பொருந்தல. மறுபடியும் சொல்லுங்க.', en: "The two account numbers don't match. Let's try again." },
  errName: { hi: 'नाम ठीक से सुनाई नहीं दिया। जैसे, कमला देवी।', ta: 'பெயர் சரியா கேட்கல. உதாரணம், லக்ஷ்மி.', en: "I didn't catch the name. For example, Kamla Devi." },
  errDob: { hi: 'तारीख समझ नहीं आई। जैसे, पंद्रह अगस्त अट्ठावन, या सिर्फ़ साल।', ta: 'தேதி புரியல. உதாரணம், 15 ஆகஸ்ட் 1958, அல்லது வருடம் மட்டும்.', en: "I didn't get the date. For example, 15 August 1958, or just the year." },
  errChoice: { hi: 'समझ नहीं आया।', ta: 'புரியல.', en: "I didn't understand." },
  errBank: { hi: 'यह बैंक ब्रांच नहीं मिली। एस बी आई पूर्णिया, एस बी आई जोधपुर, या इंडियन बैंक चेन्नई में से बोलिए।', ta: 'அந்த வங்கிக் கிளை கிடைக்கல. SBI பூர்ணியா, SBI ஜோத்பூர், அல்லது இந்தியன் பேங்க் சென்னை, இதில் ஒன்றைச் சொல்லுங்க.', en: "I couldn't find that branch. Say SBI Purnia, SBI Jodhpur or Indian Bank Chennai." },
  options: { hi: 'विकल्प हैं: {list}। इनमें से बोलिए या बटन दबाइए।', ta: 'தேர்வுகள்: {list}. ஒன்றைச் சொல்லுங்க அல்லது பட்டனை அழுத்துங்க.', en: 'The options are: {list}. Say one or tap a button.' },
  choose2: { hi: '{a} या {b}?', ta: '{a}-ஆ, {b}-ஆ?', en: '{a} or {b}?' },
  family: { hi: 'नीचे बटन से दबाइए, या परिवार वाले को फ़ोन दीजिए। आपकी जानकारी सुरक्षित है।', ta: 'கீழே உள்ள பட்டன்களை அழுத்துங்க, அல்லது குடும்பத்தில் ஒருவரிடம் போனைக் கொடுங்க. விவரங்கள் பாதுகாப்பா இருக்கு.', en: 'Use the buttons below, or hand the phone to a family member. Your progress is kept.' },
  chunkFirst: { hi: 'पहले चार अंक बोलिए।', ta: 'முதல் நாலு இலக்கம் சொல்லுங்க.', en: 'Say the first four digits.' },
  chunkNext: { hi: 'अब अगले चार अंक।', ta: 'அடுத்த நாலு இலக்கம்.', en: 'Now the next four digits.' },
  chunkLast: { hi: 'अब आखिरी {k} अंक।', ta: 'கடைசி {k} இலக்கம்.', en: 'Now the last {k} digits.' },
  dobYearOnly: { hi: 'सिर्फ़ साल मिला, इसलिए तारीख {d} रख दी है।', ta: 'வருடம் மட்டும் கிடைச்சது, அதனால் தேதியை {d} என்று வைக்கிறேன்.', en: "I only got the year, so I've set the date to {d}." },
  dobUnder60: { hi: 'ध्यान दीजिए, उम्र {age} साल बनती है। वृद्धा पेंशन के लिए 60 साल चाहिए।', ta: 'கவனிங்க, வயது {age} தான். முதியோர் ஓய்வூதியத்துக்கு 60 வயது வேண்டும்.', en: 'Note: that makes the age {age}. Old-age pension needs 60 years.' },

  rb1: { hi: 'अब पढ़कर सुनाता हूँ। नाम {name}। पिता या पति {rel}। जन्म तारीख {dob}। {gender}। मोबाइल {mobile}। आधार आखिरी चार अंक {a4}। सही है?', ta: 'இப்போ படிச்சுக் காட்டுறேன். பெயர் {name}. அப்பா அல்லது கணவர் {rel}. பிறந்த தேதி {dob}. {gender}. மொபைல் {mobile}. ஆதார் கடைசி நாலு இலக்கம் {a4}. சரியா?', en: 'Let me read it back. Name {name}. Father or husband {rel}. Date of birth {dob}. {gender}. Mobile {mobile}. Aadhaar ending {a4}. Correct?' },
  rb2: { hi: 'पता: {state}, ज़िला {district}, गाँव {village}। सही है?', ta: 'முகவரி: {state}, மாவட்டம் {district}, கிராமம் {village}. சரியா?', en: 'Address: {state}, district {district}, village {village}. Correct?' },
  rb3: { hi: 'बैंक: खाता आखिरी चार अंक {acc4}, {bank} {branch}, IFSC {ifsc}। सही है?', ta: 'வங்கி: கணக்கு கடைசி நாலு இலக்கம் {acc4}, {bank} {branch}, IFSC {ifsc}. சரியா?', en: 'Bank: account ending {acc4}, {bank} {branch}, IFSC {ifsc}. Correct?' },
  whatWrong: { hi: 'क्या बदलना है? जैसे, नाम गलत है, या ज़िला गलत है। या नीचे बटन दबाइए।', ta: 'எதை மாற்றணும்? உதாரணம், பெயர் தப்பு, அல்லது மாவட்டம் தப்பு. அல்லது கீழே பட்டனை அழுத்துங்க.', en: "What should I change? For example, name is wrong, or district is wrong. Or tap below." },
  final: { hi: 'सब जानकारी जमा कर दूँ? भेजने के लिए "हाँ, भेजो" बोलिए या हरा ✓ बटन दबाइए।', ta: 'எல்லா விவரங்களையும் சமர்ப்பிக்கட்டுமா? அனுப்ப "ஆமாம்" சொல்லுங்க அல்லது பச்சை ✓ பட்டனை அழுத்துங்க.', en: 'Shall I submit the application? Say "yes, send it" or tap the green ✓ button.' },
  sayBhejo: { hi: 'पक्का करने के लिए "हाँ, भेजो" बोलिए।', ta: 'உறுதி செய்ய "ஆமாம், அனுப்பு" சொல்லுங்க.', en: 'To confirm, please say "yes, send it".' },
  submitted: { hi: 'आवेदन जमा हो गया! आपकी आवेदन संख्या है {id}। फिर से सुनिए: {id}।', ta: 'விண்ணப்பம் சமர்ப்பிக்கப்பட்டது! உங்க விண்ணப்ப எண் {id}. மறுபடியும்: {id}.', en: 'Application submitted! Your application ID is {id}. Once more: {id}.' },
  langPick: { hi: 'अपनी भाषा चुनिए, या बोलिए।', ta: 'உங்க மொழியைத் தேர்ந்தெடுங்க, அல்லது பேசுங்க.', en: 'Choose your language, or just speak.' },
  whoFor: { hi: 'यह किसके लिए है? {list}। नाम बोलिए, या नया बोलिए।', ta: 'இது யாருக்காக? {list}. பெயரைச் சொல்லுங்க, அல்லது புதியது என்று சொல்லுங்க.', en: 'Who is this for? {list}. Say the name, or say new.' },
  profileShow: { hi: 'मुझे यह याद है: {list}। मिटाना हो तो बोलिए, प्रोफ़ाइल मिटाओ।', ta: 'எனக்கு நினைவில் இருப்பது: {list}. அழிக்க வேண்டுமென்றால், ப்ரொஃபைல் அழி என்று சொல்லுங்க.', en: 'I remember: {list}. To erase it, say delete my profile.' },
  profileNone: { hi: 'अभी मुझे आपकी कोई जानकारी याद नहीं है।', ta: 'இப்போது உங்க விவரம் எதுவும் நினைவில் இல்லை.', en: "I don't remember any of your details right now." },
  profileDelConfirm: { hi: 'आपकी सारी सेव जानकारी मिटा दूँ?', ta: 'சேமித்த எல்லா விவரங்களையும் அழிக்கட்டுமா?', en: 'Shall I erase all your saved details?' },
  profileDeleted: { hi: 'सब मिटा दिया। अब कुछ भी याद नहीं है।', ta: 'எல்லாம் அழிச்சிட்டேன். இனி எதுவும் நினைவில் இல்லை.', en: 'Erased. I no longer remember anything.' },
  savedAs: { hi: '{name} के नाम से याद रख लिया।', ta: '{name} பெயரில் நினைவில் வைத்தேன்.', en: 'Saved as {name}.' },
  brainOff: { hi: 'अभी मैं सिर्फ़ किसान किस्त और पेंशन फॉर्म में मदद कर सकता हूँ।', ta: 'இப்போது கிசான் பணம், பென்ஷன் ஃபார்ம் மட்டும் உதவ முடியும்.', en: 'Right now I can only help with Kisan status and the pension form.' },
  portalErr: { hi: 'पोर्टल ने गलती बताई: {e}', ta: 'போர்ட்டல் சொன்ன பிழை: {e}', en: 'The portal reported: {e}' },
};

export const LBL = {
  kisan: { hi: 'किसान किस्त', ta: 'கிசான் பணம்', en: 'Kisan Status' },
  pension: { hi: 'पेंशन फॉर्म', ta: 'பென்ஷன் ஃபார்ம்', en: 'Pension Form' },
  name: { hi: 'नाम', ta: 'பெயர்', en: 'Name' },
  relName: { hi: 'पिता/पति', ta: 'அப்பா/கணவர்', en: 'Father/Husband' },
  dob: { hi: 'जन्म तारीख', ta: 'பிறந்த தேதி', en: 'Date of birth' },
  gender: { hi: 'लिंग', ta: 'பாலினம்', en: 'Gender' },
  mobile: { hi: 'मोबाइल नंबर', ta: 'மொபைல் நம்பர்', en: 'Mobile number' },
  aadhaar: { hi: 'आधार नंबर', ta: 'ஆதார் எண்', en: 'Aadhaar number' },
  otp: { hi: 'OTP', ta: 'OTP', en: 'OTP' },
  state: { hi: 'राज्य', ta: 'மாநிலம்', en: 'State' },
  district: { hi: 'ज़िला', ta: 'மாவட்டம்', en: 'District' },
  village: { hi: 'गाँव', ta: 'கிராமம்', en: 'Village' },
  account: { hi: 'खाता नंबर', ta: 'கணக்கு எண்', en: 'Account number' },
  bank: { hi: 'बैंक', ta: 'வங்கி', en: 'Bank' },
  Female: { hi: 'महिला', ta: 'பெண்', en: 'Female' },
  Male: { hi: 'पुरुष', ta: 'ஆண்', en: 'Male' },
  Other: { hi: 'अन्य', ta: 'மற்றவர்', en: 'Other' },
  yes: { hi: 'हाँ', ta: 'ஆமாம்', en: 'Yes' },
  no: { hi: 'नहीं', ta: 'இல்லை', en: 'No' },
  newPerson: { hi: 'नया व्यक्ति', ta: 'புதியவர்', en: 'New person' },
  profiles: { hi: 'मेरी जानकारी', ta: 'என் விவரங்கள்', en: 'My details' },
  forget: { hi: 'मिटाओ', ta: 'அழி', en: 'Delete' },
  whatsapp: { hi: 'व्हाट्सऐप पर भेजें', ta: 'வாட்ஸ்அப்பில் அனுப்பு', en: 'Share on WhatsApp' },
};

export const MONTH = {
  hi: 'जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(' '),
  ta: 'ஜனவரி பிப்ரவரி மார்ச் ஏப்ரல் மே ஜூன் ஜூலை ஆகஸ்ட் செப்டம்பர் அக்டோபர் நவம்பர் டிசம்பர்'.split(' '),
  en: 'January February March April May June July August September October November December'.split(' '),
};

// Hindi, Tamil, English are hand-written; the other languages come from i18n.extra.js.
export const LANGS = { hi: 'हिंदी', ta: 'தமிழ்', te: 'తెలుగు', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ', en: 'English' };

export function t(k, lang, p = {}) {
  const e = STR[k];
  if (!e) return k;
  return (e[lang] ?? EXTRA[lang]?.STR[k] ?? e.en).replace(/\{(\w+)\}/g, (_, x) => p[x] ?? '');
}
export const lbl = (k, lang) => LBL[k]?.[lang] ?? EXTRA[lang]?.LBL[k] ?? LBL[k]?.en ?? k;
export const month = (lang, i) => MONTH[lang]?.[i] ?? EXTRA[lang]?.MONTH[i] ?? MONTH.en[i];
