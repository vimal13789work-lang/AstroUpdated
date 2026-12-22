import { attachCouplePlain, attachGrahaPowerPlain, type PlainReading, withPlain } from './plainReading';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  calculatePlanetaryAspects,
} from './vedicKundali';
import {
  AshtakavargaPlanetKey,
  AshtakavargaReport,
  calculateAshtakavarga,
} from './ashtakavarga';
import { analyzeKundaliYogas } from './kundaliYogas';
import { HomeRemedyItem, VedicScriptureRef } from './kundaliDeepAnalysis';

// ============================================================================
// TYPES
// ============================================================================

export type MaitriLevel =
  | 'adhimitra'
  | 'mitra'
  | 'sama'
  | 'shatru'
  | 'adhishatru';

export type BaladiAvasthaKey = 'bala' | 'kumara' | 'yuva' | 'vriddha' | 'mrita';

export interface PlanetPowerProfile {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  planet: KundaliPlanetPosition;
  baladiAvasthaKey: BaladiAvasthaKey;
  baladiAvasthaHi: string;
  avasthaScore: number; // 0..25
  dignityScore: number; // 0..30
  digbalaScore: number; // 0..12
  motionCombustScore: number; // -22..+12
  nakshatraLordKey: PlanetKey;
  nakshatraMaitri: MaitriLevel;
  nakshatraMaitriLabelHi: string;
  nakshatraScore: number; // 0..18
  rawPower: number; // 0..100 before conjunction dilution
  conjunctionDelta: number; // negative = diluted, positive = amplified
  effectivePower: number; // 0..100 final delivered strength
  strengthTier: 'very-strong' | 'strong' | 'moderate' | 'diluted';
  strengthTierLabelHi: string;
  nakshatraInsightHi: string;
}

export interface ConjunctionPairInteraction {
  dominant: KundaliPlanetPosition;
  subordinate: KundaliPlanetPosition;
  degreeGap: number;
  panchadhaMaitri: MaitriLevel;
  panchadhaLabelHi: string;
  interactionType:
    | 'graha-yuddha'
    | 'combustion-dilution'
    | 'enemy-dilution'
    | 'shadow-eclipse'
    | 'friendly-boost'
    | 'neutral-blend';
  interactionLabelHi: string;
  dilutionPct: number; // positive = % diluted on subordinate; negative = % boosted
  explanationHi: string;
}

export interface HouseConjunctionAnalysis {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  houseNumber: number;
  houseTitleHi: string;
  houseDomainHi: string;
  rashiNameHi: string;
  occupants: PlanetPowerProfile[];
  dominantProfile: PlanetPowerProfile;
  mostDilutedProfile: PlanetPowerProfile | null;
  pairInteractions: ConjunctionPairInteraction[];
  netHarmony: 'harmonious' | 'mixed' | 'tense';
  netHarmonyLabelHi: string;
  summaryHi: string;
  effectHi: string;
  precautionHi: string;
  homeRemedy: HomeRemedyItem;
}

export interface KundaliGrahaPowerReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  planetProfiles: PlanetPowerProfile[];
  strongestPlanet: PlanetPowerProfile;
  weakestPlanet: PlanetPowerProfile;
  overallChartPower: number; // 0..100
  multiPlanetHouses: HouseConjunctionAnalysis[];
  grahaYuddhaCount: number;
  dilutedPlanetCount: number;
  overallVerdictHi: string;
  scriptures: VedicScriptureRef[];
}

export interface LifeFieldDominanceItem {
  id:
    | 'household-boss'
    | 'finances'
    | 'career-status'
    | 'emotional-mind'
    | 'assertiveness-control'
    | 'dharma-children';
  titleHi: string;
  subtitleHi: string;
  person1Score: number; // 0..100
  person2Score: number; // 0..100
  leader: 'person1' | 'person2' | 'balanced';
  leaderLabelHi: string;
  marginPts: number;
  effectHi: string;
  precautionHi: string;
}

export interface CrossChartEnergyNote {
  titleHi: string;
  tone: 'positive' | 'balanced' | 'caution';
  statusHi: string;
  detailHi: string;
}

export interface CouplePowerDominanceReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  person1Name: string;
  person2Name: string;
  person1Power: number; // 0..100
  person2Power: number; // 0..100
  person1Report: KundaliGrahaPowerReport;
  person2Report: KundaliGrahaPowerReport;
  energyMatchPct: number; // 0..100
  energyMatchReasonHi?: string;
  energyMatchReasonEn?: string;
  energyMatchFormula?: string;
  powerGap: number;
  overallLeader: 'person1' | 'person2' | 'balanced';
  overallLeaderLabelHi: string;
  householdBossHeadlineHi: string;
  householdBossDetailHi: string;
  overpoweringRiskLevel: 'low' | 'moderate' | 'elevated';
  overpoweringRiskLabelHi: string;
  overpoweringRiskDetailHi: string;
  lifeFields: LifeFieldDominanceItem[];
  crossChartNotes: CrossChartEnergyNote[];
  benefitsHi: string[];
  precautionsHi: string[];
  homeRemediesHi: HomeRemedyItem[];
  scriptures: VedicScriptureRef[];
}

// ============================================================================
// CLASSICAL PARASHARI TABLES (NAISARGIKA MAITRI, DIGBALA, NAKSHATRA LORDS)
// ============================================================================

const NATURAL_FRIENDS: Record<PlanetKey, PlanetKey[]> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn'],
  saturn: ['mercury', 'venus'],
  rahu: ['venus', 'saturn', 'mercury'],
  ketu: ['mars', 'jupiter', 'venus'],
};

const NATURAL_ENEMIES: Record<PlanetKey, PlanetKey[]> = {
  sun: ['venus', 'saturn', 'rahu', 'ketu'],
  moon: ['rahu', 'ketu'],
  mars: ['mercury', 'rahu'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus', 'rahu'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
  rahu: ['sun', 'moon', 'mars', 'jupiter'],
  ketu: ['sun', 'moon'],
};

const NAKSHATRA_LORD_HI_TO_KEY: Record<string, PlanetKey> = {
  सूर्य: 'sun',
  चन्द्र: 'moon',
  मंगल: 'mars',
  बुध: 'mercury',
  बृहस्पति: 'jupiter',
  गुरु: 'jupiter',
  शुक्र: 'venus',
  शनि: 'saturn',
  राहु: 'rahu',
  केतु: 'ketu',
};

const RASHI_LORD_KEY: PlanetKey[] = [
  'mars',
  'venus',
  'mercury',
  'moon',
  'sun',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'saturn',
  'jupiter',
];

const DIGBALA_PEAK_HOUSE: Partial<Record<PlanetKey, number>> = {
  jupiter: 1,
  mercury: 1,
  moon: 4,
  venus: 4,
  saturn: 7,
  sun: 10,
  mars: 10,
};

const MAITRI_LABEL_HI: Record<MaitriLevel, string> = {
  adhimitra: 'अधिमित्र (अत्यंत सहयोगी)',
  mitra: 'मित्र (सहयोगी)',
  sama: 'सम (संतुलित)',
  shatru: 'शत्रु (प्रभाव क्षरण)',
  adhishatru: 'अधिशत्रु (तीव्र विरोध व क्षरण)',
};

const TARA_GRAHAS: PlanetKey[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];

const PLANET_SIMPLE_REMEDY: Record<PlanetKey, HomeRemedyItem> = {
  sun: {
    titleHi: 'सूर्य तेज संरक्षण उपाय',
    stepHi: 'प्रातः तांबे के लोटे से सूर्य को जल अर्पित करें और गुड़ का थोड़ा सेवन कर दिन आरंभ करें।',
    timingHi: 'प्रतिदिन सूर्योदय काल (रविवार विशेष)',
  },
  moon: {
    titleHi: 'चन्द्र मन-बल संवर्धन उपाय',
    stepHi: 'सोमवार को शिवलिंग पर शुद्ध जल चढ़ाएँ, रात्रि में शांत प्राणायाम करें और माता का आशीर्वाद लें।',
    timingHi: 'सोमवार प्रातः व रात्रि विश्राम पूर्व',
  },
  mars: {
    titleHi: 'मंगल संयम व साहस संतुलन उपाय',
    stepHi: 'मंगलवार को हनुमान चालीसा का शांत पाठ करें, गुड़-चने बाँटें और क्रोध के स्थान पर नियमित व्यायाम अपनाएँ।',
    timingHi: 'मंगलवार प्रातः या संध्या',
  },
  mercury: {
    titleHi: 'बुध वाणी-विवेक रक्षा उपाय',
    stepHi: 'तुलसी को नित्य जल अर्पित करें, बुधवार को हरी मूंग दान करें और श्री गणेश को दूर्वा चढ़ाएँ।',
    timingHi: 'बुधवार प्रातःकाल',
  },
  jupiter: {
    titleHi: 'गुरु विवेक व शुभत्व पोषण उपाय',
    stepHi: 'गुरुवार को मस्तक पर हल्दी/केसर तिलक लगाएँ, केले के वृक्ष को जल दें और गुरुजनों का सम्मान करें।',
    timingHi: 'गुरुवार प्रातः स्नान उपरांत',
  },
  venus: {
    titleHi: 'शुक्र सौहार्द व दांपत्य संतुलन उपाय',
    stepHi: 'शुक्रवार को घर में स्वच्छता व मधुर वातावरण रखें, सफेद अन्न/मिठाई दान करें और साथी के प्रति विनम्र रहें।',
    timingHi: 'शुक्रवार प्रातः या संध्या',
  },
  saturn: {
    titleHi: 'शनि धैर्य व कर्म-शुद्धि उपाय',
    stepHi: 'शनिवार संध्या को पीपल के नीचे सरसों के तेल का दीपक जलाएँ और काले तिल या अन्न का दान करें।',
    timingHi: 'शनिवार सूर्यास्त पश्चात्',
  },
  rahu: {
    titleHi: 'राहु भ्रम व आवेग शांति उपाय',
    stepHi: 'पक्षियों को सप्तधान्य (सात अनाज) डालें, घर का ईशान कोण स्वच्छ रखें और अनियमित दिनचर्या से बचें।',
    timingHi: 'शनिवार प्रातः एवं नियमित दिनचर्या',
  },
  ketu: {
    titleHi: 'केतु अंतर्दृष्टि व शांति उपाय',
    stepHi: 'प्रतिदिन ५–१० मिनट मौन ध्यान करें, श्री गणेश स्मरण करें और मूक जीवों को रोटी अर्पित करें।',
    timingHi: 'प्रातः ध्यान काल या मंगलवार',
  },
};

const POWER_SCRIPTURES: VedicScriptureRef[] = [
  {
    nameHi: 'बृहत् पाराशर होरा शास्त्र (Brihat Parashara Hora Shastra)',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ३ (पंचधा मैत्री), अध्याय २७ (षड्बल–दिग्बल) एवं अध्याय ४५ (बलादि अवस्था)',
    relevanceHi: 'ग्रह की अंश-अवस्था (बाल–युवा–मृत), पंचधा मैत्री और भाव-युति में बलवान ग्रह के प्रभुत्व का मूल प्रमाण।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  {
    nameHi: 'सूर्य सिद्धान्त — ग्रहयुति एवं ग्रहयुद्ध अधिकार',
    authorHi: 'प्राचीन वैदिक खगोल परंपरा',
    chapterCitationHi: 'ग्रहयुत्यधिकार (१° के भीतर ग्रहयुद्ध व अस्त सीमा)',
    relevanceHi: 'एक ही भाव व समान अंश के निकट दो ग्रहों के पारस्परिक युद्ध, जय-पराजय और सूर्य-अस्त क्षरण की गणना।',
    url: 'https://www.wisdomlib.org/hinduism/book/surya-siddhanta-english',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  {
    nameHi: 'सारावली (Saravali) एवं फलदीपिका (Phaladeepika)',
    authorHi: 'आचार्य कल्याण वर्मा · आचार्य मंत्रेश्वर',
    chapterCitationHi: 'द्विग्रह–त्रिग्रह युति अध्याय एवं ग्रहबल विवेचन',
    relevanceHi: 'बहु-ग्रह युति में मित्र-शत्रु प्रभाव, बल क्षरण और नक्षत्र स्वामी मैत्री के व्यावहारिक फल।',
    url: 'https://archive.org/search?query=Saravali+Kalyana+Varma',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
];

const DOMINANCE_SCRIPTURES: VedicScriptureRef[] = [
  {
    nameHi: 'बृहत् पाराशर होरा शास्त्र — स्त्रीजातक एवं सप्तम भाव प्रकरण',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय १८ (सप्तम भाव) एवं अध्याय ८०–८१ (दांपत्य व पारस्परिक ग्रहबल)',
    relevanceHi: 'दोनों जीवनसाथियों के लग्न, सप्तमेश, शुक्र, गुरु और मंगल बल से गृहस्थ नेतृत्व व सामंजस्य का विचार।',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    sourceLabelHi: 'WisdomLib ग्रंथ संदर्भ',
  },
  {
    nameHi: 'जातक पारिजात — विवाह एवं दांपत्य संतुलन प्रकरण',
    authorHi: 'आचार्य वैद्यनाथ दीक्षित',
    chapterCitationHi: 'अध्याय १४ (मांगलिक भंग, ग्रह मैत्री एवं पारस्परिक स्वभाव विचार)',
    relevanceHi: 'अग्नि-प्रधान ग्रहों के असंतुलन, पारस्परिक दबाव के भंग नियम और शांत गृहस्थ प्रबंधन के शास्त्रीय सूत्र।',
    url: 'https://archive.org/search?query=Jataka+Parijata+Vaidyanatha',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
  {
    nameHi: 'मुहूर्त चिन्तामणि — विवाह प्रकरण (वश्य, गण एवं ग्रह मैत्री)',
    authorHi: 'आचार्य राम दैवज्ञ',
    chapterCitationHi: 'विवाह प्रकरण (अष्टकूट वश्य-प्रभाव, गण प्रकृति एवं मानसिक समरसता)',
    relevanceHi: 'वश्य, गण और चन्द्र-नक्षत्र ऊर्जा द्वारा दंपति के बीच आकर्षण, प्रभाव और नेतृत्व-संतुलन का शास्त्रीय आधार।',
    url: 'https://archive.org/search?query=Muhurta+Chintamani+Rama+Daivajna',
    sourceLabelHi: 'Internet Archive संग्रह',
  },
];

// ============================================================================
// CORE CALCULATIONS
// ============================================================================

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function getHouseOffset(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1;
}

function getNaturalRelation(a: PlanetKey, b: PlanetKey): 1 | 0 | -1 {
  if (a === b) return 1;
  if (NATURAL_FRIENDS[a].includes(b)) return 1;
  if (NATURAL_ENEMIES[a].includes(b)) return -1;
  return 0;
}

/**
 * Computes classical Parashari Panchadha Maitri (5-fold compound relationship)
 * from planet A toward planet B.
 */
export function computePanchadhaMaitri(
  a: KundaliPlanetPosition,
  b: KundaliPlanetPosition
): MaitriLevel {
  if (a.key === b.key) return 'adhimitra';
  const nat = getNaturalRelation(a.key, b.key);
  const offset = getHouseOffset(a.rashiIndex, b.rashiIndex);
  // Classical BPHS Tatkalika Maitri: houses 2, 3, 4, 10, 11, 12 = Temporary Friend (+1);
  // houses 1 (same sign), 5, 6, 7, 8, 9 = Temporary Enemy (-1)
  const temp: 1 | -1 = [2, 3, 4, 10, 11, 12].includes(offset) ? 1 : -1;
  const sum = nat + temp;
  if (sum >= 2) return 'adhimitra';
  if (sum === 1) return 'mitra';
  if (sum === 0) return 'sama';
  if (sum === -1) return 'shatru';
  return 'adhishatru';
}

/**
 * Mutual compound relationship score between two planets in the same house
 */
function computeMutualMaitri(
  a: KundaliPlanetPosition,
  b: KundaliPlanetPosition
): MaitriLevel {
  const rank: Record<MaitriLevel, number> = {
    adhimitra: 2,
    mitra: 1,
    sama: 0,
    shatru: -1,
    adhishatru: -2,
  };
  const avg = (rank[computePanchadhaMaitri(a, b)] + rank[computePanchadhaMaitri(b, a)]) / 2;
  if (avg >= 1.5) return 'adhimitra';
  if (avg >= 0.5) return 'mitra';
  if (avg > -0.5) return 'sama';
  if (avg > -1.5) return 'shatru';
  return 'adhishatru';
}

function getBaladiAvastha(planet: KundaliPlanetPosition): {
  key: BaladiAvasthaKey;
  labelHi: string;
  score: number;
} {
  const isOddSign = planet.rashiIndex % 2 === 0; // 0=Mesha (1st, odd)
  const deg = planet.degreeInRashi;
  const bucket = Math.min(4, Math.max(0, Math.floor(deg / 6)));
  const ordered: { key: BaladiAvasthaKey; labelHi: string; score: number }[] = [
    { key: 'bala', labelHi: 'बाल अवस्था (25% अंश बल)', score: 9 },
    { key: 'kumara', labelHi: 'कुमार अवस्था (50% अंश बल)', score: 15 },
    { key: 'yuva', labelHi: 'युवा अवस्था (100% पूर्ण बल)', score: 25 },
    { key: 'vriddha', labelHi: 'वृद्ध अवस्था (40% अंश बल)', score: 12 },
    { key: 'mrita', labelHi: 'मृत / संधि अवस्था (15% अंश बल)', score: 5 },
  ];
  return isOddSign ? ordered[bucket] : ordered[4 - bucket];
}

function getDignityScore(dignity: KundaliPlanetPosition['dignity']): number {
  switch (dignity) {
    case 'exalted':
      return 30;
    case 'own':
      return 25;
    case 'friend':
      return 18;
    case 'neutral':
      return 13;
    case 'enemy':
      return 7;
    case 'debilitated':
      return 2;
  }
}

function getDigbalaScore(planet: KundaliPlanetPosition): number {
  const peak = DIGBALA_PEAK_HOUSE[planet.key];
  if (!peak) {
    // Rahu/Ketu gain functional strength in Upachaya (3, 6, 10, 11)
    return [3, 6, 10, 11].includes(planet.house) ? 10 : 6;
  }
  const dist = Math.abs(planet.house - peak);
  const circularDist = Math.min(dist, 12 - dist); // 0..6
  return Math.round(((6 - circularDist) / 6) * 12);
}

function angularGapInHouse(a: KundaliPlanetPosition, b: KundaliPlanetPosition): number {
  const diff = Math.abs(a.siderealLon - b.siderealLon) % 360;
  return Number((diff > 180 ? 360 - diff : diff).toFixed(1));
}

function getStrengthTier(score: number): {
  tier: PlanetPowerProfile['strengthTier'];
  labelHi: string;
} {
  if (score >= 72) return { tier: 'very-strong', labelHi: 'अत्यंत प्रबल' };
  if (score >= 54) return { tier: 'strong', labelHi: 'सबल एवं प्रभावी' };
  if (score >= 38) return { tier: 'moderate', labelHi: 'मध्यम संतुलित' };
  return { tier: 'diluted', labelHi: 'क्षीण / दबा प्रभाव' };
}

// ============================================================================
// PART A: INDIVIDUAL KUNDALI GRAHA & NAKSHATRA POWER + CONJUNCTION DILUTION
// ============================================================================

function calculateKundaliGrahaPowerReportCore(
  kundali: KundaliData
): KundaliGrahaPowerReport {
  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  for (const p of kundali.planets) {
    byKey[p.key] = p;
  }

  // Pass 1: Compute Raw Power for each planet (Degree Avastha + Dignity + Digbala + Motion/Combustion + Nakshatra Lord Maitri)
  const rawProfiles: PlanetPowerProfile[] = kundali.planets.map((p) => {
    const avastha = getBaladiAvastha(p);
    const dignityScore = getDignityScore(p.dignity);
    const digbalaScore = getDigbalaScore(p);

    let motionCombustScore = 5;
    if (p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu') {
      motionCombustScore += 7; // High Chesta Bala
    }
    if (p.isCombust) {
      motionCombustScore -= 20; // Combustion weakens outward expression
    }

    const nakLordKey: PlanetKey =
      NAKSHATRA_LORD_HI_TO_KEY[p.nakshatraLordHi] ?? 'jupiter';
    const nakLordPlanet = byKey[nakLordKey] ?? p;
    const nakMaitri = computePanchadhaMaitri(p, nakLordPlanet);
    const nakScoreBase: Record<MaitriLevel, number> = {
      adhimitra: 18,
      mitra: 14,
      sama: 10,
      shatru: 6,
      adhishatru: 3,
    };
    const nakLordBonus =
      nakLordPlanet.dignity === 'exalted' || nakLordPlanet.dignity === 'own'
        ? 2
        : nakLordPlanet.dignity === 'debilitated'
        ? -2
        : 0;
    const nakshatraScore = clamp(nakScoreBase[nakMaitri] + nakLordBonus, 1, 18);

    const rawPower = clamp(
      avastha.score +
        dignityScore +
        digbalaScore +
        motionCombustScore +
        nakshatraScore,
      8,
      98
    );

    const nakshatraInsightHi =
      nakMaitri === 'adhimitra' || nakMaitri === 'mitra'
        ? `${p.nakshatraNameHi} नक्षत्र के स्वामी ${p.nakshatraLordHi} के साथ ${MAITRI_LABEL_HI[nakMaitri]} संबंध होने से यह ग्रह अपने फल स्पष्टता से दे पाता है।`
        : nakMaitri === 'sama'
        ? `${p.nakshatraNameHi} नक्षत्र स्वामी ${p.nakshatraLordHi} के साथ सम संबंध है — कर्म व प्रयास से स्थिर फल मिलता है।`
        : `${p.nakshatraNameHi} नक्षत्र स्वामी ${p.nakshatraLordHi} के साथ ${MAITRI_LABEL_HI[nakMaitri]} संबंध होने से इस ग्रह के फल में कुछ आंतरिक अवरोध या देरी रहती है।`;

    const tierInfo = getStrengthTier(rawPower);

    return {
      planet: p,
      baladiAvasthaKey: avastha.key,
      baladiAvasthaHi: avastha.labelHi,
      avasthaScore: avastha.score,
      dignityScore,
      digbalaScore,
      motionCombustScore,
      nakshatraLordKey: nakLordKey,
      nakshatraMaitri: nakMaitri,
      nakshatraMaitriLabelHi: MAITRI_LABEL_HI[nakMaitri],
      nakshatraScore,
      rawPower,
      conjunctionDelta: 0,
      effectivePower: rawPower,
      strengthTier: tierInfo.tier,
      strengthTierLabelHi: tierInfo.labelHi,
      nakshatraInsightHi,
    };
  });

  const profileByKey = {} as Record<PlanetKey, PlanetPowerProfile>;
  for (const prof of rawProfiles) {
    profileByKey[prof.planet.key] = prof;
  }

  // Pass 2: Multi-Planet House Conjunction, Dilution & Graha Yuddha Analysis
  const multiPlanetHouses: HouseConjunctionAnalysis[] = [];
  let grahaYuddhaCount = 0;

  for (const house of kundali.houses) {
    if (house.planets.length < 2) continue;

    const occupants = house.planets
      .map((p) => profileByKey[p.key])
      .sort((a, b) => b.rawPower - a.rawPower);

    const pairInteractions: ConjunctionPairInteraction[] = [];
    let tensePairs = 0;
    let harmoniousPairs = 0;

    for (let i = 0; i < occupants.length; i++) {
      for (let j = i + 1; j < occupants.length; j++) {
        const strong = occupants[i];
        const weak = occupants[j];
        const gap = angularGapInHouse(strong.planet, weak.planet);
        const mutualMaitri = computeMutualMaitri(strong.planet, weak.planet);
        const proximityFactor = gap <= 3 ? 1.3 : gap <= 8 ? 1.05 : gap <= 15 ? 0.8 : 0.5;

        const bothTara =
          TARA_GRAHAS.includes(strong.planet.key) &&
          TARA_GRAHAS.includes(weak.planet.key);
        const involvesSun =
          strong.planet.key === 'sun' || weak.planet.key === 'sun';
        const involvesShadow =
          strong.planet.key === 'rahu' ||
          strong.planet.key === 'ketu' ||
          weak.planet.key === 'rahu' ||
          weak.planet.key === 'ketu';

        let interactionType: ConjunctionPairInteraction['interactionType'] =
          'neutral-blend';
        let interactionLabelHi = 'मिश्रित युति प्रभाव';
        let dilutionPct = 0;
        let explanationHi = '';

        if (bothTara && gap <= 1.5) {
          // Classical Graha Yuddha (Planetary War)
          grahaYuddhaCount += 1;
          tensePairs += 1;
          // In Surya Siddhanta, lower sidereal longitude wins unless power vastly dominates
          const winner =
            strong.planet.siderealLon <= weak.planet.siderealLon ? strong : weak;
          const loser = winner === strong ? weak : strong;
          dilutionPct = clamp(42 + (1.5 - gap) * 12, 42, 60);
          loser.conjunctionDelta -= Math.round(dilutionPct * 0.45);
          winner.conjunctionDelta += 5;
          interactionType = 'graha-yuddha';
          interactionLabelHi = 'ग्रह युद्ध (अत्यंत निकट अंश संघर्ष)';
          explanationHi = `${winner.planet.nameHi} (${winner.planet.degreeFormatted}) और ${loser.planet.nameHi} (${loser.planet.degreeFormatted}) मात्र ${gap}° के भीतर होकर ग्रह युद्ध में हैं। ${winner.planet.nameHi} का प्रभाव विजयी है और ${loser.planet.nameHi} के फल में लगभग ${dilutionPct}% क्षरण (दबाव) होता है।`;
          pairInteractions.push({
            dominant: winner.planet,
            subordinate: loser.planet,
            degreeGap: gap,
            panchadhaMaitri: mutualMaitri,
            panchadhaLabelHi: MAITRI_LABEL_HI[mutualMaitri],
            interactionType,
            interactionLabelHi,
            dilutionPct,
            explanationHi,
          });
          continue;
        } else if (involvesSun && (weak.planet.isCombust || strong.planet.isCombust)) {
          const sunProf = strong.planet.key === 'sun' ? strong : weak;
          const otherProf = sunProf === strong ? weak : strong;
          tensePairs += 1;
          dilutionPct = clamp(Math.round(35 * proximityFactor), 22, 52);
          otherProf.conjunctionDelta -= Math.round(dilutionPct * 0.35);
          interactionType = 'combustion-dilution';
          interactionLabelHi = 'सूर्य-अस्त क्षरण (Combustion Dilution)';
          explanationHi = `सूर्य (${sunProf.planet.degreeFormatted}) से मात्र ${gap}° की दूरी पर होने से ${otherProf.planet.nameHi} अस्त हैं। सूर्य का प्रखर तेज ${otherProf.planet.nameHi} के बाहरी फल को लगभग ${dilutionPct}% तक दबा देता है, अतः इस भाव में सूर्य की प्रकृति अधिक मुखर रहती है।`;
          pairInteractions.push({
            dominant: sunProf.planet,
            subordinate: otherProf.planet,
            degreeGap: gap,
            panchadhaMaitri: mutualMaitri,
            panchadhaLabelHi: MAITRI_LABEL_HI[mutualMaitri],
            interactionType,
            interactionLabelHi,
            dilutionPct,
            explanationHi,
          });
          continue;
        } else if (
          involvesShadow &&
          (mutualMaitri === 'shatru' || mutualMaitri === 'adhishatru' || gap <= 10)
        ) {
          tensePairs += 1;
          const shadowProf =
            strong.planet.key === 'rahu' || strong.planet.key === 'ketu'
              ? strong
              : weak;
          const realProf = shadowProf === strong ? weak : strong;
          dilutionPct = clamp(Math.round(28 * proximityFactor), 15, 45);
          realProf.conjunctionDelta -= Math.round(dilutionPct * 0.4);
          interactionType = 'shadow-eclipse';
          interactionLabelHi = 'छाया-ग्रह आवरण / विकर्षण';
          explanationHi = `${shadowProf.planet.nameHi} (${shadowProf.planet.degreeFormatted}) के ${gap}° समीप होने से ${realProf.planet.nameHi} की स्वाभाविक सात्त्विकता पर लगभग ${dilutionPct}% आवरण या उतार-चढ़ाव का प्रभाव पड़ता है — यह अचानक तीव्रता या भ्रम दे सकता है।`;
          pairInteractions.push({
            dominant: shadowProf.planet,
            subordinate: realProf.planet,
            degreeGap: gap,
            panchadhaMaitri: mutualMaitri,
            panchadhaLabelHi: MAITRI_LABEL_HI[mutualMaitri],
            interactionType,
            interactionLabelHi,
            dilutionPct,
            explanationHi,
          });
          continue;
        } else if (mutualMaitri === 'adhishatru' || mutualMaitri === 'shatru') {
          tensePairs += 1;
          const powerGap = Math.max(6, strong.rawPower - weak.rawPower);
          const baseDilution = mutualMaitri === 'adhishatru' ? 30 : 20;
          dilutionPct = clamp(
            Math.round((baseDilution + powerGap * 0.35) * proximityFactor),
            12,
            48
          );
          weak.conjunctionDelta -= Math.round(dilutionPct * 0.42);
          interactionType = 'enemy-dilution';
          interactionLabelHi =
            mutualMaitri === 'adhishatru'
              ? 'अधिशत्रु युति क्षरण (तीव्र दबाव)'
              : 'शत्रु युति क्षरण (प्रभाव मंदन)';
          explanationHi = `भाव ${house.houseNumber} में ${strong.planet.nameHi} (बल ${strong.rawPower}/100) और ${weak.planet.nameHi} (बल ${weak.rawPower}/100) के बीच ${MAITRI_LABEL_HI[mutualMaitri]} संबंध व ${gap}° अंतर है। अधिक शक्ति के कारण ${strong.planet.nameHi} इस भाव पर प्रभुत्व रखते हैं और ${weak.planet.nameHi} के प्राकृतिक फल को लगभग ${dilutionPct}% तक क्षीण (dilute) करते हैं।`;
        } else if (mutualMaitri === 'adhimitra' || mutualMaitri === 'mitra') {
          harmoniousPairs += 1;
          const boostPct = clamp(Math.round(14 * proximityFactor), 6, 20);
          dilutionPct = -boostPct;
          strong.conjunctionDelta += Math.round(boostPct * 0.35);
          weak.conjunctionDelta += Math.round(boostPct * 0.45);
          interactionType = 'friendly-boost';
          interactionLabelHi = 'मित्र युति संवर्धन (सकारात्मक बल वृद्धि)';
          explanationHi = `${strong.planet.nameHi} और ${weak.planet.nameHi} परस्पर मित्र भाव से ${gap}° के भीतर स्थित हैं। यहाँ किसी का क्षरण नहीं होता, बल्कि ${strong.planet.nameHi} का बल ${weak.planet.nameHi} को लगभग +${boostPct}% सहयोग व योगकारी ऊर्जा प्रदान करता है।`;
        } else {
          const powerGap = strong.rawPower - weak.rawPower;
          if (powerGap >= 16) {
            dilutionPct = clamp(Math.round(powerGap * 0.45 * proximityFactor), 8, 26);
            weak.conjunctionDelta -= Math.round(dilutionPct * 0.3);
          } else {
            dilutionPct = 0;
          }
          interactionType = 'neutral-blend';
          interactionLabelHi = 'सम-मिश्रित युति (अंश-बल प्रधान)';
          explanationHi = `${strong.planet.nameHi} (${strong.rawPower}/100) और ${weak.planet.nameHi} (${weak.rawPower}/100) सम प्रकृति से युति बना रहे हैं (${gap}° अंतर)। ${
            dilutionPct > 0
              ? `अधिक अंश व अवस्था बल के कारण ${strong.planet.nameHi} लगभग ${dilutionPct}% अधिक मुखर रहते हैं।`
              : 'दोनों ग्रह संतुलित रूप से अपनी-अपनी दशा में इस भाव का फल देते हैं।'
          }`;
        }

        pairInteractions.push({
          dominant: strong.planet,
          subordinate: weak.planet,
          degreeGap: gap,
          panchadhaMaitri: mutualMaitri,
          panchadhaLabelHi: MAITRI_LABEL_HI[mutualMaitri],
          interactionType,
          interactionLabelHi,
          dilutionPct,
          explanationHi,
        });
      }
    }

    // Recompute effectivePower for occupants after conjunction deltas
    for (const occ of occupants) {
      occ.effectivePower = clamp(occ.rawPower + occ.conjunctionDelta, 8, 99);
      const t = getStrengthTier(occ.effectivePower);
      occ.strengthTier = t.tier;
      occ.strengthTierLabelHi = t.labelHi;
    }

    const sortedFinal = [...occupants].sort(
      (a, b) => b.effectivePower - a.effectivePower
    );
    const dominantProfile = sortedFinal[0];
    const mostDiluted =
      [...sortedFinal]
        .filter((o) => o.conjunctionDelta < 0)
        .sort((a, b) => a.conjunctionDelta - b.conjunctionDelta)[0] ?? null;

    const netHarmony: HouseConjunctionAnalysis['netHarmony'] =
      tensePairs > 0 && harmoniousPairs === 0
        ? 'tense'
        : harmoniousPairs > 0 && tensePairs === 0
        ? 'harmonious'
        : 'mixed';

    const netHarmonyLabelHi =
      netHarmony === 'tense'
        ? 'बल-टकराव व क्षरण सक्रिय'
        : netHarmony === 'harmonious'
        ? 'मित्रवत ऊर्जा संवर्धन'
        : 'मिश्रित प्रभुत्व व समन्वय';

    const summaryHi = mostDiluted
      ? `भाव ${house.houseNumber} (${house.titleHi}) में ${sortedFinal.map((o) => o.planet.nameHi).join(' + ')} की युति है। यहाँ ${dominantProfile.planet.nameHi} (प्रभावी बल ${dominantProfile.effectivePower}/100) निर्णायक नेतृत्व कर रहे हैं, जबकि ${mostDiluted.planet.nameHi} (प्रभावी बल ${mostDiluted.effectivePower}/100) का प्राकृतिक प्रभाव दबा/क्षीण हो रहा है।`
      : `भाव ${house.houseNumber} (${house.titleHi}) में ${sortedFinal.map((o) => o.planet.nameHi).join(' + ')} एक साथ हैं, जहाँ ${dominantProfile.planet.nameHi} (${dominantProfile.effectivePower}/100) प्रमुख प्रेरक शक्ति बनकर इस भाव को सक्रिय कर रहे हैं।`;

    const effectHi = mostDiluted
      ? `${house.domainHi} के क्षेत्र में पहले ${dominantProfile.planet.nameHi} के गुण प्रकट होते हैं; ${mostDiluted.planet.nameHi} के शुभ फल पाने में अतिरिक्त प्रयास या इसकी महादशा/अन्तर्दशा की प्रतीक्षा करनी पड़ सकती है।`
      : `${house.domainHi} के मामलों में दोनों/सभी ग्रहों की संयुक्त ऊर्जा आपको बहुआयामी दृष्टिकोण और तीव्र कार्यक्षमता देती है।`;

    const precautionHi = mostDiluted
      ? `${dominantProfile.planet.nameHi} के अति-प्रभाव में आकर ${mostDiluted.planet.nameHi} से जुड़े गुणों (संवेदनशीलता, धैर्य या विवेक) की अनदेखी न करें; दोनों के टकराव वाले समय में जल्दबाज़ी से निर्णय न लें।`
      : `एक ही भाव में ${sortedFinal.length} ग्रह होने से इस जीवन-क्षेत्र (${house.domainHi}) पर अत्यधिक मानसिक एकाग्रता रह सकती है — अन्य भावों के साथ संतुलन रखें।`;

    const remedyTargetKey = mostDiluted
      ? mostDiluted.planet.key
      : dominantProfile.planet.key;

    multiPlanetHouses.push({
      houseNumber: house.houseNumber,
      houseTitleHi: house.titleHi,
      houseDomainHi: house.domainHi,
      rashiNameHi: house.rashiNameHi,
      occupants: sortedFinal,
      dominantProfile,
      mostDilutedProfile: mostDiluted,
      pairInteractions,
      netHarmony,
      netHarmonyLabelHi,
      summaryHi,
      effectHi,
      precautionHi,
      homeRemedy: PLANET_SIMPLE_REMEDY[remedyTargetKey],
    });
  }

  // Finalize overall chart power
  const sortedAll = [...rawProfiles].sort(
    (a, b) => b.effectivePower - a.effectivePower
  );
  const strongestPlanet = sortedAll[0];
  const weakestPlanet = sortedAll[sortedAll.length - 1];
  const avgEffective =
    rawProfiles.reduce((acc, p) => acc + p.effectivePower, 0) /
    Math.max(1, rawProfiles.length);

  // Boost slightly for strong Lagna Lord
  const lagnaLordKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex] ?? 'sun';
  const lagnaLordProf = profileByKey[lagnaLordKey] ?? strongestPlanet;
  const overallChartPower = clamp(
    avgEffective * 0.72 + lagnaLordProf.effectivePower * 0.28,
    25,
    96
  );

  const dilutedPlanetCount = rawProfiles.filter(
    (p) => p.conjunctionDelta <= -8 || p.strengthTier === 'diluted'
  ).length;

  const overallVerdictHi =
    multiPlanetHouses.length > 0
      ? `आपकी कुंडली का समग्र ग्रह–नक्षत्र शक्ति सूचकांक ${overallChartPower}/100 है। ${strongestPlanet.planet.nameHi} (${strongestPlanet.effectivePower}/100) सबसे प्रबल स्तंभ हैं, जबकि ${multiPlanetHouses.length} भावों में बहु-ग्रह युति सक्रिय है${
          dilutedPlanetCount > 0
            ? ` और ${dilutedPlanetCount} ग्रहों के प्रभाव में युति/अंश क्षरण दिखाई देता है।`
            : ' और ग्रह-ऊर्जा संतुलित है।'
        }`
      : `आपकी कुंडली का समग्र ग्रह–नक्षत्र शक्ति सूचकांक ${overallChartPower}/100 है। सभी ग्रह पृथक-पृथक भावों में स्थित हैं, जिससे किसी अन्य ग्रह द्वारा प्रत्यक्ष युति-क्षरण नहीं हो रहा है; ${strongestPlanet.planet.nameHi} (${strongestPlanet.effectivePower}/100) सर्वाधिक प्रबल हैं।`;

  return {
    planetProfiles: rawProfiles,
    strongestPlanet,
    weakestPlanet,
    overallChartPower,
    multiPlanetHouses,
    grahaYuddhaCount,
    dilutedPlanetCount,
    overallVerdictHi,
    scriptures: POWER_SCRIPTURES,
  };
}

// ============================================================================
// PART B: COUPLE KUNDALI POWER, ENERGY MATCH & FIELD-BY-FIELD DOMINANCE
// ============================================================================

function getCompositeChartPower(kundali: KundaliData): {
  report: KundaliGrahaPowerReport;
  compositePower: number;
  houseSavMap: Record<number, number>;
  profMap: Record<PlanetKey, PlanetPowerProfile>;
  lagnaLordPower: number;
} {
  const report = calculateKundaliGrahaPowerReport(kundali);
  const av = calculateAshtakavarga(kundali);
  const yogas = analyzeKundaliYogas(kundali);

  const profMap = {} as Record<PlanetKey, PlanetPowerProfile>;
  for (const pr of report.planetProfiles) {
    profMap[pr.planet.key] = pr;
  }

  const houseSavMap: Record<number, number> = {};
  for (const h of av.houses) {
    houseSavMap[h.houseNumber] = h.savBindus;
  }

  const lagnaLordKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex] ?? 'sun';
  const lagnaLordPower = profMap[lagnaLordKey]?.effectivePower ?? 55;
  const avKendraNorm = clamp(((av.kendraAvg - 18) / 20) * 100, 20, 95);
  const yogaBonus = Math.min(12, yogas.activeAuspicious.length * 3);

  const compositePower = clamp(
    report.overallChartPower * 0.55 +
      lagnaLordPower * 0.2 +
      avKendraNorm * 0.2 +
      yogaBonus * 0.5,
    28,
    96
  );

  return {
    report,
    compositePower,
    houseSavMap,
    profMap,
    lagnaLordPower,
  };
}

function savToScore(sav: number): number {
  return clamp(((sav - 16) / 24) * 100, 15, 98);
}

function getHouseLordPower(
  kundali: KundaliData,
  houseNum: number,
  profMap: Record<PlanetKey, PlanetPowerProfile>
): number {
  const rashiIdx = kundali.houses[houseNum - 1]?.rashiIndex ?? 0;
  const lordKey = RASHI_LORD_KEY[rashiIdx] ?? 'sun';
  return profMap[lordKey]?.effectivePower ?? 55;
}

function resolveLeader(
  score1: number,
  score2: number,
  name1: string,
  name2: string,
  balancedThreshold = 6
): {
  leader: 'person1' | 'person2' | 'balanced';
  leaderLabelHi: string;
  marginPts: number;
} {
  const diff = score1 - score2;
  const marginPts = Math.abs(diff);
  if (marginPts < balancedThreshold) {
    return {
      leader: 'balanced',
      leaderLabelHi: 'समान संतुलन (संयुक्त निर्णय)',
      marginPts,
    };
  }
  if (diff > 0) {
    return {
      leader: 'person1',
      leaderLabelHi:
        marginPts >= 16
          ? `${name1} का प्रबल नेतृत्व (+${marginPts})`
          : `${name1} की बढ़त (+${marginPts})`,
      marginPts,
    };
  }
  return {
    leader: 'person2',
    leaderLabelHi:
      marginPts >= 16
        ? `${name2} का प्रबल नेतृत्व (+${marginPts})`
        : `${name2} की बढ़त (+${marginPts})`,
    marginPts,
  };
}

function calculateCouplePowerDominanceReportCore(
  person1: KundaliData,
  person2: KundaliData
): CouplePowerDominanceReport {
  const name1 = person1.name.trim() || 'व्यक्ति १';
  const name2 = person2.name.trim() || 'व्यक्ति २';

  const c1 = getCompositeChartPower(person1);
  const c2 = getCompositeChartPower(person2);

  // 1. Household Boss / Family Decision Authority (1st Lagna + 4th Home + Sun + Moon)
  const boss1 = clamp(
    c1.lagnaLordPower * 0.3 +
      getHouseLordPower(person1, 4, c1.profMap) * 0.25 +
      savToScore(c1.houseSavMap[4] ?? 28) * 0.15 +
      c1.profMap.sun.effectivePower * 0.2 +
      c1.profMap.moon.effectivePower * 0.1,
    20,
    98
  );
  const boss2 = clamp(
    c2.lagnaLordPower * 0.3 +
      getHouseLordPower(person2, 4, c2.profMap) * 0.25 +
      savToScore(c2.houseSavMap[4] ?? 28) * 0.15 +
      c2.profMap.sun.effectivePower * 0.2 +
      c2.profMap.moon.effectivePower * 0.1,
    20,
    98
  );
  const bossRes = resolveLeader(boss1, boss2, name1, name2, 6);

  // 2. Finances & Wealth Authority (2nd + 11th + Jupiter + Venus)
  const fin1 = clamp(
    savToScore(c1.houseSavMap[2] ?? 28) * 0.25 +
      savToScore(c1.houseSavMap[11] ?? 28) * 0.25 +
      c1.profMap.jupiter.effectivePower * 0.3 +
      c1.profMap.venus.effectivePower * 0.2,
    20,
    98
  );
  const fin2 = clamp(
    savToScore(c2.houseSavMap[2] ?? 28) * 0.25 +
      savToScore(c2.houseSavMap[11] ?? 28) * 0.25 +
      c2.profMap.jupiter.effectivePower * 0.3 +
      c2.profMap.venus.effectivePower * 0.2,
    20,
    98
  );
  const finRes = resolveLeader(fin1, fin2, name1, name2, 6);

  // 3. Career, Public Voice & Outer Leadership (10th + Sun + Saturn)
  const car1 = clamp(
    savToScore(c1.houseSavMap[10] ?? 28) * 0.3 +
      getHouseLordPower(person1, 10, c1.profMap) * 0.25 +
      c1.profMap.sun.effectivePower * 0.25 +
      c1.profMap.saturn.effectivePower * 0.2,
    20,
    98
  );
  const car2 = clamp(
    savToScore(c2.houseSavMap[10] ?? 28) * 0.3 +
      getHouseLordPower(person2, 10, c2.profMap) * 0.25 +
      c2.profMap.sun.effectivePower * 0.25 +
      c2.profMap.saturn.effectivePower * 0.2,
    20,
    98
  );
  const carRes = resolveLeader(car1, car2, name1, name2, 6);

  // 4. Emotional Sway & Communication (Moon + Mercury + Nakshatra Gana)
  const ganaBoost = (g: string) =>
    g === 'राक्षस' ? 12 : g === 'मनुष्य' ? 7 : 4;
  const emo1 = clamp(
    c1.profMap.moon.effectivePower * 0.45 +
      c1.profMap.mercury.effectivePower * 0.35 +
      ganaBoost(person1.avakahada.ganaHi) * 1.4,
    20,
    98
  );
  const emo2 = clamp(
    c2.profMap.moon.effectivePower * 0.45 +
      c2.profMap.mercury.effectivePower * 0.35 +
      ganaBoost(person2.avakahada.ganaHi) * 1.4,
    20,
    98
  );
  const emoRes = resolveLeader(emo1, emo2, name1, name2, 6);

  // 5. Assertiveness, Control & Overpowering Intensity (Mars + Sun + Rahu + Manglik)
  const ctrl1 = clamp(
    c1.profMap.mars.effectivePower * 0.4 +
      c1.profMap.sun.effectivePower * 0.25 +
      c1.profMap.rahu.effectivePower * 0.2 +
      (person1.manglik.present ? 14 : 4),
    18,
    98
  );
  const ctrl2 = clamp(
    c2.profMap.mars.effectivePower * 0.4 +
      c2.profMap.sun.effectivePower * 0.25 +
      c2.profMap.rahu.effectivePower * 0.2 +
      (person2.manglik.present ? 14 : 4),
    18,
    98
  );
  const ctrlRes = resolveLeader(ctrl1, ctrl2, name1, name2, 7);

  // 6. Dharma, Wisdom & Children Guidance (5th + 9th + Jupiter)
  const dhr1 = clamp(
    savToScore(c1.houseSavMap[9] ?? 28) * 0.3 +
      savToScore(c1.houseSavMap[5] ?? 28) * 0.25 +
      c1.profMap.jupiter.effectivePower * 0.45,
    20,
    98
  );
  const dhr2 = clamp(
    savToScore(c2.houseSavMap[9] ?? 28) * 0.3 +
      savToScore(c2.houseSavMap[5] ?? 28) * 0.25 +
      c2.profMap.jupiter.effectivePower * 0.45,
    20,
    98
  );
  const dhrRes = resolveLeader(dhr1, dhr2, name1, name2, 6);

  const lifeFields: LifeFieldDominanceItem[] = [
    {
      id: 'household-boss',
      titleHi: 'गृह-प्रबंधन व परिवार नेतृत्व (Boss of Household)',
      subtitleHi: 'लग्नेश, चतुर्थ भाव, सूर्य व चन्द्र बल तुलना',
      person1Score: boss1,
      person2Score: boss2,
      ...bossRes,
      effectHi:
        bossRes.leader === 'balanced'
          ? 'घर के नियम, अतिथि-सत्कार और दैनिक व्यवस्था में दोनों की बराबर भूमिका व आपसी सहमति रहती है।'
          : `घर के प्रमुख निर्णय, दैनिक व्यवस्था और पारिवारिक अनुशासन में ${
              bossRes.leader === 'person1' ? name1 : name2
            } की बात अधिक प्रभावी और निर्णायक रहती है।`,
      precautionHi:
        bossRes.leader === 'balanced'
          ? 'छोटे घरेलू निर्णयों में अनिर्णय से बचने हेतु जिम्मेदारियाँ स्पष्ट बाँट लें।'
          : `${
              bossRes.leader === 'person1' ? name1 : name2
            } को नेतृत्व के साथ साथी की राय को भी बराबर सम्मान देना चाहिए।`,
    },
    {
      id: 'finances',
      titleHi: 'धन, बजट व आर्थिक निर्णय (Finances & Savings)',
      subtitleHi: 'द्वितीय–एकादश भाव अष्टकवर्ग, गुरु व शुक्र बल',
      person1Score: fin1,
      person2Score: fin2,
      ...finRes,
      effectHi:
        finRes.leader === 'balanced'
          ? 'आर्थिक योजना, बचत और निवेश दोनों के संतुलित सहयोग से सुदृढ़ रहते हैं।'
          : `${
              finRes.leader === 'person1' ? name1 : name2
            } में आर्थिक दूरदृष्टि और बजट-नियंत्रण की स्वाभाविक क्षमता अधिक प्रबल है।`,
      precautionHi:
        'बड़े निवेश, संपत्ति या उधार के निर्णयों में दोनों की लिखित/स्पष्ट पारदर्शिता अनिवार्य रखें।',
    },
    {
      id: 'career-status',
      titleHi: 'करियर, सामाजिक प्रतिष्ठा व बाह्य नेतृत्व',
      subtitleHi: 'दशम भाव, दशमेश, सूर्य व शनि बल',
      person1Score: car1,
      person2Score: car2,
      ...carRes,
      effectHi:
        carRes.leader === 'balanced'
          ? 'दोनों ही अपने-अपने कार्यक्षेत्र में स्वतंत्र सम्मान और स्थिर पहचान बनाते हैं।'
          : `बाहरी समाज, व्यवसाय या करियर के निर्णयों में ${
              carRes.leader === 'person1' ? name1 : name2
            } की ऊर्जा अधिक प्रभावशाली व मार्गदर्शक रहती है।`,
      precautionHi:
        'कार्यस्थल का तनाव या अधिकार-भाव घर के भीतर न लाएँ; एक-दूसरे की उपलब्धियों का उत्सव मनाएँ।',
    },
    {
      id: 'emotional-mind',
      titleHi: 'भावनात्मक प्रभाव, संवाद व मानसिक लय',
      subtitleHi: 'चन्द्र, बुध बल एवं नक्षत्र गण प्रकृति',
      person1Score: emo1,
      person2Score: emo2,
      ...emoRes,
      effectHi:
        emoRes.leader === 'balanced'
          ? 'दोनों के बीच भावनात्मक समझ और संवाद की आवृत्ति स्वाभाविक रूप से संतुलित रहती है।'
          : `बहस या भावनात्मक परिस्थितियों में ${
              emoRes.leader === 'person1' ? name1 : name2
            } की संवाद-शक्ति और मनोवैज्ञानिक प्रभाव अधिक मुखर रहता है।`,
      precautionHi:
        'मतभेद के समय व्यंग्य या मौन-दंड (silent treatment) से बचें; शांत मन से बात पूरी सुनें।',
    },
    {
      id: 'assertiveness-control',
      titleHi: 'आग्रह, अधिकार-भाव एवं हावी होने की प्रवृत्ति',
      subtitleHi: 'मंगल, सूर्य, राहु तीव्रता एवं मांगलिक ऊर्जा तुलना',
      person1Score: ctrl1,
      person2Score: ctrl2,
      ...ctrlRes,
      effectHi:
        ctrlRes.leader === 'balanced'
          ? 'दोनों की अग्नि-ऊर्जा समान स्तर पर होने से एक-दूसरे पर अनावश्यक दबाव या एकतरफा नियंत्रण की आशंका कम है।'
          : `${
              ctrlRes.leader === 'person1' ? name1 : name2
            } में मंगल/सूर्य/राहु की अग्नि-तीव्रता अधिक है — तनाव बढ़ने पर वे अधिक आग्रही या हावी (controlling/overpowering) हो सकते हैं।`,
      precautionHi:
        'क्रोध या असहमति के क्षण में तीखे शब्दों, दबाव या व्यक्तिगत सीमा लाँघने से सख्ती से बचें; सम्मानजनक दूरी व संयम रखें।',
    },
    {
      id: 'dharma-children',
      titleHi: 'संस्कार, संतान व दीर्घकालिक जीवन-दिशा',
      subtitleHi: 'पंचम–नवम भाव एवं बृहस्पति विवेक बल',
      person1Score: dhr1,
      person2Score: dhr2,
      ...dhrRes,
      effectHi:
        dhrRes.leader === 'balanced'
          ? 'परिवार के नैतिक मूल्य, शिक्षा और संतान पालन में दोनों की समान और मधुर दृष्टि रहती है।'
          : `धार्मिक संस्कार, शिक्षा और दीर्घकालिक निर्णयों में ${
              dhrRes.leader === 'person1' ? name1 : name2
            } का विवेक परिवार को दिशा देता है।`,
      precautionHi:
        'संतान व पारिवारिक परंपराओं पर निर्णय दोनों की संयुक्त सहमति से लें।',
    },
  ];

  // Cross-chart synastry & pressure checks
  const crossChartNotes: CrossChartEnergyNote[] = [];

  const p1Sat = person1.planets.find((p) => p.key === 'saturn')!;
  const p2Sat = person2.planets.find((p) => p.key === 'saturn')!;
  const p1Moon = person1.planets.find((p) => p.key === 'moon')!;
  const p2Moon = person2.planets.find((p) => p.key === 'moon')!;
  const p1Mars = person1.planets.find((p) => p.key === 'mars')!;
  const p2Mars = person2.planets.find((p) => p.key === 'mars')!;
  const p1Ven = person1.planets.find((p) => p.key === 'venus')!;
  const p2Ven = person2.planets.find((p) => p.key === 'venus')!;

  const sat1OnMoon2 = [1, 3, 7, 10].includes(
    getHouseOffset(p1Sat.rashiIndex, p2Moon.rashiIndex)
  );
  const sat2OnMoon1 = [1, 3, 7, 10].includes(
    getHouseOffset(p2Sat.rashiIndex, p1Moon.rashiIndex)
  );

  if (sat1OnMoon2 || sat2OnMoon1) {
    const pressurizer =
      sat1OnMoon2 && sat2OnMoon1
        ? 'दोनों के शनि एक-दूसरे के चन्द्रमा पर दृष्टि/युति बना रहे हैं'
        : sat1OnMoon2
        ? `${name1} के शनि ${name2} के चन्द्रमा पर दृष्टि/युति बना रहे हैं`
        : `${name2} के शनि ${name1} के चन्द्रमा पर दृष्टि/युति बना रहे हैं`;
    crossChartNotes.push({
      titleHi: 'शनि–चन्द्र भावनात्मक दबाव जाँच (Saturn–Moon Synastry)',
      tone: 'caution',
      statusHi: 'सावधानी आवश्यक',
      detailHi: `${pressurizer}। इससे कभी-कभी आलोचना या अत्यधिक अनुशासन दूसरे साथी के मन पर दबाव डाल सकता है — कोमल संवाद व प्रशंसा से यह योग स्थायी निष्ठा में बदल जाता है।`,
    });
  } else {
    crossChartNotes.push({
      titleHi: 'शनि–चन्द्र भावनात्मक सहजता जाँच',
      tone: 'positive',
      statusHi: 'दबाव-मुक्त एवं सहज',
      detailHi:
        'दोनों कुंडलियों के शनि एक-दूसरे के चन्द्रमा पर कठोर अवरोध नहीं बना रहे — भावनात्मक स्वतंत्रता और पारस्परिक सहजता बनी रहती है।',
    });
  }

  // Mars-Venus Attraction & Harmony Check
  const mars1ToVen2 = getHouseOffset(p1Mars.rashiIndex, p2Ven.rashiIndex);
  const mars2ToVen1 = getHouseOffset(p2Mars.rashiIndex, p1Ven.rashiIndex);
  const marsVenWarm =
    [1, 5, 7, 9, 11].includes(mars1ToVen2) || [1, 5, 7, 9, 11].includes(mars2ToVen1);
  crossChartNotes.push({
    titleHi: 'मंगल–शुक्र आकर्षण व स्नेह तालमेल',
    tone: marsVenWarm ? 'positive' : 'balanced',
    statusHi: marsVenWarm ? 'प्रबल स्नेह व आकर्षण' : 'व्यावहारिक व शांत तालमेल',
    detailHi: marsVenWarm
      ? 'मंगल और शुक्र के त्रिकोण/सप्तम संबंध से दांपत्य में जीवंत आकर्षण, उत्साह और परस्पर स्नेह बना रहता है।'
      : 'मंगल व शुक्र का संबंध अधिक आवेश के बजाय शांत मित्रता, समझ और विश्वास से धीरे-धीरे गहरा होता है।',
  });

  // Nakshatra Gana dominance check
  const g1 = person1.avakahada.ganaHi;
  const g2 = person2.avakahada.ganaHi;
  const ganaMismatch =
    (g1 === 'राक्षस' && g2 === 'देव') || (g2 === 'राक्षस' && g1 === 'देव');
  crossChartNotes.push({
    titleHi: 'नक्षत्र गण एवं स्वभाव-प्रभुत्व तुलना',
    tone: ganaMismatch ? 'caution' : 'positive',
    statusHi: `${name1}: ${g1} गण · ${name2}: ${g2} गण`,
    detailHi: ganaMismatch
      ? `देव गण (सौम्य व संवेदनशील) और राक्षस गण (स्पष्टवादी व निडर) के बीच स्वभावगत अंतर रहता है — ${
          g1 === 'राक्षस' ? name1 : name2
        } का तीव्र पक्ष अनजाने में ${
          g1 === 'देव' ? name1 : name2
        } पर हावी न हो, इसके लिए मधुर भाषा आवश्यक है।`
      : 'दोनों के नक्षत्र गणों में अच्छा तालमेल है, जिससे दैनिक व्यवहार और सामाजिक दृष्टिकोण में सहज संतुलन रहता है।',
  });

  // Overall Leader, Household Boss Headline, Energy Match % & Overpowering Risk
  const powerGap = Math.abs(c1.compositePower - c2.compositePower);
  const overallRes = resolveLeader(
    c1.compositePower,
    c2.compositePower,
    name1,
    name2,
    6
  );

  const manglikAsymmetry = person1.manglik.present !== person2.manglik.present;
  const ctrlGap = Math.abs(ctrl1 - ctrl2);
  let riskScore = 0;
  if (ctrlGap >= 18) riskScore += 2;
  else if (ctrlGap >= 10) riskScore += 1;
  if (manglikAsymmetry) riskScore += 1;
  if (sat1OnMoon2 || sat2OnMoon1) riskScore += 1;
  if (ganaMismatch) riskScore += 1;
  if (powerGap >= 16) riskScore += 1;

  const overpoweringRiskLevel: CouplePowerDominanceReport['overpoweringRiskLevel'] =
    riskScore >= 4 ? 'elevated' : riskScore >= 2 ? 'moderate' : 'low';

  const strongerAssertiveName = ctrl1 >= ctrl2 ? name1 : name2;
  const gentlerPartnerName = ctrl1 >= ctrl2 ? name2 : name1;

  const overpoweringRiskLabelHi =
    overpoweringRiskLevel === 'elevated'
      ? 'उच्च प्रभुत्व / नियंत्रण सावधानी (सीमा-सम्मान अनिवार्य)'
      : overpoweringRiskLevel === 'moderate'
      ? 'मध्यम स्वभाव-अंतर · संवाद संतुलन उपयोगी'
      : 'संतुलित शक्ति · एकतरफा दबाव की आशंका न्यून';

  const overpoweringRiskDetailHi =
    overpoweringRiskLevel === 'elevated'
      ? `${strongerAssertiveName} की कुंडली में मंगल/सूर्य/राहु या गण-ऊर्जा का बल ${gentlerPartnerName} की तुलना में काफी अधिक है। यदि जागरूकता न रहे, तो वाद-विवाद में कठोर नियंत्रण, भावनात्मक दबाव या एकतरफा निर्णय की स्थिति बन सकती है। स्पष्ट पारस्परिक सम्मान, सीमा-निर्धारण और सात्त्विक मंगल-शनि शांति अनिवार्य है।`
      : overpoweringRiskLevel === 'moderate'
      ? `कुछ विशिष्ट क्षेत्रों में ${strongerAssertiveName} की ऊर्जा अधिक मुखर है। सामान्यतः संबंध मधुर रहेगा, किंतु तनाव या आर्थिक दबाव के समय कठोर शब्दों व अधिकार जताने से बचना आवश्यक है।`
      : 'दोनों कुंडलियों का ग्रह-बल और ऊर्जा स्तर परस्पर संतुलित है। किसी एक साथी द्वारा दूसरे पर अनुचित दबाव या हावी होने की प्रवृत्ति न्यूनतम है।';

  const energyMatchPct = clamp(
    94 -
      powerGap * 1.15 -
      (ganaMismatch ? 8 : 0) -
      (manglikAsymmetry ? 7 : 0) -
      (sat1OnMoon2 || sat2OnMoon1 ? 6 : 0) +
      (marsVenWarm ? 6 : 0),
    36,
    96
  );

  const householdBossHeadlineHi =
    bossRes.leader === 'balanced'
      ? 'संयुक्त गृह-नेतृत्व (दोनों बराबर भागीदार)'
      : bossRes.leader === 'person1'
      ? `गृह-प्रबंधन में ${name1} प्रमुख नेतृत्वकर्ता (Boss of Household)`
      : `गृह-प्रबंधन में ${name2} प्रमुख नेतृत्वकर्ता (Boss of Household)`;

  const householdBossDetailHi =
    bossRes.leader === 'balanced'
      ? `${name1} (${boss1}/100) और ${name2} (${boss2}/100) का चतुर्थ भाव, लग्नेश और सूर्य-चन्द्र बल लगभग समान है। घर चलाने, बजट बनाने और पारिवारिक निर्णयों में स्वस्थ साझेदारी व लोकतांत्रिक संतुलन बना रहेगा।`
      : `${
          bossRes.leader === 'person1' ? name1 : name2
        } का लग्न, चतुर्थ भाव व सूर्य-चन्द्र बल (${
          bossRes.leader === 'person1' ? boss1 : boss2
        }/100) साथी (${
          bossRes.leader === 'person1' ? boss2 : boss1
        }/100) से अधिक प्रबल है। स्वाभाविक रूप से घर के नियम, अनुशासन और मुख्य व्यवस्था की कमान ${
          bossRes.leader === 'person1' ? name1 : name2
        } के हाथों में अधिक रहेगी।`;

  const benefitsHi = [
    overallRes.leader === 'balanced'
      ? 'दोनों कुंडलियों का कुल ग्रह-बल समान होने से जीवन के हर चरण में परस्पर सहयोग और बराबरी का भाव बना रहता है।'
      : `अधिक प्रबल कुंडली (${
          overallRes.leader === 'person1' ? name1 : name2
        }, ${Math.max(c1.compositePower, c2.compositePower)}/100) कठिन समय में पूरे परिवार को सुरक्षा कवच और स्थिर निर्णय-शक्ति प्रदान करती है।`,
    'जीवन के अलग-अलग क्षेत्रों (घर, वित्त, करियर, संस्कार) में जिसकी ऊर्जा अधिक है, उसे वहाँ अग्रणी भूमिका देने से गृहस्थी अत्यंत सुचारु चलती है।',
    'ग्रह-बल व नक्षत्र प्रकृति को पहले से समझ लेने से अनजाने अहंकार-टकराव को आसानी से रोका जा सकता है।',
  ];

  const precautionsHi = [
    overpoweringRiskLevel !== 'low'
      ? `${strongerAssertiveName} विशेष रूप से ध्यान रखें कि आत्मविश्वास कभी नियंत्रण या भावनात्मक दबाव में न बदले — ${gentlerPartnerName} की सहमति व सम्मान सर्वोपरि रखें।`
      : 'समान शक्ति वाले दंपति में कभी-कभी “मेरा तरीका सही है” का अहंकार आ सकता है — महत्वपूर्ण विषयों पर शांत समझौता करें।',
    'पारिवारिक असहमति को तीसरे व्यक्ति के सामने न उठाएँ; क्रोध के क्षण में १५ मिनट का विराम लेकर बात करें।',
    'मांगलिक या शनि-चन्द्र संवेदनशीलता होने पर विवाह पूर्व योग्य परामर्श व नियमित संयुक्त प्रार्थना का नियम अपनाएँ।',
  ];

  const homeRemediesHi: HomeRemedyItem[] = [
    {
      titleHi: 'दांपत्य समरसता हेतु गौरी–शंकर संयुक्त दीपदान',
      stepHi: 'सोमवार व शुक्रवार संध्या को घर के मंदिर या तुलसी के पास घी का दीपक जलाकर शिव–पार्वती से परस्पर स्नेह व मधुर वाणी की प्रार्थना करें।',
      timingHi: 'सोमवार व शुक्रवार संध्याकाल',
    },
    {
      titleHi: 'अग्नि–क्रोध शमन हेतु शीतल जल व मिश्री नियम',
      stepHi: 'जिस साथी का मंगल/सूर्य बल अधिक हो, वे मंगलवार को हनुमान चालीसा पाठ करें और घर में सफेद या हल्के सौम्य रंगों का अधिक उपयोग करें।',
      timingHi: 'मंगलवार एवं दैनिक गृह-वातावरण में',
    },
    {
      titleHi: 'संवाद-शुद्धि हेतु साप्ताहिक कृतज्ञता व अन्नदान',
      stepHi: 'सप्ताह में एक दिन साथ मिलकर सात्त्विक भोजन करें, एक-दूसरे के एक अच्छे गुण की सराहना करें और पूर्णिमा/शुक्रवार को सफेद अन्न या खीर का दान करें।',
      timingHi: 'प्रत्येक शुक्रवार या पूर्णिमा',
    },
  ];

  return {
    person1Name: name1,
    person2Name: name2,
    person1Power: c1.compositePower,
    person2Power: c2.compositePower,
    person1Report: c1.report,
    person2Report: c2.report,
    energyMatchPct,
    energyMatchReasonHi: `ग्रह-बल व दांपत्य ऊर्जा सामंजस्य: आधार 94% - शक्ति अंतर प्रभाव (${Math.round(powerGap * 1.15)}%)${ganaMismatch ? ' - गण असंतुलन (8%)' : ''}${manglikAsymmetry ? ' - मांगलिक विषमता (7%)' : ''}${sat1OnMoon2 || sat2OnMoon1 ? ' - शनि-चन्द्र दृष्टि (6%)' : ''}${marsVenWarm ? ' + मंगल-शुक्र सौहार्द (+6%)' : ''} = ${energyMatchPct}% सामंजस्य।`,
    energyMatchReasonEn: `Planetary Power & Synastry Energy Resonance: Base 94% - Power Gap impact (${Math.round(powerGap * 1.15)}%)${ganaMismatch ? ' - Gana Mismatch (8%)' : ''}${manglikAsymmetry ? ' - Manglik Asymmetry (7%)' : ''}${sat1OnMoon2 || sat2OnMoon1 ? ' - Saturn-Moon Aspect (6%)' : ''}${marsVenWarm ? ' + Mars-Venus Harmony (+6%)' : ''} = ${energyMatchPct}%.`,
    energyMatchFormula: `94 - ${Math.round(powerGap * 1.15)}${ganaMismatch ? ' - 8' : ''}${manglikAsymmetry ? ' - 7' : ''}${sat1OnMoon2 || sat2OnMoon1 ? ' - 6' : ''}${marsVenWarm ? ' + 6' : ''} = ${energyMatchPct}%`,
    powerGap,
    overallLeader: overallRes.leader,
    overallLeaderLabelHi: overallRes.leaderLabelHi,
    householdBossHeadlineHi,
    householdBossDetailHi,
    overpoweringRiskLevel,
    overpoweringRiskLabelHi,
    overpoweringRiskDetailHi,
    lifeFields,
    crossChartNotes,
    benefitsHi,
    precautionsHi,
    homeRemediesHi,
    scriptures: DOMINANCE_SCRIPTURES,
  };
}

// ============================================================================
// SHADBALA (6-FOLD PARASHARI STRENGTH) & ASHTAKAVARGA PARTNER COMPARISON ENGINE
// ============================================================================

export interface ShadbalaComponents {
  sthanaBala: number; // Positional strength (Virupas)
  digBala: number; // Directional strength (0..60 Virupas)
  kalaBala: number; // Temporal strength (Virupas)
  chestaBala: number; // Motional strength (Virupas)
  naisargikaBala: number; // Natural BPHS constant (8.6..60.0 Virupas)
  drigBala: number; // Aspectual strength (-35..+45 Virupas)
}

export interface PlanetShadbalaRow {
  key: AshtakavargaPlanetKey;
  nameHi: string;
  symbol: string;
  rashiNameHi: string;
  house: number;
  dignityLabelHi: string;
  components: ShadbalaComponents;
  totalVirupas: number;
  totalRupas: number; // totalVirupas / 60
  minRequiredRupas: number; // Classical BPHS minimum threshold
  ratioPct: number; // (totalRupas / minRequiredRupas) * 100
  meetsMinimum: boolean;
  bavBindusInHouse: number; // Natal house BAV bindus (0..8)
}

export interface ChartShadbalaSummary {
  rows: PlanetShadbalaRow[];
  byKey: Record<AshtakavargaPlanetKey, PlanetShadbalaRow>;
  totalVirupas: number;
  totalRupas: number;
  baselineTotalRupas: number; // 41.5 Rupas sum of BPHS minimums
  avgRatioPct: number;
  planetsMeetingMin: number;
  strongestPlanet: PlanetShadbalaRow;
  weakestPlanet: PlanetShadbalaRow;
}

export interface PartnerPlanetShadbalaComparison {
  key: AshtakavargaPlanetKey;
  nameHi: string;
  symbol: string;
  domainRoleHi: string;
  person1: PlanetShadbalaRow;
  person2: PlanetShadbalaRow;
  rupasDiff: number; // person1 - person2
  bavDiff: number; // person1 - person2
  dominantPartner: 'person1' | 'person2' | 'balanced';
  dominantLabelHi: string;
  influenceNoteHi: string;
}

export interface PartnerHouseSavComparison {
  houseNumber: number;
  titleHi: string;
  domainHi: string;
  sphere: 'domestic' | 'professional' | 'spiritual';
  sphereLabelHi: string;
  person1Sav: number;
  person2Sav: number;
  savDiff: number;
  dominantPartner: 'person1' | 'person2' | 'balanced';
  dominantLabelHi: string;
}

export interface HouseholdProfessionalDomainPrediction {
  id: string;
  category: 'domestic' | 'professional';
  categoryLabelHi: string;
  titleHi: string;
  subtitleHi: string;
  karakaPlanetsHi: string;
  housesLabelHi: string;
  person1ShadbalaRupas: number;
  person2ShadbalaRupas: number;
  person1SavBindus: number;
  person2SavBindus: number;
  person1Score: number; // 0..100 blended Shadbala (55%) + SAV (45%)
  person2Score: number; // 0..100
  dominantPartner: 'person1' | 'person2' | 'balanced';
  dominantLabelHi: string;
  drivingPlanetHi: string;
  predictionHi: string;
  balanceTipHi: string;
}

export interface PartnerShadbalaAshtakavargaReport {
  person1Name: string;
  person2Name: string;
  shadbala1: ChartShadbalaSummary;
  shadbala2: ChartShadbalaSummary;
  av1: AshtakavargaReport;
  av2: AshtakavargaReport;
  overallShadbalaLeader: 'person1' | 'person2' | 'balanced';
  overallShadbalaLeaderLabelHi: string;
  shadbalaGapRupas: number;
  domesticSav1: number; // Sum of Houses 2, 4, 5, 7 (baseline 112)
  domesticSav2: number;
  domesticScore1: number; // 0..100
  domesticScore2: number; // 0..100
  domesticLeader: 'person1' | 'person2' | 'balanced';
  domesticLeaderLabelHi: string;
  domesticHeadlineHi: string;
  domesticSummaryHi: string;
  professionalSav1: number; // Sum of Houses 1, 3, 6, 10, 11 (baseline 140)
  professionalSav2: number;
  professionalScore1: number; // 0..100
  professionalScore2: number; // 0..100
  professionalLeader: 'person1' | 'person2' | 'balanced';
  professionalLeaderLabelHi: string;
  professionalHeadlineHi: string;
  professionalSummaryHi: string;
  domesticDomains: HouseholdProfessionalDomainPrediction[];
  professionalDomains: HouseholdProfessionalDomainPrediction[];
  planetComparisons: PartnerPlanetShadbalaComparison[];
  houseSavComparisons: PartnerHouseSavComparison[];
  shadbalaScriptures: VedicScriptureRef[];
}

const SHADBALA_PLANETS: AshtakavargaPlanetKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

/** Exact BPHS Ch. 27 Naisargika Bala (Natural Strength) in Virupas */
const NAISARGIKA_BALA_VIRUPAS: Record<AshtakavargaPlanetKey, number> = {
  sun: 60.0,
  moon: 51.4,
  venus: 42.9,
  jupiter: 34.3,
  mercury: 25.7,
  mars: 17.1,
  saturn: 8.6,
};

/** Classical BPHS minimum required Shadbala in Rupas (60 Virupas = 1 Rupa) */
const MIN_SHADBALA_RUPAS: Record<AshtakavargaPlanetKey, number> = {
  sun: 6.5,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0,
};

/** Deep exaltation sidereal longitudes (degrees 0..360) for Uchcha Bala */
const DEEP_EXALTATION_DEG: Record<AshtakavargaPlanetKey, number> = {
  sun: 10, // Aries 10°
  moon: 33, // Taurus 3°
  mars: 298, // Capricorn 28°
  mercury: 165, // Virgo 15°
  jupiter: 95, // Cancer 5°
  venus: 357, // Pisces 27°
  saturn: 200, // Libra 20°
};

/** Weekday lord mapping (JS Date.getDay(): 0=Sunday .. 6=Saturday) */
const WEEKDAY_LORD: AshtakavargaPlanetKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const PLANET_DOMAIN_ROLE_HI: Record<AshtakavargaPlanetKey, string> = {
  sun: 'अधिकार, नेतृत्व, सामाजिक प्रतिष्ठा व करियर गौरव',
  moon: 'गृह-वातावरण, भावनात्मक संबल, मातृत्व व मनःशांति',
  mars: 'साहस, संपत्ति-भूमि, ऊर्जा, अनुशासन व निर्णायक क्रिया',
  mercury: 'संवाद, वित्तीय गणना, व्यापार, अनुबंध व दैनिक प्रबंधन',
  jupiter: 'विवेक, पारिवारिक संस्कार, दीर्घकालिक धन व संतान-मार्गदर्शन',
  venus: 'दांपत्य सौहार्द, गृह-सज्जा, सुख-सुविधा व कलात्मक समृद्धि',
  saturn: 'दीर्घकालिक कार्य-स्थिरता, कर्म-निष्ठा, बचत व ढाँचागत व्यवस्था',
};

const SHADBALA_SCRIPTURES: VedicScriptureRef[] = [
  {
    nameHi: 'बृहत्पाराशर होरा शास्त्र (षड्बल साधन अध्याय)',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय २७, श्लोक १–४०',
    sourceLabelHi: 'WisdomLib (BPHS)',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    relevanceHi: 'स्थान, दिग, काल, चेष्टा, नैसर्गिक व दृग्बल (६० विरूपा = १ रूपा) तथा सप्तग्रह न्यूनतम बल मानक।',
  },
  {
    nameHi: 'बृहत्पाराशर होरा शास्त्र (अष्टकवर्ग व सर्वाष्टकवर्ग)',
    authorHi: 'महर्षि पाराशर',
    chapterCitationHi: 'अध्याय ६६–७२',
    sourceLabelHi: 'WisdomLib (BPHS)',
    url: 'https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-sastra',
    relevanceHi: '३३७-बिंदु सर्वाष्टकवर्ग और सप्तग्रह भिन्नाष्टकवर्ग से घरेलू (२, ४, ५, ७) व पेशेवर (१, ३, ६, १०, ११) भाव-बल।',
  },
  {
    nameHi: 'फलदीपिका (बलनिर्णय एवं दांपत्य-कर्म फल)',
    authorHi: 'आचार्य मंत्रेश्वर',
    chapterCitationHi: 'अध्याय ४ व ९',
    sourceLabelHi: 'Wisdom Library',
    url: 'https://www.wisdomlib.org/hinduism/book/phaladeepika-english',
    relevanceHi: 'ग्रहों के प्रबल होने पर गृहस्थी व आजीविका के किन क्षेत्रों में प्रभावी नेतृत्व प्रकट होता है।',
  },
];

function shortestArcDeg(a: number, b: number): number {
  const diff = Math.abs((((a - b) % 360) + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

function parseBirthHour(birthTimeStr: string): number {
  const parts = birthTimeStr.split(':').map((n) => parseInt(n, 10));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return parts[0] + parts[1] / 60;
  }
  return 12;
}

function parseWeekday(birthDateStr: string): number {
  const parts = birthDateStr.split('-').map((n) => parseInt(n, 10));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  }
  return 0;
}

/**
 * Computes classical 6-fold Parashari Shadbala (in Virupas & Rupas) for all 7
 * physical planets of a Kundali, incorporating Uchcha/Saptavargaja/Kendradi
 * Sthana Bala, Dig Bala, Nathonnata/Paksha/Vara Kala Bala, Chesta Bala,
 * exact BPHS Naisargika Bala, and aspect-driven Drig Bala.
 */
export function calculateChartShadbala(
  kundali: KundaliData,
  avReport?: AshtakavargaReport
): ChartShadbalaSummary {
  const av = avReport ?? calculateAshtakavarga(kundali);
  const aspects = calculatePlanetaryAspects(kundali);
  const pMap = new Map(kundali.planets.map((p) => [p.key, p]));
  const sun = pMap.get('sun')!;
  const moon = pMap.get('moon')!;

  const birthHour = parseBirthHour(kundali.birthTimeStr);
  const isDayBirth = birthHour >= 6 && birthHour < 18;
  // Distance from noon (0 at noon, 12 at midnight)
  const distFromNoon = Math.min(Math.abs(birthHour - 12), 24 - Math.abs(birthHour - 12));
  const dayFactor = 1 - distFromNoon / 12; // 1 at noon, 0 at midnight
  const weekdayLord = WEEKDAY_LORD[parseWeekday(kundali.birthDateStr)] ?? 'sun';

  // Moon–Sun forward elongation (0..360): 0..180 waxing (Shukla), 180..360 waning (Krishna)
  const moonSunForward = (((moon.siderealLon - sun.siderealLon) % 360) + 360) % 360;
  const pakshaRatio =
    moonSunForward <= 180 ? moonSunForward / 180 : (360 - moonSunForward) / 180; // 1 at Full Moon, 0 at New Moon

  const rows: PlanetShadbalaRow[] = SHADBALA_PLANETS.map((key) => {
    const p = pMap.get(key)!;

    // 1. Sthana Bala (Positional Strength: Uchcha + Dignity/Navamsha + Kendradi)
    const debilDeg = (DEEP_EXALTATION_DEG[key] + 180) % 360;
    const distFromDebil = shortestArcDeg(p.siderealLon, debilDeg); // 0..180
    const uchchaBala = (distFromDebil / 180) * 60; // 0..60 Virupas

    const dignityVirupasMap: Record<KundaliPlanetPosition['dignity'], number> = {
      exalted: 52,
      own: 44,
      friend: 32,
      neutral: 24,
      enemy: 15,
      debilitated: 8,
    };
    const rashiVargaBala = dignityVirupasMap[p.dignity] ?? 24;

    // Navamsha (D9) reinforcement
    const d9Lord = RASHI_LORD_KEY[p.navamshaRashiIndex];
    let navamshaBonus = 14;
    if (d9Lord === key) {
      navamshaBonus = 28; // Vargottama / Own D9
    } else {
      const rel = getNaturalRelation(key, d9Lord);
      navamshaBonus = rel === 1 ? 21 : rel === -1 ? 9 : 14;
    }

    const kendradiBala = [1, 4, 7, 10].includes(p.house)
      ? 60
      : [2, 5, 8, 11].includes(p.house)
      ? 30
      : 15;

    const sthanaBala = Math.round((uchchaBala + rashiVargaBala + navamshaBonus + kendradiBala) * 10) / 10;

    // 2. Dig Bala (Directional Strength: 0..60 Virupas)
    const peakHouse = DIGBALA_PEAK_HOUSE[key];
    let digBala = 30;
    if (peakHouse) {
      const rawDist = Math.abs(p.house - peakHouse);
      const circDist = Math.min(rawDist, 12 - rawDist); // 0..6
      digBala = Math.round(((6 - circDist) / 6) * 60 * 10) / 10;
    }

    // 3. Kala Bala (Temporal Strength: Nathonnata + Paksha + Vara)
    let nathonnata = 30;
    if (key === 'mercury') {
      nathonnata = 45;
    } else if (key === 'sun' || key === 'jupiter' || key === 'venus') {
      nathonnata = isDayBirth ? 30 + dayFactor * 25 : 14 + dayFactor * 16;
    } else {
      nathonnata = !isDayBirth ? 30 + (1 - dayFactor) * 25 : 14 + (1 - dayFactor) * 16;
    }

    const isNaturalBenefic = key === 'moon' || key === 'jupiter' || key === 'venus' || key === 'mercury';
    const pakshaBala = isNaturalBenefic
      ? 12 + pakshaRatio * 48
      : 12 + (1 - pakshaRatio) * 48;

    const varaBala = weekdayLord === key ? 32 : 12;
    const kalaBala = Math.round((nathonnata + pakshaBala + varaBala) * 10) / 10;

    // 4. Chesta Bala (Motional Strength: 10..56 Virupas)
    let chestaBala = 30;
    if (key === 'sun') {
      // Ayana / Uttarayana-Dakshinayana proxy based on sidereal longitude (Capricorn 270°..Gemini 90°)
      const isUttarayana = p.siderealLon >= 270 || p.siderealLon < 90;
      chestaBala = isUttarayana ? 44 : 26;
    } else if (key === 'moon') {
      chestaBala = Math.round((16 + pakshaRatio * 36) * 10) / 10;
    } else if (p.isRetrograde) {
      chestaBala = 54;
    } else if (p.isCombust) {
      chestaBala = 12;
    } else {
      const solarSep = shortestArcDeg(p.siderealLon, sun.siderealLon);
      chestaBala = Math.round((22 + (solarSep / 180) * 24) * 10) / 10;
    }

    // 5. Naisargika Bala (Natural BPHS constant)
    const naisargikaBala = NAISARGIKA_BALA_VIRUPAS[key];

    // 6. Drig Bala (Aspectual Strength from incoming Vedic Drishti)
    const incoming = aspects.profiles[key]?.incoming ?? [];
    let drigSum = 0;
    for (const link of incoming) {
      const weight = (link.strengthPct / 100) * 18;
      if (
        link.from.key === 'jupiter' ||
        link.from.key === 'venus' ||
        link.from.key === 'mercury' ||
        link.from.key === 'moon'
      ) {
        drigSum += weight;
      } else {
        drigSum -= weight * 0.72;
      }
    }
    const drigBala = Math.round(clamp(drigSum, -32, 42) * 10) / 10;

    const totalVirupas = Math.round(
      (sthanaBala + digBala + kalaBala + chestaBala + naisargikaBala + drigBala) * 10
    ) / 10;
    const totalRupas = Math.round((totalVirupas / 60) * 100) / 100;
    const minRequiredRupas = MIN_SHADBALA_RUPAS[key];
    const ratioPct = Math.round((totalRupas / minRequiredRupas) * 100);

    const bavRow = av.planetRows.find((r) => r.key === key);
    const bavBindusInHouse = bavRow ? bavRow.bindusByHouse[p.house - 1] ?? 4 : 4;

    return {
      key,
      nameHi: p.nameHi,
      symbol: p.symbol,
      rashiNameHi: p.rashiNameHi,
      house: p.house,
      dignityLabelHi: p.dignityLabelHi,
      components: {
        sthanaBala,
        digBala,
        kalaBala,
        chestaBala,
        naisargikaBala,
        drigBala,
      },
      totalVirupas,
      totalRupas,
      minRequiredRupas,
      ratioPct,
      meetsMinimum: totalRupas >= minRequiredRupas,
      bavBindusInHouse,
    };
  });

  const byKey = {} as Record<AshtakavargaPlanetKey, PlanetShadbalaRow>;
  for (const r of rows) byKey[r.key] = r;

  const totalVirupas = Math.round(rows.reduce((acc, r) => acc + r.totalVirupas, 0) * 10) / 10;
  const totalRupas = Math.round((totalVirupas / 60) * 100) / 100;
  const baselineTotalRupas = 41.5;
  const avgRatioPct = Math.round(rows.reduce((acc, r) => acc + r.ratioPct, 0) / rows.length);
  const planetsMeetingMin = rows.filter((r) => r.meetsMinimum).length;

  const sortedByRatio = [...rows].sort((a, b) => b.ratioPct - a.ratioPct);
  const strongestPlanet = sortedByRatio[0];
  const weakestPlanet = sortedByRatio[sortedByRatio.length - 1];

  return {
    rows,
    byKey,
    totalVirupas,
    totalRupas,
    baselineTotalRupas,
    avgRatioPct,
    planetsMeetingMin,
    strongestPlanet,
    weakestPlanet,
  };
}

/**
 * Compares aggregate Shadbala (6-fold planetary strength) and Ashtakavarga
 * (SAV/BAV bindus) between two partners to predict which partner's dominant
 * planetary influence shapes key Domestic and Professional domains.
 */
export function calculatePartnerShadbalaAshtakavargaReport(
  person1: KundaliData,
  person2: KundaliData
): PartnerShadbalaAshtakavargaReport {
  const name1 = person1.name.trim() || 'व्यक्ति १';
  const name2 = person2.name.trim() || 'व्यक्ति २';

  const av1 = calculateAshtakavarga(person1);
  const av2 = calculateAshtakavarga(person2);
  const shadbala1 = calculateChartShadbala(person1, av1);
  const shadbala2 = calculateChartShadbala(person2, av2);

  const savAt = (av: AshtakavargaReport, houseNum: number) =>
    av.houses[houseNum - 1]?.savBindus ?? 28;

  const sumSav = (av: AshtakavargaReport, houses: number[]) =>
    houses.reduce((acc, h) => acc + savAt(av, h), 0);

  const sumRupas = (sb: ChartShadbalaSummary, keys: AshtakavargaPlanetKey[]) =>
    Math.round(keys.reduce((acc, k) => acc + sb.byKey[k].totalRupas, 0) * 100) / 100;

  const avgShadbalaRatio = (sb: ChartShadbalaSummary, keys: AshtakavargaPlanetKey[]) =>
    keys.reduce((acc, k) => acc + sb.byKey[k].ratioPct, 0) / keys.length;

  const blendDomainScore = (
    sb: ChartShadbalaSummary,
    av: AshtakavargaReport,
    keys: AshtakavargaPlanetKey[],
    houses: number[]
  ): number => {
    const shadbalaNorm = clamp(Math.round(avgShadbalaRatio(sb, keys) * 0.68), 25, 98);
    const savAvg = sumSav(av, houses) / houses.length;
    const savNorm = clamp(Math.round(((savAvg - 18) / 18) * 65 + 25), 20, 98);
    return clamp(Math.round(shadbalaNorm * 0.56 + savNorm * 0.44), 25, 98);
  };

  const resolvePartner = (
    s1: number,
    s2: number,
    threshold = 4
  ): { leader: 'person1' | 'person2' | 'balanced'; labelHi: string } => {
    if (s1 - s2 >= threshold) {
      return { leader: 'person1', labelHi: `${name1} का प्रबल प्रभाव` };
    }
    if (s2 - s1 >= threshold) {
      return { leader: 'person2', labelHi: `${name2} का प्रबल प्रभाव` };
    }
    return { leader: 'balanced', labelHi: 'संतुलित संयुक्त प्रभाव' };
  };

  // Overall Shadbala Leader
  const shadbalaGapRupas = Math.round(Math.abs(shadbala1.totalRupas - shadbala2.totalRupas) * 100) / 100;
  let overallShadbalaLeader: 'person1' | 'person2' | 'balanced' = 'balanced';
  let overallShadbalaLeaderLabelHi = 'दोनों का कुल षड्बल संतुलित';
  if (shadbala1.totalRupas - shadbala2.totalRupas >= 1.8) {
    overallShadbalaLeader = 'person1';
    overallShadbalaLeaderLabelHi = `${name1} का कुल षड्बल अधिक प्रबल`;
  } else if (shadbala2.totalRupas - shadbala1.totalRupas >= 1.8) {
    overallShadbalaLeader = 'person2';
    overallShadbalaLeaderLabelHi = `${name2} का कुल षड्बल अधिक प्रबल`;
  }

  // Aggregate Domestic (Houses 2, 4, 5, 7 + Moon, Venus, Jupiter)
  const domesticHouses = [2, 4, 5, 7];
  const domesticKeys: AshtakavargaPlanetKey[] = ['moon', 'venus', 'jupiter'];
  const domesticSav1 = sumSav(av1, domesticHouses);
  const domesticSav2 = sumSav(av2, domesticHouses);
  const domesticScore1 = blendDomainScore(shadbala1, av1, domesticKeys, domesticHouses);
  const domesticScore2 = blendDomainScore(shadbala2, av2, domesticKeys, domesticHouses);
  const domRes = resolvePartner(domesticScore1, domesticScore2, 4);

  const domesticHeadlineHi =
    domRes.leader === 'balanced'
      ? 'घरेलू क्षेत्र में दोनों की समान और पूरक भूमिका'
      : domRes.leader === 'person1'
      ? `घरेलू वातावरण व परिवार-प्रबंधन पर ${name1} का प्रमुख प्रभाव`
      : `घरेलू वातावरण व परिवार-प्रबंधन पर ${name2} का प्रमुख प्रभाव`;

  const domesticSummaryHi =
    domRes.leader === 'balanced'
      ? `${name1} (घरेलू SAV ${domesticSav1} बिंदु · स्कोर ${domesticScore1}/100) और ${name2} (घरेलू SAV ${domesticSav2} बिंदु · स्कोर ${domesticScore2}/100) का गृहस्थ बल संतुलित है। घर की व्यवस्था, परिवार-संस्कार और दांपत्य निर्णय आपसी साझेदारी से तय होंगे।`
      : `${
          domRes.leader === 'person1' ? name1 : name2
        } के घरेलू भावों (२, ४, ५, ७) का कुल सर्वाष्टकवर्ग (${
          domRes.leader === 'person1' ? domesticSav1 : domesticSav2
        } बिंदु) और चन्द्र–शुक्र–गुरु का षड्बल अधिक सबल है, इसलिए घर के नियम, दैनिक वातावरण, परिवार-संपर्क और गृह-सुख की दिशा मुख्यतः ${
          domRes.leader === 'person1' ? name1 : name2
        } के प्रभाव से निर्मित होगी।`;

  // Aggregate Professional (Houses 1, 3, 6, 10, 11 + Sun, Saturn, Mercury, Mars)
  const profHouses = [1, 3, 6, 10, 11];
  const profKeys: AshtakavargaPlanetKey[] = ['sun', 'saturn', 'mercury', 'mars'];
  const professionalSav1 = sumSav(av1, profHouses);
  const professionalSav2 = sumSav(av2, profHouses);
  const professionalScore1 = blendDomainScore(shadbala1, av1, profKeys, profHouses);
  const professionalScore2 = blendDomainScore(shadbala2, av2, profKeys, profHouses);
  const profRes = resolvePartner(professionalScore1, professionalScore2, 4);

  const professionalHeadlineHi =
    profRes.leader === 'balanced'
      ? 'पेशेवर व बाह्य क्षेत्र में समान उन्नति और दोहरी नेतृत्व शक्ति'
      : profRes.leader === 'person1'
      ? `करियर, आय-विस्तार व बाह्य नेतृत्व पर ${name1} का प्रमुख प्रभाव`
      : `करियर, आय-विस्तार व बाह्य नेतृत्व पर ${name2} का प्रमुख प्रभाव`;

  const professionalSummaryHi =
    profRes.leader === 'balanced'
      ? `${name1} (पेशेवर SAV ${professionalSav1} बिंदु · स्कोर ${professionalScore1}/100) और ${name2} (पेशेवर SAV ${professionalSav2} बिंदु · स्कोर ${professionalScore2}/100) दोनों के कर्म-भाव और सूर्य–शनि–बुध षड्बल मजबूत हैं — दोनों अपने कार्यक्षेत्र में सशक्त योगदान देंगे।`
      : `${
          profRes.leader === 'person1' ? name1 : name2
        } के कर्म-उपचय भावों (१, ३, ६, १०, ११) का सर्वाष्टकवर्ग (${
          profRes.leader === 'person1' ? professionalSav1 : professionalSav2
        } बिंदु) और सूर्य–शनि–बुध–मंगल षड्बल अधिक प्रबल है; फलतः बाह्य प्रतिष्ठा, रणनीतिक करियर निर्णय और प्रमुख आय-स्रोत में ${
          profRes.leader === 'person1' ? name1 : name2
        } की प्रभाव-छाप स्पष्ट दिखेगी।`;

  // Build 4 Domestic + 4 Professional Domain Predictions
  const domainSpecs: {
    id: string;
    category: 'domestic' | 'professional';
    titleHi: string;
    subtitleHi: string;
    karakas: AshtakavargaPlanetKey[];
    karakaLabelHi: string;
    houses: number[];
    housesLabelHi: string;
    predBalanced: string;
    predLead: (leaderName: string, otherName: string, driverPlanet: string) => string;
    tipHi: string;
  }[] = [
    // DOMESTIC 1
    {
      id: 'dom-home-authority',
      category: 'domestic',
      titleHi: 'गृह-संचालन, निवास व पारिवारिक अनुशासन',
      subtitleHi: 'घर की दिनचर्या, संपत्ति-सुख और गृह-निर्णय अधिकार',
      karakas: ['moon', 'mars'],
      karakaLabelHi: 'चन्द्र + मंगल षड्बल',
      houses: [4, 1],
      housesLabelHi: 'भाव ४ (गृह-सुख) + भाव १ (व्यक्तित्व)',
      predBalanced:
        'दोनों का चतुर्थ भाव अष्टकवर्ग व चन्द्र–मंगल षड्बल संतुलित है। घर की सजावट, नियम और आवास-संबंधी निर्णय आपसी सहमति से सहज चलेंगे।',
      predLead: (l, o, d) =>
        `${l} का ${d} बल और चतुर्थ भाव अष्टकवर्ग अधिक प्रबल होने से घर के दैनिक नियम, निवास-परिवेश और घरेलू निर्णयों में ${l} की स्वाभाविक नेतृत्व-भूमिका रहेगी; ${o} सहायक स्तंभ बनेंगे।`,
      tipHi: 'घर के बड़े बदलावों (स्थान, सजावट, अतिथि-नियम) में दोनों की प्राथमिकता लिखकर साझा तय करें।',
    },
    // DOMESTIC 2
    {
      id: 'dom-family-finance',
      category: 'domestic',
      titleHi: 'कौटुंबिक कोष, बचत व घरेलू बजट',
      subtitleHi: 'पारिवारिक संचय, वाणी-शैली व कुटुंब संबंध',
      karakas: ['jupiter', 'mercury'],
      karakaLabelHi: 'बृहस्पति + बुध षड्बल',
      houses: [2, 11],
      housesLabelHi: 'भाव २ (कुटुंब-धन) + भाव ११ (लाभ)',
      predBalanced:
        'दोनों के द्वितीय भाव बिंदु और गुरु–बुध षड्बल बराबर हैं — संयुक्त बजट, पारदर्शी बचत और कुटुंब-संवाद अत्यंत सुचारु रहेगा।',
      predLead: (l, o, d) =>
        `${l} के प्रबल ${d} और धन-भाव अष्टकवर्ग के कारण घरेलू बजट, दीर्घकालिक बचत व पारिवारिक निवेश का अनुशासन ${l} अधिक कुशलता से संभालेंगे; ${o} को खर्च-पारदर्शिता से जोड़ना शुभ रहेगा।`,
      tipHi: 'मासिक घरेलू बजट व दीर्घकालिक बचत की समीक्षा माह में एक बार साथ बैठकर करें।',
    },
    // DOMESTIC 3
    {
      id: 'dom-marriage-climate',
      category: 'domestic',
      titleHi: 'दांपत्य सौहार्द, स्नेह व भावनात्मक वातावरण',
      subtitleHi: 'वैवाहिक सामंजस्य, संवेदनशीलता व जीवनसाथी-सहयोग',
      karakas: ['venus', 'moon'],
      karakaLabelHi: 'शुक्र + चन्द्र षड्बल',
      houses: [7, 4],
      housesLabelHi: 'भाव ७ (दांपत्य) + भाव ४ (हृदय-शांति)',
      predBalanced:
        'शुक्र–चन्द्र षड्बल और सप्तम भाव अष्टकवर्ग दोनों में समान है — स्नेह, समझ और भावनात्मक आदान-प्रदान में सुंदर समरसता रहेगी।',
      predLead: (l, o, d) =>
        `${l} का सबल ${d} और सप्तम भाव बल रिश्ते में भावनात्मक गर्मजोशी, सुलह-संवाद और घर के सौहार्दपूर्ण माहौल को आकार देगा; ${o} के मौन संकेतों को समझना रिश्ते को और गहरा करेगा।`,
      tipHi: 'सप्ताह में एक शाम बिना स्क्रीन व कार्य-चर्चा के केवल दांपत्य संवाद हेतु सुरक्षित रखें।',
    },
    // DOMESTIC 4
    {
      id: 'dom-children-culture',
      category: 'domestic',
      titleHi: 'संतान-संस्कार, शिक्षा व गृह-मूल्य',
      subtitleHi: 'बच्चों का मार्गदर्शन, पारिवारिक परंपरा व नैतिक दिशा',
      karakas: ['jupiter', 'sun'],
      karakaLabelHi: 'बृहस्पति + सूर्य षड्बल',
      houses: [5, 9],
      housesLabelHi: 'भाव ५ (संतान-विद्या) + भाव ९ (धर्म-संस्कार)',
      predBalanced:
        'पंचम–नवम भाव बिंदु व गुरु–सूर्य बल संतुलित हैं — संतान की शिक्षा, मूल्य-निर्माण और पारिवारिक उत्सवों में दोनों का समान प्रभाव रहेगा।',
      predLead: (l, o, d) =>
        `${l} के प्रबल ${d} तथा पंचम–नवम अष्टकवर्ग के कारण संतान की शिक्षा, अनुशासन और घर के आध्यात्मिक-सांस्कृतिक मूल्यों की रूपरेखा ${l} अधिक प्रभावी ढंग से तय करेंगे; ${o} भावनात्मक पोषण देंगे।`,
      tipHi: 'संतान-शिक्षा या पारिवारिक परंपराओं पर माता-पिता दोनों एक-समान संदेश रखें।',
    },
    // PROFESSIONAL 1
    {
      id: 'prof-career-status',
      category: 'professional',
      titleHi: 'करियर अधिकार, पद-प्रतिष्ठा व बाह्य पहचान',
      subtitleHi: 'आजीविका शिखर, नेतृत्व क्षमता व सामाजिक सम्मान',
      karakas: ['sun', 'saturn'],
      karakaLabelHi: 'सूर्य + शनि षड्बल',
      houses: [10, 1],
      housesLabelHi: 'भाव १० (कर्म-प्रतिष्ठा) + भाव १ (लग्न)',
      predBalanced:
        'दोनों का दशम भाव अष्टकवर्ग व सूर्य–शनि षड्बल सशक्त है — दोनों अपने-अपने पेशेवर क्षेत्र में उच्च पद और स्वतंत्र पहचान बना सकते हैं।',
      predLead: (l, o, d) =>
        `${l} के उच्च ${d} षड्बल और दशम भाव अष्टकवर्ग के बल पर परिवार की प्रमुख सामाजिक प्रतिष्ठा, करियर-केंद्रित स्थान परिवर्तन और व्यावसायिक निर्णय ${l} की पेशेवर गति से अधिक प्रभावित होंगे; ${o} स्थिर पूरक बल देंगे।`,
      tipHi: 'जब एक साथी के करियर में बड़ा अवसर आए, तो घरेलू उत्तरदायित्वों का लचीला पुनर्वितरण करें।',
    },
    // PROFESSIONAL 2
    {
      id: 'prof-income-network',
      category: 'professional',
      titleHi: 'आय-वृद्धि, आर्थिक विस्तार व बाह्य नेटवर्क',
      subtitleHi: 'लाभ-स्रोत, संपर्क-तंत्र व संपत्ति सृजन',
      karakas: ['jupiter', 'venus'],
      karakaLabelHi: 'बृहस्पति + शुक्र षड्बल',
      houses: [11, 2],
      housesLabelHi: 'भाव ११ (आय-नेटवर्क) + भाव २ (संचय)',
      predBalanced:
        'दोनों के एकादश भाव अष्टकवर्ग व गुरु–शुक्र षड्बल संतुलित हैं — दोहरे आय-स्रोत और विस्तारशील सामाजिक नेटवर्क से परिवार की समृद्धि बढ़ेगी।',
      predLead: (l, o, d) =>
        `${l} का प्रबल ${d} और एकादश भाव अष्टकवर्ग आय-विस्तार, व्यावसायिक संपर्क और बड़े आर्थिक अवसर आकर्षित करने में प्रमुख भूमिका निभाएगा; ${o} जोखिम-प्रबंधन में मूल्यवान दृष्टि देंगे।`,
      tipHi: 'बड़े निवेश या व्यावसायिक साझेदारी से पहले दोनों के लाभ-हानि दृष्टिकोण की संयुक्त जाँच करें।',
    },
    // PROFESSIONAL 3
    {
      id: 'prof-enterprise-strategy',
      category: 'professional',
      titleHi: 'उद्यमशीलता, संवाद-कौशल व रणनीतिक साहस',
      subtitleHi: 'व्यापारिक पहल, अनुबंध, संवाद व प्रतिस्पर्धात्मक बढ़त',
      karakas: ['mercury', 'mars'],
      karakaLabelHi: 'बुध + मंगल षड्बल',
      houses: [3, 6],
      housesLabelHi: 'भाव ३ (पराक्रम-संवाद) + भाव ६ (प्रतिस्पर्धा)',
      predBalanced:
        'बुध–मंगल षड्बल और तृतीय–षष्ठ अष्टकवर्ग समान होने से व्यापारिक बातचीत, नई पहल और समस्या-समाधान में दोनों तेज़ व प्रभावी रहेंगे।',
      predLead: (l, o, d) =>
        `${l} के सशक्त ${d} और उपचय भाव अष्टकवर्ग के कारण कठिन बातचीत, अनुबंध, ऋण-प्रबंधन और प्रतिस्पर्धी चुनौतियों का सामना करने में ${l} अग्रणी रहेंगे; ${o} संतुलित धैर्य जोड़ेंगे।`,
      tipHi: 'तनावपूर्ण व्यावसायिक बातचीत के बाद घर लौटकर शांत विराम लें ताकि कार्य-दबाव घर में न आए।',
    },
    // PROFESSIONAL 4
    {
      id: 'prof-longterm-stability',
      category: 'professional',
      titleHi: 'दीर्घकालिक कार्य-स्थिरता, अनुशासन व संकट-प्रबंधन',
      subtitleHi: 'कठिन समय में धैर्य, दीर्घकालिक संपत्ति व कर्म-निरंतरता',
      karakas: ['saturn', 'mars'],
      karakaLabelHi: 'शनि + मंगल षड्बल',
      houses: [6, 10],
      housesLabelHi: 'भाव ६ (सेवा-संघर्ष) + भाव १० (कर्म-ढाँचा)',
      predBalanced:
        'शनि–मंगल षड्बल व षष्ठ–दशम अष्टकवर्ग दोनों में संतुलित हैं — दीर्घकालिक योजनाओं और कठिन समय में दोनों चट्टान की तरह एक-दूसरे के साथ खड़े रहेंगे।',
      predLead: (l, o, d) =>
        `${l} का सुदृढ़ ${d} षड्बल और कर्म-भाव अष्टकवर्ग कठिन आर्थिक या पेशेवर दौर में परिवार को स्थिर ढाँचा, धैर्य और दीर्घकालिक दिशा प्रदान करेगा; ${o} उत्साह व रचनात्मक लचीलापन बनाए रखेंगे।`,
      tipHi: '५-वर्षीय पारिवारिक व करियर लक्ष्य लिखकर वर्ष में दो बार प्रगति की समीक्षा करें।',
    },
  ];

  const allDomainPredictions: HouseholdProfessionalDomainPrediction[] = domainSpecs.map((spec) => {
    const p1Rupas = sumRupas(shadbala1, spec.karakas);
    const p2Rupas = sumRupas(shadbala2, spec.karakas);
    const p1Sav = sumSav(av1, spec.houses);
    const p2Sav = sumSav(av2, spec.houses);
    const p1Score = blendDomainScore(shadbala1, av1, spec.karakas, spec.houses);
    const p2Score = blendDomainScore(shadbala2, av2, spec.karakas, spec.houses);
    const res = resolvePartner(p1Score, p2Score, 4);

    // Identify the strongest driving karaka planet of the leading chart
    const leadSb = res.leader === 'person2' ? shadbala2 : shadbala1;
    const bestKaraka = [...spec.karakas].sort(
      (a, b) => leadSb.byKey[b].ratioPct - leadSb.byKey[a].ratioPct
    )[0];
    const driverRow = leadSb.byKey[bestKaraka];
    const drivingPlanetHi = `${driverRow.nameHi} (${driverRow.totalRupas.toFixed(2)} रूपा · ${driverRow.ratioPct}%)`;

    const predictionHi =
      res.leader === 'balanced'
        ? spec.predBalanced
        : res.leader === 'person1'
        ? spec.predLead(name1, name2, driverRow.nameHi)
        : spec.predLead(name2, name1, driverRow.nameHi);

    return {
      id: spec.id,
      category: spec.category,
      categoryLabelHi: spec.category === 'domestic' ? 'घरेलू क्षेत्र' : 'पेशेवर क्षेत्र',
      titleHi: spec.titleHi,
      subtitleHi: spec.subtitleHi,
      karakaPlanetsHi: spec.karakaLabelHi,
      housesLabelHi: spec.housesLabelHi,
      person1ShadbalaRupas: p1Rupas,
      person2ShadbalaRupas: p2Rupas,
      person1SavBindus: p1Sav,
      person2SavBindus: p2Sav,
      person1Score: p1Score,
      person2Score: p2Score,
      dominantPartner: res.leader,
      dominantLabelHi: res.labelHi,
      drivingPlanetHi,
      predictionHi,
      balanceTipHi: spec.tipHi,
    };
  });

  const domesticDomains = allDomainPredictions.filter((d) => d.category === 'domestic');
  const professionalDomains = allDomainPredictions.filter((d) => d.category === 'professional');

  // 7-Planet Shadbala + BAV Comparison
  const planetComparisons: PartnerPlanetShadbalaComparison[] = SHADBALA_PLANETS.map((key) => {
    const r1 = shadbala1.byKey[key];
    const r2 = shadbala2.byKey[key];
    const rupasDiff = Math.round((r1.totalRupas - r2.totalRupas) * 100) / 100;
    const bavDiff = r1.bavBindusInHouse - r2.bavBindusInHouse;

    let dominantPartner: 'person1' | 'person2' | 'balanced' = 'balanced';
    let dominantLabelHi = 'संतुलित';
    let influenceNoteHi = `दोनों का ${r1.nameHi} षड्बल लगभग समान है — इस ग्रह के क्षेत्र में सहज तालमेल रहेगा।`;

    if (rupasDiff >= 0.35) {
      dominantPartner = 'person1';
      dominantLabelHi = `${name1} प्रबल`;
      influenceNoteHi = `${name1} का ${r1.nameHi} (+${rupasDiff.toFixed(2)} रूपा अधिक) प्रबल होने से ${PLANET_DOMAIN_ROLE_HI[key]} में ${name1} की दिशा प्रमुख रहेगी।`;
    } else if (rupasDiff <= -0.35) {
      dominantPartner = 'person2';
      dominantLabelHi = `${name2} प्रबल`;
      influenceNoteHi = `${name2} का ${r2.nameHi} (+${Math.abs(rupasDiff).toFixed(2)} रूपा अधिक) प्रबल होने से ${PLANET_DOMAIN_ROLE_HI[key]} में ${name2} की दिशा प्रमुख रहेगी।`;
    }

    return {
      key,
      nameHi: r1.nameHi,
      symbol: r1.symbol,
      domainRoleHi: PLANET_DOMAIN_ROLE_HI[key],
      person1: r1,
      person2: r2,
      rupasDiff,
      bavDiff,
      dominantPartner,
      dominantLabelHi,
      influenceNoteHi,
    };
  });

  // 12-House Ashtakavarga SAV Comparison
  const houseSavComparisons: PartnerHouseSavComparison[] = av1.houses.map((h1, idx) => {
    const h2 = av2.houses[idx];
    const savDiff = h1.savBindus - h2.savBindus;
    const sphere: 'domestic' | 'professional' | 'spiritual' = domesticHouses.includes(
      h1.houseNumber
    )
      ? 'domestic'
      : profHouses.includes(h1.houseNumber)
      ? 'professional'
      : 'spiritual';
    const sphereLabelHi =
      sphere === 'domestic'
        ? 'घरेलू'
        : sphere === 'professional'
        ? 'पेशेवर'
        : 'आध्यात्मिक/भाग्य';

    let dominantPartner: 'person1' | 'person2' | 'balanced' = 'balanced';
    let dominantLabelHi = 'समान';
    if (savDiff >= 3) {
      dominantPartner = 'person1';
      dominantLabelHi = name1;
    } else if (savDiff <= -3) {
      dominantPartner = 'person2';
      dominantLabelHi = name2;
    }

    return {
      houseNumber: h1.houseNumber,
      titleHi: h1.titleHi,
      domainHi: h1.domainHi,
      sphere,
      sphereLabelHi,
      person1Sav: h1.savBindus,
      person2Sav: h2.savBindus,
      savDiff,
      dominantPartner,
      dominantLabelHi,
    };
  });

  return {
    person1Name: name1,
    person2Name: name2,
    shadbala1,
    shadbala2,
    av1,
    av2,
    overallShadbalaLeader,
    overallShadbalaLeaderLabelHi,
    shadbalaGapRupas,
    domesticSav1,
    domesticSav2,
    domesticScore1,
    domesticScore2,
    domesticLeader: domRes.leader,
    domesticLeaderLabelHi: domRes.labelHi,
    domesticHeadlineHi,
    domesticSummaryHi,
    professionalSav1,
    professionalSav2,
    professionalScore1,
    professionalScore2,
    professionalLeader: profRes.leader,
    professionalLeaderLabelHi: profRes.labelHi,
    professionalHeadlineHi,
    professionalSummaryHi,
    domesticDomains,
    professionalDomains,
    planetComparisons,
    houseSavComparisons,
    shadbalaScriptures: SHADBALA_SCRIPTURES,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateKundaliGrahaPowerReport(
  ...args: Parameters<typeof calculateKundaliGrahaPowerReportCore>
): ReturnType<typeof calculateKundaliGrahaPowerReportCore> {
  return withPlain(attachGrahaPowerPlain, calculateKundaliGrahaPowerReportCore(...args));
}

export function calculateCouplePowerDominanceReport(
  ...args: Parameters<typeof calculateCouplePowerDominanceReportCore>
): ReturnType<typeof calculateCouplePowerDominanceReportCore> {
  return withPlain(attachCouplePlain, calculateCouplePowerDominanceReportCore(...args));
}
