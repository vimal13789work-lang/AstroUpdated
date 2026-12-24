import { cityAtUtc, tzOffsetAtLocal } from './cityTime';
import { attachPrashnaPlain, attachVarshaphalPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  PLANET_NAMES_HI,
  RASHI_LORD_KEY,
  RASHI_NAMES_HI,
  signedAngleDiff,
  utcMsToCityDateParts,
} from './jyotishCore';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  calculateVedicKundali,
} from './vedicKundali';

// Average daily speed order (fastest to slowest) for Tajika Itthasala / Ishrafa
const PLANET_SPEED_RANK: Record<PlanetKey, number> = {
  moon: 7,
  mercury: 6,
  venus: 5,
  sun: 4,
  mars: 3,
  jupiter: 2,
  saturn: 1,
  rahu: 0,
  ketu: 0,
};

// Classical Tajika Deeptamsha (Orb of influence in degrees)
const TAJIKA_ORB_DEG: Record<PlanetKey, number> = {
  sun: 15,
  moon: 12,
  mars: 8,
  mercury: 7,
  jupiter: 9,
  venus: 7,
  saturn: 9,
  rahu: 8,
  ketu: 8,
};

const DIGNITY_SCORE: Record<KundaliPlanetPosition['dignity'], number> = {
  exalted: 20,
  own: 16,
  friend: 12,
  neutral: 9,
  enemy: 6,
  debilitated: 3,
};

const MUDDA_ORDER: { key: PlanetKey; days: number; themeHi: string }[] = [
  { key: 'sun', days: 18, themeHi: 'आत्मविश्वास, नेतृत्व, सरकारी व उच्च कार्य' },
  { key: 'moon', days: 30, themeHi: 'मानसिक शांति, परिवार, यात्रा व जनसंपर्क' },
  { key: 'mars', days: 21, themeHi: 'साहस, भूमि-संपत्ति, ऊर्जा व त्वरित निर्णय' },
  { key: 'rahu', days: 55, themeHi: 'नए प्रयोग, तकनीकी उन्नति व सावधानीपूर्ण निवेश' },
  { key: 'jupiter', days: 49, themeHi: 'ज्ञान, समृद्धि, शुभ मांगलिक कार्य व मार्गदर्शन' },
  { key: 'saturn', days: 58, themeHi: 'अनुशासन, दीर्घकालिक परिश्रम व स्थायी नींव' },
  { key: 'mercury', days: 52, themeHi: 'बुद्धि, व्यापार, लेखन, संवाद व शिक्षा' },
  { key: 'ketu', days: 21, themeHi: 'अध्यात्म, शोध, अंतर्दृष्टि व अनावश्यक मोह से मुक्ति' },
  { key: 'venus', days: 61, themeHi: 'सुख-साधन, कला, दांपत्य सौहार्द व आर्थिक लाभ' },
];

const HI_MONTHS_SHORT = [
  'जन',
  'फ़र',
  'मार्च',
  'अप्रै',
  'मई',
  'जून',
  'जुला',
  'अग',
  'सित',
  'अक्टू',
  'नव',
  'दिस',
];

function formatCityDateHi(utcMs: number, tzOffsetHours: number): string {
  const parts = utcMsToCityDateParts(utcMs, tzOffsetHours);
  return `${parts.day} ${HI_MONTHS_SHORT[parts.month - 1] ?? ''} ${parts.year}`;
}

function formatDateHi(d: Date): string {
  return d.toLocaleDateString('hi-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ============================================================================
// 1. TAJIKA VARSHAPHAL (ANNUAL SOLAR RETURN) ENGINE
// ============================================================================

export interface MuddaDashaPeriod {
  planetKey: PlanetKey;
  planetNameHi: string;
  startDate: Date;
  endDate: Date;
  startLabelHi: string;
  endLabelHi: string;
  days: number;
  themeHi: string;
  isCurrent: boolean;
}

export interface TajikaYogaFinding {
  id: string;
  nameHi: string;
  type: 'shubh' | 'neutral' | 'caution';
  summaryHi: string;
}

export interface VarshaphalReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  targetYear: number;
  completedAge: number;
  solarReturnDate: Date;
  solarReturnDateStrHi: string;
  solarReturnTimeStr: string;
  varshaKundali: KundaliData;
  muntha: {
    rashiIndex: number;
    rashiNameHi: string;
    houseInVarsha: number;
    lordKey: PlanetKey;
    lordNameHi: string;
    quality: 'uttam' | 'shubh' | 'caution';
    qualityLabelHi: string;
    interpretationHi: string;
  };
  varshesh: {
    planetKey: PlanetKey;
    planetNameHi: string;
    houseInVarsha: number;
    rashiNameHi: string;
    dignityLabelHi: string;
    reasonHi: string;
  };
  tajikaYogas: TajikaYogaFinding[];
  muddaDashas: MuddaDashaPeriod[];
  activeMuddaDasha: MuddaDashaPeriod | null;
  yearlyRatingScore: number; // 0..100
  yearlyRatingLabelHi: string;
  domains: {
    careerHi: string;
    financeHi: string;
    relationshipsHi: string;
    healthHi: string;
    remedyHi: string;
  };
}

/**
 * Finds the exact UTC timestamp and city-local wall-clock time (within < 0.0005°,
 * i.e. ~45 seconds precision) when Sidereal Sun returns to the exact Natal Sun
 * longitude in `targetYear`, completely independent of the user's browser timezone.
 */
function findSolarReturnLocalDate(
  natalKundali: KundaliData,
  targetYear: number,
  city: CityLocation
): {
  returnDate: Date;
  returnCityParts: ReturnType<typeof utcMsToCityDateParts>;
  varshaKundali: KundaliData;
} {
  const natalSun = natalKundali.planets.find((p) => p.key === 'sun');
  const targetSunLon = natalSun?.siderealLon ?? 0;

  const [, birthMonthStr, birthDayStr] = natalKundali.birthDateStr.split('-');
  const [birthHhStr, birthMmStr, birthSsStr] = natalKundali.birthTimeStr.split(':');
  const bMonth = (Number(birthMonthStr) || 1) - 1;
  const bDay = Number(birthDayStr) || 1;
  const bHh = Number(birthHhStr) || 12;
  const bMm = Number(birthMmStr) || 0;
  const bSs = Number(birthSsStr) || 0;

  // Initial estimate in true UTC epoch ms anchored directly to target city offset
  let guessUtcMs =
    Date.UTC(targetYear, bMonth, bDay, bHh, bMm, bSs) - tzOffsetAtLocal(city.id, city.tzOffset, targetYear, bMonth + 1, bDay, bHh * 60 + bMm) * 3600000;

  // Secant / Tropical-Solar-Motion iterations (Sun moves ~0.985647° per day)
  for (let i = 0; i < 8; i++) {
    const parts = utcMsToCityDateParts(guessUtcMs, cityAtUtc(city, guessUtcMs).tzOffset);
    const probeDate = new Date(guessUtcMs);
    const probeKundali = calculateVedicKundali({
      name: natalKundali.name,
      birthDateStr: parts.dateStr,
      birthTimeStr: parts.timeWithSecStr,
      city,
      referenceDate: probeDate,
    });
    const curSunLon =
      probeKundali.planets.find((p) => p.key === 'sun')?.siderealLon ?? 0;
    const diffDeg = signedAngleDiff(targetSunLon, curSunLon);
    if (Math.abs(diffDeg) < 0.0005) {
      return {
        returnDate: probeDate,
        returnCityParts: parts,
        varshaKundali: probeKundali,
      };
    }
    const deltaDays = Math.max(-5, Math.min(5, diffDeg / 0.985647));
    guessUtcMs += deltaDays * 86400000;
  }

  const finalParts = utcMsToCityDateParts(guessUtcMs, cityAtUtc(city, guessUtcMs).tzOffset);
  const finalDate = new Date(guessUtcMs);
  const finalKundali = calculateVedicKundali({
    name: natalKundali.name,
    birthDateStr: finalParts.dateStr,
    birthTimeStr: finalParts.timeWithSecStr,
    city,
    referenceDate: finalDate,
  });
  return {
    returnDate: finalDate,
    returnCityParts: finalParts,
    varshaKundali: finalKundali,
  };
}

function getMunthaGuidance(house: number): {
  quality: 'uttam' | 'shubh' | 'caution';
  qualityLabelHi: string;
  interpretationHi: string;
} {
  if ([9, 10, 11].includes(house)) {
    return {
      quality: 'uttam',
      qualityLabelHi: 'अति शुभ (उन्नति व लाभ)',
      interpretationHi:
        house === 11
          ? 'मुंथा एकादश (लाभ) भाव में है — यह वर्ष आय वृद्धि, मनोकामना पूर्ति, नए मित्रों और बड़े लक्ष्यों की सिद्धि के लिए सर्वोत्तम माना जाता है।'
          : house === 10
          ? 'मुंथा दशम (कर्म) भाव में है — करियर में पदोन्नति, उच्च सम्मान, प्रशासनिक सफलता और नई जिम्मेदारियों का प्रबल योग है।'
          : 'मुंथा नवम (भाग्य) भाव में है — भाग्य का पूर्ण सहयोग, धार्मिक यात्रा, उच्च शिक्षा और गुरुजनों से मार्गदर्शन प्राप्त होगा।',
    };
  }
  if ([1, 2, 3, 5].includes(house)) {
    return {
      quality: 'shubh',
      qualityLabelHi: 'शुभ व प्रगतिशील',
      interpretationHi:
        house === 1
          ? 'मुंथा लग्न में स्थित है — आत्मबल, नई शुरुआत और व्यक्तिगत प्रभाव में स्पष्ट वृद्धि का वर्ष है।'
          : house === 2
          ? 'मुंथा धन भाव में है — संचित धन में वृद्धि, पारिवारिक सुख और मधुर वाणी से लाभ के योग हैं।'
          : house === 3
          ? 'मुंथा पराक्रम भाव में है — साहस, नए संपर्क, कला-कौशल और छोटी यात्राओं से सफलता मिलेगी।'
          : 'मुंथा पंचम भाव में है — बुद्धि, रचनात्मकता, शिक्षा और संतान पक्ष से हर्ष व शुभ समाचार प्राप्त होंगे।',
    };
  }
  return {
    quality: 'caution',
    qualityLabelHi: 'परिश्रम व धैर्य अपेक्षित',
    interpretationHi:
      house === 6
        ? 'मुंथा षष्ठ भाव में है — प्रतिस्पर्धा व स्वास्थ्य में अनुशासन आवश्यक है; धैर्य और सेवा-भाव से विरोधियों पर विजय मिलेगी।'
        : house === 7
        ? 'मुंथा सप्तम भाव में है — साझेदारी और दांपत्य संवाद में विनम्रता रखें; जल्दबाज़ी में समझौते न करें।'
        : house === 4
        ? 'मुंथा चतुर्थ भाव में है — घरेलू शांति, माता के स्वास्थ्य और संपत्ति निर्णयों में अतिरिक्त सावधानी लाभकारी होगी।'
        : house === 8
        ? 'मुंथा अष्टम भाव में है — बड़े जोखिम वाले निवेश टालें; शोध, अध्यात्म और नियमित स्वास्थ्य जाँच से वर्ष सुरक्षित रहेगा।'
        : 'मुंथा द्वादश भाव में है — अनावश्यक व्यय पर नियंत्रण रखें; विदेश कार्य, दान और ध्यान साधना से मानसिक शांति मिलेगी।',
  };
}

function detectTajikaAspect(
  p1: KundaliPlanetPosition,
  p2: KundaliPlanetPosition
): {
  type: 'itthasala' | 'ishrafa' | 'none';
  aspectNameHi: string;
} {
  if (p1.key === p2.key) return { type: 'none', aspectNameHi: '' };
  const houseDist = ((p2.rashiIndex - p1.rashiIndex + 12) % 12) + 1;
  // Classical Tajika aspect houses: 1, 3, 5, 7, 9, 11 (friendly/conjunct) and 4, 10 (openly dynamic)
  const isTajikaAspect = [1, 3, 4, 5, 7, 9, 10, 11].includes(houseDist);
  if (!isTajikaAspect) return { type: 'none', aspectNameHi: '' };

  const orb = (TAJIKA_ORB_DEG[p1.key] + TAJIKA_ORB_DEG[p2.key]) / 2;
  const degDiff = Math.abs(p1.degreeInRashi - p2.degreeInRashi);
  if (degDiff > orb) return { type: 'none', aspectNameHi: '' };

  const faster =
    PLANET_SPEED_RANK[p1.key] >= PLANET_SPEED_RANK[p2.key] ? p1 : p2;
  const slower = faster.key === p1.key ? p2 : p1;

  if (faster.degreeInRashi < slower.degreeInRashi) {
    return {
      type: 'itthasala',
      aspectNameHi: `${faster.nameHi}–${slower.nameHi} इत्थसाल योग (कार्यसिद्धि)`,
    };
  }
  return {
    type: 'ishrafa',
    aspectNameHi: `${faster.nameHi}–${slower.nameHi} इसराफ़ योग (प्रयास की आवश्यकता)`,
  };
}

function calculateVarshaphalCore(
  natalKundali: KundaliData,
  targetYear: number,
  city: CityLocation,
  todayDate: Date = new Date()
): VarshaphalReport {
  const birthYear = Number(natalKundali.birthDateStr.split('-')[0]) || 1995;
  const completedAge = Math.max(0, targetYear - birthYear);

  const { returnDate, returnCityParts, varshaKundali } = findSolarReturnLocalDate(
    natalKundali,
    targetYear,
    city
  );

  // 1. Muntha calculation
  const munthaRashiIndex = (natalKundali.lagnaRashiIndex + completedAge) % 12;
  const munthaHouseInVarsha =
    ((munthaRashiIndex - varshaKundali.lagnaRashiIndex + 12) % 12) + 1;
  const munthaLordKey = RASHI_LORD_KEY[munthaRashiIndex];
  const munthaGuidance = getMunthaGuidance(munthaHouseInVarsha);

  // 2. Varshesh (Year Lord) selection among Pancha-Adhikaris
  const natalLagneshKey = RASHI_LORD_KEY[natalKundali.lagnaRashiIndex];
  const varshaLagneshKey = RASHI_LORD_KEY[varshaKundali.lagnaRashiIndex];
  const isDayBirth = returnCityParts.hours >= 6 && returnCityParts.hours < 18;
  const dinRatriKey: PlanetKey = isDayBirth ? 'sun' : 'moon';

  const candidates: { key: PlanetKey; roleHi: string; bonus: number }[] = [
    { key: munthaLordKey, roleHi: 'मुंथेश (मुंथा स्वामी)', bonus: 4 },
    { key: varshaLagneshKey, roleHi: 'वर्ष लग्नेश', bonus: 4 },
    { key: natalLagneshKey, roleHi: 'जन्म लग्नेश', bonus: 3 },
    { key: dinRatriKey, roleHi: isDayBirth ? 'दिन-राशि स्वामी (सूर्य)' : 'रात्रि-राशि स्वामी (चन्द्र)', bonus: 2 },
  ];

  const varshaLagneshPos = varshaKundali.planets.find(
    (p) => p.key === varshaLagneshKey
  )!;

  let bestCandidate = candidates[0];
  let bestScore = -1;

  for (const cand of candidates) {
    const pos = varshaKundali.planets.find((p) => p.key === cand.key);
    if (!pos) continue;
    const aspectCheck = detectTajikaAspect(pos, varshaLagneshPos);
    const aspectBonus =
      cand.key === varshaLagneshKey
        ? 5
        : aspectCheck.type === 'itthasala'
        ? 6
        : aspectCheck.type === 'ishrafa'
        ? 2
        : 0;
    const kendraBonus = [1, 4, 7, 10].includes(pos.house)
      ? 5
      : [5, 9, 11].includes(pos.house)
      ? 4
      : [6, 8, 12].includes(pos.house)
      ? -3
      : 1;
    const score = DIGNITY_SCORE[pos.dignity] + aspectBonus + kendraBonus + cand.bonus;
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = cand;
    }
  }

  const varsheshPos =
    varshaKundali.planets.find((p) => p.key === bestCandidate.key) ??
    varshaKundali.planets[0];

  // 3. Tajika Yogas (Lagnesh, Varshesh, Tenth Lord, Moon)
  const tajikaYogas: TajikaYogaFinding[] = [];
  const moonPos = varshaKundali.planets.find((p) => p.key === 'moon')!;
  const tenthRashi = (varshaKundali.lagnaRashiIndex + 9) % 12;
  const tenthLordKey = RASHI_LORD_KEY[tenthRashi];
  const tenthLordPos = varshaKundali.planets.find((p) => p.key === tenthLordKey)!;

  const lagnaCareerAspect = detectTajikaAspect(varshaLagneshPos, tenthLordPos);
  if (lagnaCareerAspect.type === 'itthasala') {
    tajikaYogas.push({
      id: 'itthasala-career',
      nameHi: lagnaCareerAspect.aspectNameHi,
      type: 'shubh',
      summaryHi:
        'वर्ष लग्नेश और दशमेश के मध्य शुभ इत्थसाल योग बन रहा है — करियर, मान-सम्मान और लक्ष्य-सिद्धि के लिए उत्कृष्ट संकेत।',
    });
  } else if (lagnaCareerAspect.type === 'ishrafa') {
    tajikaYogas.push({
      id: 'ishrafa-career',
      nameHi: lagnaCareerAspect.aspectNameHi,
      type: 'caution',
      summaryHi:
        'लग्नेश और कर्मेश के बीच इसराफ़ संबंध है — सफलता के लिए समय पर निर्णय और निरंतर अनुशासन आवश्यक रहेगा।',
    });
  }

  const moonVarsheshAspect = detectTajikaAspect(moonPos, varsheshPos);
  if (moonVarsheshAspect.type === 'itthasala') {
    tajikaYogas.push({
      id: 'kamboola-check',
      nameHi: `कम्बूल / चन्द्र–वर्षेश इत्थसाल (${varsheshPos.nameHi})`,
      type: 'shubh',
      summaryHi:
        'चन्द्रमा का वर्षेश के साथ शुभ ताजिक संबंध बन रहा है — यह वर्ष भर मानसिक संतोष, सहयोग और आर्थिक प्रवाह बढ़ाता है।',
    });
  }

  const jupiterPos = varshaKundali.planets.find((p) => p.key === 'jupiter')!;
  if ([1, 4, 5, 7, 9, 10, 11].includes(jupiterPos.house)) {
    tajikaYogas.push({
      id: 'varsha-guru-bal',
      nameHi: `बृहस्पति शुभ स्थिति (भाव ${jupiterPos.house})`,
      type: 'shubh',
      summaryHi: `वर्ष कुंडली में गुरु ${jupiterPos.rashiNameHi} राशि (भाव ${jupiterPos.house}) में होकर ज्ञान, शुभ कार्य और सुरक्षा कवच प्रदान कर रहे हैं।`,
    });
  }

  if (tajikaYogas.length === 0) {
    tajikaYogas.push({
      id: 'balanced-tajika',
      nameHi: 'संतुलित ताजिक ग्रह-विन्यास',
      type: 'neutral',
      summaryHi:
        'इस वर्ष में किसी उग्र दोष के बजाय क्रमिक परिश्रम, नियमित योजना और मुंथा-बल के अनुसार स्थिर परिणाम मिलेंगे।',
    });
  }

  // 4. Mudda (Varsha Vimshottari) 365-day Dasha starting from Natal Moon Nakshatra Lord
  const natalMoon = natalKundali.planets.find((p) => p.key === 'moon');
  const nakIdx = natalMoon?.nakshatraIndex ?? 0;
  const nakLordSequence: PlanetKey[] = [
    'ketu',
    'venus',
    'sun',
    'moon',
    'mars',
    'rahu',
    'jupiter',
    'saturn',
    'mercury',
  ];
  const baseStartLord = nakLordSequence[(nakIdx + completedAge) % 9];
  const startIdxInMudda = MUDDA_ORDER.findIndex((m) => m.key === baseStartLord);
  const rotatedMudda = [
    ...MUDDA_ORDER.slice(Math.max(0, startIdxInMudda)),
    ...MUDDA_ORDER.slice(0, Math.max(0, startIdxInMudda)),
  ];

  let cursorMs = returnDate.getTime();
  const todayMs = todayDate.getTime();
  const muddaDashas: MuddaDashaPeriod[] = rotatedMudda.map((entry) => {
    const start = new Date(cursorMs);
    const end = new Date(cursorMs + entry.days * 86400000);
    cursorMs = end.getTime();
    const isCurrent = todayMs >= start.getTime() && todayMs < end.getTime();
    return {
      planetKey: entry.key,
      planetNameHi: PLANET_NAMES_HI[entry.key],
      startDate: start,
      endDate: end,
      startLabelHi: formatCityDateHi(start.getTime(), cityAtUtc(city, start.getTime()).tzOffset),
      endLabelHi: formatCityDateHi(end.getTime(), cityAtUtc(city, end.getTime()).tzOffset),
      days: entry.days,
      themeHi: entry.themeHi,
      isCurrent,
    };
  });

  const activeMuddaDasha = muddaDashas.find((m) => m.isCurrent) ?? null;

  // 5. Overall Yearly Score & Domain Guidance
  const munthaScore =
    munthaGuidance.quality === 'uttam'
      ? 34
      : munthaGuidance.quality === 'shubh'
      ? 26
      : 16;
  const varsheshScore = Math.min(34, DIGNITY_SCORE[varsheshPos.dignity] + 12);
  const yogaScore = Math.min(
    32,
    18 + tajikaYogas.filter((y) => y.type === 'shubh').length * 7
  );
  const yearlyRatingScore = Math.max(42, Math.min(96, munthaScore + varsheshScore + yogaScore));
  const yearlyRatingLabelHi =
    yearlyRatingScore >= 80
      ? 'अति उत्तम वर्ष'
      : yearlyRatingScore >= 66
      ? 'शुभ एवं प्रगतिशील वर्ष'
      : 'संयम व परिश्रम से सफलता का वर्ष';

  const domains = {
    careerHi: `वर्षेश ${varsheshPos.nameHi} (भाव ${varsheshPos.house}, ${varsheshPos.rashiNameHi}) एवं मुंथा (भाव ${munthaHouseInVarsha}) के प्रभाव से कार्यक्षेत्र में ${
      munthaGuidance.quality === 'uttam'
        ? 'पदोन्नति, विस्तार और नए उत्तरदायित्व प्राप्त होने के सशक्त संकेत हैं।'
        : munthaGuidance.quality === 'shubh'
        ? 'स्थिर प्रगति, नए कौशल और विश्वसनीय सहयोग से लाभ मिलेगा।'
        : 'रणनीतिक धैर्य और कार्य की गुणवत्ता पर ध्यान देने से वर्ष के उत्तरार्ध में सफलता मिलेगी।'
    }`,
    financeHi: `वर्ष कुंडली के लाभ व धन भावों के अनुसार नियमित बचत और ${
      yearlyRatingScore >= 72
        ? 'नए आय स्रोतों से आर्थिक संतोष बढ़ेगा।'
        : 'सोच-समझकर किए गए निवेशों से आर्थिक संतुलन बना रहेगा; अनावश्यक जोखिम टालें।'
    }`,
    relationshipsHi: `चन्द्रमा (${moonPos.rashiNameHi}, भाव ${moonPos.house}) व गुरु (${jupiterPos.rashiNameHi}) की स्थिति से परिवार में संवाद, सहयोग और मांगलिक अवसरों का सुखद वातावरण बनेगा।`,
    healthHi: `वर्ष लग्न ${varshaKundali.lagnaRashiNameHi} के अनुरूप नियमित प्राणायाम, सूर्योदय के समय जल सेवन और संतुलित दिनचर्या से ऊर्जा व रोग-प्रतिरोधक क्षमता सुदृढ़ रहेगी।`,
    remedyHi: `वर्षेश ${varsheshPos.nameHi} के वार को श्रद्धापूर्वक दीपक प्रज्वलन, मंत्र जप तथा निर्धन को अन्न/वस्त्र दान करने से इस वर्ष के शुभ फलों में वृद्धि होगी।`,
  };

  return {
    targetYear,
    completedAge,
    solarReturnDate: returnDate,
    solarReturnDateStrHi: formatCityDateHi(returnDate.getTime(), cityAtUtc(city, returnDate.getTime()).tzOffset),
    solarReturnTimeStr: returnCityParts.timeStr,
    varshaKundali,
    muntha: {
      rashiIndex: munthaRashiIndex,
      rashiNameHi: RASHI_NAMES_HI[munthaRashiIndex],
      houseInVarsha: munthaHouseInVarsha,
      lordKey: munthaLordKey,
      lordNameHi: PLANET_NAMES_HI[munthaLordKey],
      ...munthaGuidance,
    },
    varshesh: {
      planetKey: varsheshPos.key,
      planetNameHi: varsheshPos.nameHi,
      houseInVarsha: varsheshPos.house,
      rashiNameHi: varsheshPos.rashiNameHi,
      dignityLabelHi: varsheshPos.dignityLabelHi,
      reasonHi: `${bestCandidate.roleHi} के रूप में सर्वोच्च ताजिक बल प्राप्त`,
    },
    tajikaYogas,
    muddaDashas,
    activeMuddaDasha,
    yearlyRatingScore,
    yearlyRatingLabelHi,
    domains,
  };
}

// ============================================================================
// 2. PRASHNA KUNDALI (HORARY ASTROLOGY) ENGINE
// ============================================================================

export type PrashnaTopicId =
  | 'career'
  | 'marriage'
  | 'wealth'
  | 'travel'
  | 'health'
  | 'general';

export interface PrashnaTopicMeta {
  id: PrashnaTopicId;
  labelHi: string;
  targetHouse: number;
  targetHouseLabelHi: string;
  sampleQuestionHi: string;
}

export const PRASHNA_TOPICS: PrashnaTopicMeta[] = [
  {
    id: 'career',
    labelHi: 'करियर, नौकरी व पदोन्नति',
    targetHouse: 10,
    targetHouseLabelHi: 'दशम भाव (कर्म)',
    sampleQuestionHi: 'क्या मुझे नए कार्य या पदोन्नति में सफलता मिलेगी?',
  },
  {
    id: 'wealth',
    labelHi: 'धन, निवेश व व्यापार',
    targetHouse: 11,
    targetHouseLabelHi: 'एकादश भाव (लाभ)',
    sampleQuestionHi: 'क्या यह आर्थिक निर्णय या नया व्यापार लाभदायक रहेगा?',
  },
  {
    id: 'marriage',
    labelHi: 'विवाह व संबंध',
    targetHouse: 7,
    targetHouseLabelHi: 'सप्तम भाव (कलत्र)',
    sampleQuestionHi: 'क्या विवाह प्रस्ताव या संबंध की बात शुभ दिशा में बढ़ेगी?',
  },
  {
    id: 'travel',
    labelHi: 'यात्रा, स्थान परिवर्तन व विदेश',
    targetHouse: 9,
    targetHouseLabelHi: 'नवम भाव (भाग्य व यात्रा)',
    sampleQuestionHi: 'क्या प्रस्तावित यात्रा या स्थान परिवर्तन सफल व सुरक्षित रहेगा?',
  },
  {
    id: 'health',
    labelHi: 'स्वास्थ्य व मानसिक शांति',
    targetHouse: 1,
    targetHouseLabelHi: 'प्रथम भाव (तनु व आरोग्य)',
    sampleQuestionHi: 'क्या स्वास्थ्य व मानसिक तनाव में शीघ्र सुधार होगा?',
  },
  {
    id: 'general',
    labelHi: 'अन्य तत्काल मनोकामना',
    targetHouse: 11,
    targetHouseLabelHi: 'एकादश भाव (कार्यसिद्धि)',
    sampleQuestionHi: 'क्या मेरे मन में विचाराधीन कार्य शीघ्र पूर्ण होगा?',
  },
];

/** सिंपल मोड: विषय के छोटे, बोलचाल वाले नाम */
export const EASY_PRASHNA_TOPICS: { id: PrashnaTopicId; hi: string; en: string }[] = [
  { id: 'career', hi: 'नौकरी, काम', en: 'Job, work' },
  { id: 'wealth', hi: 'पैसा', en: 'Money' },
  { id: 'marriage', hi: 'शादी, रिश्ता', en: 'Marriage' },
  { id: 'travel', hi: 'यात्रा', en: 'Travel' },
  { id: 'health', hi: 'सेहत', en: 'Health' },
  { id: 'general', hi: 'कुछ और', en: 'Other' },
];

// जल्दी से देर तक
const PRASHNA_TIME_STEPS: [string, string][] = [
  ['3 से 7 दिन', '3 to 7 days'],
  ['1 से 2 हफ़्ते', '1 to 2 weeks'],
  ['2 से 3 हफ़्ते', '2 to 3 weeks'],
  ['3 से 5 हफ़्ते', '3 to 5 weeks'],
  ['1 से 2 महीने', '1 to 2 months'],
  ['2 से 3 महीने', '2 to 3 months'],
  ['3 से 4 महीने', '3 to 4 months'],
  ['4 से 6 महीने', '4 to 6 months'],
  ['6 से 9 महीने', '6 to 9 months'],
];

/**
 * कितना समय: प्रश्न लग्न की राशि (सब विषयों में एक) और विषय के स्वामी की राशि व भाव (हर विषय में अलग)।
 * चन्द्रमा को विषय के स्वामी से अगली दृष्टि तक जितने अंश चलना बाकी है, उतनी और देर।
 * चर राशि जल्दी, द्विस्वभाव बीच में, स्थिर देर से; केंद्र भाव जल्दी, पणफर बीच में, आपोक्लिम देर से।
 */
function prashnaTimeStep(
  lagnaIdx: number,
  karyesh: KundaliPlanetPosition,
  moon: KundaliPlanetPosition,
  lagnesh: KundaliPlanetPosition,
): number {
  const from = karyesh.key === moon.key ? lagnesh : moon;
  const toNextAspect = (((karyesh.siderealLon - from.siderealLon) % 30) + 30) % 30;
  const slow = (rashiIdx: number) => [0, 2, 1][rashiIdx % 3];
  return slow(lagnaIdx) + slow(karyesh.rashiIndex) + ((karyesh.house - 1) % 3) + Math.min(2, Math.floor(toNextAspect / 10));
}

/** सिंपल मोड का "कब तक" */
export function easyPrashnaTiming(r: PrashnaReading, isEn: boolean): string {
  const [hi, en] = PRASHNA_TIME_STEPS[prashnaTimeStep(r.prashnaKundali.lagnaRashiIndex, r.karyesh, r.moon, r.lagnesh)];
  if (r.verdictLevel === 'wait') return isEn ? `Things may change in about ${en}.` : `लगभग ${hi} में हालात बदल सकते हैं।`;
  return isEn ? `In about ${en}.` : `लगभग ${hi} में।`;
}

export interface PrashnaReading {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  castAt: Date;
  castDateStrHi: string;
  castTimeStr: string;
  prashnaNumber: number | null;
  topic: PrashnaTopicMeta;
  questionText: string;
  prashnaKundali: KundaliData;
  lagnaModalityHi: 'चर राशि (शीघ्र परिणाम)' | 'स्थिर राशि (स्थायी व क्रमिक)' | 'द्विस्वभाव राशि (परिवर्तनशील व संवाद से सिद्धि)';
  lagnesh: KundaliPlanetPosition;
  karyesh: KundaliPlanetPosition;
  moon: KundaliPlanetPosition;
  verdictScore: number; // 0..100
  verdictLevel: 'strong-yes' | 'yes-effort' | 'delayed' | 'wait';
  verdictTitleHi: string;
  verdictSummaryHi: string;
  timingEstimateHi: string;
  factorsHi: string[];
  adviceHi: string;
}

function calculatePrashnaKundaliCore(params: {
  topicId: PrashnaTopicId;
  questionText?: string;
  prashnaNumber?: number | null; // Optional 1..108 Prashna Sankhya
  city: CityLocation;
  moment?: Date;
}): PrashnaReading {
  const {
    topicId,
    questionText = '',
    prashnaNumber = null,
    city,
    moment = new Date(),
  } = params;

  const topic =
    PRASHNA_TOPICS.find((t) => t.id === topicId) ?? PRASHNA_TOPICS[0];

  const castCityParts = utcMsToCityDateParts(moment.getTime(), cityAtUtc(city, moment.getTime()).tzOffset);
  const baseKundali = calculateVedicKundali({
    name: 'प्रश्न कुंडली',
    birthDateStr: castCityParts.dateStr,
    birthTimeStr: castCityParts.timeWithSecStr,
    city,
    referenceDate: moment,
  });

  // If user supplied Prashna Number (1..108), compute traditional Navamsha-based Lagna sign (1..108 maps cleanly to 12 signs × 9 padas)
  let prashnaKundali = baseKundali;
  const cleanNum =
    prashnaNumber !== null && prashnaNumber >= 1 && prashnaNumber <= 108
      ? Math.round(prashnaNumber)
      : null;

  if (cleanNum !== null) {
    const customLagnaIdx = Math.floor((cleanNum - 1) / 9) % 12;
    const remappedPlanets = baseKundali.planets.map((p) => ({
      ...p,
      house: ((p.rashiIndex - customLagnaIdx + 12) % 12) + 1,
    }));
    const remappedHouses = Array.from({ length: 12 }, (_, idx) => {
      const hNum = idx + 1;
      const rIdx = (customLagnaIdx + idx) % 12;
      const baseH = baseKundali.houses[idx];
      return {
        ...baseH,
        houseNumber: hNum,
        rashiIndex: rIdx,
        rashiNumber: rIdx + 1,
        rashiNameHi: RASHI_NAMES_HI[rIdx],
        planets: remappedPlanets.filter((p) => p.house === hNum),
      };
    });
    prashnaKundali = {
      ...baseKundali,
      lagnaRashiIndex: customLagnaIdx,
      lagnaRashiNameHi: RASHI_NAMES_HI[customLagnaIdx],
      planets: remappedPlanets,
      houses: remappedHouses,
    };
  }

  const lagnaIdx = prashnaKundali.lagnaRashiIndex;
  const lagneshKey = RASHI_LORD_KEY[lagnaIdx];
  const targetRashiIdx = (lagnaIdx + topic.targetHouse - 1) % 12;
  const karyeshKey = RASHI_LORD_KEY[targetRashiIdx];

  const lagnesh = prashnaKundali.planets.find((p) => p.key === lagneshKey)!;
  const karyesh = prashnaKundali.planets.find((p) => p.key === karyeshKey)!;
  const moon = prashnaKundali.planets.find((p) => p.key === 'moon')!;
  const jupiter = prashnaKundali.planets.find((p) => p.key === 'jupiter')!;

  const modalityRem = lagnaIdx % 3;
  const lagnaModalityHi =
    modalityRem === 0
      ? 'चर राशि (शीघ्र परिणाम)'
      : modalityRem === 1
      ? 'स्थिर राशि (स्थायी व क्रमिक)'
      : 'द्विस्वभाव राशि (परिवर्तनशील व संवाद से सिद्धि)';

  // Classical Prashna Marga scoring
  let score = 50;
  const factorsHi: string[] = [];

  // 1. Lagnesh & Karyesh Tajika Aspect / Connection
  if (lagnesh.key === karyesh.key) {
    score += 14;
    factorsHi.push(
      `लग्नेश और कार्येश दोनों ${lagnesh.nameHi} हैं — प्रश्नकर्ता और लक्ष्य के बीच प्रत्यक्ष संबंध है।`
    );
  } else {
    const aspect = detectTajikaAspect(lagnesh, karyesh);
    if (aspect.type === 'itthasala') {
      score += 18;
      factorsHi.push(
        `लग्नेश (${lagnesh.nameHi}) और कार्येश (${karyesh.nameHi}) के बीच शुभ इत्थसाल योग है — कार्यसिद्धि का प्रबल संकेत।`
      );
    } else if (aspect.type === 'ishrafa') {
      score -= 6;
      factorsHi.push(
        `लग्नेश (${lagnesh.nameHi}) और कार्येश (${karyesh.nameHi}) के मध्य इसराफ़ संबंध है — अवसर छूटने न दें, अतिरिक्त प्रयास आवश्यक है।`
      );
    } else {
      factorsHi.push(
        `लग्नेश (${lagnesh.nameHi}, भाव ${lagnesh.house}) और कार्येश (${karyesh.nameHi}, भाव ${karyesh.house}) स्वतंत्र स्थित हैं — स्पष्ट योजना से गति बनेगी।`
      );
    }
  }

  // 2. Moon strength & house in Prashna
  if ([1, 2, 3, 5, 7, 9, 10, 11].includes(moon.house)) {
    score += 12;
    factorsHi.push(
      `प्रश्न चन्द्रमा शुभ भाव (भाव ${moon.house}, ${moon.rashiNameHi}) में स्थित है — मन की स्पष्टता व अनुकूल प्रवाह का संकेत।`
    );
  } else if ([6, 8, 12].includes(moon.house)) {
    score -= 14;
    factorsHi.push(
      `प्रश्न चन्द्रमा त्रिक भाव (भाव ${moon.house}, ${moon.rashiNameHi}) में है — अनावश्यक शीघ्रता के बजाय धैर्यपूर्वक प्रतीक्षा श्रेष्ठ रहेगी।`
    );
  } else {
    score += 4;
    factorsHi.push(
      `प्रश्न चन्द्रमा चतुर्थ भाव (${moon.rashiNameHi}) में स्थित है — घरेलू व भावनात्मक संतुलन से निर्णय सुदृढ़ होगा।`
    );
  }

  // 3. Karyesh house & dignity
  if ([1, 4, 5, 7, 9, 10, 11].includes(karyesh.house)) {
    score += 10;
    factorsHi.push(
      `कार्येश ${karyesh.nameHi} (${topic.targetHouseLabelHi} का स्वामी) शुभ भाव ${karyesh.house} में विराजमान है।`
    );
  } else if ([6, 8, 12].includes(karyesh.house)) {
    score -= 10;
    factorsHi.push(
      `कार्येश ${karyesh.nameHi} भाव ${karyesh.house} में है — कार्य पूर्ण होने में अस्थायी विलंब या बाधा संभव है।`
    );
  }

  if (karyesh.dignity === 'exalted' || karyesh.dignity === 'own') {
    score += 8;
  } else if (karyesh.dignity === 'debilitated') {
    score -= 8;
  }

  // 4. Jupiter in Kendra / Trikona acts as Prashna Rakshak
  if ([1, 4, 5, 7, 9, 10, 11].includes(jupiter.house)) {
    score += 8;
    factorsHi.push(
      `देवगुरु बृहस्पति भाव ${jupiter.house} में होकर प्रश्न कुंडली को शुभ सुरक्षा व सकारात्मक मोड़ प्रदान कर रहे हैं।`
    );
  }

  const verdictScore = Math.max(22, Math.min(96, score));

  let verdictLevel: PrashnaReading['verdictLevel'];
  let verdictTitleHi: string;
  let verdictSummaryHi: string;
  let adviceHi: string;

  if (verdictScore >= 76) {
    verdictLevel = 'strong-yes';
    verdictTitleHi = 'प्रबल कार्यसिद्धि (सकारात्मक संकेत)';
    verdictSummaryHi =
      'इस क्षण की ग्रह स्थिति, चन्द्र बल और कार्येश का संयोग अत्यंत अनुकूल है। आत्मविश्वासपूर्वक आगे बढ़ने से वांछित परिणाम प्राप्त होने के प्रबल योग हैं।';
    adviceHi =
      'शुभ मुहूर्त (अभिजित या गुरु/शुक्र होरा) में पहला ठोस कदम उठाएँ और कार्य को गुप्त व केंद्रित रखें।';
  } else if (verdictScore >= 60) {
    verdictLevel = 'yes-effort';
    verdictTitleHi = 'सफलता संभव (नियोजित प्रयास से)';
    verdictSummaryHi =
      'परिस्थिति कुल मिलाकर आपके पक्ष में है, परंतु परिणाम स्वतः नहीं बल्कि स्पष्ट संवाद, दस्तावेज़ी जाँच और निरंतर प्रयास से प्राप्त होगा।';
    adviceHi =
      'सभी विवरणों की पुनः जाँच करें और किसी अनुभवी व्यक्ति या वरिष्ठ से परामर्श लेकर आगे बढ़ें।';
  } else if (verdictScore >= 46) {
    verdictLevel = 'delayed';
    verdictTitleHi = 'विलंब के साथ प्रगति (धैर्य आवश्यक)';
    verdictSummaryHi =
      'कार्य की संभावना समाप्त नहीं हुई है, किंतु वर्तमान ग्रह संधि कुछ प्रतीक्षा या अतिरिक्त तैयारी की माँग कर रही है।';
    adviceHi =
      'तत्काल अंतिम निर्णय लेने के बजाय ७–१५ दिन प्रतीक्षा करें और विकल्पों को और सशक्त बनाएँ।';
  } else {
    verdictLevel = 'wait';
    verdictTitleHi = 'अभी प्रतीक्षा व पुनर्विचार उचित';
    verdictSummaryHi =
      'प्रश्न कुंडली में चन्द्रमा या कार्येश की स्थिति अभी स्पष्ट अनुकूलता नहीं दे रही है। इस समय बड़ा जोखिम लेने से बचना बुद्धिमानी होगी।';
    adviceHi =
      'योजना की कमज़ोर कड़ियों को सुधारें, भगवान गणेश या इष्टदेव का स्मरण करें और अनुकूल समय आने पर पुनः विचार करें।';
  }

  const timeStep = prashnaTimeStep(lagnaIdx, karyesh, moon, lagnesh);
  const timingEstimateHi = `${timeStep <= 3 ? 'शीघ्र संकेत' : timeStep <= 6 ? 'मध्यम अवधि' : 'देर से, पर स्थायी'} (लगभग ${PRASHNA_TIME_STEPS[timeStep][0]} में)`;

  return {
    castAt: moment,
    castDateStrHi: formatCityDateHi(moment.getTime(), cityAtUtc(city, moment.getTime()).tzOffset) || formatDateHi(moment),
    castTimeStr: castCityParts.timeStr,
    prashnaNumber: cleanNum,
    topic,
    questionText: questionText.trim() || topic.sampleQuestionHi,
    prashnaKundali,
    lagnaModalityHi,
    lagnesh,
    karyesh,
    moon,
    verdictScore,
    verdictLevel,
    verdictTitleHi,
    verdictSummaryHi,
    timingEstimateHi,
    factorsHi,
    adviceHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateVarshaphal(
  ...args: Parameters<typeof calculateVarshaphalCore>
): ReturnType<typeof calculateVarshaphalCore> {
  return withPlain(attachVarshaphalPlain, calculateVarshaphalCore(...args));
}

export function calculatePrashnaKundali(
  ...args: Parameters<typeof calculatePrashnaKundaliCore>
): ReturnType<typeof calculatePrashnaKundaliCore> {
  return withPlain(attachPrashnaPlain, calculatePrashnaKundaliCore(...args));
}

export interface PrashnaValidity {
  untilMs: number;
  /** प्रश्न वाले शहर की घड़ी में, HH:MM */
  untilStr: string;
}

/** यही जवाब कब तक रहेगा: मिनट-मिनट तक जाँचकर, जब तक उसी विषय का नतीजा न बदले (ज़्यादा से ज़्यादा 4 घंटे) */
export function prashnaValidity(r: PrashnaReading, city: CityLocation): PrashnaValidity {
  const at = (ms: number) => calculatePrashnaKundaliCore({ topicId: r.topic.id, city, moment: new Date(ms) });
  const same = (ms: number) => {
    const n = at(ms);
    return n.verdictLevel === r.verdictLevel && n.prashnaKundali.lagnaRashiIndex === r.prashnaKundali.lagnaRashiIndex;
  };
  const MIN = 60_000;
  const start = r.castAt.getTime();
  let ok = start;
  let bad = start + 240 * MIN;
  for (let t = start + 10 * MIN; t <= start + 240 * MIN; t += 10 * MIN) {
    if (!same(t)) {
      bad = t;
      break;
    }
    ok = t;
  }
  while (bad - ok > MIN) {
    const mid = ok + Math.floor((bad - ok) / 2 / MIN) * MIN || ok + MIN;
    if (mid <= ok || mid >= bad) break;
    if (same(mid)) ok = mid;
    else bad = mid;
  }
  return { untilMs: ok, untilStr: at(ok).castTimeStr };
}
