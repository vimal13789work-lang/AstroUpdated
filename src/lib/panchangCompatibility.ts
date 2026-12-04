import {
  BirthMoonPosition,
  PanchangData,
  TimeWindow,
  getBirthMoonPosition,
} from './vedicPanchang';

export type PartnerMode = 'couple' | 'business';

export type CompatibilityVerdictLevel = 'ati-shubh' | 'shubh' | 'samanya' | 'sanyam';

export interface TarabalaInfo {
  taraNumber: number; // 1..9
  nameHi: string;
  quality: 'ati-shubh' | 'shubh' | 'samanya' | 'sanyam';
  qualityLabelHi: string;
  score: number; // 0..100
  noteHi: string;
}

export interface ChandrabalaInfo {
  houseFromBirth: number; // 1..12
  isFavorable: boolean;
  labelHi: string;
  score: number; // 0..100
}

export interface PersonDailyAlignment {
  nameLabelHi: string;
  birthDateStr: string;
  birthMoon: BirthMoonPosition;
  tarabala: TarabalaInfo;
  chandrabala: ChandrabalaInfo;
  personalScore: number;
}

export interface MutualActivitySuggestion {
  titleHi: string;
  reasonHi: string;
  suitabilityHi: string;
}

export interface PanchangCompatibilityResult {
  mode: PartnerMode;
  personA: PersonDailyAlignment;
  personB: PersonDailyAlignment;
  todayNakshatraHi: string;
  todayTithiHi: string;
  todayChandraRashiHi: string;
  elementHarmonyHi: string;
  tithiSupportHi: string;
  mutualScore: number; // 0..100
  verdictLevel: CompatibilityVerdictLevel;
  verdictLabelHi: string;
  summaryHi: string;
  suggestedActivities: MutualActivitySuggestion[];
  cautionNoteHi: string;
  recommendedWindow: TimeWindow | null;
  rahuKaalWindow: TimeWindow | null;
}

const TARABALA_TABLE: Omit<TarabalaInfo, 'taraNumber'>[] = [
  {
    nameHi: 'जन्म तारा',
    quality: 'samanya',
    qualityLabelHi: 'मध्यम',
    score: 62,
    noteHi: 'स्वयं के चिंतन, नियमित कार्य और शांत योजना हेतु अनुकूल।',
  },
  {
    nameHi: 'सम्पत तारा',
    quality: 'ati-shubh',
    qualityLabelHi: 'अति शुभ',
    score: 96,
    noteHi: 'समृद्धि, आर्थिक प्रगति, क्रय-विक्रय एवं मंगल कार्य हेतु अत्यंत श्रेष्ठ।',
  },
  {
    nameHi: 'विपत तारा',
    quality: 'sanyam',
    qualityLabelHi: 'संयम अपेक्षित',
    score: 38,
    noteHi: 'बड़े जोखिम या जल्दबाज़ी से बचकर धीमी व सचेत चर्चा अपनाएँ।',
  },
  {
    nameHi: 'क्षेम तारा',
    quality: 'ati-shubh',
    qualityLabelHi: 'अति शुभ',
    score: 92,
    noteHi: 'सुख-शांति, गृह-कल्याण, पारस्परिक सुरक्षा व स्थिर निर्णयों हेतु उत्तम।',
  },
  {
    nameHi: 'प्रत्यरि तारा',
    quality: 'sanyam',
    qualityLabelHi: 'संयम अपेक्षित',
    score: 42,
    noteHi: 'मतभेद से बचें; विनम्र संवाद और स्पष्ट शर्तों को प्राथमिकता दें।',
  },
  {
    nameHi: 'साधक तारा',
    quality: 'ati-shubh',
    qualityLabelHi: 'अति शुभ',
    score: 94,
    noteHi: 'लक्ष्य सिद्धि, साझे प्रयास और महत्वपूर्ण कार्य पूर्ण करने हेतु सर्वश्रेष्ठ।',
  },
  {
    nameHi: 'वध (नैधन) तारा',
    quality: 'sanyam',
    qualityLabelHi: 'सावधानी अपेक्षित',
    score: 34,
    noteHi: 'नवीन बड़े अनुबंध स्थगित रखें; समीक्षा, सेवा और शांत संवाद उत्तम।',
  },
  {
    nameHi: 'मित्र तारा',
    quality: 'shubh',
    qualityLabelHi: 'शुभ',
    score: 84,
    noteHi: 'सौहार्द, सहयोग, परस्पर विश्वास और मिलन हेतु शुभ संयोग।',
  },
  {
    nameHi: 'अति-मित्र तारा',
    quality: 'ati-shubh',
    qualityLabelHi: 'अति शुभ',
    score: 98,
    noteHi: 'परम मैत्री, साझेदारी, प्रेम और हर शुभ आरंभ के लिए सर्वोत्तम तारा।',
  },
];

const RASHI_NAMES_ORDER = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
];

const NAKSHATRA_NAMES_ORDER = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
  'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी',
  'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा',
  'पूर्व भाद्रपद', 'उत्तर भाद्रपद', 'रेवती',
];

function getElementNameHi(rashiIdx: number): string {
  const mod = rashiIdx % 4;
  if (mod === 0) return 'अग्नि';
  if (mod === 1) return 'पृथ्वी';
  if (mod === 2) return 'वायु';
  return 'जल';
}

function evaluateElementHarmony(rashiA: number, rashiB: number): { labelHi: string; score: number } {
  const eA = rashiA % 4;
  const eB = rashiB % 4;
  const nameA = getElementNameHi(rashiA);
  const nameB = getElementNameHi(rashiB);

  if (eA === eB) {
    return {
      labelHi: `समान ${nameA} तत्व (सहज मानसिक तालमेल)`,
      score: 92,
    };
  }
  // Fire + Air (0 & 2) or Earth + Water (1 & 3) are mutually nourishing
  if ((eA === 0 && eB === 2) || (eA === 2 && eB === 0) || (eA === 1 && eB === 3) || (eA === 3 && eB === 1)) {
    return {
      labelHi: `${nameA} एवं ${nameB} तत्व (पूरक एवं ऊर्जावान संयोग)`,
      score: 86,
    };
  }
  return {
    labelHi: `${nameA} एवं ${nameB} तत्व (संतुलित भिन्न दृष्टिकोण)`,
    score: 68,
  };
}

function computePersonAlignment(
  nameLabelHi: string,
  birthDateStr: string,
  todayNakIdx: number,
  todayRashiIdx: number,
  tzOffset: number
): PersonDailyAlignment {
  const [yStr, mStr, dStr] = birthDateStr.split('-');
  const year = Math.max(1920, Math.min(2035, Number(yStr) || 1995));
  const month = Math.max(1, Math.min(12, Number(mStr) || 1));
  const day = Math.max(1, Math.min(31, Number(dStr) || 1));

  // Evaluate birth Moon at local noon (12:00) of birth date
  const birthMoon = getBirthMoonPosition(year, month, day, 720, tzOffset);

  const nakDiff = ((todayNakIdx - birthMoon.nakshatraIndex) % 27 + 27) % 27;
  const taraNumber = (nakDiff % 9) + 1;
  const taraMeta = TARABALA_TABLE[taraNumber - 1];
  const tarabala: TarabalaInfo = {
    taraNumber,
    ...taraMeta,
  };

  const houseFromBirth = (((todayRashiIdx - birthMoon.rashiIndex) % 12 + 12) % 12) + 1;
  const strongHouses = [1, 3, 6, 7, 10, 11];
  const moderateHouses = [2, 5, 9];
  let chandrabala: ChandrabalaInfo;

  if (strongHouses.includes(houseFromBirth)) {
    chandrabala = {
      houseFromBirth,
      isFavorable: true,
      labelHi: `शुभ चन्द्रबल (${houseFromBirth}वाँ भाव)`,
      score: 92,
    };
  } else if (moderateHouses.includes(houseFromBirth)) {
    chandrabala = {
      houseFromBirth,
      isFavorable: true,
      labelHi: `सहायक चन्द्रबल (${houseFromBirth}वाँ भाव)`,
      score: 74,
    };
  } else {
    chandrabala = {
      houseFromBirth,
      isFavorable: false,
      labelHi: `संयम चन्द्रबल (${houseFromBirth}वाँ भाव)`,
      score: 44,
    };
  }

  const personalScore = Math.round(tarabala.score * 0.65 + chandrabala.score * 0.35);

  return {
    nameLabelHi,
    birthDateStr,
    birthMoon,
    tarabala,
    chandrabala,
    personalScore,
  };
}

function buildMutualActivities(
  mode: PartnerMode,
  verdictLevel: CompatibilityVerdictLevel,
  panchang: PanchangData
): { activities: MutualActivitySuggestion[]; cautionHi: string } {
  const tithiLimb = panchang.limbs[0];
  const nakLimb = panchang.limbs[2];
  const isRikta = tithiLimb.natureHi.includes('रिक्ता');

  if (mode === 'couple') {
    if (verdictLevel === 'ati-shubh' || verdictLevel === 'shubh') {
      return {
        activities: [
          {
            titleHi: 'संयुक्त पूजा, ध्यान एवं पारिवारिक संकल्प',
            reasonHi: `आज के ${nakLimb.nameHi} नक्षत्र व दोनों के अनुकूल ताराबल में साथ मिलकर दीप प्रज्वलन और भविष्य के शुभ लक्ष्य तय करना अत्यंत फलदायी है।`,
            suitabilityHi: 'सर्वश्रेष्ठ',
          },
          {
            titleHi: 'गृह-सज्जा, निवेश या महत्वपूर्ण पारिवारिक क्रय',
            reasonHi: `${tithiLimb.nameHi} की शुभ ऊर्जा और संयुक्त चन्द्रबल दीर्घकालिक घरेलू योजनाओं व बचत निर्णयों को स्थिरता देते हैं।`,
            suitabilityHi: isRikta ? 'समीक्षा उत्तम' : 'अत्यंत शुभ',
          },
          {
            titleHi: 'आत्मीय संवाद, साथ भोजन या संक्षिप्त भ्रमण',
            reasonHi: 'परस्पर सकारात्मक ग्रह-लय के कारण आज हृदय की बात साझा करने से विश्वास और भावनात्मक निकटता गहराती है।',
            suitabilityHi: 'शुभ',
          },
        ],
        cautionHi: isRikta
          ? 'आज रिक्ता तिथि होने से बड़े वित्तीय समझौतों के बजाय आपसी प्रेम, गृह-व्यवस्था और भक्ति-साधना को प्राथमिकता दें।'
          : 'राहुकाल की अवधि में किसी बड़े विवाद या जल्दबाज़ी के निर्णय से बचें और शुभ मुहूर्त में महत्वपूर्ण बात रखें।',
      };
    }

    return {
      activities: [
        {
          titleHi: 'शांत हृदय-संवाद एवं कृतज्ञता अभ्यास',
          reasonHi: `आज ${tithiLimb.nameHi} में तेज़ निर्णयों के स्थान पर एक-दूसरे की बात धैर्यपूर्वक सुनना और पुराने प्रयासों की सराहना करना श्रेष्ठ है।`,
          suitabilityHi: 'अत्यंत उपयोगी',
        },
        {
          titleHi: 'संयुक्त प्राणायाम, सात्विक भोजन व विश्राम',
          reasonHi: 'ताराबल या चन्द्रबल मध्यम होने पर साथ मिलकर हल्का सात्विक भोजन और शाम का ध्यान मानसिक समरसता बनाए रखता है।',
          suitabilityHi: 'संतुलनकारी',
        },
        {
          titleHi: 'पारिवारिक कार्यों की समीक्षा एवं व्यवस्था',
          reasonHi: 'नए बड़े संकल्पों की अपेक्षा पहले से चल रहे गृह कार्यों को मिलकर व्यवस्थित करना आज अधिक संतोषजनक रहेगा।',
          suitabilityHi: 'अनुकूल',
        },
      ],
      cautionHi:
        'आज एक या दोनों के लिए ताराबल/चन्द्रबल संयम का संकेत दे रहा है — अतः संवेदनशील विषयों पर तीखी प्रतिक्रिया से बचें और बड़े क्रय-निर्णय अगले शुभ दिन पर रखें।',
    };
  }

  // Business Partners mode
  if (verdictLevel === 'ati-shubh' || verdictLevel === 'shubh') {
    return {
      activities: [
        {
          titleHi: 'संयुक्त रणनीति बैठक एवं कार्य-योजना अनुमोदन',
          reasonHi: `दोनों साझेदारों के अनुकूल ताराबल और ${nakLimb.nameHi} नक्षत्र में साझा लक्ष्य व त्रैमासिक रोडमैप तय करना अत्यंत प्रभावी रहेगा।`,
          suitabilityHi: 'सर्वश्रेष्ठ',
        },
        {
          titleHi: isRikta ? 'वित्तीय दस्तावेज़ व अनुबंध समीक्षा' : 'नवीन समझौता, ग्राहक भेंट एवं व्यवसाय विस्तार',
          reasonHi: isRikta
            ? 'रिक्ता तिथि में नए हस्ताक्षर के बजाय शर्तों की सूक्ष्म जाँच और जोखिम-निवारण करना अधिक लाभकारी है।'
            : `${tithiLimb.nameHi} और संयुक्त चन्द्रबल ग्राहक संवाद, प्रस्ताव प्रस्तुति और व्यावसायिक सहयोग के लिए मजबूत आधार देते हैं।`,
          suitabilityHi: isRikta ? 'समीक्षा अनुकूल' : 'अत्यंत शुभ',
        },
        {
          titleHi: 'संसाधन आवंटन एवं टीम समन्वय',
          reasonHi: 'आज साझेदारों के बीच स्पष्ट भूमिका-विभाजन और बजट स्वीकृति से कार्य की गति व पारदर्शिता बढ़ेगी।',
          suitabilityHi: 'शुभ',
        },
      ],
      cautionHi:
        'राहुकाल के समय किसी नए अनुबंध पर हस्ताक्षर या बड़े भुगतान से बचें; अभिजित अथवा लाभ-अमृत चौघड़िया का चयन करें।',
    };
  }

  return {
    activities: [
      {
        titleHi: 'लेखा-जोखा, गुणवत्ता जाँच एवं आंतरिक समीक्षा',
        reasonHi: `आज ${tithiLimb.nameHi} व मध्यम संयुक्त ताराबल में बाहरी विस्तार की अपेक्षा लंबित कार्यों की समीक्षा और प्रक्रिया सुधार श्रेष्ठ है।`,
        suitabilityHi: 'अत्यंत उपयोगी',
      },
      {
        titleHi: 'तथ्य-आधारित विचार-मंथन एवं शोध',
        reasonHi: 'नए जोखिमपूर्ण निवेश के बजाय बाज़ार अध्ययन, ग्राहक प्रतिक्रिया विश्लेषण और वैकल्पिक योजनाओं पर चर्चा करें।',
        suitabilityHi: 'अनुकूल',
      },
      {
        titleHi: 'साझेदारी में पारदर्शी भूमिका-स्पष्टता',
        reasonHi: 'शांत व लिखित संवाद द्वारा लंबित जिम्मेदारियों को स्पष्ट करने से भविष्य के मतभेदों से सहज बचाव होगा।',
        suitabilityHi: 'संतुलनकारी',
      },
    ],
    cautionHi:
      'आज संयुक्त ताराबल/चन्द्रबल सावधानी का संकेत देता है — अतः बड़े पूँजीगत अनुबंध, साझेदारी शर्त परिवर्तन या आवेशपूर्ण व्यावसायिक निर्णयों को अगले शुभ दिन तक टालना विवेकपूर्ण रहेगा।',
  };
}

export function calculatePanchangCompatibility(
  birthDateA: string,
  birthDateB: string,
  mode: PartnerMode,
  panchang: PanchangData
): PanchangCompatibilityResult {
  const todayNakName = panchang.limbs[2].nameHi;
  const todayNakIdx = Math.max(0, NAKSHATRA_NAMES_ORDER.indexOf(todayNakName));
  const todayRashiIdx = Math.max(0, RASHI_NAMES_ORDER.indexOf(panchang.chandraRashiHi));

  const labelA = mode === 'couple' ? 'व्यक्ति 1 (जीवनसाथी)' : 'साझेदार 1';
  const labelB = mode === 'couple' ? 'व्यक्ति 2 (जीवनसाथी)' : 'साझेदार 2';

  const personA = computePersonAlignment(
    labelA,
    birthDateA,
    todayNakIdx,
    todayRashiIdx,
    panchang.city.tzOffset
  );
  const personB = computePersonAlignment(
    labelB,
    birthDateB,
    todayNakIdx,
    todayRashiIdx,
    panchang.city.tzOffset
  );

  const elementHarmony = evaluateElementHarmony(
    personA.birthMoon.rashiIndex,
    personB.birthMoon.rashiIndex
  );

  const tithiLimb = panchang.limbs[0];
  let tithiScore = 76;
  if (tithiLimb.quality === 'ati-shubh') tithiScore = 94;
  else if (tithiLimb.quality === 'shubh') tithiScore = 84;
  else if (tithiLimb.quality === 'ashubh') tithiScore = 52;

  const mutualScore = Math.round(
    personA.personalScore * 0.36 +
      personB.personalScore * 0.36 +
      tithiScore * 0.16 +
      elementHarmony.score * 0.12
  );

  let verdictLevel: CompatibilityVerdictLevel;
  let verdictLabelHi: string;
  if (mutualScore >= 82) {
    verdictLevel = 'ati-shubh';
    verdictLabelHi = 'अत्यंत अनुकूल संयुक्त संयोग';
  } else if (mutualScore >= 68) {
    verdictLevel = 'shubh';
    verdictLabelHi = 'शुभ एवं सहयोगी संयोग';
  } else if (mutualScore >= 54) {
    verdictLevel = 'samanya';
    verdictLabelHi = 'संतुलित एवं मध्यम संयोग';
  } else {
    verdictLevel = 'sanyam';
    verdictLabelHi = 'धैर्य एवं संवाद अपेक्षित';
  }

  const { activities, cautionHi } = buildMutualActivities(mode, verdictLevel, panchang);

  // Pick best shared window from today's Panchang
  const recommendedWindow =
    (mode === 'business'
      ? panchang.dayChoghadiya.find(
          (w) => w.nameHi.includes('लाभ') || w.nameHi.includes('अमृत')
        )
      : null) ??
    panchang.shubhMuhurats.find((w) => w.id === 'abhijit') ??
    panchang.shubhMuhurats[0] ??
    null;

  const rahuKaalWindow = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal') ?? null;

  const summaryHi =
    mode === 'couple'
      ? `${panchang.dateStrHi} को ${tithiLimb.nameHi} एवं ${todayNakName} नक्षत्र के प्रभाव में प्रथम व्यक्ति के लिए ${personA.tarabala.nameHi} तथा द्वितीय व्यक्ति के लिए ${personB.tarabala.nameHi} बन रहा है। दोनों का संयुक्त पंचांग संतुलन ${mutualScore}% है।`
      : `${panchang.dateStrHi} को ${tithiLimb.nameHi} एवं ${todayNakName} नक्षत्र के संयोग में प्रथम साझेदार के लिए ${personA.tarabala.nameHi} और द्वितीय साझेदार के लिए ${personB.tarabala.nameHi} सक्रिय है। आज व्यावसायिक तालमेल का पंचांग सूचकांक ${mutualScore}% है।`;

  return {
    mode,
    personA,
    personB,
    todayNakshatraHi: todayNakName,
    todayTithiHi: tithiLimb.nameHi,
    todayChandraRashiHi: panchang.chandraRashiHi,
    elementHarmonyHi: elementHarmony.labelHi,
    tithiSupportHi: `${tithiLimb.nameHi} (${tithiLimb.natureHi} · ${tithiLimb.qualityLabelHi})`,
    mutualScore,
    verdictLevel,
    verdictLabelHi,
    summaryHi,
    suggestedActivities: activities,
    cautionNoteHi: cautionHi,
    recommendedWindow,
    rahuKaalWindow,
  };
}
