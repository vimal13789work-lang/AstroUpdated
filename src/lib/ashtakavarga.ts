import { KundaliData, PlanetKey, RASHI_NAMES_HI } from './vedicKundali';

export type AshtakavargaPlanetKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

export type ContributorKey = AshtakavargaPlanetKey | 'lagna';

export type HouseStrengthTier = 'strong' | 'balanced' | 'effort';

export const KAKSHA_LORD_ORDER: readonly ContributorKey[] = [
  'saturn',
  'jupiter',
  'mars',
  'sun',
  'venus',
  'mercury',
  'moon',
  'lagna',
] as const;

export const KAKSHA_LORD_NAMES_HI: Record<ContributorKey, string> = {
  saturn: 'शनि',
  jupiter: 'बृहस्पति',
  mars: 'मंगल',
  sun: 'सूर्य',
  venus: 'शुक्र',
  mercury: 'बुध',
  moon: 'चन्द्र',
  lagna: 'लग्न',
};

export interface PlanetBavRow {
  key: AshtakavargaPlanetKey;
  nameHi: string;
  symbol: string;
  totalBindus: number;
  /** Bindus indexed by house 0..11 (House 1 = index 0 ... House 12 = index 11) */
  bindusByHouse: number[];
  /** Raw bindus indexed by Rashi 0..11 (Mesha=0 .. Meena=11) */
  bindusByRashi: number[];
  /** Bindus per Rashi 0..11 after Trikona Shodhana */
  afterTrikonaByRashi: number[];
  /** Bindus per Rashi 0..11 after Ekadhipatya Shodhana */
  afterEkadhipatyaByRashi: number[];
  /** BPHS Rashi Pinda + Graha Pinda = Shodhya Pinda */
  rashiPinda: number;
  grahaPinda: number;
  shodhyaPinda: number;
  /** 12 signs x 8 Kakshas (each 3°45': Saturn..Lagna) -> true if Bindu contributed */
  kakshaPrastarakaByRashi: boolean[][];
  /** Highest scoring house numbers (1..12) for this planet */
  strongestHouses: number[];
}

export interface HouseSavSummary {
  houseNumber: number; // 1..12
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  titleHi: string;
  domainHi: string;
  savBindus: number;
  tier: HouseStrengthTier;
  tierLabelHi: string;
  outcomeHi: string;
  planetScores: {
    key: AshtakavargaPlanetKey;
    nameHi: string;
    symbol: string;
    bindus: number;
    supportLabelHi: string;
  }[];
  strongPlanetsHi: string[];
  weakPlanetsHi: string[];
}

export interface AshtakavargaReport {
  planetRows: PlanetBavRow[];
  houses: HouseSavSummary[];
  totalSavBindus: number; // Always 337 in Parashari Ashtakavarga
  totalShodhyaPinda: number;
  strongHouses: HouseSavSummary[]; // > 30
  balancedHouses: HouseSavSummary[]; // 25..29
  effortHouses: HouseSavSummary[]; // <= 24
  topThreeHouses: HouseSavSummary[];
  incomeVsExpenseHi: string;
  kendraAvg: number;
  trikonaAvg: number;
}

export interface KakshaTransitStatus {
  rashiIndex: number;
  rashiNameHi: string;
  degreeInSign: number;
  kakshaIndex: number; // 0..7
  kakshaLord: ContributorKey;
  kakshaLordHi: string;
  hasBindu: boolean;
  bavInSign: number;
  summaryHi: string;
}

const AV_PLANETS: {
  key: AshtakavargaPlanetKey;
  nameHi: string;
  symbol: string;
}[] = [
  { key: 'sun', nameHi: 'सूर्य', symbol: '☉' },
  { key: 'moon', nameHi: 'चन्द्र', symbol: '☽' },
  { key: 'mars', nameHi: 'मंगल', symbol: '♂' },
  { key: 'mercury', nameHi: 'बुध', symbol: '☿' },
  { key: 'jupiter', nameHi: 'बृहस्पति', symbol: '♃' },
  { key: 'venus', nameHi: 'शुक्र', symbol: '♀' },
  { key: 'saturn', nameHi: 'शनि', symbol: '♄' },
];

// ============================================================================
// BRIHAT PARASHARA HORA SHASTRA — CLASSICAL ASHTAKAVARGA BINDU TABLES (337)
// Offsets are 1-indexed houses from each contributor's Rashi (1..12)
// ============================================================================

export const PARASHARA_BAV_OFFSETS: Record<
  AshtakavargaPlanetKey,
  Record<ContributorKey, number[]>
> = {
  // Surya: 8+4+8+7+4+3+8+6 = 48
  sun: {
    sun: [1, 2, 4, 7, 8, 9, 10, 11],
    moon: [3, 6, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [3, 5, 6, 9, 10, 11, 12],
    jupiter: [5, 6, 9, 11],
    venus: [6, 7, 12],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [3, 4, 6, 10, 11, 12],
  },
  // Chandra: 6+7+6+8+7+7+4+4 = 49 (66.20-22 और 66.46-48, दोनों सूचियाँ एक)
  moon: {
    sun: [3, 6, 7, 8, 10, 11],
    moon: [1, 3, 6, 7, 9, 10, 11],
    mars: [2, 3, 5, 6, 10, 11],
    mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    jupiter: [1, 2, 4, 7, 8, 10, 11],
    venus: [3, 4, 5, 7, 9, 10, 11],
    saturn: [3, 5, 6, 11],
    lagna: [3, 6, 10, 11],
  },
  // Mangal: 5+3+7+4+4+4+7+5 = 39
  mars: {
    sun: [3, 5, 6, 10, 11],
    moon: [3, 6, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [3, 5, 6, 11],
    jupiter: [6, 10, 11, 12],
    venus: [6, 8, 11, 12],
    saturn: [1, 4, 7, 8, 9, 10, 11],
    lagna: [1, 3, 6, 10, 11],
  },
  // Budha: 5+6+8+8+4+8+8+7 = 54
  mercury: {
    sun: [5, 6, 9, 11, 12],
    moon: [2, 4, 6, 8, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    jupiter: [6, 8, 11, 12],
    venus: [1, 2, 3, 4, 5, 8, 9, 11],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  // Guru: 9+5+7+8+8+6+4+9 = 56
  jupiter: {
    sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    moon: [2, 5, 7, 9, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    venus: [2, 5, 6, 9, 10, 11],
    saturn: [3, 5, 6, 12],
    lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  // Shukra: 3+9+6+5+5+9+7+8 = 52
  venus: {
    sun: [8, 11, 12],
    moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    mars: [3, 4, 6, 9, 11, 12],
    mercury: [3, 5, 6, 9, 11],
    jupiter: [5, 8, 9, 10, 11],
    venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    saturn: [3, 4, 5, 8, 9, 10, 11],
    lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  // Shani: 7+3+6+6+4+3+4+6 = 39
  saturn: {
    sun: [1, 2, 4, 7, 8, 10, 11],
    moon: [3, 6, 11],
    mars: [3, 5, 6, 10, 11, 12],
    mercury: [6, 8, 9, 10, 11, 12],
    jupiter: [5, 6, 11, 12],
    venus: [6, 11, 12],
    saturn: [3, 5, 6, 11],
    lagna: [1, 3, 4, 6, 10, 11],
  },
};

const HOUSE_OUTCOME_COPY: Record<
  number,
  { strong: string; balanced: string; effort: string }
> = {
  1: {
    strong:
      'प्रथम भाव (लग्न) में उत्कृष्ट बिंदु हैं — यह सुदृढ़ आत्मबल, उत्तम स्वास्थ्य, प्रभावशाली व्यक्तित्व और जीवन में सहज नेतृत्व क्षमता प्रदान करता है।',
    balanced:
      'प्रथम भाव संतुलित बल में है — नियमित दिनचर्या और आत्मविश्वास से स्वास्थ्य व व्यक्तित्व निरंतर सुदृढ़ रहता है।',
    effort:
      'प्रथम भाव में बिंदु कम हैं — सेहत, ऊर्जा प्रबंधन और आत्म-अनुशासन पर सचेत ध्यान देने से उत्तम प्रगति प्राप्त होगी।',
  },
  2: {
    strong:
      'द्वितीय भाव प्रबल है — धन संचय, पारिवारिक सहयोग और मधुर वाणी से जीवन में आर्थिक स्थिरता सहज रूप से प्राप्त होती है।',
    balanced:
      'द्वितीय भाव संतुलित है — अनुशासित बचत और सौम्य संवाद से कुटुंब सुख एवं वित्तीय सुरक्षा बनी रहती है।',
    effort:
      'द्वितीय भाव में सावधानी उपयोगी है — वित्तीय नियोजन स्पष्ट रखें और संवाद में धैर्य अपनाकर पारिवारिक सामंजस्य बढ़ाएँ।',
  },
  3: {
    strong:
      'तृतीय भाव अत्यंत समर्थ है — साहस, रचनात्मक पहल, लेखन-संवाद और परिश्रम से आप कठिन लक्ष्यों को भी सफलतापूर्वक सिद्ध करते हैं।',
    balanced:
      'तृतीय भाव संतुलित सहयोग देता है — निरंतर अभ्यास और कौशल-विकास से कार्यों में क्रमिक सफलता मिलती है।',
    effort:
      'तृतीय भाव में बिंदु अल्प हैं — बड़े कदम उठाने से पूर्व स्पष्ट योजना बनाएँ और निरंतरता बनाए रखें।',
  },
  4: {
    strong:
      'चतुर्थ भाव में प्रबल ग्रह-बल है — गृह-संपत्ति, वाहन, मातृ सुख और आंतरिक मानसिक शांति के उत्तम योग बनते हैं।',
    balanced:
      'चतुर्थ भाव मध्यम से शुभ फल देता है — परिवार और घर के वातावरण को संतुलित रखने से स्थायी संतोष मिलता है।',
    effort:
      'चतुर्थ भाव में अतिरिक्त देखभाल लाभकारी है — मानसिक विश्राम, घरेलू शांति और अचल संपत्ति के निर्णयों में धैर्य रखें।',
  },
  5: {
    strong:
      'पंचम भाव अत्यंत उज्ज्वल है — तीव्र बुद्धि, उच्च शिक्षा, रचनात्मक प्रतिभा, विवेकपूर्ण निर्णय और संतान पक्ष से शुभ सहयोग प्राप्त होता है।',
    balanced:
      'पंचम भाव संतुलित है — स्वाध्याय और रचनात्मक रुचियों को नियमित समय देने से बौद्धिक उन्नति होती है।',
    effort:
      'पंचम भाव में बिंदु कम हैं — निवेश व जोखिमपूर्ण निर्णयों में अतिरिक्त विश्लेषण करें और एकाग्रता का अभ्यास बढ़ाएँ।',
  },
  6: {
    strong:
      'षष्ठ भाव में उच्च बिंदु हैं — यह प्रतिस्पर्धा में विजय, रोग-प्रतिरोधक क्षमता, सेवा क्षेत्र में सम्मान और चुनौतियों से उबरने की शक्ति देता है।',
    balanced:
      'षष्ठ भाव संतुलित है — व्यवस्थित कार्यशैली और स्वास्थ्य अनुशासन से दैनिक बाधाएँ आसानी से सुलझ जाती हैं।',
    effort:
      'षष्ठ भाव में कम बिंदु हैं — अनावश्यक विवादों से दूर रहना, ऋण-नियंत्रण और नियमित स्वास्थ्य जाँच विशेष लाभदायक है।',
  },
  7: {
    strong:
      'सप्तम भाव में श्रेष्ठ बल है — दांपत्य सौहार्द, भरोसेमंद व्यापारिक साझेदारी और जन-संपर्क से उल्लेखनीय उन्नति प्राप्त होती है।',
    balanced:
      'सप्तम भाव संतुलित सहयोग देता है — पारदर्शी संवाद और परस्पर सम्मान से संबंध व साझेदारी स्थिर रहती है।',
    effort:
      'सप्तम भाव में सजगता आवश्यक है — वैवाहिक व व्यावसायिक अनुबंधों में स्पष्ट संवाद और धैर्यपूर्ण समझौते को प्राथमिकता दें।',
  },
  8: {
    strong:
      'अष्टम भाव में उच्च बिंदु हैं — यह शोध, गूढ़ विद्या, दीर्घायु और अचानक आने वाले परिवर्तनों को सकारात्मक अवसर में बदलने की शक्ति देता है।',
    balanced:
      'अष्टम भाव संतुलित है — जीवन के बदलावों में धैर्य और आध्यात्मिक स्थिरता आपको सुरक्षित रखती है।',
    effort:
      'अष्टम भाव में बिंदु अल्प हैं — यह वास्तव में कई बार आकस्मिक बाधाओं को सीमित रखता है; फिर भी सुरक्षा व बीमा नियोजन सजग रखें।',
  },
  9: {
    strong:
      'नवम भाव अत्यंत शुभ है — प्रबल भाग्योदय, गुरु-पिता का आशीर्वाद, उच्च दर्शन और धर्मसम्मत कार्यों में सहज सफलता प्राप्त होती है।',
    balanced:
      'नवम भाव संतुलित फल देता है — नैतिक मूल्यों और निरंतर सीखने से समय के साथ भाग्य का सहयोग बढ़ता है।',
    effort:
      'नवम भाव में बिंदु कम हैं — भाग्य के भरोसे रहने के बजाय ठोस कर्मयोग और अनुभवी मार्गदर्शन का आश्रय लेना श्रेष्ठ रहेगा।',
  },
  10: {
    strong:
      'दशम भाव (कर्म स्थान) अत्यंत सबल है — करियर में उल्लेखनीय उत्थान, सामाजिक प्रतिष्ठा, प्रशासनिक दक्षता और स्थायी सफलता का प्रबल योग है।',
    balanced:
      'दशम भाव स्थिर सहयोग देता है — कर्मठता और समय-प्रबंधन से कार्यक्षेत्र में विश्वसनीय प्रगति बनी रहती है।',
    effort:
      'दशम भाव में बिंदु कम हैं — कार्यक्षेत्र में दीर्घकालिक रणनीति, कौशल उन्नयन और धैर्यपूर्ण प्रयास से सुदृढ़ स्थान बनता है।',
  },
  11: {
    strong:
      'एकादश भाव (लाभ स्थान) में उत्कृष्ट बल है — आय के विविध स्रोत, इच्छाओं की पूर्ति, प्रभावशाली मित्र-मंडली और वित्तीय वृद्धि के श्रेष्ठ योग हैं।',
    balanced:
      'एकादश भाव संतुलित लाभ देता है — नियमित प्रयास और सार्थक नेटवर्किंग से आय में निरंतरता बनी रहती है।',
    effort:
      'एकादश भाव में बिंदु अल्प हैं — लाभ के अवसरों को भुनाने हेतु लक्ष्य केंद्रित रखें और अनावश्यक व्यय पर नियंत्रण रखें।',
  },
  12: {
    strong:
      'द्वादश भाव में अधिक बिंदु हैं — विदेश संपर्क, उच्च आध्यात्मिक चिंतन व परोपकार में उन्नति होती है, परंतु आय-व्यय के संतुलन पर सजग दृष्टि रखें।',
    balanced:
      'द्वादश भाव संतुलित है — उचित बचत, शांत निद्रा और सार्थक व्यय से जीवन में सामंजस्य बना रहता है।',
    effort:
      'द्वादश भाव में कम बिंदु अष्टकवर्ग शास्त्र में प्रायः शुभ माने जाते हैं क्योंकि यह अनावश्यक व्यय और हानि को नियंत्रित रखते हैं।',
  },
};

function getHouseTier(sav: number): { tier: HouseStrengthTier; labelHi: string } {
  // पाराशर 72.3-6: 30 से ज़्यादा शुभ, 25 से 30 मध्यम, 25 से कम कमज़ोर
  if (sav > 30) return { tier: 'strong', labelHi: 'अति सबल' };
  if (sav >= 25) return { tier: 'balanced', labelHi: 'संतुलित' };
  return { tier: 'effort', labelHi: 'श्रमसाध्य' };
}

function getPlanetSupportLabel(bindus: number): string {
  if (bindus >= 5) return 'प्रबल शुभ';
  if (bindus === 4) return 'संतुलित';
  return 'न्यून बल';
}

// BPHS Rashi Mula Guna (Mesha=0 .. Meena=11) & Graha Guna multipliers for Shodhya Pinda
const RASHI_MULA_GUNA: readonly number[] = [7, 10, 8, 4, 10, 6, 7, 8, 9, 5, 11, 12];
const GRAHA_GUNA_MULTIPLIER: Record<AshtakavargaPlanetKey, number> = {
  sun: 5,
  moon: 5,
  mars: 8,
  mercury: 5,
  jupiter: 10,
  venus: 7,
  saturn: 5,
};
const TRIKONA_GROUPS: readonly [number, number, number][] = [
  [0, 4, 8],
  [1, 5, 9],
  [2, 6, 10],
  [3, 7, 11],
];
const DUAL_LORD_SIGN_PAIRS: readonly [number, number][] = [
  [0, 7],  // Mars: Aries & Scorpio
  [1, 6],  // Venus: Taurus & Libra
  [2, 5],  // Mercury: Gemini & Virgo
  [8, 11], // Jupiter: Sagittarius & Pisces
  [9, 10], // Saturn: Capricorn & Aquarius
];

function applyTrikonaShodhana(raw: number[]): number[] {
  const reduced = [...raw];
  for (const [a, b, c] of TRIKONA_GROUPS) {
    const va = reduced[a];
    const vb = reduced[b];
    const vc = reduced[c];
    if (va === 0 || vb === 0 || vc === 0) continue;
    const minVal = Math.min(va, vb, vc);
    reduced[a] = va - minVal;
    reduced[b] = vb - minVal;
    reduced[c] = vc - minVal;
  }
  return reduced;
}

function applyEkadhipatyaShodhana(
  afterTrikona: number[],
  planetsInSign: boolean[]
): number[] {
  const reduced = [...afterTrikona];
  for (const [s1, s2] of DUAL_LORD_SIGN_PAIRS) {
    const occ1 = planetsInSign[s1];
    const occ2 = planetsInSign[s2];
    const v1 = reduced[s1];
    const v2 = reduced[s2];
    if (v1 === 0 && v2 === 0) continue;

    if (!occ1 && !occ2) {
      // 68.1-5: बराबर हों तो दोनों शून्य; एक शून्य हो तो शोधन नहीं; अलग हों तो दोनों को छोटी संख्या
      if (v1 === 0 || v2 === 0) continue;
      const m = v1 === v2 ? 0 : Math.min(v1, v2);
      reduced[s1] = m;
      reduced[s2] = m;
    } else if (occ1 && !occ2) {
      reduced[s2] = v2 < v1 ? 0 : v2 - v1;
    } else if (!occ1 && occ2) {
      reduced[s1] = v1 < v2 ? 0 : v1 - v2;
    }
  }
  return reduced;
}

export function calculateAshtakavarga(kundali: KundaliData): AshtakavargaReport {
  // Map contributor Rashi indices (0..11)
  const contributorRashi: Record<ContributorKey, number> = {
    sun: 0,
    moon: 0,
    mars: 0,
    mercury: 0,
    jupiter: 0,
    venus: 0,
    saturn: 0,
    lagna: kundali.lagnaRashiIndex,
  };

  const occupiedByGraha: boolean[] = new Array<boolean>(12).fill(false);
  const planetRashiLists: Partial<Record<AshtakavargaPlanetKey, number>> = {};

  for (const p of kundali.planets) {
    if (p.key !== 'rahu' && p.key !== 'ketu') {
      const k = p.key as AshtakavargaPlanetKey;
      contributorRashi[k] = p.rashiIndex;
      occupiedByGraha[p.rashiIndex] = true;
      planetRashiLists[k] = p.rashiIndex;
    }
  }

  const lagnaIdx = kundali.lagnaRashiIndex;

  // Compute Bhinnashtakavarga (BAV), 8-Kaksha Prastaraka, Trikona/Ekadhipatya Shodhana & Shodhya Pinda
  const planetRows: PlanetBavRow[] = AV_PLANETS.map((planet) => {
    const bindusByRashi = new Array<number>(12).fill(0);
    const kakshaPrastarakaByRashi: boolean[][] = Array.from({ length: 12 }, () =>
      new Array<boolean>(8).fill(false)
    );
    const rules = PARASHARA_BAV_OFFSETS[planet.key];

    KAKSHA_LORD_ORDER.forEach((contribKey, kakshaIdx) => {
      const baseRashi = contributorRashi[contribKey];
      const offsets = rules[contribKey];
      for (const offset of offsets) {
        const targetRashi = (baseRashi + offset - 1) % 12;
        bindusByRashi[targetRashi] += 1;
        kakshaPrastarakaByRashi[targetRashi][kakshaIdx] = true;
      }
    });

    const afterTrikonaByRashi = applyTrikonaShodhana(bindusByRashi);
    const afterEkadhipatyaByRashi = applyEkadhipatyaShodhana(
      afterTrikonaByRashi,
      occupiedByGraha
    );

    let rashiPinda = 0;
    for (let r = 0; r < 12; r++) {
      rashiPinda += afterEkadhipatyaByRashi[r] * RASHI_MULA_GUNA[r];
    }
    let grahaPinda = 0;
    for (const avP of AV_PLANETS) {
      const occRashi = planetRashiLists[avP.key];
      if (occRashi !== undefined) {
        grahaPinda += afterEkadhipatyaByRashi[occRashi] * GRAHA_GUNA_MULTIPLIER[avP.key];
      }
    }
    const shodhyaPinda = rashiPinda + grahaPinda;

    // Reorder by House 1..12 relative to Lagna
    const bindusByHouse: number[] = [];
    for (let h = 0; h < 12; h++) {
      const rashiIdx = (lagnaIdx + h) % 12;
      bindusByHouse.push(bindusByRashi[rashiIdx]);
    }

    const maxVal = Math.max(...bindusByHouse);
    const strongestHouses = bindusByHouse
      .map((val, idx) => (val === maxVal ? idx + 1 : -1))
      .filter((h) => h > 0);

    const totalBindus = bindusByHouse.reduce((a, b) => a + b, 0);

    return {
      key: planet.key,
      nameHi: planet.nameHi,
      symbol: planet.symbol,
      totalBindus,
      bindusByHouse,
      bindusByRashi,
      afterTrikonaByRashi,
      afterEkadhipatyaByRashi,
      rashiPinda,
      grahaPinda,
      shodhyaPinda,
      kakshaPrastarakaByRashi,
      strongestHouses,
    };
  });

  // Compute Sarvashtakavarga (SAV) for each of the 12 Houses
  const houses: HouseSavSummary[] = kundali.houses.map((houseInfo, idx) => {
    const houseNumber = idx + 1;
    const planetScores = planetRows.map((row) => {
      const bindus = row.bindusByHouse[idx];
      return {
        key: row.key,
        nameHi: row.nameHi,
        symbol: row.symbol,
        bindus,
        supportLabelHi: getPlanetSupportLabel(bindus),
      };
    });

    const savBindus = planetScores.reduce((sum, ps) => sum + ps.bindus, 0);
    const { tier, labelHi } = getHouseTier(savBindus);
    const copy = HOUSE_OUTCOME_COPY[houseNumber];
    const outcomeHi =
      tier === 'strong'
        ? copy.strong
        : tier === 'balanced'
        ? copy.balanced
        : copy.effort;

    const strongPlanetsHi = planetScores
      .filter((ps) => ps.bindus >= 5)
      .map((ps) => `${ps.nameHi} (${ps.bindus})`);
    const weakPlanetsHi = planetScores
      .filter((ps) => ps.bindus <= 2)
      .map((ps) => `${ps.nameHi} (${ps.bindus})`);

    return {
      houseNumber,
      rashiIndex: houseInfo.rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[houseInfo.rashiIndex],
      titleHi: houseInfo.titleHi,
      domainHi: houseInfo.domainHi,
      savBindus,
      tier,
      tierLabelHi: labelHi,
      outcomeHi,
      planetScores,
      strongPlanetsHi,
      weakPlanetsHi,
    };
  });

  const totalSavBindus = houses.reduce((sum, h) => sum + h.savBindus, 0);
  const totalShodhyaPinda = planetRows.reduce((sum, row) => sum + row.shodhyaPinda, 0);
  const strongHouses = houses.filter((h) => h.tier === 'strong');
  const balancedHouses = houses.filter((h) => h.tier === 'balanced');
  const effortHouses = houses.filter((h) => h.tier === 'effort');

  const topThreeHouses = [...houses]
    .sort((a, b) => b.savBindus - a.savBindus || a.houseNumber - b.houseNumber)
    .slice(0, 3);

  // Classical Income (11th) vs Expense (12th) wealth balance indicator
  const h11 = houses[10].savBindus;
  const h12 = houses[11].savBindus;
  let incomeVsExpenseHi = '';
  if (h11 > h12) {
    incomeVsExpenseHi = `लाभ भाव (${h11} बिंदु) व्यय भाव (${h12} बिंदु) से अधिक सबल है — यह शास्त्रीय दृष्टि से सुदृढ़ धन संचय और सकारात्मक आर्थिक प्रवाह का शुभ संकेत है।`;
  } else if (h11 === h12) {
    incomeVsExpenseHi = `लाभ भाव (${h11} बिंदु) और व्यय भाव (${h12} बिंदु) समान हैं — आय व व्यय में संतुलन बना रहेगा; नियमित बचत योजना लाभदायक रहेगी।`;
  } else {
    incomeVsExpenseHi = `व्यय भाव (${h12} बिंदु) लाभ भाव (${h11} बिंदु) से अधिक है — निवेश, यात्रा या विस्तार कार्यों में बजट अनुशासन बनाए रखना आर्थिक स्थिरता के लिए उपयोगी रहेगा।`;
  }

  // Kendra (1,4,7,10) & Trikona (1,5,9) averages
  const kendraAvg =
    Math.round(
      ((houses[0].savBindus +
        houses[3].savBindus +
        houses[6].savBindus +
        houses[9].savBindus) /
        4) *
        10
    ) / 10;
  const trikonaAvg =
    Math.round(
      ((houses[0].savBindus + houses[4].savBindus + houses[8].savBindus) / 3) * 10
    ) / 10;

  return {
    planetRows,
    houses,
    totalSavBindus,
    totalShodhyaPinda,
    strongHouses,
    balancedHouses,
    effortHouses,
    topThreeHouses,
    incomeVsExpenseHi,
    kendraAvg,
    trikonaAvg,
  };
}

/**
 * Resolve BPHS 3°45' Kaksha Prastaraka Transit Strength for any transiting planet longitude.
 */
export function getKakshaTransitStatus(
  report: AshtakavargaReport,
  planetKey: AshtakavargaPlanetKey,
  transitSiderealLon: number
): KakshaTransitStatus {
  const norm = ((transitSiderealLon % 360) + 360) % 360;
  const rashiIndex = Math.floor(norm / 30) % 12;
  const degreeInSign = norm - rashiIndex * 30;
  const kakshaIndex = Math.min(7, Math.floor(degreeInSign / 3.75));
  const kakshaLord = KAKSHA_LORD_ORDER[kakshaIndex];
  const kakshaLordHi = KAKSHA_LORD_NAMES_HI[kakshaLord];
  const row = report.planetRows.find((r) => r.key === planetKey) ?? report.planetRows[0];
  const bavInSign = row.bindusByRashi[rashiIndex] ?? 4;
  const hasBindu = Boolean(row.kakshaPrastarakaByRashi[rashiIndex]?.[kakshaIndex]);

  return {
    rashiIndex,
    rashiNameHi: RASHI_NAMES_HI[rashiIndex],
    degreeInSign: Number(degreeInSign.toFixed(2)),
    kakshaIndex,
    kakshaLord,
    kakshaLordHi,
    hasBindu,
    bavInSign,
    summaryHi: hasBindu
      ? `${row.nameHi} का ${RASHI_NAMES_HI[rashiIndex]} में ${kakshaLordHi} कक्षा (${kakshaIndex + 1}/8) गोचर बिंदु-संपन्न व शुभ फलदायी है (BAV ${bavInSign}/8)।`
      : `${row.nameHi} का ${RASHI_NAMES_HI[rashiIndex]} में ${kakshaLordHi} कक्षा (${kakshaIndex + 1}/8) गोचर शून्य-कक्षा में है — इस चरण में धैर्य व मध्यम गति उत्तम रहेगी (BAV ${bavInSign}/8)।`,
  };
}

// ============================================================================
// MOON SIGN (CHANDRA LAGNA) SARVASHTAKAVARGA INTERPRETATION & AUSPICIOUS ACTIVITIES
// ============================================================================

export interface ChandraHouseSavProfile {
  chandraHouseNumber: number; // 1..12 counted from user's Moon sign
  lagnaHouseNumber: number; // 1..12 counted from Lagna
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  domainTitleHi: string;
  savBindus: number;
  moonBavBindus: number; // Moon's own Bhinnashtakavarga score (0..8) in this sign
  deltaFromIdeal: number; // savBindus - 28
  tier: HouseStrengthTier;
  tierLabelHi: string;
  interpretationHi: string;
  auspiciousActivitiesHi: string[];
  cautionOrFocusHi: string;
}

export interface MoonSignAshtakavargaAnalysis {
  moonRashiIndex: number;
  moonRashiNameHi: string;
  moonHouseFromLagna: number;
  moonNakshatraHi: string;
  moonSignProfile: ChandraHouseSavProfile; // chandraHouseNumber === 1
  chandraHouses: ChandraHouseSavProfile[]; // 1..12 from Moon sign
  topAuspiciousHouses: ChandraHouseSavProfile[]; // Top 3 highest SAV houses from Moon sign
  chandraKendraAvg: number;
  chandraTrikonaAvg: number;
  overallMoonSummaryHi: string;
}

interface ChandraHouseActivitySpec {
  domainTitleHi: string;
  strongInterpretationHi: string;
  balancedInterpretationHi: string;
  effortInterpretationHi: string;
  strongActivitiesHi: string[];
  balancedActivitiesHi: string[];
  effortActivitiesHi: string[];
  strongFocusHi: string;
  balancedFocusHi: string;
  effortFocusHi: string;
}

const CHANDRA_HOUSE_ACTIVITY_SPECS: Record<number, ChandraHouseActivitySpec> = {
  1: {
    domainTitleHi: 'चन्द्र लग्न · मन, संकल्प व आत्मबल',
    strongInterpretationHi:
      'आपकी जन्म राशि (चन्द्र लग्न) में प्रबल सर्वाष्टकवर्ग बिंदु हैं — मानसिक स्पष्टता, आत्मविश्वास और नए शुभ संकल्पों की सिद्धि सहज रूप से प्राप्त होती है।',
    balancedInterpretationHi:
      'आपकी जन्म राशि संतुलित सर्वाष्टकवर्ग बल में है — शांत चित्त, नियमित दिनचर्या और विचारपूर्वक लिए गए व्यक्तिगत निर्णय निरंतर शुभ फल देते हैं।',
    effortInterpretationHi:
      'आपकी जन्म राशि में सर्वाष्टकवर्ग बिंदु मानक २८ से कम हैं — बड़े व्यक्तिगत परिवर्तन से पहले ध्यान, गुरु-परामर्श और शुभ मुहूर्त का सहारा लेना विशेष लाभकारी है।',
    strongActivitiesHi: [
      'नए संकल्प, व्यक्तिगत पहल और नेतृत्व से जुड़े शुभ कार्य प्रारंभ करें',
      'प्रातःकालीन संकल्प-पूजा, सूर्य अर्घ्य एवं महत्वपूर्ण आत्म-निर्णय लें',
      'स्वास्थ्य सुधार, योग-साधना व नई सकारात्मक दिनचर्या की शुरुआत करें',
      'सार्वजनिक प्रस्तुति, साक्षात्कार या आत्मविश्वास-प्रधान कार्य संपन्न करें',
    ],
    balancedActivitiesHi: [
      'दैनिक ध्यान, प्राणायाम और संतुलित स्वास्थ्य दिनचर्या को सुदृढ़ करें',
      'व्यक्तिगत लक्ष्यों की लिखित योजना बनाकर चरणबद्ध शुरुआत करें',
      'सौम्य संवाद, स्वाध्याय और शांत चिंतन से जुड़े कार्य करें',
      'अभिजित मुहूर्त में व्यक्तिगत निर्णय अंतिम रूप दें',
    ],
    effortActivitiesHi: [
      'भगवान शिव या चन्द्र-शांति हेतु सात्त्विक जल-अर्पण और १० मिनट मौन ध्यान करें',
      'शारीरिक विश्राम, हल्का प्राणायाम और तनाव-मुक्त दिनचर्या अपनाएँ',
      'आवेगपूर्ण निर्णयों के बजाय किसी विश्वसनीय मार्गदर्शक से परामर्श लें',
      'लंबित व्यक्तिगत कार्यों को शांत गति से पूर्ण करना प्राथमिकता बनाएँ',
    ],
    strongFocusHi: 'प्रबल मानसिक तेज है — प्रमुख शुभ कार्यों का शुभारंभ आत्मविश्वास से करें।',
    balancedFocusHi: 'नियमितता और शांत मनोभाव से सभी व्यक्तिगत प्रयास स्थिर सफलता देंगे।',
    effortFocusHi: 'जल्दबाज़ी से बचें और शुभ मुहूर्त व मानसिक शांति को प्राथमिकता दें।',
  },
  2: {
    domainTitleHi: 'धन, वाणी व कुटुम्ब सुख',
    strongInterpretationHi:
      'चन्द्र से द्वितीय भाव में उच्च सर्वाष्टकवर्ग बल है — धन-संचय, पारिवारिक उत्सव और मधुर वाणी से लाभ के श्रेष्ठ अवसर बनते हैं।',
    balancedInterpretationHi:
      'चन्द्र से द्वितीय भाव संतुलित है — सुनियोजित बचत, पारिवारिक संवाद और नियमित आर्थिक प्रबंधन से स्थिरता बनी रहती है।',
    effortInterpretationHi:
      'चन्द्र से द्वितीय भाव में बिंदु कम हैं — आर्थिक लेन-देन, बजट समीक्षा और पारिवारिक बातचीत में धैर्य व स्पष्टता रखना श्रेयस्कर है।',
    strongActivitiesHi: [
      'दीर्घकालिक बचत, स्वर्ण/स्थायी निधि निवेश व वित्तीय योजना की शुरुआत करें',
      'पारिवारिक मिलन, भोज, नामकरण या कुटुम्ब-संगोष्ठी जैसे मांगलिक कार्य करें',
      'व्यापारिक बातचीत, समझौता-वार्ता और वाणी-प्रधान प्रस्तुतियाँ दें',
      'गायन, मंत्रोच्चारण, भाषा-अभ्यास और सात्त्विक अन्न-दान करें',
    ],
    balancedActivitiesHi: [
      'मासिक बजट, बचत लक्ष्य और पारिवारिक खातों की व्यवस्थित समीक्षा करें',
      'परिवार के वरिष्ठ सदस्यों के साथ शांत संवाद व भोजन-संस्कार करें',
      'सात्त्विक आहार और वाणी-संयम से जुड़े अनुशासन का अभ्यास करें',
    ],
    effortActivitiesHi: [
      'बड़े जोखिमपूर्ण निवेश टालकर सुरक्षित बचत और हिसाब-किताब सुव्यवस्थित करें',
      'अन्नदान या गौ-सेवा जैसे शांत सात्त्विक उपाय करें',
      'संवाद में कोमलता रखें और वित्तीय दस्तावेज़ दो बार जाँचें',
    ],
    strongFocusHi: 'वित्तीय पहल और पारिवारिक सौहार्द के लिए उत्कृष्ट बल प्राप्त है।',
    balancedFocusHi: 'अनुशासित बचत और सौम्य वाणी आर्थिक स्थिरता को सुदृढ़ बनाएगी।',
    effortFocusHi: 'अनावश्यक व्यय व कटु वाणी से बचकर सुरक्षित वित्तीय कदम चुनें।',
  },
  3: {
    domainTitleHi: 'पराक्रम, कौशल व संवाद',
    strongInterpretationHi:
      'चन्द्र से तृतीय भाव अत्यंत सबल है — साहसिक पहल, लेखन-संवाद, कौशल विकास और छोटी शुभ यात्राओं में शीघ्र सफलता मिलती है।',
    balancedInterpretationHi:
      'चन्द्र से तृतीय भाव संतुलित सहयोग दे रहा है — सतत अभ्यास, रचनात्मक संवाद और छोटे लक्ष्य तय करने से प्रगति होती है।',
    effortInterpretationHi:
      'चन्द्र से तृतीय भाव में बिंदु कम हैं — बड़ी यात्रा या साहसिक बदलाव के बजाय कौशल-अभ्यास और शांत तैयारी करना अधिक लाभकारी है।',
    strongActivitiesHi: [
      'नए प्रोजेक्ट, लेखन, प्रकाशन या संवाद-केंद्रित पहल का शुभारंभ करें',
      'लघु व्यावसायिक यात्रा, संपर्क-विस्तार और भाई-बहनों से सहयोग कार्य करें',
      'नए तकनीकी या कलात्मक कौशल के प्रशिक्षण में नामांकन करें',
      'प्रतियोगी प्रयास, पिच प्रस्तुति और साहसिक कार्य-निर्णय लें',
    ],
    balancedActivitiesHi: [
      'नियमित लेखन, अध्ययन-नोट्स और संवाद कौशल का अभ्यास करें',
      'मित्रों व सहकर्मियों के साथ पूर्व-नियोजित बैठकें पूर्ण करें',
      'अधूरे छोटे कार्यों को क्रमबद्ध ढंग से समाप्त करें',
    ],
    effortActivitiesHi: [
      'बड़ी पहल से पहले स्पष्ट कार्य-योजना और चरणबद्ध तैयारी करें',
      'प्रातः प्राणायाम व हल्के व्यायाम से उत्साह और आत्मबल बढ़ाएँ',
      'अनावश्यक भागदौड़ टालकर एक मुख्य कौशल पर शांत अभ्यास करें',
    ],
    strongFocusHi: 'पराक्रम व अभिव्यक्ति अत्यंत प्रबल है — पहल करने का श्रेष्ठ अवसर है।',
    balancedFocusHi: 'निरंतर प्रयास और स्पष्ट संवाद से कार्यों में गति बनी रहेगी।',
    effortFocusHi: 'छोटे, निश्चित कदम चुनें और ऊर्जा को बिखरने से बचाएँ।',
  },
  4: {
    domainTitleHi: 'गृह, वाहन व मानसिक शांति',
    strongInterpretationHi:
      'चन्द्र से चतुर्थ भाव में प्रबल सर्वाष्टकवर्ग बल है — गृह-सौहार्द, भूमि-वाहन कार्य, वास्तु शुद्धि और हृदय की शांति के लिए यह अत्यंत शुभ आधार है।',
    balancedInterpretationHi:
      'चन्द्र से चतुर्थ भाव संतुलित है — घर की व्यवस्था, माता-सेवा और शांत घरेलू अनुष्ठानों से स्थायी संतोष प्राप्त होता है।',
    effortInterpretationHi:
      'चन्द्र से चतुर्थ भाव में बिंदु अल्प हैं — बड़े संपत्ति या वाहन सौदों में अतिरिक्त जाँच रखें और गृह-शांति व ध्यान को प्राथमिकता दें।',
    strongActivitiesHi: [
      'गृह-प्रवेश, वास्तु-शांति, भूमि या वाहन क्रय की शुभ योजना आगे बढ़ाएँ',
      'घर के पूजा-कक्ष का नवीनीकरण, दीपदान और पारिवारिक हवन/पाठ करें',
      'माता व परिवार के साथ आत्मीय समय और गृह-सुधार कार्य संपन्न करें',
      'गहन ध्यान, शांत स्वाध्याय और भावनात्मक नवीनीकरण का अभ्यास करें',
    ],
    balancedActivitiesHi: [
      'गृह-स्वच्छता, ईशान कोण व्यवस्था और नियमित संध्या दीप-अर्पण करें',
      'माता एवं बुजुर्गों के स्वास्थ्य और सुख-सुविधा का विशेष ध्यान रखें',
      'संपत्ति से जुड़े कागज़ात की व्यवस्थित समीक्षा करें',
    ],
    effortActivitiesHi: [
      'शांति-पाठ, तुलसी सेवा और रात्रि सोने से पहले शांत श्वास-ध्यान करें',
      'बड़े अचल संपत्ति निर्णयों में धैर्य और विशेषज्ञ सलाह लें',
      'घर में सौम्य वातावरण और पर्याप्त शारीरिक विश्राम सुनिश्चित करें',
    ],
    strongFocusHi: 'गृह-सुख, वास्तु व शांतिदायक शुभ कार्यों के लिए श्रेष्ठ समय-ऊर्जा है।',
    balancedFocusHi: 'व्यवस्थित घर और शांत मन आपकी रचनात्मकता को सहारा देगा।',
    effortFocusHi: 'भावनात्मक शांति और पर्याप्त विश्राम को प्रथम प्राथमिकता दें।',
  },
  5: {
    domainTitleHi: 'विद्या, बुद्धि व रचनात्मकता',
    strongInterpretationHi:
      'चन्द्र से पंचम भाव (त्रिकोण) में उत्कृष्ट बिंदु हैं — विद्यारंभ, रचनात्मक सृजन, मंत्र-साधना और विवेकपूर्ण योजनाओं के लिए अत्यंत शुभ योग है।',
    balancedInterpretationHi:
      'चन्द्र से पंचम भाव संतुलित है — नियमित स्वाध्याय, रचनात्मक अभ्यास और संतान-शिक्षा संबंधी कार्यों में स्थिर उन्नति होती है।',
    effortInterpretationHi:
      'चन्द्र से पंचम भाव में बिंदु कम हैं — सट्टा या शीघ्र जोखिम वाले निवेश से बचें; एकाग्र स्वाध्याय और इष्ट-मंत्र जप लाभकारी रहेगा।',
    strongActivitiesHi: [
      'विद्यारंभ, नए पाठ्यक्रम, शोध अथवा सृजनात्मक लेखन की शुरुआत करें',
      'इष्ट-मंत्र जप, गायत्री साधना और आध्यात्मिक संकल्प ग्रहण करें',
      'संतान की शिक्षा, कला प्रशिक्षण या संस्कार से जुड़े शुभ कार्य करें',
      'दीर्घकालिक रणनीतिक योजना और रचनात्मक डिज़ाइन तैयार करें',
    ],
    balancedActivitiesHi: [
      'प्रतिदिन शांत एकाग्र स्वाध्याय व कलात्मक कौशल का अभ्यास करें',
      'संतान व प्रियजनों के साथ सार्थक शैक्षणिक संवाद करें',
      'विवेकपूर्ण व प्रमाणित विकल्पों के साथ दीर्घकालिक निर्णय लें',
    ],
    effortActivitiesHi: [
      'जोखिमपूर्ण वित्तीय अनुमान टालकर शांत अध्ययन व मंत्र-जप करें',
      'एक समय में एक विषय पर १५ मिनट एकाग्र मनन का अभ्यास करें',
      'गणेश वंदना या सरस्वती स्मरण से मानसिक स्पष्टता बढ़ाएँ',
    ],
    strongFocusHi: 'प्रबल त्रिकोण बल है — शिक्षा, सृजन और मंत्र-साधना में उच्च सिद्धि मिलेगी।',
    balancedFocusHi: 'नियमित स्वाध्याय और रचनात्मक अनुशासन से विवेक और निखरेगा।',
    effortFocusHi: 'भावनात्मक जोखिम से बचकर शांत अध्ययन व एकाग्रता का अभ्यास करें।',
  },
  6: {
    domainTitleHi: 'सेवा, स्वास्थ्य व कार्य-विजय',
    strongInterpretationHi:
      'चन्द्र से षष्ठ भाव (उपचय) में उच्च सर्वाष्टकवर्ग बिंदु हैं — प्रतिस्पर्धा में विजय, ऋण-मुक्ति, स्वास्थ्य सुधार और कठिन कार्य सुलझाने में विशेष बल मिलता है।',
    balancedInterpretationHi:
      'चन्द्र से षष्ठ भाव संतुलित है — नियमित दिनचर्या, व्यवस्थित कार्य-प्रणाली और स्वास्थ्य अनुशासन से बाधाएँ सहज हल होती हैं।',
    effortInterpretationHi:
      'चन्द्र से षष्ठ भाव में बिंदु कम हैं — अनावश्यक विवाद और नया ऋण टालें; नियमित स्वास्थ्य देखभाल व सेवा भाव कल्याणकारी रहेगा।',
    strongActivitiesHi: [
      'प्रतियोगी परीक्षा, साक्षात्कार, वाद-निस्तारण और चुनौतीपूर्ण कार्य पूरे करें',
      'पुराने ऋण या लंबित हिसाब को व्यवस्थित कर समाप्त करने की पहल करें',
      'नई स्वास्थ्य दिनचर्या, आयुर्वेदिक आहार और नियमित व्यायाम आरंभ करें',
      'निःस्वार्थ सेवा, औषधि-दान या कार्यस्थल सुधार के दायित्व सँभालें',
    ],
    balancedActivitiesHi: [
      'दैनिक कार्य-सूची बनाकर लंबित प्रशासनिक व स्वास्थ्य कार्य निपटाएँ',
      'संतुलित भोजन, पर्याप्त जल और नियमित नींद का पालन करें',
      'सहकर्मियों के साथ सहयोगपूर्ण और व्यवस्थित कार्यशैली रखें',
    ],
    effortActivitiesHi: [
      'नया ऋण लेने या तर्क-वितर्क में उलझने से पूर्णतः बचें',
      'नियमित स्वास्थ्य जाँच, हल्का योग और सात्त्विक आहार अपनाएँ',
      'जरूरतमंदों की शांत सेवा या अन्न-औषधि सहयोग करें',
    ],
    strongFocusHi: 'उपचय बल प्रबल है — कठिन कार्यों व प्रतिस्पर्धा में विजय के प्रबल संकेत हैं।',
    balancedFocusHi: 'सुव्यवस्थित दिनचर्या से दैनिक कार्य सहजता से पूर्ण होंगे।',
    effortFocusHi: 'विवाद व थकान से बचकर शांत स्वास्थ्य-अनुशासन अपनाएँ।',
  },
  7: {
    domainTitleHi: 'साझेदारी, विवाह व जन-संपर्क',
    strongInterpretationHi:
      'चन्द्र से सप्तम भाव में प्रबल सर्वाष्टकवर्ग बल है — व्यापारिक अनुबंध, वैवाहिक संवाद, जन-संपर्क और संयुक्त परियोजनाओं के लिए अत्यंत अनुकूल ऊर्जा है।',
    balancedInterpretationHi:
      'चन्द्र से सप्तम भाव संतुलित है — परस्पर सम्मान, पारदर्शी समझौते और सौम्य संबंधों से साझेदारी में स्थायित्व आता है।',
    effortInterpretationHi:
      'चन्द्र से सप्तम भाव में बिंदु कम हैं — नए बड़े अनुबंध या संबंध-निर्णयों में धैर्य, स्पष्ट शर्तें और शांत श्रवण अपनाना श्रेष्ठ है।',
    strongActivitiesHi: [
      'व्यापारिक साझेदारी, ग्राहक अनुबंध और संयुक्त उपक्रम प्रारंभ करें',
      'वैवाहिक वार्ता, सगाई, पारिवारिक मिलन या सौहार्दपूर्ण उत्सव आयोजित करें',
      'जन-संपर्क, सामाजिक नेटवर्किंग और परामर्श-सत्र संपन्न करें',
      'जीवनसाथी के साथ संयुक्त पूजा, यात्रा या भविष्य-योजना बनाएँ',
    ],
    balancedActivitiesHi: [
      'साझेदारों व जीवनसाथी के साथ स्पष्ट और मधुर संवाद बनाए रखें',
      'मौजूदा ग्राहकों व सहयोगियों से संबंध सुदृढ़ करने हेतु संपर्क करें',
      'किसी भी अनुबंध की शर्तों को लिखित रूप में शांतिपूर्वक अंतिम रूप दें',
    ],
    effortActivitiesHi: [
      'नए बड़े अनुबंध से पहले सभी पक्षों की अपेक्षाएँ लिखित व स्पष्ट करें',
      'संबंधों में धैर्यपूर्वक सुनने और अनावश्यक प्रतिक्रिया टालने का अभ्यास करें',
      'संध्या समय परिवार के साथ शांत सत्संग या सौम्य संवाद करें',
    ],
    strongFocusHi: 'साझेदारी और जन-संपर्क में उत्कृष्ट सहयोग व सौहार्द का योग है।',
    balancedFocusHi: 'पारदर्शी संवाद से दांपत्य व व्यावसायिक संबंध मधुर रहेंगे।',
    effortFocusHi: 'जल्दबाज़ी के समझौते टालें और आपसी विश्वास को समय दें।',
  },
  8: {
    domainTitleHi: 'शोध, गूढ़ विद्या व आंतरिक संयम',
    strongInterpretationHi:
      'चन्द्र से अष्टम भाव में उच्च बिंदु हैं — गहन शोध, ज्योतिष/योग अध्ययन, बीमा-सुरक्षा नियोजन और दीर्घकालिक रूपांतरण कार्यों के लिए सशक्त आधार है।',
    balancedInterpretationHi:
      'चन्द्र से अष्टम भाव संतुलित है — शांत आत्मनिरीक्षण, वित्तीय सुरक्षा समीक्षा और आध्यात्मिक स्वाध्याय लाभकारी रहते हैं।',
    effortInterpretationHi:
      'चन्द्र से अष्टम भाव में कम बिंदु शास्त्रानुसार आकस्मिक बाधाओं को सीमित रखने में सहायक माने जाते हैं — शांत ध्यान और सुरक्षित नियोजन श्रेष्ठ रहेगा।',
    strongActivitiesHi: [
      'गहन शोध, ज्योतिष, आयुर्वेद, ध्यान या गूढ़ शास्त्रों का अध्ययन करें',
      'बीमा, उत्तराधिकार, आपातकालीन कोष और दीर्घकालिक सुरक्षा की समीक्षा करें',
      'पुरानी आदतों के रूपांतरण व आत्म-शुद्धि के शांत संकल्प लें',
    ],
    balancedActivitiesHi: [
      'लंबित दस्तावेज़, कर/बीमा अभिलेख और सुरक्षा व्यवस्था अद्यतन करें',
      'प्रतिदिन शांत प्राणायाम, मौन ध्यान और आत्म-चिंतन करें',
      'बड़े बदलावों को धैर्यपूर्ण योजना के साथ लागू करें',
    ],
    effortActivitiesHi: [
      'महामृत्युंजय या शांत शिव-स्मरण व सात्त्विक दान-सेवा करें',
      'आकस्मिक जोखिम से बचें और आपातकालीन बचत को सुरक्षित रखें',
      'वाहन व यात्रा में संयम तथा शांत दिनचर्या बनाए रखें',
    ],
    strongFocusHi: 'गहन शोध, आध्यात्मिक साधना और दीर्घकालिक सुरक्षा नियोजन के लिए उत्तम बल है।',
    balancedFocusHi: 'धैर्य, गोपनीयता और सुव्यवस्थित सुरक्षा-योजना से मन शांत रहेगा।',
    effortFocusHi: 'जोखिम टालकर शांत साधना व सुरक्षित नियोजन को प्राथमिकता दें।',
  },
  9: {
    domainTitleHi: 'धर्म, भाग्य व उच्च मार्गदर्शन',
    strongInterpretationHi:
      'चन्द्र से नवम भाव (भाग्य त्रिकोण) अत्यंत प्रबल है — धार्मिक अनुष्ठान, तीर्थ-यात्रा, उच्च शिक्षा, गुरु-दर्शन और दान-पुण्य से प्रबल भाग्योदय होता है।',
    balancedInterpretationHi:
      'चन्द्र से नवम भाव संतुलित है — नैतिक कर्म, स्वाध्याय और अनुभवी मार्गदर्शकों के परामर्श से भाग्य का निरंतर सहयोग प्राप्त होता है।',
    effortInterpretationHi:
      'चन्द्र से नवम भाव में बिंदु कम हैं — केवल संयोग पर निर्भर रहने के बजाय गुरु-सम्मान, स्वाध्याय और नियमित धर्म-सेवा से भाग्य-बल बढ़ाएँ।',
    strongActivitiesHi: [
      'तीर्थ-यात्रा, मंदिर दर्शन, कथा-श्रवण अथवा विशेष धार्मिक संकल्प करें',
      'उच्च शिक्षा, प्रमाणन, गुरु-दीक्षा या किसी ग्रंथ के स्वाध्याय का आरंभ करें',
      'सात्त्विक दान, परोपकार और दीर्घकालिक नैतिक लक्ष्यों की नींव रखें',
      'पिता, गुरुजनों व वरिष्ठ मार्गदर्शकों से आशीर्वाद व परामर्श प्राप्त करें',
    ],
    balancedActivitiesHi: [
      'प्रतिदिन १० मिनट शास्त्र-स्वाध्याय या प्रेरक आध्यात्मिक पठन करें',
      'वरिष्ठजनों व गुरुओं के प्रति कृतज्ञता व सेवा भाव रखें',
      'सप्ताह में एक बार सात्त्विक दान या समाज-कल्याण कार्य करें',
    ],
    effortActivitiesHi: [
      'गुरुवार को विशेष स्वाध्याय, पीले फल/अन्न का दान और गुरु-स्मरण करें',
      'दीर्घकालिक निर्णयों में अनुभवी मार्गदर्शक की सलाह अवश्य लें',
      'धैर्यपूर्वक निरंतर कर्मयोग को अपनाकर शुभ फल अर्जित करें',
    ],
    strongFocusHi: 'प्रबल भाग्य-त्रिकोण है — धर्म, उच्च अध्ययन और शुभ यात्राएँ अत्यंत फलदायी होंगी।',
    balancedFocusHi: 'नैतिक स्पष्टता और स्वाध्याय से भाग्य का सहज सहयोग मिलेगा।',
    effortFocusHi: 'गुरु-परामर्श और नियमित सात्त्विक कर्म से भाग्य-ऊर्जा सुदृढ़ करें।',
  },
  10: {
    domainTitleHi: 'कर्मक्षेत्र, करियर व प्रतिष्ठा',
    strongInterpretationHi:
      'चन्द्र से दशम भाव (कर्म केंद्र) में श्रेष्ठ सर्वाष्टकवर्ग बल है — करियर उन्नति, नया व्यवसाय, नेतृत्व पहल और सामाजिक प्रतिष्ठा के कार्यों के लिए यह सर्वोपरि आधार है।',
    balancedInterpretationHi:
      'चन्द्र से दशम भाव संतुलित है — समयबद्ध कर्मठता, गुणवत्तापूर्ण कार्य और स्पष्ट पेशेवर लक्ष्यों से स्थायी प्रगति मिलती है।',
    effortInterpretationHi:
      'चन्द्र से दशम भाव में बिंदु कम हैं — अचानक बड़े करियर जोखिम के बजाय कौशल-उन्नयन, कर्म-निष्ठा और दीर्घकालिक रणनीति पर ध्यान देना उत्तम है।',
    strongActivitiesHi: [
      'नया व्यवसाय, पद-प्रस्ताव, प्रमुख प्रोजेक्ट या नेतृत्व दायित्व आरंभ करें',
      'वरिष्ठ अधिकारियों के समक्ष प्रस्तुति, अनुमोदन और महत्वपूर्ण कार्य-निर्णय लें',
      'सामाजिक नेतृत्व, सार्वजनिक सेवा और प्रतिष्ठा बढ़ाने वाले कार्य करें',
      'दीर्घकालिक करियर विस्तार और व्यावसायिक पहचान सुदृढ़ करें',
    ],
    balancedActivitiesHi: [
      'प्रमुख व्यावसायिक कार्यों को स्पष्ट समय-सीमा के भीतर उच्च गुणवत्ता से पूर्ण करें',
      'कार्यक्षेत्र में विश्वसनीय संवाद और टीम समन्वय को मजबूत करें',
      'पेशेवर कौशल-उन्नयन और कार्य-प्रणाली सुधार पर ध्यान दें',
    ],
    effortActivitiesHi: [
      'जल्दबाज़ी में कार्य परिवर्तन टालकर वर्तमान दायित्वों में दक्षता बढ़ाएँ',
      'दैनिक प्राथमिकता सूची बनाकर एक-एक महत्वपूर्ण कार्य पूर्ण करें',
      'अनुभवी पेशेवर मार्गदर्शक से दीर्घकालिक करियर योजना पर परामर्श लें',
    ],
    strongFocusHi: 'कर्म-केंद्र अत्यंत सबल है — करियर और व्यवसाय के बड़े शुभ कदम आगे बढ़ाएँ।',
    balancedFocusHi: 'अनुशासन और समयबद्ध कर्म से स्थायी व्यावसायिक सम्मान प्राप्त होगा।',
    effortFocusHi: 'धैर्य, कौशल विकास और स्पष्ट रणनीति से कर्मक्षेत्र सुदृढ़ करें।',
  },
  11: {
    domainTitleHi: 'लाभ, आय व इच्छा-पूर्ति',
    strongInterpretationHi:
      'चन्द्र से एकादश भाव (लाभ उपचय) में अत्यंत प्रबल सर्वाष्टकवर्ग बिंदु हैं — आय-वृद्धि, वित्तीय समझौते, मित्र-सहयोग और महत्वाकांक्षी लक्ष्यों की सिद्धि के श्रेष्ठ योग हैं।',
    balancedInterpretationHi:
      'चन्द्र से एकादश भाव संतुलित है — नियमित प्रयास, सकारात्मक मित्र-मंडली और लक्ष्य-समीक्षा से आय व अवसरों में निरंतरता बनी रहती है।',
    effortInterpretationHi:
      'चन्द्र से एकादश भाव में बिंदु कम हैं — तुरंत बड़े लाभ की अपेक्षा के बजाय खर्च नियंत्रण, लक्ष्य-केंद्रण और विश्वसनीय संपर्क बढ़ाना श्रेयस्कर है।',
    strongActivitiesHi: [
      'वित्तीय समझौते, आय के नए स्रोत और व्यावसायिक विस्तार कार्य आरंभ करें',
      'प्रभावशाली मित्रों, समुदाय और सहयोगियों के साथ नेटवर्किंग व मिलन करें',
      'दीर्घकालिक महत्वाकांक्षाओं और प्रमुख लक्ष्यों के शुभारंभ का संकल्प लें',
      'शुभ लाभ का एक अंश दान या सामाजिक कल्याण में समर्पित करें',
    ],
    balancedActivitiesHi: [
      'मासिक आय-लक्ष्यों की समीक्षा करें और सकारात्मक सहयोगियों से जुड़ें',
      'पूर्व परिश्रम से जुड़े लंबित लाभ या प्रस्तावों का अनुवर्ती संपर्क करें',
      'सामूहिक कार्यों और उपयोगी ज्ञान-विनिमय में सहभागी बनें',
    ],
    effortActivitiesHi: [
      'आय-व्यय का संतुलन बनाए रखें और छोटे, व्यावहारिक मासिक लक्ष्य तय करें',
      'विश्वसनीय व सकारात्मक संगति को प्राथमिकता दें',
      'लाभ की जल्दबाज़ी के बजाय स्थायी गुणवत्ता और सेवा-मूल्य पर ध्यान दें',
    ],
    strongFocusHi: 'लाभ भाव अत्यंत उज्ज्वल है — आर्थिक समझौते, नेटवर्किंग और बड़े लक्ष्य प्रारंभ करें।',
    balancedFocusHi: 'सतत प्रयास और शुभ संपर्क-सूत्र आय में स्थिर वृद्धि देंगे।',
    effortFocusHi: 'व्यावहारिक लक्ष्य और खर्च-अनुशासन से आर्थिक प्रवाह सुरक्षित रखें।',
  },
  12: {
    domainTitleHi: 'साधना, विश्राम व विदेश संपर्क',
    strongInterpretationHi:
      'चन्द्र से द्वादश भाव में उच्च बिंदु हैं — आध्यात्मिक एकांत साधना, दान-परोपकार और दूरस्थ/विदेशी संपर्कों से जुड़े कार्यों में विशेष सफलता मिलती है; साथ ही व्यय-संयम उपयोगी है।',
    balancedInterpretationHi:
      'चन्द्र से द्वादश भाव संतुलित है — शांत रात्रि-विश्राम, विवेकपूर्ण व्यय और ध्यान-साधना से आंतरिक संतुलन बना रहता है।',
    effortInterpretationHi:
      'चन्द्र से द्वादश भाव में कम बिंदु शास्त्रानुसार शुभ माने जाते हैं क्योंकि वे व्यर्थ व्यय और हानि को नियंत्रित रखते हैं — बचत और शांत साधना फलदायी रहेगी।',
    strongActivitiesHi: [
      'ध्यान-शिविर, मौन साधना, जप और आध्यात्मिक एकांत अभ्यास करें',
      'विदेश संपर्क, दूरस्थ सहयोग, निर्यात या ऑनलाइन वैश्विक कार्य आगे बढ़ाएँ',
      'गुप्त दान, अस्पताल/आश्रम सेवा और परोपकारी कार्य संपन्न करें',
    ],
    balancedActivitiesHi: [
      'साप्ताहिक बजट समीक्षा कर अनावश्यक व्यय पर शांत नियंत्रण रखें',
      'रात्रि शयन से पूर्व कृतज्ञता-चिंतन और गहरी श्वास का अभ्यास करें',
      'दूरस्थ मित्रों या सहयोगियों के साथ सार्थक संवाद करें',
    ],
    effortActivitiesHi: [
      'कम व्यय-योग का लाभ उठाते हुए दीर्घकालिक बचत व कोष-वृद्धि करें',
      'रात्रि शांत विश्राम, दीपदान और हल्का ध्यान अभ्यास बनाए रखें',
      'विदेशी या लंबी यात्राओं की योजना पूर्व से सुव्यवस्थित करें',
    ],
    strongFocusHi: 'साधना, परोपकार और दूरस्थ संपर्कों में श्रेष्ठ बल है — व्यय-सीमा का भी ध्यान रखें।',
    balancedFocusHi: 'शांत विश्राम और सार्थक व्यय से जीवन में सहज संतुलन रहेगा।',
    effortFocusHi: 'यह व्यय-नियंत्रण का शुभ संकेत है — सुरक्षित बचत व शांत साधना करें।',
  },
};

export function analyzeMoonSignAshtakavarga(
  kundali: KundaliData,
  report: AshtakavargaReport
): MoonSignAshtakavargaAnalysis {
  const moonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const moonRashiIndex = moonPlanet?.rashiIndex ?? 0;
  const moonHouseFromLagna = moonPlanet?.house ?? 1;
  const moonRashiNameHi = RASHI_NAMES_HI[moonRashiIndex] ?? kundali.avakahada.janmaRashiHi;
  const moonNakshatraHi = kundali.avakahada.janmaNakshatraHi;

  // Map existing SAV house summary by Rashi index (0..11)
  const houseByRashi = new Map<number, HouseSavSummary>();
  for (const h of report.houses) {
    houseByRashi.set(h.rashiIndex, h);
  }

  // Build 12 houses counted from the user's Moon Sign (Chandra Lagna = House 1)
  const chandraHouses: ChandraHouseSavProfile[] = [];
  for (let offset = 0; offset < 12; offset++) {
    const chandraHouseNumber = offset + 1;
    const rashiIndex = (moonRashiIndex + offset) % 12;
    const savHouse = houseByRashi.get(rashiIndex) ?? report.houses[0];
    const moonBavScore =
      savHouse.planetScores.find((ps) => ps.key === 'moon')?.bindus ?? 4;
    const deltaFromIdeal = savHouse.savBindus - 28;
    const spec =
      CHANDRA_HOUSE_ACTIVITY_SPECS[chandraHouseNumber] ??
      CHANDRA_HOUSE_ACTIVITY_SPECS[1];

    const interpretationHi =
      savHouse.tier === 'strong'
        ? spec.strongInterpretationHi
        : savHouse.tier === 'balanced'
        ? spec.balancedInterpretationHi
        : spec.effortInterpretationHi;

    const auspiciousActivitiesHi =
      savHouse.tier === 'strong'
        ? spec.strongActivitiesHi
        : savHouse.tier === 'balanced'
        ? spec.balancedActivitiesHi
        : spec.effortActivitiesHi;

    const cautionOrFocusHi =
      savHouse.tier === 'strong'
        ? spec.strongFocusHi
        : savHouse.tier === 'balanced'
        ? spec.balancedFocusHi
        : spec.effortFocusHi;

    chandraHouses.push({
      chandraHouseNumber,
      lagnaHouseNumber: savHouse.houseNumber,
      rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      domainTitleHi: spec.domainTitleHi,
      savBindus: savHouse.savBindus,
      moonBavBindus: moonBavScore,
      deltaFromIdeal,
      tier: savHouse.tier,
      tierLabelHi: savHouse.tierLabelHi,
      interpretationHi,
      auspiciousActivitiesHi,
      cautionOrFocusHi,
    });
  }

  const moonSignProfile = chandraHouses[0];

  // Top 3 strongest houses counted from Moon Sign (preferring auspicious houses with highest SAV)
  const topAuspiciousHouses = [...chandraHouses]
    .sort(
      (a, b) =>
        b.savBindus - a.savBindus ||
        a.chandraHouseNumber - b.chandraHouseNumber
    )
    .slice(0, 3);

  const chandraKendraAvg =
    Math.round(
      ((chandraHouses[0].savBindus +
        chandraHouses[3].savBindus +
        chandraHouses[6].savBindus +
        chandraHouses[9].savBindus) /
        4) *
        10
    ) / 10;

  const chandraTrikonaAvg =
    Math.round(
      ((chandraHouses[0].savBindus +
        chandraHouses[4].savBindus +
        chandraHouses[8].savBindus) /
        3) *
        10
    ) / 10;

  const topHouse = topAuspiciousHouses[0];
  const overallMoonSummaryHi = `आपकी ${moonRashiNameHi} चन्द्र राशि में ${moonSignProfile.savBindus} सर्वाष्टकवर्ग बिंदु (चन्द्र भिन्नाष्टकवर्ग ${moonSignProfile.moonBavBindus}/8) हैं — जो ${moonSignProfile.tierLabelHi} श्रेणी दर्शाता है। चन्द्र लग्न से सर्वाधिक शक्तिशाली भाव ${topHouse.chandraHouseNumber} (${topHouse.rashiNameHi} · ${topHouse.savBindus} बिंदु) है, जिससे जुड़े शुभ कार्य सर्वाधिक सहज सफलता देंगे।`;

  return {
    moonRashiIndex,
    moonRashiNameHi,
    moonHouseFromLagna,
    moonNakshatraHi,
    moonSignProfile,
    chandraHouses,
    topAuspiciousHouses,
    chandraKendraAvg,
    chandraTrikonaAvg,
    overallMoonSummaryHi,
  };
}

