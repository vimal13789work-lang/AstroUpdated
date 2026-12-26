import { isHidden } from '../data/unverifiedFeatures';
import { attachTimingPlain, type PlainReading, withPlain } from './plainReading';
/**
 * Kundali & Grah Gochar Timing Engine (कुंडली व गोचर कार्य मुहूर्त निर्णय इंजन)
 * Evaluates whether the current time / day / week / month / quarter is favorable
 * for major life activities based on the native's birth chart, active Dasha,
 * real-time planetary transits (Grah Gochar), and Panchang limbs.
 */

import { CityLocation } from '../data/indianCities';
import {
  calculateVedicKundali,
  KundaliData,
  NAKSHATRA_NAMES_HI,
  RASHI_NAMES_HI,
} from './vedicKundali';
import {
  calculateVedicPanchang,
  formatTimeShortHi,
  PanchangData,
  TimeWindow,
} from './vedicPanchang';
import { calculateAshtakavarga } from './ashtakavarga';
import { calculateVimshottariDasha } from './vimshottariDasha';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  evaluateGocharVedhaAndAshtakavarga,
  evaluateSpecialMuhuratYogas,
  SevenGrahaKey,
  SpecialMuhuratItem,
} from './advancedParashariEngine';

export const PLANET_NAMES_EN: Record<string, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

export const RASHI_NAMES_EN: string[] = [
  'Aries', 'Taurus', 'Gemini', 'Cancer',
  'Leo', 'Virgo', 'Libra', 'Scorpio',
  'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

export type TimingActivityId =
  | 'purchase_land'
  | 'purchase_flat'
  | 'purchase_car'
  | 'purchase_electronics'
  | 'finance_risk'
  | 'career_growth'
  | 'leadership_luck'
  | 'start_with_spouse'
  | 'partnership_venture';

export type TimingHorizonId = 'now' | 'today' | 'week' | 'month' | 'quarter';

export interface TimingActivityMeta {
  id: TimingActivityId;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  icon: string;
  primaryHouse: number;
  karakaPlanets: string[];
  beneficDeityHi: string;
  favorableDescriptionHi: string;
  favorableDescriptionEn: string;
}

export const TIMING_ACTIVITIES: TimingActivityMeta[] = [
  {
    id: 'purchase_land',
    titleHi: 'भूमि व प्लॉट क्रय',
    titleEn: 'Purchase Land / Plot',
    subtitleHi: 'अचल संपत्ति, कृषि या आवासीय भूमि एवं रजिस्ट्री',
    subtitleEn: 'Real estate, residential plot & land registration',
    icon: 'landscape',
    primaryHouse: 4,
    karakaPlanets: ['mars', 'saturn'],
    beneficDeityHi: 'भूमिपुत्र मंगल व वराहरूप विष्णु',
    favorableDescriptionHi:
      'चतुर्थ भाव (भूमि), मंगल (भूमि कारक) व शनि की अनुकूल गोचर स्थिति में भूमि क्रय चिरस्थायी लाभ देता है।',
    favorableDescriptionEn:
      'Harmonious transits of 4th house and Mars (Bhumi Karaka) ensure lasting property appreciation.',
  },
  {
    id: 'purchase_flat',
    titleHi: 'फ्लैट क्रय व गृह प्रवेश',
    titleEn: 'Purchase Flat & Griha Pravesh',
    subtitleHi: 'नया मकान, अपार्टमेंट, गृह वास्तु शांति व प्रवेश',
    subtitleEn: 'Apartment purchase, housewarming & Vastu peace',
    icon: 'home',
    primaryHouse: 4,
    karakaPlanets: ['venus', 'jupiter', 'mars'],
    beneficDeityHi: 'माँ लक्ष्मी, वास्तु पुरुष व भगवान शिव',
    favorableDescriptionHi:
      'शुक्र, गुरु व चतुर्थेश की शुभ दृष्टि में गृह क्रय या प्रवेश परिवार में सुख, शांति व संवृद्धि लाता है।',
    favorableDescriptionEn:
      'Fortified Venus, Jupiter and 4th house ensure peace, family joy, and domestic flourishing.',
  },
  {
    id: 'purchase_car',
    titleHi: 'कार व वाहन क्रय',
    titleEn: 'Purchase Car / Vehicle',
    subtitleHi: 'चार पहिया, दुपहिया या व्यावसायिक वाहन क्रय',
    subtitleEn: 'Cars, two-wheelers, EV or commercial vehicles',
    icon: 'directions_car',
    primaryHouse: 4,
    karakaPlanets: ['venus', 'mercury'],
    beneficDeityHi: 'माँ लक्ष्मी व भगवान विश्वकर्मा',
    favorableDescriptionHi:
      'शुक्र (वाहन कारक) व चतुर्थ भाव की शुभ स्थिति में वाहन क्रय यात्रा को निरापद, सुरक्षित व आनंदमय बनाता है।',
    favorableDescriptionEn:
      'Auspicious Venus and 4th lord alignment bring safe, prestigious, and trouble-free journeys.',
  },
  {
    id: 'purchase_electronics',
    titleHi: 'इलेक्ट्रॉनिक्स, गैजेट्स व धातु',
    titleEn: 'Electronics, Tech & Gold',
    subtitleHi: 'लैपटॉप, मोबाइल, होम एप्लायंस, स्वर्ण व आभूषण',
    subtitleEn: 'Smartphones, computers, appliances & precious metals',
    icon: 'devices',
    primaryHouse: 2,
    karakaPlanets: ['mercury', 'rahu', 'jupiter'],
    beneficDeityHi: 'श्री गणेश व कुबेर देव',
    favorableDescriptionHi:
      'बुध (प्रौद्योगिकी) व गुरु (स्वर्ण/धन) की अनुकूलता से खरीदे गए उपकरण दीर्घायु व फलदायी सिद्ध होते हैं।',
    favorableDescriptionEn:
      'Strong Mercury (tech) and Jupiter (precious assets) support durable and trouble-free acquisitions.',
  },
  {
    id: 'finance_risk',
    titleHi: 'वित्तीय जोखिम व निवेश',
    titleEn: 'Financial Growth & Trading Risk',
    subtitleHi: 'शेयर बाजार, म्यूचुअल फंड, व्यापारिक जोखिम व बड़ा निवेश',
    subtitleEn: 'Equity trading, high-growth investments & capital venture',
    icon: 'trending_up',
    primaryHouse: 2,
    karakaPlanets: ['jupiter', 'mercury', 'sun'],
    beneficDeityHi: 'महालक्ष्मी व भगवान नारायण',
    favorableDescriptionHi:
      '२रे (धन), ५वें (बुद्धि/सट्टेबाजी) व ११वें (लाभ) भाव के गोचर में लिए गए जोखिम प्रचुर लाभ प्रदान करते हैं।',
    favorableDescriptionEn:
      'Synchronized 2nd, 5th, and 11th houses activate speculative intuition and wealth multiplication.',
  },
  {
    id: 'career_growth',
    titleHi: 'करियर वृद्धि व जॉब स्विच',
    titleEn: 'Career Growth & Job Switch',
    subtitleHi: 'पदोन्नति, नया प्रोजेक्ट, वेतन वृद्धि व नई नौकरी आरंभ',
    subtitleEn: 'Promotions, interviews, salary negotiations & career shifts',
    icon: 'rocket_launch',
    primaryHouse: 10,
    karakaPlanets: ['sun', 'saturn', 'jupiter'],
    beneficDeityHi: 'भगवान सूर्य देव व कर्मफलदाता शनि',
    favorableDescriptionHi:
      'दशम भाव (कर्म) व सूर्य की शुभ दृष्टि पदोन्नति, अधिकारियों की कृपा व आजीविका में स्थिरता दिलाती है।',
    favorableDescriptionEn:
      'Sun and 10th house strength empower successful interviews, leadership recognition, and authority.',
  },
  {
    id: 'leadership_luck',
    titleHi: 'नेतृत्व व भाग्य सहयोग',
    titleEn: 'Leadership & Divine Luck',
    subtitleHi: 'प्रशासनिक प्रभाव, मान-सम्मान, चुनाव व भाग्य अनुकूलता',
    subtitleEn: 'Authority, social influence, elections & planetary luck',
    icon: 'military_tech',
    primaryHouse: 9,
    karakaPlanets: ['sun', 'mars', 'jupiter'],
    beneficDeityHi: 'देवगुरु बृहस्पति व गायत्री माता',
    favorableDescriptionHi:
      'नवम भाव (भाग्य) व लग्न पर शुभ गोचर से अप्रत्याशित दैवीय सहायता व सामाजिक प्रतिष्ठा की प्राप्ति होती है।',
    favorableDescriptionEn:
      '9th house (Bhagya) and 1st house (Lagna) synergy triggers serendipitous breakthroughs and high aura.',
  },
  {
    id: 'start_with_spouse',
    titleHi: 'पत्नी व परिवार संग शुरुआत',
    titleEn: 'Venture with Spouse / Family',
    subtitleHi: 'दंपति संयुक्त निवेश, पारिवारिक योजना या शुभ कार्य आरंभ',
    subtitleEn: 'Joint spousal projects, family investments & beginnings',
    icon: 'volunteer_activism',
    primaryHouse: 7,
    karakaPlanets: ['venus', 'jupiter', 'moon'],
    beneficDeityHi: 'उमा-महेश्वर व राधा-कृष्ण',
    favorableDescriptionHi:
      'सप्तम भाव (जीवनसाथी) व चतुर्थ भाव (परिवार) का सामंजस्य संयुक्त कार्यों में अभूतपूर्व प्रेम व समृद्धि देता है।',
    favorableDescriptionEn:
      'Harmonious 7th and 4th house energies ensure deep marital alignment and joint prosperity.',
  },
  {
    id: 'partnership_venture',
    titleHi: 'मित्रों संग पार्टनरशिप',
    titleEn: 'Partnership with Friends / Allies',
    subtitleHi: 'व्यावसायिक साझेदारी, अनुबंध हस्ताक्षर व संयुक्त व्यापार',
    subtitleEn: 'Business contracts, co-founder agreements & alliances',
    icon: 'handshake',
    primaryHouse: 7,
    karakaPlanets: ['mercury', 'jupiter', 'saturn'],
    beneficDeityHi: 'भगवान विष्णु व मित्र देव',
    favorableDescriptionHi:
      'सप्तम भाव (साझेदारी) व एकादश भाव (मित्र/लाभ) के शुभ गोचर में शुरू हुई पार्टनरशिप दीर्घकालिक व लाभप्रद रहती है।',
    favorableDescriptionEn:
      'Solid 7th and 11th houses guard against disputes and establish ethical, lucrative joint ventures.',
  },
];

export interface BeneficialPlanetAnalysis {
  planetKey: string;
  nameHi: string;
  nameEn: string;
  symbol: string;
  isYogakaraka: boolean;
  roleSummaryHi: string;
  roleSummaryEn: string;
  natalPlacementSummaryHi: string;
  natalPlacementSummaryEn: string;
  currentGocharStatusHi: string;
  currentGocharStatusEn: string;
  activationGuidanceHi: string;
  activationGuidanceEn: string;
  favorableGemstoneOrMetalHi: string;
  favorableGemstoneOrMetalEn: string;
  favorableColorHi: string;
  favorableColorEn: string;
  favorableDirectionHi: string;
  favorableDirectionEn: string;
  favorableMantraHi: string;
}

export interface ClassicalScriptureReference {
  textNameHi: string;
  textNameEn: string;
  chapterOrContextHi: string;
  chapterOrContextEn: string;
  shlokaSanskrit?: string;
  meaningHi: string;
  meaningEn: string;
  ruleApplicationHi: string;
  ruleApplicationEn: string;
}

export interface DetailedAstrologicalReason {
  headlineHi: string;
  headlineEn: string;
  keyDriversHi: string[];
  keyDriversEn: string[];
  houseAndLordFactorHi: string;
  houseAndLordFactorEn: string;
  transitTriggerHi: string;
  transitTriggerEn: string;
  lunarCycleFactorHi: string;
  lunarCycleFactorEn: string;
}

export interface ExpectedEffectsAnalysis {
  positiveGainsHi: string[];
  positiveGainsEn: string[];
  risksAndPitfallsHi: string[];
  risksAndPitfallsEn: string[];
}

export interface TimingRemedyItem {
  type: 'daan' | 'japa' | 'puja' | 'ratna';
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  icon: string;
}

export interface TimingPrecautionItem {
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  icon: string;
}

export interface TimingEvaluationResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  activityId: TimingActivityId;
  horizon: TimingHorizonId;
  overallScore: number; // 0 to 100
  verdict: 'favorable' | 'moderate' | 'cautious';
  verdictTitleHi: string;
  verdictTitleEn: string;
  verdictDescriptionHi: string;
  verdictDescriptionEn: string;
  kundaliHouseFactor: {
    houseNumber: number;
    houseLordHi: string;
    houseLordEn: string;
    houseRashiHi: string;
    strengthStatus: 'strong' | 'average' | 'vulnerable';
    analysisHi: string;
    analysisEn: string;
  };
  gocharAlignments: {
    planetKey: string;
    planetNameHi: string;
    planetNameEn: string;
    transitRashiHi: string;
    transitRashiEn: string;
    transitHouseFromMoon: number;
    transitHouseFromLagna: number;
    isFavorableForActivity: boolean;
    effectNoteHi: string;
    effectNoteEn: string;
    // Advanced Parashari Gochar telemetry
    vedhaStatus?: 'none' | 'obstructed' | 'vipreet-relief';
    vedhaSummaryHi?: string;
    vedhaSummaryEn?: string;
    bavBindus?: number;
    savBindus?: number;
    kakshyaNumber?: number;
    kakshyaLordHi?: string;
    kakshyaLordEn?: string;
    hasKakshyaBindu?: boolean;
    isTransitRetrograde?: boolean;
    isTransitCombust?: boolean;
  }[];
  tarabala: {
    taraNumber: number;
    taraNameHi: string;
    taraNameEn: string;
    isFavorable: boolean;
    descriptionHi: string;
    descriptionEn: string;
  };
  chandrabala: {
    houseDistance: number;
    isFavorable: boolean;
    descriptionHi: string;
    descriptionEn: string;
  };
  panchangHighlights: {
    limbHi: string;
    limbEn: string;
    valueHi: string;
    isBenefic: boolean;
    noteHi: string;
  }[];
  bestTimeSlotsToday: {
    id: string;
    titleHi: string;
    titleEn: string;
    timeRange: string;
    type: 'abhijit' | 'choghadiya' | 'hora';
    score: number;
    guidanceHi: string;
    guidanceEn: string;
  }[];
  horizonForecast: {
    date: Date;
    dateKey: string;
    dayLabelHi: string;
    dayLabelEn: string;
    score: number;
    verdict: 'favorable' | 'moderate' | 'cautious';
    tithiHi: string;
    nakshatraHi: string;
    isOptimalForAction: boolean;
    summaryHi: string;
  }[];
  partnerSynergy?: {
    partnerName: string;
    jointScore: number;
    partnerTarabalaHi: string;
    synergyVerdictHi: string;
    synergyVerdictEn: string;
  };
  remedyAndSankalp: {
    sankalpMantraHi: string;
    deityHi: string;
    practicalTipHi: string;
    practicalTipEn: string;
  };
  detailedReason: DetailedAstrologicalReason;
  expectedEffects: ExpectedEffectsAnalysis;
  mostBeneficialPlanet: BeneficialPlanetAnalysis;
  remediesList: TimingRemedyItem[];
  precautionsList: TimingPrecautionItem[];
  classicalReferences: ClassicalScriptureReference[];
  advancedMetrics?: {
    dashaResonance: {
      mahadashaHi: string;
      mahadashaEn: string;
      antardashaHi: string;
      antardashaEn: string;
      pratyantardashaHi: string;
      scoreDelta: number;
      verdictHi: string;
      verdictEn: string;
    };
    shadbalaHighlights: {
      houseLordRupas: number;
      houseLordRequiredRupas: number;
      houseLordRatio: number;
      houseLordIshta: number;
      houseLordKashta: number;
      strongestPlanetHi: string;
      strongestPlanetEn: string;
      strongestRupas: number;
      primaryHouseSavBindus: number;
    };
    functionalContext: {
      yogakarakaHi: string;
      yogakarakaEn: string;
      badhakaHouse: number;
      badhakeshHi: string;
      badhakeshEn: string;
      houseLordRoleHi: string;
      houseLordRoleEn: string;
    };
    specialMuhuratYogas: SpecialMuhuratItem[];
    vedhaBlockedCount: number;
    vipreetReliefCount: number;
    kakshyaBinduActiveCount: number;
    scoreBreakdown: {
      labelHi: string;
      labelEn: string;
      delta: number;
      detailHi: string;
      detailEn: string;
    }[];
  };
}

const TARA_NAMES: { hi: string; en: string; good: boolean }[] = [
  { hi: 'जन्म तारा (तनाव/आत्म-केंद्रित)', en: 'Janma (Neutral/Sensitive)', good: false },
  { hi: 'सम्पत् तारा (अत्यंत धनप्रद)', en: 'Sampat (Wealth & Abundance)', good: true },
  { hi: 'विपत् तारा (बाधा व हानि कारक)', en: 'Vipat (Obstacle & Caution)', good: false },
  { hi: 'क्षेम तारा (कल्याणकारी व रक्षक)', en: 'Kshema (Wellbeing & Security)', good: true },
  { hi: 'प्रत्यरि तारा (शत्रुता व विलंब)', en: 'Pratyak (Friction & Delay)', good: false },
  { hi: 'साधक तारा (कार्य सिद्धि कारक)', en: 'Sadhaka (Success & Attainment)', good: true },
  { hi: 'निधन तारा (कठिन व वर्जित)', en: 'Naidhana (Severe Caution)', good: false },
  { hi: 'मित्र तारा (सुखद व फलदायी)', en: 'Mitra (Friendly & Auspicious)', good: true },
  { hi: 'परम मित्र तारा (सर्वोत्तम सिद्धि)', en: 'Parama Mitra (Supreme Favor)', good: true },
];

/**
 * Evaluates timing for any chosen activity using real astronomical calculations.
 */
function evaluateKundaliGocharTimingCore(params: {
  nativeChart: KundaliData;
  panchang: PanchangData;
  selectedDate: Date;
  city: CityLocation;
  activityId: TimingActivityId;
  horizon: TimingHorizonId;
  partnerChart?: KundaliData;
  partnerName?: string;
}): TimingEvaluationResult {
  const {
    nativeChart,
    panchang,
    selectedDate,
    city,
    activityId,
    horizon,
    partnerChart,
    partnerName,
  } = params;

  const activity =
    TIMING_ACTIVITIES.find((a) => a.id === activityId) || TIMING_ACTIVITIES[0];

  // 1. Calculate Live Planetary Transit (Gochar) for selectedDate
  const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(selectedDate.getHours()).padStart(2, '0')}:${String(selectedDate.getMinutes()).padStart(2, '0')}`;

  const transitChart = calculateVedicKundali({
    name: 'Current Gochar',
    birthDateStr: dateStr,
    birthTimeStr: timeStr,
    city,
  });

  const nativeMoon = nativeChart.planets.find((p) => p.key === 'moon') || {
    rashiIndex: 0,
    nakshatraIndex: 0,
  };

  const transitMoon = transitChart.planets.find((p) => p.key === 'moon') || {
    rashiIndex: 0,
    nakshatraIndex: 0,
  };

  // 2. Tarabala Calculation (9 Trikona Tara cycle)
  const taraRaw =
    (transitMoon.nakshatraIndex - nativeMoon.nakshatraIndex + 27) % 9;
  const taraMeta = TARA_NAMES[taraRaw] || TARA_NAMES[1];
  const isTarabalaGood = taraMeta.good;

  // 3. Chandrabala Calculation (House distance of transit Moon from native Moon)
  const chandraDistance =
    ((transitMoon.rashiIndex - nativeMoon.rashiIndex + 12) % 12) + 1;
  // 1, 3, 6, 7, 10, 11 are classical auspicious Chandrabala houses
  const isChandrabalaGood = [1, 3, 6, 7, 10, 11].includes(chandraDistance);

  // 4. Primary House Analysis in Native Chart
  const primaryHouseIdx = activity.primaryHouse - 1;
  const houseRashiIdx = (nativeChart.lagnaRashiIndex + primaryHouseIdx) % 12;
  const houseRashiNameHi = RASHI_NAMES_HI[houseRashiIdx] || 'मेष';

  // Lord of house
  const RASHI_LORDS: Record<number, { key: string; nameHi: string; nameEn: string }> = {
    0: { key: 'mars', nameHi: 'मंगल', nameEn: 'Mars' },
    1: { key: 'venus', nameHi: 'शुक्र', nameEn: 'Venus' },
    2: { key: 'mercury', nameHi: 'बुध', nameEn: 'Mercury' },
    3: { key: 'moon', nameHi: 'चंद्रमा', nameEn: 'Moon' },
    4: { key: 'sun', nameHi: 'सूर्य', nameEn: 'Sun' },
    5: { key: 'mercury', nameHi: 'बुध', nameEn: 'Mercury' },
    6: { key: 'venus', nameHi: 'शुक्र', nameEn: 'Venus' },
    7: { key: 'mars', nameHi: 'मंगल', nameEn: 'Mars' },
    8: { key: 'jupiter', nameHi: 'गुरु', nameEn: 'Jupiter' },
    9: { key: 'saturn', nameHi: 'शनि', nameEn: 'Saturn' },
    10: { key: 'saturn', nameHi: 'शनि', nameEn: 'Saturn' },
    11: { key: 'jupiter', nameHi: 'गुरु', nameEn: 'Jupiter' },
  };
  const houseLord = RASHI_LORDS[houseRashiIdx] || RASHI_LORDS[0];

  // 4B. Advanced Parashari Engines (Shadbala, Functional Nature, Ashtakavarga, Gochar Vedha + Kakshya, Dasha, Special Muhurat)
  const ashtakavarga = calculateAshtakavarga(nativeChart);
  const shadbalaReport = calculateFullShadbala(nativeChart);
  const functionalAnalysis = analyzeLagnaFunctionalNature(nativeChart);
  const advancedGocharMap = evaluateGocharVedhaAndAshtakavarga(
    nativeChart,
    transitChart,
    ashtakavarga
  );
  const specialMuhuratReport = evaluateSpecialMuhuratYogas(
    panchang,
    transitChart,
    activityId
  );

  // Active Vimshottari Dasha Resonance for selectedDate
  const dashaResult = calculateVimshottariDasha(
    {
      birthDateStr: nativeChart.birthDateStr,
      birthTimeStr: nativeChart.birthTimeStr,
      cityId: nativeChart.city.id,
      cityNameHi: nativeChart.city.nameHi,
      tzOffset: nativeChart.city.tzOffset,
      isDefault: false,
    },
    selectedDate
  );
  const activeMdKey = dashaResult.activeMahadasha.planet.key;
  const activeAdKey = dashaResult.activeAntardasha.planet.key;
  const activePdKey = dashaResult.activePratyantardasha.planet.key;

  let dashaScoreDelta = 0;
  const scoreDashaPlanet = (pk: string, weight: number) => {
    let delta = 0;
    const fProf = functionalAnalysis.profiles[pk as keyof typeof functionalAnalysis.profiles];
    if (pk === houseLord.key) delta += 6 * weight;
    if (activity.karakaPlanets.includes(pk)) delta += 4 * weight;
    if (fProf?.isYogakaraka) delta += 5 * weight;
    else if (fProf?.isFunctionalBenefic) delta += 3 * weight;
    else if (fProf?.role === 'dusthana-malefic') delta -= 3 * weight;
    if (fProf?.isBadhakesh && pk !== houseLord.key) delta -= 3 * weight;
    return delta;
  };
  dashaScoreDelta = Math.round(
    Math.max(
      -12,
      Math.min(
        14,
        scoreDashaPlanet(activeMdKey, 0.9) +
          scoreDashaPlanet(activeAdKey, 1.1) +
          scoreDashaPlanet(activePdKey, 0.4)
      )
    )
  );

  const dashaVerdictHi =
    dashaScoreDelta >= 6
      ? `वर्तमान ${dashaResult.activeMahadasha.planet.nameHi}–${dashaResult.activeAntardasha.planet.nameHi} दशा आपके ${activity.primaryHouse}वें भाव व लग्न के लिए अत्यंत सहयोगी है।`
      : dashaScoreDelta >= 0
        ? `${dashaResult.activeMahadasha.planet.nameHi}–${dashaResult.activeAntardasha.planet.nameHi} दशा संतुलित गति दे रही है; शुभ गोचर व मुहूर्त चयन से श्रेष्ठ सिद्धि मिलेगी।`
        : `${dashaResult.activeMahadasha.planet.nameHi}–${dashaResult.activeAntardasha.planet.nameHi} दशा संवेदनशील चरण में है — धैर्य, लिखित सत्यापन व उपाय के साथ आगे बढ़ें।`;

  const dashaVerdictEn =
    dashaScoreDelta >= 6
      ? `Active ${PLANET_NAMES_EN[activeMdKey] || activeMdKey}–${PLANET_NAMES_EN[activeAdKey] || activeAdKey} Dasha strongly resonates with House ${activity.primaryHouse} and your Lagna.`
      : dashaScoreDelta >= 0
        ? `Active ${PLANET_NAMES_EN[activeMdKey] || activeMdKey}–${PLANET_NAMES_EN[activeAdKey] || activeAdKey} Dasha is steady; lean on auspicious Muhurat windows.`
        : `Active ${PLANET_NAMES_EN[activeMdKey] || activeMdKey}–${PLANET_NAMES_EN[activeAdKey] || activeAdKey} Dasha asks for heightened due diligence and remedies.`;

  // Natal House Strength Bonus via SAV + Shadbala of House Lord
  const primaryHouseSavBindus =
    ashtakavarga.houses[primaryHouseIdx]?.savBindus ?? 28;
  const houseLordShadbala =
    shadbalaReport.planets[houseLord.key as SevenGrahaKey];
  const houseLordFuncProfile =
    functionalAnalysis.profiles[houseLord.key as keyof typeof functionalAnalysis.profiles];

  let natalFoundationDelta = 0;
  if (primaryHouseSavBindus >= 30) natalFoundationDelta += 5;
  else if (primaryHouseSavBindus <= 24) natalFoundationDelta -= 4;
  if (houseLordShadbala) {
    if (houseLordShadbala.strengthRatio >= 1.15) natalFoundationDelta += 4;
    else if (houseLordShadbala.strengthRatio < 0.85) natalFoundationDelta -= 3;
  }

  // 5. Vedha-Aware + Ashtakavarga BAV/SAV + Kakshya Gochar Alignments
  const gocharAlignments: TimingEvaluationResult['gocharAlignments'] = [];
  let gocharScoreDelta = 0;
  let vedhaBlockedCount = 0;
  let vipreetReliefCount = 0;
  let kakshyaBinduActiveCount = 0;

  const keyPlanetsToTrack: SevenGrahaKey[] = [
    'jupiter',
    'saturn',
    'mars',
    'sun',
    'venus',
    'mercury',
  ];

  keyPlanetsToTrack.forEach((pk) => {
    const tp = transitChart.planets.find((p) => p.key === pk);
    const adv = advancedGocharMap[pk];
    if (!tp || !adv) return;

    const houseFromMoon = adv.houseFromMoon;
    const houseFromLagna = adv.houseFromLagna;
    const isActivityKaraka =
      activity.karakaPlanets.includes(pk) || pk === houseLord.key;

    if (adv.vedhaStatus === 'obstructed') vedhaBlockedCount += 1;
    if (adv.vedhaStatus === 'vipreet-relief') vipreetReliefCount += 1;
    if (adv.hasKakshyaBindu) kakshyaBinduActiveCount += 1;

    // Effective favorability considers classical Gochar + Vedha + BAV bindus + Kakshya
    const isFavorable =
      adv.netTransitQuality === 'excellent' ||
      adv.netTransitQuality === 'favorable' ||
      (adv.isEffectiveGocharFavorable && adv.bavBindus >= 4);

    // Weighted contribution to overall Gochar score
    let pDelta = 0;
    const baseWeight =
      pk === 'jupiter' ? 7 : pk === 'saturn' ? 6 : isActivityKaraka ? 6 : 3;

    if (adv.isEffectiveGocharFavorable) {
      pDelta += baseWeight;
    } else if (adv.vedhaStatus === 'obstructed') {
      // Vedha neutralizes the favorable Gochar house!
      pDelta -= 2;
    } else if (adv.vedhaStatus === 'vipreet-relief') {
      // Vipreet Vedha softens an unfavorable house
      pDelta += 1;
    } else {
      pDelta -= isActivityKaraka ? 3 : 1;
    }

    // Ashtakavarga BAV (0..8) & Kakshya Bindu refinement
    if (adv.bavBindus >= 5) pDelta += isActivityKaraka ? 3 : 2;
    else if (adv.bavBindus <= 2) pDelta -= isActivityKaraka ? 3 : 2;

    if (adv.hasKakshyaBindu) pDelta += isActivityKaraka ? 2 : 1;
    if (tp.isCombust && isActivityKaraka) pDelta -= 3;

    gocharScoreDelta += pDelta;

    // Detailed bilingual effect notes combining classical meaning + Vedha + BAV + Kakshya
    let baseNoteHi = '';
    let baseNoteEn = '';

    if (pk === 'jupiter') {
      baseNoteHi = isFavorable
        ? `गुरु का ${houseFromMoon}वें भाव में शुभ गोचर: ज्ञान, धन वृद्धि व दैवीय संरक्षण।`
        : `गुरु गोचर (${houseFromMoon}वाँ भाव): अनुशासित सलाह व धैर्य से कार्य करें।`;
      baseNoteEn = isFavorable
        ? `Jupiter in H${houseFromMoon} expands wisdom, fortune and protective grace.`
        : `Jupiter in H${houseFromMoon} calls for disciplined counsel.`;
    } else if (pk === 'saturn') {
      baseNoteHi = isFavorable
        ? `शनि का ${houseFromMoon}वें भाव में गोचर: स्थायी संपत्ति, कर्म सिद्धि व दीर्घकालीन स्थिरता।`
        : `शनि गोचर (${houseFromMoon}वाँ भाव): धैर्य, सतर्कता व पूर्ण दस्तावेजीकरण आवश्यक।`;
      baseNoteEn = isFavorable
        ? `Saturn in H${houseFromMoon} supports durable assets and disciplined grit.`
        : `Saturn in H${houseFromMoon} advises patience and written diligence.`;
    } else if (pk === 'mars') {
      baseNoteHi = isFavorable
        ? `मंगल का ${houseFromMoon}वें भाव में गोचर: भूमि, पराक्रम व त्वरित निष्पादन हेतु शक्तिवर्धक।`
        : `मंगल गोचर (${houseFromMoon}वाँ भाव): आवेग व विवाद टालकर संतुलित कदम उठाएँ।`;
      baseNoteEn = isFavorable
        ? `Mars in H${houseFromMoon} empowers real estate, courage and decisive execution.`
        : `Mars in H${houseFromMoon} cautions against hasty friction or impulsive deals.`;
    } else if (pk === 'sun') {
      baseNoteHi = isFavorable
        ? `सूर्य का ${houseFromMoon}वें भाव में गोचर: राजकृपा, प्रतिष्ठा व नेतृत्व में अनुकूलता।`
        : `सूर्य गोचर (${houseFromMoon}वाँ भाव): विनम्र नेतृत्व अपनाएँ व अहंकार से बचें।`;
      baseNoteEn = isFavorable
        ? `Sun in H${houseFromMoon} elevates authority, clarity and leadership luck.`
        : `Sun in H${houseFromMoon} favors diplomatic collaboration without ego clash.`;
    } else if (pk === 'venus') {
      baseNoteHi = isFavorable
        ? `शुक्र का ${houseFromMoon}वें भाव में गोचर: वाहन, आवास सुख व दांपत्य सौहार्द में वृद्धि।`
        : `शुक्र गोचर (${houseFromMoon}वाँ भाव): विलासिता व अनियोजित व्यय पर संयम रखें।`;
      baseNoteEn = isFavorable
        ? `Venus in H${houseFromMoon} enriches vehicles, home harmony and agreements.`
        : `Venus in H${houseFromMoon} advises mindful budget discipline.`;
    } else {
      baseNoteHi = isFavorable
        ? `बुध का ${houseFromMoon}वें भाव में गोचर: व्यापारिक सूझबूझ, अनुबंध व तकनीकी लाभ।`
        : `बुध गोचर (${houseFromMoon}वाँ भाव): हस्ताक्षर व शर्तों की दोहरी जाँच अनिवार्य।`;
      baseNoteEn = isFavorable
        ? `Mercury in H${houseFromMoon} sharpens commerce, contracts and tech decisions.`
        : `Mercury in H${houseFromMoon} advises double-checking legal/technical clauses.`;
    }

    const noteHi = `${baseNoteHi} (${adv.summaryHi}${tp.isCombust ? ' · अस्त सावधानी' : ''}${tp.isRetrograde ? ' · वक्री' : ''})`;
    const noteEn = `${baseNoteEn} (${adv.summaryEn}${tp.isCombust ? ' · Combust' : ''}${tp.isRetrograde ? ' · Retrograde' : ''})`;

    gocharAlignments.push({
      planetKey: pk,
      planetNameHi: tp.nameHi || pk,
      planetNameEn: PLANET_NAMES_EN[pk] || pk,
      transitRashiHi: RASHI_NAMES_HI[tp.rashiIndex] || '',
      transitRashiEn: RASHI_NAMES_EN[tp.rashiIndex] || '',
      transitHouseFromMoon: houseFromMoon,
      transitHouseFromLagna: houseFromLagna,
      isFavorableForActivity: isFavorable,
      effectNoteHi: noteHi,
      effectNoteEn: noteEn,
      vedhaStatus: adv.vedhaStatus,
      vedhaSummaryHi: adv.summaryHi,
      vedhaSummaryEn: adv.summaryEn,
      bavBindus: adv.bavBindus,
      savBindus: adv.savBindus,
      kakshyaNumber: adv.kakshyaNumber,
      kakshyaLordHi: adv.kakshyaLordHi,
      kakshyaLordEn: adv.kakshyaLordEn,
      hasKakshyaBindu: adv.hasKakshyaBindu,
      isTransitRetrograde: tp.isRetrograde,
      isTransitCombust: tp.isCombust,
    });
  });

  // Clamp Gochar aggregate to keep balanced multi-factor scoring
  const boundedGocharDelta = Math.max(-18, Math.min(24, Math.round(gocharScoreDelta * 0.72)));

  // 6. Panchang Elements + Special Muhurat Yogas Score
  let panchangScoreDelta = 0;
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const isRahuKaalActiveNow = (() => {
    if (!rahuKaal) return false;
    const nowMin = selectedDate.getHours() * 60 + selectedDate.getMinutes();
    return nowMin >= rahuKaal.startMinutes && nowMin <= rahuKaal.endMinutes;
  })();

  const isAbhijitActiveNow = (() => {
    const abhijit = panchang.shubhMuhurats.find((m) => m.id === 'abhijit');
    if (!abhijit) return false;
    const nowMin = selectedDate.getHours() * 60 + selectedDate.getMinutes();
    return nowMin >= abhijit.startMinutes && nowMin <= abhijit.endMinutes;
  })();

  if (isAbhijitActiveNow) panchangScoreDelta += 14;
  if (isRahuKaalActiveNow) panchangScoreDelta -= 20;

  // Good Choghadiya bonus
  const nowMin = selectedDate.getHours() * 60 + selectedDate.getMinutes();
  const allChoghadiyas = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
  const currentChoghadiya = allChoghadiyas.find(
    (c: TimeWindow) => nowMin >= c.startMinutes && nowMin < c.endMinutes
  );
  if (
    currentChoghadiya &&
    (currentChoghadiya.quality === 'ati-shubh' ||
      currentChoghadiya.quality === 'shubh' ||
      currentChoghadiya.nameHi.includes('अमृत') ||
      currentChoghadiya.nameHi.includes('शुभ') ||
      currentChoghadiya.nameHi.includes('लाभ'))
  ) {
    panchangScoreDelta += 8;
  }

  // Tithi check: Rikta (4, 9, 14) or Amavasya (30) penalty for new purchases
  const tithiIndex = panchang.tithiNumber || 1;
  const isRiktaTithi = [4, 9, 14, 19, 24, 29].includes(tithiIndex);
  const isAmavasya = tithiIndex === 30 || panchang.pakshaHi.includes('अमावस्या');
  if (isRiktaTithi || isAmavasya) panchangScoreDelta -= 12;

  const specialYogaDelta = Math.max(-18, Math.min(18, specialMuhuratReport.netScoreDelta));

  // 7. Transparent Multi-Factor Score Synthesis
  const tarabalaDelta = isTarabalaGood ? 12 : -10;
  const chandrabalaDelta = isChandrabalaGood ? 10 : -10;

  const calculatedScore =
    50 +
    tarabalaDelta +
    chandrabalaDelta +
    boundedGocharDelta +
    dashaScoreDelta +
    natalFoundationDelta +
    panchangScoreDelta +
    specialYogaDelta;

  const scoreBreakdown = [
    {
      labelHi: 'ताराबल व चंद्रबल',
      labelEn: 'Tarabala & Chandrabala',
      delta: tarabalaDelta + chandrabalaDelta,
      detailHi: `${taraMeta.hi.split('(')[0].trim()} · चंद्र ${chandraDistance}वाँ भाव`,
      detailEn: `${taraMeta.en.split('(')[0].trim()} · Moon H${chandraDistance}`,
    },
    {
      labelHi: 'वेध-युक्त गोचर + BAV/कक्ष्या',
      labelEn: 'Vedha-Adjusted Gochar & BAV/Kakshya',
      delta: boundedGocharDelta,
      detailHi: `${vedhaBlockedCount > 0 ? `${vedhaBlockedCount} ग्रह वेध बाधित · ` : 'वेध-मुक्त · '}${kakshyaBinduActiveCount}/6 कक्ष्या बिंदु सक्रिय`,
      detailEn: `${vedhaBlockedCount > 0 ? `${vedhaBlockedCount} Vedha blocked · ` : 'Vedha-clear · '}${kakshyaBinduActiveCount}/6 Kakshya Bindus`,
    },
    {
      labelHi: 'सक्रिय विंशोत्तरी दशा सामंजस्य',
      labelEn: 'Active Vimshottari Dasha Resonance',
      delta: dashaScoreDelta,
      detailHi: `${dashaResult.activeMahadasha.planet.nameHi} महादशा · ${dashaResult.activeAntardasha.planet.nameHi} अन्तर्दशा`,
      detailEn: `${PLANET_NAMES_EN[activeMdKey] || activeMdKey} MD · ${PLANET_NAMES_EN[activeAdKey] || activeAdKey} AD`,
    },
    {
      labelHi: 'जन्मकुंडली षड्बल व SAV आधार',
      labelEn: 'Natal Shadbala & SAV Foundation',
      delta: natalFoundationDelta,
      detailHi: `${activity.primaryHouse}वाँ भाव SAV ${primaryHouseSavBindus} · ${houseLord.nameHi} ${houseLordShadbala?.totalRupas ?? '-'} रूप`,
      detailEn: `House ${activity.primaryHouse} SAV ${primaryHouseSavBindus} · ${houseLord.nameEn} ${houseLordShadbala?.totalRupas ?? '-'} Rupas`,
    },
    {
      labelHi: 'पंचांग व विशेष मुहूर्त योग',
      labelEn: 'Panchang & Special Muhurat Yogas',
      delta: panchangScoreDelta + specialYogaDelta,
      detailHi:
        specialMuhuratReport.items.length > 0
          ? specialMuhuratReport.items.map((i) => i.nameHi).slice(0, 2).join(', ')
          : isRahuKaalActiveNow
            ? 'राहुकाल सक्रिय'
            : isAbhijitActiveNow
              ? 'अभिजित मुहूर्त सक्रिय'
              : 'मानक पंचांग बल',
      detailEn:
        specialMuhuratReport.items.length > 0
          ? specialMuhuratReport.items.map((i) => i.nameEn).slice(0, 2).join(', ')
          : isRahuKaalActiveNow
            ? 'Rahu Kaal active'
            : isAbhijitActiveNow
              ? 'Abhijit Zenith active'
              : 'Standard Panchang alignment',
    },
  ];

  // Bound to 12..97
  const overallScore = Math.max(12, Math.min(97, Math.round(calculatedScore)));

  const verdict: TimingEvaluationResult['verdict'] =
    overallScore >= 72 ? 'favorable' : overallScore >= 48 ? 'moderate' : 'cautious';

  const verdictTitleHi =
    verdict === 'favorable'
      ? 'अति शुभ व अनुकूल समय'
      : verdict === 'moderate'
        ? 'मध्यम अनुकूल (सावधानी व शुभ होरा में करें)'
        : 'प्रतीक्षा श्रेयस्कर (राहुकाल/वेध/अशुभ योग से बचें)';

  const verdictTitleEn =
    verdict === 'favorable'
      ? 'Optimal & Favorable Window'
      : verdict === 'moderate'
        ? 'Moderate Alignment (Use Auspicious Hora)'
        : 'Cautionary Timing (Wait for Better Window)';

  const specialYogaNoteHi =
    specialMuhuratReport.auspiciousYogas.length > 0
      ? ` विशेष शुभ योग: ${specialMuhuratReport.auspiciousYogas.map((y) => y.nameHi).join(', ')}।`
      : specialMuhuratReport.cautionDoshas.length > 0
        ? ` सावधानी संकेत: ${specialMuhuratReport.cautionDoshas.map((d) => d.nameHi).join(', ')}।`
        : '';

  const specialYogaNoteEn =
    specialMuhuratReport.auspiciousYogas.length > 0
      ? ` Special Yoga active: ${specialMuhuratReport.auspiciousYogas.map((y) => y.nameEn).join(', ')}.`
      : specialMuhuratReport.cautionDoshas.length > 0
        ? ` Muhurat watchout: ${specialMuhuratReport.cautionDoshas.map((d) => d.nameEn).join(', ')}.`
        : '';

  const verdictDescriptionHi =
    verdict === 'favorable'
      ? `षड्बल, अष्टकवर्ग कक्ष्या, दशा (${dashaResult.activeMahadasha.planet.nameHi}–${dashaResult.activeAntardasha.planet.nameHi}) व वेध-मुक्त गोचर अनुसार "${activity.titleHi}" हेतु यह काल अत्यंत सकारात्मक है।${specialYogaNoteHi}`
      : verdict === 'moderate'
        ? `वर्तमान दशा व गोचर मिश्रित फल दे रहे हैं (${vedhaBlockedCount > 0 ? `${vedhaBlockedCount} ग्रह पर वेध प्रभाव सहित` : 'संतुलित अष्टकवर्ग बिंदु'}) — पूर्ण सिद्धि हेतु अभिजित मुहूर्त या अमृत/लाभ चौघड़िया चुनें।${specialYogaNoteHi}`
        : `वर्तमान में वेध/चंद्रबल/ताराबल अथवा पंचांग दोष (रिक्ता/भद्रा/राहुकाल) प्रभावी हैं। बड़े वित्तीय या कानूनी निर्णय आगामी उच्च-स्कोर दिवस तक टालना हितकर है।${specialYogaNoteHi}`;

  const verdictDescriptionEn =
    verdict === 'favorable'
      ? `Strong multi-factor confluence across Shadbala, Ashtakavarga BAV/Kakshya, active ${PLANET_NAMES_EN[activeMdKey] || activeMdKey}–${PLANET_NAMES_EN[activeAdKey] || activeAdKey} Dasha, and Vedha-clear transits for "${activity.titleEn}".${specialYogaNoteEn}`
      : verdict === 'moderate'
        ? `Mixed Parashari signals (${vedhaBlockedCount > 0 ? `${vedhaBlockedCount} Vedha obstruction(s)` : 'balanced BAV bindus'}). Restrict execution to peak Abhijit or Shubh/Labh Choghadiya hours.${specialYogaNoteEn}`
        : `Multi-layer astrological caution detected (Vedha, lunar vulnerability, or Panchang dosha) for "${activity.titleEn}". Waiting for an upcoming optimal day is advised.${specialYogaNoteEn}`;

  // 8. Partner Synergy Calculation (if partnerChart provided)
  let partnerSynergy: TimingEvaluationResult['partnerSynergy'] = undefined;
  if (partnerChart) {
    const partnerMoon = partnerChart.planets.find((p) => p.key === 'moon') || {
      nakshatraIndex: 0,
    };
    const partnerTaraRaw =
      (transitMoon.nakshatraIndex - partnerMoon.nakshatraIndex + 27) % 9;
    const partnerTaraMeta = TARA_NAMES[partnerTaraRaw] || TARA_NAMES[1];
    const partnerTarabalaGood = partnerTaraMeta.good;

    const jointScore = Math.round(
      overallScore * 0.55 + (partnerTarabalaGood ? 85 : 45) * 0.45
    );

    partnerSynergy = {
      partnerName: partnerName || 'जीवनसाथी / साझेदार',
      jointScore,
      partnerTarabalaHi: partnerTaraMeta.hi,
      synergyVerdictHi: partnerTarabalaGood
        ? `दोनों की कुंडलियों में गोचर अनुकूल है। संयुक्त रूप से कार्य आरंभ करना अत्यंत वृद्धिदायक रहेगा!`
        : `साझेदार की कुंडली में ताराबल थोड़ा संवेदनशील है; मुख्य निर्णय आपके हस्ताक्षर व नेतृत्व में करना शुभ रहेगा।`,
      synergyVerdictEn: partnerTarabalaGood
        ? `Dual-chart synergy is highly aligned! Starting together multiplies mutual luck and protection.`
        : `Partner's Tarabala suggests keeping primary contractual custody under your name.`,
    };
  }

  // 9. Best Time Slots for Today
  const bestTimeSlotsToday: TimingEvaluationResult['bestTimeSlotsToday'] = [];

  const abhijit = panchang.shubhMuhurats.find((m) => m.id === 'abhijit');
  if (abhijit) {
    bestTimeSlotsToday.push({
      id: 'slot-abhijit',
      titleHi: 'अभिजित मुहूर्त (सर्वदोष निवारक)',
      titleEn: 'Abhijit Muhurat (Highest Auspiciousness)',
      timeRange: `${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`,
      type: 'abhijit',
      score: 95,
      guidanceHi: 'भगवान विष्णु का चक्र काल; भूमि, वाहन, चेक हस्ताक्षर व नए कार्य हेतु सर्वश्रेष्ठ।',
      guidanceEn: 'Midday solar victory zenith; ideal for property, checks and launches.',
    });
  }

  allChoghadiyas
    .filter((c: TimeWindow) => c.quality === 'ati-shubh' || c.quality === 'shubh')
    .slice(0, 3)
    .forEach((c: TimeWindow, idx: number) => {
      bestTimeSlotsToday.push({
        id: `slot-choghadiya-${idx}`,
        titleHi: `${c.nameHi} चौघड़िया`,
        titleEn: `${c.nameHi} Choghadiya`,
        timeRange: `${formatTimeShortHi(c.startMinutes)} – ${formatTimeShortHi(c.endMinutes)}`,
        type: 'choghadiya',
        score: c.quality === 'ati-shubh' ? 90 : 86,
        guidanceHi: 'व्यापार, धन हस्तांतरण, वाहन क्रय व नए संपर्क स्थापित करने हेतु शुभ समय।',
        guidanceEn: 'Auspicious for payments, key purchases, and negotiations.',
      });
    });

  // 10. Horizon Forecast (Multi-factor Tarabala + Chandrabala + Moon SAV + Special Muhurat Yogas)
  const horizonForecast: TimingEvaluationResult['horizonForecast'] = [];
  const forecastDays = horizon === 'now' || horizon === 'today' ? 3 : horizon === 'week' ? 7 : horizon === 'month' ? 14 : 21;

  for (let offset = 0; offset < forecastDays; offset++) {
    const targetDate = new Date(selectedDate);
    targetDate.setDate(selectedDate.getDate() + offset);

    const targetPanchang = calculateVedicPanchang(targetDate, city);
    const targetMoonNakIdx = Math.floor(targetPanchang.moonLongitude / (360 / 27)) % 27;
    const targetMoonRashiIdx = Math.floor(targetPanchang.moonLongitude / 30) % 12;
    const targetTaraRaw = (targetMoonNakIdx - nativeMoon.nakshatraIndex + 27) % 9;
    const targetTaraGood = TARA_NAMES[targetTaraRaw]?.good ?? true;

    // Chandrabala on target date
    const targetChandraDist = ((targetMoonRashiIdx - nativeMoon.rashiIndex + 12) % 12) + 1;
    const targetChandraGood = [1, 3, 6, 7, 10, 11].includes(targetChandraDist);

    // Moon's transit SAV bindus in native chart
    const targetMoonHouseFromLagnaIdx0 = (targetMoonRashiIdx - nativeChart.lagnaRashiIndex + 12) % 12;
    const targetMoonSav = ashtakavarga.houses[targetMoonHouseFromLagnaIdx0]?.savBindus ?? 28;

    // Special Muhurat Yogas / Doshas on target date (Sarvartha Siddhi, Amrit Siddhi, Bhadra, Panchak, Gandanta)
    const daySpecialMuhurat = evaluateSpecialMuhuratYogas(targetPanchang, undefined, activityId);

    let dayScore = 52 + Math.round((dashaScoreDelta + natalFoundationDelta) * 0.35);
    dayScore += targetTaraGood ? 14 : -11;
    dayScore += targetChandraGood ? 10 : -9;
    if (targetMoonSav >= 30) dayScore += 5;
    else if (targetMoonSav <= 24) dayScore -= 4;

    const dayTithiIdx = targetPanchang.tithiNumber || 1;
    if ([4, 9, 14, 19, 24, 29, 30].includes(dayTithiIdx)) dayScore -= 10;
    if ([2, 3, 5, 7, 10, 11, 13].includes(dayTithiIdx)) dayScore += 7;

    dayScore += Math.max(-14, Math.min(14, daySpecialMuhurat.netScoreDelta));

    const finalDayScore = Math.max(18, Math.min(96, Math.round(dayScore)));
    const dayVerdict: 'favorable' | 'moderate' | 'cautious' =
      finalDayScore >= 72 ? 'favorable' : finalDayScore >= 48 ? 'moderate' : 'cautious';

    const targetTithiLimb = targetPanchang.limbs.find((l) => l.key === 'tithi');
    const targetNakLimb = targetPanchang.limbs.find((l) => l.key === 'nakshatra');
    const daySpecialTagHi =
      daySpecialMuhurat.auspiciousYogas[0]?.nameHi ||
      daySpecialMuhurat.cautionDoshas[0]?.nameHi ||
      '';

    horizonForecast.push({
      date: targetDate,
      dateKey: `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`,
      dayLabelHi: targetPanchang.weekdayHi,
      dayLabelEn: targetPanchang.weekdayHi,
      score: finalDayScore,
      verdict: dayVerdict,
      tithiHi: targetTithiLimb?.nameHi || `तिथि ${targetPanchang.tithiNumber}`,
      nakshatraHi: targetNakLimb?.nameHi || NAKSHATRA_NAMES_HI[targetMoonNakIdx] || '',
      isOptimalForAction: dayVerdict === 'favorable',
      summaryHi:
        dayVerdict === 'favorable'
          ? `${daySpecialTagHi ? `${daySpecialTagHi} · ` : ''}ताराबल (${TARA_NAMES[targetTaraRaw]?.hi.split('(')[0].trim()}) व चंद्रबल (SAV ${targetMoonSav}) श्रेष्ठ।`
          : dayVerdict === 'moderate'
            ? `${daySpecialTagHi ? `${daySpecialTagHi} · ` : ''}मध्यम दिन (चंद्र ${targetChandraDist}वाँ भाव); शुभ चौघड़िया चुनें।`
            : `${daySpecialTagHi ? `${daySpecialTagHi} · ` : ''}ताराबल/चंद्रबल संवेदनशील; बड़े जोखिम स्थगित रखें।`,
    });
  }

  // 11. Custom Remedy & Sankalp Tip
  const remedyAndSankalp: TimingEvaluationResult['remedyAndSankalp'] = {
    deityHi: activity.beneficDeityHi,
    sankalpMantraHi:
      activityId === 'purchase_land'
        ? 'ॐ धरणीगर्भसंभूतं विद्युत्कान्तिसमप्रभम्। कुमारं शक्तिहस्तं च मंगलं प्रणमाम्यहम्॥'
        : activityId === 'purchase_flat'
          ? 'ॐ वास्तोष्पते प्रति जानीह्यस्मान् त्स्वावेशो अनमीवो भवा नः॥'
          : activityId === 'purchase_car'
            ? 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः॥ ॐ विष्णवे नमः॥'
            : activityId === 'finance_risk'
              ? 'ॐ श्रीं ह्रीं क्लीं श्रीं लक्ष्मीनारायणाय नमः॥ ॐ कुबेराय नमः॥'
              : activityId === 'career_growth'
                ? 'ॐ सूर्याय नमः॥ ॐ शं शनैश्चराय नमः॥ ॐ गं गणपतये नमः॥'
                : 'ॐ श्रीं ह्रीं क्लीं सर्वमंगल मांगल्ये शिवे सर्वार्थ साधिके॥',
    practicalTipHi:
      verdict === 'favorable'
        ? `कार्य आरंभ करने से पूर्व इष्टदेव को रोली, अक्षत व मिष्ठान्न अर्पित करें। गाय को गुड़-रोटी खिलाने से कार्य निर्विघ्न संपन्न होता है।`
        : `यदि आज यह कार्य करना अपरिहार्य हो, तो अभिजित मुहूर्त अथवा गुरु होरा में ही कदम उठाएँ और गणेश जी को दूर्वा अर्पित करें।`,
    practicalTipEn:
      verdict === 'favorable'
        ? 'Offer a sincere prayer to your chosen deity before signing or paying. Feeding a cow or bird ensures enduring prosperity.'
        : 'If action is mandatory today, restrict execution strictly to Abhijit Muhurat or Jupiter Hora hours.',
  };

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

  // 12. Detailed Astrological Reason (कारण विश्लेषण)
  const natalHouseLordPlanet = nativeChart.planets.find((p) => p.key === houseLord.key);
  const natalHouseInfo = nativeChart.houses.find((h) => h.houseNumber === activity.primaryHouse);
  const natalLordHouse = natalHouseLordPlanet?.house ?? activity.primaryHouse;
  const natalLordDignity = natalHouseLordPlanet?.dignityLabelHi ?? 'सम';
  const favorableTransits = gocharAlignments.filter((g) => g.isFavorableForActivity);
  const challengingTransits = gocharAlignments.filter((g) => !g.isFavorableForActivity);

  const keyDriversHi: string[] = [];
  const keyDriversEn: string[] = [];

  if (isTarabalaGood) {
    keyDriversHi.push(`शुभ ताराबल: चंद्रमा आपकी जन्म नक्षत्र से ${taraMeta.hi.split('(')[0].trim()} में संचरण कर रहा है, जो कार्य सिद्धि प्रदान करता है।`);
    keyDriversEn.push(`Auspicious Tarabala (${taraMeta.en}) activates supportive lunar resonance for your Janma Nakshatra.`);
  } else {
    keyDriversHi.push(`संवेदनशील ताराबल: ${taraMeta.hi} के कारण निर्णयों में शीघ्रता हानि या विलंब दे सकती है।`);
    keyDriversEn.push(`Sensitive Tarabala phase (${taraMeta.en}) warns against rushed execution or impulsive commitments.`);
  }

  if (isChandrabalaGood) {
    keyDriversHi.push(`बलवान चंद्रबल: गोचर चंद्रमा जन्म राशि से ${chandraDistance}वें शुभ भाव में स्थित होकर मानसिक स्पष्टता दे रहा है।`);
    keyDriversEn.push(`Strong Chandrabala: Transit Moon in house ${chandraDistance} from natal Moon stabilizes judgment.`);
  } else {
    keyDriversHi.push(`चंद्रबल न्यूनता: गोचर चंद्रमा जन्म राशि से ${chandraDistance}वें भाव में होने से अनावश्यक मानसिक दबाव संभव है।`);
    keyDriversEn.push(`Weak Chandrabala: Transit Moon in house ${chandraDistance} suggests pausing major emotional decisions.`);
  }

  if (favorableTransits.length > 0) {
    keyDriversHi.push(`अनुकूल ग्रह गोचर: ${favorableTransits.map((g) => g.planetNameHi).join(', ')} वर्तमान में चंद्र राशि से शुभ भावों में विराजमान हैं।`);
    keyDriversEn.push(`Supportive Gochar: ${favorableTransits.map((g) => g.planetNameEn).join(', ')} occupy benefic houses from natal Moon.`);
  }
  if (challengingTransits.length > 0) {
    keyDriversHi.push(`सचेत गोचर प्रभाव: ${challengingTransits.slice(0, 2).map((g) => g.planetNameHi).join(' व ')} से अतिरिक्त सत्यापन एवं धैर्य की अपेक्षा है।`);
    keyDriversEn.push(`Transit Caution: ${challengingTransits.slice(0, 2).map((g) => g.planetNameEn).join(' & ')} call for stricter verification.`);
  }

  if (isRahuKaalActiveNow) {
    keyDriversHi.push('राहुकाल चेतावनी: चयनित समय वर्तमान में राहुकाल के अंतर्गत आ रहा है, जिसे शुभ आरंभ हेतु वर्जित माना जाता है।');
    keyDriversEn.push('Active Rahu Kaal penalty: Selected timestamp overlaps Rahu Kaal.');
  } else if (isAbhijitActiveNow) {
    keyDriversHi.push('अभिजित मुहूर्त योग: वर्तमान समय सर्वदोष-नाशक अभिजित काल के अंतर्गत आता है।');
    keyDriversEn.push('Abhijit Muhurat Zenith active: Solar midday strength overrides minor blemishes.');
  }

  keyDriversHi.push(
    `दशा सामंजस्य: ${dashaResult.activeMahadasha.planet.nameHi} महादशा में ${dashaResult.activeAntardasha.planet.nameHi} अन्तर्दशा सक्रिय है (${dashaScoreDelta >= 0 ? `+${dashaScoreDelta}` : dashaScoreDelta} अंक प्रभाव)।`
  );
  keyDriversEn.push(
    `Dasha Resonance: ${PLANET_NAMES_EN[activeMdKey] || activeMdKey} MD / ${PLANET_NAMES_EN[activeAdKey] || activeAdKey} AD (${dashaScoreDelta >= 0 ? `+${dashaScoreDelta}` : dashaScoreDelta} pts).`
  );

  if (houseLordShadbala) {
    keyDriversHi.push(
      `षड्बल व अष्टकवर्ग आधार: ${activity.primaryHouse}वें भाव में ${primaryHouseSavBindus} SAV बिंदु हैं और भावेश ${houseLord.nameHi} का षड्बल ${houseLordShadbala.totalRupas} रूप (न्यूनतम मानक ${houseLordShadbala.requiredRupas} रूप, इष्टफल ${houseLordShadbala.ishtaPhala}) है।`
    );
    keyDriversEn.push(
      `Shadbala & SAV Foundation: House ${activity.primaryHouse} holds ${primaryHouseSavBindus} SAV bindus; lord ${houseLord.nameEn} scores ${houseLordShadbala.totalRupas} Rupas (min ${houseLordShadbala.requiredRupas}, Ishta ${houseLordShadbala.ishtaPhala}).`
    );
  }

  if (vedhaBlockedCount > 0) {
    keyDriversHi.push(
      `गोचर वेध विश्लेषण: ${vedhaBlockedCount} शुभ गोचर ग्रह पर अन्य ग्रह का वेध (अवरोध) सक्रिय है, जिसे अंतिम स्कोर में समायोजित किया गया है।`
    );
    keyDriversEn.push(
      `Gochar Vedha Check: ${vedhaBlockedCount} favorable transit(s) face classical Vedha obstruction, factored directly into the score.`
    );
  }

  specialMuhuratReport.items.slice(0, 2).forEach((item) => {
    keyDriversHi.push(`${item.nameHi}: ${item.descHi}`);
    keyDriversEn.push(`${item.nameEn}: ${item.descEn}`);
  });

  const detailedReason = {
    headlineHi:
      verdict === 'favorable'
        ? `${activity.titleHi} हेतु यह समय जन्मकुंडली के ${activity.primaryHouse}वें भाव, ${houseLord.nameHi} की स्थिति व शुभ गोचर के त्रिवेणी संगम से अत्यंत बलवान है।`
        : verdict === 'moderate'
          ? `आपकी कुंडली का ${activity.primaryHouse}वाँ भाव व कुछ गोचर ग्रह सहायक हैं, परंतु ${isRahuKaalActiveNow || !isTarabalaGood ? 'चंद्र/पंचांग दोष' : 'शनि/मंगल गोचर'} के कारण केवल शुभ चौघड़िया का चयन अनिवार्य है।`
          : `जन्म राशि से चंद्रबल/ताराबल अथवा पंचांग के रिक्ता-राहुकाल योग की प्रतिकूलता के कारण इस समय बड़ा जोखिम या अनुबंध टालना श्रेष्ठ कारण है।`,
    headlineEn:
      verdict === 'favorable'
        ? `Strong confluence between your ${activity.primaryHouse}th house (${houseRashiNameHi}), lord ${houseLord.nameEn}, and live planetary transits supports "${activity.titleEn}".`
        : verdict === 'moderate'
          ? `Mixed signals: core chart potential is open, yet specific lunar or transit friction requires restricting execution to auspicious Abhijit/Choghadiya slots.`
          : `Unfavorable lunar-transit alignment or active Panchang blemish advises deferring high-stakes commitment for "${activity.titleEn}".`,
    keyDriversHi,
    keyDriversEn,
    houseAndLordFactorHi: `आपकी कुंडली के ${activity.primaryHouse}वें भाव (${natalHouseInfo?.titleHi || 'प्रमुख कर्म भाव'}) में ${houseRashiNameHi} राशि स्थित है। इसके स्वामी ${houseLord.nameHi} जन्मकुंडली के ${natalLordHouse}वें भाव में (${natalLordDignity} अवस्था में${natalHouseLordPlanet?.isRetrograde ? ', वक्री' : ''}) विराजमान हैं।`,
    houseAndLordFactorEn: `House ${activity.primaryHouse} holds ${RASHI_NAMES_EN[houseRashiIdx] || houseRashiNameHi}, governed by ${houseLord.nameEn} placed natally in House ${natalLordHouse}.`,
    transitTriggerHi:
      favorableTransits.length > 0
        ? `${favorableTransits[0].planetNameHi} (${favorableTransits[0].transitRashiHi}, चंद्र से ${favorableTransits[0].transitHouseFromMoon}वें भाव) इस कार्य हेतु प्रमुख प्रेरक शक्ति (Trigger) दे रहा है।`
        : `गोचर के मुख्य कारक ग्रह वर्तमान में मध्यस्थ भावों में हैं, अतः आंतरिक तैयारी पर ध्यान देना उत्तम है।`,
    transitTriggerEn:
      favorableTransits.length > 0
        ? `${favorableTransits[0].planetNameEn} transiting House ${favorableTransits[0].transitHouseFromMoon} from natal Moon acts as the primary growth trigger.`
        : `Major karaka transits occupy neutral zones, favoring planning and due diligence over immediate launch.`,
    lunarCycleFactorHi: `${tithiLimb?.nameHi || `तिथि ${panchang.tithiNumber}`} · ${nakshatraLimb?.nameHi || 'नक्षत्र'} · ताराबल: ${taraMeta.hi.split('(')[0].trim()} · चंद्रबल: ${chandraDistance}वाँ भाव।`,
    lunarCycleFactorEn: `${tithiLimb?.nameHi || `Tithi ${panchang.tithiNumber}`} · ${taraMeta.en} · Chandrabala House ${chandraDistance}.`,
  };

  // 13. Expected Effects (संभावित प्रभाव व परिणाम)
  const ACTIVITY_EFFECTS_MAP: Record<
    TimingActivityId,
    {
      posHi: string[];
      posEn: string[];
      riskHi: string[];
      riskEn: string[];
    }
  > = {
    purchase_land: {
      posHi: [
        'भूमि के मूल्य में दीर्घकालिक वृद्धि व अचल संपत्ति से स्थायी सुख।',
        'स्पष्ट स्वामित्व (Clear Title) व निर्माण कार्यों का निर्विघ्न प्रारंभ।',
        'परिवार की पैतृक प्रतिष्ठा और भविष्य की सुरक्षा में बढ़ोतरी।',
      ],
      posEn: [
        'Long-term real estate appreciation and generational asset stability.',
        'Smooth legal registration with minimal title or boundary ambiguity.',
        'Strong foundational Vastu energy for future construction.',
      ],
      riskHi: [
        'कागजात में छिपे विवाद, सीमा विवाद या सरकारी मंजूरी में विलंब।',
        'मंगल/शनि की कमजोरी से निर्माण लागत बजट से अधिक बढ़ना।',
      ],
      riskEn: [
        'Hidden encumbrances, boundary confusion, or delayed municipal approvals.',
        'Cost overruns during site clearing or initial construction.',
      ],
    },
    purchase_flat: {
      posHi: [
        'नए आवास में मानसिक शांति, पारिवारिक सौहार्द व लक्ष्मी का वास।',
        'वास्तु संतुलन के साथ होम लोन व रजिस्ट्री की सुगम प्रक्रिया।',
        'पड़ोस व सामाजिक परिवेश से सकारात्मक सहयोग की प्राप्ति।',
      ],
      posEn: [
        'Harmonious domestic atmosphere and welcoming Vastu vibrations.',
        'Smooth handover, financing approval, and key registration.',
        'Favorable neighborhood rapport and family wellbeing.',
      ],
      riskHi: [
        'बिल्डर द्वारा पजेशन में देरी या आंतरिक मरम्मत (Plumbing/Electrical) में अनपेक्षित खर्च।',
        'गृह प्रवेश के समय अशांति या परिवार में मतभेद (अशुभ चंद्रबल होने पर)।',
      ],
      riskEn: [
        'Possession delays or hidden maintenance defects in fittings.',
        'Restless domestic energy if Griha Pravesh occurs during Rahu Kaal or Rikta Tithi.',
      ],
    },
    purchase_car: {
      posHi: [
        'सुरक्षित यात्राएं, वाहन से व्यावसायिक उन्नति व सामाजिक आकर्षण।',
        'न्यूनतम रखरखाव खर्च और लंबे समय तक भरोसेमंद प्रदर्शन।',
      ],
      posEn: [
        'Safe, joyful journeys and reliable vehicle longevity.',
        'Low maintenance surprises and smooth insurance/RTO formalities.',
      ],
      riskHi: [
        'तकनीकी खराबी, खरोंच या छोटे-मोटे दुर्घटना योग (विशेषकर अशुभ मंगल/राहु काल में)।',
        'अधिक ईएमआई बोझ या अनावश्यक अतिरिक्त एक्सेसरीज़ में व्यय।',
      ],
      riskEn: [
        'Minor scratches, electrical glitches, or traffic penalties early on.',
        'Higher financing burden or impulsive trim upgrades.',
      ],
    },
    purchase_electronics: {
      posHi: [
        'उपकरण से कार्यक्षमता व रचनात्मक आय में वृद्धि।',
        'वारंटी/बैटरी और सॉफ्टवेयर का सुचारु व दीर्घकालिक संचालन।',
      ],
      posEn: [
        'Boost in daily productivity and digital/creative workflow.',
        'Smooth warranty support, durable hardware, and fair pricing.',
      ],
      riskHi: [
        'शीघ्र मॉडल पुराना पड़ना, सॉफ्टवेयर बग या स्क्रीन/हार्डवेयर दोष।',
        'गलत स्पेसिफिकेशन चयन के कारण बाद में बदलने का पछतावा।',
      ],
      riskEn: [
        'Early hardware glitches, rapid obsolescence, or buyer’s remorse.',
        'Paying inflated prices without comparing vendor terms.',
      ],
    },
    finance_risk: {
      posHi: [
        'निवेशित पूंजी पर संतुलित एवं चक्रवृद्धि लाभ की संभावना।',
        'सही प्रवेश व निकास समय (Entry/Exit Timing) की अंतर्दृष्टि।',
      ],
      posEn: [
        'Favorable risk-to-reward compounding and disciplined capital timing.',
        'Sharp intuition for identifying undervalued opportunities.',
      ],
      riskHi: [
        'भावनात्मक उत्तेजना (FOMO) या गलत टिप्स के कारण पूंजी हानि।',
        'तरलता संकट (Liquidity Crunch) या बाजार में अचानक अस्थिरता।',
      ],
      riskEn: [
        'Capital drawdown from FOMO, leverage, or unverified market rumors.',
        'Sudden volatility catching short-term positions off-guard.',
      ],
    },
    career_growth: {
      posHi: [
        'वरिष्ठ अधिकारियों का विश्वास, वेतन वृद्धि व पदोन्नति के मार्ग खुलना।',
        'इंटरव्यू या नई भूमिका में प्रभावशाली संवाद और नेतृत्व क्षमता।',
      ],
      posEn: [
        'Recognition from leadership, smoother salary negotiation, and role elevation.',
        'Strong interview presence and clear career trajectory.',
      ],
      riskHi: [
        'ऑफिस पॉलिटिक्स, अनुबंध के क्लॉज़ (Notice Period/Bonus) में अस्पष्टता।',
        'अत्यधिक कार्यभार के साथ अपेक्षित सम्मान मिलने में थोड़ा विलंब।',
      ],
      riskEn: [
        'Workplace miscommunication or vague offer-letter clauses.',
        'Initial adjustment friction with new management expectations.',
      ],
    },
    leadership_luck: {
      posHi: [
        'जनसमर्थन, प्रभावशाली वाणी और निर्णय क्षमता में दैवीय तेज।',
        'प्रतिद्वंद्वियों पर नैतिक विजय व भाग्य का अप्रत्याशित सहयोग।',
      ],
      posEn: [
        'Magnetic authority, team alignment, and decisive clarity.',
        'Fortuitous breakthroughs and strong public or organizational goodwill.',
      ],
      riskHi: [
        'अहंकार या कठोर वाणी से प्रमुख सहयोगियों का नाराज होना।',
        'गोपनीय रणनीतियों का समय से पूर्व उजागर हो जाना।',
      ],
      riskEn: [
        'Ego friction alienating loyal supporters or key stakeholders.',
        'Premature disclosure of strategic plans inviting resistance.',
      ],
    },
    start_with_spouse: {
      posHi: [
        'दंपति के संयुक्त भाग्य (भाग्योदय योग) का प्रबल जागरण व प्रेम वृद्धि।',
        'पारिवारिक निर्णय में एकमतता व दीर्घकालीन आर्थिक सुरक्षा।',
      ],
      posEn: [
        'Mutual Bhagya activation combining both partners’ natal strengths.',
        'Deep emotional unity and shared long-term family prosperity.',
      ],
      riskHi: [
        'कार्य व घरेलू जिम्मेदारियों के तालमेल में तनाव या संवादहीनता।',
        'तीसरे व्यक्ति के हस्तक्षेप से पारिवारिक योजना में भ्रम।',
      ],
      riskEn: [
        'Work-life boundary strain or mixed priorities between spouses.',
        'Outside interference creating avoidable domestic hesitation.',
      ],
    },
    partnership_venture: {
      posHi: [
        'साझेदारों की पूरक क्षमताओं से व्यापार का तीव्र व संतुलित विस्तार।',
        'पारदर्शी लाभांश वितरण व दीर्घकालिक व्यावसायिक विश्वसनीयता।',
      ],
      posEn: [
        'Complementary skills accelerating business scale and market trust.',
        'Clear governance, equitable profit-sharing, and durable alliances.',
      ],
      riskHi: [
        'दायित्व और हिस्सेदारी स्पष्ट न होने पर भविष्य में मतभेद या कानूनी उलझन।',
        'साझेदार के अलग वित्तीय दृष्टिकोण से नकदी प्रवाह में असंतुलन।',
      ],
      riskEn: [
        'Role ambiguity or unwritten profit-split expectations causing friction.',
        'Mismatched risk appetite affecting joint working capital.',
      ],
    },
  };

  const baseEffects = ACTIVITY_EFFECTS_MAP[activityId];
  const expectedEffects: ExpectedEffectsAnalysis = {
    positiveGainsHi: [
      ...baseEffects.posHi,
      ...(verdict === 'favorable'
        ? [`शुभ ताराबल (${taraMeta.hi.split('(')[0].trim()}) व गोचर बल से न्यूनतम प्रयास में भी उच्च परिणाम।`]
        : [`अभिजित या अमृत चौघड़िया में कार्य करने से सकारात्मक परिणाम सुरक्षित रहेंगे।`]),
    ],
    positiveGainsEn: [
      ...baseEffects.posEn,
      ...(verdict === 'favorable'
        ? [`Favorable Tarabala (${taraMeta.en}) amplifies returns with minimal friction.`]
        : [`Executing within Abhijit Muhurat preserves upside benefits.`]),
    ],
    risksAndPitfallsHi: [
      ...baseEffects.riskHi,
      ...(isRahuKaalActiveNow ? ['वर्तमान राहुकाल में प्रारंभ करने से अनावश्यक भ्रम व बाधा आ सकती है।'] : []),
      ...(isRiktaTithi ? ['रिक्ता तिथि के कारण कार्य अधूरा छूटने या दोहराने की स्थिति बन सकती है।'] : []),
    ],
    risksAndPitfallsEn: [
      ...baseEffects.riskEn,
      ...(isRahuKaalActiveNow ? ['Starting inside active Rahu Kaal risks unforeseen confusion or delays.'] : []),
      ...(isRiktaTithi ? ['Rikta Tithi warns of incomplete closure unless remedied carefully.'] : []),
    ],
  };

  // 14. Most Beneficial Planet According to User's Kundali (कुंडली के अनुसार सर्वाधिक लाभकारी ग्रह)
  const YOGAKARAKA_BY_LAGNA: Record<number, string> = {
    0: 'sun', // Aries -> Sun (5th lord) / Jupiter (9th lord)
    1: 'saturn', // Taurus -> Saturn (9th & 10th)
    2: 'venus', // Gemini -> Venus (5th & 12th)
    3: 'mars', // Cancer -> Mars (5th & 10th)
    4: 'mars', // Leo -> Mars (4th & 9th)
    5: 'mercury', // Virgo -> Mercury (1st & 10th)
    6: 'saturn', // Libra -> Saturn (4th & 5th)
    7: 'jupiter', // Scorpio -> Jupiter (2nd & 5th)
    8: 'sun', // Sagittarius -> Sun (9th)
    9: 'venus', // Capricorn -> Venus (5th & 10th)
    10: 'venus', // Aquarius -> Venus (4th & 9th)
    11: 'mars', // Pisces -> Mars (2nd & 9th)
  };
  const lagnaYogakarakaKey = YOGAKARAKA_BY_LAGNA[nativeChart.lagnaRashiIndex] || 'jupiter';

  const PLANET_META_DETAILS: Record<
    string,
    {
      nameHi: string;
      nameEn: string;
      symbol: string;
      gemHi: string;
      gemEn: string;
      colorHi: string;
      colorEn: string;
      dirHi: string;
      dirEn: string;
      mantra: string;
      roleHi: string;
      roleEn: string;
    }
  > = {
    sun: {
      nameHi: 'सूर्य (Sun)',
      nameEn: 'Sun (Surya)',
      symbol: '☉',
      gemHi: 'माणिक्य (Ruby) या तांबे का कड़ा',
      gemEn: 'Ruby or Copper',
      colorHi: 'स्वर्णिम / केसरिया',
      colorEn: 'Saffron / Gold',
      dirHi: 'पूर्व (East)',
      dirEn: 'East',
      mantra: 'ॐ घृणि सूर्याय नमः',
      roleHi: 'आत्मविश्वास, राजकृपा, नेतृत्व व अडिग निर्णय शक्ति का कारक',
      roleEn: 'Governs authority, vitality, executive clarity and administrative luck',
    },
    moon: {
      nameHi: 'चंद्रमा (Moon)',
      nameEn: 'Moon (Chandra)',
      symbol: '☽',
      gemHi: 'मोती (Pearl) या चांदी',
      gemEn: 'Natural Pearl or Silver',
      colorHi: 'शुभ्र श्वेत / क्रीम',
      colorEn: 'Pearl White / Cream',
      dirHi: 'वायव्य (North-West)',
      dirEn: 'North-West',
      mantra: 'ॐ सोमाय नमः',
      roleHi: 'मन की शांति, जनता का समर्थन, तरल धन व पारिवारिक प्रेम का कारक',
      roleEn: 'Governs emotional harmony, public goodwill, liquidity and domestic peace',
    },
    mars: {
      nameHi: 'मंगल (Mars)',
      nameEn: 'Mars (Mangal)',
      symbol: '♂',
      gemHi: 'मूंगा (Red Coral) या तांबा',
      gemEn: 'Red Coral or Copper',
      colorHi: 'सिंदूरी लाल / गेरुआ',
      colorEn: 'Coral Red / Terracotta',
      dirHi: 'दक्षिण (South)',
      dirEn: 'South',
      mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
      roleHi: 'भूमि, अचल संपत्ति, पराक्रम, तकनीकी निष्पादन व साहस का कारक',
      roleEn: 'Karaka of land, real estate, engineering drive and fearless execution',
    },
    mercury: {
      nameHi: 'बुध (Mercury)',
      nameEn: 'Mercury (Budha)',
      symbol: '☿',
      gemHi: 'पन्ना (Emerald) या कांस्य',
      gemEn: 'Emerald or Bronze',
      colorHi: 'पन्ना हरा',
      colorEn: 'Emerald Green',
      dirHi: 'उत्तर (North)',
      dirEn: 'North',
      mantra: 'ॐ बुं बुधाय नमः',
      roleHi: 'वाणिज्य, तर्कशक्ति, अनुबंध लेखन, इलेक्ट्रॉनिक्स व निवेश बुद्धि का कारक',
      roleEn: 'Karaka of commerce, analytics, technology, contracts and financial wit',
    },
    jupiter: {
      nameHi: 'गुरु / बृहस्पति (Jupiter)',
      nameEn: 'Jupiter (Guru)',
      symbol: '♃',
      gemHi: 'पुखराज (Yellow Sapphire) या स्वर्ण',
      gemEn: 'Yellow Sapphire or Gold',
      colorHi: 'पीला / हल्दी रंग',
      colorEn: 'Turmeric Yellow / Gold',
      dirHi: 'ईशान (North-East)',
      dirEn: 'North-East',
      mantra: 'ॐ बृं बृहस्पतये नमः',
      roleHi: 'महाभाग्य, धन संचय, धर्म, गुरुकृपा व सर्वदोष-निवारण का सर्वोच्च कारक',
      roleEn: 'Supreme protector of wealth, wisdom, dharma, and auspicious expansion',
    },
    venus: {
      nameHi: 'शुक्र (Venus)',
      nameEn: 'Venus (Shukra)',
      symbol: '♀',
      gemHi: 'हीरा / ओपल (Opal) या चांदी',
      gemEn: 'Diamond / White Opal or Silver',
      colorHi: 'चमकदार सफेद / गुलाबी',
      colorEn: 'Ivory White / Pastel Pink',
      dirHi: 'आग्नेय (South-East)',
      dirEn: 'South-East',
      mantra: 'ॐ शुं शुक्राय नमः',
      roleHi: 'वाहन, विलासितापूर्ण आवास, दांपत्य सुख व श्री-समृद्धि का कारक',
      roleEn: 'Karaka of vehicles, luxury homes, artistry, and spousal bliss',
    },
    saturn: {
      nameHi: 'शनि (Saturn)',
      nameEn: 'Saturn (Shani)',
      symbol: '♄',
      gemHi: 'नीलम (Blue Sapphire - परामर्श उपरांत) या लोहा',
      gemEn: 'Blue Sapphire (with guidance) or Iron',
      colorHi: 'गहरा नीला / स्लेटी',
      colorEn: 'Indigo / Slate Blue',
      dirHi: 'पश्चिम (West)',
      dirEn: 'West',
      mantra: 'ॐ शं शनैश्चराय नमः',
      roleHi: 'दीर्घायु संपत्ति, कर्मशीलता, न्याय, साझेदारी स्थिरता व बड़े उद्योग का कारक',
      roleEn: 'Governs enduring structures, karma discipline, industrial assets and patience',
    },
  };

  // Score candidate planets for THIS user's natal Kundali + Shadbala + Functional Role + BAV + Vargottama/Pushkara
  const candidateKeys = Array.from(
    new Set([
      houseLord.key,
      ...activity.karakaPlanets,
      ...functionalAnalysis.yogakarakaKeys,
      lagnaYogakarakaKey,
    ])
  ).filter((k) => Boolean(PLANET_META_DETAILS[k]));

  let bestPlanetKey = candidateKeys[0] || 'jupiter';
  let bestPlanetScore = -999;

  candidateKeys.forEach((pk) => {
    const np = nativeChart.planets.find((p) => p.key === pk);
    const ga = gocharAlignments.find((g) => g.planetKey === pk);
    const sb = shadbalaReport.planets[pk as SevenGrahaKey];
    const fn = functionalAnalysis.profiles[pk as keyof typeof functionalAnalysis.profiles];
    const advG = advancedGocharMap[pk as SevenGrahaKey];

    let pScore = 0;
    if (pk === houseLord.key) pScore += 28;
    if (fn?.isYogakaraka) pScore += 30;
    else if (pk === lagnaYogakarakaKey) pScore += 20;
    else if (fn?.isFunctionalBenefic) pScore += 14;
    if (fn?.isBadhakesh && pk !== houseLord.key) pScore -= 12;
    if (activity.karakaPlanets.includes(pk)) pScore += 20;

    if (np) {
      if (np.dignity === 'exalted') pScore += 22;
      else if (np.isMooltrikona) pScore += 20;
      else if (np.dignity === 'own') pScore += 18;
      else if (np.dignity === 'friend') pScore += 10;
      else if (np.dignity === 'debilitated') pScore -= 12;
      if (np.isVargottama) pScore += 12;
      if (np.isPushkaraNavamsha) pScore += 10;
      if (np.isGandanta) pScore -= 8;
      if ([1, 4, 5, 7, 9, 10, 11].includes(np.house)) pScore += 12;
      if (np.isCombust) pScore -= np.combustIntensity === 'deep' ? 12 : 6;
    }

    if (sb) {
      pScore += Math.round((sb.strengthRatio - 0.85) * 28);
      if (sb.netIshtaBalance > 10) pScore += 6;
    }
    if (advG) {
      if (advG.isEffectiveGocharFavorable) pScore += 14;
      if (advG.bavBindus >= 5) pScore += 8;
      if (advG.hasKakshyaBindu) pScore += 5;
      if (advG.vedhaStatus === 'obstructed') pScore -= 6;
    } else if (ga?.isFavorableForActivity) {
      pScore += 12;
    }

    if (pScore > bestPlanetScore) {
      bestPlanetScore = pScore;
      bestPlanetKey = pk;
    }
  });

  const bestMeta = PLANET_META_DETAILS[bestPlanetKey] || PLANET_META_DETAILS.jupiter;
  const bestNatalPlanet = nativeChart.planets.find((p) => p.key === bestPlanetKey);
  const bestTransitAlignment = gocharAlignments.find((g) => g.planetKey === bestPlanetKey);
  const bestShadbala = shadbalaReport.planets[bestPlanetKey as SevenGrahaKey];
  const bestFuncProfile =
    functionalAnalysis.profiles[bestPlanetKey as keyof typeof functionalAnalysis.profiles];
  const isYogakarakaWinner =
    Boolean(bestFuncProfile?.isYogakaraka) || bestPlanetKey === lagnaYogakarakaKey;

  const microTagsHi: string[] = [];
  const microTagsEn: string[] = [];
  if (bestNatalPlanet?.isVargottama) {
    microTagsHi.push('वर्गोत्तम');
    microTagsEn.push('Vargottama');
  }
  if (bestNatalPlanet?.isPushkaraNavamsha) {
    microTagsHi.push('पुष्कर नवांश');
    microTagsEn.push('Pushkara Navamsha');
  }
  if (bestNatalPlanet?.isMooltrikona) {
    microTagsHi.push('मूलत्रिकोण');
    microTagsEn.push('Mooltrikona');
  }

  const mostBeneficialPlanet: BeneficialPlanetAnalysis = {
    planetKey: bestPlanetKey,
    nameHi: bestMeta.nameHi,
    nameEn: bestMeta.nameEn,
    symbol: bestMeta.symbol,
    isYogakaraka: isYogakarakaWinner,
    roleSummaryHi: `${bestMeta.roleHi} · ${bestFuncProfile?.roleLabelHi || (isYogakarakaWinner ? `${nativeChart.lagnaRashiNameHi} लग्न योगकारक` : '')}`,
    roleSummaryEn: `${bestMeta.roleEn} · ${bestFuncProfile?.roleLabelEn || (isYogakarakaWinner ? `Yogakaraka for ${RASHI_NAMES_EN[nativeChart.lagnaRashiIndex] || nativeChart.lagnaRashiNameHi} Lagna` : '')}`,
    natalPlacementSummaryHi: bestNatalPlanet
      ? `जन्म कुंडली में ${bestNatalPlanet.house}वें भाव (${bestNatalPlanet.rashiNameHi}, ${bestNatalPlanet.degreeFormatted}) में ${bestNatalPlanet.dignityLabelHi}${microTagsHi.length ? ` · ${microTagsHi.join(', ')}` : ''} · षड्बल: ${bestShadbala ? `${bestShadbala.totalRupas} रूप (${Math.round(bestShadbala.strengthRatio * 100)}%)` : 'सबल'}।`
      : `जन्म कुंडली के प्रमुख केंद्र/त्रिकोण भाव से संबंध।`,
    natalPlacementSummaryEn: bestNatalPlanet
      ? `Natal House ${bestNatalPlanet.house} (${RASHI_NAMES_EN[bestNatalPlanet.rashiIndex] || bestNatalPlanet.rashiNameHi}, ${bestNatalPlanet.degreeFormatted}), ${bestNatalPlanet.dignity}${microTagsEn.length ? ` · ${microTagsEn.join(', ')}` : ''} · Shadbala: ${bestShadbala ? `${bestShadbala.totalRupas} Rupas (${Math.round(bestShadbala.strengthRatio * 100)}%)` : 'strong'}.`
      : `Strong natal link to your primary activity house.`,
    currentGocharStatusHi: bestTransitAlignment
      ? `वर्तमान में ${bestTransitAlignment.transitRashiHi} (जन्म चंद्र से ${bestTransitAlignment.transitHouseFromMoon}वें भाव) में ${bestTransitAlignment.isFavorableForActivity ? 'शुभ फलदायी गोचर' : 'सामान्य संचरण'} कर रहे हैं।`
      : `वर्तमान गोचर में संतुलित प्रभाव प्रदान कर रहे हैं।`,
    currentGocharStatusEn: bestTransitAlignment
      ? `Currently transiting ${bestTransitAlignment.transitRashiEn} (House ${bestTransitAlignment.transitHouseFromMoon} from natal Moon) — ${bestTransitAlignment.isFavorableForActivity ? 'favorable support' : 'neutral focus'}.`
      : `Providing steady planetary backing during this cycle.`,
    activationGuidanceHi: `इस कार्य के दौरान ${bestMeta.dirHi} दिशा की ओर मुख कर शुभ संकल्प लें एवं ${bestMeta.colorHi} वस्त्र/वस्तु का प्रयोग बढ़ाएं।`,
    activationGuidanceEn: `Face ${bestMeta.dirEn} when signing or starting, and favor ${bestMeta.colorEn} tones to harmonize with ${bestMeta.nameEn}.`,
    favorableGemstoneOrMetalHi: bestMeta.gemHi,
    favorableGemstoneOrMetalEn: bestMeta.gemEn,
    favorableColorHi: bestMeta.colorHi,
    favorableColorEn: bestMeta.colorEn,
    favorableDirectionHi: bestMeta.dirHi,
    favorableDirectionEn: bestMeta.dirEn,
    favorableMantraHi: bestMeta.mantra,
  };

  // 15. Structured Remedies (उपाय) & Precautions (सावधानियाँ)
  const remediesList: TimingRemedyItem[] = [
    {
      type: 'japa',
      titleHi: `${bestMeta.nameHi.split('(')[0].trim()} मंत्र शक्ति जागृति`,
      titleEn: `${bestMeta.nameEn} Mantra Activation`,
      descHi: `शुभ कार्य आरंभ करने से पहले कम से कम २१ या १०८ बार "${bestMeta.mantra}" का शांत मन से जप करें।`,
      descEn: `Chant "${bestMeta.mantra}" 21 or 108 times before initiating contracts or payments.`,
      icon: 'record_voice_over',
    },
    {
      type: 'daan',
      titleHi: 'ग्रह-दोष शांति व दान उपाय',
      titleEn: 'Charitable Altruism (Daan)',
      descHi:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'मंगलवार या गुरुवार को गुड़, चना या पीले फलों का दान करें तथा भूमि/दहलीज पर हल्दी से स्वस्तिक अंकित करें।'
          : activityId === 'finance_risk' || activityId === 'career_growth'
            ? 'बुधवार को गौशाला में हरा चारा दें अथवा किसी विद्यार्थी को पुस्तक/लेखनी भेंट करें।'
            : 'शुक्रवार को सुहागिन या कन्या को मिश्री-खीर भेंट करें एवं पक्षियों को दाना डालें।',
      descEn:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'Offer jaggery/gram or yellow fruits on Tuesday/Thursday and draw a turmeric Swastik at the threshold.'
          : activityId === 'finance_risk' || activityId === 'career_growth'
            ? 'Feed green fodder to cows on Wednesday or gift stationery to deserving students.'
            : 'Offer white sweets or rock candy on Friday and feed grains to birds for smooth blessings.',
      icon: 'volunteer_activism',
    },
    {
      type: 'puja',
      titleHi: 'आराध्य देव एवं गणेश वंदना',
      titleEn: 'Ishta & Ganesha Invocation',
      descHi: `${activity.beneficDeityHi} का स्मरण कर प्रथम निमंत्रण श्री गणेश जी को दूर्वा-मोदक अर्पित करके दें।`,
      descEn: `Invoke ${activity.beneficDeityHi} alongside Lord Ganesha before final signatures.`,
      icon: 'temple_hindu',
    },
    ...(isHidden('gemstones') ? [] : [{
      type: 'ratna',
      titleHi: 'रंग, धातु व दिशा अनुकूलन',
      titleEn: 'Color, Metal & Direction Alignment',
      descHi: `प्रमुख मुलाकात या दस्तावेज पर हस्ताक्षर करते समय ${bestMeta.colorHi} रंग धारण करें व ${bestMeta.gemHi.split('(')[0].trim()} पास रखें।`,
      descEn: `Wear ${bestMeta.colorEn} accents and keep ${bestMeta.gemEn} near you during key negotiations.`,
      icon: 'diamond',
    } as const]),
  ];

  const precautionsList: TimingPrecautionItem[] = [
    {
      titleHi: 'राहुकाल एवं अशुभ चौघड़िया त्याग',
      titleEn: 'Avoid Rahu Kaal & Kaal/Udveg Choghadiya',
      descHi: rahuKaal
        ? `आज ${formatTimeShortHi(rahuKaal.startMinutes)} से ${formatTimeShortHi(rahuKaal.endMinutes)} तक राहुकाल है — इस बीच चेक हस्ताक्षर या मुख्य भुगतान कदापि न करें।`
        : 'दैनिक राहुकाल और गुलिक/यमगंड काल में मुख्य आर्थिक लेनदेन से बचें।',
      descEn: rahuKaal
        ? `Strictly avoid financial transfers or registry signing between ${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)} (Rahu Kaal).`
        : 'Avoid critical payments during daily Rahu Kaal hours.',
      icon: 'block',
    },
    {
      titleHi: 'दिशाशूल एवं यात्रा सतर्कता',
      titleEn: 'Disha Shool Directional Guard',
      descHi: `${panchang.dishaShoolHi}। यदि उस दिशा में जाना आवश्यक हो, तो पंचांग परिहार (${panchang.dishaShoolRemedyHi}) अपनाकर ही प्रस्थान करें।`,
      descEn: `Honor today's Disha Shool (${panchang.dishaShoolHi}) with traditional parihar before important travel.`,
      icon: 'explore_off',
    },
    {
      titleHi:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'दस्तावेज, RERA व जल-निकास जाँच'
          : activityId === 'finance_risk'
            ? 'अति-लोभ व बिना स्टॉप-लॉस जोखिम से बचाव'
            : activityId === 'partnership_venture'
              ? 'लिखित अनुबंध एवं दायित्व विभाजन'
              : 'क्रय पूर्व तुलना व वारंटी सत्यापन',
      titleEn:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'Title Chain, RERA & Encumbrance Audit'
          : activityId === 'finance_risk'
            ? 'Position Sizing & Stop-Loss Discipline'
            : activityId === 'partnership_venture'
              ? 'Written Equity & Exit Clauses'
              : 'Specification & Warranty Inspection',
      descHi:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'बुध गोचर अनुसार ३० वर्षीय चेन ऑफ टाइटल, नक्शा स्वीकृति व भूमि के ढलान/वास्तु की जांच किसी विशेषज्ञ से अवश्य कराएं।'
          : activityId === 'finance_risk'
            ? 'कुल पूंजी का २०% से अधिक एक ही जोखिमपूर्ण सौदे में न लगाएं और भावुक निर्णय (Revenge Trading) से बचें।'
            : activityId === 'partnership_venture'
              ? 'केवल मौखिक विश्वास पर नहीं, बल्कि मुनाफा, निवेश व निकास नियम (Exit Terms) की स्पष्ट लिखित डीड तैयार करें।'
              : 'दस्तावेजों, रसीद, वारंटी शर्तों व छिपे शुल्कों को दो बार पढ़े बिना अंतिम भुगतान न करें।',
      descEn:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'Verify 30-year title history, RERA approvals, and natural drainage/Vastu slope before token payment.'
          : activityId === 'finance_risk'
            ? 'Cap single-position exposure, enforce strict stop-losses, and avoid emotional averaging.'
            : activityId === 'partnership_venture'
              ? 'Document capital contributions, decision rights, and exit valuation upfront—never rely on verbal terms.'
              : 'Double-check invoice terms, warranty coverage, and return policies prior to final payment.',
      icon: 'fact_check',
    },
  ];

  // 16. Classical Jyotish & Muhurat Shastra References (शास्त्रीय प्रमाण एवं संदर्भ)
  const classicalReferences: ClassicalScriptureReference[] = [
    {
      textNameHi: 'बृहत् पाराशर होरा शास्त्र (BPHS)',
      textNameEn: 'Brihat Parashara Hora Shastra (BPHS)',
      chapterOrContextHi: `भावार्थ व गोचर सिद्धांत · ${activity.primaryHouse}वाँ भाव विवेचन`,
      chapterOrContextEn: `House & Lordship Principles · Bhava ${activity.primaryHouse}`,
      shlokaSanskrit: 'यद्भावस्य यदधिपो बलवान् शुभसंयुतः। तद्भावफलसिद्धिः स्यात् गोचरेऽपि शुभान्विते॥',
      meaningHi: 'जिस भाव का स्वामी कुंडली में बली व शुभ युक्त हो तथा गोचर में भी अनुकूल स्थिति में संचरण करे, उस भाव से संबंधित कार्य अवश्य सिद्ध होता है।',
      meaningEn: 'When the lord of a Bhava is strong natally and supported in transit, the affairs of that house attain fruition.',
      ruleApplicationHi: `आपके ${activity.primaryHouse}वें भाव के स्वामी ${houseLord.nameHi} (लग्न से ${natalLordHouse}वें भाव में) एवं मुख्य योगकारक ${bestMeta.nameHi.split('(')[0].trim()} का विश्लेषण इसी सूत्र पर आधारित है।`,
      ruleApplicationEn: `Evaluates your ${activity.primaryHouse}th lord ${houseLord.nameEn} (House ${natalLordHouse}) alongside ${bestMeta.nameEn}.`,
    },
    {
      textNameHi: 'मुहूर्त चिंतामणि (आचार्य राम दैवज्ञ)',
      textNameEn: 'Muhurta Chintamani (Acharya Rama Daivajna)',
      chapterOrContextHi: 'शुभाशुभ प्रकरण · ताराबल एवं चंद्रबल नियम',
      chapterOrContextEn: 'Shubhashubha Prakarana · Tarabala & Chandrabala',
      shlokaSanskrit: 'जन्मर्क्षात् कर्मनक्षत्रं यावत् ताराबलं स्मृतम्। चंद्रबलं विना कार्यं न सिध्यति कदाचन॥',
      meaningHi: 'जन्म नक्षत्र से कार्य दिवस के नक्षत्र की गणना कर ताराबल (सम्पत्, क्षेम, साधक, मित्र, परम मित्र) और जन्म राशि से शुभ चंद्रबल के बिना किसी भी महत्वपूर्ण कार्य में पूर्ण सिद्धि नहीं मिलती।',
      meaningEn: 'Counting from natal Nakshatra gives Tarabala, and counting from natal Moon gives Chandrabala—both are foundational before major starts.',
      ruleApplicationHi: `आज का ताराबल (${taraMeta.hi.split('(')[0].trim()}) व चंद्रबल (राशि से ${chandraDistance}वाँ भाव) इसी शास्त्रीय मानक से परखा गया है।`,
      ruleApplicationEn: `Applied via your live Tarabala (${taraMeta.en}) and Chandrabala (House ${chandraDistance}).`,
    },
    {
      textNameHi: 'फलदीपिका एवं बृहत् संहिता',
      textNameEn: 'Phaladeepika & Brihat Samhita',
      chapterOrContextHi:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'वास्तु व भूमि क्रय प्रकरण (चतुर्थ भाव एवं मंगल)'
          : activityId === 'purchase_car' || activityId === 'start_with_spouse'
            ? 'वाहन व दांपत्य सुख विवेचन (शुक्र एवं सप्तम भाव)'
            : 'गोचर फल व अर्थ-लाभ प्रकरण',
      chapterOrContextEn:
        activityId === 'purchase_land' || activityId === 'purchase_flat'
          ? 'Vastu & Bhoomi Prakarana (4th House & Mars)'
          : activityId === 'purchase_car' || activityId === 'start_with_spouse'
            ? 'Vehicle & Harmony Rules (Venus & 7th House)'
            : 'Gocharaphala & Prosperity Rules',
      shlokaSanskrit: 'मुहूर्तबलसंयुक्ता यात्रा वा कार्यमारभेत। अभिजित् सर्वदोषाणां नाशको विजयप्रदः॥',
      meaningHi: 'शुभ मुहूर्त व अभिजित काल में प्रारंभ किए गए कार्य समस्त छोटे पंचांग दोषों को नष्ट कर विजय व स्थायित्व प्रदान करते हैं।',
      meaningEn: 'Initiating deeds in Abhijit Muhurat neutralizes minor astrological blemishes and grants enduring success.',
      ruleApplicationHi: `${activity.favorableDescriptionHi} इसलिए अभिजित व अमृत-लाभ चौघड़िया को सर्वोच्च प्राथमिकता दी गई है।`,
      ruleApplicationEn: `Prioritizes Abhijit zenith and Shubh/Amrit Choghadiya windows for risk mitigation.`,
    },
  ];

  return {
    activityId,
    horizon,
    overallScore,
    verdict,
    verdictTitleHi,
    verdictTitleEn,
    verdictDescriptionHi,
    verdictDescriptionEn,
    kundaliHouseFactor: {
      houseNumber: activity.primaryHouse,
      houseLordHi: houseLord.nameHi,
      houseLordEn: houseLord.nameEn,
      houseRashiHi: houseRashiNameHi,
      strengthStatus: natalHouseLordPlanet && ['exalted', 'own', 'friend'].includes(natalHouseLordPlanet.dignity) ? 'strong' : 'average',
      analysisHi: `आपकी जन्मकुंडली में ${activity.primaryHouse}वें भाव में ${houseRashiNameHi} राशि है, जिसके अधिपति ${houseLord.nameHi} (कुंडली के ${natalLordHouse}वें भाव में ${natalLordDignity}) हैं।`,
      analysisEn: `In your birth chart, the ${activity.primaryHouse}th house is ruled by ${houseLord.nameEn} (placed in House ${natalLordHouse}) in ${houseRashiNameHi}.`,
    },
    gocharAlignments,
    tarabala: {
      taraNumber: taraRaw + 1,
      taraNameHi: taraMeta.hi,
      taraNameEn: taraMeta.en,
      isFavorable: isTarabalaGood,
      descriptionHi: isTarabalaGood
        ? 'वर्तमान चंद्र नक्षत्र आपकी जन्म राशि के अनुकूल ताराबल में संचरण कर रहा है।'
        : 'वर्तमान चंद्र नक्षत्र जन्म नक्षत्र से संवेदनशील तारा चक्र में है; धैर्य रखें।',
      descriptionEn: isTarabalaGood
        ? 'Transit Moon is in a protective, fruitful Tarabala zone relative to your Janma Nakshatra.'
        : 'Transit Moon falls in a sensitive Tara phase; strategic caution advised.',
    },
    chandrabala: {
      houseDistance: chandraDistance,
      isFavorable: isChandrabalaGood,
      descriptionHi: isChandrabalaGood
        ? `चंद्रमा जन्म राशि से ${chandraDistance}वें भाव में शुभ गोचर कर रहा है (शुभ चंद्रबल)।`
        : `चंद्रमा जन्म राशि से ${chandraDistance}वें भाव में है (कंटक/अष्टम चंद्र सावधानी)।`,
      descriptionEn: isChandrabalaGood
        ? `Moon transits house ${chandraDistance} from natal Moon (Auspicious Chandrabala).`
        : `Moon transits house ${chandraDistance} from natal Moon (Heightened mindfulness needed).`,
    },
    panchangHighlights: [
      {
        limbHi: 'तिथि',
        limbEn: 'Tithi',
        valueHi: tithiLimb?.nameHi || `तिथि ${panchang.tithiNumber}`,
        isBenefic: !isRiktaTithi && !isAmavasya,
        noteHi: isRiktaTithi ? 'रिक्ता तिथि (कार्य टालना श्रेयस्कर)' : 'शुभ तिथि',
      },
      {
        limbHi: 'नक्षत्र',
        limbEn: 'Nakshatra',
        valueHi: nakshatraLimb?.nameHi || 'नक्षत्र',
        isBenefic: isTarabalaGood,
        noteHi: taraMeta.hi.split('(')[0].trim(),
      },
      {
        limbHi: 'अभिजित मुहूर्त',
        limbEn: 'Abhijit',
        valueHi: abhijit
          ? `${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
          : 'उपलब्ध नहीं',
        isBenefic: Boolean(abhijit),
        noteHi: isAbhijitActiveNow ? 'अभी लाइव सक्रिय!' : 'आज का सर्वश्रेष्ठ काल',
      },
      {
        limbHi: 'राहुकाल',
        limbEn: 'Rahu Kaal',
        valueHi: rahuKaal
          ? `${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}`
          : '',
        isBenefic: !isRahuKaalActiveNow,
        noteHi: isRahuKaalActiveNow ? 'अभी राहुकाल प्रभावी (विराम दें)' : 'राहुकाल से मुक्त',
      },
    ],
    bestTimeSlotsToday,
    horizonForecast,
    partnerSynergy,
    remedyAndSankalp,
    detailedReason,
    expectedEffects,
    mostBeneficialPlanet,
    remediesList,
    precautionsList,
    classicalReferences,
    advancedMetrics: {
      dashaResonance: {
        mahadashaHi: dashaResult.activeMahadasha.planet.nameHi,
        mahadashaEn: PLANET_NAMES_EN[activeMdKey] || activeMdKey,
        antardashaHi: dashaResult.activeAntardasha.planet.nameHi,
        antardashaEn: PLANET_NAMES_EN[activeAdKey] || activeAdKey,
        pratyantardashaHi: dashaResult.activePratyantardasha.planet.nameHi,
        scoreDelta: dashaScoreDelta,
        verdictHi: dashaVerdictHi,
        verdictEn: dashaVerdictEn,
      },
      shadbalaHighlights: {
        houseLordRupas: houseLordShadbala?.totalRupas ?? 0,
        houseLordRequiredRupas: houseLordShadbala?.requiredRupas ?? 5.5,
        houseLordRatio: houseLordShadbala?.strengthRatio ?? 1,
        houseLordIshta: houseLordShadbala?.ishtaPhala ?? 30,
        houseLordKashta: houseLordShadbala?.kashtaPhala ?? 30,
        strongestPlanetHi: shadbalaReport.strongestPlanet.nameHi,
        strongestPlanetEn: shadbalaReport.strongestPlanet.nameEn,
        strongestRupas: shadbalaReport.strongestPlanet.totalRupas,
        primaryHouseSavBindus,
      },
      functionalContext: {
        yogakarakaHi:
          functionalAnalysis.yogakarakaKeys.length > 0
            ? functionalAnalysis.yogakarakaKeys
                .map((k) => PLANET_META_DETAILS[k]?.nameHi.split('(')[0].trim() || k)
                .join(', ')
            : PLANET_META_DETAILS[lagnaYogakarakaKey]?.nameHi.split('(')[0].trim() || 'गुरु',
        yogakarakaEn:
          functionalAnalysis.yogakarakaKeys.length > 0
            ? functionalAnalysis.yogakarakaKeys.map((k) => PLANET_NAMES_EN[k] || k).join(', ')
            : PLANET_NAMES_EN[lagnaYogakarakaKey] || 'Jupiter',
        badhakaHouse: functionalAnalysis.badhakaHouse,
        badhakeshHi: functionalAnalysis.badhakeshNameHi,
        badhakeshEn: functionalAnalysis.badhakeshNameEn,
        houseLordRoleHi: houseLordFuncProfile?.roleLabelHi || 'भाव स्वामी',
        houseLordRoleEn: houseLordFuncProfile?.roleLabelEn || 'House Lord',
      },
      specialMuhuratYogas: specialMuhuratReport.items,
      vedhaBlockedCount,
      vipreetReliefCount,
      kakshyaBinduActiveCount,
      scoreBreakdown,
    },
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function evaluateKundaliGocharTiming(
  ...args: Parameters<typeof evaluateKundaliGocharTimingCore>
): ReturnType<typeof evaluateKundaliGocharTimingCore> {
  return withPlain(attachTimingPlain, evaluateKundaliGocharTimingCore(...args));
}
