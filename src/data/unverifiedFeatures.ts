/**
 * जिन फीचर्स का ग्रंथ या भरोसेमंद किताब नहीं मिली।
 *
 * approved: false → ऐप में कहीं नहीं दिखता, सिर्फ़ सेटिंग → "अनवेरिफ़ाइड फीचर्स" के पॉपअप में।
 * किताब मिलकर नियम मिल जाए तो: नियम ठीक करें, `source` लिखें, approved: true करें। फीचर अपने आप अपनी पुरानी जगह लौट आता है।
 */
export type UnverifiedId =
  | 'day-number-color' | 'day-readiness' | 'cosmic-alignment' | 'monthly-trend'
  | 'behaviour-hub' | 'mood-dasha' | 'dasha-psychology' | 'rashi-psychology' | 'dinacharya' | 'dinacharya-moon'
  | 'gemstones' | 'other-doshas' | 'pitra-dosh' | 'life-events' | 'acharya-desk' | 'life-topics' | 'weekday-plan'
  | 'dasha-remedies' | 'element-guna' | 'rectification' | 'reverse-chart'
  | 'consensus' | 'convergence' | 'conflicts' | 'karmic' | 'crises' | 'remedies-43' | 'two-person'
  | 'tri-clock' | 'past-check' | 'life-spheres' | 'chougan' | 'forehead-lines'
  | 'all-shastra' | 'tri-forecast' | 'timing-navigator' | 'rashifal' | 'daily-guide'
  | 'deep-analysis' | 'sandhi-remedies' | 'home-remedies' | 'daily-mantras' | 'learn-chart' | 'number-colors'
  | 'own-scores' | 'graha-power' | 'planet-mantras'
  | 'choghadiya' | 'amrit-kaal' | 'instant-advisor' | 'hanuman-jyotish' | 'khala-yoga'
  | 'guhya-own' | 'dream-own' | 'vastu-lagna' | 'yantra-mudra'
  | 'body-chart' | 'number-extra' | 'sky-advice'
  | 'lk-own' | 'av-moon' | 'prashna-days'
  | 'festival-texts' | 'vrat-guide';

export interface UnverifiedFeature {
  id: UnverifiedId;
  group: 'daily' | 'mind' | 'kundali' | 'future' | 'other';
  hi: string;
  en: string;
  /** क्यों पक्का नहीं */
  whyHi: string;
  whyEn: string;
  /** क्या मिले तो पक्का हो */
  needHi: string;
  needEn: string;
  approved: boolean;
  /** मंज़ूरी के समय किताब, अध्याय, श्लोक */
  source?: string;
}

export const UNVERIFIED_GROUPS: Record<UnverifiedFeature['group'], readonly [string, string]> = {
  daily: ['रोज़ के फीचर', 'Daily'],
  mind: ['मन और स्वभाव', 'Mind and nature'],
  kundali: ['कुंडली', 'Kundali'],
  future: ['भविष्य', 'Forecasts'],
  other: ['बाकी', 'Other'],
};

const f = (
  id: UnverifiedId, group: UnverifiedFeature['group'], hi: string, en: string,
  whyHi: string, whyEn: string, needHi: string, needEn: string,
): UnverifiedFeature => ({ id, group, hi, en, whyHi, whyEn, needHi, needEn, approved: false });

export const UNVERIFIED_FEATURES: UnverifiedFeature[] = [
  f('day-number-color', 'daily', 'आज का अंक और रंग', 'Number and colour for today',
    'जन्म तारीख और आज की तारीख जोड़कर रंग बताने का नियम किसी किताब में नहीं मिला। राशि के शुभ रंग और अंक भी इसी में हैं।', 'No book was found for a daily colour from the birth date and today’s date. Lucky colours and numbers by sign are included here.',
    'अंक से रोज़ का रंग बताने वाली अंकशास्त्र की किताब', 'A numerology book that gives a daily colour from the number'),
  f('day-readiness', 'daily', 'आज की तैयारी का स्कोर', 'Daily readiness score',
    'चौघड़िया और राहुकाल पंचांग के हैं, पर 0 से 100 का स्कोर और ऊर्जा का ग्राफ ऐप का अपना है।', 'Choghadiya and Rahu Kaal come from the Panchang, but the 0 to 100 score and energy graph are the app’s own.',
    'चौघड़िया को अंक देने का नियम', 'A rule that gives points to each Choghadiya'),
  f('cosmic-alignment', 'daily', 'आज का तालमेल (चन्द्र, तिथि, नक्षत्र सलाह)', 'Cosmic alignment tips',
    'चन्द्र राशि और तिथि सही गिनी जाती हैं, पर उनसे निकली सलाह ऐप की लिखी है।', 'The Moon sign and tithi are correct, but the advice drawn from them is written by the app.',
    'तिथि और चन्द्र राशि के रोज़ के फल वाला मुहूर्त ग्रंथ', 'A muhurta text with daily results by tithi and Moon sign'),
  f('monthly-trend', 'daily', '30 दिन की प्रवृत्ति', '30-day trend',
    'हर दिन का अंक ऐप का अपना हिसाब है।', 'The score for each day is the app’s own.',
    'तिथि, नक्षत्र और चन्द्र को जोड़कर दिन का फल बताने वाला नियम', 'A rule combining tithi, nakshatra and Moon into a day result'),

  f('rashifal', 'daily', 'दैनिक राशिफल', 'Daily rashifal',
    'चन्द्र का भाव सही गिना जाता है, पर काम, पैसा, परिवार के वाक्य और प्रतिशत किसी ग्रंथ से मिलाए नहीं गए। बृहत्संहिता वाला गोचर फल अब इसकी जगह दिखता है।', 'The Moon’s house is counted correctly, but the lines on work, money and family and the percentage were not matched with a text. The Brihat Samhita transit result now shows in its place.',
    'चन्द्र गोचर के रोज़ के फल का ग्रंथ, विषय के हिसाब से', 'A text with daily Moon-transit results by topic'),
  f('daily-guide', 'daily', 'आज का सरल मार्गदर्शन और गोचर सार', 'Simple guidance for today and transit summary',
    'वार और गोचर से बनी यह कहानी और "अनुकूल ग्रह का प्रतिशत" ऐप के अपने हैं।', 'This story from the weekday and transits, and the share of good planets, are the app’s own.',
    'वार और चन्द्र को साथ पढ़ने वाला ग्रंथ', 'A text that reads weekday and Moon together'),
  f('daily-mantras', 'daily', 'आज के मंत्र और अनुष्ठान', 'Mantras and rituals for today',
    'मंत्र परंपरा के हैं, पर किस दिन कौन सा और कितनी बार, यह किसी ग्रंथ से मिलाया नहीं गया।', 'The mantras are traditional, but which one on which day and how many times was not matched with a text.',
    'वार और नक्षत्र के मंत्र वाला ग्रंथ, श्लोक सहित', 'A text on mantras by weekday and star, with verses'),
  f('behaviour-hub', 'mind', 'मन और व्यवहार', 'Mind and behaviour',
    'चन्द्र और दशा से रोज़ का मूड और प्रतिशत बताने का नियम ऐप का अपना है।', 'Reading daily mood and percentages from the Moon and dasha is the app’s own idea.',
    'चन्द्र गोचर से मन की दशा बताने वाला ग्रंथ', 'A text on states of mind from the Moon’s transit'),
  f('mood-dasha', 'mind', 'मूड और दशा का संबंध', 'Mood and dasha link',
    'आपके लिखे मूड को दशा से जोड़ना ऐप का अपना प्रयोग है।', 'Linking your logged mood to the dasha is the app’s own experiment.',
    'दशा और मन का संबंध बताने वाला ग्रंथ', 'A text linking dasha with mood'),
  f('dasha-psychology', 'mind', 'दशा मनोविज्ञान', 'Dasha psychology',
    'सत्त्व-रजस्-तमस् के प्रतिशत और मनोविज्ञान की बातें ऐप की अपनी हैं। दशा के किताब वाले फल "गोचर व दशा" पन्ने पर हैं।', 'The guna percentages and psychology text are the app’s own. Book-based dasha results are on the Gochar and Dasha page.',
    'दशा के मानसिक फल वाला ग्रंथ', 'A text on mental results of each dasha'),
  f('rashi-psychology', 'mind', 'राशि स्वभाव का राडार (छह गुण)', 'Rashi radar (six traits)',
    'चन्द्र राशि का स्वभाव अब बृहज्जातक 17 और सारावली 23 से कुंडली के अवलोकन पन्ने पर है। पर ग्रह-बल से "अन्तर्ज्ञान" या "नेतृत्व" जैसे छह गुणों को अंक देना ऐप का अपना है।', 'The nature of the Moon sign now comes from Brihat Jataka 17 and Saravali 23, on the chart overview. But scoring six traits such as "intuition" or "leadership" from planet strength is the app’s own.',
    'ग्रह-बल से इन गुणों का नाप बताने वाला ग्रंथ', 'A text that measures these traits from planet strength'),
  { ...f('dinacharya', 'mind', 'दिनचर्या और ऋतुचर्या', 'Daily and seasonal routine',
    'पुराने शब्द किसी संस्करण से मिले नहीं थे; अब दोनों अध्यायों से दोबारा लिखे।', 'The old wording matched no edition; it was rewritten from both chapters.',
    'अष्टाङ्गहृदय, सूत्रस्थान अध्याय 2 और 3 (मिल गया)', 'Ashtanga Hridaya, Sutrasthana chapters 2 and 3 (found)'), approved: true, source: 'अष्टाङ्गहृदय, सूत्रस्थान अध्याय 2 और 3' },
  f('dinacharya-moon', 'mind', 'चन्द्र राशि के तत्व से दिनचर्या', 'Routine by the element of the Moon sign',
    'राशि के तत्व को पित्त, कफ या वात मानकर आदत बताना ऐप का अपना मेल है। अष्टाङ्गहृदय दिनचर्या को राशि से नहीं जोड़ता।', 'Reading Pitta, Kapha or Vata from the sign’s element to advise habits is the app’s own link. Ashtanga Hridaya does not tie the routine to a sign.',
    'राशि के तत्व से दिनचर्या बताने वाला श्लोक', 'A verse that gives a routine by the sign’s element'),

  f('gemstones', 'kundali', 'रत्न और रुद्राक्ष', 'Gemstones and rudraksha',
    'लग्न से रत्न चुनने, धातु, उँगली और रुद्राक्ष के नियम का स्रोत नहीं मिला।', 'No source was found for choosing gems by Lagna, or for the metal, finger and rudraksha.',
    'रत्न धारण के नियम वाला ग्रंथ, पन्ना संख्या सहित', 'A text on wearing gems, with page numbers'),
  f('other-doshas', 'kundali', 'कालसर्प, ग्रहण और गुरु चांडाल दोष', 'Kaal Sarp, Grahan and Guru Chandal dosha',
    'देखे गए पुराने ग्रंथों में ये दोष इस नाम और नियम से नहीं मिले। अब ये किसी नतीजे में नहीं गिने जाते।', 'These doshas were not found under these names and rules in the old texts checked. They no longer count in any result.',
    'इन दोषों का नियम देने वाला पुराना श्लोक', 'An old verse that gives the rule for these doshas'),
  f('pitra-dosh', 'kundali', 'पितृ दोष', 'Pitra dosha',
    'पाराशर का अध्याय 83 (श्लोक 20-33) देखा: वहाँ "पितृशाप" के ग्यारह योग सिर्फ़ संतान के विषय में हैं और शर्तें ऐप की आठ शर्तों से अलग हैं। इसलिए ऐप वाला पितृ दोष पाराशर का नहीं है।', 'Parashara 83 (verses 20-33) was read: its eleven combinations for the father’s curse concern children only, and its conditions differ from the app’s eight. So the app’s Pitra dosha is not Parashara’s.',
    'पितृ दोष का नाम लेकर ये शर्तें और फल बताने वाला पुराना ग्रंथ', 'An old text that names Pitra dosha with these conditions and results'),
  f('life-events', 'kundali', 'जीवन के मोड़ और जीवनसाथी का वर्णन', 'Life events and partner profile',
    'ग्रहों की "परिपक्वता की उम्र" और साथी के रूप-काम का वर्णन बिना स्रोत के है।', 'The planets’ "maturity ages" and the partner’s looks and work have no source.',
    'ग्रहों की आयु-अवस्था और सप्तम भाव के फल वाला ग्रंथ', 'A text on planetary ages and results of the 7th house'),
  f('acharya-desk', 'kundali', 'आचार्य सारांश और 60 सेकंड की कहानी', 'Acharya desk and 60-second story',
    'ग्रह और भाव की ये व्याख्याएँ ऐप की लिखी हैं। किताब वाले 108 फल और भावेश फल अवलोकन पन्ने पर अलग हैं।', 'These planet and house readings are written by the app. The 108 book-based results and house-lord results are separate on the Overview page.',
    'हर वाक्य का ग्रंथ से मिलान', 'A text match for each statement'),
  f('life-topics', 'kundali', 'छह जीवन सवाल और 12 महीने का नक्शा', 'Six life questions and 12-month roadmap',
    'भाव और अष्टकवर्ग किताब के हैं, पर उन्हें जोड़कर अंक देने का सूत्र ऐप का अपना है।', 'Houses and Ashtakavarga are from the books, but the formula that scores them is the app’s own.',
    'इन बलों को जोड़ने का शास्त्रीय नियम', 'A classical rule for combining these strengths'),
  f('weekday-plan', 'kundali', 'सुबह की सलाह और वार के उपाय', 'Morning brief and weekday remedies',
    'वार के हिसाब से आदत और उपाय ऐप के अपने हैं।', 'The habits and remedies for each weekday are the app’s own.',
    'वार के उपाय बताने वाला ग्रंथ', 'A text on weekday remedies'),
  f('dasha-remedies', 'kundali', 'दशा पूर्वानुमान के अंक और मन के उपाय', 'Dasha forecast scores and mind remedies',
    'करियर, मन, धन और रिश्ते के अंक और पाँच तरह के उपाय ऐप के अपने हैं।', 'The scores for career, mind, money and relationships, and the five kinds of remedy, are the app’s own.',
    'दशा के अनुसार उपाय का ग्रंथ', 'A text on remedies by dasha'),
  f('sandhi-remedies', 'kundali', 'अन्तर्दशा समयरेखा और संधि उपाय', 'Sub-period timeline and transition remedies',
    'दशा की तारीखें सही हैं और दशा कैलेंडर में हैं, पर संधि के मंत्र, दान और सावधानी का स्रोत नहीं मिला।', 'The dasha dates are correct and stay in the Dasha Calendar, but no source was found for the transition mantras, gifts and cautions.',
    'दशा संधि के उपाय वाला ग्रंथ', 'A text on remedies at dasha transitions'),
  f('home-remedies', 'kundali', 'ग्रह और नक्षत्र के घरेलू उपाय', 'Home remedies by planet and star',
    'ये उपाय किसी ग्रंथ से मिलाए नहीं गए। लाल किताब के उपाय अपने पन्ने पर हैं।', 'These remedies were not matched with a text. Lal Kitab remedies stay on their own page.',
    'ग्रह शांति का ग्रंथ (जैसे बृ.पा.हो.शा. का शांति अध्याय)', 'A text on planetary remedies, such as the BPHS remedies chapter'),
  f('deep-analysis', 'kundali', 'वैदिक गहन विश्लेषण और कुंडली सार', 'Deep analysis and chart summary',
    'पन्ने पर ग्रंथों के नाम थे, पर हर वाक्य का श्लोक से मिलान नहीं हुआ।', 'The page named texts, but its lines were never matched with verses one by one.',
    'हर वाक्य का श्लोक से मिलान', 'A verse for each statement'),
  f('learn-chart', 'kundali', 'स्व-कुंडली पाठशाला', 'Learn from your chart',
    'पाठ और सवाल-जवाब अभी किताब से नहीं मिलाए गए।', 'The lessons and quiz have not been checked against a book yet.',
    'ज्योतिष की एक प्रामाणिक पाठ्य-पुस्तक', 'A reliable Jyotish textbook'),
  f('graha-power', 'kundali', 'ग्रह बल सूचकांक (100 में से) और घर में किसका ज़ोर', 'Planet power index and who leads at home',
    'षड्बल पाराशर का है, पर उसे 100 के अंक में बदलना, साथ बैठे ग्रहों का "क्षरण %" और दंपति में ज़ोर की तुलना ऐप की अपनी है। असली षड्बल अपनी जगह दिखता है।', 'Shadbala is Parashara’s, but turning it into a score out of 100, the "loss %" of joined planets and the couple comparison are the app’s own. The real Shadbala stays in its place.',
    'युति से बल घटने-बढ़ने का नाप बताने वाला ग्रंथ', 'A text that measures how conjunction changes strength'),
  f('planet-mantras', 'kundali', 'ग्रह के बीज मंत्र, गायत्री और दशा के उपाय', 'Planet seed mantras, Gayatri and dasha remedies',
    'पाराशर (84.17-20) ग्रहों के मंत्र और जप की संख्या बताते हैं, पर ये बीज और गायत्री मंत्र वहाँ से नहीं मिलाए गए।', 'Parashara (84.17-20) prescribes planet mantras and counts, but these seed and Gayatri mantras were not matched with that text.',
    'जिस ग्रंथ में ये बीज मंत्र हैं, पन्ना संख्या सहित', 'The text that holds these seed mantras, with page numbers'),
  f('element-guna', 'kundali', 'तत्व और त्रिगुण का प्रतिशत', 'Element and guna percentages',
    'राशि के तत्व और ग्रह के गुण ग्रंथ में हैं, पर गिनकर प्रतिशत बनाना और उससे सलाह देना ऐप का अपना है।', 'Sign elements and planet gunas are in the texts, but counting them into percentages and advice is the app’s own.',
    'तत्व या गुण गिनकर फल बताने का नियम', 'A rule that reads results from such a count'),
  f('rectification', 'kundali', 'जन्म समय की शुद्धि', 'Birth time correction',
    'बीती घटनाओं से समय मिलाने का सूत्र ऐप का अपना है।', 'The formula that matches past events to a birth time is the app’s own.',
    'बृ.पा.हो.शा. का लग्न-शोधन या कोई और छपा नियम', 'The birth-time rule in BPHS or another printed method'),
  f('reverse-chart', 'kundali', 'फ़ोटो से ग्रहों का अंदाज़ा', 'Guessing planets from photos',
    'हाथ या चेहरे से ग्रह की ताकत पीछे की ओर निकालना किसी किताब में नहीं मिला।', 'No book was found that works back from hand or face to planet strength.',
    'अंग-लक्षण से ग्रह बताने वाला ग्रंथ', 'A text that names planets from body signs'),

  f('all-shastra', 'future', 'सर्व-शास्त्र कालखंड निर्णय और मिला-जुला अंक', 'All-shastra verdict and combined score',
    'हर शास्त्र के नियम किताब से हैं, पर 14 शास्त्रों को जोड़कर प्रतिशत और काम, पैसा, परिवार, सेहत का नतीजा बनाना ऐप का अपना है।', 'Each shastra’s rules come from books, but joining 14 of them into percentages and results for work, money, family and health is the app’s own.',
    'कई शास्त्रों को मिलाकर एक नतीजा निकालने का नियम', 'A rule for combining several shastras into one result'),
  f('tri-forecast', 'future', 'त्रिसूत्र जीवन पूर्वानुमान', 'Three-part life forecast',
    'दशा, गोचर और अष्टकवर्ग किताब के हैं, पर तीनों का एक अंक ऐप का अपना है।', 'Dasha, transit and Ashtakavarga are from books, but the single score is the app’s own.',
    'तीनों को जोड़ने का शास्त्रीय नियम', 'A classical rule for joining the three'),
  f('timing-navigator', 'future', 'मुहूर्त व गोचर निर्णय', 'Timing navigator',
    'ज़मीन, गाड़ी या करियर के लिए अभी का समय कैसा है, यह अंक ऐप का अपना है। किताब वाले मुहूर्त पंचांग में हैं।', 'The score for whether now suits land, a vehicle or career is the app’s own. Book-based muhurtas are in the Panchang.',
    'जन्म कुंडली से हर काम का समय बताने वाला ग्रंथ', 'A text that times each task from the birth chart'),
  f('consensus', 'future', 'सात पद्धतियों का महा-निर्णय', 'Seven-system consensus',
    'सात अलग पद्धतियों के वोट जोड़ना ऐप का अपना तरीका है।', 'Adding votes of seven separate systems is the app’s own method.',
    'पद्धतियाँ मिलाने का कोई मान्य नियम', 'An accepted rule for combining systems'),
  f('convergence', 'future', '12 महीने का अभिसरण', '12-month convergence',
    'दशा, अंक और लाल किताब को जोड़ना ऐप का अपना है।', 'Joining dasha, numerology and Lal Kitab is the app’s own.',
    'इन तीनों को साथ पढ़ने का नियम', 'A rule for reading the three together'),
  f('conflicts', 'future', 'विरोधाभास समाधान', 'Conflict resolver',
    'पद्धतियाँ अलग बोलें तो किसे मानें, यह फ़ैसला ऐप का अपना है।', 'Deciding which system wins when they differ is the app’s own.',
    'पद्धतियों के बीच वरीयता का नियम', 'A rule of priority between systems'),
  f('karmic', 'future', 'कर्म ऋण और आत्मा का अनुबंध', 'Karmic debt and soul contract',
    'लाल किताब के ऋण अलग से किताब के हैं; उन्हें जैमिनी, नाड़ी और हथेली से जोड़ना ऐप का अपना है।', 'The Lal Kitab debts are from the book on their own; joining them with Jaimini, Nadi and palm is the app’s own.',
    'राहु-केतु अक्ष के फल वाला ग्रंथ', 'A text on results of the Rahu-Ketu axis'),
  f('crises', 'future', 'आठ संकट और उपाय', 'Eight problems and remedies',
    'हर संकट के भाव, अंक और उपाय ऐप के अपने हैं।', 'The houses, scores and remedies for each problem are the app’s own.',
    'हर समस्या का योग और उपाय बताने वाला ग्रंथ', 'A text with the combination and remedy for each problem'),
  f('remedies-43', 'future', '43 दिन का उपाय ट्रैकर', '43-day remedy tracker',
    'ट्रैकर दशा, संकट और आयुर्वेद के अपने उपाय मिलाकर बनता है।', 'The tracker mixes the app’s own remedies from dasha, problems and Ayurveda.',
    'लाल किताब में 43 दिन का नियम, पन्ना संख्या सहित', 'The 43-day rule in Lal Kitab, with page number'),
  f('two-person', 'future', 'दो लोगों का तालमेल', 'Two-person harmony',
    'दशा, अंक और दारकारक का जोड़ ऐप का अपना है। किताब वाला गुण मिलान अलग पन्ने पर है।', 'The mix of dasha, numbers and Darakaraka is the app’s own. Book-based Guna Milan is on its own page.',
    'इन बातों से मिलान का नियम', 'A rule for matching by these factors'),
  f('tri-clock', 'future', 'तीन घड़ियाँ साथ (पक्षी, होरा, स्वर)', 'Three clocks together (bird, hora, breath)',
    'तीनों अलग-अलग किताब के हैं; एक साथ जोड़कर अंक देना ऐप का अपना है।', 'Each comes from a book, but one joint score is the app’s own.',
    'तीनों को जोड़ने का नियम', 'A rule for joining the three'),
  f('past-check', 'future', 'मेरा अतीत जाँचें', 'Check my past',
    'मेल का प्रतिशत ऐप का अपना है, इसलिए इसे सटीकता का सबूत न मानें।', 'The match percentage is the app’s own, so do not take it as proof of accuracy.',
    'बीती घटना जाँचने का छपा तरीका', 'A printed method for checking past events'),
  f('life-spheres', 'future', 'चार जीवन क्षेत्र', 'Four life areas',
    'हथेली, नाड़ी, अंक और स्वर मिलाकर अंक देना ऐप का अपना है।', 'Scoring palm, Nadi, numbers and breath together is the app’s own.',
    'इन्हें मिलाने का नियम', 'A rule for combining them'),
  f('chougan', 'future', 'चौगान भाग्य चक्र', 'Chougan destiny cross',
    'इस नाम का चक्र किसी किताब में नहीं मिला।', 'No book was found with a chart of this name.',
    'चौगान चक्र वाली किताब', 'A book describing the Chougan chart'),
  f('forehead-lines', 'future', 'माथे की सात रेखाएँ (कुंडली से)', 'Seven forehead lines (from the chart)',
    'यहाँ रेखाएँ माथा देखकर नहीं, कुंडली से मानी जाती हैं। सामुद्रिकतिलक वाले माथे के फल अलग पन्ने पर हैं।', 'The lines here are assumed from the chart, not seen on the forehead. Results from Samudrika Tilaka are on their own page.',
    'सात ग्रह-रेखाओं वाला सामुद्रिक ग्रंथ', 'A Samudrika text on seven planetary lines'),

  f('own-scores', 'other', 'ऐप के अपने अंक और प्रतिशत', 'The app’s own scores and percentages',
    'प्रश्न, अंक विद्या, लाल किताब और आयुर्ज्योतिष के नियम किताब से हैं, पर "100 में से इतने" किसी किताब में नहीं। अब वहाँ सिर्फ़ शब्द दिखते हैं: अच्छा, मिला-जुला, सावधानी।', 'The rules for horary, numbers, Lal Kitab and Ayur Jyotish are from books, but no book gives "so many out of 100". Those places now show words only: good, mixed, careful.',
    'इन नतीजों को अंक देने वाला ग्रंथ', 'A text that gives points to these results'),
  f('number-colors', 'other', 'अंक विद्या के शुभ रंग', 'Lucky colours by number',
    'शुभ वार और मित्र अंक कीरो की किताब से हैं, पर रंग उससे नहीं मिलाए गए।', 'Lucky days and friendly numbers are from Cheiro’s book, but the colours were not matched with it.',
    'कीरो, Book of Numbers का रंग वाला अध्याय, पन्ना संख्या सहित', 'The colour chapter of Cheiro’s Book of Numbers, with page numbers'),
  f('choghadiya', 'daily', 'चौघड़िया', 'Choghadiya',
    'यह लोक में चलता है, पर मुहूर्त चिन्तामणि, कालप्रकाशिका, बृहद्दैवज्ञरञ्जन और मुहूर्त मार्तण्ड के हमारे पाठ में इसका श्लोक नहीं मिला।', 'It is popular custom, but no verse on it was found in our texts of Muhurta Chintamani, Kalaprakashika, Brihaddaivajnaranjana and Muhurta Martanda.',
    'चौघड़िया का क्रम और फल बताने वाला मुहूर्त ग्रंथ, श्लोक सहित', 'A muhurta text that gives the order and results of the Choghadiya, with the verse'),
  f('amrit-kaal', 'daily', 'अमृत काल', 'Amrit Kaal',
    'हर नक्षत्र की अमृत घटी वाली तालिका हमारी किसी मुहूर्त किताब में नहीं मिली। विषघटी की तालिका मिली है, वह ऐप में है।', 'No table of the "nectar" ghatis of each star was found in our muhurta books. The table of the visha ghatis was found and is used.',
    'नक्षत्रों की अमृत घटी बताने वाला श्लोक', 'A verse giving the nectar ghatis of the stars'),
  f('instant-advisor', 'daily', 'तत्काल कार्य संस्तुति', 'Instant action advisor',
    'इस पल के लिए "अनुकूल" या "वर्जित" कहना ऐप का अपना मेल है, किसी ग्रंथ का नियम नहीं।', 'Calling this moment "favourable" or "avoid" is the app’s own mix, not a rule from a text.',
    'एक पल देखकर इन कामों का फैसला बताने वाला नियम', 'A rule that judges these tasks from a single moment'),
  f('khala-yoga', 'kundali', 'खल परिवर्तन योग', 'Khala exchange yoga',
    'तीसरे भाव के स्वामी की अदला-बदली का फल फलदीपिका 6.32-33 मिला-जुला कहती है, पर पाराशर अध्याय 24 में ऐसी आठ में से छह जोड़ियों का फल ज़्यादातर अच्छा है। दोनों मेल नहीं खाते।', 'For an exchange with the 3rd lord, Phaladeepika 6.32-33 gives a mixed result, but Parashara ch. 24 is mostly good for six of the eight such pairs. The two do not agree.',
    'तीसरा ग्रंथ जो खल योग का नाम लेकर फल कहे', 'A third text that names Khala yoga and gives its result'),
  f('hanuman-jyotish', 'other', 'हनुमान ज्योतिष (28 सवाल)', 'Hanuman Jyotish (28 questions)',
    'रणधीर और खेमराज के दो संस्करण मिले, पर यात्रा वाले चक्र में "राम" के खाने पर दोनों उलटी बात कहते हैं।', 'Two editions were found, Randhir and Khemraj, but they say opposite things for the "Rama" cell of the travel chart.',
    'तीसरे प्रकाशक का हनुमान ज्योतिष, यात्रा वाले चक्र का पन्ना', 'Hanuman Jyotish from a third publisher, the page with the travel chart'),
  f('body-chart', 'kundali', 'कुंडली से हाथ, अंगूठे और चेहरे का मेल', 'Matching palm, thumb and face with the chart',
    'हाथ और चेहरे के लक्षणों के फल किताब से हैं, पर किस ग्रह से रेखा या चेहरा कैसा होगा, यह किसी ग्रंथ में नहीं मिला। प्रतिशत और शरीर के इशारे भी ऐप के अपने हैं।', 'The results of palm and face signs are from books, but no text was found that derives the shape of a line or face from a planet. The percentages and body hints are the app’s own.',
    'ग्रह से हाथ की रेखा या चेहरे की बनावट बताने वाला श्लोक', 'A verse that gives the shape of lines or face from the planets'),
  f('number-extra', 'other', 'लो-शू ग्रिड, निजी साल, मोबाइल और गाड़ी नंबर', 'Lo Shu grid, personal year, phone and vehicle numbers',
    'कीरो की Book of Numbers में घर का नंबर चुनने की सलाह है, पर लो-शू ग्रिड, नौ साल का चक्र, मोबाइल या गाड़ी का नंबर नहीं।', 'Cheiro’s Book of Numbers advises on house numbers, but not on the Lo Shu grid, the nine-year cycle, phones or vehicles.',
    'इन तीनों के नियम वाली किताब, पन्ना संख्या सहित', 'A book with rules for these, with page numbers'),
  f('sky-advice', 'other', '3D आकाश की सलाह, मन का मूड और "खगोल मौसम"', '3D sky: advice, mood check-in and “cosmic weather”',
    'दृष्टि, अंश और ग्रहों की जगह गणित से हैं, पर हर दृष्टि पर लिखा असर, सावधानी और उपाय ऐप का अपना है।', 'Aspects, degrees and positions are calculated, but the effect, precaution and remedy written for each aspect are the app’s own.',
    'हर दृष्टि का अलग फल और उपाय बताने वाला ग्रंथ', 'A text giving the result and remedy of each aspect'),
  f('lk-own', 'kundali', 'लाल किताब: ऐप की लिखी सलाह', 'Lal Kitab: advice written by the app',
    'ग्रह का घर-फल, ऋण, टेवा और दान के नियम किताब से हैं और अपने पन्ने पर हैं। पर छह जीवन विषय, "समस्या चुनें", घर की चीज़ों की जाँच और आदत वाली सलाह ऐप की लिखी हैं।', 'House results, debts, chart types and donation rules come from the book and stay on their page. The six life topics, the problem finder, the home check and the habit advice were written by the app.',
    'लाल किताब 1952 का फलादेश भाग, हर विषय की पन्ना संख्या सहित', 'The results part of Lal Kitab 1952, with a page number for each topic'),
  f('av-moon', 'kundali', 'अष्टकवर्ग: चन्द्र राशि से 12 भावों के काम', 'Ashtakavarga: activities by house from the Moon',
    'बिंदु पाराशर के हैं, पर चन्द्र से हर भाव के "शुभ कार्य" और सलाह ऐप की लिखी हैं। पाराशर 72 में भाव लग्न से गिने जाते हैं।', 'The points are Parashara’s, but the "good activities" and advice for each house from the Moon were written by the app. Parashara 72 counts houses from the Lagna.',
    'चन्द्र से सर्वाष्टकवर्ग के भाव-फल का श्लोक', 'A verse with house results of the total points counted from the Moon'),
  f('prashna-days', 'future', 'प्रश्न कुंडली: कितने दिन या हफ़्ते में', 'Prashna: in how many days or weeks',
    'प्रश्नतन्त्र सिर्फ़ जल्दी या देर बताता है। "3 से 7 दिन", "2 से 3 महीने" वाली गिनती ऐप की अपनी थी।', 'The Prashna Tantra only says soon or late. Counts such as "3 to 7 days" or "2 to 3 months" were the app’s own.',
    'प्रश्न से काम का समय गिनने का श्लोक (दिन, मास)', 'A verse that counts the time of an event from the question (days, months)'),
  f('guhya-own', 'other', 'इन्द्रजाल और दर्पण विद्या', 'Indrajal and Darpan Vidya',
    'श्लोक में नाम या भाव है, पर अभ्यास का तरीका ऐप का अपना है।', 'The verses give a name or a meaning, but the practice is the app’s own.',
    'अभ्यास की विधि वाला श्लोक', 'A verse that gives the method'),
  f('dream-own', 'other', 'नाग, उड़ने और आँधी के सपने', 'Dreams of serpent, flying and storm',
    'इन तीन सपनों का श्लोक नहीं मिला।', 'No verse was found for these three dreams.',
    'स्वप्न ग्रंथ में इनका श्लोक', 'A verse on them in a dream text'),
  f('vastu-lagna', 'other', 'आपकी शुभ दिशा (लग्न से)', 'Your good direction (from Lagna)',
    'ग्रह की दिशा बृहज्जातक 2.5 में है, पर उसे आपकी शुभ दिशा मानना ऐप का अपना है।', 'Planet directions are in Brihat Jataka 2.5, but calling one your lucky direction is the app’s own.',
    'लग्न से शुभ दिशा बताने वाला श्लोक', 'A verse giving a good direction from the Lagna'),
  f('yantra-mudra', 'other', 'यन्त्र और मुद्रा के लाभ', 'Yantra and mudra benefits',
    'यन्त्रों और हाथ की मुद्राओं के लाभ और समय किसी ग्रंथ से मिलाए नहीं गए।', 'The benefits and timings of the yantras and hand mudras have not been matched with a text.',
    'यन्त्र और हस्त-मुद्रा के ग्रंथ', 'Texts on yantras and hand mudras'),
  f('festival-texts', 'daily', 'त्योहारों का महत्व और पूजा के सुझाव', 'Festival meanings and puja tips',
    'हर त्योहार, एकादशी और संक्रांति का महत्व, देवता और पूजा का सुझाव ऐप के लिखे हैं, किसी ग्रंथ से मिलाए नहीं गए।', 'The meaning, deity and puja tip for each festival, Ekadashi and Sankranti are written by the app and were not matched with a text.',
    'धर्मसिन्धु, निर्णयसिन्धु या व्रतराज', 'Dharmasindhu, Nirnayasindhu or Vrataraja'),
  f('vrat-guide', 'daily', 'व्रत की विधि, सामग्री और मंत्र', 'Fast rules, puja items and mantras',
    'एकादशी, प्रदोष, संकष्टी और पूर्णिमा व्रत का फल, नियम, सामग्री, मंत्र और पारण का भोजन किसी ग्रंथ से मिलाए नहीं गए।', 'The benefits, rules, puja items, mantras and fast-breaking food for Ekadashi, Pradosh, Sankashti and Purnima were not matched with a text.',
    'व्रतराज या धर्मसिन्धु, श्लोक सहित', 'Vrataraja or Dharmasindhu, with verses'),
];

const BY_ID = new Map(UNVERIFIED_FEATURES.map((x) => [x.id, x]));

/** true हो तो यह फीचर ऐप में नहीं दिखना चाहिए (सिर्फ़ सेटिंग के पॉपअप में) */
export const isHidden = (id: UnverifiedId): boolean => {
  const x = BY_ID.get(id);
  return Boolean(x && !x.approved);
};

/** अलग पन्ने वाले फीचर: पता खोलने पर भी न दिखें */
const KUNDALI_VIEW: Record<string, UnverifiedId> = {
  'life-events': 'life-events', 'dasha-psychology': 'dasha-psychology', 'rashi-psychology': 'rashi-psychology',
  'gemstones-remedies': 'gemstones', rectification: 'rectification',
  'timing-muhurat': 'timing-navigator', 'learn-chart': 'learn-chart',
};
const JYOTISH_VIEW: Record<string, UnverifiedId> = { 'behaviour-hub': 'behaviour-hub', dinacharya: 'dinacharya' };
const HOME_BLOCK: Record<string, UnverifiedId> = {
  'behaviour-pulse': 'behaviour-hub', 'mood-correlation': 'mood-dasha', 'dasha-psychology': 'dasha-psychology',
  'cosmic-alignment': 'cosmic-alignment', 'monthly-cosmic-trend': 'monthly-trend',
  'daily-rashifal': 'rashifal', 'daily-mantra': 'daily-mantras', 'daily-rituals': 'daily-mantras',
};
const REPORT_PAGE: Record<string, UnverifiedId> = {
  // ग्रह, भाव और योग वाले पन्ने अब किताब का फल दिखाते हैं (bookReport.ts), इसलिए यहाँ नहीं
  lifeEventsSpouse: 'life-events', precautionsGemsUpaay: 'gemstones',
};
const SHARE_CARD: Record<string, UnverifiedId> = { behaviour: 'behaviour-hub', dasha: 'dasha-psychology', 'monthly-trend': 'monthly-trend', rashifal: 'rashifal' };
const DREAM: Record<string, UnverifiedId> = { 'serpent-naga': 'dream-own', 'flying-sky': 'dream-own', 'rain-storm': 'dream-own' };
const GUHYA: Record<string, UnverifiedId> = { indrajal: 'guhya-own', darpan: 'guhya-own' };
const DOSHA: Record<string, UnverifiedId> = {
  'kaal-sarp': 'other-doshas', grahan: 'other-doshas', 'guru-chandal': 'other-doshas', pitra: 'pitra-dosh',
};
const SYNTH_TAB: Record<string, UnverifiedId> = {
  timespan: 'all-shastra', triforecast: 'tri-forecast', consensus: 'consensus', compat: 'two-person', spheres: 'life-spheres', timeline12: 'convergence', realtime: 'tri-clock',
  backtest: 'past-check', chougan: 'chougan', remedies: 'remedies-43', conflicts: 'conflicts', karmic: 'karmic',
  crises: 'crises', forehead: 'forehead-lines',
};

const via = (map: Record<string, UnverifiedId>) => (key: string): boolean => {
  const id = map[key];
  return id !== undefined && isHidden(id);
};
export const isKundaliViewHidden = via(KUNDALI_VIEW);
export const isJyotishViewHidden = via(JYOTISH_VIEW);
export const isHomeBlockHidden = via(HOME_BLOCK);
export const isReportPageHidden = via(REPORT_PAGE);
export const isShareCardHidden = via(SHARE_CARD);
export const isDreamHidden = via(DREAM);
export const isGuhyaHidden = via(GUHYA);
export const isDoshaHidden = via(DOSHA);
export const isSynthTabHidden = via(SYNTH_TAB);

/** वे काम जो अभी बाकी हैं: चीज़ ऐप में चल रही है, पर किताब से मिलान नहीं हुआ। काम पूरा हो तो पंक्ति हटा दें। */
export interface PendingWork { id: string; hi: string; en: string; whyHi: string; whyEn: string; needHi: string; needEn: string }
export const PENDING_WORK: PendingWork[] = [
  {
    id: 'festival-days', hi: 'कुछ त्योहारों की तारीख का नियम', en: 'Date rule for some festivals',
    whyHi: 'राम नवमी, जन्माष्टमी, गणेश चतुर्थी, विजयादशमी, शिवरात्रि, नृसिंह चतुर्दशी, करवा चौथ और संकष्टी का नियम काणे के धर्मशास्त्र के इतिहास से मिल गया। रक्षाबंधन, दीपावली, धनतेरस, होलिका दहन, भाई दूज और वसंत पंचमी में तिथि दो दिन हो तो कौन सा दिन, यह नियम अभी नहीं मिला।',
    whyEn: 'The rules for Ram Navami, Janmashtami, Ganesh Chaturthi, Vijayadashami, Shivaratri, Narasimha Chaturdashi, Karwa Chauth and Sankashti match Kane’s History of Dharmashastra. For Raksha Bandhan, Diwali, Dhanteras, Holika Dahan, Bhai Dooj and Vasant Panchami, the rule for a tithi that spans two days is still not matched.',
    needHi: 'धर्मसिन्धु या निर्णयसिन्धु', needEn: 'Dharmasindhu or Nirnayasindhu',
  },
  {
    id: 'parana', hi: 'हरिवासर और पारण का आखिरी समय', en: 'Harivasara and the latest time to break the fast',
    whyHi: 'दशमी वेध, द्वादशी रहते पारण और प्रदोष का समय (सूर्यास्त के बाद तीन मुहूर्त) किताब से मिल गए। हरिवासर द्वादशी का पहला चौथाई है, यह सिर्फ़ दूसरों के लेख में मिला, श्लोक में नहीं। सुबह के पारण की आखिरी सीमा ऐप की अपनी है।',
    whyEn: 'Dashami vedha, breaking the fast within Dwadashi, and the Pradosh time (three muhurtas after sunset) match the book. That Harivasara is the first quarter of Dwadashi was found only in secondary writing, not in a verse. The morning cut-off for breaking the fast is the app’s own.',
    needHi: 'धर्मसिन्धु या निर्णयसिन्धु का एकादशी प्रकरण', needEn: 'The Ekadashi section of Dharmasindhu or Nirnayasindhu',
  },
  {
    id: 'ai-answers', hi: 'ज्योतिषी चैट और AI के जवाब', en: 'Astrologer chat and AI answers',
    whyHi: 'AI अपने शब्दों में लिखता है, इसलिए हर वाक्य किताब का हो यह पक्का नहीं। चैट के तैयार सवाल मंत्र, उपाय और अच्छे महीने भी पूछते हैं। चैट ऐप में चल रही है।',
    whyEn: 'The AI writes in its own words, so not every line is sure to come from a book. The ready questions also ask for mantras, remedies and best months. The chat is working in the app.',
    needHi: 'आपका फ़ैसला: चैट ऐसे ही रहे, सिर्फ़ किताब वाले नियम बोले, या बंद हो', needEn: 'Your decision: keep the chat, limit it to book rules, or switch it off',
  },
];

export const HIDDEN_IDS_FOR_TEST = UNVERIFIED_FEATURES.filter((x) => !x.approved).map((x) => x.id);
