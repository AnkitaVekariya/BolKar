// node test.mjs — checks the on-device parsing that the voice flow depends on.
import assert from 'node:assert/strict';
import * as N from './nlu.js';

const today = new Date(2026, 10, 30);
const dob = (s) => { const r = N.parseDob(s, today); return r && [r.d, r.m, r.y, r.partial]; };

// Acceptance tests from the brief
assert.deepEqual(dob('unees sau atthavan'), [1, 1, 1958, 'year']);
assert.deepEqual(N.matchOption('Arriya', ['Araria', 'Arwal', 'Purnia']), { ambiguous: ['Araria', 'Arwal'] });
assert.equal(N.detectLang('pension form fill pannanum'), 'ta');
assert.equal(N.intent('pension form fill pannanum'), 'pension');
assert.ok(!/\d{4,}/.test(N.redact('mera number 98765 43210 hai')));
assert.ok(!/\d{4,}/.test(N.redact('mera number nau aath saat chhah paanch hai')));
assert.equal(N.redact('nau aath saat chhah'), '[NUMBER]');

// Dates
assert.deepEqual(dob('pandrah agast atthavan'), [15, 8, 1958, null]);
assert.deepEqual(dob('पंद्रह अगस्त उन्नीस सौ अट्ठावन'), [15, 8, 1958, null]);
assert.deepEqual(dob('15 अगस्त 1958'), [15, 8, 1958, null]);
assert.deepEqual(dob('DOB fifteen August atthavan'), [15, 8, 1958, null]);
assert.deepEqual(dob('15/08/1958'), [15, 8, 1958, null]);
assert.deepEqual(dob('nineteen fifty eight'), [1, 1, 1958, 'year']);
assert.deepEqual(dob('August 15 1958'), [15, 8, 1958, null]);
assert.deepEqual(dob('15 ஆகஸ்ட் 1958'), [15, 8, 1958, null]);
assert.equal(N.parseDob('31 February 1958', today), null);
assert.equal(N.parseDob('15 August 1990', today).age, 36);

// Digits in any language
assert.equal(N.extractDigits('98765 43210'), '9876543210');
assert.equal(N.extractDigits('nau aath saat chhah paanch chaar teen do ek shunya'), '9876543210');
assert.equal(N.extractDigits('नौ आठ सात छह पांच चार तीन दो एक शून्य'), '9876543210');
assert.equal(N.extractDigits('nine eight double seven six'), '98776');
assert.equal(N.extractDigits('ninety eight seventy six'), '9876');
assert.equal(N.extractDigits('ஒன்று இரண்டு மூன்று'), '123');
assert.equal(N.extractDigits('९८७६५'), '98765');

// Every Hindi number 1-99 written in Devanagari is understood
const DEV = 'एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरेपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे'.split(' ');
DEV.forEach((w, i) => assert.equal(N.numValue(w), i + 1, `${w} (${N.translit(w)}) should be ${i + 1}`));

// Aadhaar checksum
assert.ok(N.verhoeff('2363'));
assert.ok(!N.verhoeff('2364'));
assert.ok(N.validAadhaar('234567890124'));
assert.ok(!N.validAadhaar('234567890123'));

// Dropdowns, banks, names
assert.deepEqual(N.matchOption('Purnia', ['Araria', 'Arwal', 'Purnia']), { value: 'Purnia' });
assert.deepEqual(N.matchOption('पूर्णिया', ['Araria', 'Arwal', 'Purnia']), { value: 'Purnia' });
assert.deepEqual(N.matchOption('जोधपुर', ['Jodhpur', 'Barmer']), { value: 'Jodhpur' });
assert.deepEqual(N.matchOption('तमिलनाडु', ['Bihar', 'Rajasthan', 'Tamil Nadu']), { value: 'Tamil Nadu' });
assert.deepEqual(N.matchOption('தமிழ்நாடு', ['Bihar', 'Rajasthan', 'Tamil Nadu']), { value: 'Tamil Nadu' });
assert.deepEqual(N.matchOption('சென்னை', ['Chennai', 'Chengalpattu']), { value: 'Chennai' });
assert.deepEqual(N.matchOption('banana', ['Chennai', 'Chengalpattu']), { none: true });
assert.equal(N.findBank('SBI Purnia')?.ifsc, 'SBIN0PURN01');
assert.equal(N.findBank('एसबीआई जोधपुर')?.ifsc, 'SBIN0JODH01');
assert.equal(N.findBank('इंडियन बैंक चेन्नई')?.ifsc, 'IDIB0CHEN01');
assert.equal(N.findBank('SBI Chennai'), null);
assert.equal(N.cleanName('mera naam Kamla Devi hai'), 'Kamla Devi');
assert.equal(N.cleanName('कमला देवी'), 'Kamla Devi');
assert.equal(N.cleanName('रमेश कुमार'), 'Ramesh Kumar');
assert.equal(N.cleanName('என் பெயர் லக்ஷ்மி'), 'Lakshmi');
assert.equal(N.gender('main aurat hoon'), 'Female');
assert.equal(N.gender('पुरुष'), 'Male');
assert.equal(N.gender('பெண்'), 'Female');

// Intent, language, yes/no, commands
assert.equal(N.intent('Meri kisan wali kist aayi ki nahi?'), 'kisan');
assert.equal(N.intent('मेरी किसान वाली किस्त आई कि नहीं'), 'kisan');
assert.equal(N.intent('पेंशन फॉर्म भरना है'), 'pension');
assert.equal(N.detectLang('मेरी किसान वाली किस्त आई कि नहीं'), 'hi');
assert.equal(N.detectLang('Meri kisan wali kist aayi ki nahi'), 'hi');
assert.equal(N.detectLang('பென்ஷன் ஃபார்ம் fill பண்ணணும்'), 'ta');
assert.equal(N.detectLang('I want to check my kisan installment'), 'en');
assert.equal(N.yesNo('haan, bhej do'), 'yes');
assert.equal(N.yesNo('हाँ सही है'), 'yes');
assert.equal(N.yesNo('nahi galat hai'), 'no');
assert.equal(N.yesNo('ஆமாம்'), 'yes');
assert.equal(N.yesNo('இல்லை'), 'no');
assert.ok(N.strictSubmit('haan, bhejo'));
assert.ok(N.strictSubmit('aamaam'));
assert.ok(N.strictSubmit('हाँ भेज दो'));
assert.ok(!N.strictSubmit('haan'));
assert.deepEqual(N.command('zila galat hai'), { edit: 'district' });
assert.deepEqual(N.command('pita ka naam galat hai'), { edit: 'relName' });
assert.deepEqual(N.command('aadhaar number galat hai'), { edit: 'aadhaar' });
assert.equal(N.command('पीछे'), 'back');
assert.equal(N.command('peeche jao'), 'back');
assert.equal(N.command('band karo'), 'cancel');
assert.equal(N.command('ruko'), 'pause');
assert.equal(N.command('निறுத்து'.replace('ि', '')), null); // garbage stays harmless
assert.equal(N.command('நிறுத்து'), 'pause');
assert.equal(N.command('phir se bolo'), 'repeat');
assert.equal(N.command('dheere boliye'), 'slow');
assert.deepEqual(N.command('Tamil mein bolo'), { lang: 'ta' });
assert.equal(N.command('Tamil Nadu'), null);
assert.equal(N.command('Kamla Devi'), null);
assert.ok(N.wantsAudio('आवाज़ सुनाओ'));

console.log('all nlu tests passed');
