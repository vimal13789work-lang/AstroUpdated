import { attachMilanPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  KundaliData,
  RASHI_NAMES_HI,
  calculateVedicKundali,
  evaluateManglikExceptions,
} from './vedicKundali';

export interface MilanPersonInput {
  name: string;
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  city: CityLocation;
}

export type KootaStatus = 'uttam' | 'madhyam' | 'dosh' | 'parihar';

export interface AshtakootaItem {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id:
    | 'varna'
    | 'vashya'
    | 'tara'
    | 'yoni'
    | 'graha-maitri'
    | 'gana'
    | 'bhakoot'
    | 'nadi';
  order: number;
  nameHi: string;
  domainHi: string;
  person1ValueHi: string;
  person2ValueHi: string;
  obtained: number;
  maxPoints: number;
  status: KootaStatus;
  statusLabelHi: string;
  explanationHi: string;
  pariharNoteHi: string | null;
}

export type MilanVerdictLevel = 'ati-uttam' | 'uttam' | 'madhyam' | 'vicharniya';

export interface ManglikComparisonResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  person1Manglik: boolean;
  person2Manglik: boolean;
  person1StatusHi: string;
  person2StatusHi: string;
  compatible: boolean;
  mitigatedByBhanga?: boolean;
  verdictTitleHi: string;
  explanationHi: string;
}

export interface ExtendedKootaCheck {
  id: 'rajju' | 'vedha' | 'mahendra' | 'stree-deergha';
  nameHi: string;
  compatible: boolean;
  statusHi: string;
  detailHi: string;
}

export interface D9SynastrySummary {
  scorePct: number;
  person1D9LagnaHi: string;
  person2D9LagnaHi: string;
  relationLabelHi: string;
  summaryHi: string;
}

export interface AshtakootaMilanReport {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  person1: KundaliData;
  person2: KundaliData;
  kootas: AshtakootaItem[];
  totalObtained: number;
  maxTotal: 36;
  percentage: number;
  verdictLevel: MilanVerdictLevel;
  verdictTitleHi: string;
  verdictSummaryHi: string;
  guidanceHi: string;
  manglikComparison: ManglikComparisonResult;
  extendedChecks?: ExtendedKootaCheck[];
  d9SynastrySummary?: D9SynastrySummary;
  strengthsHi: string[];
  watchPointsHi: string[];
  person1Meta: {
    varnaHi: string;
    vashyaHi: string;
    yoniHi: string;
    ganaHi: string;
    nadiHi: string;
    rashiLordHi: string;
  };
  person2Meta: {
    varnaHi: string;
    vashyaHi: string;
    yoniHi: string;
    ganaHi: string;
    nadiHi: string;
    rashiLordHi: string;
  };
}

// ============================================================================
// CLASSICAL ASHTAKOOTA LOOKUP TABLES (PARASHARA & MUHURTA CHINTAMANI)
// ============================================================================

const VARNA_BY_RASHI: { nameHi: string; rank: number }[] = [
  { nameHi: 'क्षत्रिय', rank: 3 }, // मेष
  { nameHi: 'वैश्य', rank: 2 }, // वृषभ
  { nameHi: 'शूद्र', rank: 1 }, // मिथुन
  { nameHi: 'ब्राह्मण', rank: 4 }, // कर्क
  { nameHi: 'क्षत्रिय', rank: 3 }, // सिंह
  { nameHi: 'वैश्य', rank: 2 }, // कन्या
  { nameHi: 'शूद्र', rank: 1 }, // तुला
  { nameHi: 'ब्राह्मण', rank: 4 }, // वृश्चिक
  { nameHi: 'क्षत्रिय', rank: 3 }, // धनु
  { nameHi: 'वैश्य', rank: 2 }, // मकर
  { nameHi: 'शूद्र', rank: 1 }, // कुम्भ
  { nameHi: 'ब्राह्मण', rank: 4 }, // मीन
];

// 0: चतुष्पद, 1: मानव, 2: जलचर, 3: वनचर, 4: कीट
const VASHYA_NAMES_HI = ['चतुष्पद', 'मानव', 'जलचर', 'वनचर', 'कीट'];

function getVashyaIndex(rashiIndex: number, degreeInRashi: number): number {
  switch (rashiIndex) {
    case 0: // मेष
    case 1: // वृषभ
      return 0; // चतुष्पद
    case 2: // मिथुन
    case 5: // कन्या
    case 6: // तुला
    case 10: // कुम्भ
      return 1; // मानव
    case 3: // कर्क
    case 11: // मीन
      return 2; // जलचर
    case 4: // सिंह
      return 3; // वनचर
    case 7: // वृश्चिक
      return 4; // कीट
    case 8: // धनु: 0–15° मानव, 15–30° चतुष्पद
      return degreeInRashi < 15 ? 1 : 0;
    case 9: // मकर: 0–15° चतुष्पद, 15–30° जलचर
      return degreeInRashi < 15 ? 0 : 2;
    default:
      return 1;
  }
}

// Classical 5x5 Vashya compatibility matrix (max 2.0)
const VASHYA_MATRIX: number[][] = [
  // चत  मान  जल  वन  कीट
  [2.0, 1.0, 1.0, 0.5, 1.0], // चतुष्पद
  [1.0, 2.0, 0.5, 0.0, 1.0], // मानव
  [1.0, 0.5, 2.0, 1.0, 1.0], // जलचर
  [0.5, 0.0, 1.0, 2.0, 0.0], // वनचर
  [1.0, 1.0, 1.0, 0.0, 2.0], // कीट
];

const TARA_NAMES_HI = [
  'जन्म',
  'संपत्',
  'विपत्',
  'क्षेम',
  'प्रत्यरि',
  'साधक',
  'नैधन',
  'मित्र',
  'परम मित्र',
];

const AUSPICIOUS_TARA_NUMS = new Set([1, 2, 4, 6, 8, 9]);

// 14 Classical Yonis (index 0..13)
const YONI_LIST_HI = [
  'अश्व', // 0
  'गज', // 1
  'मेष', // 2
  'सर्प', // 3
  'श्वान', // 4
  'मार्जार', // 5
  'मूषक', // 6
  'गौ', // 7
  'महिष', // 8
  'व्याघ्र', // 9
  'मृग', // 10
  'वानर', // 11
  'नकुल', // 12
  'सिंह', // 13
];

// 27 Nakshatras -> Yoni index (0..13)
const NAKSHATRA_TO_YONI_IDX: number[] = [
  0, // अश्विनी -> अश्व
  1, // भरणी -> गज
  2, // कृत्तिका -> मेष
  3, // रोहिणी -> सर्प
  3, // मृगशिरा -> सर्प
  4, // आर्द्रा -> श्वान
  5, // पुनर्वसु -> मार्जार
  2, // पुष्य -> मेष
  5, // आश्लेषा -> मार्जार
  6, // मघा -> मूषक
  6, // पूर्वा फाल्गुनी -> मूषक
  7, // उत्तरा फाल्गुनी -> गौ
  8, // हस्त -> महिष
  9, // चित्रा -> व्याघ्र
  8, // स्वाति -> महिष
  9, // विशाखा -> व्याघ्र
  10, // अनुराधा -> मृग
  10, // ज्येष्ठा -> मृग
  4, // मूल -> श्वान
  11, // पूर्वाषाढ़ा -> वानर
  12, // उत्तराषाढ़ा -> नकुल
  11, // श्रवण -> वानर
  13, // धनिष्ठा -> सिंह
  0, // शतभिषा -> अश्व
  13, // पूर्व भाद्रपद -> सिंह
  7, // उत्तर भाद्रपद -> गौ
  1, // रेवती -> गज
];

// Classical 14x14 Yoni Maitri Matrix (0..4, symmetric)
const YONI_MATRIX: number[][] = [
  // अश्व गज मेष सर्प श्वान मार्ज मूष गौ महिष व्याघ्र मृग वानर नकुल सिंह
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], // 0 अश्व
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], // 1 गज
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], // 2 मेष
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], // 3 सर्प
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], // 4 श्वान
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], // 5 मार्जार
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], // 6 मूषक
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], // 7 गौ
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1], // 8 महिष
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], // 9 व्याघ्र
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], // 10 मृग
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2], // 11 वानर
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], // 12 नकुल
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4], // 13 सिंह
];

// Graha Maitri: 7 classical Rashi lords (0:सूर्य, 1:चन्द्र, 2:मंगल, 3:बुध, 4:बृहस्पति, 5:शुक्र, 6:शनि)
const RASHI_TO_LORD_IDX: number[] = [
  2, // मेष -> मंगल
  5, // वृषभ -> शुक्र
  3, // मिथुन -> बुध
  1, // कर्क -> चन्द्र
  0, // सिंह -> सूर्य
  3, // कन्या -> बुध
  5, // तुला -> शुक्र
  2, // वृश्चिक -> मंगल
  4, // धनु -> बृहस्पति
  6, // मकर -> शनि
  6, // कुम्भ -> शनि
  4, // मीन -> बृहस्पति
];

const LORD_NAMES_HI = [
  'सूर्य',
  'चन्द्र',
  'मंगल',
  'बुध',
  'बृहस्पति',
  'शुक्र',
  'शनि',
];

// Natural planetary relationships: 'F' friend, 'N' neutral, 'E' enemy
type RelType = 'F' | 'N' | 'E';

const PLANET_REL: RelType[][] = [
  // सू   चं   मं   बु   गु   शु   श
  ['F', 'F', 'F', 'N', 'F', 'E', 'E'], // सूर्य
  ['F', 'F', 'N', 'F', 'N', 'N', 'N'], // चन्द्र
  ['F', 'F', 'F', 'E', 'F', 'N', 'N'], // मंगल
  ['F', 'E', 'N', 'F', 'N', 'F', 'N'], // बुध
  ['F', 'F', 'F', 'E', 'F', 'E', 'N'], // बृहस्पति
  ['E', 'E', 'N', 'F', 'N', 'F', 'F'], // शुक्र
  ['E', 'E', 'E', 'F', 'N', 'F', 'F'], // शनि
];

function computeGrahaMaitriScore(lordA: number, lordB: number): {
  score: number;
  relLabelHi: string;
} {
  if (lordA === lordB) {
    return { score: 5, relLabelHi: 'समान राशि स्वामी (अति मित्रता)' };
  }
  const rAB = PLANET_REL[lordA][lordB];
  const rBA = PLANET_REL[lordB][lordA];

  if (rAB === 'F' && rBA === 'F') {
    return { score: 5, relLabelHi: 'परस्पर मित्र ग्रह' };
  }
  if ((rAB === 'F' && rBA === 'N') || (rAB === 'N' && rBA === 'F')) {
    return { score: 4, relLabelHi: 'मित्र एवं सम संबंध' };
  }
  if (rAB === 'N' && rBA === 'N') {
    return { score: 3, relLabelHi: 'परस्पर सम भाव' };
  }
  if ((rAB === 'F' && rBA === 'E') || (rAB === 'E' && rBA === 'F')) {
    return { score: 1, relLabelHi: 'एकतरफा मित्रता व विरोध' };
  }
  if ((rAB === 'N' && rBA === 'E') || (rAB === 'E' && rBA === 'N')) {
    return { score: 0.5, relLabelHi: 'सम एवं शत्रु संबंध' };
  }
  return { score: 0, relLabelHi: 'परस्पर शत्रु ग्रह' };
}

// Gana: 0 देव, 1 मनुष्य, 2 राक्षस
const GANA_NAMES_HI = ['देव', 'मनुष्य', 'राक्षस'];
const NAKSHATRA_TO_GANA_IDX: number[] = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
];

// Row: Person 1 (वर), Col: Person 2 (वधू)
const GANA_MATRIX: number[][] = [
  [6, 6, 1], // देव
  [5, 6, 0], // मनुष्य
  [0, 0, 6], // राक्षस
];

// Nadi: 0 आदि (वात), 1 मध्य (पित्त), 2 अंत्य (कफ)
const NADI_NAMES_HI = ['आदि (वात)', 'मध्य (पित्त)', 'अंत्य (कफ)'];
const NAKSHATRA_TO_NADI_IDX: number[] = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];

// ============================================================================
// MAIN ASHTAKOOTA GUNA MILAN ENGINE
// ============================================================================

function calculateAshtakootaMilanCore(
  input1: MilanPersonInput,
  input2: MilanPersonInput,
  referenceDate: Date = new Date()
): AshtakootaMilanReport {
  const person1 = calculateVedicKundali({
    name: input1.name.trim() || 'व्यक्ति १ (वर)',
    birthDateStr: input1.birthDateStr,
    birthTimeStr: input1.birthTimeStr,
    city: input1.city,
    referenceDate,
  });

  const person2 = calculateVedicKundali({
    name: input2.name.trim() || 'व्यक्ति २ (वधू)',
    birthDateStr: input2.birthDateStr,
    birthTimeStr: input2.birthTimeStr,
    city: input2.city,
    referenceDate,
  });

  const moon1 = person1.planets.find((p) => p.key === 'moon')!;
  const moon2 = person2.planets.find((p) => p.key === 'moon')!;

  const r1 = moon1.rashiIndex;
  const r2 = moon2.rashiIndex;
  const n1 = moon1.nakshatraIndex;
  const n2 = moon2.nakshatraIndex;
  const pada1 = moon1.nakshatraPada;
  const pada2 = moon2.nakshatraPada;

  const lord1 = RASHI_TO_LORD_IDX[r1];
  const lord2 = RASHI_TO_LORD_IDX[r2];

  // 1. VARNA KOOTA (Max 1)
  const varna1 = VARNA_BY_RASHI[r1];
  const varna2 = VARNA_BY_RASHI[r2];
  const varnaScore = varna1.rank >= varna2.rank ? 1 : 0;
  const varnaItem: AshtakootaItem = {
    id: 'varna',
    order: 1,
    nameHi: 'वर्ण कूट',
    domainHi: 'आध्यात्मिक स्तर, अहं संतुलन एवं कार्य-स्वभाव',
    person1ValueHi: varna1.nameHi,
    person2ValueHi: varna2.nameHi,
    obtained: varnaScore,
    maxPoints: 1,
    status: varnaScore === 1 ? 'uttam' : 'madhyam',
    statusLabelHi: varnaScore === 1 ? 'उत्तम' : 'सामान्य',
    explanationHi:
      varnaScore === 1
        ? `दोनों के वर्ण (${varna1.nameHi} एवं ${varna2.nameHi}) में शास्त्रीय संतुलन है। यह वैचारिक परिपक्वता, कार्य-अनुशासन और परस्पर सम्मान का शुभ संकेत देता है।`
        : `व्यक्ति १ का वर्ण ${varna1.nameHi} और व्यक्ति २ का ${varna2.nameHi} है। केवल १ अंक का यह अंतर आधुनिक जीवन में परस्पर संवाद और समान सम्मान से सहज ही संतुलित हो जाता है।`,
    pariharNoteHi: null,
  };

  // 2. VASHYA KOOTA (Max 2)
  const vashya1Idx = getVashyaIndex(r1, moon1.degreeInRashi);
  const vashya2Idx = getVashyaIndex(r2, moon2.degreeInRashi);
  const vashya1Hi = VASHYA_NAMES_HI[vashya1Idx];
  const vashya2Hi = VASHYA_NAMES_HI[vashya2Idx];
  const vashyaScore = VASHYA_MATRIX[vashya1Idx][vashya2Idx];
  const vashyaStatus: KootaStatus =
    vashyaScore >= 1.5 ? 'uttam' : vashyaScore >= 1 ? 'madhyam' : 'dosh';
  const vashyaItem: AshtakootaItem = {
    id: 'vashya',
    order: 2,
    nameHi: 'वश्य कूट',
    domainHi: 'परस्पर आकर्षण, स्नेह एवं सहज समन्वय',
    person1ValueHi: vashya1Hi,
    person2ValueHi: vashya2Hi,
    obtained: vashyaScore,
    maxPoints: 2,
    status: vashyaStatus,
    statusLabelHi:
      vashyaStatus === 'uttam'
        ? 'उत्तम'
        : vashyaStatus === 'madhyam'
        ? 'मध्यम'
        : 'न्यून',
    explanationHi:
      vashyaScore >= 1.5
        ? `दोनों का वश्य वर्ग (${vashya1Hi} और ${vashya2Hi}) प्रबल सौहार्द दर्शाता है। दांपत्य जीवन में सहज स्नेह, सहयोग और भावनात्मक जुड़ाव बना रहेगा।`
        : vashyaScore >= 1
        ? `${vashya1Hi} एवं ${vashya2Hi} के बीच मध्यम वश्य मिलान है। धैर्य और एक-दूसरे की प्राथमिकताओं को समझने से संबंध मधुर रहता है।`
        : `${vashya1Hi} और ${vashya2Hi} की प्रकृति भिन्न है। निर्णय लेते समय परस्पर सहमति और विनम्र संवाद अपनाना विशेष उपयोगी रहेगा।`,
    pariharNoteHi: null,
  };

  // 3. TARA KOOTA (Max 3)
  const count2To1 = ((n1 - n2 + 27) % 27) % 9; // 0..8 -> 1..9
  const count1To2 = ((n2 - n1 + 27) % 27) % 9;
  const tara1Num = count2To1 + 1;
  const tara2Num = count1To2 + 1;
  const tara1Good = AUSPICIOUS_TARA_NUMS.has(tara1Num);
  const tara2Good = AUSPICIOUS_TARA_NUMS.has(tara2Num);
  const taraScore =
    tara1Good && tara2Good ? 3 : tara1Good || tara2Good ? 1.5 : 0;
  const taraStatus: KootaStatus =
    taraScore === 3 ? 'uttam' : taraScore === 1.5 ? 'madhyam' : 'dosh';
  const tara1Name = TARA_NAMES_HI[tara1Num - 1];
  const tara2Name = TARA_NAMES_HI[tara2Num - 1];

  const taraItem: AshtakootaItem = {
    id: 'tara',
    order: 3,
    nameHi: 'तारा कूट',
    domainHi: 'भाग्य, स्वास्थ्य, दीर्घायु एवं सुख-समृद्धि',
    person1ValueHi: `${tara1Name} तारा (${tara1Good ? 'शुभ' : 'अशुभ'})`,
    person2ValueHi: `${tara2Name} तारा (${tara2Good ? 'शुभ' : 'अशुभ'})`,
    obtained: taraScore,
    maxPoints: 3,
    status: taraStatus,
    statusLabelHi:
      taraStatus === 'uttam'
        ? 'उत्तम'
        : taraStatus === 'madhyam'
        ? 'मध्यम'
        : 'कमज़ोर',
    explanationHi:
      taraScore === 3
        ? `दोनों ओर से शुभ तारा (${tara1Name} एवं ${tara2Name}) बन रहा है। यह पारस्परिक भाग्योदय, उत्तम स्वास्थ्य और साझा समृद्धि का श्रेष्ठ संकेत है।`
        : taraScore === 1.5
        ? `एक पक्ष से शुभ तारा और दूसरे पक्ष से सावधानी वाला तारा बन रहा है। यह मध्यम फल देता है और नियमित धैर्य से जीवन संतुलित रहता है।`
        : `दोनों नक्षत्रों के बीच तारा गणना (${tara1Name} व ${tara2Name}) अनुकूल नहीं है। संयुक्त निवेश और स्वास्थ्य के प्रति अतिरिक्त सजगता हितकारी रहेगी।`,
    pariharNoteHi: null,
  };

  // 4. YONI KOOTA (Max 4)
  const yoni1Idx = NAKSHATRA_TO_YONI_IDX[n1];
  const yoni2Idx = NAKSHATRA_TO_YONI_IDX[n2];
  const yoni1Hi = YONI_LIST_HI[yoni1Idx];
  const yoni2Hi = YONI_LIST_HI[yoni2Idx];
  const yoniScore = YONI_MATRIX[yoni1Idx][yoni2Idx];
  const yoniStatus: KootaStatus =
    yoniScore >= 3 ? 'uttam' : yoniScore >= 2 ? 'madhyam' : 'dosh';

  const yoniItem: AshtakootaItem = {
    id: 'yoni',
    order: 4,
    nameHi: 'योनि कूट',
    domainHi: 'स्वाभाविक निकटता, शारीरिक एवं भावनात्मक तालमेल',
    person1ValueHi: `${yoni1Hi} योनि`,
    person2ValueHi: `${yoni2Hi} योनि`,
    obtained: yoniScore,
    maxPoints: 4,
    status: yoniStatus,
    statusLabelHi:
      yoniScore === 4
        ? 'अति उत्तम'
        : yoniScore === 3
        ? 'उत्तम'
        : yoniScore === 2
        ? 'मध्यम'
        : 'असमान',
    explanationHi:
      yoniScore >= 3
        ? `${yoni1Hi} एवं ${yoni2Hi} योनि में प्रबल मित्रता है। यह दांपत्य निकटता, सहज अपनापन और पारस्परिक संतोष को सुदृढ़ करता है।`
        : yoniScore === 2
        ? `${yoni1Hi} और ${yoni2Hi} योनि के बीच सामान्य सामंजस्य है। समय के साथ आपसी समझ और स्नेह सहज रूप से विकसित होता है।`
        : `${yoni1Hi} एवं ${yoni2Hi} योनि में स्वाभाविक भिन्नता (${yoniScore === 0 ? 'विपरीत योनि' : 'न्यून तालमेल'}) है। भावनात्मक संवेदनशीलता और खुले संवाद पर ध्यान देना आवश्यक है।`,
    pariharNoteHi: null,
  };

  // 5. GRAHA MAITRI KOOTA (Max 5)
  const maitriRes = computeGrahaMaitriScore(lord1, lord2);
  const maitriStatus: KootaStatus =
    maitriRes.score >= 4 ? 'uttam' : maitriRes.score >= 3 ? 'madhyam' : 'dosh';

  const grahaMaitriItem: AshtakootaItem = {
    id: 'graha-maitri',
    order: 5,
    nameHi: 'ग्रह मैत्री कूट',
    domainHi: 'मानसिक सामंजस्य, मित्रता एवं वैचारिक स्पष्टता',
    person1ValueHi: `${LORD_NAMES_HI[lord1]} (${RASHI_NAMES_HI[r1]})`,
    person2ValueHi: `${LORD_NAMES_HI[lord2]} (${RASHI_NAMES_HI[r2]})`,
    obtained: maitriRes.score,
    maxPoints: 5,
    status: maitriStatus,
    statusLabelHi:
      maitriStatus === 'uttam'
        ? 'उत्तम'
        : maitriStatus === 'madhyam'
        ? 'मध्यम'
        : 'विचारणीय',
    explanationHi:
      maitriRes.score >= 4
        ? `दोनों के चन्द्र राशि स्वामी (${LORD_NAMES_HI[lord1]} एवं ${LORD_NAMES_HI[lord2]}) में ${maitriRes.relLabelHi} है। इससे विचारों में सरलता, गहरी मित्रता और दीर्घकालिक मानसिक शांति प्राप्त होती है।`
        : maitriRes.score >= 3
        ? `${LORD_NAMES_HI[lord1]} और ${LORD_NAMES_HI[lord2]} के बीच सम भाव है। व्यावहारिक दृष्टिकोण और सहयोग से आपसी समझ अच्छी रहती है।`
        : `${LORD_NAMES_HI[lord1]} एवं ${LORD_NAMES_HI[lord2]} में ${maitriRes.relLabelHi} होने से दृष्टिकोण में अंतर आ सकता है। संवाद में धैर्य और स्पष्टता रखना अत्यंत आवश्यक है।`,
    pariharNoteHi: null,
  };

  // 6. GANA KOOTA (Max 6)
  const gana1Idx = NAKSHATRA_TO_GANA_IDX[n1];
  const gana2Idx = NAKSHATRA_TO_GANA_IDX[n2];
  const gana1Hi = GANA_NAMES_HI[gana1Idx];
  const gana2Hi = GANA_NAMES_HI[gana2Idx];
  const ganaScore = GANA_MATRIX[gana1Idx][gana2Idx];
  const ganaParihar = ganaScore <= 1 && maitriRes.score >= 4;
  const ganaStatus: KootaStatus =
    ganaScore >= 5 ? 'uttam' : ganaParihar ? 'parihar' : 'dosh';

  const ganaItem: AshtakootaItem = {
    id: 'gana',
    order: 6,
    nameHi: 'गण कूट',
    domainHi: 'स्वभाव, जीवनशैली एवं दैनिक आचरण',
    person1ValueHi: `${gana1Hi} गण`,
    person2ValueHi: `${gana2Hi} गण`,
    obtained: ganaScore,
    maxPoints: 6,
    status: ganaStatus,
    statusLabelHi:
      ganaStatus === 'uttam'
        ? 'उत्तम'
        : ganaStatus === 'parihar'
        ? 'गण दोष (परिहार)'
        : 'गण दोष',
    explanationHi:
      ganaScore >= 5
        ? `${gana1Hi} गण एवं ${gana2Hi} गण का यह संयोग दैनिक व्यवहार, पारिवारिक तालमेल और जीवन-दृष्टि में अत्यंत मधुर सामंजस्य देता है।`
        : `${gana1Hi} गण और ${gana2Hi} गण की स्वभावगत ऊर्जा भिन्न होती है, जिससे कार्यशैली या प्रतिक्रियाओं में मतभेद उभर सकते हैं।`,
    pariharNoteHi: ganaParihar
      ? `शुभ परिहार: दोनों की चन्द्र राशियों के स्वामी (${LORD_NAMES_HI[lord1]} व ${LORD_NAMES_HI[lord2]}) में प्रबल ग्रह मैत्री होने से गण दोष का नकारात्मक प्रभाव बहुत कम हो जाता है।`
      : null,
  };

  // 7. BHAKOOT KOOTA (Max 7)
  const relPos = ((r2 - r1 + 12) % 12) + 1; // 1..12
  const bhakootIsGood =
    relPos === 1 ||
    relPos === 7 ||
    relPos === 3 ||
    relPos === 11 ||
    relPos === 4 ||
    relPos === 10;
  const bhakootScore = bhakootIsGood ? 7 : 0;

  let bhakootPairLabel = 'समान राशि (१-१)';
  if (relPos === 7) bhakootPairLabel = 'समसप्तक (१-७)';
  else if (relPos === 3 || relPos === 11) bhakootPairLabel = 'तृतीय-एकादश (३-११)';
  else if (relPos === 4 || relPos === 10) bhakootPairLabel = 'चतुर्थ-दशम (४-१०)';
  else if (relPos === 2 || relPos === 12) bhakootPairLabel = 'द्विर्द्वादश (२-१२)';
  else if (relPos === 5 || relPos === 9) bhakootPairLabel = 'नवपंचम (५-९)';
  else if (relPos === 6 || relPos === 8) bhakootPairLabel = 'षडाष्टक (६-८)';

  const bhakootSameLord = lord1 === lord2;
  const bhakootFriendLord = maitriRes.score >= 4;
  const bhakootParihar = !bhakootIsGood && (bhakootSameLord || bhakootFriendLord);
  const bhakootStatus: KootaStatus = bhakootIsGood
    ? 'uttam'
    : bhakootParihar
    ? 'parihar'
    : 'dosh';

  const bhakootItem: AshtakootaItem = {
    id: 'bhakoot',
    order: 7,
    nameHi: 'भकूट कूट',
    domainHi: 'पारिवारिक समृद्धि, भावनात्मक स्थिरता एवं वंश-वृद्धि',
    person1ValueHi: `${RASHI_NAMES_HI[r1]} राशि`,
    person2ValueHi: `${RASHI_NAMES_HI[r2]} राशि (${bhakootPairLabel})`,
    obtained: bhakootScore,
    maxPoints: 7,
    status: bhakootStatus,
    statusLabelHi: bhakootIsGood
      ? 'उत्तम'
      : bhakootParihar
      ? 'भकूट दोष (परिहार)'
      : 'भकूट दोष',
    explanationHi: bhakootIsGood
      ? `${RASHI_NAMES_HI[r1]} व ${RASHI_NAMES_HI[r2]} के बीच ${bhakootPairLabel} का अत्यंत शुभ संयोग है। यह गृहस्थ सुख, आर्थिक उन्नति और स्थायी प्रेम का आधार बनता है।`
      : `${RASHI_NAMES_HI[r1]} एवं ${RASHI_NAMES_HI[r2]} के बीच ${bhakootPairLabel} संबंध बनने से भकूट दोष उपस्थित है, जिसमें आर्थिक नियोजन और भावनात्मक धैर्य पर विशेष ध्यान देना चाहिए।`,
    pariharNoteHi: bhakootParihar
      ? bhakootSameLord
        ? `शास्त्रोक्त परिहार: दोनों चन्द्र राशियों का स्वामी ग्रह एक ही (${LORD_NAMES_HI[lord1]}) होने के कारण भकूट दोष स्वतः निष्क्रिय (परिहार) माना जाता है।`
        : `शास्त्रोक्त परिहार: दोनों राशि स्वामियों (${LORD_NAMES_HI[lord1]} व ${LORD_NAMES_HI[lord2]}) में स्वाभाविक मित्रता (ग्रह मैत्री ${maitriRes.score}/5) होने से भकूट दोष का प्रभाव शांत हो जाता है।`
      : null,
  };

  // 8. NADI KOOTA (Max 8)
  const nadi1Idx = NAKSHATRA_TO_NADI_IDX[n1];
  const nadi2Idx = NAKSHATRA_TO_NADI_IDX[n2];
  const nadi1Hi = NADI_NAMES_HI[nadi1Idx];
  const nadi2Hi = NADI_NAMES_HI[nadi2Idx];
  const nadiDifferent = nadi1Idx !== nadi2Idx;
  const nadiScore = nadiDifferent ? 8 : 0;

  let nadiPariharNote: string | null = null;
  if (!nadiDifferent) {
    if (r1 === r2 && n1 !== n2) {
      nadiPariharNote =
        'शास्त्रोक्त परिहार: दोनों की चन्द्र राशि समान है किंतु जन्म नक्षत्र भिन्न हैं, अतः अनेक वैदिक परंपराओं में नाड़ी दोष का परिहार माना जाता है।';
    } else if (n1 === n2 && r1 !== r2) {
      nadiPariharNote =
        'शास्त्रोक्त परिहार: जन्म नक्षत्र समान होने पर भी दोनों की चन्द्र राशियाँ भिन्न हैं, जिससे नाड़ी दोष का प्रभाव शांत माना जाता है।';
    } else if (n1 === n2 && r1 === r2 && pada1 !== pada2) {
      nadiPariharNote =
        'आंशिक परिहार संकेत: समान राशि व नक्षत्र होने के बावजूद चरण (पद) भिन्न हैं; फिर भी अनुभवी ज्योतिषी से विस्तृत परामर्श लेना उचित है।';
    }
  }

  const nadiStatus: KootaStatus = nadiDifferent
    ? 'uttam'
    : nadiPariharNote
    ? 'parihar'
    : 'dosh';

  const nadiItem: AshtakootaItem = {
    id: 'nadi',
    order: 8,
    nameHi: 'नाड़ी कूट',
    domainHi: 'शारीरिक प्रकृति (वात-पित्त-कफ), स्वास्थ्य एवं संतान सुख',
    person1ValueHi: nadi1Hi,
    person2ValueHi: nadi2Hi,
    obtained: nadiScore,
    maxPoints: 8,
    status: nadiStatus,
    statusLabelHi: nadiDifferent
      ? 'उत्तम'
      : nadiPariharNote
      ? 'नाड़ी दोष (परिहार)'
      : 'नाड़ी दोष',
    explanationHi: nadiDifferent
      ? `दोनों की नाड़ियाँ भिन्न (${nadi1Hi} एवं ${nadi2Hi}) हैं। यह अष्टकूट का सर्वाधिक महत्वपूर्ण ८ अंक का संयोग है, जो उत्तम स्वास्थ्य, जैविक संतुलन और संतान सुख का द्योतक है।`
      : `दोनों की नाड़ी एक ही (${nadi1Hi}) होने से नाड़ी दोष बन रहा है। शास्त्रीय दृष्टि से समान नाड़ी होने पर स्वास्थ्य व संतान विषय में विशेष परीक्षण व महामृत्युंजय/नाड़ी शांति परामर्श उपयोगी माना जाता है।`,
    pariharNoteHi: nadiPariharNote,
  };

  const kootas: AshtakootaItem[] = [
    varnaItem,
    vashyaItem,
    taraItem,
    yoniItem,
    grahaMaitriItem,
    ganaItem,
    bhakootItem,
    nadiItem,
  ];

  const totalObtained =
    Math.round(kootas.reduce((sum, item) => sum + item.obtained, 0) * 10) / 10;
  const percentage = Math.round((totalObtained / 36) * 100);

  // Manglik comparison (with BPHS Bhava-Rashi / Jupiter Bhanga evaluation)
  const p1ManglikEval = evaluateManglikExceptions(person1);
  const p2ManglikEval = evaluateManglikExceptions(person2);
  const p1Manglik = person1.manglik.present;
  const p2Manglik = person2.manglik.present;

  let manglikComparison: ManglikComparisonResult;
  if (!p1Manglik && !p2Manglik) {
    manglikComparison = {
      person1Manglik: false,
      person2Manglik: false,
      person1StatusHi: person1.manglik.statusLabelHi,
      person2StatusHi: person2.manglik.statusLabelHi,
      compatible: true,
      mitigatedByBhanga: false,
      verdictTitleHi: 'दोनों मंगल दोष से मुक्त (उत्तम)',
      explanationHi:
        'दोनों जन्म कुंडलियों में मंगल दोष उपस्थित नहीं है, अतः मंगल स्थिति दांपत्य शांति के लिए पूर्णतः अनुकूल है।',
    };
  } else if (p1Manglik && p2Manglik) {
    manglikComparison = {
      person1Manglik: true,
      person2Manglik: true,
      person1StatusHi: person1.manglik.statusLabelHi,
      person2StatusHi: person2.manglik.statusLabelHi,
      compatible: true,
      mitigatedByBhanga: p1ManglikEval.isCancelled || p2ManglikEval.isCancelled,
      verdictTitleHi: 'दोनों मांगलिक — परस्पर दोष संतुलन',
      explanationHi:
        'दोनों कुंडलियों में मंगल योग उपस्थित होने से शास्त्रीय मान्यता के अनुसार परस्पर मंगल दोष का संतुलन एवं परिहार हो जाता है।',
    };
  } else {
    const activeEval = p1Manglik ? p1ManglikEval : p2ManglikEval;
    const whoName = p1Manglik ? person1.name : person2.name;
    if (activeEval.isCancelled) {
      manglikComparison = {
        person1Manglik: p1Manglik,
        person2Manglik: p2Manglik,
        person1StatusHi: person1.manglik.statusLabelHi,
        person2StatusHi: person2.manglik.statusLabelHi,
        compatible: true,
        mitigatedByBhanga: true,
        verdictTitleHi: 'एक पक्ष आंशिक मांगलिक (शास्त्रीय भंग — स्वीकार्य)',
        explanationHi: `${whoName} की कुंडली में मंगल प्रभाव है, किंतु ${activeEval.cancellationReasonsHi.join(' एवं ')} के कारण शास्त्रीय मंगल भंग बनता है — अतः विवाह मिलान स्वीकार्य है।`,
      };
    } else {
      manglikComparison = {
        person1Manglik: p1Manglik,
        person2Manglik: p2Manglik,
        person1StatusHi: person1.manglik.statusLabelHi,
        person2StatusHi: person2.manglik.statusLabelHi,
        compatible: false,
        mitigatedByBhanga: false,
        verdictTitleHi: 'एक पक्ष मांगलिक — विस्तृत जाँच आवश्यक',
        explanationHi: `${whoName} की कुंडली में मंगल प्रभाव पाया गया है जबकि दूसरे पक्ष की कुंडली मंगल दोष से मुक्त है। विवाह निर्णय से पूर्व सप्तम भाव, बृहस्पति दृष्टि और मंगल परिहार की विस्तृत जाँच कराएँ।`,
      };
    }
  }

  // Extended Classical Kootas (Rajju, Vedha, Mahendra, Stree-Deergha) & D9 Cross-Synastry
  const rajjuInfo = (nakIdx: number): { partHi: string; dir: 'aroha' | 'avaroha' | 'peak' } => {
    const m = nakIdx % 9;
    if (m === 0) return { partHi: 'पाद रज्जु', dir: 'aroha' };
    if (m === 1) return { partHi: 'कटि रज्जु', dir: 'aroha' };
    if (m === 2) return { partHi: 'उदर रज्जु', dir: 'aroha' };
    if (m === 3) return { partHi: 'कंठ रज्जु', dir: 'aroha' };
    if (m === 4) return { partHi: 'शिरो रज्जु', dir: 'peak' };
    if (m === 5) return { partHi: 'कंठ रज्जु', dir: 'avaroha' };
    if (m === 6) return { partHi: 'उदर रज्जु', dir: 'avaroha' };
    if (m === 7) return { partHi: 'कटि रज्जु', dir: 'avaroha' };
    return { partHi: 'पाद रज्जु', dir: 'avaroha' };
  };
  const rj1 = rajjuInfo(n1);
  const rj2 = rajjuInfo(n2);
  const sameRajjuPart = rj1.partHi === rj2.partHi;
  const rajjuCompatible = !sameRajjuPart;

  const VEDHA_PAIRS: [number, number][] = [
    [0, 17], [1, 16], [2, 15], [3, 14], [4, 22], [4, 13], [13, 22],
    [5, 21], [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
  ];
  const hasVedha = VEDHA_PAIRS.some(
    ([a, b]) => (a === n1 && b === n2) || (a === n2 && b === n1)
  );

  // Distance from Bride (n2) to Groom (n1), 1..27
  const distBrideToGroom = ((n1 - n2 + 27) % 27) + 1;
  const MAHENDRA_SET = new Set([4, 7, 10, 13, 16, 19, 22, 25]);
  const mahendraGood = MAHENDRA_SET.has(distBrideToGroom);
  const streeDeerghaGood = distBrideToGroom >= 13;

  const extendedChecks: ExtendedKootaCheck[] = [
    {
      id: 'rajju',
      nameHi: 'रज्जु कूट (दीर्घायु व सुरक्षा)',
      compatible: rajjuCompatible,
      statusHi: rajjuCompatible
        ? 'उत्तम (रज्जु दोष नहीं)'
        : rj1.dir !== rj2.dir
        ? 'मध्यम (विपरीत आरोह-अवरोह)'
        : 'विचारणीय (समान रज्जु)',
      detailHi: rajjuCompatible
        ? `${person1.name} (${rj1.partHi}) एवं ${person2.name} (${rj2.partHi}) भिन्न रज्जु में हैं — आरोग्य व जीवन-सुरक्षा शुभ है।`
        : `दोनों ${rj1.partHi} में हैं; भिन्न दिशा/दशा व कुंडली के अष्टम-नवमांश बल से इसकी पुष्टि करें।`,
    },
    {
      id: 'vedha',
      nameHi: 'वेध कूट (बाधा परीक्षण)',
      compatible: !hasVedha,
      statusHi: !hasVedha ? 'शुभ (वेध रहित)' : 'नक्षत्र वेध उपस्थित',
      detailHi: !hasVedha
        ? `${moon1.nakshatraNameHi} व ${moon2.nakshatraNameHi} के मध्य कोई शास्त्रीय नक्षत्र वेध नहीं है।`
        : `${moon1.nakshatraNameHi} एवं ${moon2.nakshatraNameHi} परस्पर वेध युग्म बनाते हैं — ग्रह मैत्री व D9 बल देखना उपयोगी है।`,
    },
    {
      id: 'mahendra',
      nameHi: 'महेन्द्र कूट (वंश व समृद्धि)',
      compatible: mahendraGood,
      statusHi: mahendraGood ? 'शुभ महेन्द्र योग' : 'सामान्य',
      detailHi: mahendraGood
        ? `वधू से वर नक्षत्र अंतर ${distBrideToGroom} (शुभ महेन्द्र क्रम) संतति व पारिवारिक उन्नति को पुष्ट करता है।`
        : `नक्षत्र क्रम अंतर ${distBrideToGroom} है; अन्य कूटों व पंचम भाव से संतुलन देखा जाता है।`,
    },
    {
      id: 'stree-deergha',
      nameHi: 'स्त्री-दीर्घ कूट (सौहार्द व स्थायित्व)',
      compatible: streeDeerghaGood,
      statusHi: streeDeerghaGood ? 'उत्तम (१३+ अंतर)' : 'मध्यम',
      detailHi: streeDeerghaGood
        ? `वधू से वर का नक्षत्र अंतर ${distBrideToGroom} है, जो दीर्घकालिक पारिवारिक सुख व समृद्धि के लिए अनुकूल है।`
        : `नक्षत्र अंतर ${distBrideToGroom} (< १३) है; भकूट व ग्रह मैत्री अनुकूल होने पर यह सामान्य माना जाता है।`,
    },
  ];

  // D9 Navamsha Cross-Synastry
  const d9Lagna1 = person1.navamshaLagnaRashiIndex;
  const d9Lagna2 = person2.navamshaLagnaRashiIndex;
  const d9Lord1 = RASHI_TO_LORD_IDX[d9Lagna1];
  const d9Lord2 = RASHI_TO_LORD_IDX[d9Lagna2];
  const d9LordMaitri = computeGrahaMaitriScore(d9Lord1, d9Lord2);
  const d9RelPos = ((d9Lagna2 - d9Lagna1 + 12) % 12) + 1;
  const d9Venus1 = person1.planets.find((p) => p.key === 'venus');
  const d9Venus2 = person2.planets.find((p) => p.key === 'venus');
  const d9CrossMatch =
    (d9Venus1 && d9Venus1.navamshaRashiIndex === d9Lagna2) ||
    (d9Venus2 && d9Venus2.navamshaRashiIndex === d9Lagna1);

  let d9ScorePct = 62 + Math.round(d9LordMaitri.score * 4.5);
  if ([1, 5, 7, 9, 3, 11].includes(d9RelPos)) d9ScorePct += 8;
  else if ([6, 8, 12].includes(d9RelPos)) d9ScorePct -= 8;
  if (d9CrossMatch) d9ScorePct += 8;
  d9ScorePct = Math.max(42, Math.min(98, d9ScorePct));

  const d9SynastrySummary: D9SynastrySummary = {
    scorePct: d9ScorePct,
    person1D9LagnaHi: person1.navamshaLagnaRashiNameHi,
    person2D9LagnaHi: person2.navamshaLagnaRashiNameHi,
    relationLabelHi: d9LordMaitri.relLabelHi,
    summaryHi: `दोनों के नवांश (D9) लग्न (${person1.navamshaLagnaRashiNameHi} व ${person2.navamshaLagnaRashiNameHi}) स्वामियों में ${d9LordMaitri.relLabelHi} है (${d9RelPos}वाँ भाव संबंध)${d9CrossMatch ? ' तथा शुक्र-नवांश का पारस्परिक आत्मीय संयोग भी उपस्थित है।' : '।'}`,
  };

  // Overall verdict
  let verdictLevel: MilanVerdictLevel;
  let verdictTitleHi: string;
  let verdictSummaryHi: string;
  let guidanceHi: string;

  if (totalObtained >= 28) {
    verdictLevel = 'ati-uttam';
    verdictTitleHi = 'अति उत्तम कुंडली मिलान';
    verdictSummaryHi = `३६ में से ${totalObtained} गुणों का मिलान अत्यंत श्रेष्ठ है। मानसिक, भावनात्मक और पारिवारिक समृद्धि का प्रबल योग बन रहा है।`;
    guidanceHi =
      'अष्टकूट स्कोर अत्यंत शुभ है। यदि कोई आंशिक मंगल या नाड़ी संकेत हो तो केवल उसकी पुष्टि कर शुभ मुहूर्त में आगे बढ़ा जा सकता है।';
  } else if (totalObtained >= 22) {
    verdictLevel = 'uttam';
    verdictTitleHi = 'उत्तम एवं शुभ मिलान';
    verdictSummaryHi = `३६ में से ${totalObtained} गुण प्राप्त हुए हैं, जो सुखद, स्थायी और सहयोगी दांपत्य जीवन के लिए उत्तम माने जाते हैं।`;
    guidanceHi =
      'दोनों के बीच अधिकांश मुख्य कूट अनुकूल हैं। जिन १–२ क्षेत्रों में मध्यम अंक हैं, वहाँ आपसी समझ और संवाद से जीवन सहज रहेगा।';
  } else if (totalObtained >= 18) {
    verdictLevel = 'madhyam';
    verdictTitleHi = 'मध्यम / स्वीकार्य मिलान';
    verdictSummaryHi = `३६ में से ${totalObtained} गुण मिल रहे हैं, जो न्यूनतम शास्त्रीय सीमा (१८ गुण) के भीतर एक संतुलित व स्वीकार्य मिलान है।`;
    guidanceHi =
      'इस स्थिति में केवल गुण संख्या के साथ-साथ दोनों के सप्तम भाव, नवांश कुंडली (D9), दशा अवधि और मंगल स्थिति का भी अवलोकन करना हितकारी है।';
  } else {
    verdictLevel = 'vicharniya';
    verdictTitleHi = 'सामान्य से कम · विशेष विचारणीय';
    verdictSummaryHi = `३६ में से ${totalObtained} गुण प्राप्त हुए हैं जो पारंपरिक १८ गुणों की सीमा से कम हैं।`;
    guidanceHi =
      'केवल अष्टकूट के अतिरिक्त दोनों की संपूर्ण लग्न कुंडली, नवांश (D9) और ग्रह मैत्री का अनुभवी ज्योतिषी से विस्तृत मिलान कराना अनुशंसित है।';
  }

  // Strengths & Watch Points
  const strengthsHi: string[] = [];
  const watchPointsHi: string[] = [];

  for (const k of kootas) {
    if (k.status === 'uttam') {
      strengthsHi.push(`${k.nameHi} (${k.obtained}/${k.maxPoints}) — ${k.domainHi}`);
    } else if (k.status === 'dosh') {
      watchPointsHi.push(`${k.nameHi} (${k.obtained}/${k.maxPoints}) — ${k.statusLabelHi}`);
    } else if (k.status === 'parihar') {
      watchPointsHi.push(`${k.nameHi} (${k.obtained}/${k.maxPoints}) — परिहार उपलब्ध`);
    }
  }

  if (manglikComparison.compatible) {
    strengthsHi.push(`मंगल मिलान — ${manglikComparison.verdictTitleHi}`);
  } else {
    watchPointsHi.push(`मंगल मिलान — ${manglikComparison.verdictTitleHi}`);
  }

  return {
    person1,
    person2,
    kootas,
    totalObtained,
    maxTotal: 36,
    percentage,
    verdictLevel,
    verdictTitleHi,
    verdictSummaryHi,
    guidanceHi,
    manglikComparison,
    extendedChecks,
    d9SynastrySummary,
    strengthsHi,
    watchPointsHi,
    person1Meta: {
      varnaHi: varna1.nameHi,
      vashyaHi: vashya1Hi,
      yoniHi: yoni1Hi,
      ganaHi: gana1Hi,
      nadiHi: nadi1Hi,
      rashiLordHi: LORD_NAMES_HI[lord1],
    },
    person2Meta: {
      varnaHi: varna2.nameHi,
      vashyaHi: vashya2Hi,
      yoniHi: yoni2Hi,
      ganaHi: gana2Hi,
      nadiHi: nadi2Hi,
      rashiLordHi: LORD_NAMES_HI[lord2],
    },
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateAshtakootaMilan(
  ...args: Parameters<typeof calculateAshtakootaMilanCore>
): ReturnType<typeof calculateAshtakootaMilanCore> {
  return withPlain(attachMilanPlain, calculateAshtakootaMilanCore(...args));
}
