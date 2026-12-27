import { appNow } from './cityTime';
import { attachLifeEventsPlain, type PlainReading, withPlain } from './plainReading';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';

export type TurningPointCategory =
  | 'career'
  | 'marriage'
  | 'wealth'
  | 'turning-point'
  | 'health-shift'
  | 'spiritual';

export type TurningPointStatus = 'past' | 'active' | 'upcoming';

export interface LifeTurningPoint {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  ageRangeHi: string;
  yearRangeHi: string;
  startAge: number;
  endAge: number;
  category: TurningPointCategory;
  categoryLabelHi: string;
  titleHi: string;
  triggerLabelHi: string;
  intensity: 'high' | 'moderate';
  status: TurningPointStatus;
  predictionHi: string;
  actionAdviceHi: string;
}

export interface MarriagePartnerProfile {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  seventhRashiHi: string;
  seventhLordHi: string;
  seventhLordHouse: number;
  seventhLordDignityHi: string;
  planetsInSeventhHi: string[];
  darakarakaHi: string;
  darakarakaDetailHi: string;
  navamshaSupportHi: string;
  harmonyIndexPct: number;
  appearanceAndAuraHi: string;
  personalityTraitsHi: string[];
  careerBackgroundHi: string;
  meetingAndDynamicHi: string;
  marriageTimingWindowsHi: string[];
  upapadaRashiHi?: string;
  upapadaNoteHi?: string;
  d9SeventhLordHi?: string;
}

export type SensitiveYogaLevel = 'clear' | 'mild' | 'moderate' | 'strong';

export interface SensitiveClassicalYogaItem {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: 'divorce-separation' | 'maraka-longevity' | 'charitra-temptation';
  titleHi: string;
  subtitleEn: string;
  level: SensitiveYogaLevel;
  statusLabelHi: string;
  scoreLabelHi: string;
  detectedFactorsHi: string[];
  protectiveFactorsHi: string[];
  classicalInterpretationHi: string;
  cautionWindowsHi: string[];
  remediesAndGuidanceHi: string[];
}

export interface LifeEventsPredictionReport {
  personName: string;
  birthYear: number;
  currentAge: number;
  lagnaHi: string;
  chandraRashiHi: string;
  currentDashaSummaryHi: string;
  turningPoints: LifeTurningPoint[];
  spouseProfile: MarriagePartnerProfile;
  sensitiveYogas: SensitiveClassicalYogaItem[];
}

const RASHI_LORD_KEY: PlanetKey[] = [
  'mars', // 0 Mesha
  'venus', // 1 Vrishabha
  'mercury', // 2 Mithuna
  'moon', // 3 Karka
  'sun', // 4 Simha
  'mercury', // 5 Kanya
  'venus', // 6 Tula
  'mars', // 7 Vrishchika
  'jupiter', // 8 Dhanu
  'saturn', // 9 Makara
  'saturn', // 10 Kumbha
  'jupiter', // 11 Meena
];

const PLANET_NAME_HI: Record<PlanetKey, string> = {
  sun: 'सूर्य',
  moon: 'चन्द्र',
  mars: 'मंगल',
  mercury: 'बुध',
  jupiter: 'बृहस्पति (गुरु)',
  venus: 'शुक्र',
  saturn: 'शनि',
  rahu: 'राहु',
  ketu: 'केतु',
};

const PLANET_MATURITY_AGE: Record<PlanetKey, number> = {
  jupiter: 16,
  sun: 22,
  moon: 24,
  venus: 25,
  mars: 28,
  mercury: 32,
  saturn: 36,
  rahu: 42,
  ketu: 48,
};

const MALEFIC_KEYS: PlanetKey[] = ['saturn', 'mars', 'rahu', 'ketu', 'sun'];
const BENEFIC_KEYS: PlanetKey[] = ['jupiter', 'venus', 'mercury', 'moon'];

function getPlanet(
  kundali: KundaliData,
  key: PlanetKey
): KundaliPlanetPosition | undefined {
  return kundali.planets.find((p) => p.key === key);
}

function getHouseLordKey(kundali: KundaliData, houseNum: number): PlanetKey {
  const rashiIdx = (kundali.lagnaRashiIndex + houseNum - 1) % 12;
  return RASHI_LORD_KEY[rashiIdx] ?? 'sun';
}

function getOwnedHouses(kundali: KundaliData, key: PlanetKey): number[] {
  const houses: number[] = [];
  for (let h = 1; h <= 12; h++) {
    if (getHouseLordKey(kundali, h) === key) {
      houses.push(h);
    }
  }
  return houses;
}

function isStrongDignity(p?: KundaliPlanetPosition): boolean {
  if (!p) return false;
  return p.dignity === 'exalted' || p.dignity === 'own' || p.dignity === 'friend';
}

function isAfflictedDignity(p?: KundaliPlanetPosition): boolean {
  if (!p) return false;
  return p.dignity === 'debilitated' || p.dignity === 'enemy' || p.isCombust;
}

function getHouseStatus(
  startAge: number,
  endAge: number,
  currentAge: number
): TurningPointStatus {
  if (currentAge > endAge) return 'past';
  if (currentAge >= startAge && currentAge <= endAge) return 'active';
  return 'upcoming';
}

function parseBirthYear(birthDateStr: string): number {
  const y = parseInt(birthDateStr.split('-')[0] ?? '1995', 10);
  return Number.isFinite(y) && y >= 1700 && y <= 2300 ? y : 1995;
}

/**
 * Compute Jaimini Upapada Lagna (UL = Arudha Pada of 12th house, with 1st/7th exception)
 */
function computeUpapadaLagnaRashi(kundali: KundaliData): {
  rashiIndex: number;
  rashiNameHi: string;
  lordKey: PlanetKey;
} {
  const twelfthSign = (kundali.lagnaRashiIndex + 11) % 12;
  const twelfthLordKey = RASHI_LORD_KEY[twelfthSign] ?? 'jupiter';
  const lordPlanet = getPlanet(kundali, twelfthLordKey);
  if (!lordPlanet) {
    return {
      rashiIndex: twelfthSign,
      rashiNameHi: RASHI_NAMES_HI[twelfthSign] ?? 'मीन',
      lordKey: twelfthLordKey,
    };
  }
  const distFrom12th = (lordPlanet.rashiIndex - twelfthSign + 12) % 12;
  let ulSign = (lordPlanet.rashiIndex + distFrom12th) % 12;
  // Jaimini 1st/7th exception relative to the 12th house
  if (distFrom12th === 0 || distFrom12th === 6) {
    ulSign = (ulSign + 9) % 12;
  }
  return {
    rashiIndex: ulSign,
    rashiNameHi: RASHI_NAMES_HI[ulSign] ?? 'मीन',
    lordKey: twelfthLordKey,
  };
}

/**
 * Find Jaimini Darakaraka (planet among Sun..Saturn with lowest degree in sign)
 */
function findDarakaraka(kundali: KundaliData): KundaliPlanetPosition {
  const sevenPlanets = kundali.planets.filter(
    (p) => p.key !== 'rahu' && p.key !== 'ketu'
  );
  return (
    [...sevenPlanets].sort((a, b) => a.degreeInRashi - b.degreeInRashi)[0] ??
    kundali.planets[0]
  );
}

const SEVENTH_RASHI_TRAITS: Record<
  number,
  { aura: string; traits: string[]; career: string; meeting: string }
> = {
  0: {
    aura: 'ऊर्जावान, स्पष्टवादी, आत्मविश्वासी और त्वरित निर्णय लेने वाला व्यक्तित्व।',
    traits: [
      'साहसी, कर्मठ और स्वतंत्र विचारधारा',
      'स्पष्ट बोलने वाला तथा सीधा स्वभाव',
      'नए कार्यों में पहल करने की प्रवृत्ति',
      'परिवार की सुरक्षा के प्रति समर्पित',
    ],
    career: 'प्रशासन, इंजीनियरिंग, खेल, रक्षा, उद्यमिता या तकनीकी नेतृत्व से जुड़ाव संभव।',
    meeting: 'कार्यस्थल, किसी सक्रिय परियोजना या पारिवारिक पहल के माध्यम से शीघ्र जुड़ाव।',
  },
  1: {
    aura: 'सौम्य, आकर्षक, स्थिर स्वभाव और कला-सौंदर्य के प्रति गहरी रुचि रखने वाला।',
    traits: [
      'धैर्यवान, विश्वसनीय और व्यावहारिक दृष्टिकोण',
      'गृह-सज्जा, संगीत, भोजन व कला का प्रेमी',
      'आर्थिक स्थिरता व बचत के प्रति सजग',
      'निष्ठावान और दीर्घकालिक संबंधों का समर्थक',
    ],
    career: 'वित्त, बैंकिंग, डिज़ाइन, कला, कृषि, आतिथ्य या पारिवारिक व्यवसाय में दक्ष।',
    meeting: 'पारिवारिक परिचय, सांस्कृतिक आयोजन या साझा सामाजिक दायरे से आत्मीय भेंट।',
  },
  2: {
    aura: 'बुद्धिमान, वाकपटु, जिज्ञासु और युवा ऊर्जा से परिपूर्ण संवादशील व्यक्तित्व।',
    traits: [
      'तेज़ बुद्धि, हास्य-बोध और प्रभावशाली संवाद कला',
      'नई चीज़ें सीखने व यात्रा करने का शौकीन',
      'बहुमुखी प्रतिभा और लचीला दृष्टिकोण',
      'मित्रवत और बौद्धिक चर्चाओं का प्रेमी',
    ],
    career: 'संचार, मीडिया, आईटी, शिक्षा, लेखन, परामर्श या व्यापार प्रबंधन में प्रवीण।',
    meeting: 'अध्ययन, सेमिनार, डिजिटल माध्यम, मित्र-मंडली या पेशेवर नेटवर्क के जरिए।',
  },
  3: {
    aura: 'संवेदनशील, स्नेहशील, पारिवारिक मूल्यों से जुड़ा और देखभाल करने वाला स्वभाव।',
    traits: [
      'अत्यंत भावुक, करुणामय और परिवार-केंद्रित',
      'तीव्र अंतर्ज्ञान (इंट्यूशन) और अपनों के प्रति सुरक्षा भाव',
      'घर को सुखद और शांत बनाने में कुशल',
      'भावनात्मक निष्ठा को सर्वोच्च प्राथमिकता देने वाला',
    ],
    career: 'स्वास्थ्य सेवा, शिक्षण, मनोविज्ञान, खानपान, मानव संसाधन या जनसेवा।',
    meeting: 'मातृ-पक्ष, करीबी रिश्तेदारों या भावनात्मक विश्वास से बने परिचय द्वारा।',
  },
  4: {
    aura: 'प्रभावशाली, गरिमामय, स्वाभिमानी और नेतृत्व गुणों से युक्त तेजस्वी व्यक्तित्व।',
    traits: [
      'उदार हृदय, स्वाभिमानी और मजबूत इच्छाशक्ति',
      'समाज व कार्यक्षेत्र में सम्मान पाने की क्षमता',
      'स्पष्ट सिद्धांत और पारदर्शी आचरण',
      'जीवनसाथी को आगे बढ़ाने वाला प्रेरक स्वभाव',
    ],
    career: 'प्रबंधन, सरकारी सेवा, राजनीति, कला-मंच, चिकित्सा या स्वतंत्र संस्थान।',
    meeting: 'प्रतिष्ठित पारिवारिक प्रस्ताव, नेतृत्व मंच या सम्मानजनक सामाजिक अवसर पर।',
  },
  5: {
    aura: 'व्यवस्थित, विश्लेषणात्मक, विनम्र और कर्तव्यनिष्ठ व्यावहारिक व्यक्तित्व।',
    traits: [
      'सूक्ष्म दृष्टि, योजनाबद्ध कार्यशैली और स्वच्छता प्रेमी',
      'स्वास्थ्य, दिनचर्या और वित्तीय अनुशासन के प्रति सजग',
      'विनम्र, सेवाभावी और तार्किक निर्णयकर्ता',
      'विश्वसनीय और शांत संकट-प्रबंधक',
    ],
    career: 'लेखांकन, डेटा विश्लेषण, चिकित्सा, कानून, शोध, संपादन या सेवा उद्योग।',
    meeting: 'व्यावसायिक संपर्क, शैक्षणिक संस्थान या सुव्यवस्थित पारिवारिक चयन द्वारा।',
  },
  6: {
    aura: 'संतुलित, सुरुचिपूर्ण, कूटनीतिक और मधुर व्यवहार वाला आकर्षक व्यक्तित्व।',
    traits: [
      'न्यायप्रिय, शांत और सभी को साथ लेकर चलने वाला',
      'उत्तम वेशभूषा, शिष्टाचार और सौंदर्य बोध',
      'संवाद और समझौते से विवाद सुलझाने में निपुण',
      'साझेदारी और सामाजिक प्रतिष्ठा को महत्व देने वाला',
    ],
    career: 'कानून, कूटनीति, फैशन, जनसंपर्क, आर्किटेक्चर, कला या साझेदारी व्यवसाय।',
    meeting: 'सामाजिक समारोह, मित्रों के परिचय या कलात्मक/पेशेवर मंच पर।',
  },
  7: {
    aura: 'गंभीर, रहस्यमयी गहराई वाला, दृढ़ निश्चयी और अत्यंत निष्ठावान व्यक्तित्व।',
    traits: [
      'गहरी भावनात्मक प्रतिबद्धता और अडिग समर्पण',
      'कठिन परिस्थितियों में धैर्य और शोध-दृष्टि',
      'निजता का सम्मान और चुनिंदा गहरे रिश्ते',
      'संकट में चट्टान की तरह साथ खड़े रहने वाला',
    ],
    career: 'शोध, चिकित्सा/सर्जरी, वित्तीय निवेश, बीमा, मनोविज्ञान, तकनीक या जाँच क्षेत्र।',
    meeting: 'अप्रत्याशित मोड़, गहन पारस्परिक संवाद या परिवर्तनकारी जीवन चरण में।',
  },
  8: {
    aura: 'आशावादी, ज्ञानप्रिय, धार्मिक-दार्शनिक और खुले विचारों वाला प्रेरक व्यक्तित्व।',
    traits: [
      'सत्यनिष्ठ, नैतिक मूल्यों व उच्च शिक्षा का समर्थक',
      'यात्रा, दर्शन और नए अनुभवों के प्रति उत्साही',
      'उदार, सकारात्मक और मार्गदर्शक स्वभाव',
      'व्यापक दृष्टिकोण और आध्यात्मिक संतुलन',
    ],
    career: 'शिक्षण, परामर्श, कानून, प्रकाशन, अंतरराष्ट्रीय व्यापार या आध्यात्मिक कार्य।',
    meeting: 'उच्च शिक्षा, तीर्थ/यात्रा, गुरुजन या प्रतिष्ठित पारिवारिक संपर्क से।',
  },
  9: {
    aura: 'परिपक्व, अनुशासित, महत्वाकांक्षी और दीर्घकालिक जिम्मेदारी निभाने वाला।',
    traits: [
      'मेहनती, यथार्थवादी और अपने वचन का पक्का',
      'समय के साथ प्रगाढ़ होने वाला स्थिर प्रेम',
      'पारिवारिक कर्तव्यों व करियर में उच्च अनुशासन',
      'दिखावे से दूर, ठोस परिणामों में विश्वास रखने वाला',
    ],
    career: 'कॉर्पोरेट प्रशासन, इंजीनियरिंग, रियल एस्टेट, विधि, विनिर्माण या लोक सेवा।',
    meeting: 'कार्यक्षेत्र, दीर्घकालिक परिचय या पारंपरिक पारिवारिक व्यवस्था द्वारा।',
  },
  10: {
    aura: 'मौलिक चिंतक, मानवतावादी, आधुनिक दृष्टिकोण और स्वतंत्र बुद्धि वाला।',
    traits: [
      'मित्रवत, प्रगतिशील और रूढ़ियों से ऊपर सोचने वाला',
      'सामाजिक नेटवर्क और सामूहिक लक्ष्यों में सक्रिय',
      'बौद्धिक स्वतंत्रता और समानता का सम्मान',
      'नवाचार और दीर्घकालिक योजना में कुशल',
    ],
    career: 'विज्ञान, प्रौद्योगिकी, सामाजिक उद्यम, विमानन, नेटवर्किंग या अनुसंधान।',
    meeting: 'मित्र-समूह, किसी सामुदायिक पहल या आधुनिक पेशेवर माध्यम से।',
  },
  11: {
    aura: 'करुणामय, कल्पनाशील, आध्यात्मिक और कोमल हृदय वाला शांत व्यक्तित्व।',
    traits: [
      'दयालु, क्षमाशील और निःस्वार्थ सहयोगी भावना',
      'कला, संगीत, लेखन या आध्यात्मिक साधना में रुचि',
      'गहरी संवेदनशीलता और शांत गृह-वातावरण का निर्माता',
      'समर्पण और आत्मीयता को भौतिक लाभ से ऊपर रखने वाला',
    ],
    career: 'उपचार, कला, फिल्म/संगीत, परामर्श, शिक्षा, अध्यात्म या विदेश से जुड़ा कार्य।',
    meeting: 'आध्यात्मिक/सांस्कृतिक कार्यक्रम, रचनात्मक मंच या संयोगपूर्ण पारिवारिक योग से।',
  },
};

function generateLifeEventsPredictionCore(
  kundali: KundaliData,
  dasha: VimshottariResult,
  referenceDate: Date = appNow()
): LifeEventsPredictionReport {
  const birthYear = parseBirthYear(kundali.birthDateStr);
  const currentYear = referenceDate.getFullYear();
  const currentAge = Math.max(0, currentYear - birthYear);

  const PARASHARI_DRISHTI_OFFSETS: Record<PlanetKey, number[]> = {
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

  const aspectsOnHouse = (houseNum: number): PlanetKey[] =>
    kundali.planets
      .filter((p) =>
        PARASHARI_DRISHTI_OFFSETS[p.key].some(
          (offset) => ((p.house - 1 + offset - 1) % 12) + 1 === houseNum
        )
      )
      .map((p) => p.key);

  const lagnaLordKey = getHouseLordKey(kundali, 1);
  const secondLordKey = getHouseLordKey(kundali, 2);
  const seventhLordKey = getHouseLordKey(kundali, 7);
  const eighthLordKey = getHouseLordKey(kundali, 8);
  const ninthLordKey = getHouseLordKey(kundali, 9);
  const tenthLordKey = getHouseLordKey(kundali, 10);
  const eleventhLordKey = getHouseLordKey(kundali, 11);
  const twelfthLordKey = getHouseLordKey(kundali, 12);

  const lagnaLord = getPlanet(kundali, lagnaLordKey);
  const seventhLord = getPlanet(kundali, seventhLordKey);
  const eighthLord = getPlanet(kundali, eighthLordKey);
  const tenthLord = getPlanet(kundali, tenthLordKey);
  const jupiter = getPlanet(kundali, 'jupiter');
  const venus = getPlanet(kundali, 'venus');
  const saturn = getPlanet(kundali, 'saturn');
  const mars = getPlanet(kundali, 'mars');
  const moon = getPlanet(kundali, 'moon');
  const rahu = getPlanet(kundali, 'rahu');
  const ketu = getPlanet(kundali, 'ketu');

  const seventhRashiIdx = (kundali.lagnaRashiIndex + 6) % 12;
  const seventhRashiHi = RASHI_NAMES_HI[seventhRashiIdx] ?? 'तुला';
  const planetsIn7th = kundali.planets.filter((p) => p.house === 7);
  const planetsIn8th = kundali.planets.filter((p) => p.house === 8);
  const aspectsOn7th = aspectsOnHouse(7);
  const aspectsOn1st = aspectsOnHouse(1);
  const aspectsOn8th = aspectsOnHouse(8);

  const jupiterProtects7th =
    jupiter?.house === 7 ||
    aspectsOn7th.includes('jupiter') ||
    (seventhLord && jupiter && jupiter.house === seventhLord.house);

  const jupiterProtectsLagna =
    jupiter?.house === 1 || aspectsOn1st.includes('jupiter');

  // ============================================================================
  // 1. MAJOR LIFE EVENTS & TURNING POINTS (DASHAS + MATURITY + SATURN/RAHU CYCLES)
  // ============================================================================
  const turningPoints: LifeTurningPoint[] = [];

  const getMahaAtAge = (age: number) => {
    const targetYear = birthYear + age;
    return (
      dasha.mahadashas.find(
        (m) =>
          m.startDate.getFullYear() <= targetYear &&
          m.endDate.getFullYear() >= targetYear
      ) ?? dasha.activeMahadasha
    );
  };

  // Milestone 1: Early Foundation & Direction (Age 18–23, Rahu Return 1 + Sun/Jupiter maturity)
  const mEarly = getMahaAtAge(20);
  turningPoints.push({
    id: 'early-direction',
    ageRangeHi: 'आयु 18–24 वर्ष',
    yearRangeHi: `${birthYear + 18} – ${birthYear + 24}`,
    startAge: 18,
    endAge: 24,
    category: 'turning-point',
    categoryLabelHi: 'प्रारंभिक दिशा व शिक्षा मोड़',
    titleHi: 'प्रथम राहु चक्र व द्वितीय गुरु चक्र — स्वतंत्र पहचान निर्माण',
    triggerLabelHi: `राहु-केतु प्रथम वापसी (18.5 वर्ष) · सूर्य (22) व गुरु द्वितीय वापसी (~24 वर्ष) · ${mEarly.planet.nameHi} महादशा`,
    intensity: 'moderate',
    status: getHouseStatus(18, 24, currentAge),
    predictionHi: `शिक्षा, कौशल चयन और आत्मनिर्भरता की नींव इस काल में पड़ती है। ${mEarly.planet.nameHi} महादशा और गुरु के द्वितीय चक्र (~24 वर्ष) के प्रभाव से सोच में परिपक्वता और भविष्य के कार्यक्षेत्र की स्पष्ट रूपरेखा बनती है।`,
    actionAdviceHi: 'इस चरण में उच्च कौशल सीखने, अनुशासित दिनचर्या और गुरुजनों के मार्गदर्शन को प्राथमिकता दें।',
  });

  // Milestone 2: Marriage / Core Partnership Window (derived from 7th lord + Venus/Jupiter maturity + Dashas)
  const marriageTriggerPlanets: PlanetKey[] = Array.from(
    new Set<PlanetKey>([seventhLordKey, 'venus', 'jupiter', secondLordKey, eleventhLordKey])
  );
  const marriageMahaCandidates = dasha.mahadashas.filter((m) => {
    const sAge = m.startDate.getFullYear() - birthYear;
    const eAge = m.endDate.getFullYear() - birthYear;
    return eAge >= 22 && sAge <= 34;
  });

  const primaryMarriageStart =
    saturn?.house === 7 || saturn?.key === seventhLordKey || aspectsOn7th.includes('saturn')
      ? 27
      : 24;
  const primaryMarriageEnd = primaryMarriageStart + 4;
  const mMarriage = getMahaAtAge(primaryMarriageStart + 1);

  turningPoints.push({
    id: 'marriage-window',
    ageRangeHi: `आयु ${primaryMarriageStart}–${primaryMarriageEnd} वर्ष`,
    yearRangeHi: `${birthYear + primaryMarriageStart} – ${birthYear + primaryMarriageEnd}`,
    startAge: primaryMarriageStart,
    endAge: primaryMarriageEnd,
    category: 'marriage',
    categoryLabelHi: 'विवाह एवं जीवनसाथी योग',
    titleHi: 'प्रमुख विवाह, साझेदारी व गृहस्थ प्रारंभ काल',
    triggerLabelHi: `सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} (${seventhLord?.house ?? 7}वाँ भाव) · शुक्र परिपक्वता (25 वर्ष) · ${mMarriage.planet.nameHi} दशा`,
    intensity: 'high',
    status: getHouseStatus(primaryMarriageStart, primaryMarriageEnd, currentAge),
    predictionHi:
      saturn?.house === 7 || aspectsOn7th.includes('saturn')
        ? `सप्तम भाव पर शनि के अनुशासित प्रभाव से परिपक्व, सोच-समझकर और स्थिर विवाह का प्रबल योग आयु ${primaryMarriageStart}–${primaryMarriageEnd} के मध्य बनता है।`
        : `सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} एवं शुक्र-गुरु के संयोग से आयु ${primaryMarriageStart}–${primaryMarriageEnd} के बीच शुभ विवाह और स्थायी साझेदारी का श्रेष्ठ योग सक्रिय होता है।`,
    actionAdviceHi:
      'विवाह निर्णय में केवल बाहरी आकर्षण के बजाय अष्टकूट, नवमांश (D9) और वैचारिक पारदर्शिता को महत्व दें।',
  });

  // Milestone 3: First Major Career / Saturn Return Turning Point (Age 28–31)
  const mSaturnReturn = getMahaAtAge(29);
  turningPoints.push({
    id: 'saturn-return-career',
    ageRangeHi: 'आयु 28–31 वर्ष',
    yearRangeHi: `${birthYear + 28} – ${birthYear + 31}`,
    startAge: 28,
    endAge: 31,
    category: 'career',
    categoryLabelHi: 'निर्णायक करियर मोड़ (शनि वापसी)',
    titleHi: 'प्रथम शनि वापसी (~29.5 वर्ष) — कर्मक्षेत्र में बड़ा बदलाव व दायित्व वृद्धि',
    triggerLabelHi: `शनि प्रथम वापसी (~29.5 वर्ष) · मंगल परिपक्वता (28) · दशमेश ${PLANET_NAME_HI[tenthLordKey]}`,
    intensity: 'high',
    status: getHouseStatus(28, 31, currentAge),
    predictionHi: `यह जीवन के सबसे महत्वपूर्ण निर्णायक मोड़ों में से एक होता है। दशमेश ${PLANET_NAME_HI[tenthLordKey]} (${tenthLord?.house ?? 10}वाँ भाव) व ${mSaturnReturn.planet.nameHi} महादशा के प्रभाव से नौकरी/व्यवसाय में बड़ा परिवर्तन, स्थान-परिवर्तन या उच्च उत्तरदायित्व मिलता है।`,
    actionAdviceHi: 'शॉर्टकट से बचें; इस समय किया गया ठोस परिश्रम अगले १२–१५ वर्षों की प्रतिष्ठा की आधारशिला बनता है।',
  });

  // Milestone 4: Saturn Maturity, Jupiter Return (36y) & Wealth Consolidation (Age 35–39)
  const mSaturnMature = getMahaAtAge(36);
  turningPoints.push({
    id: 'wealth-consolidation',
    ageRangeHi: 'आयु 35–39 वर्ष',
    yearRangeHi: `${birthYear + 35} – ${birthYear + 39}`,
    startAge: 35,
    endAge: 39,
    category: 'wealth',
    categoryLabelHi: 'धन, संपत्ति व स्थायित्व',
    titleHi: 'शनि परिपक्वता व तृतीय गुरु वापसी (36 वर्ष) — संपत्ति व प्रतिष्ठा विस्तार',
    triggerLabelHi: `शनि परिपक्वता (36) · गुरु तृतीय वापसी (36) · राहु द्वितीय वापसी (37) · एकादशेश ${PLANET_NAME_HI[eleventhLordKey]} · ${mSaturnMature.planet.nameHi} दशा`,
    intensity: 'high',
    status: getHouseStatus(35, 39, currentAge),
    predictionHi: `आयु ३६ के बाद शनि के परिपक्व होने व तृतीय गुरु चक्र के संयोग से करियर के संघर्ष स्थिर लाभ, स्थायी संपत्ति (भूमि/भवन) और सामाजिक प्रतिष्ठा में रूपांतरित होते हैं। ${mSaturnMature.planet.nameHi} महादशा नए आय-स्रोतों का विस्तार करती है।`,
    actionAdviceHi: 'दीर्घकालिक निवेश, पारिवारिक सुरक्षा योजना और व्यर्थ जोखिम से बचाव इस चरण को अत्यंत समृद्ध बनाएगा।',
  });

  // Milestone 5: Rahu Maturity & Mid-Life Reinvention (Age 42–46)
  const mRahuMature = getMahaAtAge(43);
  turningPoints.push({
    id: 'midlife-reinvention',
    ageRangeHi: 'आयु 42–46 वर्ष',
    yearRangeHi: `${birthYear + 42} – ${birthYear + 46}`,
    startAge: 42,
    endAge: 46,
    category: 'turning-point',
    categoryLabelHi: 'मध्यायु निर्णायक रूपांतरण',
    titleHi: 'राहु परिपक्वता (42 वर्ष) — नेतृत्व विस्तार या दिशा परिवर्तन',
    triggerLabelHi: `राहु परिपक्वता (42 वर्ष · ${rahu?.house ?? 1}वाँ भाव) · ${mRahuMature.planet.nameHi} महादशा`,
    intensity: 'high',
    status: getHouseStatus(42, 46, currentAge),
    predictionHi: `राहु के ${rahu?.house ?? 1}वें भाव में होने से आयु ४२–४६ के बीच महत्वाकांक्षा, अधिकार या कार्यशैली में बड़ा रूपांतरण आता है। अनेक जातक इस समय स्वतंत्र व्यवसाय, नेतृत्व भूमिका या विदेश/बड़े मंच से जुड़ते हैं।`,
    actionAdviceHi: 'बड़े निर्णय भावनात्मक आवेश के बजाय स्पष्ट सलाह और संतुलित स्वास्थ्य के साथ लें।',
  });

  // Milestone 6: Ketu Maturity & Inner Wisdom / Health Care (Age 48–54)
  const mKetuMature = getMahaAtAge(50);
  turningPoints.push({
    id: 'ketu-wisdom-health',
    ageRangeHi: 'आयु 48–54 वर्ष',
    yearRangeHi: `${birthYear + 48} – ${birthYear + 54}`,
    startAge: 48,
    endAge: 54,
    category: 'health-shift',
    categoryLabelHi: 'स्वास्थ्य सजगता व आंतरिक परिपक्वता',
    titleHi: 'केतु परिपक्वता (48 वर्ष) — जीवनशैली संतुलन व मार्गदर्शन भूमिका',
    triggerLabelHi: `केतु परिपक्वता (48 वर्ष · ${ketu?.house ?? 7}वाँ भाव) · ${mKetuMature.planet.nameHi} महादशा`,
    intensity: 'moderate',
    status: getHouseStatus(48, 54, currentAge),
    predictionHi: `यह चरण भौतिक दौड़ के साथ मानसिक शांति, स्वास्थ्य संरक्षण और अनुभव-आधारित मार्गदर्शन की ओर मोड़ता है। ${mKetuMature.planet.nameHi} महादशा में नियमित स्वास्थ्य जाँच व तनाव प्रबंधन विशेष लाभ देता है।`,
    actionAdviceHi: 'योग, सात्विक आहार, वार्षिक स्वास्थ्य परीक्षण और अगली पीढ़ी के मार्गदर्शन पर ध्यान केंद्रित करें।',
  });

  // Milestone 7: Second Saturn Return & Legacy Phase (Age 58–65)
  const mLegacy = getMahaAtAge(60);
  turningPoints.push({
    id: 'second-saturn-legacy',
    ageRangeHi: 'आयु 58–65 वर्ष',
    yearRangeHi: `${birthYear + 58} – ${birthYear + 65}`,
    startAge: 58,
    endAge: 65,
    category: 'spiritual',
    categoryLabelHi: 'विरासत, धर्म व आध्यात्मिक उत्कर्ष',
    titleHi: 'द्वितीय शनि वापसी (~59 वर्ष) — अनुभव-प्रतिष्ठा, धर्म व शांति काल',
    triggerLabelHi: `द्वितीय शनि वापसी · नवमेश ${PLANET_NAME_HI[ninthLordKey]} · ${mLegacy.planet.nameHi} महादशा`,
    intensity: 'moderate',
    status: getHouseStatus(58, 65, currentAge),
    predictionHi: `नवमेश ${PLANET_NAME_HI[ninthLordKey]} व द्वितीय शनि चक्र के संयोग से यह अवधि सामाजिक सम्मान, पारिवारिक विरासत सुदृढ़ करने, तीर्थयात्रा और गहन आध्यात्मिक संतोष का सुंदर अध्याय खोलती है।`,
    actionAdviceHi: 'संपत्ति व पारिवारिक दायित्वों का सुव्यवस्थित हस्तांतरण और शांत साधना जीवन को पूर्णता देती है।',
  });

  // Also inject the user's NEXT upcoming Mahadasha transition as a highlighted exact turning point if it's distinct & upcoming!
  const nextUpcomingMaha = dasha.mahadashas.find(
    (m) => m.startDate.getFullYear() > currentYear && m.startDate.getFullYear() <= birthYear + 75
  );
  if (nextUpcomingMaha) {
    const startAge = Math.max(1, nextUpcomingMaha.startDate.getFullYear() - birthYear);
    const endAge = Math.min(90, nextUpcomingMaha.endDate.getFullYear() - birthYear);
    const mPlanet = getPlanet(kundali, nextUpcomingMaha.planet.key);
    const owned = getOwnedHouses(kundali, nextUpcomingMaha.planet.key);
    const ownedStr = owned.length > 0 ? `${owned.join(', ')} भाव स्वामी` : 'छाया ग्रह प्रभाव';

    turningPoints.push({
      id: `next-dasha-${nextUpcomingMaha.planet.key}`,
      ageRangeHi: `आयु ${startAge}–${endAge} वर्ष`,
      yearRangeHi: `${nextUpcomingMaha.startDate.getFullYear()} – ${nextUpcomingMaha.endDate.getFullYear()}`,
      startAge,
      endAge,
      category: 'turning-point',
      categoryLabelHi: 'आगामी महादशा परिवर्तन',
      titleHi: `${nextUpcomingMaha.planet.nameHi} महादशा प्रारंभ — प्रमुख दशा संधि मोड़`,
      triggerLabelHi: `${nextUpcomingMaha.planet.nameHi} महादशा (${mPlanet?.house ?? 1}वाँ भाव · ${ownedStr})`,
      intensity: 'high',
      status: 'upcoming',
      predictionHi: `${nextUpcomingMaha.startStrHi} से ${nextUpcomingMaha.planet.nameHi} महादशा प्रारंभ होगी। ${nextUpcomingMaha.planet.mahadashaThemeHi} — इस दशा-संधि पर जीवन की प्राथमिकताओं, कार्यक्षेत्र और संबंधों में स्पष्ट नया अध्याय आरंभ होगा।`,
      actionAdviceHi: nextUpcomingMaha.planet.sadhanaUpayaHi,
    });
  }

  turningPoints.sort((a, b) => a.startAge - b.startAge);

  // ============================================================================
  // 2. MARRIAGE PARTNER TRAITS (7TH HOUSE + 7TH LORD + D9 + DARAKARAKA)
  // ============================================================================
  const baseSpouseMeta = SEVENTH_RASHI_TRAITS[seventhRashiIdx] ?? SEVENTH_RASHI_TRAITS[6];
  const darakaraka = findDarakaraka(kundali);

  const extraTraits: string[] = [...baseSpouseMeta.traits];
  if (planetsIn7th.some((p) => p.key === 'jupiter')) {
    extraTraits.push('सप्तम में गुरु: ज्ञानी, संस्कारवान, न्यायप्रिय और मार्गदर्शक जीवनसाथी');
  }
  if (planetsIn7th.some((p) => p.key === 'venus')) {
    extraTraits.push('सप्तम में शुक्र: कलात्मक, आकर्षक, स्नेहशील और सुख-सुविधा प्रेमी');
  }
  if (planetsIn7th.some((p) => p.key === 'saturn')) {
    extraTraits.push('सप्तम में शनि: गंभीर, अनुशासित, परिपक्व और दीर्घकालिक निष्ठावान');
  }
  if (planetsIn7th.some((p) => p.key === 'mars')) {
    extraTraits.push('सप्तम में मंगल: तेजस्वी, स्पष्टवादी, सक्रिय और दृढ़ निश्चयी (संवाद में सौम्यता आवश्यक)');
  }
  if (planetsIn7th.some((p) => p.key === 'rahu')) {
    extraTraits.push('सप्तम में राहु: आधुनिक, गैर-पारंपरिक या भिन्न संस्कृति/क्षेत्र से जुड़ा आकर्षक व्यक्तित्व');
  }
  if (planetsIn7th.some((p) => p.key === 'mercury')) {
    extraTraits.push('सप्तम में बुध: युवा स्वभाव, संवाद-कुशल और बौद्धिक रूप से प्रखर');
  }
  if (planetsIn7th.some((p) => p.key === 'moon')) {
    extraTraits.push('सप्तम में चन्द्र: कोमल, संवेदनशील और भावनात्मक रूप से गहरा जुड़ाव रखने वाला');
  }
  if (planetsIn7th.some((p) => p.key === 'sun')) {
    extraTraits.push('सप्तम में सूर्य: स्वाभिमानी, प्रतिष्ठित और मजबूत आत्मसम्मान वाला');
  }

  // Upapada Lagna (UL) & Navamsha (D9) 7th-Lord Strength
  const upapada = computeUpapadaLagnaRashi(kundali);
  const upapadaLordKey = RASHI_LORD_KEY[upapada.rashiIndex] ?? 'jupiter';
  const upapadaLordPlanet = getPlanet(kundali, upapadaLordKey);
  const planetsInUL = kundali.planets.filter((p) => p.rashiIndex === upapada.rashiIndex);
  const ulBeneficSupported =
    isStrongDignity(upapadaLordPlanet) ||
    planetsInUL.some((p) => BENEFIC_KEYS.includes(p.key));
  const ulMaleficStressed = planetsInUL.filter((p) => MALEFIC_KEYS.includes(p.key)).length >= 2;

  const d9SeventhRashiIdx = (kundali.navamshaLagnaRashiIndex + 6) % 12;
  const d9SeventhLordKey = RASHI_LORD_KEY[d9SeventhRashiIdx] ?? 'venus';
  const d9SeventhLordPlanet = getPlanet(kundali, d9SeventhLordKey);
  const d9SeventhLordStrong = isStrongDignity(d9SeventhLordPlanet);

  const navamshaStrong =
    isStrongDignity(seventhLord) ||
    d9SeventhLordStrong ||
    (venus && isStrongDignity(venus)) ||
    (jupiter && isStrongDignity(jupiter));

  let harmonyIndex = 72;
  if (isStrongDignity(seventhLord)) harmonyIndex += 8;
  if (d9SeventhLordStrong) harmonyIndex += 6;
  if (ulBeneficSupported) harmonyIndex += 5;
  if (ulMaleficStressed) harmonyIndex -= 5;
  if (isAfflictedDignity(seventhLord)) harmonyIndex -= 10;
  if (seventhLord && [6, 8, 12].includes(seventhLord.house)) harmonyIndex -= 9;
  if (jupiterProtects7th) harmonyIndex += 9;
  if (planetsIn7th.some((p) => BENEFIC_KEYS.includes(p.key))) harmonyIndex += 6;
  if (planetsIn7th.filter((p) => MALEFIC_KEYS.includes(p.key)).length >= 2) {
    harmonyIndex -= 14;
  } else if (planetsIn7th.some((p) => MALEFIC_KEYS.includes(p.key))) {
    harmonyIndex -= 6;
  }
  harmonyIndex = Math.max(36, Math.min(96, harmonyIndex));

  const marriageTimingWindowsHi: string[] = [];
  for (const m of marriageMahaCandidates) {
    const relevant =
      marriageTriggerPlanets.includes(m.planet.key) ||
      m.antardashas.some((ad) => marriageTriggerPlanets.includes(ad.planet.key));
    if (relevant) {
      const matchingAntars = m.antardashas
        .filter((ad) => {
          const y = ad.startDate.getFullYear();
          return (
            marriageTriggerPlanets.includes(ad.planet.key) &&
            y >= birthYear + 21 &&
            y <= birthYear + 36
          );
        })
        .slice(0, 2);
      for (const ad of matchingAntars) {
        marriageTimingWindowsHi.push(
          `${m.planet.nameHi} महादशा / ${ad.planet.nameHi} अन्तर्दशा (${ad.startDate.getFullYear()} – ${ad.endDate.getFullYear()})`
        );
      }
    }
  }
  if (marriageTimingWindowsHi.length === 0) {
    marriageTimingWindowsHi.push(
      `शुक्र-गुरु परिपक्वता एवं सप्तमेश सक्रियता काल (${birthYear + primaryMarriageStart} – ${birthYear + primaryMarriageEnd})`
    );
  }

  const upapadaNoteHi = ulBeneficSupported
    ? `उपपद लग्न (UL: ${upapada.rashiNameHi}) के स्वामी ${PLANET_NAME_HI[upapadaLordKey]} शुभ बल में हैं, जो वैवाहिक बंधन व पारिवारिक स्थायित्व को सशक्त आधार देते हैं।`
    : `उपपद लग्न (UL) ${upapada.rashiNameHi} राशि में स्थित है (स्वामी ${PLANET_NAME_HI[upapadaLordKey]}, भाव ${upapadaLordPlanet?.house ?? 1}) — सप्तम व नवमांश के साथ इसका मिलान रिश्ते की गहराई दर्शाता है।`;

  const spouseProfile: MarriagePartnerProfile = {
    seventhRashiHi,
    seventhLordHi: PLANET_NAME_HI[seventhLordKey],
    seventhLordHouse: seventhLord?.house ?? 7,
    seventhLordDignityHi: seventhLord?.dignityLabelHi ?? 'सामान्य',
    planetsInSeventhHi:
      planetsIn7th.length > 0
        ? planetsIn7th.map((p) => `${p.nameHi} (${p.dignityLabelHi})`)
        : ['कोई ग्रह स्थित नहीं (सप्तमेश के बल पर मुख्य फल)'],
    darakarakaHi: `${darakaraka.nameHi} (${darakaraka.degreeFormatted}, ${darakaraka.rashiNameHi})`,
    darakarakaDetailHi: `जैमिनी ज्योतिष में सबसे कम अंश वाला ग्रह दारकारक होता है — ${darakaraka.nameHi} आपके जीवनसाथी के मूल स्वभाव, आत्मिक लक्ष्य और संबंध की धुरी को दर्शाता है।`,
    navamshaSupportHi: navamshaStrong
      ? `नवमांश (D9) सप्तमेश ${PLANET_NAME_HI[d9SeventhLordKey]} एवं D1 सप्तमेश (${seventhLord?.navamshaRashiNameHi ?? seventhRashiHi} नवमांश) दीर्घकालिक वैवाहिक स्थिरता को बल दे रहे हैं।`
      : `नवमांश (D9: ${RASHI_NAMES_HI[d9SeventhRashiIdx]} सप्तम भाव, स्वामी ${PLANET_NAME_HI[d9SeventhLordKey]}) मध्यम है — विवाह के प्रारंभिक वर्षों में धैर्य और संवाद से संबंध निरंतर मजबूत होता है।`,
    harmonyIndexPct: harmonyIndex,
    appearanceAndAuraHi: baseSpouseMeta.aura,
    personalityTraitsHi: extraTraits.slice(0, 6),
    careerBackgroundHi: baseSpouseMeta.career,
    meetingAndDynamicHi: baseSpouseMeta.meeting,
    marriageTimingWindowsHi: marriageTimingWindowsHi.slice(0, 3),
    upapadaRashiHi: upapada.rashiNameHi,
    upapadaNoteHi,
    d9SeventhLordHi: `${PLANET_NAME_HI[d9SeventhLordKey]} (${RASHI_NAMES_HI[d9SeventhRashiIdx]})`,
  };

  // ============================================================================
  // 3. SENSITIVE CLASSICAL YOGA CHECKS (DIVORCE, MARAKA/LONGEVITY, CHARITRA/FIDELITY)
  // ============================================================================

  // 3A. Divorce / Marital Separation Yoga (विवाह-विच्छेद / दांपत्य तनाव योग)
  const divFactors: string[] = [];
  const divProtections: string[] = [];
  let divPoints = 0;

  if (seventhLord && [6, 8, 12].includes(seventhLord.house)) {
    divPoints += 2;
    divFactors.push(
      `सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} का त्रिक भाव (${seventhLord.house}वें भाव) में स्थित होना — दांपत्य संवाद में धैर्य व स्पष्टता की आवश्यकता।`
    );
  } else if (seventhLord) {
    divProtections.push(
      `सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} शुभ/केंद्र-त्रिकोण या सहायक भाव (${seventhLord.house}वें भाव) में स्थित है।`
    );
  }

  const maleficsIn7th = planetsIn7th.filter((p) =>
    ['saturn', 'mars', 'rahu', 'ketu', 'sun'].includes(p.key)
  );
  if (maleficsIn7th.length >= 2) {
    divPoints += 3;
    divFactors.push(
      `सप्तम भाव में एकाधिक क्रूर/पृथकतावादी ग्रह (${maleficsIn7th.map((p) => p.nameHi).join(', ')}) की युति — अहं टकराव या अलगाव तनाव का शास्त्रीय संकेत।`
    );
  } else if (maleficsIn7th.length === 1) {
    divPoints += 1;
    divFactors.push(
      `सप्तम भाव में ${maleficsIn7th[0].nameHi} की उपस्थिति — अपेक्षाओं और संवाद में संतुलन आवश्यक।`
    );
  } else {
    divProtections.push('सप्तम भाव में कोई पृथकतावादी पापग्रह स्थित नहीं है।');
  }

  const sepAspects7th = aspectsOn7th.filter((k) =>
    ['saturn', 'mars', 'rahu', 'ketu'].includes(k)
  );
  if (sepAspects7th.length >= 2) {
    divPoints += 2;
    divFactors.push(
      `सप्तम भाव पर एकाधिक पापदृष्टि (${sepAspects7th.map((k) => PLANET_NAME_HI[k]).join(', ')})।`
    );
  }

  if (isAfflictedDignity(venus)) {
    divPoints += 1;
    divFactors.push(
      `विवाह कारक शुक्र की स्थिति कमजोर/पीड़ित (${venus?.dignityLabelHi}${venus?.isCombust ? ', अस्त' : ''})।`
    );
  } else if (venus && isStrongDignity(venus)) {
    divProtections.push(`विवाह कारक शुक्र शुभ अवस्था (${venus.dignityLabelHi}) में है।`);
  }

  if (kundali.manglik.present) {
    divPoints += 1;
    divFactors.push(
      `मांगलिक योग (${mars?.house ? `${mars.house}वाँ भाव` : 'सक्रिय'}) — विवाह से पूर्व मंगल संतुलन व मिलान आवश्यक।`
    );
  } else {
    divProtections.push('कुंडली मंगल दोष से मुक्त है।');
  }

  if (ulBeneficSupported) {
    divProtections.push(
      `उपपद लग्न (UL: ${upapada.rashiNameHi}) व उसका स्वामी ${PLANET_NAME_HI[upapadaLordKey]} विवाह-बंधन को स्थिरता प्रदान कर रहा है।`
    );
  } else if (ulMaleficStressed) {
    divPoints += 1;
    divFactors.push(
      `उपपद लग्न (${upapada.rashiNameHi}) में एकाधिक क्रूर ग्रह प्रभाव — अपेक्षाओं में लचीलापन आवश्यक।`
    );
  }

  if (d9SeventhLordStrong) {
    divProtections.push(
      `नवमांश (D9) सप्तमेश ${PLANET_NAME_HI[d9SeventhLordKey]} मजबूत स्थिति में होने से वैवाहिक बंधन की रक्षा होती है।`
    );
  }

  if (jupiterProtects7th) {
    divPoints = Math.max(0, divPoints - 2);
    divProtections.push(
      'बृहस्पति (गुरु) की शुभ दृष्टि/स्थिति सप्तम भाव की रक्षा कर रही है — शास्त्रीय मत से गुरु दृष्टि बड़े वैवाहिक संकट को शांत करती है।'
    );
  }

  const divLevel: SensitiveYogaLevel =
    divPoints >= 5 ? 'strong' : divPoints >= 3 ? 'moderate' : divPoints >= 1 ? 'mild' : 'clear';

  const divorceYoga: SensitiveClassicalYogaItem = {
    id: 'divorce-separation',
    titleHi: 'विवाह-विच्छेद एवं दांपत्य तनाव योग (Divorce / Separation Yoga)',
    subtitleEn: '7th House, 7th Lord, Venus & Separatist Aspects',
    level: divLevel,
    statusLabelHi:
      divLevel === 'clear'
        ? 'विच्छेद योग नहीं (सुरक्षित)'
        : divLevel === 'mild'
        ? 'न्यूनतम तनाव संकेत (संतुलित)'
        : divLevel === 'moderate'
        ? 'मध्यम सावधानी अपेक्षित'
        : 'प्रबल दांपत्य तनाव / विच्छेद सावधानी योग',
    scoreLabelHi:
      divLevel === 'clear'
        ? 'स्थिरता उच्च'
        : divLevel === 'mild'
        ? 'सामान्य संवाद पर्याप्त'
        : divLevel === 'moderate'
        ? 'मिलान व उपाय उपयोगी'
        : 'विशेष सावधानी एवं परिहार आवश्यक',
    detectedFactorsHi:
      divFactors.length > 0
        ? divFactors
        : ['कुंडली में कोई प्रबल विवाह-विच्छेद या पृथकतावादी योग नहीं पाया गया है।'],
    protectiveFactorsHi:
      divProtections.length > 0
        ? divProtections
        : ['नियमित परस्पर संवाद, पारदर्शिता और सही गुण मिलान इस योग को पूरी तरह संतुलित रखते हैं।'],
    classicalInterpretationHi:
      divLevel === 'clear' || divLevel === 'mild'
        ? 'शास्त्रीय पाराशरी नियमों के अनुसार आपकी कुंडली में स्थायी वैवाहिक संबंध का मजबूत आधार है। सामान्य घरेलू मतभेदों को छोड़ कोई गंभीर विच्छेद योग सक्रिय नहीं दिखता।'
        : 'कुंडली के सप्तम भाव/सप्तमेश पर पृथकतावादी प्रभाव दिखते हैं। ज्योतिष में यह भाग्य का अंतिम फैसला नहीं, बल्कि चेतावनी है कि विवाह से पहले गहन कुंडली मिलान (विशेषकर सप्तमेश, शुक्र व नवमांश) और विवाह के बाद अहं-नियंत्रण अत्यंत महत्वपूर्ण रहेगा।',
    cautionWindowsHi: dasha.mahadashas
      .filter((m) =>
        [seventhLordKey, twelfthLordKey, 'rahu', 'ketu', 'saturn'].includes(m.planet.key)
      )
      .slice(0, 2)
      .map(
        (m) =>
          `${m.planet.nameHi} महादशा (${m.startDate.getFullYear()}–${m.endDate.getFullYear()}) में संबंध-संवाद पर विशेष संयम रखें`
      ),
    remediesAndGuidanceHi: [
      'विवाह पूर्व अष्टकूट के साथ-साथ दोनों कुंडलियों के सप्तम भाव, शुक्र और नवमांश (D9) का मिलान अवश्य कराएँ।',
      'गुरुवार को हल्दी/केसर तिलक व शुक्रवार को श्वेत वस्तु दान तथा दंपति द्वारा संयुक्त रूप से शिव-पार्वती पूजन अत्यंत शुभ रहता है।',
      'विवाद की स्थिति में तीसरे व्यक्ति के हस्तक्षेप से बचें और 24 घंटे शांत रहकर संवाद करने का नियम अपनाएँ।',
    ],
  };

  // 3B. Maraka / Longevity & Critical Health Caution Yoga (मारकेश / आयु-रक्षा एवं गंभीर स्वास्थ्य सतर्कता योग)
  const marakaFactors: string[] = [];
  const marakaProtections: string[] = [];
  let marakaRisk = 0;

  if (isStrongDignity(lagnaLord)) {
    marakaProtections.push(
      `लग्नेश ${PLANET_NAME_HI[lagnaLordKey]} बलवान (${lagnaLord?.dignityLabelHi}) है — यह शरीर की रोग-प्रतिरोधक क्षमता और आयु-रक्षा का प्रमुख कवच है।`
    );
  } else if (isAfflictedDignity(lagnaLord) || (lagnaLord && [6, 8, 12].includes(lagnaLord.house))) {
    marakaRisk += 2;
    marakaFactors.push(
      `लग्नेश ${PLANET_NAME_HI[lagnaLordKey]} का ${lagnaLord?.house}वें भाव या कमजोर अवस्था (${lagnaLord?.dignityLabelHi}) में होना — जीवनभर स्वास्थ्य-दिनचर्या पर सतर्कता आवश्यक।`
    );
  }

  if (isStrongDignity(eighthLord) || (eighthLord && [1, 5, 8, 9, 10, 11].includes(eighthLord.house))) {
    marakaProtections.push(
      `अष्टमेश (आयु भाव स्वामी) ${PLANET_NAME_HI[eighthLordKey]} की स्थिति (${eighthLord?.house}वाँ भाव) दीर्घायु व संकट-रक्षा का शुभ संकेत देती है।`
    );
  } else if (eighthLord) {
    marakaRisk += 1;
    marakaFactors.push(
      `अष्टमेश ${PLANET_NAME_HI[eighthLordKey]} (${eighthLord.house}वाँ भाव, ${eighthLord.dignityLabelHi}) — अष्टम दशा में आकस्मिक स्वास्थ्य/दुर्घटना सतर्कता आवश्यक।`
    );
  }

  if (saturn && (saturn.house === 8 || isStrongDignity(saturn))) {
    marakaProtections.push(
      `आयु-कारक शनि की अनुकूल स्थिति (${saturn.house}वाँ भाव, ${saturn.dignityLabelHi}) दीर्घायु का क्लासिकल पाराशरी संकेत है।`
    );
  } else if (isAfflictedDignity(saturn)) {
    marakaRisk += 1;
    marakaFactors.push(
      `आयु-कारक शनि कमजोर/पीड़ित अवस्था (${saturn?.dignityLabelHi}) में — दीर्घकालिक थकान, हड्डी या नसों की नियमित देखभाल जरूरी।`
    );
  }

  const maleficsIn8th = planetsIn8th.filter((p) =>
    ['mars', 'rahu', 'ketu', 'sun'].includes(p.key)
  );
  if (maleficsIn8th.length > 0) {
    marakaRisk += maleficsIn8th.length;
    marakaFactors.push(
      `अष्टम भाव में ${maleficsIn8th.map((p) => p.nameHi).join(', ')} की उपस्थिति — वाहन चलाते समय सावधानी व नियमित चिकित्सकीय जाँच हेतु संकेत।`
    );
  }

  if (jupiterProtectsLagna || aspectsOn8th.includes('jupiter') || jupiter?.house === 8) {
    marakaRisk = Math.max(0, marakaRisk - 2);
    marakaProtections.push(
      'बृहस्पति की लग्न या अष्टम भाव पर शुभ दृष्टि — शास्त्रीय रूप से इसे “अमृत रक्षा कवच” कहा गया है जो गंभीर संकट से उबारता है।'
    );
  }

  const marakaLevel: SensitiveYogaLevel =
    marakaRisk >= 4 ? 'strong' : marakaRisk >= 2 ? 'moderate' : marakaRisk >= 1 ? 'mild' : 'clear';

  const marakaKeys = Array.from(new Set<PlanetKey>([secondLordKey, seventhLordKey, eighthLordKey]));
  const marakaCautionDashas = dasha.mahadashas
    .filter(
      (m) =>
        marakaKeys.includes(m.planet.key) &&
        m.endDate.getFullYear() >= currentYear &&
        m.startDate.getFullYear() <= birthYear + 82
    )
    .slice(0, 3)
    .map(
      (m) =>
        `${m.planet.nameHi} (मारक/अष्टमेश संबंध) महादशा: ${m.startDate.getFullYear()}–${m.endDate.getFullYear()} — स्वास्थ्य व सुरक्षा सजगता अवधि`
    );

  const marakaYoga: SensitiveClassicalYogaItem = {
    id: 'maraka-longevity',
    titleHi: 'मारकेश, आयु-रक्षा एवं गंभीर स्वास्थ्य सतर्कता योग (Maraka / Longevity Check)',
    subtitleEn: '8th House, Lagna Lord, Ayushkaraka Saturn & 2nd/7th Maraka Lords',
    level: marakaLevel,
    statusLabelHi:
      marakaLevel === 'clear'
        ? 'उत्तम आयु-रक्षा संकेत (सुरक्षित)'
        : marakaLevel === 'mild'
        ? 'सामान्य आयु-संतुलन (हल्की स्वास्थ्य सतर्कता)'
        : marakaLevel === 'moderate'
        ? 'मध्यम मारक/स्वास्थ्य सतर्कता योग'
        : 'उच्च स्वास्थ्य व दुर्घटना सतर्कता काल संकेत',
    scoreLabelHi:
      marakaLevel === 'clear' || marakaLevel === 'mild'
        ? 'दीर्घायु रक्षा प्रबल'
        : 'मारक दशा में नियमित स्वास्थ्य जाँच आवश्यक',
    detectedFactorsHi:
      marakaFactors.length > 0
        ? marakaFactors
        : ['कुंडली में कोई प्रबल अल्पायु या गंभीर मारक-दोष युति नहीं पाई गई है।'],
    protectiveFactorsHi:
      marakaProtections.length > 0
        ? marakaProtections
        : ['संतुलित जीवनशैली, नियमित व्यायाम और महामृत्युंजय साधना आयु-बल को निरंतर पुष्ट करती है।'],
    classicalInterpretationHi: `आपकी कुंडली में द्वितीयेश ${PLANET_NAME_HI[secondLordKey]} और सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} पारंपरिक मारक स्थान के स्वामी हैं। प्रामाणिक वैदिक ज्योतिष कभी किसी की मृत्यु-तिथि की घोषणा नहीं करता; मारकेश विश्लेषण का वास्तविक उद्देश्य केवल उन संवेदनशील दशा अवधियों की पूर्व-पहचान करना है जब स्वास्थ्य, चिकित्सा, सुरक्षित यात्रा और आध्यात्मिक रक्षा पर अतिरिक्त ध्यान देना हितकर होता है।`,
    cautionWindowsHi:
      marakaCautionDashas.length > 0
        ? marakaCautionDashas
        : ['वर्तमान में कोई निकटवर्ती तीव्र मारकेश महादशा सक्रिय नहीं है; सामान्य वार्षिक स्वास्थ्य परीक्षण पर्याप्त है।'],
    remediesAndGuidanceHi: [
      'मारक या अष्टमेश की दशा-अन्तर्दशा में महामृत्युंजय मंत्र (ॐ त्र्यम्बकं यजामहे...) का शांत जप एवं सोमवार शिव अभिषेक अत्यंत रक्षात्मक माना गया है।',
      'वाहन चलाते समय संयम रखें, वार्षिक पूर्ण स्वास्थ्य जाँच (Blood/Heart/Sugar) नियमित कराएँ और अनावश्यक जोखिम से बचें।',
      'असहाय रोगियों को औषधि या अन्न दान करने से अष्टम भाव की नकारात्मकता शांत होती है।',
    ],
  };

  // 3C. Charitra-Vichalan / Temptation & Ethical Boundary Yoga (चरित्र-दोष / इंद्रिय-आसक्ति व मर्यादा परीक्षा योग)
  const charitraFactors: string[] = [];
  const charitraProtections: string[] = [];
  let charitraRisk = 0;

  const venusRahuConj = venus && rahu && venus.house === rahu.house;
  const venusMarsConj = venus && mars && venus.house === mars.house;
  const moonRahuConj = moon && rahu && moon.house === rahu.house;
  const venusIn12or8or6 = venus && [6, 8, 12].includes(venus.house);

  if (venusRahuConj) {
    charitraRisk += 2;
    charitraFactors.push(
      `शुक्र–राहु युति (${venus?.house}वें भाव में) — अत्यधिक आकर्षण, रोमांच या असीमित इच्छाओं की ओर झुकाव की शास्त्रीय परीक्षा।`
    );
  }
  if (venusMarsConj && venus && [1, 5, 7, 8, 12].includes(venus.house)) {
    charitraRisk += 2;
    charitraFactors.push(
      `शुक्र–मंगल युति (${venus.house}वें भाव में) — तीव्र भावुकता, प्रबल आवेग और इंद्रिय-आकर्षण पर संयम की परीक्षा।`
    );
  }
  if (moonRahuConj) {
    charitraRisk += 1;
    charitraFactors.push(
      `चन्द्र–राहु युति (${moon?.house}वें भाव में) — मानसिक चंचलता, गोपनीयता या क्षणिक भ्रम में निर्णय लेने की प्रवृत्ति।`
    );
  }
  if (venusIn12or8or6 && isAfflictedDignity(venus)) {
    charitraRisk += 2;
    charitraFactors.push(
      `शुक्र का ${venus?.house}वें भाव में कमजोर/पीड़ित होना — गोपनीय संबंधों या भावनात्मक भटकाव के प्रति अतिरिक्त सतर्कता।`
    );
  }
  if (seventhLord && seventhLord.house === 12) {
    charitraRisk += 1;
    charitraFactors.push(
      `सप्तमेश ${PLANET_NAME_HI[seventhLordKey]} का १२वें भाव में होना — रिश्तों में पारदर्शिता और स्पष्ट सीमाएँ बनाए रखना आवश्यक।`
    );
  }

  // Protective ethical & discipline factors
  if (jupiter && (isStrongDignity(jupiter) || [1, 5, 7, 9].includes(jupiter.house))) {
    charitraRisk = Math.max(0, charitraRisk - 2);
    charitraProtections.push(
      `बलवान/शुभ बृहस्पति (${jupiter.house}वाँ भाव, ${jupiter.dignityLabelHi}) — उच्च नैतिक विवेक, आत्म-संयम और मर्यादा का सशक्त रक्षक है।`
    );
  }
  if (jupiter && venus && (jupiter.house === venus.house || aspectsOnHouse(venus.house).includes('jupiter'))) {
    charitraRisk = Math.max(0, charitraRisk - 1);
    charitraProtections.push(
      'गुरु की शुक्र पर शुभ दृष्टि/युति प्रेम को सात्विक निष्ठा और सम्मान में रूपांतरित करती है।'
    );
  }
  if (isStrongDignity(lagnaLord) || isStrongDignity(moon)) {
    charitraProtections.push(
      'स्थिर लग्नेश/चन्द्र बल आत्म-नियंत्रण और चरित्र-शुद्धता को मजबूत बनाए रखता है।'
    );
  }

  const charitraLevel: SensitiveYogaLevel =
    charitraRisk >= 4 ? 'strong' : charitraRisk >= 2 ? 'moderate' : charitraRisk >= 1 ? 'mild' : 'clear';

  const charitraYoga: SensitiveClassicalYogaItem = {
    id: 'charitra-temptation',
    titleHi: 'चरित्र-मर्यादा, इंद्रिय-आसक्ति एवं निष्ठा परीक्षा योग (Charitra / Fidelity Check)',
    subtitleEn: 'Venus-Rahu, Venus-Mars, Moon-Rahu & Jupiter Moral Protection',
    level: charitraLevel,
    statusLabelHi:
      charitraLevel === 'clear'
        ? 'चरित्र-दोष योग नहीं (शुद्ध मर्यादा)'
        : charitraLevel === 'mild'
        ? 'सामान्य आकर्षण प्रवृत्ति (सुरक्षित)'
        : charitraLevel === 'moderate'
        ? 'मध्यम इंद्रिय-संयम परीक्षा योग'
        : 'प्रबल आकर्षण व मर्यादा-परीक्षा योग (संयम आवश्यक)',
    scoreLabelHi:
      charitraLevel === 'clear' || charitraLevel === 'mild'
        ? 'नैतिक स्थिरता प्रबल'
        : 'पारदर्शिता व आत्म-संयम प्रमुख कवच',
    detectedFactorsHi:
      charitraFactors.length > 0
        ? charitraFactors
        : ['कुंडली में कोई अशुभ शुक्र-राहु, शुक्र-मंगल पीड़ित या चरित्र-विचलन योग नहीं पाया गया है।'],
    protectiveFactorsHi:
      charitraProtections.length > 0
        ? charitraProtections
        : ['सचेत विवेक, सत्यनिष्ठा और साथी के साथ खुला संवाद किसी भी क्षणिक आकर्षण से पूर्ण रक्षा करता है।'],
    classicalInterpretationHi:
      charitraLevel === 'clear' || charitraLevel === 'mild'
        ? 'आपकी कुंडली में चरित्र-विचलन या व्यसन-आसक्ति का कोई अशुभ योग नहीं है। प्रेम और संबंधों में निष्ठा, मर्यादा तथा स्वाभाविक पारदर्शिता प्रबल है।'
        : 'शास्त्रीय ज्योतिष में शुक्र-राहु या शुक्र-मंगल जैसे संयोग तीव्र आकर्षण, रोमांच-प्रियता और भावनात्मक भटकाव की “परीक्षा” दर्शाते हैं — इन्हें किसी व्यक्ति के चरित्र का स्थायी दोष नहीं, बल्कि आत्म-अनुशासन, स्पष्ट सीमाएँ और सच्ची निष्ठा चुनने के संकेत के रूप में देखा जाता है।',
    cautionWindowsHi: dasha.mahadashas
      .filter((m) => ['rahu', 'venus', 'mars'].includes(m.planet.key))
      .slice(0, 2)
      .map(
        (m) =>
          `${m.planet.nameHi} महादशा (${m.startDate.getFullYear()}–${m.endDate.getFullYear()}) — संगति, भावनात्मक सीमाओं और गोपनीयता से बचाव रखें`
      ),
    remediesAndGuidanceHi: [
      'सत्संगति, नियमित प्राणायाम/ध्यान और डिजिटल व सामाजिक संवाद में पूर्ण पारदर्शिता सबसे बड़ा व्यावहारिक उपाय है।',
      'गुरु बल बढ़ाने हेतु गुरुवार को पीला तिलक, गुरुजन-सम्मान व श्री विष्णु सहस्रनाम / गायत्री मंत्र का अभ्यास करें।',
      'शुक्र-राहु की तीव्र ऊर्जा को कला, संगीत, रचनात्मक डिज़ाइन या समाजसेवा में दिशा देने से यह योग असाधारण सफलता देता है।',
    ],
  };

  return {
    personName: kundali.name,
    birthYear,
    currentAge,
    lagnaHi: kundali.lagnaRashiNameHi,
    chandraRashiHi: kundali.avakahada.janmaRashiHi,
    currentDashaSummaryHi: `${dasha.activeMahadasha.planet.nameHi} महादशा / ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा`,
    turningPoints,
    spouseProfile,
    sensitiveYogas: [divorceYoga, marakaYoga, charitraYoga],
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function generateLifeEventsPrediction(
  ...args: Parameters<typeof generateLifeEventsPredictionCore>
): ReturnType<typeof generateLifeEventsPredictionCore> {
  return withPlain(attachLifeEventsPlain, generateLifeEventsPredictionCore(...args));
}
