import { appNow } from './cityTime';
import { daySky, moonStrength } from './muhuratRules';
import { attachMonthlyTrendPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import { KundaliData } from './vedicKundali';
import {
  calculateVedicPanchang,
  formatTimeShortHi,
  HINDI_MONTHS_GREGORIAN,
  HINDI_WEEKDAYS,
  HINDI_WEEKDAYS_SHORT,
  QualityLevel,
} from './vedicPanchang';

export type CosmicTrendWindowMode = 'forward30' | 'centered30';

export type RashiElementKey = 'fire' | 'earth' | 'air' | 'water';

export interface MonthlyCosmicDayPoint {
  dayIndex: number; // 0..29
  date: Date;
  dateKey: string;
  dayNum: number;
  monthIndex0: number;
  monthShortEn: string;
  monthShortHi: string;
  weekdayHi: string;
  weekdayShortHi: string;
  weekdayShortEn: string;
  dateLabelHi: string;
  dateLabelEn: string;
  isSelectedDate: boolean;
  isToday: boolean;

  // Tithi & Lunar Cycle
  tithiNumber: number; // 1..30
  tithiDayInPaksha: number; // 1..15
  tithiNameHi: string;
  tithiNameEn: string;
  tithiShortHi: string;
  tithiShortEn: string;
  pakshaHi: string;
  pakshaEn: string;
  isShukla: boolean;
  tithiQuality: QualityLevel;
  tithiEndFormatted: string | null;
  tithiDeityHi: string;
  tithiGuidanceHi: string;
  moonIllumination: number; // 0..100
  moonPhaseAngle: number; // 0..360
  isPurnima: boolean;
  isAmavasya: boolean;
  isEkadashi: boolean;
  isPradosh: boolean;
  isChaturthi: boolean;
  specialTagHi: string | null;
  specialTagEn: string | null;

  // Rashi (Moon & Sun)
  chandraRashiIdx: number; // 0..11
  chandraRashiHi: string;
  chandraRashiEn: string;
  chandraRashiShortEn: string;
  chandraRashiSymbol: string;
  rashiElement: RashiElementKey;
  rashiElementHi: string;
  rashiElementEn: string;
  isRashiChange: boolean;
  suryaRashiIdx: number;
  suryaRashiHi: string;
  suryaRashiEn: string;
  isSuryaSankranti: boolean;
  chandrabalaHouse?: number;
  isChandrabalaFavorable?: boolean;

  // Nakshatra
  nakshatraIdx: number; // 0..26
  nakshatraNameHi: string;
  nakshatraNameEn: string;
  nakshatraShortHi: string;
  nakshatraShortEn: string;
  nakshatraLordHi: string;
  nakshatraLordEn: string;
  nakshatraNatureHi: string;
  nakshatraQuality: QualityLevel;
  nakshatraEndFormatted: string | null;
  nakshatraGuidanceHi: string;
  isNakshatraChange: boolean;

  // Calendar Metadata
  hinduMonthHi: string;
  yogaNameHi: string;
  yogaQuality: QualityLevel;
  sunriseFormatted: string;
  sunsetFormatted: string;
}

export interface RashiTransitSpan {
  id: string;
  rashiIdx: number;
  rashiHi: string;
  rashiEn: string;
  rashiShortEn: string;
  symbol: string;
  element: RashiElementKey;
  elementHi: string;
  elementEn: string;
  startIndex: number; // 0..29
  endIndex: number; // 0..29
  spanDays: number;
  chandrabalaHouse?: number;
  isChandrabalaFavorable?: boolean;
}

export interface MonthlyCosmicTrendSummary {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  windowMode: CosmicTrendWindowMode;
  startDate: Date;
  endDate: Date;
  rangeLabelHi: string;
  rangeLabelEn: string;
  days: MonthlyCosmicDayPoint[];
  rashiSpans: RashiTransitSpan[];
  selectedDayIndex: number;
  purnimaDays: MonthlyCosmicDayPoint[];
  amavasyaDays: MonthlyCosmicDayPoint[];
  ekadashiDays: MonthlyCosmicDayPoint[];
  sankrantiDays: MonthlyCosmicDayPoint[];
  rashiChangeCount: number;
  nakshatraChangeCount: number;
  auspiciousDaysCount: number;
  favorableChandrabalaCount: number;
  hasNatalMoon: boolean;
  natalMoonRashiHi?: string;
}

const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const RASHI_TABLE: {
  hi: string;
  en: string;
  shortEn: string;
  symbol: string;
  element: RashiElementKey;
  elementHi: string;
  elementEn: string;
}[] = [
  { hi: 'मेष', en: 'Aries', shortEn: 'Ari', symbol: '♈', element: 'fire', elementHi: 'अग्नि', elementEn: 'Fire' },
  { hi: 'वृषभ', en: 'Taurus', shortEn: 'Tau', symbol: '♉', element: 'earth', elementHi: 'पृथ्वी', elementEn: 'Earth' },
  { hi: 'मिथुन', en: 'Gemini', shortEn: 'Gem', symbol: '♊', element: 'air', elementHi: 'वायु', elementEn: 'Air' },
  { hi: 'कर्क', en: 'Cancer', shortEn: 'Can', symbol: '♋', element: 'water', elementHi: 'जल', elementEn: 'Water' },
  { hi: 'सिंह', en: 'Leo', shortEn: 'Leo', symbol: '♌', element: 'fire', elementHi: 'अग्नि', elementEn: 'Fire' },
  { hi: 'कन्या', en: 'Virgo', shortEn: 'Vir', symbol: '♍', element: 'earth', elementHi: 'पृथ्वी', elementEn: 'Earth' },
  { hi: 'तुला', en: 'Libra', shortEn: 'Lib', symbol: '♎', element: 'air', elementHi: 'वायु', elementEn: 'Air' },
  { hi: 'वृश्चिक', en: 'Scorpio', shortEn: 'Sco', symbol: '♏', element: 'water', elementHi: 'जल', elementEn: 'Water' },
  { hi: 'धनु', en: 'Sagittarius', shortEn: 'Sag', symbol: '♐', element: 'fire', elementHi: 'अग्नि', elementEn: 'Fire' },
  { hi: 'मकर', en: 'Capricorn', shortEn: 'Cap', symbol: '♑', element: 'earth', elementHi: 'पृथ्वी', elementEn: 'Earth' },
  { hi: 'कुम्भ', en: 'Aquarius', shortEn: 'Aqu', symbol: '♒', element: 'air', elementHi: 'वायु', elementEn: 'Air' },
  { hi: 'मीन', en: 'Pisces', shortEn: 'Pis', symbol: '♓', element: 'water', elementHi: 'जल', elementEn: 'Water' },
];

const NAKSHATRA_TABLE: {
  hi: string;
  en: string;
  shortHi: string;
  shortEn: string;
  lordEn: string;
}[] = [
  { hi: 'अश्विनी', en: 'Ashwini', shortHi: 'अश्वि', shortEn: 'Ash', lordEn: 'Ketu' },
  { hi: 'भरणी', en: 'Bharani', shortHi: 'भरणी', shortEn: 'Bha', lordEn: 'Venus' },
  { hi: 'कृत्तिका', en: 'Krittika', shortHi: 'कृत्ति', shortEn: 'Kri', lordEn: 'Sun' },
  { hi: 'रोहिणी', en: 'Rohini', shortHi: 'रोहि', shortEn: 'Roh', lordEn: 'Moon' },
  { hi: 'मृगशिरा', en: 'Mrigashira', shortHi: 'मृग', shortEn: 'Mri', lordEn: 'Mars' },
  { hi: 'आर्द्रा', en: 'Ardra', shortHi: 'आर्द्रा', shortEn: 'Ard', lordEn: 'Rahu' },
  { hi: 'पुनर्वसु', en: 'Punarvasu', shortHi: 'पुन', shortEn: 'Pun', lordEn: 'Jupiter' },
  { hi: 'पुष्य', en: 'Pushya', shortHi: 'पुष्य', shortEn: 'Pus', lordEn: 'Saturn' },
  { hi: 'आश्लेषा', en: 'Ashlesha', shortHi: 'आश्ले', shortEn: 'Asl', lordEn: 'Mercury' },
  { hi: 'मघा', en: 'Magha', shortHi: 'मघा', shortEn: 'Mag', lordEn: 'Ketu' },
  { hi: 'पूर्वा फाल्गुनी', en: 'Purva Phalguni', shortHi: 'पू.फा', shortEn: 'PPh', lordEn: 'Venus' },
  { hi: 'उत्तरा फाल्गुनी', en: 'Uttara Phalguni', shortHi: 'उ.फा', shortEn: 'UPh', lordEn: 'Sun' },
  { hi: 'हस्त', en: 'Hasta', shortHi: 'हस्त', shortEn: 'Has', lordEn: 'Moon' },
  { hi: 'चित्रा', en: 'Chitra', shortHi: 'चित्रा', shortEn: 'Chi', lordEn: 'Mars' },
  { hi: 'स्वाति', en: 'Swati', shortHi: 'स्वाति', shortEn: 'Swa', lordEn: 'Rahu' },
  { hi: 'विशाखा', en: 'Vishakha', shortHi: 'विशा', shortEn: 'Vis', lordEn: 'Jupiter' },
  { hi: 'अनुराधा', en: 'Anuradha', shortHi: 'अनु', shortEn: 'Anu', lordEn: 'Saturn' },
  { hi: 'ज्येष्ठा', en: 'Jyeshtha', shortHi: 'ज्ये', shortEn: 'Jye', lordEn: 'Mercury' },
  { hi: 'मूल', en: 'Mula', shortHi: 'मूल', shortEn: 'Mul', lordEn: 'Ketu' },
  { hi: 'पूर्वाषाढ़ा', en: 'Purva Ashadha', shortHi: 'पू.षा', shortEn: 'PAs', lordEn: 'Venus' },
  { hi: 'उत्तराषाढ़ा', en: 'Uttara Ashadha', shortHi: 'उ.षा', shortEn: 'UAs', lordEn: 'Sun' },
  { hi: 'श्रवण', en: 'Shravana', shortHi: 'श्रव', shortEn: 'Shr', lordEn: 'Moon' },
  { hi: 'धनिष्ठा', en: 'Dhanishta', shortHi: 'धनि', shortEn: 'Dha', lordEn: 'Mars' },
  { hi: 'शतभिषा', en: 'Shatabhisha', shortHi: 'शत', shortEn: 'Sha', lordEn: 'Rahu' },
  { hi: 'पूर्व भाद्रपद', en: 'Purva Bhadrapada', shortHi: 'पू.भा', shortEn: 'PBh', lordEn: 'Jupiter' },
  { hi: 'उत्तर भाद्रपद', en: 'Uttara Bhadrapada', shortHi: 'उ.भा', shortEn: 'UBh', lordEn: 'Saturn' },
  { hi: 'रेवती', en: 'Revati', shortHi: 'रेव', shortEn: 'Rev', lordEn: 'Mercury' },
];

const TITHI_NAMES_15_EN = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima',
];


function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function addDays(base: Date, delta: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta, 12, 0, 0, 0);
  return next;
}

function findRashiIdx(rashiNameHi: string, fallbackLonDeg: number): number {
  const idx = RASHI_TABLE.findIndex((r) => r.hi === rashiNameHi);
  if (idx >= 0) return idx;
  return Math.floor((((fallbackLonDeg % 360) + 360) % 360) / 30) % 12;
}

function findNakshatraIdx(nakNameHi: string, moonLonDeg: number): number {
  const idx = NAKSHATRA_TABLE.findIndex((n) => n.hi === nakNameHi);
  if (idx >= 0) return idx;
  return Math.floor((((moonLonDeg % 360) + 360) % 360) / (360 / 27)) % 27;
}

function buildMonthlyCosmicTrendCore(
  anchorDate: Date,
  city: CityLocation,
  kundali?: KundaliData,
  windowMode: CosmicTrendWindowMode = 'forward30',
  daysCount = 30
): MonthlyCosmicTrendSummary {
  const today = appNow();
  const todayKey = toDateKey(today);
  const selectedKey = toDateKey(anchorDate);

  const offsetStart = windowMode === 'centered30' ? -14 : 0;
  const startDate = addDays(anchorDate, offsetStart);
  const endDate = addDays(startDate, daysCount - 1);

  const natalMoonPlanet = kundali?.planets.find((p) => p.key === 'moon');
  const natalMoonRashiIdx = natalMoonPlanet?.rashiIndex;

  // Precompute day -1 baseline so dayIndex 0 accurately knows whether Rashi/Nakshatra transitioned
  const prevBaseline = calculateVedicPanchang(addDays(startDate, -1), city);
  let prevChandraRashiIdx = findRashiIdx(
    prevBaseline.chandraRashiHi,
    prevBaseline.moonLongitude
  );
  let prevSuryaRashiIdx = findRashiIdx(
    prevBaseline.suryaRashiHi,
    prevBaseline.sunLongitude
  );
  const prevNakBaselineLimb = prevBaseline.limbs.find((l) => l.key === 'nakshatra');
  let prevNakshatraIdx = findNakshatraIdx(
    prevNakBaselineLimb?.nameHi ?? '',
    prevBaseline.moonLongitude
  );

  const days: MonthlyCosmicDayPoint[] = [];
  let selectedDayIndex = 0;

  for (let i = 0; i < daysCount; i++) {
    const d = addDays(startDate, i);
    const dateKey = toDateKey(d);
    const panchang = calculateVedicPanchang(d, city);

    const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
    const nakLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
    const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');

    const chandraRashiIdx = findRashiIdx(panchang.chandraRashiHi, panchang.moonLongitude);
    const suryaRashiIdx = findRashiIdx(panchang.suryaRashiHi, panchang.sunLongitude);
    const nakshatraIdx = findNakshatraIdx(nakLimb?.nameHi ?? '', panchang.moonLongitude);

    const rashiMeta = RASHI_TABLE[chandraRashiIdx] ?? RASHI_TABLE[0];
    const suryaMeta = RASHI_TABLE[suryaRashiIdx] ?? RASHI_TABLE[0];
    const nakMeta = NAKSHATRA_TABLE[nakshatraIdx] ?? NAKSHATRA_TABLE[0];

    const isRashiChange = chandraRashiIdx !== prevChandraRashiIdx;
    const isSuryaSankranti = suryaRashiIdx !== prevSuryaRashiIdx;
    const isNakshatraChange = nakshatraIdx !== prevNakshatraIdx;

    prevChandraRashiIdx = chandraRashiIdx;
    prevSuryaRashiIdx = suryaRashiIdx;
    prevNakshatraIdx = nakshatraIdx;

    const tithiNum = panchang.tithiNumber; // 1..30
    const isShukla = panchang.isShuklaPaksha;
    const tithiDayInPaksha = tithiNum <= 15 ? tithiNum : tithiNum - 15;

    const isPurnima = tithiNum === 15;
    const isAmavasya = tithiNum === 30;
    const isEkadashi = tithiNum === 11 || tithiNum === 26;
    const isPradosh = tithiNum === 13 || tithiNum === 28;
    const isChaturthi = tithiNum === 4 || tithiNum === 19;

    const tithiNameEn = isAmavasya
      ? 'Krishna Amavasya'
      : isPurnima
        ? 'Shukla Purnima'
        : `${isShukla ? 'Shukla' : 'Krishna'} ${TITHI_NAMES_15_EN[tithiDayInPaksha - 1] ?? `Tithi ${tithiDayInPaksha}`}`;

    const tithiShortHi = isPurnima
      ? 'पूर्णि'
      : isAmavasya
        ? 'अमा'
        : `${isShukla ? 'शु' : 'कृ'}.${tithiDayInPaksha}`;

    const tithiShortEn = isPurnima
      ? 'Purn'
      : isAmavasya
        ? 'Amav'
        : `${isShukla ? 'S' : 'K'}${tithiDayInPaksha}`;

    let specialTagHi: string | null = null;
    let specialTagEn: string | null = null;
    if (isPurnima) {
      specialTagHi = 'पूर्णिमा';
      specialTagEn = 'Purnima';
    } else if (isAmavasya) {
      specialTagHi = 'अमावस्या';
      specialTagEn = 'Amavasya';
    } else if (isEkadashi) {
      specialTagHi = 'एकादशी';
      specialTagEn = 'Ekadashi';
    } else if (isPradosh) {
      specialTagHi = 'प्रदोष';
      specialTagEn = 'Pradosh';
    } else if (isChaturthi) {
      specialTagHi = tithiNum === 4 ? 'विनायक चतुर्थी' : 'संकष्टी चतुर्थी';
      specialTagEn = tithiNum === 4 ? 'Vinayak Chaturthi' : 'Sankashti Chaturthi';
    } else if (isSuryaSankranti) {
      specialTagHi = `${suryaMeta.hi} संक्रांति`;
      specialTagEn = `${suryaMeta.en} Sankranti`;
    }

    let chandrabalaHouse: number | undefined;
    let isChandrabalaFavorable: boolean | undefined;
    if (typeof natalMoonRashiIdx === 'number') {
      const moon = moonStrength(natalMoonRashiIdx, daySky(panchang));
      chandrabalaHouse = moon.house;
      isChandrabalaFavorable = moon.quality === 'shubh';
    }

    const isSelectedDate = dateKey === selectedKey;
    if (isSelectedDate) selectedDayIndex = i;

    const monthIndex0 = d.getMonth();
    const monthShortEn = MONTHS_SHORT_EN[monthIndex0];
    const monthShortHi = HINDI_MONTHS_GREGORIAN[monthIndex0].slice(0, 3);
    const wd = d.getDay();

    days.push({
      dayIndex: i,
      date: d,
      dateKey,
      dayNum: d.getDate(),
      monthIndex0,
      monthShortEn,
      monthShortHi,
      weekdayHi: HINDI_WEEKDAYS[wd],
      weekdayShortHi: HINDI_WEEKDAYS_SHORT[wd],
      weekdayShortEn: WEEKDAYS_SHORT_EN[wd],
      dateLabelHi: `${d.getDate()} ${HINDI_MONTHS_GREGORIAN[monthIndex0]}`,
      dateLabelEn: `${monthShortEn} ${d.getDate()}`,
      isSelectedDate,
      isToday: dateKey === todayKey,

      tithiNumber: tithiNum,
      tithiDayInPaksha,
      tithiNameHi: tithiLimb?.nameHi ?? `${panchang.pakshaHi} ${tithiDayInPaksha}`,
      tithiNameEn,
      tithiShortHi,
      tithiShortEn,
      pakshaHi: panchang.pakshaHi,
      pakshaEn: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
      isShukla,
      tithiQuality: tithiLimb?.quality ?? 'samanya',
      tithiEndFormatted:
        tithiLimb?.endTimeMinutes !== null && tithiLimb?.endTimeMinutes !== undefined
          ? formatTimeShortHi(tithiLimb.endTimeMinutes)
          : null,
      tithiDeityHi: tithiLimb?.deityHi ?? '',
      tithiGuidanceHi: tithiLimb?.guidanceHi ?? '',
      moonIllumination: panchang.moonIllumination,
      moonPhaseAngle: panchang.moonPhaseAngle,
      isPurnima,
      isAmavasya,
      isEkadashi,
      isPradosh,
      isChaturthi,
      specialTagHi,
      specialTagEn,

      chandraRashiIdx,
      chandraRashiHi: rashiMeta.hi,
      chandraRashiEn: rashiMeta.en,
      chandraRashiShortEn: rashiMeta.shortEn,
      chandraRashiSymbol: rashiMeta.symbol,
      rashiElement: rashiMeta.element,
      rashiElementHi: rashiMeta.elementHi,
      rashiElementEn: rashiMeta.elementEn,
      isRashiChange,
      suryaRashiIdx,
      suryaRashiHi: suryaMeta.hi,
      suryaRashiEn: suryaMeta.en,
      isSuryaSankranti,
      chandrabalaHouse,
      isChandrabalaFavorable,

      nakshatraIdx,
      nakshatraNameHi: nakMeta.hi,
      nakshatraNameEn: nakMeta.en,
      nakshatraShortHi: nakMeta.shortHi,
      nakshatraShortEn: nakMeta.shortEn,
      nakshatraLordHi: nakLimb?.lordHi ?? '',
      nakshatraLordEn: nakMeta.lordEn,
      nakshatraNatureHi: nakLimb?.natureHi ?? '',
      nakshatraQuality: nakLimb?.quality ?? 'samanya',
      nakshatraEndFormatted:
        nakLimb?.endTimeMinutes !== null && nakLimb?.endTimeMinutes !== undefined
          ? formatTimeShortHi(nakLimb.endTimeMinutes)
          : null,
      nakshatraGuidanceHi: nakLimb?.guidanceHi ?? '',
      isNakshatraChange,

      hinduMonthHi: panchang.purnimantaMonthHi,
      yogaNameHi: yogaLimb?.nameHi ?? '',
      yogaQuality: yogaLimb?.quality ?? 'samanya',
      sunriseFormatted: formatTimeShortHi(panchang.sunriseMinutes),
      sunsetFormatted: formatTimeShortHi(panchang.sunsetMinutes),
    });
  }

  // Group contiguous Chandra Rashi spans for clean swimlane visualization
  const rashiSpans: RashiTransitSpan[] = [];
  for (const day of days) {
    const last = rashiSpans[rashiSpans.length - 1];
    if (last && last.rashiIdx === day.chandraRashiIdx) {
      last.endIndex = day.dayIndex;
      last.spanDays += 1;
    } else {
      rashiSpans.push({
        id: `span-${day.dayIndex}-${day.chandraRashiIdx}`,
        rashiIdx: day.chandraRashiIdx,
        rashiHi: day.chandraRashiHi,
        rashiEn: day.chandraRashiEn,
        rashiShortEn: day.chandraRashiShortEn,
        symbol: day.chandraRashiSymbol,
        element: day.rashiElement,
        elementHi: day.rashiElementHi,
        elementEn: day.rashiElementEn,
        startIndex: day.dayIndex,
        endIndex: day.dayIndex,
        spanDays: 1,
        chandrabalaHouse: day.chandrabalaHouse,
        isChandrabalaFavorable: day.isChandrabalaFavorable,
      });
    }
  }

  const startDay = days[0];
  const endDay = days[days.length - 1];

  return {
    windowMode,
    startDate,
    endDate,
    rangeLabelHi: `${startDay.dateLabelHi} – ${endDay.dateLabelHi}`,
    rangeLabelEn: `${startDay.dateLabelEn} – ${endDay.dateLabelEn}, ${endDate.getFullYear()}`,
    days,
    rashiSpans,
    selectedDayIndex,
    purnimaDays: days.filter((d) => d.isPurnima),
    amavasyaDays: days.filter((d) => d.isAmavasya),
    ekadashiDays: days.filter((d) => d.isEkadashi),
    sankrantiDays: days.filter((d) => d.isSuryaSankranti),
    rashiChangeCount: days.filter((d) => d.isRashiChange).length,
    nakshatraChangeCount: days.filter((d) => d.isNakshatraChange).length,
    auspiciousDaysCount: days.filter(
      (d) =>
        (d.tithiQuality === 'ati-shubh' || d.tithiQuality === 'shubh') &&
        (d.nakshatraQuality === 'ati-shubh' || d.nakshatraQuality === 'shubh')
    ).length,
    favorableChandrabalaCount: days.filter((d) => d.isChandrabalaFavorable).length,
    hasNatalMoon: typeof natalMoonRashiIdx === 'number',
    natalMoonRashiHi: natalMoonPlanet?.rashiNameHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildMonthlyCosmicTrend(
  ...args: Parameters<typeof buildMonthlyCosmicTrendCore>
): ReturnType<typeof buildMonthlyCosmicTrendCore> {
  return withPlain(attachMonthlyTrendPlain, buildMonthlyCosmicTrendCore(...args));
}
