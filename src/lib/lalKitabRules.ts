import houseRows from '../data/rules/lalKitabHouses.json';
import type { PlanetKey } from './vedicKundali';

/**
 * लाल किताब 1952 (पंडित रूप चंद जोशी), व्याकरण वाला भाग, देवनागरी रूपांतर। पृष्ठ संख्या उसी की।
 * सिर्फ़ भाव (खाना) देखे जाते हैं; लग्न हमेशा पहला खाना।
 */
export interface LkPlace {
  key: PlanetKey;
  house: number;
}

/** दृष्टि, पृ. 102: 1→7 और 4→10 पूरी; 5→9 और 3→9, 11 आधी; 8→2, 2→6 और 6→12 चौथाई */
export const LK_ASPECTS: readonly { from: number; to: number; strength: 100 | 50 | 25 }[] = [
  { from: 1, to: 7, strength: 100 },
  { from: 4, to: 10, strength: 100 },
  { from: 5, to: 9, strength: 50 },
  { from: 3, to: 9, strength: 50 },
  { from: 3, to: 11, strength: 50 },
  { from: 8, to: 2, strength: 25 },
  { from: 2, to: 6, strength: 25 },
  { from: 6, to: 12, strength: 25 },
];

/** पक्के घर (1941 के शीर्षक) */
export const LK_PAKKA: Record<PlanetKey, readonly number[]> = {
  sun: [1], moon: [4], mars: [3, 8], mercury: [7], jupiter: [2, 5, 9, 11], venus: [7], saturn: [10], rahu: [12], ketu: [6],
};

/**
 * श्रेष्ठ और मन्दे घर: असली प्राचीन लाल किताब (गिरधारी लाल शर्मा), पृ. 33, 54, 75, 88, 108-109, 134, 160, 184, 206 के खाने।
 * श्रेष्ठ में उच्च घर और पक्का घर भी गिने हैं, मन्दे में नीच घर भी। दोनों में आए तो मिला-जुला।
 */
const GOOD_HOUSES: Record<PlanetKey, readonly number[]> = {
  sun: [1, 5, 8, 9, 12], moon: [1, 2, 3, 4, 5, 7, 9], mars: [1, 3, 5, 7, 9, 10, 12], mercury: [1, 2, 4, 5, 6, 7],
  jupiter: [1, 2, 4, 5, 8, 9, 11, 12], venus: [2, 3, 4, 7, 12], saturn: [2, 3, 7, 10, 12], rahu: [3, 4, 6], ketu: [3, 5, 6, 9, 10, 12],
};
const BAD_HOUSES: Record<PlanetKey, readonly number[]> = {
  sun: [6, 7, 10], moon: [6, 8, 10, 11, 12], mars: [4, 8], mercury: [3, 8, 9, 12],
  jupiter: [6, 7, 10], venus: [1, 6, 9], saturn: [1, 4, 5, 6], rahu: [1, 2, 5, 7, 8, 9, 11, 12], ketu: [6, 7, 8, 11],
};

export function lkHouseVerdict(planet: PlanetKey, house: number): 'good' | 'mixed' | 'challenging' {
  const good = GOOD_HOUSES[planet].includes(house);
  const bad = BAD_HOUSES[planet].includes(house);
  return good === bad ? 'mixed' : good ? 'good' : 'challenging';
}

export interface LkHouseResult {
  hi: string;
  en: string;
  /** किताब में उस घर का अलग उपाय न मिला हो तो खाली */
  remedyHi: string;
  remedyEn: string;
}

const HOUSE_ROWS = houseRows as Record<string, string[][]>;
for (const p of Object.keys(GOOD_HOUSES)) {
  const rows = HOUSE_ROWS[p];
  if (rows?.length !== 12 || !rows.every((r) => r.length === 4 && r[0] && r[1] && !r[2] === !r[3])) throw new Error(`lalKitabHouses.json: ${p}`);
}

/** हर ग्रह का हर घर में फल, उसी किताब से, अपने शब्दों में */
export function lkHouseResult(planet: PlanetKey, house: number): LkHouseResult {
  const [hi, en, remedyHi, remedyEn] = HOUSE_ROWS[planet][house - 1];
  return { hi, en, remedyHi, remedyEn };
}

/** दुश्मन ग्रह, पृ. 125-129 और 168 */
export const LK_ENEMIES_OF: Record<PlanetKey, readonly PlanetKey[]> = {
  jupiter: ['venus', 'mercury', 'rahu'],
  sun: ['venus', 'saturn', 'rahu', 'ketu'],
  moon: ['venus', 'mercury', 'saturn', 'rahu', 'ketu'],
  venus: ['sun', 'moon', 'rahu'],
  mars: ['mercury', 'ketu'],
  mercury: ['moon'],
  saturn: ['sun', 'moon', 'mars'],
  rahu: ['venus', 'sun', 'mars'],
  ketu: ['moon', 'mars'],
};

/** सोया खाना जगाने वाला ग्रह (दोहा, "सोए हुए ग्रह") */
export const LK_HOUSE_WAKER: Record<number, PlanetKey> = {
  1: 'mars', 2: 'moon', 3: 'mercury', 4: 'moon', 5: 'sun', 6: 'rahu', 7: 'venus', 8: 'moon', 9: 'jupiter', 10: 'saturn', 11: 'jupiter', 12: 'ketu',
};

/** ग्रह सोया है तो वह खाली खाना, जिसकी वजह से सोया; जागा हो तो null */
export function lkSleepCause(planets: readonly LkPlace[], p: LkPlace): number | null {
  if (LK_PAKKA[p.key].includes(p.house)) return null; // अपने पक्के घर में हमेशा जागता
  const empty = (h: number) => !planets.some((x) => x.house === h);
  if (p.house > 6 && [1, 2, 3, 4, 5, 6].every(empty)) return 1; // पहली तरफ़ खाली, बाद के सब सोए
  // ये चार जोड़ियाँ किताब अलग से लिखती है
  if (p.house === 7) return empty(1) ? 1 : null;
  if (p.house === 9 || p.house === 10) return empty(2) ? 2 : null;
  if (p.house === 11) return empty(3) ? 3 : null;
  if (p.house === 2 && empty(10)) return 10;
  const seen = LK_ASPECTS.filter((a) => a.from === p.house).map((a) => a.to);
  // जिसकी दृष्टि में कोई ग्रह न हो, वह सोया
  return seen.length > 0 && seen.every(empty) ? seen[0] : null;
}

export interface LkTeva {
  /** खाना 10 में आपस में दुश्मन ग्रह */
  andha: boolean;
  /** सूरज 4 और शनि 7 */
  ardhAndha: boolean;
  /** राहु या केतु 4 में या चन्द्र के साथ, और शनि 11 में या गुरु के साथ */
  dharmi: boolean;
  /** 1, 4, 7, 10 खाली, या उनमें सिर्फ़ एक अकेला पापी ग्रह या बुध */
  nabalig: boolean;
}

export function lkTeva(planets: readonly LkPlace[]): LkTeva {
  const at = (h: number) => planets.filter((p) => p.house === h).map((p) => p.key);
  const house = (k: PlanetKey) => planets.find((p) => p.key === k)?.house;
  const ten = at(10);
  const kendra = [1, 4, 7, 10].flatMap(at);
  const nodeTamed = (['rahu', 'ketu'] as const).some((n) => house(n) === 4 || house(n) === house('moon'));
  return {
    andha: ten.some((a) => ten.some((b) => a !== b && LK_ENEMIES_OF[a].includes(b))),
    ardhAndha: house('sun') === 4 && house('saturn') === 7,
    dharmi: nodeTamed && (house('saturn') === 11 || house('saturn') === house('jupiter')),
    nabalig: kendra.length === 0 || (kendra.length === 1 && ['saturn', 'rahu', 'ketu', 'mercury'].includes(kendra[0])),
  };
}

/** ऋण, पृ. 125-129: ग्रह की जड़ (अपनी राशि का खाना), और जड़ बिगाड़ने वाले दुश्मन */
export interface LkRinRule {
  id: string;
  planet: PlanetKey;
  /** ग्रह इन खानों में हो तो दूसरी हालत नहीं बनती */
  safeHouses: readonly number[];
  root: readonly { houses: readonly number[]; enemies: readonly PlanetKey[] }[];
  /** पहली हालत: ग्रह 9 में और बुध इन खानों में */
  mercuryRoot: readonly number[];
}

export const LK_RINS: readonly LkRinRule[] = [
  {
    id: 'pitra-rin', planet: 'jupiter', safeHouses: [2, 3, 5, 6, 9, 12], mercuryRoot: [12],
    root: [
      { houses: [2], enemies: ['saturn'] },
      { houses: [5], enemies: ['venus'] },
      { houses: [9], enemies: ['mercury'] },
      { houses: [12], enemies: ['rahu'] },
      { houses: [3, 6], enemies: ['mercury', 'venus', 'saturn'] },
    ],
  },
  { id: 'swayam-rin', planet: 'sun', safeHouses: [1, 11], mercuryRoot: [5], root: [{ houses: [5], enemies: ['venus', 'saturn', 'rahu', 'ketu'] }] },
  { id: 'matri-rin', planet: 'moon', safeHouses: [4], mercuryRoot: [4], root: [{ houses: [4], enemies: ['venus', 'mercury', 'saturn'] }] },
  { id: 'stri-rin', planet: 'venus', safeHouses: [1, 8], mercuryRoot: [2, 7], root: [{ houses: [2, 7], enemies: ['sun', 'moon', 'rahu'] }] },
  { id: 'sambandhi-rin', planet: 'mars', safeHouses: [7], mercuryRoot: [1, 8], root: [{ houses: [1, 8], enemies: ['mercury', 'ketu'] }] },
  { id: 'behan-rin', planet: 'mercury', safeHouses: [2, 12], mercuryRoot: [], root: [{ houses: [3, 6], enemies: ['moon'] }] },
  { id: 'zalimana-rin', planet: 'saturn', safeHouses: [3, 4], mercuryRoot: [10, 11], root: [{ houses: [10, 11], enemies: ['sun', 'moon', 'mars'] }] },
  { id: 'anjanme-rin', planet: 'rahu', safeHouses: [6], mercuryRoot: [12], root: [{ houses: [12], enemies: ['sun', 'venus', 'mars'] }] },
  { id: 'kudrati-rin', planet: 'ketu', safeHouses: [2], mercuryRoot: [6], root: [{ houses: [6], enemies: ['moon', 'mars'] }] },
];

/** ऋण बनाने वाले ग्रह और उनके खाने; खाली सूची = ऋण नहीं */
export function lkRinCause(planets: readonly LkPlace[], rule: LkRinRule): LkPlace[] {
  const own = planets.find((p) => p.key === rule.planet);
  if (!own) return [];
  const mercury = planets.find((p) => p.key === 'mercury');
  if (own.house === 9 && mercury && rule.mercuryRoot.includes(mercury.house)) return [mercury];
  if (rule.safeHouses.includes(own.house)) return [];
  return planets.filter((p) => rule.root.some((r) => r.houses.includes(p.house) && r.enemies.includes(p.key)));
}

/** मसनूई (बनावटी) ग्रह, पृ. 169: एक खाने में बैठे दो ग्रह मिलकर */
export const LK_MASNUI: readonly { pair: readonly [PlanetKey, PlanetKey]; hi: string; en: string; aboutHi: string; aboutEn: string; tone: 'good' | 'mixed' | 'caution' }[] = [
  { pair: ['sun', 'venus'], hi: 'बनावटी बृहस्पति', en: 'Artificial Jupiter', aboutHi: 'संतान का जन्म', aboutEn: 'birth of children', tone: 'mixed' },
  { pair: ['mercury', 'venus'], hi: 'बनावटी सूरज', en: 'Artificial Sun', aboutHi: 'सेहत', aboutEn: 'health', tone: 'good' },
  { pair: ['sun', 'jupiter'], hi: 'बनावटी चन्द्र', en: 'Artificial Moon', aboutHi: 'माता-पिता के खून का रिश्ता', aboutEn: 'the parents’ blood line', tone: 'good' },
  { pair: ['sun', 'mercury'], hi: 'बनावटी मंगल नेक', en: 'Artificial good Mars', aboutHi: 'संतान की उम्र', aboutEn: 'the life of children', tone: 'good' },
  { pair: ['sun', 'saturn'], hi: 'बनावटी मंगल बद और नीच राहु', en: 'Artificial bad Mars and low Rahu', aboutHi: 'संतान, और झगड़े-फ़साद', aboutEn: 'children, and quarrels', tone: 'caution' },
  { pair: ['jupiter', 'rahu'], hi: 'बनावटी बुध', en: 'Artificial Mercury', aboutHi: 'इज़्ज़त और नाम', aboutEn: 'respect and name', tone: 'mixed' },
  { pair: ['venus', 'jupiter'], hi: 'बनावटी शनि (केतु स्वभाव)', en: 'Artificial Saturn (Ketu-like)', aboutHi: 'सेहत और बीमारी', aboutEn: 'health and illness', tone: 'mixed' },
  { pair: ['mars', 'mercury'], hi: 'बनावटी शनि (राहु स्वभाव)', en: 'Artificial Saturn (Rahu-like)', aboutHi: 'सेहत और बीमारी', aboutEn: 'health and illness', tone: 'caution' },
  { pair: ['mars', 'saturn'], hi: 'बनावटी ऊँचा राहु', en: 'Artificial high Rahu', aboutHi: 'झगड़े और उनसे निकलना', aboutEn: 'quarrels and getting through them', tone: 'mixed' },
  { pair: ['venus', 'saturn'], hi: 'बनावटी ऊँचा केतु', en: 'Artificial high Ketu', aboutHi: 'ऐश-आराम', aboutEn: 'comfort and pleasure', tone: 'good' },
  { pair: ['moon', 'saturn'], hi: 'बनावटी नीच केतु', en: 'Artificial low Ketu', aboutHi: 'ऐश-आराम', aboutEn: 'comfort and pleasure', tone: 'caution' },
];

/** लाल किताब 1952: कारण पृ. 126-127, असर पृ. 131-139, उपाय पृ. 140-141 (पन्ने की तस्वीर से पढ़ा) */
export const RIN_BOOK: Record<string, { badHi: string; badEn: string; remedyHi: string; remedyEn: string }> = {
  'pitra-rin': { badHi: 'बाल सफ़ेद होने की उम्र से मान और धन घटने लगता है।', badEn: 'Honour and money begin to fall from the age when hair turns white.', remedyHi: 'खून के हर रिश्तेदार से एक-एक पैसा लेकर एक ही दिन मंदिर में दें, या घर के पास के मंदिर और पीपल की सेवा करें।', remedyEn: 'Take one coin from every blood relative and give it to a temple on one day, or look after the temple or peepal near the family home.' },
  'swayam-rin': { badHi: 'जवानी में ही मुक़दमे, क़र्ज़ और बीमारी घेर लेते हैं।', badEn: 'Court cases, debts and illness come already in youth.', remedyHi: 'खून के सब रिश्तेदार बराबर हिस्सा डालकर एक यज्ञ करें।', remedyEn: 'All blood relatives give an equal share and hold one yajna together.' },
  'matri-rin': { badHi: 'जमा पैसा बीमारी, जुर्माने और बेकार ख़र्च में चला जाता है; मन को चैन नहीं मिलता।', badEn: 'Savings go to illness, fines and needless costs; the mind finds no rest.', remedyHi: 'खून के हर रिश्तेदार से बराबर चाँदी लेकर एक ही दिन दरिया में बहाएँ।', remedyEn: 'Take equal silver from every blood relative and let it flow into a river on one day.' },
  'stri-rin': { badHi: 'खुशी के मौक़े पर कोई दुख आ जाता है; शादी का सुख नहीं टिकता।', badEn: 'Some sorrow arrives at happy times; the joy of marriage does not last.', remedyHi: 'खून के सब रिश्तेदार बराबर हिस्सा डालकर एक ही दिन सौ गायों को अच्छा भोजन खिलाएँ; कोई गाय अंगहीन न हो।', remedyEn: 'All blood relatives give an equal share and feed one hundred healthy cows well on one day.' },
  'sambandhi-rin': { badHi: 'नाम और काम बनते-बनते अचानक टूटता है, ख़ासकर 28 से 36 की उम्र में; साथी मदद नहीं करते।', badEn: 'Name and work break suddenly just as they form, mostly from age 28 to 36; friends do not help.', remedyHi: 'हर रिश्तेदार से एक-एक पैसा लेकर किसी वैद्य या कारीगर को दें कि वह अपना कुछ काम मुफ़्त करे।', remedyEn: 'Take one coin from every relative and give it to a healer or craftsman so that he does part of his work free.' },
  'behan-rin': { badHi: 'बोली से नुकसान होता है और संतान होने के बाद धन घटता है।', badEn: 'Speech causes losses, and money falls after a child is born.', remedyHi: 'खून के हर रिश्तेदार से एक-एक पीली कौड़ी लेकर एक ही दिन जलाएँ और राख उसी दिन दरिया में बहाएँ।', remedyEn: 'Take one yellow cowrie from every blood relative, burn them on one day and let the ash flow into a river the same day.' },
  'zalimana-rin': { badHi: 'मकान बनता या ख़रीदा जाता है, पर उसका आराम नहीं मिलता।', badEn: 'A house is built or bought, but it gives no comfort.', remedyHi: 'खून के सब रिश्तेदार बराबर हिस्सा डालकर सौ अलग-अलग जगह की मछलियों को एक ही दिन भोजन दें।', remedyEn: 'All blood relatives give an equal share and feed fish of one hundred different places on one day.' },
  'anjanme-rin': { badHi: 'चोरी, धोखे और बेवजह मुक़दमों से धन जाता है।', badEn: 'Money goes through theft, deceit and court cases without cause.', remedyHi: 'खून के हर रिश्तेदार से एक-एक नारियल लेकर एक जगह इकट्ठा करें और एक ही दिन दरिया में बहाएँ।', remedyEn: 'Take one coconut from every blood relative, gather them in one place and let them flow into a river on one day.' },
  'kudrati-rin': { badHi: 'संतान की चिंता रहती है और सफ़र में जमा पैसा ख़र्च होता है।', badEn: 'Worry about children, and savings spent on travel.', remedyHi: 'खून के सब रिश्तेदार बराबर हिस्सा डालकर एक ही दिन सौ कुत्तों को अच्छा भोजन दें।', remedyEn: 'All blood relatives give an equal share and feed one hundred dogs well on one day.' },
};
export const RIN_CLEAR = ['यह ऋण नहीं बनता।', 'This debt is not formed.'] as const;
