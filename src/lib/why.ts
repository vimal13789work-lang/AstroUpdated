/**
 * "क्यों?" का जवाब हर नतीजे के साथ: कौन सा नियम, कौन सी किताब, और जहाँ किताबें अलग बोलें वहाँ दोनों मत नाम से।
 * कुंडली की अपनी स्थिति पेज खुद देता है (Why का `chart`)।
 */
import { getJaiminiSchool, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from './jyotishCore';
import { calculateJaiminiCharaDasha } from './jaiminiSutramEngine';
import type { AshtakootaItem, AshtakootaMilanReport } from './ashtakootaMilan';
import type { KundaliData, PlanetKey } from './vedicKundali';

export type Pair = readonly [hi: string, en: string];
export interface BookView { by: Pair; says: Pair; /** ऐप इसी को मानकर चलता है */ used?: boolean }
export interface WhyRule { rule: Pair; book: Pair; views?: readonly BookView[] }

export const WHY = {
  bala: {
    rule: ['जन्म राशि से चन्द्र 1, 3, 6, 7, 10, 11 में शुभ है; शुक्ल पक्ष में 2, 5, 9 भी, अगर सामने वाला भाव खाली हो। जन्म नक्षत्र से तीसरी, पाँचवीं और सातवीं तारा वर्जित है; दूसरी बार गिनने पर सिर्फ़ एक चरण, तीसरी बार कोई दोष नहीं।',
      'The Moon is good in 1, 3, 6, 7, 10, 11 from the birth sign; in the waxing half also 2, 5, 9 if the facing house is free. The 3rd, 5th and 7th stars from the birth star are barred; in the second round only one quarter, in the third round none.'],
    book: ['मुहूर्त चिन्तामणि 4.1-4 और 4.12-13', 'Muhurta Chintamani 4.1-4 and 4.12-13'],
  },
  kp: {
    rule: ['जिस भाव का सवाल हो, उसके कस्प का उप-स्वामी जिन भावों से जुड़ा हो वही जवाब देता है।', 'The sub lord of the cusp in question answers through the houses it is linked with.'],
    book: ['के. एस. कृष्णमूर्ति, कृष्णमूर्ति पद्धति', 'K. S. Krishnamurti, Krishnamurti Padhdhati'],
  },
  nadi: {
    rule: ['विषय का कारक ग्रह लें; उसके साथ, दूसरे, बारहवें और सातवें में बैठे ग्रह संकेत देते हैं। किताब में कोई अंक या प्रतिशत नहीं है।', 'Take the karaka of the topic; planets with it and in the 2nd, 12th and 7th from it give the signals. The book has no points or percentages.'],
    book: ['आर. जी. राव, भृगु नंदी नाड़ी; बारह घर: मीन, नाड़ी ज्योतिष भाग 2', 'R. G. Rao, Bhrigu Nandi Nadi; the twelve houses: Meena, Nadi Jyothisha part 2'],
  },
  varshaphal: {
    rule: ['सूर्य जब जन्म वाली जगह लौटे, उस पल की कुंडली पूरे साल की है। पाँच अधिकारियों में सबसे बली ग्रह, जो लग्न को देखे, साल का स्वामी है।', 'The chart of the moment the Sun returns to its birth place is the chart of the year. The strongest of five officers that sees the Lagna is the lord of the year.'],
    book: ['ताजिकनीलकण्ठी, ग्रहाध्याय 30-40, 60-64', 'Tajika Neelakanthi, Grahadhyaya 30-40, 60-64'],
  },
  sahama: {
    rule: ['दो बिंदुओं का अंतर लग्न (या किसी और बिंदु) में जोड़ने से सहम बनता है; बीच में वह बिंदु न आए तो एक राशि और जुड़ती है। शुभ ग्रह देखें और उसका स्वामी बली हो तो वह विषय बढ़ता है।', 'A Sahama is the distance between two points added to the Lagna (or another point); if that point does not lie between them, one sign is added. The topic grows if benefics see it and its lord is strong.'],
    book: ['ताजिकनीलकण्ठी, सहमाध्याय 5-32; महीधर की टीका से मिलाया', 'Tajika Neelakanthi, Sahama chapter 5-32; compared with Mahidhara’s commentary'],
  },
  lalkitab: {
    rule: ['ग्रह को राशि से नहीं, खाने (घर) से पढ़ते हैं। हर खाने का फल और उपाय किताब में लिखा है।', 'Planets are read by house, not by sign. The result and the remedy for each house are written in the book.'],
    book: ['लाल किताब, 1939 से 1952', 'Lal Kitab, 1939 to 1952'],
  },
  milan: {
    rule: ['दोनों के चन्द्र नक्षत्र और राशि से आठ कूट देखे जाते हैं: 1, 2, 3, 4, 5, 6, 7 और 8 अंक, कुल 36।', 'Eight kootas are read from both Moon stars and signs: 1, 2, 3, 4, 5, 6, 7 and 8 points, 36 in all.'],
    book: ['मुहूर्त चिन्तामणि 6.21-37', 'Muhurta Chintamani 6.21-37'],
  },
  numerology: {
    rule: ['हर अंक के मित्र अंक किताब में गिनाए हैं। दो अंक उसी सूची में हों तो मिलते हैं; प्रतिशत किताब में नहीं है।', 'The book lists the numbers that go with each number. Two numbers match if they are on that list; the book gives no percentage.'],
    book: ['कीरो, Book of Numbers', 'Cheiro, Book of Numbers'],
  },
  vastu: {
    rule: ['घर की हर दिशा के लिए कमरे गिनाए गए हैं।', 'The rooms for each direction of the house are listed.'],
    book: ['बृहद्वास्तुमाला 150-155, वास्तुसौख्य 274-280, विश्वकर्मप्रकाश 2.94-98', 'Brihad Vastumala 150-155, Vastu Saukhya 274-280, Vishwakarma Prakash 2.94-98'],
  },
  dasha: {
    rule: ['महादशा का ग्रह अपनी जगह से फल देता है: अच्छी जगह हो तो अच्छा, नीच, अस्त या 6, 8, 12 में हो तो कमज़ोर। अन्तर्दशा का फल दोनों ग्रहों की जोड़ी से।', 'The planet of the main period acts by its place: good if well placed, weak if debilitated, combust or in 6, 8, 12. The sub-period is read from the pair.'],
    book: ['फलदीपिका 19-21, सारावली 42, जातक पारिजात 18, होरासार 18', 'Phaladeepika 19-21, Saravali 42, Jataka Parijata 18, Hora Sara 18'],
  },
} as const satisfies Record<string, WhyRule>;
export type WhyId = keyof typeof WHY;

/** त्योहार: जहाँ ग्रंथ अलग दिन कहते हैं */
export const FESTIVAL_VIEWS: Record<string, WhyRule> = {
  diwali: {
    rule: ['अमावस्या सूर्यास्त के बाद के समय (प्रदोष) में हो। दोनों शाम हो तो दूसरा दिन, बशर्ते दूसरे दिन सूर्यास्त के बाद कम से कम एक घटी (24 मिनट) अमावस्या बचे।', 'The new-moon tithi must touch the time after sunset (Pradosh). If it does on both evenings, the second day, provided at least one ghati (24 minutes) of it remains after sunset.'],
    book: ['धर्मसिन्धु, आश्विन अमावास्या निर्णय', 'Dharmasindhu, on the Ashvina new moon'],
    views: [
      { by: ['धर्मसिन्धु', 'Dharmasindhu'], says: ['दोनों दिन प्रदोष में अमावस्या हो तो दूसरा दिन।', 'If it touches Pradosh on both days, the second day.'], used: true },
      { by: ['कई पंचांग', 'Many almanacs'], says: ['जिस रात अमावस्या पूरी रहे वह दिन। 2024 में इसी से 31 अक्टूबर और 1 नवंबर, दो तारीखें छपीं।', 'The day whose night is fully in the new moon. In 2024 this gave two printed dates, 31 October and 1 November.'] },
    ],
  },
  'bhai-dooj': {
    rule: ['द्वितीया सिर्फ़ पहले दिन अपराह्न में हो तो पहला दिन; दोनों दिन हो या किसी दिन न हो तो दूसरा दिन।', 'If the second tithi is in the afternoon only on the first day, the first day; if on both days or neither, the second.'],
    book: ['धर्मसिन्धु, यमद्वितीया निर्णय', 'Dharmasindhu, on Yama Dvitiya'],
    views: [
      { by: ['धर्मसिन्धु', 'Dharmasindhu'], says: ['अपराह्न से तय करो; शक में दूसरा दिन।', 'Decide by the afternoon; when in doubt, the second day.'], used: true },
      { by: ['हेमाद्रि (कृत्यसारसमुच्चय में)', 'Hemadri (in Krityasara Samuccaya)'], says: ['मध्याह्न वाली, प्रतिपदा से जुड़ी द्वितीया।', 'The tithi at midday, joined with the first tithi.'] },
    ],
  },
  'vasant-panchami': {
    rule: ['पंचमी सिर्फ़ दूसरे दिन पूर्वाह्न में हो तभी दूसरा दिन; नहीं तो पहला।', 'The second day only if the fifth tithi is in the forenoon on that day alone; otherwise the first.'],
    book: ['धर्मसिन्धु, वसन्तपञ्चमी निर्णय', 'Dharmasindhu, on Vasanta Panchami'],
    views: [
      { by: ['धर्मसिन्धु, माधव', 'Dharmasindhu, Madhava'], says: ['चतुर्थी से जुड़ी (पहले दिन की) पंचमी।', 'The fifth tithi joined with the fourth (the first day).'], used: true },
      { by: ['हेमाद्रि', 'Hemadri'], says: ['षष्ठी से जुड़ी (दूसरे दिन की) पंचमी।', 'The fifth tithi joined with the sixth (the second day).'] },
    ],
  },
  'raksha-bandhan': {
    rule: ['पूर्णिमा सूर्योदय के बाद तीन मुहूर्त से ज़्यादा रहे तो उसी दिन, भद्रा छोड़कर अपराह्न या प्रदोष में; कम रहे तो पिछले दिन, भद्रा के बाद।', 'If the full moon lasts more than three muhurtas after sunrise, that day, in the afternoon or dusk, avoiding Bhadra; if less, the previous day, after Bhadra.'],
    book: ['धर्मसिन्धु, रक्षाबन्धन निर्णय', 'Dharmasindhu, on Raksha Bandhan'],
  },
  holika: {
    rule: ['पूर्णिमा प्रदोष में हो; दोनों दिन हो तो दूसरा दिन। पहले दिन आधी रात के बाद तक भद्रा हो, और अगले दिन पूर्णिमा साढ़े तीन पहर या ज़्यादा रहे, तो अगले दिन। ग्रंथ में साथ में बढ़ती प्रतिपदा की शर्त भी है; उसका नाप साफ़ नहीं है, इसलिए ऐप ने नहीं लगाई।', 'The full moon must touch dusk; if on both days, the second. If Bhadra lasts past midnight on the first day and next day the full moon lasts three and a half watches or more, then the next day. The text also asks for a growing first tithi; how to measure that is unclear, so the app does not apply it.'],
    book: ['धर्मसिन्धु, होलिका निर्णय', 'Dharmasindhu, on Holika'],
  },
  dhanteras: {
    rule: ['त्रयोदशी की शाम को यम का दीप। ग्रंथ में दो दिन की त्रयोदशी का अलग नियम नहीं मिला, इसलिए ऐप वही दिन लेता है जिस शाम त्रयोदशी ज़्यादा रहे।', 'The lamp for Yama on the evening of the thirteenth tithi. The text has no separate rule for two days, so the app takes the evening with more of the tithi.'],
    book: ['धर्मसिन्धु, आश्विन कृष्ण त्रयोदशी; दो दिन वाला हिस्सा ऐप का अपना', 'Dharmasindhu, Ashvina dark thirteenth; the two-day part is the app’s own'],
  },
  janmashtami: {
    rule: ['अष्टमी आधी रात में हो (स्मार्त)।', 'The eighth tithi must be there at midnight (Smarta).'],
    book: ['निर्णयसिन्धु, काणे के धर्मशास्त्र के इतिहास से', 'Nirnayasindhu, through Kane’s History of Dharmashastra'],
    views: [
      { by: ['स्मार्त (निर्णयसिन्धु)', 'Smarta (Nirnayasindhu)'], says: ['आधी रात की अष्टमी।', 'The eighth tithi at midnight.'], used: true },
      { by: ['वैष्णव मंदिर', 'Vaishnava temples'], says: ['सूर्योदय की अष्टमी।', 'The eighth tithi at sunrise.'] },
    ],
  },
};
export const PARANA_WHY: WhyRule = {
  rule: ['द्वादशी का पहला चौथाई हरिवासर है; उसे छोड़कर, सुबह के पहले तीन मुहूर्त में और द्वादशी रहते पारण करें। द्वादशी ज़रा भी न बचे तो सूर्योदय के बाद त्रयोदशी में।', 'The first quarter of the twelfth tithi is Harivasara; skip it, and break the fast in the first three muhurtas of the morning while the twelfth lasts. If none of it remains, then after sunrise on the thirteenth.'],
  book: ['हरिवासर: विष्णुधर्म, निर्णयामृत और मदनरत्न में उद्धृत; समय: धर्मसिन्धु, पारणाकाल', 'Harivasara: Vishnudharma, quoted in Nirnayamrita and Madanaratna; the time: Dharmasindhu, on breaking the fast'],
  views: [
    { by: ['बहुत से आचार्य (धर्मसिन्धु)', 'Many teachers (Dharmasindhu)'], says: ['सुबह के तीन मुहूर्त में ही।', 'Only within the first three muhurtas of the morning.'], used: true },
    { by: ['कुछ आचार्य (धर्मसिन्धु)', 'Some teachers (Dharmasindhu)'], says: ['अपराह्न में, ताकि बाकी नित्य कर्म न छूटें।', 'In the afternoon, so that the other daily rites are not missed.'] },
  ],
};
/** त्योहार की id से उसका नियम */
export const festivalWhy = (id: string, titleHi: string): WhyRule | null => {
  const t = `${id} ${titleHi}`;
  const at = (k: string) => FESTIVAL_VIEWS[k];
  if (/दीपावली \(महा|diwali|deepawali/i.test(t)) return at('diwali');
  if (/भाई दूज/.test(t)) return at('bhai-dooj');
  if (/बसंत पंचमी|वसंत पंचमी/.test(t)) return at('vasant-panchami');
  if (/रक्षाबंधन/.test(t)) return at('raksha-bandhan');
  if (/होलिका दहन/.test(t)) return at('holika');
  if (/धनतेरस/.test(t)) return at('dhanteras');
  if (/जन्माष्टमी/.test(t)) return at('janmashtami');
  return null;
};

/* ---- जैमिनि: टीकाओं के मतभेद ---- */

const KARAKA: readonly Pair[] = [['आत्मकारक', 'Atmakaraka'], ['अमात्यकारक', 'Amatyakaraka'], ['भ्रातृकारक', 'Bhratrikaraka'], ['मातृकारक', 'Matrikaraka'], ['पितृकारक', 'Pitrikaraka'], ['पुत्रकारक', 'Putrakaraka'], ['ज्ञातिकारक', 'Gnatikaraka'], ['दारकारक', 'Darakaraka']];

/** आठ कारक: राहु भी, और उसके अंश राशि के अंत से गिने जाते हैं क्योंकि वह उल्टा चलता है */
export function eightKarakas(k: KundaliData): { name: Pair; planet: PlanetKey }[] {
  const deg = (key: PlanetKey) => {
    const d = k.planets.find((p) => p.key === key)!.siderealLon % 30;
    return key === 'rahu' ? 30 - d : d;
  };
  const order = (['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu'] as PlanetKey[]).sort((a, b) => deg(b) - deg(a));
  return order.map((planet, i) => ({ name: KARAKA[i], planet }));
}

export interface Difference { title: Pair; same: boolean; views: BookView[] }

export function jaiminiDifferences(k: KundaliData, seven: { code: string; planetKey: PlanetKey }[], ageYears?: number): Difference[] {
  const say = (p: PlanetKey): Pair => [PLANET_NAMES_HI[p], PLANET_NAMES_EN[p]];
  const eight = eightKarakas(k);
  const [ak7, dk7] = [seven[0].planetKey, seven[seven.length - 1].planetKey];
  const [ak8, dk8] = [eight[0].planet, eight[7].planet];
  const line = (a: PlanetKey, d: PlanetKey): Pair => [`आत्मकारक ${say(a)[0]}, दारकारक ${say(d)[0]}।`, `Atmakaraka ${say(a)[1]}, Darakaraka ${say(d)[1]}.`];
  const now = (school: 'uchcha-neecha' | 'kn-rao') => {
    const list = calculateJaiminiCharaDasha(k, ageYears, school);
    return list.find((x) => x.isCurrent) ?? list[0];
  };
  const [bp, rao] = [now('uchcha-neecha'), now('kn-rao')];
  const dashaLine = (x: typeof bp): Pair => [
    `अभी ${RASHI_NAMES_HI[x.rashiIndex]} की दशा, उम्र ${Math.round(x.startAge)} से ${Math.round(x.endAge)} साल तक।`,
    `Now the period of ${RASHI_NAMES_EN[x.rashiIndex]}, from age ${Math.round(x.startAge)} to ${Math.round(x.endAge)}.`,
  ];
  const school = getJaiminiSchool();
  return [
    {
      title: ['कारक सात या आठ', 'Seven karakas or eight'],
      same: ak7 === ak8 && dk7 === dk8,
      views: [
        { by: ['सात कारक (सूर्य से शनि)', 'Seven karakas (Sun to Saturn)'], says: line(ak7, dk7), used: true },
        { by: ['आठ कारक (राहु भी)', 'Eight karakas (with Rahu)'], says: line(ak8, dk8) },
      ],
    },
    {
      title: ['चर दशा के साल', 'Years of the Chara Dasha'],
      same: bp.rashiIndex === rao.rashiIndex && Math.round(bp.startAge) === Math.round(rao.startAge) && Math.round(bp.endAge) === Math.round(rao.endAge),
      views: [
        { by: ['बृहत् पाराशर 161, वृद्धकारिका: उच्च स्वामी पर एक साल ज़्यादा, नीच पर एक कम', 'Brihat Parashara 161, Vriddha Karika: one year more for an exalted lord, one less for a debilitated one'], says: dashaLine(bp), used: school === 'uchcha-neecha' },
        { by: ['के. एन. राव: सीधी गिनती', 'K. N. Rao: plain count'], says: dashaLine(rao), used: school === 'kn-rao' },
      ],
    },
  ];
}

/* ---- मिलान: अंक कहाँ कटे ---- */

export interface LostPoints { id: AshtakootaItem['id']; lost: number; of: number; name: Pair; reason: Pair; relieved: boolean }
const KOOTA: Record<AshtakootaItem['id'], { name: Pair; why: Pair }> = {
  varna: { name: ['वर्ण', 'Varna'], why: ['लड़के की राशि का वर्ण लड़की की राशि के वर्ण से नीचे है', 'the groom’s sign class is below the bride’s'] },
  vashya: { name: ['वश्य', 'Vashya'], why: ['दोनों राशियाँ एक-दूसरे के वश में पूरी नहीं आतीं', 'the two signs do not fully hold each other'] },
  tara: { name: ['तारा', 'Tara'], why: ['एक के नक्षत्र से गिनने पर दूसरे का नक्षत्र 3, 5 या 7वीं तारा पर पड़ता है', 'counted from one star, the other falls on the 3rd, 5th or 7th tara'] },
  yoni: { name: ['योनि', 'Yoni'], why: ['दोनों नक्षत्रों की योनि का स्वभाव पूरा नहीं मिलता', 'the animal natures of the two stars do not fully agree'] },
  'graha-maitri': { name: ['ग्रह मैत्री', 'Graha Maitri'], why: ['दोनों राशियों के स्वामी पूरे मित्र नहीं हैं', 'the lords of the two signs are not full friends'] },
  gana: { name: ['गण', 'Gana'], why: ['दोनों नक्षत्रों के गण (देव, मनुष्य, राक्षस) अलग हैं', 'the two stars belong to different ganas'] },
  bhakoot: { name: ['भकूट', 'Bhakoot'], why: ['दोनों राशियाँ एक-दूसरे से 2-12, 5-9 या 6-8 पर हैं', 'the two signs are 2-12, 5-9 or 6-8 from each other'] },
  nadi: { name: ['नाड़ी', 'Nadi'], why: ['दोनों की नाड़ी एक ही है', 'both have the same nadi'] },
};
/** जहाँ सबसे ज़्यादा अंक कटे वह पहले */
export const lostPoints = (r: AshtakootaMilanReport): LostPoints[] =>
  r.kootas
    .filter((k) => k.obtained < k.maxPoints)
    .map((k) => ({
      id: k.id, lost: Math.round((k.maxPoints - k.obtained) * 10) / 10, of: k.maxPoints, name: KOOTA[k.id].name, relieved: k.status === 'parihar',
      reason: [`${KOOTA[k.id].why[0]} (${k.person1ValueHi} और ${k.person2ValueHi})।`, `${KOOTA[k.id].why[1][0].toUpperCase()}${KOOTA[k.id].why[1].slice(1)}.`] as Pair,
    }))
    .sort((a, b) => b.lost - a.lost);
