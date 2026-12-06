import { CityLocation } from '../data/indianCities';

export type PlanetKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn'
  | 'rahu'
  | 'ketu';

export type DignityLevel =
  | 'exalted'
  | 'own'
  | 'friend'
  | 'neutral'
  | 'enemy'
  | 'debilitated';

export interface KundaliPlanetPosition {
  key: PlanetKey;
  nameHi: string;
  shortHi: string;
  symbol: string;
  siderealLon: number; // 0..360
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  degreeInRashi: number; // 0..30
  degreeFormatted: string; // e.g. 14° 22'
  nakshatraIndex: number; // 0..26
  nakshatraNameHi: string;
  nakshatraPada: number; // 1..4
  nakshatraLordHi: string;
  house: number; // 1..12 from Lagna
  navamshaRashiIndex: number; // 0..11 (D9)
  navamshaRashiNameHi: string;
  navamshaHouse: number; // 1..12 from D9 Lagna
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: DignityLevel;
  dignityLabelHi: string;
}

export interface KundaliHouseInfo {
  houseNumber: number; // 1..12
  titleHi: string;
  domainHi: string;
  beginnerDescHi: string;
  rashiIndex: number; // 0..11
  rashiNumber: number; // 1..12
  rashiNameHi: string;
  lordHi: string;
  planets: KundaliPlanetPosition[];
  houseSummaryHi: string;
}

export interface KundaliYogaCheck {
  id: string;
  nameHi: string;
  present: boolean;
  category: 'shubh' | 'dosh' | 'transit';
  statusLabelHi: string;
  explanationHi: string;
  adviceHi: string;
}

export interface AvakahadaDetails {
  lagnaRashiHi: string;
  lagnaLordHi: string;
  lagnaDegreeFormatted: string;
  janmaRashiHi: string;
  janmaRashiLordHi: string;
  janmaNakshatraHi: string;
  janmaPada: number;
  nameSyllableHi: string;
  ganaHi: string;
  nadiHi: string;
  varnaHi: string;
  tattvaHi: string;
  payaHi: string;
  yoniHi: string;
}

export interface KundaliData {
  name: string;
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  city: CityLocation;
  ayanamsa: number;
  ayanamsaFormatted: string;
  lagnaLon: number;
  lagnaRashiIndex: number;
  lagnaRashiNameHi: string;
  lagnaDegreeInRashi: number;
  lagnaNakshatraHi: string;
  lagnaPada: number;
  navamshaLagnaRashiIndex: number;
  navamshaLagnaRashiNameHi: string;
  planets: KundaliPlanetPosition[];
  houses: KundaliHouseInfo[];
  navamshaHouses: {
    houseNumber: number;
    rashiIndex: number;
    rashiNumber: number;
    rashiNameHi: string;
    planets: KundaliPlanetPosition[];
  }[];
  avakahada: AvakahadaDetails;
  yogasAndChecks: KundaliYogaCheck[];
  manglik: KundaliYogaCheck;
  sadeSati: KundaliYogaCheck;
}

// ============================================================================
// CONSTANTS & CLASSICAL VEDIC TABLES
// ============================================================================

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const RASHI_NAMES_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
];

const RASHI_LORDS_HI = [
  'मंगल', 'शुक्र', 'बुध', 'चन्द्र', 'सूर्य', 'बुध',
  'शुक्र', 'मंगल', 'बृहस्पति', 'शनि', 'शनि', 'बृहस्पति',
];

const RASHI_TATTVA_HI = [
  'अग्नि', 'पृथ्वी', 'वायु', 'जल', 'अग्नि', 'पृथ्वी',
  'वायु', 'जल', 'अग्नि', 'पृथ्वी', 'वायु', 'जल',
];

const RASHI_VARNA_HI = [
  'क्षत्रिय', 'वैश्य', 'शूद्र', 'ब्राह्मण',
  'क्षत्रिय', 'वैश्य', 'शूद्र', 'ब्राह्मण',
  'क्षत्रिय', 'वैश्य', 'शूद्र', 'ब्राह्मण',
];

export const NAKSHATRA_NAMES_HI = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
  'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी',
  'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा',
  'पूर्व भाद्रपद', 'उत्तर भाद्रपद', 'रेवती',
];

const NAKSHATRA_LORDS_HI = [
  'केतु', 'शुक्र', 'सूर्य', 'चन्द्र', 'मंगल', 'राहु', 'बृहस्पति', 'शनि', 'बुध',
  'केतु', 'शुक्र', 'सूर्य', 'चन्द्र', 'मंगल', 'राहु', 'बृहस्पति', 'शनि', 'बुध',
  'केतु', 'शुक्र', 'सूर्य', 'चन्द्र', 'मंगल', 'राहु', 'बृहस्पति', 'शनि', 'बुध',
];

const NAKSHATRA_GANA_HI = [
  'देव', 'मनुष्य', 'राक्षस', 'मनुष्य', 'देव', 'मनुष्य', 'देव', 'देव', 'राक्षस',
  'राक्षस', 'मनुष्य', 'मनुष्य', 'देव', 'राक्षस', 'देव', 'राक्षस', 'देव', 'राक्षस',
  'राक्षस', 'मनुष्य', 'मनुष्य', 'देव', 'राक्षस', 'राक्षस', 'मनुष्य', 'मनुष्य', 'देव',
];

const NAKSHATRA_NADI_HI = [
  'आदि', 'मध्य', 'अंत्य', 'अंत्य', 'मध्य', 'आदि', 'आदि', 'मध्य', 'अंत्य',
  'अंत्य', 'मध्य', 'आदि', 'आदि', 'मध्य', 'अंत्य', 'अंत्य', 'मध्य', 'आदि',
  'आदि', 'मध्य', 'अंत्य', 'अंत्य', 'मध्य', 'आदि', 'आदि', 'मध्य', 'अंत्य',
];

const NAKSHATRA_YONI_HI = [
  'अश्व', 'गज', 'मेष', 'सर्प', 'सर्प', 'श्वान', 'मार्जार', 'मेष', 'मार्जार',
  'मूषक', 'मूषक', 'गौ', 'महिष', 'व्याघ्र', 'महिष', 'व्याघ्र', 'मृग', 'मृग',
  'श्वान', 'वानर', 'नकुल', 'वानर', 'सिंह', 'अश्व', 'सिंह', 'गौ', 'गज',
];

// 27 Nakshatras × 4 Padas = 108 traditional Hindi naming syllables
const NAKSHATRA_SYLLABLES_HI: string[][] = [
  ['चू', 'चे', 'चो', 'ला'],
  ['ली', 'लू', 'ले', 'लो'],
  ['अ', 'ई', 'उ', 'ए'],
  ['ओ', 'वा', 'वी', 'वू'],
  ['वे', 'वो', 'का', 'की'],
  ['कू', 'घ', 'ङ', 'छ'],
  ['के', 'को', 'हा', 'ही'],
  ['हू', 'हे', 'हो', 'डा'],
  ['डी', 'डू', 'डे', 'डो'],
  ['मा', 'मी', 'मू', 'मे'],
  ['मो', 'टा', 'टी', 'टू'],
  ['टे', 'टो', 'पा', 'पी'],
  ['पू', 'ष', 'ण', 'ठ'],
  ['पे', 'पो', 'रा', 'री'],
  ['रू', 'रे', 'रो', 'ता'],
  ['ती', 'तू', 'ते', 'तो'],
  ['ना', 'नी', 'नू', 'ने'],
  ['नो', 'या', 'यी', 'यू'],
  ['ये', 'यो', 'भा', 'भी'],
  ['भू', 'धा', 'फा', 'ढा'],
  ['भे', 'भो', 'जा', 'जी'],
  ['खी', 'खू', 'खे', 'खो'],
  ['गा', 'गी', 'गू', 'गे'],
  ['गो', 'सा', 'सी', 'सू'],
  ['से', 'सो', 'दा', 'दी'],
  ['दू', 'थ', 'झ', 'ञ'],
  ['दे', 'दो', 'चा', 'ची'],
];

const HOUSE_META: {
  titleHi: string;
  domainHi: string;
  beginnerDescHi: string;
}[] = [
  {
    titleHi: 'प्रथम भाव (लग्न / तनु भाव)',
    domainHi: 'व्यक्तित्व, स्वास्थ्य एवं आत्मबल',
    beginnerDescHi: 'यह कुंडली का सबसे मुख्य भाव है। यह आपके स्वभाव, शारीरिक संरचना, आत्मविश्वास और जीवन के प्रति दृष्टिकोण को दर्शाता है।',
  },
  {
    titleHi: 'द्वितीय भाव (धन एवं कुटुंब भाव)',
    domainHi: 'संचित धन, वाणी एवं परिवार',
    beginnerDescHi: 'यह भाव बचत, पारिवारिक संस्कार, आपकी वाणी की मधुरता, प्रारंभिक शिक्षा और भोजन संबंधी आदतों का संकेत देता है।',
  },
  {
    titleHi: 'तृतीय भाव (सहज एवं पराक्रम भाव)',
    domainHi: 'साहस, छोटे भाई-बहन व संवाद',
    beginnerDescHi: 'यह आपके परिश्रम, कला-कौशल, लेखन, छोटी यात्राओं और चुनौतियों का सामना करने के साहस को बताता है।',
  },
  {
    titleHi: 'चतुर्थ भाव (सुख एवं मातृ भाव)',
    domainHi: 'माता, गृह, वाहन व मन की शांति',
    beginnerDescHi: 'यह भाव पारिवारिक सुख, घर-संपत्ति, वाहन, माता के साथ संबंध और आपके भीतर के भावनात्मक संतोष को दर्शाता है।',
  },
  {
    titleHi: 'पंचम भाव (सुत एवं विद्या भाव)',
    domainHi: 'बुद्धि, रचनात्मकता, शिक्षा व संतान',
    beginnerDescHi: 'यह उच्च ज्ञान, रचनात्मक प्रतिभा, प्रेम-सौहार्द, संतान सुख और पूर्व पुण्य से मिलने वाली समझ का भाव है।',
  },
  {
    titleHi: 'षष्ठ भाव (रिपु एवं सेवा भाव)',
    domainHi: 'दिनचर्या, सेवा, रोग-प्रतिरोध व प्रतिस्पर्धा',
    beginnerDescHi: 'यह नौकरी में सेवा भाव, अनुशासित दिनचर्या, स्वास्थ्य प्रबंधन और जीवन की बाधाओं पर विजय पाने की क्षमता को दिखाता है।',
  },
  {
    titleHi: 'सप्तम भाव (कलत्र एवं साझेदारी भाव)',
    domainHi: 'विवाह, जीवनसाथी व व्यापारिक साझेदारी',
    beginnerDescHi: 'यह दांपत्य जीवन, जीवनसाथी का स्वभाव, व्यापारिक साझेदारी और समाज के साथ आपके सीधे व्यवहार को दर्शाता है।',
  },
  {
    titleHi: 'अष्टम भाव (आयु एवं गूढ़ ज्ञान भाव)',
    domainHi: 'आंतरिक परिवर्तन, शोध एवं दीर्घायु',
    beginnerDescHi: 'यह गहन अध्ययन, ज्योतिष-अध्यात्म, जीवन में बड़े बदलाव, पैतृक संपत्ति और धैर्यपूर्वक संकट से उबरने की शक्ति बताता है।',
  },
  {
    titleHi: 'नवम भाव (भाग्य एवं धर्म भाव)',
    domainHi: 'भाग्य, गुरु, धर्म व लंबी यात्राएँ',
    beginnerDescHi: 'यह जीवन का सबसे शुभ त्रिकोण भाव है। यह पिता, गुरु, उच्च दर्शन, तीर्थ-यात्रा और नैतिक मूल्यों से मिलने वाले सहयोग को दर्शाता है।',
  },
  {
    titleHi: 'दशम भाव (कर्म एवं राज्य भाव)',
    domainHi: 'करियर, पद-प्रतिष्ठा एवं कार्यक्षेत्र',
    beginnerDescHi: 'यह आपकी आजीविका, व्यवसाय या नौकरी में सफलता, सामाजिक सम्मान और समाज के प्रति आपके योगदान का मुख्य केंद्र है।',
  },
  {
    titleHi: 'एकादश भाव (लाभ एवं आय भाव)',
    domainHi: 'आय, इच्छापूर्ति एवं मित्र-समूह',
    beginnerDescHi: 'यह नियमित आमदनी, मेहनत के फल, बड़े भाई-बहन, सहयोगी मित्रों और जीवन की महत्वाकांक्षाओं की पूर्ति को बताता है।',
  },
  {
    titleHi: 'द्वादश भाव (व्यय एवं मोक्ष भाव)',
    domainHi: 'व्यय, विदेश योग, ध्यान व आध्यात्मिक विश्राम',
    beginnerDescHi: 'यह निवेश-खर्च, विदेश यात्रा या दूर स्थान से लाभ, दान-पुण्य, निद्रा और आध्यात्मिक एकांत को दर्शाता है।',
  },
];

interface PlanetMeta {
  key: PlanetKey;
  nameHi: string;
  shortHi: string;
  symbol: string;
  exaltedRashi: number; // -1 if none/debated
  debilitatedRashi: number;
  ownRashis: number[];
  friendRashis: number[];
  enemyRashis: number[];
  combustOrbDeg: number; // 0 if never combust
}

const PLANET_META: Record<PlanetKey, PlanetMeta> = {
  sun: {
    key: 'sun',
    nameHi: 'सूर्य',
    shortHi: 'सू',
    symbol: '☉',
    exaltedRashi: 0, // Mesha
    debilitatedRashi: 6, // Tula
    ownRashis: [4], // Simha
    friendRashis: [3, 7, 8, 11],
    enemyRashis: [1, 9, 10],
    combustOrbDeg: 0,
  },
  moon: {
    key: 'moon',
    nameHi: 'चन्द्र',
    shortHi: 'चं',
    symbol: '☽',
    exaltedRashi: 1, // Vrishabha
    debilitatedRashi: 7, // Vrishchika
    ownRashis: [3], // Karka
    friendRashis: [2, 4, 5],
    enemyRashis: [],
    combustOrbDeg: 12,
  },
  mars: {
    key: 'mars',
    nameHi: 'मंगल',
    shortHi: 'मं',
    symbol: '♂',
    exaltedRashi: 9, // Makara
    debilitatedRashi: 3, // Karka
    ownRashis: [0, 7],
    friendRashis: [4, 8, 11],
    enemyRashis: [2, 5],
    combustOrbDeg: 17,
  },
  mercury: {
    key: 'mercury',
    nameHi: 'बुध',
    shortHi: 'बु',
    symbol: '☿',
    exaltedRashi: 5, // Kanya
    debilitatedRashi: 11, // Meena
    ownRashis: [2, 5],
    friendRashis: [1, 4, 6],
    enemyRashis: [3],
    combustOrbDeg: 14,
  },
  jupiter: {
    key: 'jupiter',
    nameHi: 'बृहस्पति',
    shortHi: 'गु',
    symbol: '♃',
    exaltedRashi: 3, // Karka
    debilitatedRashi: 9, // Makara
    ownRashis: [8, 11],
    friendRashis: [0, 4, 7],
    enemyRashis: [1, 2, 5, 6],
    combustOrbDeg: 11,
  },
  venus: {
    key: 'venus',
    nameHi: 'शुक्र',
    shortHi: 'शु',
    symbol: '♀',
    exaltedRashi: 11, // Meena
    debilitatedRashi: 5, // Kanya
    ownRashis: [1, 6],
    friendRashis: [2, 9, 10],
    enemyRashis: [3, 4],
    combustOrbDeg: 10,
  },
  saturn: {
    key: 'saturn',
    nameHi: 'शनि',
    shortHi: 'श',
    symbol: '♄',
    exaltedRashi: 6, // Tula
    debilitatedRashi: 0, // Mesha
    ownRashis: [9, 10],
    friendRashis: [1, 2, 5],
    enemyRashis: [3, 4, 7],
    combustOrbDeg: 15,
  },
  rahu: {
    key: 'rahu',
    nameHi: 'राहु',
    shortHi: 'रा',
    symbol: '☊',
    exaltedRashi: 1, // Vrishabha (traditional)
    debilitatedRashi: 7, // Vrishchika
    ownRashis: [10],
    friendRashis: [2, 5, 6, 9],
    enemyRashis: [3, 4],
    combustOrbDeg: 0,
  },
  ketu: {
    key: 'ketu',
    nameHi: 'केतु',
    shortHi: 'के',
    symbol: '☋',
    exaltedRashi: 7, // Vrishchika (traditional)
    debilitatedRashi: 1, // Vrishabha
    ownRashis: [7],
    friendRashis: [0, 8, 11],
    enemyRashis: [3, 4],
    combustOrbDeg: 0,
  },
};

const DIGNITY_LABELS_HI: Record<DignityLevel, string> = {
  exalted: 'उच्च (बलवान)',
  own: 'स्वराशि (मज़बूत)',
  friend: 'मित्र राशि',
  neutral: 'सम स्थिति',
  enemy: 'शत्रु राशि',
  debilitated: 'नीच (सावधानी)',
};

// ============================================================================
// ASTRONOMICAL ENGINE (JPL KEPLERIAN PLANETS + MEEUS SUN/MOON + LAHIRI)
// ============================================================================

function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function sinD(deg: number): number {
  return Math.sin(deg * DEG2RAD);
}

function cosD(deg: number): number {
  return Math.cos(deg * DEG2RAD);
}

function toJulianDayUTC(year: number, month: number, day: number, utcHours: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    utcHours / 24 +
    B -
    1524.5
  );
}

function getLahiriAyanamsa(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  return 23.8530556 + 1.39697128 * T + 0.0003086 * T * T;
}

function formatDegreeMin(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const d = Math.floor(normalized);
  const m = Math.floor((normalized - d) * 60);
  return `${d}° ${String(m).padStart(2, '0')}'`;
}

// High-accuracy Sun tropical longitude
function getSunTropicalLon(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = mod360(280.46646 + T * (36000.76983 + 0.0003032 * T));
  const M = mod360(357.52911 + T * (35999.05029 - 0.0001537 * T));
  const C =
    sinD(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    sinD(2 * M) * (0.019993 - 0.000101 * T) +
    sinD(3 * M) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  return mod360(L0 + C - 0.00569 - 0.00478 * sinD(omega));
}

// High-accuracy Moon tropical longitude (ELP-2000 top 20 terms)
function getMoonTropicalLon(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const Lp = mod360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = mod360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
  const M = mod360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
  const Mp = mod360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
  const F = mod360(93.272095 + 483202.0175233 * T - 0.0036539 * T * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;

  const sumL =
    6288774 * sinD(Mp) +
    1274027 * sinD(2 * D - Mp) +
    658314 * sinD(2 * D) +
    213618 * sinD(2 * Mp) -
    185116 * E * sinD(M) -
    114332 * sinD(2 * F) +
    58793 * sinD(2 * D - 2 * Mp) +
    57066 * E * sinD(2 * D - M - Mp) +
    53322 * sinD(2 * D + Mp) +
    45758 * E * sinD(2 * D - M) -
    40923 * E * sinD(M - Mp) -
    34720 * sinD(D) -
    30383 * E * sinD(M + Mp) +
    15327 * sinD(2 * D - 2 * F) -
    12528 * sinD(Mp + 2 * F) +
    10980 * sinD(Mp - 2 * F) +
    10675 * sinD(4 * D - Mp) +
    10034 * sinD(3 * Mp) +
    8548 * sinD(4 * D - 2 * Mp) -
    7888 * E * sinD(2 * D + M - Mp);

  return mod360(Lp + sumL / 1000000);
}

// Mean Lunar Ascending Node (Rahu) tropical longitude
function getRahuTropicalLon(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  return mod360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
}

// JPL Standish J2000 Keplerian elements (1800 AD - 2050 AD)
interface OrbitalElements {
  a0: number; aDot: number;
  e0: number; eDot: number;
  I0: number; IDot: number;
  L0: number; LDot: number;
  wBar0: number; wBarDot: number;
  Om0: number; OmDot: number;
  // Optional extra perturbation terms for Jupiter/Saturn
  b?: number; c?: number; s?: number; f?: number;
}

const PLANET_ELEMENTS: Record<'earth' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn', OrbitalElements> = {
  mercury: {
    a0: 0.38709927, aDot: 0.00000037,
    e0: 0.20563593, eDot: 0.00001906,
    I0: 7.00497902, IDot: -0.00594749,
    L0: 252.25032350, LDot: 149472.67411175,
    wBar0: 77.45779628, wBarDot: 0.16047689,
    Om0: 48.33076593, OmDot: -0.12534081,
  },
  venus: {
    a0: 0.72333566, aDot: 0.00000390,
    e0: 0.00677672, eDot: -0.00004107,
    I0: 3.39467605, IDot: -0.00078890,
    L0: 181.97909950, LDot: 58517.81538729,
    wBar0: 131.60246718, wBarDot: 0.00268329,
    Om0: 76.67984255, OmDot: -0.27769418,
  },
  earth: {
    a0: 1.00000261, aDot: 0.00000562,
    e0: 0.01671123, eDot: -0.00004392,
    I0: -0.00001531, IDot: -0.01294668,
    L0: 100.46457166, LDot: 35999.37244981,
    wBar0: 102.93768193, wBarDot: 0.32327364,
    Om0: 0.0, OmDot: 0.0,
  },
  mars: {
    a0: 1.52371034, aDot: 0.00001847,
    e0: 0.09339410, eDot: 0.00007882,
    I0: 1.84969142, IDot: -0.00813131,
    L0: -4.55343205, LDot: 19140.30268499,
    wBar0: -23.94362959, wBarDot: 0.44441088,
    Om0: 49.55953891, OmDot: -0.29257343,
  },
  jupiter: {
    a0: 5.20288700, aDot: -0.00011607,
    e0: 0.04838624, eDot: -0.00013253,
    I0: 1.30439695, IDot: -0.00183714,
    L0: 34.39644051, LDot: 3034.74612775,
    wBar0: 14.72847983, wBarDot: 0.21252668,
    Om0: 100.47390909, OmDot: 0.20469106,
    b: -0.00012452, c: 0.06064060, s: -0.35635438, f: 38.35125000,
  },
  saturn: {
    a0: 9.53667594, aDot: -0.00125060,
    e0: 0.05386179, eDot: -0.00050991,
    I0: 2.48599187, IDot: 0.00193609,
    L0: 49.95424423, LDot: 1222.49362201,
    wBar0: 92.59887831, wBarDot: -0.41897216,
    Om0: 113.66242448, OmDot: -0.28867794,
    b: 0.00025899, c: -0.13434469, s: 0.87320147, f: 38.35125000,
  },
};

function getHeliocentricXYZ(
  body: keyof typeof PLANET_ELEMENTS,
  T: number
): { x: number; y: number; z: number } {
  const el = PLANET_ELEMENTS[body];
  const a = el.a0 + el.aDot * T;
  const e = el.e0 + el.eDot * T;
  const I = (el.I0 + el.IDot * T) * DEG2RAD;
  const L = el.L0 + el.LDot * T;
  const wBar = el.wBar0 + el.wBarDot * T;
  const Om = (el.Om0 + el.OmDot * T) * DEG2RAD;
  const w = (wBar - (el.Om0 + el.OmDot * T)) * DEG2RAD;

  let Mdeg = L - wBar;
  if (el.b !== undefined && el.c !== undefined && el.s !== undefined && el.f !== undefined) {
    Mdeg += el.b * T * T + el.c * cosD(el.f * T) + el.s * sinD(el.f * T);
  }
  const M = mod360(Mdeg) * DEG2RAD;

  // Solve Kepler's equation E - e*sin(E) = M via Newton-Raphson
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 6; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
  }

  const xPrime = a * (Math.cos(E) - e);
  const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosOm = Math.cos(Om);
  const sinOm = Math.sin(Om);
  const cosI = Math.cos(I);
  const sinI = Math.sin(I);

  const x =
    (cosW * cosOm - sinW * sinOm * cosI) * xPrime +
    (-sinW * cosOm - cosW * sinOm * cosI) * yPrime;
  const y =
    (cosW * sinOm + sinW * cosOm * cosI) * xPrime +
    (-sinW * sinOm + cosW * cosOm * cosI) * yPrime;
  const z = sinW * sinI * xPrime + cosW * sinI * yPrime;

  return { x, y, z };
}

function getGeocentricPlanetTropicalLon(
  planet: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  jd: number
): number {
  const T = (jd - 2451545.0) / 36525.0;
  const earth = getHeliocentricXYZ('earth', T);
  const body = getHeliocentricXYZ(planet, T);
  const dx = body.x - earth.x;
  const dy = body.y - earth.y;
  // Convert J2000 ecliptic longitude to tropical of date via general precession (~1.39697°/century)
  const lonJ2000 = mod360(Math.atan2(dy, dx) * RAD2DEG);
  const precession = 1.39697128 * T + 0.0003086 * T * T;
  return mod360(lonJ2000 + precession);
}

function getAscendantTropicalLon(jd: number, lat: number, lon: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const gmst = mod360(
    280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000
  );
  const lst = mod360(gmst + lon);
  const eps = 23.439291 - 0.0130042 * T;

  const lstRad = lst * DEG2RAD;
  const epsRad = eps * DEG2RAD;
  const latRad = lat * DEG2RAD;

  const y = Math.cos(lstRad);
  const x = -(Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  return mod360(Math.atan2(y, x) * RAD2DEG);
}

function evaluateDignity(key: PlanetKey, rashiIndex: number): DignityLevel {
  const meta = PLANET_META[key];
  if (meta.exaltedRashi === rashiIndex) return 'exalted';
  if (meta.debilitatedRashi === rashiIndex) return 'debilitated';
  if (meta.ownRashis.includes(rashiIndex)) return 'own';
  if (meta.friendRashis.includes(rashiIndex)) return 'friend';
  if (meta.enemyRashis.includes(rashiIndex)) return 'enemy';
  return 'neutral';
}

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(mod360(a - b));
  return diff > 180 ? 360 - diff : diff;
}

function getNavamshaRashiIndex(siderealLon: number): number {
  // Continuous Navamsha count from 0° Aries: every 3°20' advances 1 sign
  return Math.floor(mod360(siderealLon) / (30 / 9)) % 12;
}

function getHouseFromSign(signIndex: number, referenceSignIndex: number): number {
  return ((signIndex - referenceSignIndex + 12) % 12) + 1;
}

function getPayaFromMoonHouse(moonHouse: number): string {
  if ([1, 6, 11].includes(moonHouse)) return 'स्वर्ण पाया (उत्तम)';
  if ([2, 5, 9].includes(moonHouse)) return 'रजत पाया (अति शुभ)';
  if ([3, 7, 10].includes(moonHouse)) return 'ताम्र पाया (शुभ)';
  return 'लौह पाया (परिश्रम से सफलता)';
}

function buildHouseSummaryHi(
  houseNum: number,
  rashiNameHi: string,
  lordHi: string,
  planets: KundaliPlanetPosition[]
): string {
  if (planets.length === 0) {
    return `इस भाव में ${rashiNameHi} राशि स्थित है और कोई ग्रह नहीं बैठा है। इस भाव का फल मुख्यतः इसके स्वामी ग्रह ${lordHi} की स्थिति और शुभ दृष्टियों से निर्धारित होता है।`;
  }
  const names = planets.map((p) => `${p.nameHi} (${p.dignityLabelHi.split(' ')[0]})`).join(', ');
  const strongCount = planets.filter((p) => p.dignity === 'exalted' || p.dignity === 'own').length;
  if (strongCount > 0) {
    return `इस भाव में ${names} की सशक्त उपस्थिति है। स्वामी ग्रह ${lordHi} के साथ यह स्थिति इस जीवन-क्षेत्र में स्पष्ट प्रगति और सकारात्मक ऊर्जा का संकेत देती है।`;
  }
  if (houseNum === 1 || houseNum === 5 || houseNum === 9 || houseNum === 10) {
    return `इस प्रमुख भाव में ${names} स्थित हैं, जो आपके स्वभाव, निर्णय-क्षमता और कर्म क्षेत्र को विशेष रूप से प्रभावित करते हैं।`;
  }
  return `इस भाव में ${names} विराजमान हैं। ${rashiNameHi} राशि के स्वामी ${lordHi} के समन्वय से यह भाव जीवन के इस पक्ष को सक्रिय बनाता है।`;
}

// ============================================================================
// MAIN KUNDALI ENGINE
// ============================================================================

export function calculateVedicKundali(params: {
  name: string;
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  city: CityLocation;
  referenceDate?: Date;
}): KundaliData {
  const { name, birthDateStr, birthTimeStr, city, referenceDate = new Date() } = params;

  const [yStr, mStr, dStr] = birthDateStr.split('-');
  const [hhStr, mmStr] = birthTimeStr.split(':');
  const year = Math.max(1900, Math.min(2099, Number(yStr) || 1995));
  const month = Math.max(1, Math.min(12, Number(mStr) || 1));
  const day = Math.max(1, Math.min(31, Number(dStr) || 1));
  const hours = Math.max(0, Math.min(23, Number(hhStr) || 6));
  const minutes = Math.max(0, Math.min(59, Number(mmStr) || 0));

  const utcHours = hours + minutes / 60 - city.tzOffset;
  const jd = toJulianDayUTC(year, month, day, utcHours);
  const ayanamsa = getLahiriAyanamsa(jd);

  // Lagna (Ascendant)
  const lagnaTrop = getAscendantTropicalLon(jd, city.lat, city.lon);
  const lagnaLon = mod360(lagnaTrop - ayanamsa);
  const lagnaRashiIndex = Math.floor(lagnaLon / 30) % 12;
  const lagnaDegreeInRashi = lagnaLon - lagnaRashiIndex * 30;
  const nakSpan = 360 / 27;
  const lagnaNakIdx = Math.floor(lagnaLon / nakSpan) % 27;
  const lagnaPada = (Math.floor((lagnaLon - lagnaNakIdx * nakSpan) / (nakSpan / 4)) % 4) + 1;
  const navamshaLagnaRashiIndex = getNavamshaRashiIndex(lagnaLon);

  // Compute all 9 planets
  const sunTrop = getSunTropicalLon(jd);
  const moonTrop = getMoonTropicalLon(jd);
  const rahuTrop = getRahuTropicalLon(jd);
  const ketuTrop = mod360(rahuTrop + 180);

  const rawLongitudes: Record<PlanetKey, { trop: number; isRetro: boolean }> = {
    sun: { trop: sunTrop, isRetro: false },
    moon: { trop: moonTrop, isRetro: false },
    mars: {
      trop: getGeocentricPlanetTropicalLon('mars', jd),
      isRetro: (() => {
        const prev = getGeocentricPlanetTropicalLon('mars', jd - 0.5);
        const next = getGeocentricPlanetTropicalLon('mars', jd + 0.5);
        const delta = ((next - prev + 540) % 360) - 180;
        return delta < 0;
      })(),
    },
    mercury: {
      trop: getGeocentricPlanetTropicalLon('mercury', jd),
      isRetro: (() => {
        const prev = getGeocentricPlanetTropicalLon('mercury', jd - 0.5);
        const next = getGeocentricPlanetTropicalLon('mercury', jd + 0.5);
        const delta = ((next - prev + 540) % 360) - 180;
        return delta < 0;
      })(),
    },
    jupiter: {
      trop: getGeocentricPlanetTropicalLon('jupiter', jd),
      isRetro: (() => {
        const prev = getGeocentricPlanetTropicalLon('jupiter', jd - 0.5);
        const next = getGeocentricPlanetTropicalLon('jupiter', jd + 0.5);
        const delta = ((next - prev + 540) % 360) - 180;
        return delta < 0;
      })(),
    },
    venus: {
      trop: getGeocentricPlanetTropicalLon('venus', jd),
      isRetro: (() => {
        const prev = getGeocentricPlanetTropicalLon('venus', jd - 0.5);
        const next = getGeocentricPlanetTropicalLon('venus', jd + 0.5);
        const delta = ((next - prev + 540) % 360) - 180;
        return delta < 0;
      })(),
    },
    saturn: {
      trop: getGeocentricPlanetTropicalLon('saturn', jd),
      isRetro: (() => {
        const prev = getGeocentricPlanetTropicalLon('saturn', jd - 0.5);
        const next = getGeocentricPlanetTropicalLon('saturn', jd + 0.5);
        const delta = ((next - prev + 540) % 360) - 180;
        return delta < 0;
      })(),
    },
    rahu: { trop: rahuTrop, isRetro: true },
    ketu: { trop: ketuTrop, isRetro: true },
  };

  const sunSid = mod360(sunTrop - ayanamsa);
  const orderedKeys: PlanetKey[] = [
    'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu',
  ];

  const planets: KundaliPlanetPosition[] = orderedKeys.map((key) => {
    const meta = PLANET_META[key];
    const siderealLon = mod360(rawLongitudes[key].trop - ayanamsa);
    const rashiIndex = Math.floor(siderealLon / 30) % 12;
    const degreeInRashi = siderealLon - rashiIndex * 30;
    const nakshatraIndex = Math.floor(siderealLon / nakSpan) % 27;
    const degInNak = siderealLon - nakshatraIndex * nakSpan;
    const nakshatraPada = (Math.floor(degInNak / (nakSpan / 4)) % 4) + 1;
    const house = getHouseFromSign(rashiIndex, lagnaRashiIndex);
    const navamshaRashiIndex = getNavamshaRashiIndex(siderealLon);
    const navamshaHouse = getHouseFromSign(navamshaRashiIndex, navamshaLagnaRashiIndex);
    const dignity = evaluateDignity(key, rashiIndex);
    const isCombust =
      meta.combustOrbDeg > 0 && angularDistance(siderealLon, sunSid) <= meta.combustOrbDeg;

    return {
      key,
      nameHi: meta.nameHi,
      shortHi: meta.shortHi,
      symbol: meta.symbol,
      siderealLon,
      rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      degreeInRashi,
      degreeFormatted: formatDegreeMin(degreeInRashi),
      nakshatraIndex,
      nakshatraNameHi: NAKSHATRA_NAMES_HI[nakshatraIndex],
      nakshatraPada,
      nakshatraLordHi: NAKSHATRA_LORDS_HI[nakshatraIndex],
      house,
      navamshaRashiIndex,
      navamshaRashiNameHi: RASHI_NAMES_HI[navamshaRashiIndex],
      navamshaHouse,
      isRetrograde: rawLongitudes[key].isRetro,
      isCombust,
      dignity,
      dignityLabelHi: DIGNITY_LABELS_HI[dignity],
    };
  });

  // Build 12 D1 Houses
  const houses: KundaliHouseInfo[] = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const rashiIndex = (lagnaRashiIndex + idx) % 12;
    const meta = HOUSE_META[idx];
    const housePlanets = planets.filter((p) => p.house === houseNumber);
    const rashiNameHi = RASHI_NAMES_HI[rashiIndex];
    const lordHi = RASHI_LORDS_HI[rashiIndex];

    return {
      houseNumber,
      titleHi: meta.titleHi,
      domainHi: meta.domainHi,
      beginnerDescHi: meta.beginnerDescHi,
      rashiIndex,
      rashiNumber: rashiIndex + 1,
      rashiNameHi,
      lordHi,
      planets: housePlanets,
      houseSummaryHi: buildHouseSummaryHi(houseNumber, rashiNameHi, lordHi, housePlanets),
    };
  });

  // Build 12 D9 Navamsha Houses
  const navamshaHouses = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const rashiIndex = (navamshaLagnaRashiIndex + idx) % 12;
    return {
      houseNumber,
      rashiIndex,
      rashiNumber: rashiIndex + 1,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      planets: planets.filter((p) => p.navamshaHouse === houseNumber),
    };
  });

  // Avakahada Chakra (derived from Birth Moon + Lagna)
  const moon = planets.find((p) => p.key === 'moon')!;
  const avakahada: AvakahadaDetails = {
    lagnaRashiHi: RASHI_NAMES_HI[lagnaRashiIndex],
    lagnaLordHi: RASHI_LORDS_HI[lagnaRashiIndex],
    lagnaDegreeFormatted: formatDegreeMin(lagnaDegreeInRashi),
    janmaRashiHi: moon.rashiNameHi,
    janmaRashiLordHi: RASHI_LORDS_HI[moon.rashiIndex],
    janmaNakshatraHi: moon.nakshatraNameHi,
    janmaPada: moon.nakshatraPada,
    nameSyllableHi: NAKSHATRA_SYLLABLES_HI[moon.nakshatraIndex][moon.nakshatraPada - 1],
    ganaHi: `${NAKSHATRA_GANA_HI[moon.nakshatraIndex]} गण`,
    nadiHi: `${NAKSHATRA_NADI_HI[moon.nakshatraIndex]} नाड़ी`,
    varnaHi: RASHI_VARNA_HI[moon.rashiIndex],
    tattvaHi: `${RASHI_TATTVA_HI[moon.rashiIndex]} तत्व`,
    payaHi: getPayaFromMoonHouse(moon.house),
    yoniHi: NAKSHATRA_YONI_HI[moon.nakshatraIndex],
  };

  // ============================================================================
  // CLASSICAL YOGAS, MANGLIK & LIVE SATURN SADE SATI ANALYSIS
  // ============================================================================
  const sun = planets.find((p) => p.key === 'sun')!;
  const mars = planets.find((p) => p.key === 'mars')!;
  const mercury = planets.find((p) => p.key === 'mercury')!;
  const jupiter = planets.find((p) => p.key === 'jupiter')!;
  const venus = planets.find((p) => p.key === 'venus')!;
  const saturn = planets.find((p) => p.key === 'saturn')!;

  const yogasAndChecks: KundaliYogaCheck[] = [];

  // 1. Gajakesari Yoga (Jupiter in Kendra 1, 4, 7, 10 from Moon)
  const jupFromMoon = getHouseFromSign(jupiter.rashiIndex, moon.rashiIndex);
  const hasGajakesari = [1, 4, 7, 10].includes(jupFromMoon);
  yogasAndChecks.push({
    id: 'gajakesari',
    nameHi: 'गजकेसरी योग',
    present: hasGajakesari,
    category: 'shubh',
    statusLabelHi: hasGajakesari ? 'सक्रिय शुभ योग' : 'उपस्थित नहीं',
    explanationHi: hasGajakesari
      ? `बृहस्पति आपकी चन्द्र राशि (${moon.rashiNameHi}) से ${jupFromMoon}वें केंद्र भाव में हैं। यह कुंडली का अत्यंत प्रसिद्ध ज्ञान, सम्मान और विवेक देने वाला शुभ योग है।`
      : 'चन्द्र से केंद्र (1, 4, 7, 10) में बृहस्पति न होने से यह विशिष्ट योग नहीं बन रहा, किंतु अन्य शुभ ग्रह योग बल देते हैं।',
    adviceHi: hasGajakesari
      ? 'शिक्षा, परामर्श, नेतृत्व और धर्म-सम्मत निर्णय लेने से समाज में स्थायी मान-सम्मान प्राप्त होता है।'
      : 'गुरुजनों का सम्मान और नियमित स्वाध्याय बृहस्पति की शुभता को बढ़ाता है।',
  });

  // 2. Budhaditya Yoga (Sun + Mercury in same sign)
  const hasBudhaditya = sun.rashiIndex === mercury.rashiIndex;
  yogasAndChecks.push({
    id: 'budhaditya',
    nameHi: 'बुधादित्य योग',
    present: hasBudhaditya,
    category: 'shubh',
    statusLabelHi: hasBudhaditya ? 'सक्रिय शुभ योग' : 'उपस्थित नहीं',
    explanationHi: hasBudhaditya
      ? `सूर्य और बुध दोनों ${sun.rashiNameHi} राशि (भाव ${sun.house}) में युति बना रहे हैं। यह तीव्र बुद्धि, कुशल संवाद और प्रशासनिक योग्यता का प्रतीक है।`
      : 'सूर्य और बुध भिन्न राशियों में हैं, जिससे दोनों ग्रह स्वतंत्र रूप से अपने-अपने भावों का फल प्रदान करते हैं।',
    adviceHi: hasBudhaditya
      ? 'लेखन, प्रबंधन, व्यापार और तार्किक विश्लेषण से जुड़े कार्यों में विशेष सफलता मिलती है।'
      : 'संवाद में स्पष्टता और नियमित योजना बनाने से बुध का बल बढ़ता है।',
  });

  // 3. Panch Mahapurusha Yoga (Mars, Mercury, Jupiter, Venus, Saturn in own/exalted sign in Kendra 1,4,7,10)
  const mahapurushaMatches: { yogaHi: string; planetHi: string; house: number; rashiHi: string }[] = [];
  const checkMP = (p: KundaliPlanetPosition, yogaHi: string) => {
    if ([1, 4, 7, 10].includes(p.house) && (p.dignity === 'exalted' || p.dignity === 'own')) {
      mahapurushaMatches.push({ yogaHi, planetHi: p.nameHi, house: p.house, rashiHi: p.rashiNameHi });
    }
  };
  checkMP(mars, 'रुचक योग');
  checkMP(mercury, 'भद्र योग');
  checkMP(jupiter, 'हंस योग');
  checkMP(venus, 'मालव्य योग');
  checkMP(saturn, 'शश योग');

  const hasMP = mahapurushaMatches.length > 0;
  yogasAndChecks.push({
    id: 'mahapurusha',
    nameHi: hasMP ? `पंच महापुरुष — ${mahapurushaMatches.map((m) => m.yogaHi).join(', ')}` : 'पंच महापुरुष योग',
    present: hasMP,
    category: 'shubh',
    statusLabelHi: hasMP ? 'विशिष्ट राजयोग' : 'उपस्थित नहीं',
    explanationHi: hasMP
      ? `${mahapurushaMatches
          .map((m) => `${m.planetHi} भाव ${m.house} (${m.rashiHi}) में स्वराशि/उच्च`)
          .join(' तथा ')} होकर अत्यंत प्रभावशाली पंच महापुरुष योग का निर्माण कर रहे हैं।`
      : 'केंद्र भावों (1, 4, 7, 10) में मंगल, बुध, गुरु, शुक्र या शनि स्वराशि/उच्च में न होने से यह विशेष योग नहीं बन रहा।',
    adviceHi: hasMP
      ? 'अपने स्वाभाविक कौशल और अनुशासन पर भरोसा रखें — दीर्घकालिक नेतृत्व व प्रतिष्ठा के सुंदर संकेत हैं।'
      : 'केंद्र भाव के स्वामियों के अनुरूप नियमित कर्म करने से जीवन में स्थिर उन्नति मिलती है।',
  });

  // 4. Chandra-Mangal Yoga (Moon + Mars conjunct or 7th mutual aspect)
  const marsFromMoon = getHouseFromSign(mars.rashiIndex, moon.rashiIndex);
  const hasChandraMangal = marsFromMoon === 1 || marsFromMoon === 7;
  yogasAndChecks.push({
    id: 'chandra-mangal',
    nameHi: 'चन्द्र-मंगल योग',
    present: hasChandraMangal,
    category: 'shubh',
    statusLabelHi: hasChandraMangal ? 'सक्रिय धन योग' : 'उपस्थित नहीं',
    explanationHi: hasChandraMangal
      ? `चन्द्र और मंगल का सीधा संबंध (भाव ${moon.house} व ${mars.house}) उद्यमशीलता, व्यावहारिक साहस और आर्थिक उन्नति का सुंदर संकेत देता है।`
      : 'चन्द्र और मंगल की सीधी युति या समसप्तक दृष्टि नहीं है, जिससे भावनात्मक संतुलन शांत रहता है।',
    adviceHi: hasChandraMangal
      ? 'ऊर्जा को व्यवसाय, निवेश या रचनात्मक लक्ष्यों में लगाएँ और त्वरित क्रोध से बचें।'
      : 'धैर्यपूर्ण आर्थिक बचत और शांत निर्णय शैली सर्वोत्तम परिणाम देती है।',
  });

  // Manglik Check (Mars in 1, 2, 4, 7, 8, 12 from Lagna)
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const isManglik = manglikHouses.includes(mars.house);
  const hasManglikMitigation =
    mars.dignity === 'own' ||
    mars.dignity === 'exalted' ||
    jupiter.house === mars.house ||
    [5, 7, 9].includes(getHouseFromSign(mars.rashiIndex, jupiter.rashiIndex));

  const manglik: KundaliYogaCheck = {
    id: 'manglik',
    nameHi: 'मंगल स्थिति (मांगलिक विचार)',
    present: isManglik,
    category: 'dosh',
    statusLabelHi: !isManglik
      ? 'मांगलिक दोष नहीं'
      : hasManglikMitigation
      ? 'आंशिक मंगल योग (सौम्य प्रभाव)'
      : 'मांगलिक योग उपस्थित',
    explanationHi: !isManglik
      ? `मंगल आपकी कुंडली के ${mars.house}वें भाव (${mars.rashiNameHi}) में हैं। लग्न से 1, 2, 4, 7, 8 या 12वें भाव में न होने के कारण कुंडली मांगलिक दोष से मुक्त है।`
      : hasManglikMitigation
      ? `मंगल ${mars.house}वें भाव (${mars.rashiNameHi}) में हैं, किंतु स्वराशि/उच्च या बृहस्पति के शुभ प्रभाव के कारण इसका उग्र प्रभाव स्वतः शांत हो जाता है।`
      : `मंगल लग्न से ${mars.house}वें भाव (${mars.rashiNameHi}) में स्थित हैं। शास्त्रों में इसे मांगलिक योग कहा जाता है, जो उच्च ऊर्जा, स्पष्टवादिता और दृढ़ निश्चय दर्शाता है — भय की कोई आवश्यकता नहीं है।`,
    adviceHi: isManglik
      ? 'संबंधों में धैर्य व मधुर संवाद रखें; मंगलवार को हनुमान चालीसा पाठ या नियमित प्राणायाम मंगल ऊर्जा को संतुलित करता है।'
      : 'मंगल ग्रह की स्थिति सामान्य व अनुकूल है; नियमित व्यायाम से शारीरिक ऊर्जा श्रेष्ठ बनी रहेगी।',
  };

  // Current Transit Saturn vs Birth Moon (Sade Sati / Dhaiya Check)
  const todayJd = toJulianDayUTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    referenceDate.getDate(),
    12 - city.tzOffset
  );
  const todayAyanamsa = getLahiriAyanamsa(todayJd);
  const transitSaturnSid = mod360(getGeocentricPlanetTropicalLon('saturn', todayJd) - todayAyanamsa);
  const transitSaturnRashiIdx = Math.floor(transitSaturnSid / 30) % 12;
  const saturnHouseFromMoon = getHouseFromSign(transitSaturnRashiIdx, moon.rashiIndex);

  let sadeSatiStatusHi = 'साढ़ेसाती व ढैया से मुक्त';
  let sadeSatiActive = false;
  let sadeSatiDescHi = `वर्तमान में शनि ${RASHI_NAMES_HI[transitSaturnRashiIdx]} राशि में गोचर कर रहे हैं, जो आपकी जन्म राशि (${moon.rashiNameHi}) से ${saturnHouseFromMoon}वें भाव में है। आप वर्तमान में साढ़ेसाती और ढैया दोनों से मुक्त हैं।`;
  let sadeSatiAdviceHi = 'दीर्घकालिक योजनाओं, करियर विस्तार और स्थिर निवेश के लिए समय अनुकूल है।';

  if (saturnHouseFromMoon === 12 || saturnHouseFromMoon === 1 || saturnHouseFromMoon === 2) {
    sadeSatiActive = true;
    const phaseLabel =
      saturnHouseFromMoon === 12
        ? 'प्रथम चरण (उदय)'
        : saturnHouseFromMoon === 1
        ? 'द्वितीय चरण (शिखर)'
        : 'तृतीय चरण (अस्त)';
    sadeSatiStatusHi = `शनि साढ़ेसाती — ${phaseLabel}`;
    sadeSatiDescHi = `वर्तमान गोचर में शनि ${RASHI_NAMES_HI[transitSaturnRashiIdx]} राशि (जन्म राशि ${moon.rashiNameHi} से ${saturnHouseFromMoon}वाँ भाव) में हैं। साढ़ेसाती का यह समय धैर्य, अनुशासन और परिपक्वता सिखाता है।`;
    sadeSatiAdviceHi = 'जल्दबाज़ी के बजाय अनुशासित मेहनत, समय का सम्मान और शनिवार को सेवा-दान से अत्यंत शुभ फल मिलते हैं।';
  } else if (saturnHouseFromMoon === 4 || saturnHouseFromMoon === 8) {
    sadeSatiActive = true;
    sadeSatiStatusHi = `शनि ढैया (${saturnHouseFromMoon === 4 ? 'चतुर्थ' : 'अष्टम'} भाव)`;
    sadeSatiDescHi = `वर्तमान में शनि ${RASHI_NAMES_HI[transitSaturnRashiIdx]} राशि (आपकी चन्द्र राशि से ${saturnHouseFromMoon}वें भाव) में गोचर कर रहे हैं, जिसे लघु कल्याणी ढैया कहा जाता है।`;
    sadeSatiAdviceHi = 'स्वास्थ्य व कार्य-संतुलन पर ध्यान दें, अनावश्यक वाद-विवाद से बचें और नियमित ध्यान का अभ्यास करें।';
  }

  const sadeSati: KundaliYogaCheck = {
    id: 'sade-sati',
    nameHi: 'वर्तमान शनि गोचर (साढ़ेसाती / ढैया)',
    present: sadeSatiActive,
    category: 'transit',
    statusLabelHi: sadeSatiStatusHi,
    explanationHi: sadeSatiDescHi,
    adviceHi: sadeSatiAdviceHi,
  };

  return {
    name: name.trim(),
    birthDateStr,
    birthTimeStr,
    city,
    ayanamsa,
    ayanamsaFormatted: formatDegreeMin(ayanamsa),
    lagnaLon,
    lagnaRashiIndex,
    lagnaRashiNameHi: RASHI_NAMES_HI[lagnaRashiIndex],
    lagnaDegreeInRashi,
    lagnaNakshatraHi: NAKSHATRA_NAMES_HI[lagnaNakIdx],
    lagnaPada,
    navamshaLagnaRashiIndex,
    navamshaLagnaRashiNameHi: RASHI_NAMES_HI[navamshaLagnaRashiIndex],
    planets,
    houses,
    navamshaHouses,
    avakahada,
    yogasAndChecks,
    manglik,
    sadeSati,
  };
}

// ============================================================================
// VEDIC PLANETARY ASPECTS (PARASHARI GRAHA DRISHTI & RELATIVE ANGLES)
// ============================================================================

export type AspectNature = 'benefic' | 'conjunction' | 'intense';

export interface PlanetaryAspectLink {
  id: string;
  from: KundaliPlanetPosition;
  to: KundaliPlanetPosition;
  aspectHouseOffset: number; // 1 (Conjunction), 3, 4, 5, 7, 8, 9, 10
  aspectTypeHi: string; // e.g., "सप्तम पूर्ण दृष्टि", "पंचम विशेष दृष्टि", "युति"
  isSpecialVedicAspect: boolean; // true for Mars 4/8, Jupiter 5/9, Saturn 3/10, Rahu/Ketu 5/9
  isMutual: boolean; // true if `to` also casts a Vedic Drishti back onto `from`
  directedAngleDeg: number; // 0..360 forward angle from -> to
  shortestAngleDeg: number; // 0..180 shortest angular distance
  exactTargetAngleDeg: number; // 0, 60, 90, 120, 180, 210, 240, 270
  orbDeg: number; // angular deviation from exact target angle
  strengthPct: number; // 35..100 based on orb closeness
  strengthLabelHi: string;
  nature: AspectNature;
  natureLabelHi: string;
  explanationHi: string;
  practicalTipHi: string;
}

export interface PlanetDrishtiProfile {
  planet: KundaliPlanetPosition;
  aspectRulesHi: string;
  aspectedHouseNumbers: number[]; // houses (1..12) receiving this planet's full Drishti
  outgoing: PlanetaryAspectLink[];
  incoming: PlanetaryAspectLink[];
}

export interface KundaliAspectAnalysis {
  aspects: PlanetaryAspectLink[];
  profiles: Record<PlanetKey, PlanetDrishtiProfile>;
  totalCount: number;
  beneficCount: number;
  specialCount: number;
  conjunctionCount: number;
  mutualCount: number;
}

const VEDIC_ASPECT_OFFSETS: Record<PlanetKey, number[]> = {
  sun: [7],
  moon: [7],
  mercury: [7],
  venus: [7],
  mars: [4, 7, 8],
  jupiter: [5, 7, 9],
  saturn: [3, 7, 10],
  rahu: [5, 7, 9],
  ketu: [5, 7, 9],
};

const VEDIC_ASPECT_RULE_LABELS_HI: Record<PlanetKey, string> = {
  sun: '7वीं पूर्ण दृष्टि (180°)',
  moon: '7वीं पूर्ण दृष्टि (180°)',
  mercury: '7वीं पूर्ण दृष्टि (180°)',
  venus: '7वीं पूर्ण दृष्टि (180°)',
  mars: '4थी (90°), 7वीं (180°) व 8वीं (210°) विशेष दृष्टि',
  jupiter: '5वीं (120°), 7वीं (180°) व 9वीं (240°) विशेष दृष्टि',
  saturn: '3री (60°), 7वीं (180°) व 10वीं (270°) विशेष दृष्टि',
  rahu: '5वीं (120°), 7वीं (180°) व 9वीं (240°) छाया दृष्टि',
  ketu: '5वीं (120°), 7वीं (180°) व 9वीं (240°) छाया दृष्टि',
};

const ASPECT_OFFSET_LABEL_HI: Record<number, string> = {
  1: 'युति (एक ही भाव में)',
  3: 'तृतीय विशेष दृष्टि (60°)',
  4: 'चतुर्थ विशेष दृष्टि (90°)',
  5: 'पंचम विशेष दृष्टि (120°)',
  7: 'सप्तम पूर्ण दृष्टि (180°)',
  8: 'अष्टम विशेष दृष्टि (210°)',
  9: 'नवम विशेष दृष्टि (240°)',
  10: 'दशम विशेष दृष्टि (270°)',
};

const PLANET_ENERGY_HI: Record<PlanetKey, string> = {
  sun: 'आत्मविश्वास, नेतृत्व और तेज',
  moon: 'मन, भावनाएँ और संवेदनशीलता',
  mars: 'पराक्रम, ऊर्जा और शीघ्र निर्णय',
  mercury: 'बुद्धि, संवाद और तर्कशक्ति',
  jupiter: 'ज्ञान, विवेक और शुभ विस्तार',
  venus: 'कला, सौंदर्य और संबंध-माधुर्य',
  saturn: 'धैर्य, अनुशासन और स्थायी कर्म',
  rahu: 'महत्वाकांक्षा, नवीनता और विस्तार',
  ketu: 'अंतर्ज्ञान, शोध और आध्यात्मिक वैराग्य',
};

const NATURAL_BENEFICS: PlanetKey[] = ['jupiter', 'venus', 'moon', 'mercury'];

function getAspectNature(fromKey: PlanetKey, offset: number): AspectNature {
  if (offset === 1) return 'conjunction';
  if (NATURAL_BENEFICS.includes(fromKey)) return 'benefic';
  return 'intense';
}

function getAspectNatureLabelHi(nature: AspectNature): string {
  if (nature === 'benefic') return 'सौम्य व शुभ प्रभाव';
  if (nature === 'conjunction') return 'संयुक्त युति प्रभाव';
  return 'तीव्र व कर्म-प्रेरक प्रभाव';
}

function getStrengthMeta(orbDeg: number): { pct: number; labelHi: string } {
  const clamped = Math.max(0, Math.min(30, orbDeg));
  const pct = Math.round(100 - (clamped / 30) * 62); // 100% at 0°, 38% at 30°
  if (clamped <= 5) return { pct, labelHi: 'अत्यंत प्रबल (सटीक अंश)' };
  if (clamped <= 12) return { pct, labelHi: 'प्रबल दृष्टि' };
  if (clamped <= 20) return { pct, labelHi: 'मध्यम दृष्टि' };
  return { pct, labelHi: 'राशि आधारित दृष्टि' };
}

function buildAspectExplanationHi(
  from: KundaliPlanetPosition,
  to: KundaliPlanetPosition,
  offset: number,
  isMutual: boolean,
  nature: AspectNature
): { explanationHi: string; practicalTipHi: string } {
  const fromEnergy = PLANET_ENERGY_HI[from.key];
  const toEnergy = PLANET_ENERGY_HI[to.key];

  if (offset === 1) {
    return {
      explanationHi: `${from.nameHi} और ${to.nameHi} दोनों आपके ${from.house}वें भाव (${from.rashiNameHi}) में युति बना रहे हैं। इससे ${fromEnergy} तथा ${toEnergy} आपस में घुल-मिलकर एक साथ कार्य करते हैं।`,
      practicalTipHi: `दोनों ग्रहों की संयुक्त ऊर्जा को सकारात्मक लक्ष्य में लगाएँ — इस भाव (${from.house}वें भाव) से जुड़े निर्णयों में आपकी विशेष सक्रियता रहेगी।`,
    };
  }

  if (nature === 'benefic') {
    return {
      explanationHi: `${from.nameHi} (भाव ${from.house}) अपनी ${ASPECT_OFFSET_LABEL_HI[offset]} से ${to.nameHi} (भाव ${to.house}) को शुभ पोषण दे रहे हैं। ${fromEnergy} का सौम्य सहयोग ${toEnergy} को निखारता है${isMutual ? ' और दोनों ग्रहों में परस्पर दृष्टि संबंध है।' : '।'}`,
      practicalTipHi: `${to.nameHi} से जुड़े क्षेत्रों में विवेक, सौम्यता और सीखने की प्रवृत्ति बनाए रखने से दीर्घकालिक लाभ प्राप्त होगा।`,
    };
  }

  return {
    explanationHi: `${from.nameHi} (भाव ${from.house}) अपनी ${ASPECT_OFFSET_LABEL_HI[offset]} से ${to.nameHi} (भाव ${to.house}) को सक्रिय व चुनौतीपूर्ण ऊर्जा दे रहे हैं। यह दृष्टि ${toEnergy} में अनुशासन, गहराई और व्यावहारिक परिपक्वता लाती है${isMutual ? ' तथा दोनों में परस्पर प्रभाव है।' : '।'}`,
    practicalTipHi: `जल्दबाज़ी या तनाव से बचकर धैर्य और योजना के साथ कार्य करें — यही दृष्टि आपको मजबूत और अनुभवी बनाती है।`,
  };
}

export function calculatePlanetaryAspects(kundali: KundaliData): KundaliAspectAnalysis {
  const planets = kundali.planets;
  const aspects: PlanetaryAspectLink[] = [];
  const seenConjunctionPairs = new Set<string>();

  const castsAspect = (a: KundaliPlanetPosition, b: KundaliPlanetPosition): number | null => {
    if (a.key === b.key) return null;
    // Skip trivial Rahu <-> Ketu always-180 axis
    if ((a.key === 'rahu' && b.key === 'ketu') || (a.key === 'ketu' && b.key === 'rahu')) {
      return null;
    }
    const houseOffset = getHouseFromSign(b.rashiIndex, a.rashiIndex); // 1..12
    if (houseOffset === 1) return 1;
    const allowed = VEDIC_ASPECT_OFFSETS[a.key];
    return allowed.includes(houseOffset) ? houseOffset : null;
  };

  for (let i = 0; i < planets.length; i++) {
    for (let j = 0; j < planets.length; j++) {
      if (i === j) continue;
      const from = planets[i];
      const to = planets[j];
      const offset = castsAspect(from, to);
      if (offset === null) continue;

      if (offset === 1) {
        // Deduplicate unordered conjunction pair
        const pairKey = [from.key, to.key].sort().join('|');
        if (seenConjunctionPairs.has(pairKey)) continue;
        seenConjunctionPairs.add(pairKey);
      }

      const reverseOffset = castsAspect(to, from);
      const isMutual = offset === 1 || reverseOffset !== null;

      // For mutual 7th-house oppositions, keep only one canonical link (smaller index -> larger index)
      // so the wheel and list stay clean and uncluttered while clearly marking `परस्पर दृष्टि`
      if (offset === 7 && reverseOffset === 7 && i > j) {
        continue;
      }

      const directedAngleDeg = mod360(to.siderealLon - from.siderealLon);
      const shortestAngleDeg = angularDistance(from.siderealLon, to.siderealLon);
      const exactTargetAngleDeg = (offset - 1) * 30;
      const orbDeg = angularDistance(directedAngleDeg, exactTargetAngleDeg);
      const strength = getStrengthMeta(orbDeg);
      const nature = getAspectNature(from.key, offset);
      const isSpecialVedicAspect = offset !== 1 && offset !== 7;
      const { explanationHi, practicalTipHi } = buildAspectExplanationHi(
        from,
        to,
        offset,
        isMutual,
        nature
      );

      aspects.push({
        id: `${from.key}-${to.key}-${offset}`,
        from,
        to,
        aspectHouseOffset: offset,
        aspectTypeHi: isMutual && offset === 7 ? 'परस्पर सप्तम दृष्टि (180°)' : ASPECT_OFFSET_LABEL_HI[offset],
        isSpecialVedicAspect,
        isMutual,
        directedAngleDeg: Number(directedAngleDeg.toFixed(1)),
        shortestAngleDeg: Number(shortestAngleDeg.toFixed(1)),
        exactTargetAngleDeg,
        orbDeg: Number(orbDeg.toFixed(1)),
        strengthPct: strength.pct,
        strengthLabelHi: strength.labelHi,
        nature,
        natureLabelHi: getAspectNatureLabelHi(nature),
        explanationHi,
        practicalTipHi,
      });
    }
  }

  // Sort by strongest (smallest orb) first
  aspects.sort((a, b) => b.strengthPct - a.strengthPct || a.orbDeg - b.orbDeg);

  // Build per-planet profiles
  const profiles = {} as Record<PlanetKey, PlanetDrishtiProfile>;
  for (const p of planets) {
    const offsets = VEDIC_ASPECT_OFFSETS[p.key];
    const aspectedHouseNumbers = offsets.map((off) => ((p.house - 1 + (off - 1)) % 12) + 1);
    const outgoing = aspects.filter(
      (a) => a.from.key === p.key || (a.isMutual && a.to.key === p.key)
    );
    const incoming = aspects.filter(
      (a) => a.to.key === p.key || (a.isMutual && a.from.key === p.key)
    );
    profiles[p.key] = {
      planet: p,
      aspectRulesHi: VEDIC_ASPECT_RULE_LABELS_HI[p.key],
      aspectedHouseNumbers,
      outgoing,
      incoming,
    };
  }

  return {
    aspects,
    profiles,
    totalCount: aspects.length,
    beneficCount: aspects.filter((a) => a.nature === 'benefic').length,
    specialCount: aspects.filter((a) => a.isSpecialVedicAspect).length,
    conjunctionCount: aspects.filter((a) => a.aspectHouseOffset === 1).length,
    mutualCount: aspects.filter((a) => a.isMutual && a.aspectHouseOffset !== 1).length,
  };
}

// ============================================================================
// KUNDALI DOSH ANALYSIS ENGINE (MANGAL, KAAL SARP, PITRA, GRAHAN, CHANDAL, SHANI)
// ============================================================================

export type DoshSeverity = 'none' | 'mild' | 'moderate' | 'high';

export interface KundaliDoshItem {
  id: 'mangal' | 'kaal-sarp' | 'pitra' | 'grahan' | 'guru-chandal' | 'sade-sati';
  nameHi: string;
  subtypeHi: string | null;
  present: boolean;
  severity: DoshSeverity;
  severityScore: number; // 0 = none, 1 = mild, 2 = moderate, 3 = high
  severityLabelHi: string;
  triggerDetailHi: string;
  explanationHi: string;
  remedyHi: string;
}

export interface KundaliDoshReport {
  items: KundaliDoshItem[];
  presentCount: number;
  clearCount: number;
  highestSeverity: DoshSeverity;
  overallStatusHi: string;
  overallSummaryHi: string;
}

const KAAL_SARP_TYPES_HI: Record<number, string> = {
  1: 'अनंत कालसर्प योग',
  2: 'कुलिक कालसर्प योग',
  3: 'वासुकि कालसर्प योग',
  4: 'शंखपाल कालसर्प योग',
  5: 'पद्म कालसर्प योग',
  6: 'महापद्म कालसर्प योग',
  7: 'तक्षक कालसर्प योग',
  8: 'कर्कोटक कालसर्प योग',
  9: 'शंखचूड़ कालसर्प योग',
  10: 'घातक कालसर्प योग',
  11: 'विषधर कालसर्प योग',
  12: 'शेषनाग कालसर्प योग',
};

const SEVERITY_LABEL_MAP: Record<DoshSeverity, string> = {
  none: 'दोष मुक्त',
  mild: 'सौम्य / आंशिक',
  moderate: 'मध्यम प्रभाव',
  high: 'प्रबल (विशेष ध्यान)',
};

const SEVERITY_SCORE_MAP: Record<DoshSeverity, number> = {
  none: 0,
  mild: 1,
  moderate: 2,
  high: 3,
};

function isBetweenForwardArc(lon: number, startLon: number, endLon: number): boolean {
  const span = mod360(endLon - startLon);
  const offset = mod360(lon - startLon);
  return offset > 0.0001 && offset < span - 0.0001;
}

export function calculateKundaliDoshas(kundali: KundaliData): KundaliDoshReport {
  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  for (const p of kundali.planets) {
    byKey[p.key] = p;
  }

  const sun = byKey.sun;
  const moon = byKey.moon;
  const mars = byKey.mars;
  const mercury = byKey.mercury;
  const jupiter = byKey.jupiter;
  const venus = byKey.venus;
  const saturn = byKey.saturn;
  const rahu = byKey.rahu;
  const ketu = byKey.ketu;

  const items: KundaliDoshItem[] = [];

  // --------------------------------------------------------------------------
  // 1. MANGAL DOSHA (लग्न व चन्द्र दोनों से जाँच + सौम्य भंग नियम)
  // --------------------------------------------------------------------------
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const marsHouseFromLagna = mars.house;
  const marsHouseFromMoon = getHouseFromSign(mars.rashiIndex, moon.rashiIndex);
  const isLagnaManglik = manglikHouses.includes(marsHouseFromLagna);
  const isChandraManglik = manglikHouses.includes(marsHouseFromMoon);

  const jupAspectsMars =
    jupiter.rashiIndex === mars.rashiIndex ||
    [5, 7, 9].includes(getHouseFromSign(mars.rashiIndex, jupiter.rashiIndex));
  const marsOwnOrExalted = mars.dignity === 'own' || mars.dignity === 'exalted';
  const hasMangalMitigation = marsOwnOrExalted || jupAspectsMars;

  let mangalSeverity: DoshSeverity = 'none';
  let mangalSubtype: string | null = null;
  let mangalExplanation = `मंगल आपकी कुंडली के ${marsHouseFromLagna}वें भाव (${mars.rashiNameHi}) में हैं और चन्द्र से ${marsHouseFromMoon}वें भाव में हैं। आपकी कुंडली मंगल दोष से पूर्णतः मुक्त है।`;
  let mangalRemedy = 'मंगल स्थिति संतुलित है; नियमित व्यायाम व सकारात्मक ऊर्जा का सदुपयोग लाभकारी रहेगा।';

  if (isLagnaManglik || isChandraManglik) {
    if (isLagnaManglik && !hasMangalMitigation && (marsHouseFromLagna === 7 || marsHouseFromLagna === 8)) {
      mangalSeverity = 'high';
      mangalSubtype = isChandraManglik ? 'द्वि-मांगलिक (लग्न व चन्द्र)' : 'प्रबल लग्न मांगलिक';
      mangalExplanation = `मंगल लग्न से ${marsHouseFromLagna}वें भाव (${mars.rashiNameHi}) में स्थित हैं। यह उच्च ऊर्जा, स्पष्टवादिता और दांपत्य व साझेदारी में धैर्य की विशेष आवश्यकता दर्शाता है।`;
    } else if (isLagnaManglik && !hasMangalMitigation) {
      mangalSeverity = 'moderate';
      mangalSubtype = isChandraManglik ? 'लग्न व चन्द्र मांगलिक' : 'लग्न मांगलिक योग';
      mangalExplanation = `मंगल लग्न से ${marsHouseFromLagna}वें भाव (${mars.rashiNameHi}) में हैं। यह मध्यम मंगल प्रभाव बनाता है, जो साहस व कर्मठता देता है किंतु पारिवारिक संवाद में कोमलता अपेक्षित है।`;
    } else {
      mangalSeverity = 'mild';
      mangalSubtype = isLagnaManglik
        ? 'आंशिक मांगलिक (सौम्य भंग)'
        : 'केवल चन्द्र मांगलिक (सौम्य)';
      mangalExplanation = isLagnaManglik
        ? `मंगल ${marsHouseFromLagna}वें भाव (${mars.rashiNameHi}) में हैं, किंतु ${
            marsOwnOrExalted ? 'स्वराशि/उच्च स्थिति' : 'बृहस्पति की शुभ दृष्टि'
          } के कारण इसका तीव्र प्रभाव स्वतः सौम्य हो जाता है।`
        : `लग्न से मंगल दोष नहीं है, केवल चन्द्र राशि से मंगल ${marsHouseFromMoon}वें भाव में होने से हल्का भावनात्मक आवेग रह सकता है।`;
    }
    mangalRemedy =
      'विवाह पूर्व कुंडली मिलान करें, संवाद में धैर्य रखें तथा मंगलवार को हनुमान चालीसा पाठ या मसूर दाल/गुड़ का दान करना शुभ माना जाता है।';
  }

  items.push({
    id: 'mangal',
    nameHi: 'मंगल दोष (मांगलिक विचार)',
    subtypeHi: mangalSubtype,
    present: mangalSeverity !== 'none',
    severity: mangalSeverity,
    severityScore: SEVERITY_SCORE_MAP[mangalSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[mangalSeverity],
    triggerDetailHi: `मंगल: लग्न से भाव ${marsHouseFromLagna} (${mars.rashiNameHi}, ${mars.degreeFormatted}) · चन्द्र से भाव ${marsHouseFromMoon}`,
    explanationHi: mangalExplanation,
    remedyHi: mangalRemedy,
  });

  // --------------------------------------------------------------------------
  // 2. KAAL SARP DOSHA (सप्तग्रह राहु-केतु अक्ष के भीतर + 12 भेद)
  // --------------------------------------------------------------------------
  const sevenPlanets = [sun, moon, mars, mercury, jupiter, venus, saturn];
  const inRahuToKetu = sevenPlanets.filter((p) =>
    isBetweenForwardArc(p.siderealLon, rahu.siderealLon, ketu.siderealLon)
  ).length;
  const inKetuToRahu = sevenPlanets.filter((p) =>
    isBetweenForwardArc(p.siderealLon, ketu.siderealLon, rahu.siderealLon)
  ).length;
  const maxOneSide = Math.max(inRahuToKetu, inKetuToRahu);
  const kaalSarpName = KAAL_SARP_TYPES_HI[rahu.house] || 'कालसर्प योग';

  const strongBeneficInKendra =
    ([1, 4, 7, 10].includes(jupiter.house) && (jupiter.dignity === 'own' || jupiter.dignity === 'exalted')) ||
    ([1, 4, 7, 10].includes(venus.house) && (venus.dignity === 'own' || venus.dignity === 'exalted'));

  let ksSeverity: DoshSeverity = 'none';
  let ksSubtype: string | null = null;
  let ksExplanation = `राहु (भाव ${rahu.house}) और केतु (भाव ${ketu.house}) के दोनों ओर ग्रह संतुलित रूप से फैले हैं (${inRahuToKetu} व ${inKetuToRahu})। आपकी कुंडली कालसर्प दोष से मुक्त है।`;
  let ksRemedy = 'राहु-केतु अक्ष संतुलित है; नियमित ध्यान और सात्त्विक दिनचर्या से मानसिक स्पष्टता बनी रहेगी।';

  if (maxOneSide === 7) {
    ksSubtype = kaalSarpName;
    if (!strongBeneficInKendra && [1, 7, 8, 12].includes(rahu.house)) {
      ksSeverity = 'high';
    } else {
      ksSeverity = 'moderate';
    }
    ksExplanation = `सभी सात प्रमुख ग्रह राहु (भाव ${rahu.house}) और केतु (भाव ${ketu.house}) के एक ही ओर स्थित हैं, जिससे ${kaalSarpName} बनता है। यह जीवन में प्रारंभिक संघर्ष के बाद अचानक बड़ी उन्नति और गहरे अनुभव देता है।`;
    ksRemedy =
      'भयभीत न हों — प्रतिदिन “ॐ नमः शिवाय” का शांत जप, सोमवार को शिवलिंग पर जल अर्पण और अनुशासित लक्ष्य-निर्धारण अत्यंत लाभकारी है।';
  } else if (maxOneSide === 6) {
    ksSeverity = 'mild';
    ksSubtype = `आंशिक ${kaalSarpName}`;
    ksExplanation = `सात में से छह ग्रह राहु–केतु अक्ष के एक ओर हैं और एक ग्रह बाहर है। इसे आंशिक कालसर्प प्रभाव माना जाता है, जो हल्का उतार-चढ़ाव दे सकता है किंतु बाधक नहीं बनता।`;
    ksRemedy =
      'महामृत्युंजय मंत्र या शिव स्मरण तथा राहुकाल में बड़े निर्णय टालने से इस आंशिक प्रभाव में पूर्ण शांति मिलती है।';
  }

  items.push({
    id: 'kaal-sarp',
    nameHi: 'कालसर्प दोष',
    subtypeHi: ksSubtype,
    present: ksSeverity !== 'none',
    severity: ksSeverity,
    severityScore: SEVERITY_SCORE_MAP[ksSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[ksSeverity],
    triggerDetailHi: `राहु भाव ${rahu.house} (${rahu.rashiNameHi}) — केतु भाव ${ketu.house} (${ketu.rashiNameHi}) · अक्ष वितरण ${inRahuToKetu}:${inKetuToRahu}`,
    explanationHi: ksExplanation,
    remedyHi: ksRemedy,
  });

  // --------------------------------------------------------------------------
  // 3. PITRA DOSHA (सूर्य/नवम भाव पर राहु-केतु-शनि का प्रभाव)
  // --------------------------------------------------------------------------
  const sunWithRahu = sun.rashiIndex === rahu.rashiIndex;
  const sunWithKetu = sun.rashiIndex === ketu.rashiIndex;
  const rahuIn9 = rahu.house === 9;
  const ketuIn9 = ketu.house === 9;
  const saturnIn9 = saturn.house === 9;
  const sunWithSaturn = sun.rashiIndex === saturn.rashiIndex;

  let pitraSeverity: DoshSeverity = 'none';
  let pitraSubtype: string | null = null;
  let pitraTrigger = `सूर्य भाव ${sun.house} (${sun.rashiNameHi}) · नवम (पितृ/भाग्य) भाव: ${kundali.houses[8].rashiNameHi}`;
  let pitraExplanation =
    'नवम (भाग्य व पितृ) भाव तथा सूर्य पर राहु-केतु की युति न होने से कुंडली में प्रमुख पितृ दोष नहीं पाया गया।';
  let pitraRemedy =
    'माता-पिता व बुजुर्गों का सम्मान तथा अमावस्या पर जरूरतमंदों को अन्न दान सर्वदा पुण्यदायी रहता है।';

  if (sunWithRahu || sunWithKetu) {
    pitraSeverity = rahuIn9 || ketuIn9 || sunWithSaturn ? 'high' : 'moderate';
    pitraSubtype = sunWithRahu ? 'सूर्य-राहु पितृ योग' : 'सूर्य-केतु पितृ योग';
    pitraTrigger = `सूर्य व ${sunWithRahu ? 'राहु' : 'केतु'} दोनों भाव ${sun.house} (${sun.rashiNameHi}) में युति में`;
    pitraExplanation = `सूर्य और ${
      sunWithRahu ? 'राहु' : 'केतु'
    } की एक ही भाव में युति को पारंपरिक ज्योतिष में पितृ ऋण/दोष का संकेत माना जाता है। यह पारिवारिक जिम्मेदारियों और धैर्य की परीक्षा के माध्यम से परिपक्वता देता है।`;
    pitraRemedy =
      'प्रतिदिन प्रातः सूर्य को जल (अर्घ्य) दें, बड़ों का आशीर्वाद लें और अमावस्या के दिन अन्न या जल का सेवा-दान करें।';
  } else if (rahuIn9 || ketuIn9) {
    pitraSeverity = 'moderate';
    pitraSubtype = rahuIn9 ? 'नवम भाव राहु प्रभाव' : 'नवम भाव केतु प्रभाव';
    pitraTrigger = `${rahuIn9 ? 'राहु' : 'केतु'} नवम (भाग्य व पितृ) भाव में स्थित`;
    pitraExplanation = `भाग्य और पितृ भाव (नवम भाव) में ${
      rahuIn9 ? 'राहु' : 'केतु'
    } की उपस्थिति पारिवारिक परंपराओं के प्रति जागरूकता और स्वतंत्र धर्म-दृष्टि देती है।`;
    pitraRemedy =
      'पितृ पक्ष एवं अमावस्या पर पूर्वजों का कृतज्ञ स्मरण करें तथा पीपल के वृक्ष को जल अर्पित करें।';
  } else if (sunWithSaturn || saturnIn9) {
    pitraSeverity = 'mild';
    pitraSubtype = sunWithSaturn ? 'सूर्य-शनि युति (सौम्य)' : 'नवम भाव शनि (कर्मयोग)';
    pitraTrigger = sunWithSaturn
      ? `सूर्य और शनि भाव ${sun.house} (${sun.rashiNameHi}) में साथ स्थित`
      : `शनि नवम भाव (${saturn.rashiNameHi}) में स्थित`;
    pitraExplanation =
      'सूर्य या नवम भाव पर शनि के संबंध से भाग्य की प्राप्ति धीमे परंतु स्थायी परिश्रम से होती है; यह हल्का कर्म-प्रेरक प्रभाव है।';
    pitraRemedy =
      'पिता व वरिष्ठजनों के साथ सौम्य संवाद बनाए रखें और शनिवार को सेवा-कार्य करें।';
  }

  items.push({
    id: 'pitra',
    nameHi: 'पितृ दोष',
    subtypeHi: pitraSubtype,
    present: pitraSeverity !== 'none',
    severity: pitraSeverity,
    severityScore: SEVERITY_SCORE_MAP[pitraSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[pitraSeverity],
    triggerDetailHi: pitraTrigger,
    explanationHi: pitraExplanation,
    remedyHi: pitraRemedy,
  });

  // --------------------------------------------------------------------------
  // 4. GRAHAN DOSHA (सूर्य या चन्द्र की राहु/केतु से युति)
  // --------------------------------------------------------------------------
  const moonWithRahu = moon.rashiIndex === rahu.rashiIndex;
  const moonWithKetu = moon.rashiIndex === ketu.rashiIndex;
  const grahanPairs: { luminary: KundaliPlanetPosition; node: KundaliPlanetPosition; orb: number }[] = [];
  if (sunWithRahu) grahanPairs.push({ luminary: sun, node: rahu, orb: angularDistance(sun.siderealLon, rahu.siderealLon) });
  if (sunWithKetu) grahanPairs.push({ luminary: sun, node: ketu, orb: angularDistance(sun.siderealLon, ketu.siderealLon) });
  if (moonWithRahu) grahanPairs.push({ luminary: moon, node: rahu, orb: angularDistance(moon.siderealLon, rahu.siderealLon) });
  if (moonWithKetu) grahanPairs.push({ luminary: moon, node: ketu, orb: angularDistance(moon.siderealLon, ketu.siderealLon) });

  let grahanSeverity: DoshSeverity = 'none';
  let grahanSubtype: string | null = null;
  let grahanTrigger = `सूर्य (भाव ${sun.house}) व चन्द्र (भाव ${moon.house}) राहु–केतु से पृथक हैं`;
  let grahanExplanation =
    'सूर्य और चन्द्र दोनों राहु-केतु की सीधी युति से मुक्त हैं, जिससे आत्मबल और मानसिक शांति स्पष्ट रहती है।';
  let grahanRemedy = 'प्राणायाम और नियमित ध्यान से मन की एकाग्रता और भी निखरती है।';

  if (grahanPairs.length > 0) {
    grahanPairs.sort((a, b) => a.orb - b.orb);
    const primary = grahanPairs[0];
    grahanSubtype = `${primary.luminary.nameHi}-${primary.node.nameHi} ग्रहण योग`;
    grahanTrigger = `${primary.luminary.nameHi} और ${primary.node.nameHi} भाव ${primary.luminary.house} में · कोणीय दूरी ${primary.orb.toFixed(1)}°`;
    if (primary.orb <= 8) {
      grahanSeverity = 'high';
    } else if (primary.orb <= 15) {
      grahanSeverity = 'moderate';
    } else {
      grahanSeverity = 'mild';
    }
    grahanExplanation =
      primary.luminary.key === 'moon'
        ? `चन्द्रमा के साथ ${primary.node.nameHi} की युति मन को अत्यंत संवेदनशील, कल्पनाशील और कभी-कभी अधिक विचारशील बनाती है।`
        : `सूर्य के साथ ${primary.node.nameHi} की युति आत्मविश्वास में उतार-चढ़ाव ला सकती है, किंतु शोध व नवीन क्षेत्रों में विशिष्ट प्रतिभा देती है।`;
    grahanRemedy =
      primary.luminary.key === 'moon'
        ? 'प्रतिदिन 10 मिनट अनुलोम-विलोम ध्यान करें और सोमवार को भगवान शिव का स्मरण करें।'
        : 'प्रातः सूर्य को अर्घ्य दें, गायत्री मंत्र का शांत जप करें और निर्णयों में स्पष्टता रखें।';
  }

  items.push({
    id: 'grahan',
    nameHi: 'ग्रहण दोष (सूर्य / चन्द्र)',
    subtypeHi: grahanSubtype,
    present: grahanSeverity !== 'none',
    severity: grahanSeverity,
    severityScore: SEVERITY_SCORE_MAP[grahanSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[grahanSeverity],
    triggerDetailHi: grahanTrigger,
    explanationHi: grahanExplanation,
    remedyHi: grahanRemedy,
  });

  // --------------------------------------------------------------------------
  // 5. GURU CHANDAL DOSHA (बृहस्पति + राहु/केतु युति)
  // --------------------------------------------------------------------------
  const jupWithRahu = jupiter.rashiIndex === rahu.rashiIndex;
  const jupWithKetu = jupiter.rashiIndex === ketu.rashiIndex;

  let chandalSeverity: DoshSeverity = 'none';
  let chandalSubtype: string | null = null;
  let chandalTrigger = `बृहस्पति भाव ${jupiter.house} (${jupiter.rashiNameHi}) में राहु–केतु से मुक्त हैं`;
  let chandalExplanation =
    'बृहस्पति पर राहु या केतु की युति न होने से कुंडली गुरु चांडाल दोष से मुक्त है; विवेक और मार्गदर्शन स्पष्ट रहता है।';
  let chandalRemedy = 'गुरुजनों का आदर और नियमित स्वाध्याय बृहस्पति की शुभता को बढ़ाता है।';

  if (jupWithRahu || jupWithKetu) {
    const node = jupWithRahu ? rahu : ketu;
    const orb = angularDistance(jupiter.siderealLon, node.siderealLon);
    const jupStrong = jupiter.dignity === 'own' || jupiter.dignity === 'exalted';
    chandalSubtype = jupWithRahu ? 'गुरु-राहु चांडाल योग' : 'गुरु-केतु योग (आध्यात्मिक)';
    chandalTrigger = `बृहस्पति व ${node.nameHi} भाव ${jupiter.house} (${jupiter.rashiNameHi}) में · दूरी ${orb.toFixed(1)}°`;

    if (jupWithKetu || jupStrong || orb > 15) {
      chandalSeverity = 'mild';
    } else if (orb <= 10) {
      chandalSeverity = 'high';
    } else {
      chandalSeverity = 'moderate';
    }

    chandalExplanation = jupWithRahu
      ? `बृहस्पति और राहु एक ही भाव (${jupiter.house}) में हैं। यह पारंपरिक सोच से हटकर नए विचार देता है, पर बड़े आर्थिक या शैक्षिक निर्णयों में अनुभवी सलाह लेना आवश्यक है।`
      : `बृहस्पति और केतु की युति गूढ़ आध्यात्मिक जिज्ञासा और अंतर्ज्ञान बढ़ाती है; यह सामान्यतः सौम्य प्रभाव रखता है।`;
    chandalRemedy =
      'गुरुवार को पीली वस्तुओं का दान, विष्णु सहस्रनाम या “ॐ बृं बृहस्पतये नमः” का जप और अनुभवी मार्गदर्शक की सलाह लाभदायक है।';
  }

  items.push({
    id: 'guru-chandal',
    nameHi: 'गुरु चांडाल दोष',
    subtypeHi: chandalSubtype,
    present: chandalSeverity !== 'none',
    severity: chandalSeverity,
    severityScore: SEVERITY_SCORE_MAP[chandalSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[chandalSeverity],
    triggerDetailHi: chandalTrigger,
    explanationHi: chandalExplanation,
    remedyHi: chandalRemedy,
  });

  // --------------------------------------------------------------------------
  // 6. SHANI SADE SATI / DHAIYA (वर्तमान गोचर आधारित)
  // --------------------------------------------------------------------------
  let shaniSeverity: DoshSeverity = 'none';
  if (kundali.sadeSati.present) {
    if (kundali.sadeSati.statusLabelHi.includes('द्वितीय चरण')) {
      shaniSeverity = 'high';
    } else if (kundali.sadeSati.statusLabelHi.includes('प्रथम चरण')) {
      shaniSeverity = 'moderate';
    } else {
      shaniSeverity = 'mild';
    }
  }

  items.push({
    id: 'sade-sati',
    nameHi: 'शनि साढ़ेसाती / ढैया (वर्तमान गोचर)',
    subtypeHi: kundali.sadeSati.present ? kundali.sadeSati.statusLabelHi : null,
    present: kundali.sadeSati.present,
    severity: shaniSeverity,
    severityScore: SEVERITY_SCORE_MAP[shaniSeverity],
    severityLabelHi: SEVERITY_LABEL_MAP[shaniSeverity],
    triggerDetailHi: `जन्म चन्द्र राशि: ${moon.rashiNameHi} · ${kundali.sadeSati.statusLabelHi}`,
    explanationHi: kundali.sadeSati.explanationHi,
    remedyHi: kundali.sadeSati.adviceHi,
  });

  // Summary metrics
  const presentItems = items.filter((i) => i.present);
  const presentCount = presentItems.length;
  const clearCount = items.length - presentCount;

  const maxScore = items.reduce((acc, item) => Math.max(acc, item.severityScore), 0);
  const highestSeverity: DoshSeverity =
    maxScore === 3 ? 'high' : maxScore === 2 ? 'moderate' : maxScore === 1 ? 'mild' : 'none';

  let overallStatusHi = 'संतुलित एवं शुभ कुंडली';
  let overallSummaryHi =
    'आपकी जन्म कुंडली में कोई प्रमुख दोष नहीं पाया गया है। ग्रह स्थितियाँ सामान्यतः सहायक और संतुलित हैं।';

  if (highestSeverity === 'high') {
    overallStatusHi = `${presentCount} सक्रिय प्रभाव (विशेष संतुलन उपयोगी)`;
    overallSummaryHi =
      'कुंडली में कुछ प्रबल ग्रह योग/दोष सक्रिय हैं। वैदिक शास्त्रों में दोष का अर्थ भय नहीं, बल्कि सजगता और सरल सात्त्विक अनुशासन द्वारा ऊर्जा को सही दिशा देना है।';
  } else if (highestSeverity === 'moderate') {
    overallStatusHi = `${presentCount} मध्यम प्रभाव (सरल उपाय पर्याप्त)`;
    overallSummaryHi =
      'कुछ मध्यम ग्रह प्रभाव उपस्थित हैं जिन्हें धैर्य, नियमित साधना और व्यावहारिक जीवनशैली से सहज ही संतुलित किया जा सकता है।';
  } else if (highestSeverity === 'mild') {
    overallStatusHi = `${presentCount} सौम्य / आंशिक प्रभाव`;
    overallSummaryHi =
      'केवल हल्के या आंशिक प्रभाव पाए गए हैं, जो दैनिक जीवन में कोई बड़ी बाधा नहीं डालते।';
  }

  return {
    items,
    presentCount,
    clearCount,
    highestSeverity,
    overallStatusHi,
    overallSummaryHi,
  };
}

// ============================================================================
// FAST SIDEREAL LONGITUDE SNAPSHOT (FOR GRAHA GOCHAR / INGRESS ENGINE)
// ============================================================================

export function getPlanetSiderealLongitudesAtTimestamp(
  utcMs: number
): Record<PlanetKey, number> {
  const jd = utcMs / 86400000 + 2440587.5;
  const ayanamsa = getLahiriAyanamsa(jd);
  const rahuTrop = getRahuTropicalLon(jd);

  return {
    sun: mod360(getSunTropicalLon(jd) - ayanamsa),
    moon: mod360(getMoonTropicalLon(jd) - ayanamsa),
    mars: mod360(getGeocentricPlanetTropicalLon('mars', jd) - ayanamsa),
    mercury: mod360(getGeocentricPlanetTropicalLon('mercury', jd) - ayanamsa),
    jupiter: mod360(getGeocentricPlanetTropicalLon('jupiter', jd) - ayanamsa),
    venus: mod360(getGeocentricPlanetTropicalLon('venus', jd) - ayanamsa),
    saturn: mod360(getGeocentricPlanetTropicalLon('saturn', jd) - ayanamsa),
    rahu: mod360(rahuTrop - ayanamsa),
    ketu: mod360(rahuTrop + 180 - ayanamsa),
  };
}

export function getSinglePlanetSiderealLonAtTimestamp(
  key: PlanetKey,
  utcMs: number
): number {
  const jd = utcMs / 86400000 + 2440587.5;
  const ayanamsa = getLahiriAyanamsa(jd);
  switch (key) {
    case 'sun':
      return mod360(getSunTropicalLon(jd) - ayanamsa);
    case 'moon':
      return mod360(getMoonTropicalLon(jd) - ayanamsa);
    case 'rahu':
      return mod360(getRahuTropicalLon(jd) - ayanamsa);
    case 'ketu':
      return mod360(getRahuTropicalLon(jd) + 180 - ayanamsa);
    default:
      return mod360(getGeocentricPlanetTropicalLon(key, jd) - ayanamsa);
  }
}

export function getPlanetMetaSummary(key: PlanetKey): {
  nameHi: string;
  shortHi: string;
  symbol: string;
} {
  const m = PLANET_META[key];
  return { nameHi: m.nameHi, shortHi: m.shortHi, symbol: m.symbol };
}

export function getPlanetDignityInRashi(
  key: PlanetKey,
  rashiIndex: number
): { dignity: DignityLevel; dignityLabelHi: string } {
  const dignity = evaluateDignity(key, rashiIndex);
  return {
    dignity,
    dignityLabelHi: DIGNITY_LABELS_HI[dignity],
  };
}

export interface HeliocentricBodySnapshot {
  earth: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  mercury: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  venus: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  mars: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  jupiter: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  saturn: { siderealLon: number; xAU: number; yAU: number; rAU: number };
  moonGeoSiderealLon: number;
}

export function getHeliocentricSnapshotAtTimestamp(
  utcMs: number
): HeliocentricBodySnapshot {
  const jd = utcMs / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  const ayanamsa = getLahiriAyanamsa(jd);
  const precession = 1.39697128 * T + 0.0003086 * T * T;

  const project = (body: keyof typeof PLANET_ELEMENTS) => {
    const xyz = getHeliocentricXYZ(body, T);
    const lonJ2000 = mod360(Math.atan2(xyz.y, xyz.x) * RAD2DEG);
    const siderealLon = mod360(lonJ2000 + precession - ayanamsa);
    const rAU = Math.hypot(xyz.x, xyz.y, xyz.z);
    return { siderealLon, xAU: xyz.x, yAU: xyz.y, rAU };
  };

  return {
    earth: project('earth'),
    mercury: project('mercury'),
    venus: project('venus'),
    mars: project('mars'),
    jupiter: project('jupiter'),
    saturn: project('saturn'),
    moonGeoSiderealLon: mod360(getMoonTropicalLon(jd) - ayanamsa),
  };
}
