import { cityAtUtc, tzOffsetAtLocal } from './cityTime';
import { attachPrashnaPlain, attachVarshaphalPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
  RASHI_LORD_KEY,
  RASHI_NAMES_HI,
  signedAngleDiff,
  utcMsToCityDateParts,
} from './jyotishCore';
import { NILAKANTHI, munthaFal, yearLordFal, type RuleTone } from './bookRules';
import type { ShastraSource } from './shastraSources';
import {
  type PanchaVargiya, type SahamaId, type Seven, type Strength, type WorkYoga, type YearCandidate, type YearRole,
  type MonthRole, dayLord, dayTone, harshaBala, isDayEntry, monthLord, panchaVargiya, patyayini, SEVEN, placeFrom, sahamas, strengthOf, tajikaChart, wholeChartYoga, workYoga, yearLord,
} from './tajika';
import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  calculateVedicKundali,
} from './vedicKundali';

const MUDDA_ORDER: { key: PlanetKey; days: number; themeHi: string }[] = [
  { key: 'sun', days: 18, themeHi: 'आत्मविश्वास, नेतृत्व, सरकारी व उच्च कार्य' },
  { key: 'moon', days: 30, themeHi: 'मानसिक शांति, परिवार, यात्रा व जनसंपर्क' },
  { key: 'mars', days: 21, themeHi: 'साहस, भूमि-संपत्ति, ऊर्जा व त्वरित निर्णय' },
  { key: 'rahu', days: 54, themeHi: 'नए प्रयोग, तकनीकी उन्नति व सावधानीपूर्ण निवेश' },
  { key: 'jupiter', days: 48, themeHi: 'ज्ञान, समृद्धि, शुभ मांगलिक कार्य व मार्गदर्शन' },
  { key: 'saturn', days: 57, themeHi: 'अनुशासन, दीर्घकालिक परिश्रम व स्थायी नींव' },
  { key: 'mercury', days: 51, themeHi: 'बुद्धि, व्यापार, लेखन, संवाद व शिक्षा' },
  { key: 'ketu', days: 21, themeHi: 'अध्यात्म, शोध, अंतर्दृष्टि व अनावश्यक मोह से मुक्ति' },
  { key: 'venus', days: 60, themeHi: 'सुख-साधन, कला, दांपत्य सौहार्द व आर्थिक लाभ' },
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
  nameEn: string;
  type: 'shubh' | 'neutral' | 'caution';
  summaryHi: string;
  summaryEn: string;
}

export interface PatyayiniPeriod { who: Seven | 'lagna'; nameHi: string; nameEn: string; startDate: Date; endDate: Date; startLabelHi: string; endLabelHi: string; isCurrent: boolean }
export interface SahamaReading { id: SahamaId; nameHi: string; nameEn: string; rashiNameHi: string; house: number; lordHi: string; lordEn: string; tone: RuleTone; textHi: string; textEn: string }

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
    interpretationEn: string;
    source: ShastraSource;
  };
  varshesh: {
    planetKey: PlanetKey;
    planetNameHi: string;
    houseInVarsha: number;
    rashiNameHi: string;
    dignityLabelHi: string;
    reasonHi: string;
    reasonEn: string;
    /** 20 में से पंचवर्गी बल */
    strength: number;
    level: Strength;
    parts: PanchaVargiya;
    candidates: (YearCandidate & { nameHi: string; nameEn: string; roleHi: string; roleEn: string })[];
    interpretationHi: string;
    interpretationEn: string;
    source: ShastraSource;
  };
  /** असली सूर्योदय-सूर्यास्त से: वर्ष दिन में लगा या रात में */
  isDayEntry: boolean;
  /** नीलकण्ठी की मूल दशा; मुद्दा दशा उसके परिशिष्ट में है */
  patyayini: PatyayiniPeriod[];
  sahamas: SahamaReading[];
  /** 20 में से; षोडशयोगाध्याय 76 */
  harsha: { nameHi: string; nameEn: string; value: number }[];
  yearTone: RuleTone;
  /** जन्म और वर्ष के बल की तुलना से साल का कौन सा हिस्सा भारी */
  timingHi: string;
  timingEn: string;
  tajikaYogas: TajikaYogaFinding[];
  muddaDashas: MuddaDashaPeriod[];
  activeMuddaDasha: MuddaDashaPeriod | null;
  /** सिर्फ़ रंग और क्रम के लिए (78, 58, 38); नतीजा yearTone है */
  yearlyRatingScore: number;
  yearlyRatingLabelHi: string;
  yearlyRatingLabelEn: string;
  domains: {
    careerHi: string;
    careerEn: string;
    financeHi: string;
    financeEn: string;
    relationshipsHi: string;
    relationshipsEn: string;
    remedyHi: string;
    remedyEn: string;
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
  const bHh = Number(birthHhStr) || 0;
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

const ROLE: Record<YearRole, readonly [string, string]> = {
  'natal-lagna': ['जन्म लग्नेश', 'birth Lagna lord'],
  'year-lagna': ['वर्ष लग्नेश', 'year Lagna lord'],
  muntha: ['मुंथेश', 'Muntha lord'],
  trirashi: ['त्रिराशिपति', 'Tri-rashi lord'],
  'day-night': ['दिन-रात्रि स्वामी', 'day/night lord'],
};
const LEVEL: Record<Strength, readonly [string, string]> = { strong: ['बली', 'strong'], middle: ['मध्यम बली', 'of middle strength'], weak: ['कमज़ोर', 'weak'] };

const WORK_YOGA: Record<Exclude<WorkYoga['id'], 'none'>, { hi: string; en: string; type: TajikaYogaFinding['type']; textHi: string; textEn: string }> = {
  same: { hi: 'एक ही स्वामी', en: 'Same lord', type: 'shubh', textHi: 'आप और यह काम एक ही ग्रह के हाथ में हैं, सीधी कोशिश काम आती है।', textEn: 'You and this matter share one lord; direct effort works.' },
  purna: { hi: 'पूर्ण इत्थशाल', en: 'Complete Itthashala', type: 'shubh', textHi: 'काम इसी साल पूरा होने का सबसे अच्छा संकेत।', textEn: 'The best sign that the matter completes this year.' },
  itthashala: { hi: 'इत्थशाल', en: 'Itthashala', type: 'shubh', textHi: 'काम बनने का संकेत।', textEn: 'A sign that the matter succeeds.' },
  nakta: { hi: 'नक्त', en: 'Nakta', type: 'neutral', textHi: 'काम किसी बीच के इंसान की मदद से बनेगा।', textEn: 'The matter succeeds through someone in between.' },
  yamaya: { hi: 'यमया', en: 'Yamaya', type: 'neutral', textHi: 'काम किसी बड़े या अनुभवी की मदद से बनेगा।', textEn: 'The matter succeeds with help from a senior.' },
  manau: { hi: 'मणऊ', en: 'Manau', type: 'caution', textHi: 'बनता काम बीच में रुक सकता है, दूसरा रास्ता तैयार रखें।', textEn: 'A forming matter may stop midway; keep a second plan.' },
  ishrafa: { hi: 'ईसराफ', en: 'Ishrafa', type: 'caution', textHi: 'मौका निकल चुका या हाथ से फिसल सकता है, नई कोशिश करनी होगी।', textEn: 'The chance has passed or may slip; a fresh try is needed.' },
};

const SAHAMA: Record<SahamaId, { hi: string; en: string; topicHi: string; topicEn: string }> = {
  punya: { hi: 'पुण्य', en: 'Punya', topicHi: 'भाग्य और भलाई', topicEn: 'fortune and goodness' },
  vidya: { hi: 'विद्या', en: 'Vidya', topicHi: 'पढ़ाई और ज्ञान', topicEn: 'study and knowledge' },
  yashas: { hi: 'यश', en: 'Yashas', topicHi: 'नाम', topicEn: 'good name' },
  artha: { hi: 'अर्थ', en: 'Artha', topicHi: 'पैसा', topicEn: 'money' },
  putra: { hi: 'पुत्र', en: 'Putra', topicHi: 'संतान', topicEn: 'children' },
  vivaha: { hi: 'विवाह', en: 'Vivaha', topicHi: 'विवाह', topicEn: 'marriage' },
  roga: { hi: 'रोग', en: 'Roga', topicHi: 'सेहत', topicEn: 'health' },
  'karya-siddhi': { hi: 'कार्यसिद्धि', en: 'Karya-siddhi', topicHi: 'काम पूरे होना', topicEn: 'completing work' },
  mitra: { hi: 'मित्र', en: 'Mitra', topicHi: 'दोस्त', topicEn: 'friends' },
  mahatmya: { hi: 'माहात्म्य और शौर्य', en: 'Mahatmya and Shaurya', topicHi: 'बड़प्पन और बहादुरी', topicEn: 'greatness and bravery' },
  asha: { hi: 'आशा', en: 'Asha', topicHi: 'उम्मीदें', topicEn: 'hopes' },
  samarthya: { hi: 'सामर्थ्य', en: 'Samarthya', topicHi: 'अपनी क्षमता', topicEn: 'ability' },
  bhratri: { hi: 'भ्रातृ', en: 'Bhratri', topicHi: 'भाई-बहन', topicEn: 'siblings' },
  gaurava: { hi: 'गौरव', en: 'Gaurava', topicHi: 'सम्मान', topicEn: 'honour' },
  raja: { hi: 'राज और तात', en: 'Raja and Tata', topicHi: 'सरकार और पिता', topicEn: 'government and father' },
  mata: { hi: 'मातृ', en: 'Matri', topicHi: 'माता', topicEn: 'mother' },
  karma: { hi: 'कर्म', en: 'Karma', topicHi: 'नौकरी और काम', topicEn: 'job and work' },
  shastra: { hi: 'शास्त्र', en: 'Shastra', topicHi: 'किताबी ज्ञान', topicEn: 'book learning' },
  bandhu: { hi: 'बन्धु', en: 'Bandhu', topicHi: 'रिश्तेदार', topicEn: 'relatives' },
  deshantara: { hi: 'देशान्तर', en: 'Deshantara', topicHi: 'दूसरे प्रदेश जाना', topicEn: 'going to another region' },
  'anya-karma': { hi: 'अन्यकर्म', en: 'Anya-karma', topicHi: 'दूसरा काम', topicEn: 'a second line of work' },
  vanik: { hi: 'वणिक्', en: 'Vanik', topicHi: 'ख़रीद-बिक्री', topicEn: 'trade' },
  shraddha: { hi: 'श्रद्धा', en: 'Shraddha', topicHi: 'आस्था', topicEn: 'faith' },
  priti: { hi: 'प्रीति', en: 'Priti', topicHi: 'प्रेम और अपनापन', topicEn: 'affection' },
  vyapara: { hi: 'व्यापार', en: 'Vyapara', topicHi: 'कारोबार', topicEn: 'business' },
  upaya: { hi: 'उपाय', en: 'Upaya', topicHi: 'हल निकलना', topicEn: 'finding a way' },
  guruta: { hi: 'गुरुता', en: 'Guruta', topicHi: 'पद की ऊँचाई', topicEn: 'standing' },
  jalapatha: { hi: 'जलपथ', en: 'Jalapatha', topicHi: 'पानी के रास्ते यात्रा', topicEn: 'travel over water' },
  kanya: { hi: 'कन्या', en: 'Kanya', topicHi: 'बेटी', topicEn: 'daughter' },
  ashva: { hi: 'अश्व', en: 'Ashva', topicHi: 'सवारी', topicEn: 'vehicle' },
};

const YEAR_LABEL: Record<RuleTone, readonly [string, string]> = { good: ['अच्छा साल', 'A good year'], mixed: ['मिला-जुला साल', 'A mixed year'], care: ['सँभलकर चलने का साल', 'A year for care'] };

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
  const munthaLine = munthaFal(munthaHouseInVarsha);

  // 2. वर्षेश: पाँच अधिकारियों में सबसे बली जो वर्ष लग्न को देखता हो (संज्ञातन्त्र, ग्रहाध्याय 60-64)
  const sky = tajikaChart(varshaKundali);
  const natalSky = tajikaChart(natalKundali);
  const chosen = yearLord(sky, natalKundali.lagnaRashiIndex, munthaRashiIndex);
  const varsheshPos = varshaKundali.planets.find((p) => p.key === chosen.planet)!;
  const parts = panchaVargiya(sky, chosen.planet);
  const level = strengthOf(parts.total);
  const lordLine = yearLordFal(chosen.planet, level);
  const whyHi = { strongest: 'पाँच अधिकारियों में सबसे बली और वर्ष लग्न को देखता है', aspect: 'बल बराबर, पर लग्न पर इसकी दृष्टि ज़्यादा', muntha: 'बल और दृष्टि से फ़ैसला न होने पर मुंथेश', 'none-sees': 'कोई अधिकारी लग्न को नहीं देखता, इसलिए सबसे बली' }[chosen.why];
  const whyEn = { strongest: 'strongest of the five and aspects the year Lagna', aspect: 'equal in strength but aspects the Lagna more', muntha: 'Muntha lord, as strength and aspect did not decide', 'none-sees': 'none aspects the Lagna, so the strongest is taken' }[chosen.why];

  // साल का नतीजा: वर्षेश वर्ष और जन्म दोनों में बली हो, 6-8-12 या अस्त में न हो तो पूरा अच्छा (वर्षफल 13-14); बली वर्षेश मुंथा का दोष काटता है (मुथहाफल 23)
  const bornLevel = strengthOf(panchaVargiya(natalSky, chosen.planet).total);
  const bornWeak = bornLevel === 'weak';
  const bornStrong = bornLevel === 'strong';
  const lordHurt = [6, 8, 12].includes(varsheshPos.house) || varsheshPos.isCombust;
  const lordVote = level === 'strong' ? (lordHurt || !bornStrong ? 0 : 1) : level === 'weak' ? -1 : 0;
  // मुंथा को अपना स्वामी या शुभ ग्रह साथ बैठे या देखे तो बुरा फल घटता है (18-19)
  const munthaLon = munthaRashiIndex * 30 + (natalKundali.lagnaLon % 30);
  const munthaHelped = [...new Set<Seven>([munthaLordKey as Seven, 'jupiter', 'venus', 'mercury'])].some((p) => [1, 3, 5, 9, 11].includes(placeFrom(sky.lon[p], munthaLon)));
  const munthaTone: RuleTone = munthaLine.tone === 'care' && munthaHelped ? 'mixed' : munthaLine.tone;
  const yearTone: RuleTone = lordVote === 1 ? 'good' : lordVote === -1 ? (munthaTone === 'good' ? 'mixed' : 'care') : 'mixed';

  // जन्म और वर्ष के बल की तुलना (मुथहाफल 33)
  const [timingHi, timingEn] =
    bornStrong && level === 'weak'
      ? ['साल का आख़िरी हिस्सा ज़्यादा सँभालें।', 'Take more care in the last part of the year.']
      : bornWeak && level === 'strong'
        ? ['साल की शुरुआत भारी, आगे हल्का होता जाएगा।', 'The start is heavy; it eases later.']
        : ['असर पूरे साल लगभग एक सा रहेगा।', 'The effect stays about the same all year.'];

  // 3. योग: लग्नेश के साथ काम (10), लाभ (11) और साझेदारी (7) के स्वामी
  const lordOfHouse = (h: number) => RASHI_LORD_KEY[(varshaKundali.lagnaRashiIndex + h - 1) % 12] as Seven;
  const read = (id: string, house: number, hi: string, en: string) => {
    const y = workYoga(sky, lordOfHouse(1), lordOfHouse(house));
    if (y.id === 'none') return { finding: null, hi: 'इस साल अलग से कोई योग नहीं, अपनी दशा में मेहनत से फल मिलेगा।', en: 'No special yoga this year; steady effort in its period brings results.' };
    const w = WORK_YOGA[y.id];
    const mild = y.id === 'ishrafa' && !y.harm;
    const textHi = mild ? 'मौका आगे निकल गया है, पर शुभ ग्रह से है, इसलिए नुकसान नहीं।' : w.textHi + (y.kamboola ? ' चन्द्र भी साथ है (कम्बूल), फल और अच्छा।' : '');
    const textEn = mild ? 'The chance has moved on, but through benefics, so there is no loss.' : w.textEn + (y.kamboola ? ' The Moon joins too (Kamboola), which improves it.' : '');
    const viaHi = y.via ? `, बीच में ${PLANET_NAMES_HI[y.via]}` : '';
    const viaEn = y.via ? `, through ${PLANET_NAMES_EN[y.via]}` : '';
    const finding: TajikaYogaFinding = {
      id, type: mild ? 'neutral' : w.type,
      nameHi: `${hi}: ${w.hi}${y.kamboola ? ' + कम्बूल' : ''} (${PLANET_NAMES_HI[lordOfHouse(1)]}–${PLANET_NAMES_HI[lordOfHouse(house)]}${viaHi})`,
      nameEn: `${en}: ${w.en}${y.kamboola ? ' + Kamboola' : ''} (${PLANET_NAMES_EN[lordOfHouse(1)]}–${PLANET_NAMES_EN[lordOfHouse(house)]}${viaEn})`,
      summaryHi: textHi, summaryEn: textEn,
    };
    return { finding, hi: textHi, en: textEn };
  };
  const career = read('work', 10, 'काम', 'Work');
  const money = read('gain', 11, 'लाभ', 'Gains');
  const partner = read('partner', 7, 'साझेदारी व विवाह', 'Partnership and marriage');
  const tajikaYogas: TajikaYogaFinding[] = [career, money, partner].flatMap((x) => (x.finding ? [x.finding] : []));
  const whole = wholeChartYoga(sky);
  if (whole)
    tajikaYogas.unshift(
      whole === 'ikkabala'
        ? { id: whole, type: 'shubh', nameHi: 'इक्कबाल योग', nameEn: 'Ikkabala Yoga', summaryHi: 'सब ग्रह मज़बूत जगहों पर हैं, सुख और बढ़त का साल।', summaryEn: 'All planets are in strong places; a year of comfort and growth.' }
        : { id: whole, type: 'caution', nameHi: 'इन्दुवार योग', nameEn: 'Induvara Yoga', summaryHi: 'सब ग्रह कमज़ोर जगहों पर हैं, बड़े फ़ैसले सोचकर लें।', summaryEn: 'All planets are in weak places; think before big decisions.' }
    );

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

  // 360 भाग असली साल पर बराबर फैलते हैं, ताकि आख़िरी दिन भी किसी दशा में हों
  const yearMs = 365.256363 * 86400000;
  let cursorMs = returnDate.getTime();
  const todayMs = todayDate.getTime();
  const muddaDashas: MuddaDashaPeriod[] = rotatedMudda.map((entry) => {
    const start = new Date(cursorMs);
    const end = new Date(cursorMs + (entry.days / 360) * yearMs);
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

  let edge = returnDate.getTime();
  const patyayiniPeriods = patyayini(sky).map(({ who, share }): PatyayiniPeriod => {
    const startDate = new Date(edge);
    edge += share * yearMs;
    const endDate = new Date(edge);
    const label = (d: Date) => formatCityDateHi(d.getTime(), cityAtUtc(city, d.getTime()).tzOffset);
    return {
      who, startDate, endDate, startLabelHi: label(startDate), endLabelHi: label(endDate),
      nameHi: who === 'lagna' ? 'लग्न' : PLANET_NAMES_HI[who], nameEn: who === 'lagna' ? 'Lagna' : PLANET_NAMES_EN[who],
      isCurrent: todayMs >= startDate.getTime() && todayMs < endDate.getTime(),
    };
  });

  const sahamaReadings = sahamas(sky).map(({ id, lon, lord, tone }): SahamaReading => {
    const m = SAHAMA[id];
    return {
      id, tone, nameHi: m.hi, nameEn: m.en, rashiNameHi: RASHI_NAMES_HI[Math.floor(lon / 30) % 12], house: placeFrom(varshaKundali.lagnaLon, lon),
      lordHi: PLANET_NAMES_HI[lord], lordEn: PLANET_NAMES_EN[lord],
      textHi: `${m.topicHi}: ${tone === 'good' ? 'अच्छा साथ' : tone === 'mixed' ? 'मिला-जुला' : 'ध्यान रखें'}`,
      textEn: `${m.topicEn}: ${tone === 'good' ? 'well supported' : tone === 'mixed' ? 'mixed' : 'needs care'}`,
    };
  });

  // 5. साल का नतीजा
  const yearlyRatingScore = { good: 78, mixed: 58, care: 38 }[yearTone];
  const domains = {
    careerHi: career.hi, careerEn: career.en,
    financeHi: money.hi, financeEn: money.en,
    relationshipsHi: partner.hi, relationshipsEn: partner.en,
    remedyHi: `वर्षेश ${PLANET_NAMES_HI[chosen.planet]} के दिन किसी ज़रूरतमंद को अन्न या वस्त्र दें (परंपरा से)।`,
    remedyEn: `On the day of the year lord ${PLANET_NAMES_EN[chosen.planet]}, give food or clothes to someone in need (by tradition).`,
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
      quality: munthaTone === 'good' ? ([9, 10, 11].includes(munthaHouseInVarsha) ? 'uttam' : 'shubh') : 'caution',
      qualityLabelHi: munthaTone === 'good' ? 'अच्छी जगह' : munthaTone === 'mixed' ? 'कठिन जगह, पर शुभ ग्रह का साथ' : 'सावधानी वाली जगह',
      interpretationHi: `मुंथा भाव ${munthaHouseInVarsha} में: ${munthaLine.hi}${munthaTone !== munthaLine.tone ? ' शुभ ग्रह या अपने स्वामी के साथ से असर घटता है।' : ''}`,
      interpretationEn: `Muntha in house ${munthaHouseInVarsha}: ${munthaLine.en}${munthaTone !== munthaLine.tone ? ' Support from a benefic or its own lord softens this.' : ''}`,
      source: NILAKANTHI(`मुथहाफल ${munthaLine.verse}`, `Muntha chapter, v. ${munthaLine.verse}`),
    },
    varshesh: {
      planetKey: varsheshPos.key,
      planetNameHi: varsheshPos.nameHi,
      houseInVarsha: varsheshPos.house,
      rashiNameHi: varsheshPos.rashiNameHi,
      dignityLabelHi: varsheshPos.dignityLabelHi,
      reasonHi: `${chosen.roles.map((r) => ROLE[r][0]).join(' और ')}; ${whyHi}। पंचवर्गी बल 20 में से ${parts.total.toFixed(1)} (${LEVEL[level][0]})${lordHurt ? `; ${varsheshPos.isCombust ? 'अस्त' : `भाव ${varsheshPos.house} में`} होने से फल घटा` : ''}; जन्म में ${LEVEL[bornLevel][0]}`,
      reasonEn: `${chosen.roles.map((r) => ROLE[r][1]).join(' and ')}; ${whyEn}. Five-fold strength ${parts.total.toFixed(1)} of 20 (${LEVEL[level][1]})${lordHurt ? `; reduced, being ${varsheshPos.isCombust ? 'combust' : `in house ${varsheshPos.house}`}` : ''}; ${LEVEL[bornLevel][1]} at birth`,
      strength: parts.total,
      level,
      parts,
      candidates: chosen.candidates.map((x) => ({ ...x, nameHi: PLANET_NAMES_HI[x.planet], nameEn: PLANET_NAMES_EN[x.planet], roleHi: ROLE[x.role][0], roleEn: ROLE[x.role][1] })),
      interpretationHi: lordLine.hi,
      interpretationEn: lordLine.en,
      source: NILAKANTHI(`वर्षफल ${lordLine.verse}`, `year-lord chapter, v. ${lordLine.verse}`),
    },
    tajikaYogas,
    muddaDashas,
    activeMuddaDasha,
    isDayEntry: isDayEntry(sky),
    patyayini: patyayiniPeriods,
    sahamas: sahamaReadings,
    harsha: SEVEN.map((p) => ({ nameHi: PLANET_NAMES_HI[p], nameEn: PLANET_NAMES_EN[p], value: harshaBala(sky, p) })),
    yearTone,
    timingHi,
    timingEn,
    yearlyRatingScore,
    yearlyRatingLabelHi: YEAR_LABEL[yearTone][0],
    yearlyRatingLabelEn: YEAR_LABEL[yearTone][1],
    domains,
  };
}

/* ------------------------------------------------------------- मास प्रवेश */

const MONTH_ROLE: Record<MonthRole, readonly [string, string]> = {
  'day-lagna': ['दिन लग्नेश', 'day Lagna lord'], 'month-lagna': ['मास लग्नेश', 'month Lagna lord'], muntha: ['मुंथेश', 'Muntha lord'], 'natal-lagna': ['जन्म लग्नेश', 'birth Lagna lord'],
  trirashi: ['त्रिराशिपति', 'Tri-rashi lord'], 'day-night': ['दिन-रात्रि स्वामी', 'day/night lord'], 'year-lagna': ['वर्ष लग्नेश', 'year Lagna lord'],
};
export interface VarshaMonth {
  month: number; startDate: Date; startLabelHi: string; startLabelEn: string; timeStr: string; lagnaHi: string; lagnaIndex: number; lordKey: Seven; lordHi: string; lordEn: string; roleHi: string; roleEn: string; level: Strength; levelHi: string; levelEn: string; isCurrent: boolean;
}

const sunOf = (k: KundaliData) => k.planets.find((p) => p.key === 'sun')!.siderealLon;
const skyAt = (natal: KundaliData, city: CityLocation) => (ms: number) => {
  const parts = utcMsToCityDateParts(ms, cityAtUtc(city, ms).tzOffset);
  return { parts, kundali: calculateVedicKundali({ name: natal.name, birthDateStr: parts.dateStr, birthTimeStr: parts.timeWithSecStr, city, referenceDate: new Date(ms) }) };
};

/** संज्ञातन्त्र (मास-दिन प्रवेश 6) और मासदिनफलाध्याय 1-5: सूर्य एक-एक राशि बढ़े तो नया मास; मुंथा हर मास 2.5 अंश बढ़ती है */
export function calculateVarshaMonths(natal: KundaliData, year: VarshaphalReport, city: CityLocation, today: Date = new Date()): VarshaMonth[] {
  const at = skyAt(natal, city);
  const start = sunOf(natal);
  const munthaStart = year.muntha.rashiIndex * 30 + (natal.lagnaLon % 30);
  let ms = year.solarReturnDate.getTime();
  const list = Array.from({ length: 12 }, (_, i) => {
    let here = at(ms);
    for (let n = 0; n < 8; n++) {
      const diff = signedAngleDiff((start + 30 * i) % 360, sunOf(here.kundali));
      if (Math.abs(diff) < 0.0005) break;
      ms += (diff / 0.985647) * 86400000;
      here = at(ms);
    }
    const found = { ms, ...here };
    ms += 30.4 * 86400000;
    return found;
  });
  return list.map(({ ms: from, parts, kundali }, i): VarshaMonth => {
    const lord = monthLord(tajikaChart(kundali), natal.lagnaRashiIndex, year.varshaKundali.lagnaRashiIndex, munthaStart + 2.5 * i);
    const level = strengthOf(lord.strength);
    const until = list[i + 1]?.ms ?? year.solarReturnDate.getTime() + 365.256363 * 86400000;
    return {
      month: i + 1, startDate: new Date(from), startLabelHi: `${parts.day} ${HI_MONTHS_SHORT[parts.month - 1]} ${parts.year}`, startLabelEn: `${parts.day} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][parts.month - 1]} ${parts.year}`, timeStr: parts.timeStr,
      lagnaHi: RASHI_NAMES_HI[kundali.lagnaRashiIndex], lagnaIndex: kundali.lagnaRashiIndex, lordKey: lord.planet, lordHi: PLANET_NAMES_HI[lord.planet], lordEn: PLANET_NAMES_EN[lord.planet],
      roleHi: lord.roles.map((r) => MONTH_ROLE[r][0]).join(', '), roleEn: lord.roles.map((r) => MONTH_ROLE[r][1]).join(', '),
      level, levelHi: LEVEL[level][0], levelEn: LEVEL[level][1], isCurrent: today.getTime() >= from && today.getTime() < until,
    };
  });
}

export interface VarshaDay { startDate: Date; startLabelHi: string; timeStr: string; lagnaHi: string; lordHi: string; lordEn: string; roleHi: string; roleEn: string; level: Strength; levelHi: string; levelEn: string; tone: 'good' | 'mixed' | 'care' }

/** दिन प्रवेश: सूर्य जन्म के अंश से एक-एक अंश बढ़े तो नया दिन; मुंथा हर दिन 5 कला (2.5 अंश का तीसवाँ भाग)। चुना दिन इस वर्ष में न हो तो null */
export function calculateVarshaDay(natal: KundaliData, year: VarshaphalReport, months: VarshaMonth[], city: CityLocation, today: Date): VarshaDay | null {
  const month = months.find((m) => m.isCurrent);
  if (!month) return null;
  const at = skyAt(natal, city);
  const start = sunOf(natal);
  const elapsed = Math.floor((((sunOf(at(today.getTime()).kundali) - start) % 360) + 360) % 360);
  let ms = today.getTime();
  let here = at(ms);
  for (let n = 0; n < 8; n++) {
    const diff = signedAngleDiff((start + elapsed) % 360, sunOf(here.kundali));
    if (Math.abs(diff) < 0.0005) break;
    ms += (diff / 0.985647) * 86400000;
    here = at(ms);
  }
  const sky = tajikaChart(here.kundali);
  const munthaLon = year.muntha.rashiIndex * 30 + (natal.lagnaLon % 30) + elapsed / 12;
  const lord = dayLord(sky, natal.lagnaRashiIndex, year.varshaKundali.lagnaRashiIndex, month.lagnaIndex, munthaLon);
  const munthesh = RASHI_LORD_KEY[Math.floor((munthaLon % 360) / 30)] as Seven;
  const level = strengthOf(lord.strength);
  return {
    startDate: new Date(ms), startLabelHi: `${here.parts.day} ${HI_MONTHS_SHORT[here.parts.month - 1]} ${here.parts.year}`, timeStr: here.parts.timeStr, lagnaHi: RASHI_NAMES_HI[here.kundali.lagnaRashiIndex],
    lordHi: PLANET_NAMES_HI[lord.planet], lordEn: PLANET_NAMES_EN[lord.planet], roleHi: lord.roles.map((r) => MONTH_ROLE[r][0]).join(', '), roleEn: lord.roles.map((r) => MONTH_ROLE[r][1]).join(', '),
    level, levelHi: LEVEL[level][0], levelEn: LEVEL[level][1], tone: dayTone(sky, [lord.planet, month.lordKey, year.varshesh.planetKey as Seven, munthesh]),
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
    targetHouse: 2,
    targetHouseLabelHi: 'द्वितीय भाव (धन)',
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
    // वही ताजिक नियम जो वर्षफल में (षोडशयोग 18-31)
    const y = workYoga(tajikaChart(prashnaKundali), lagnesh.key as Seven, karyesh.key as Seven);
    if (y.id === 'none') {
      factorsHi.push(
        `लग्नेश (${lagnesh.nameHi}, भाव ${lagnesh.house}) और कार्येश (${karyesh.nameHi}, भाव ${karyesh.house}) स्वतंत्र स्थित हैं — स्पष्ट योजना से गति बनेगी।`
      );
    } else {
      const w = WORK_YOGA[y.id];
      const mild = y.id === 'ishrafa' && !y.harm;
      score += y.id === 'purna' ? 22 : y.id === 'itthashala' ? (y.kamboola ? 22 : 18) : w.type === 'neutral' ? 10 : mild ? 0 : -8;
      factorsHi.push(`लग्नेश ${lagnesh.nameHi} और कार्येश ${karyesh.nameHi} में ${w.hi} योग${y.kamboola ? ' (कम्बूल सहित)' : ''}: ${mild ? 'मौका आगे निकल गया, पर नुकसान नहीं।' : w.textHi}`);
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
