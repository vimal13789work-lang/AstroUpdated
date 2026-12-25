import { plainMuhuratEntry, type PlainReading } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  getCustomAyanamsaOffsetDeg,
  getPanchangRuleset,
  getSelectedAyanamsaSystem,
  getSelectedNodeMode,
  getTopocentricMoonEnabled,
} from './jyotishCore';
import { getSelectedAstroEngineTier } from './swissEphManager';
import { idbReadRecord, idbWriteRecord } from './astropiIndexedDb';
import {
  HINDI_MONTHS_GREGORIAN,
  PanchangData,
  TimeWindow,
  calculateVedicPanchang,
  formatDateFullHi,
  formatTimeShortHi,
} from './vedicPanchang';
import { runPanchangBatchOffThread } from './ephemerisWorkerClient';

function getPanchangEngineSignature(): string {
  const rs = getPanchangRuleset();
  return [
    getSelectedAstroEngineTier(),
    getSelectedAyanamsaSystem(),
    getCustomAyanamsaOffsetDeg().toFixed(4),
    getSelectedNodeMode(),
    getTopocentricMoonEnabled() ? 'topo1' : 'topo0',
    rs.monthSystem,
    rs.ekadashiSchool,
    rs.elevationMeters,
  ].join('|');
}

function reviveMuhuratEntryDates(entry: MuhuratDateEntry): MuhuratDateEntry {
  return {
    ...entry,
    date: entry.date instanceof Date ? entry.date : new Date(entry.date),
  };
}

function reviveMonthlyMuhuratData(
  data: MonthlyMuhuratSearchData
): MonthlyMuhuratSearchData {
  const byCategory = {} as Record<MuhuratEventCategoryId, MuhuratDateEntry[]>;
  for (const cat of MUHURAT_EVENT_CATEGORIES) {
    byCategory[cat.id] = (data.byCategory[cat.id] ?? []).map(reviveMuhuratEntryDates);
  }
  return {
    ...data,
    byCategory,
    allEntries: (data.allEntries ?? []).map(reviveMuhuratEntryDates),
  };
}

export type MuhuratEventCategoryId =
  | 'vivah'
  | 'griha-pravesh'
  | 'vahan-sampatti'
  | 'vyapar-arambh'
  | 'namakaran-mundan'
  | 'bhoomi-pujan';

export interface MuhuratEventCategoryMeta {
  id: MuhuratEventCategoryId;
  labelHi: string;
  shortLabelHi: string;
  englishLabel: string;
  subtitleHi: string;
  classicalBasisHi: string;
  searchKeywords: string[];
}

export const MUHURAT_EVENT_CATEGORIES: MuhuratEventCategoryMeta[] = [
  {
    id: 'vivah',
    labelHi: 'विवाह मुहूर्त',
    shortLabelHi: 'विवाह',
    englishLabel: 'Vivah',
    subtitleHi: 'शुभ लग्न, रोहिणी-मृगशिरा-हस्त आदि नक्षत्र व चातुर्मास-खरमास रहित तिथियाँ',
    classicalBasisHi:
      'चातुर्मास (आषाढ़ शुक्ल एकादशी से कार्तिक शुक्ल एकादशी) व खरमास (धनु/मीन संक्रांति) छोड़कर शुद्ध विवाह नक्षत्रों में चयनित।',
    searchKeywords: [
      'vivah',
      'vivaha',
      'marriage',
      'wedding',
      'shadi',
      'shaadi',
      'sagai',
      'engagement',
      'विवाह',
      'शादी',
      'ब्याह',
      'पाणिग्रहण',
      'सगाई',
    ],
  },
  {
    id: 'griha-pravesh',
    labelHi: 'गृह प्रवेश मुहूर्त',
    shortLabelHi: 'गृह प्रवेश',
    englishLabel: 'Griha Pravesh',
    subtitleHi: 'नवीन गृह वास्तु शांति, प्रवेश व समृद्धि हेतु स्थिर-सौम्य नक्षत्र',
    classicalBasisHi:
      'शुक्ल पक्ष, स्थिर/मृदु नक्षत्र (रोहिणी, मृगशिरा, उत्तरा, रेवती, अनुराधा) एवं स्थानीय सूर्योदय-आधारित शुभ चौघड़िया पर आधारित।',
    searchKeywords: [
      'griha pravesh',
      'grih pravesh',
      'grah pravesh',
      'gruha pravesh',
      'housewarming',
      'house warming',
      'home',
      'house',
      'vastu',
      'गृह प्रवेश',
      'ग्रह प्रवेश',
      'नया घर',
      'वास्तु',
      'मकान',
    ],
  },
  {
    id: 'vahan-sampatti',
    labelHi: 'वाहन एवं संपत्ति क्रय',
    shortLabelHi: 'वाहन व संपत्ति',
    englishLabel: 'Vahan & Property',
    subtitleHi: 'नया वाहन, भूमि, भवन या अचल संपत्ति पंजीकरण हेतु शुभ तिथियाँ',
    classicalBasisHi:
      'चर, क्षिप्र एवं स्थिर नक्षत्र (अश्विनी, पुष्य, पुनर्वसु, हस्त, स्वाति, श्रवण, रोहिणी) तथा राहुकाल-मुक्त दिन चौघड़िया।',
    searchKeywords: [
      'vahan',
      'vehicle',
      'car',
      'bike',
      'scooter',
      'property',
      'sampatti',
      'land',
      'flat',
      'plot',
      'registry',
      'purchase',
      'buy',
      'वाहन',
      'गाड़ी',
      'कार',
      'संपत्ति',
      'जमीन',
      'मकान खरीद',
      'क्रय',
      'रजिस्ट्री',
    ],
  },
  {
    id: 'vyapar-arambh',
    labelHi: 'व्यापार व नया कार्य आरंभ',
    shortLabelHi: 'व्यापार आरंभ',
    englishLabel: 'Vyapar / Business',
    subtitleHi: 'दुकान, कार्यालय, स्टार्टअप, निवेश या व्यावसायिक अनुबंध हेतु शुभ दिन',
    classicalBasisHi:
      'लाभ-अमृत चौघड़िया, अभिजित मुहूर्त तथा पुष्य, अश्विनी, हस्त, रेवती व अनुराधा जैसे वृद्धिदायक नक्षत्रों का संगम।',
    searchKeywords: [
      'vyapar',
      'business',
      'shop',
      'office',
      'startup',
      'store',
      'opening',
      'investment',
      'trade',
      'new work',
      'व्यापार',
      'व्यवसाय',
      'दुकान',
      'कार्यालय',
      'नया कार्य',
      'निवेश',
      'उद्घाटन',
    ],
  },
  {
    id: 'namakaran-mundan',
    labelHi: 'नामकरण एवं मुंडन संस्कार',
    shortLabelHi: 'नामकरण / मुंडन',
    englishLabel: 'Namakaran / Mundan',
    subtitleHi: 'शिशु नामकरण, अन्नप्राशन, मुंडन व विद्यारंभ जैसे मांगलिक संस्कार',
    classicalBasisHi:
      'सौम्य वार (सोम, बुध, गुरु, शुक्र), रिक्ता-रहित शुभ तिथियाँ और स्थानीय प्रातःकालीन अमृत-शुभ वेला।',
    searchKeywords: [
      'namakaran',
      'naamkaran',
      'naming',
      'mundan',
      'annaprashan',
      'vidyarambh',
      'baby',
      'child',
      'sanskar',
      'नामकरण',
      'मुंडन',
      'अन्नप्राशन',
      'विद्यारंभ',
      'संस्कार',
      'शिशु',
    ],
  },
  {
    id: 'bhoomi-pujan',
    labelHi: 'भूमि पूजन व नींव निर्माण',
    shortLabelHi: 'भूमि पूजन',
    englishLabel: 'Bhoomi Pujan',
    subtitleHi: 'शिलान्यास, वास्तु पूजन और नवीन निर्माण कार्य आरंभ हेतु शुभ तिथियाँ',
    classicalBasisHi:
      'स्थिर व सौम्य नक्षत्रों तथा स्थानीय सूर्योदय से गणना किए गए अभिजित व शुभ चौघड़िया के अनुसार।',
    searchKeywords: [
      'bhoomi pujan',
      'bhumi pujan',
      'bhoomi poojan',
      'bhumi poojan',
      'shilanyas',
      'foundation',
      'construction',
      'neev',
      'भूमि पूजन',
      'शिलान्यास',
      'नींव',
      'निर्माण',
    ],
  },
];

export type RegionalTraditionId = 'purnimanta' | 'amanta';

export interface RegionalTraditionInfo {
  id: RegionalTraditionId;
  labelHi: string;
  regionNoteHi: string;
}

const AMANTA_STATES = new Set([
  'महाराष्ट्र',
  'गुजरात',
  'कर्नाटक',
  'तमिलनाडु',
  'तेलंगाना',
  'आंध्र प्रदेश',
]);

export function getRegionalPanchangTradition(
  city: CityLocation
): RegionalTraditionInfo {
  if (AMANTA_STATES.has(city.stateHi)) {
    return {
      id: 'amanta',
      labelHi: 'अमान्त पंचांग परंपरा',
      regionNoteHi: `${city.stateHi} क्षेत्र में अमावस्यान्त (अमान्त) चंद्र मास व स्थानीय सूर्योदय के अनुसार मुहूर्त गणना प्रचलित है।`,
    };
  }
  return {
    id: 'purnimanta',
    labelHi: 'पूर्णिमान्त पंचांग परंपरा',
    regionNoteHi: `${city.stateHi} क्षेत्र में पूर्णिमान्त चंद्र मास व स्थानीय सूर्योदय (उदया तिथि) के अनुसार मुहूर्त गणना प्रचलित है।`,
  };
}

export interface MuhuratDateEntry {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  category: MuhuratEventCategoryId;
  date: Date;
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  dayNum: number;
  dateStrHi: string;
  weekdayHi: string;
  regionalMonthHi: string;
  pakshaHi: string;
  tithiNameHi: string;
  nakshatraNameHi: string;
  yogaNameHi: string;
  quality: 'ati-shubh' | 'shubh';
  qualityLabelHi: string;
  score: number; // 0..100
  specialYogaHi: string | null;
  primaryWindowLabelHi: string;
  primaryWindowRangeHi: string;
  secondaryWindowLabelHi: string | null;
  secondaryWindowRangeHi: string | null;
  rahuKaalRangeHi: string;
  sunriseHi: string;
  sunsetHi: string;
  summaryHi: string;
}

export interface MuhuratMonthBucket {
  monthKey: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0..11
  monthLabelHi: string; // e.g. 'नवम्बर 2026'
  shortMonthHi: string; // e.g. 'नवम्बर'
  entries: MuhuratDateEntry[];
  atiShubhCount: number;
  emptyReasonHi: string | null;
}

export interface TwelveMonthMuhuratCalendar {
  city: CityLocation;
  tradition: RegionalTraditionInfo;
  startDate: Date;
  endDate: Date;
  byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]>;
  monthsList: {
    monthKey: string;
    year: number;
    monthIndex: number;
    monthLabelHi: string;
    shortMonthHi: string;
  }[];
}

// ============================================================================
// CLASSICAL MUHURTA CHINTAMANI RULES
// ============================================================================

const VIVAH_NAKSHATRAS = new Set([
  'रोहिणी',
  'मृगशिरा',
  'मघा',
  'उत्तराफाल्गुनी',
  'हस्त',
  'स्वाति',
  'अनुराधा',
  'मूल',
  'उत्तराषाढ़ा',
  'उत्तराभाद्रपद',
  'रेवती',
]);

const GRIHA_PRAVESH_NAKSHATRAS = new Set([
  'रोहिणी',
  'मृगशिरा',
  'पुष्य',
  'उत्तराफाल्गुनी',
  'चित्रा',
  'अनुराधा',
  'उत्तराषाढ़ा',
  'उत्तराभाद्रपद',
  'रेवती',
]);

const VAHAN_SAMPATTI_NAKSHATRAS = new Set([
  'अश्विनी',
  'रोहिणी',
  'मृगशिरा',
  'पुनर्वसु',
  'पुष्य',
  'हस्त',
  'चित्रा',
  'स्वाति',
  'अनुराधा',
  'श्रवण',
  'धनिष्ठा',
  'शतभिषा',
  'रेवती',
]);

const VYAPAR_NAKSHATRAS = new Set([
  'अश्विनी',
  'रोहिणी',
  'पुष्य',
  'उत्तराफाल्गुनी',
  'हस्त',
  'चित्रा',
  'स्वाति',
  'अनुराधा',
  'उत्तराषाढ़ा',
  'श्रवण',
  'धनिष्ठा',
  'उत्तराभाद्रपद',
  'रेवती',
]);

const NAMAKARAN_MUNDAN_NAKSHATRAS = new Set([
  'अश्विनी',
  'रोहिणी',
  'मृगशिरा',
  'पुनर्वसु',
  'पुष्य',
  'उत्तराफाल्गुनी',
  'हस्त',
  'चित्रा',
  'स्वाति',
  'अनुराधा',
  'श्रवण',
  'धनिष्ठा',
  'शतभिषा',
  'उत्तराषाढ़ा',
  'उत्तराभाद्रपद',
  'रेवती',
]);

const BHOOMI_PUJAN_NAKSHATRAS = new Set([
  'रोहिणी',
  'मृगशिरा',
  'उत्तराफाल्गुनी',
  'हस्त',
  'चित्रा',
  'स्वाति',
  'अनुराधा',
  'उत्तराषाढ़ा',
  'श्रवण',
  'धनिष्ठा',
  'शतभिषा',
  'उत्तराभाद्रपद',
  'रेवती',
]);

// Tithi 1..15 within Paksha (15 = Purnima in Shukla, Amavasya in Krishna)
const VIVAH_TITHIS = new Set([2, 3, 5, 7, 8, 10, 11, 12, 13]);
const GRIHA_TITHIS = new Set([2, 3, 5, 7, 10, 11, 12, 13]);
const GENERAL_SHUBH_TITHIS = new Set([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15]);

const AVOID_YOGAS = new Set([
  'विष्कम्भ',
  'अतिगण्ड',
  'शूल',
  'गण्ड',
  'व्याघात',
  'वज्र',
  'व्यतीपात',
  'परिघ',
  'वैधृति',
]);

const SUPER_YOGAS = new Set([
  'सिद्ध',
  'साध्य',
  'शुभ',
  'शुक्ल',
  'ब्रह्म',
  'अमृत',
  'सौभाग्य',
  'प्रीति',
  'आयुष्मान',
  'शोभन',
]);

// Sarvartha Siddhi Yoga weekday -> Nakshatra classical combinations
const SARVARTHA_SIDDHI_BY_WEEKDAY: Record<number, Set<string>> = {
  0: new Set(['हस्त', 'मूल', 'उत्तराफाल्गुनी', 'उत्तराषाढ़ा', 'उत्तराभाद्रपद', 'अश्विनी', 'पुष्य']),
  1: new Set(['श्रवण', 'रोहिणी', 'मृगशिरा', 'पुष्य', 'अनुराधा']),
  2: new Set(['अश्विनी', 'उत्तराभाद्रपद', 'कृत्तिका', 'आश्लेषा']),
  3: new Set(['रोहिणी', 'अनुराधा', 'हस्त', 'कृत्तिका', 'मृगशिरा']),
  4: new Set(['रेवती', 'अनुराधा', 'अश्विनी', 'पुनर्वसु', 'पुष्य']),
  5: new Set(['रेवती', 'अनुराधा', 'अश्विनी', 'पुनर्वसु', 'श्रवण']),
  6: new Set(['श्रवण', 'रोहिणी', 'स्वाति']),
};

function detectSpecialYogaHi(weekdayIndex: number, nakshatraNameHi: string): string | null {
  if (weekdayIndex === 4 && nakshatraNameHi === 'पुष्य') return 'गुरु पुष्य योग';
  if (weekdayIndex === 0 && nakshatraNameHi === 'पुष्य') return 'रवि पुष्य योग';
  if (SARVARTHA_SIDDHI_BY_WEEKDAY[weekdayIndex]?.has(nakshatraNameHi)) {
    return 'सर्वार्थ सिद्धि योग';
  }
  return null;
}

function isKharmas(sunLongitude: number): boolean {
  // Dhanu (240°–270°) or Meena (330°–360°) sidereal solar months
  const rashiIdx = Math.floor(((sunLongitude % 360) + 360) % 360 / 30);
  return rashiIdx === 8 || rashiIdx === 11;
}

function isChaturmas(p: PanchangData): boolean {
  const m = p.purnimantaMonthHi;
  const pakshaTithi = p.tithiNumber <= 15 ? p.tithiNumber : p.tithiNumber - 15;
  if (m === 'श्रावण' || m === 'भाद्रपद' || m === 'आश्विन') return true;
  if (m === 'आषाढ़' && p.isShuklaPaksha && pakshaTithi >= 11) return true;
  if (m === 'कार्तिक' && (!p.isShuklaPaksha || pakshaTithi < 11)) return true;
  return false;
}

function windowsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

function formatRange(startMin: number, endMin: number): string {
  return `${formatTimeShortHi(startMin)} – ${formatTimeShortHi(endMin)}`;
}

/**
 * Selects the best region-specific auspicious daytime/evening Muhurat window
 * strictly avoiding the city's local Rahu Kaal!
 */
function pickRegionalMuhuratWindows(
  p: PanchangData,
  category: MuhuratEventCategoryId
): {
  primaryLabel: string;
  primaryRange: string;
  secondaryLabel: string | null;
  secondaryRange: string | null;
  rahuKaalRange: string;
} {
  const rahu = p.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const rahuStart = rahu?.startMinutes ?? -1;
  const rahuEnd = rahu?.endMinutes ?? -1;
  const rahuKaalRange = rahu
    ? formatRange(rahu.startMinutes, rahu.endMinutes)
    : 'उपलब्ध नहीं';

  const abhijit = p.shubhMuhurats.find((w) => w.id === 'abhijit');
  const godhuli = p.shubhMuhurats.find((w) => w.id === 'godhuli');
  const amrit = p.shubhMuhurats.find((w) => w.id === 'amrit-kaal');

  const isCleanOfRahu = (w: TimeWindow) =>
    rahuStart < 0 || !windowsOverlap(w.startMinutes, w.endMinutes, rahuStart, rahuEnd);

  const cleanDayChoghadiya = p.dayChoghadiya.filter(
    (c) => (c.quality === 'ati-shubh' || c.quality === 'shubh') && isCleanOfRahu(c)
  );
  const cleanNightChoghadiya = p.nightChoghadiya.filter(
    (c) =>
      (c.quality === 'ati-shubh' || c.quality === 'shubh') &&
      c.startMinutes < 1410 // Before 11:30 PM for practical ceremonies
  );

  // Category-specific local window prioritization
  if (category === 'vivah') {
    const eveningChoice = cleanNightChoghadiya[0] ?? godhuli ?? cleanDayChoghadiya[0];
    const dayChoice =
      abhijit && isCleanOfRahu(abhijit) ? abhijit : cleanDayChoghadiya[0] ?? null;

    return {
      primaryLabel: eveningChoice
        ? `${eveningChoice.nameHi} (गोधूलि/रात्रि लग्न)`
        : 'शुभ विवाह वेला',
      primaryRange: eveningChoice
        ? formatRange(eveningChoice.startMinutes, eveningChoice.endMinutes)
        : formatRange(p.sunsetMinutes - 12, p.sunsetMinutes + 108),
      secondaryLabel: dayChoice ? dayChoice.nameHi : null,
      secondaryRange: dayChoice
        ? formatRange(dayChoice.startMinutes, dayChoice.endMinutes)
        : null,
      rahuKaalRange,
    };
  }

  // Morning-preferred events: Griha Pravesh, Namakaran/Mundan, Bhoomi Pujan
  if (
    category === 'griha-pravesh' ||
    category === 'namakaran-mundan' ||
    category === 'bhoomi-pujan'
  ) {
    const morningChoice =
      cleanDayChoghadiya.find((c) => c.startMinutes < p.solarNoonMinutes) ??
      cleanDayChoghadiya[0];
    const secondChoice =
      abhijit && isCleanOfRahu(abhijit)
        ? abhijit
        : amrit && isCleanOfRahu(amrit)
        ? amrit
        : cleanDayChoghadiya[1] ?? null;

    return {
      primaryLabel: morningChoice
        ? `प्रातः ${morningChoice.nameHi}`
        : 'प्रातः शुभ वेला',
      primaryRange: morningChoice
        ? formatRange(morningChoice.startMinutes, morningChoice.endMinutes)
        : formatRange(p.sunriseMinutes + 24, p.sunriseMinutes + 135),
      secondaryLabel:
        secondChoice && secondChoice.id !== morningChoice?.id
          ? secondChoice.nameHi
          : null,
      secondaryRange:
        secondChoice && secondChoice.id !== morningChoice?.id
          ? formatRange(secondChoice.startMinutes, secondChoice.endMinutes)
          : null,
      rahuKaalRange,
    };
  }

  // Daytime business / vehicle / property purchase
  const bestDay =
    cleanDayChoghadiya.find((c) => c.quality === 'ati-shubh') ??
    cleanDayChoghadiya[0];
  const abhijitClean = abhijit && isCleanOfRahu(abhijit) ? abhijit : null;

  return {
    primaryLabel: bestDay ? bestDay.nameHi : 'शुभ कार्य वेला',
    primaryRange: bestDay
      ? formatRange(bestDay.startMinutes, bestDay.endMinutes)
      : formatRange(p.solarNoonMinutes - 24, p.solarNoonMinutes + 24),
    secondaryLabel:
      abhijitClean && abhijitClean.id !== bestDay?.id
        ? abhijitClean.nameHi
        : amrit && isCleanOfRahu(amrit)
        ? amrit.nameHi
        : null,
    secondaryRange:
      abhijitClean && abhijitClean.id !== bestDay?.id
        ? formatRange(abhijitClean.startMinutes, abhijitClean.endMinutes)
        : amrit && isCleanOfRahu(amrit)
        ? formatRange(amrit.startMinutes, amrit.endMinutes)
        : null,
    rahuKaalRange,
  };
}

function evaluateCategoryForDay(
  ...args: Parameters<typeof evaluateCategoryForDayCore>
): MuhuratDateEntry | null {
  const entry = evaluateCategoryForDayCore(...args);
  if (entry) entry.plain = plainMuhuratEntry(entry);
  return entry;
}

function evaluateCategoryForDayCore(
  p: PanchangData,
  category: MuhuratEventCategoryId,
  tradition: RegionalTraditionInfo,
  dateKey: string,
  monthKey: string
): MuhuratDateEntry | null {
  const tithiLimb = p.limbs[0];
  const nakLimb = p.limbs[2];
  const yogaLimb = p.limbs[3];
  const nakName = nakLimb.nameHi;
  const yogaName = yogaLimb.nameHi;
  const weekday = p.weekdayIndex;
  const isAmavasya = p.tithiNumber === 30;
  const pakshaTithi = p.tithiNumber <= 15 ? p.tithiNumber : p.tithiNumber - 15;

  if (isAmavasya) return null;
  if (AVOID_YOGAS.has(yogaName)) return null;

  const kharmas = isKharmas(p.sunLongitude);
  const chaturmas = isChaturmas(p);
  const specialYoga = detectSpecialYogaHi(weekday, nakName);

  let eligible = false;
  let score = 68;
  let summaryHi = '';

  if (category === 'vivah') {
    if (kharmas || chaturmas) return null;
    const goodWeekday = weekday === 0 || weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5;
    if (!goodWeekday) return null;
    if (!VIVAH_TITHIS.has(pakshaTithi)) return null;
    if (!VIVAH_NAKSHATRAS.has(nakName)) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 8;
    if (weekday === 4 || weekday === 5 || weekday === 1) score += 6;
    if (nakName === 'रोहिणी' || nakName === 'मृगशिरा' || nakName === 'उत्तराफाल्गुनी' || nakName === 'रेवती') {
      score += 6;
    }
    summaryHi = `${nakName} नक्षत्र व ${tithiLimb.nameHi} में विवाह एवं पाणिग्रहण संस्कार हेतु श्रेष्ठ संयोग।`;
  } else if (category === 'griha-pravesh') {
    if (kharmas || chaturmas) return null;
    const goodWeekday = weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5 || weekday === 6;
    if (!goodWeekday) return null;
    if (!GRIHA_TITHIS.has(pakshaTithi)) return null;
    if (!GRIHA_PRAVESH_NAKSHATRAS.has(nakName)) return null;
    if (!p.isShuklaPaksha && pakshaTithi > 10) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 10;
    if (nakName === 'रोहिणी' || nakName === 'मृगशिरा' || nakName === 'पुष्य' || nakName === 'रेवती') {
      score += 8;
    }
    summaryHi = `स्थिर-सौम्य ${nakName} नक्षत्र में वास्तु पूजन व नवीन गृह प्रवेश हेतु अत्यंत मंगलकारी तिथि।`;
  } else if (category === 'vahan-sampatti') {
    const goodWeekday = weekday === 0 || weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5;
    if (!goodWeekday) return null;
    if (!GENERAL_SHUBH_TITHIS.has(pakshaTithi)) return null;
    if (!VAHAN_SAMPATTI_NAKSHATRAS.has(nakName)) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 7;
    if (nakName === 'पुष्य' || nakName === 'अश्विनी' || nakName === 'रोहिणी' || nakName === 'हस्त') {
      score += 8;
    }
    summaryHi = `${nakName} नक्षत्र में नवीन वाहन, भूमि या अचल संपत्ति क्रय-पंजीकरण हेतु उत्तम दिन।`;
  } else if (category === 'vyapar-arambh') {
    const goodWeekday = weekday === 0 || weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5;
    if (!goodWeekday) return null;
    if (!GENERAL_SHUBH_TITHIS.has(pakshaTithi)) return null;
    if (!VYAPAR_NAKSHATRAS.has(nakName)) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 6;
    if (weekday === 3 || weekday === 4 || weekday === 5) score += 6;
    if (nakName === 'पुष्य' || nakName === 'अश्विनी' || nakName === 'हस्त' || nakName === 'रेवती') {
      score += 7;
    }
    summaryHi = `${p.weekdayHi} व ${nakName} नक्षत्र का संयोग नवीन व्यवसाय, प्रतिष्ठान व निवेश प्रारंभ हेतु लाभदायक।`;
  } else if (category === 'namakaran-mundan') {
    if (kharmas) return null;
    const goodWeekday = weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5;
    if (!goodWeekday) return null;
    if (!GRIHA_TITHIS.has(pakshaTithi)) return null;
    if (!NAMAKARAN_MUNDAN_NAKSHATRAS.has(nakName)) return null;
    if (!p.isShuklaPaksha && pakshaTithi > 8) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 8;
    if (weekday === 4 || weekday === 1) score += 6;
    summaryHi = `${nakName} नक्षत्र एवं सौम्य ${p.weekdayHi} को नामकरण, अन्नप्राशन व मुंडन संस्कार हेतु शुभ।`;
  } else if (category === 'bhoomi-pujan') {
    if (kharmas) return null;
    const goodWeekday = weekday === 1 || weekday === 3 || weekday === 4 || weekday === 5 || weekday === 6;
    if (!goodWeekday) return null;
    if (!GRIHA_TITHIS.has(pakshaTithi)) return null;
    if (!BHOOMI_PUJAN_NAKSHATRAS.has(nakName)) return null;

    eligible = true;
    if (p.isShuklaPaksha) score += 7;
    if (nakName === 'रोहिणी' || nakName === 'उत्तराफाल्गुनी' || nakName === 'उत्तराषाढ़ा' || nakName === 'उत्तराभाद्रपद') {
      score += 8;
    }
    summaryHi = `${nakName} नक्षत्र में शिलान्यास, नींव खुदाई व निर्माण आरंभ हेतु स्थायित्व प्रदान करने वाला मुहूर्त।`;
  }

  if (!eligible) return null;

  if (SUPER_YOGAS.has(yogaName)) score += 7;
  if (specialYoga) score += 10;
  score = Math.min(99, score);

  // Filter out lower-scoring ordinary days on non-restricted categories so each month has curated, genuine highlights
  const minThreshold =
    category === 'vivah' || category === 'griha-pravesh' ? 72 : 76;
  if (score < minThreshold) return null;

  const quality: 'ati-shubh' | 'shubh' = score >= 84 || Boolean(specialYoga) ? 'ati-shubh' : 'shubh';
  const windows = pickRegionalMuhuratWindows(p, category);
  const regionalMonthHi =
    tradition.id === 'amanta' ? p.amantaMonthHi : p.purnimantaMonthHi;

  return {
    id: `${category}-${dateKey}`,
    category,
    date: new Date(p.date.getFullYear(), p.date.getMonth(), p.date.getDate()),
    dateKey,
    monthKey,
    dayNum: p.date.getDate(),
    dateStrHi: formatDateFullHi(p.date),
    weekdayHi: p.weekdayHi,
    regionalMonthHi,
    pakshaHi: p.pakshaHi,
    tithiNameHi: tithiLimb.nameHi,
    nakshatraNameHi: nakName,
    yogaNameHi: yogaName,
    quality,
    qualityLabelHi: quality === 'ati-shubh' ? 'अति शुभ' : 'शुभ',
    score,
    specialYogaHi: specialYoga,
    primaryWindowLabelHi: windows.primaryLabel,
    primaryWindowRangeHi: windows.primaryRange,
    secondaryWindowLabelHi: windows.secondaryLabel,
    secondaryWindowRangeHi: windows.secondaryRange,
    rahuKaalRangeHi: windows.rahuKaalRange,
    sunriseHi: formatTimeShortHi(p.sunriseMinutes),
    sunsetHi: formatTimeShortHi(p.sunsetMinutes),
    summaryHi,
  };
}

// Module-level cache keyed by startDate + cityId so switching tabs/categories is instant
const calendarCache = new Map<string, TwelveMonthMuhuratCalendar>();

export function buildTwelveMonthMuhuratCalendar(
  startDateInput: Date,
  city: CityLocation
): TwelveMonthMuhuratCalendar {
  const startDate = new Date(
    startDateInput.getFullYear(),
    startDateInput.getMonth(),
    startDateInput.getDate()
  );
  const startKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(startDate.getDate()).padStart(2, '0')}`;
  const cacheKey = `${startKey}::${city.id}`;
  const cached = calendarCache.get(cacheKey);
  if (cached) return cached;

  const tradition = getRegionalPanchangTradition(city);
  const byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]> = {
    vivah: [],
    'griha-pravesh': [],
    'vahan-sampatti': [],
    'vyapar-arambh': [],
    'namakaran-mundan': [],
    'bhoomi-pujan': [],
  };

  // Build exactly 12 consecutive calendar months starting from startDate's month
  const monthsList: TwelveMonthMuhuratCalendar['monthsList'] = [];
  for (let mOff = 0; mOff < 12; mOff++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth() + mOff, 1);
    const y = d.getFullYear();
    const mIdx = d.getMonth();
    const monthKey = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
    const shortMonthHi = HINDI_MONTHS_GREGORIAN[mIdx];
    monthsList.push({
      monthKey,
      year: y,
      monthIndex: mIdx,
      monthLabelHi: `${shortMonthHi} ${y}`,
      shortMonthHi,
    });
  }

  const allowedMonthKeys = new Set(monthsList.map((m) => m.monthKey));
  const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 12, 0);

  const categoryIds = MUHURAT_EVENT_CATEGORIES.map((c) => c.id);

  // Iterate from startDate through endDate (up to 365 days)
  const cursor = new Date(startDate.getTime());
  while (cursor <= endDate) {
    const y = cursor.getFullYear();
    const mIdx = cursor.getMonth();
    const day = cursor.getDate();
    const monthKey = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
    if (allowedMonthKeys.has(monthKey)) {
      const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
      const panchang = calculateVedicPanchang(cursor, city);

      for (const catId of categoryIds) {
        const entry = evaluateCategoryForDay(
          panchang,
          catId,
          tradition,
          dateKey,
          monthKey
        );
        if (entry) {
          byCategory[catId].push(entry);
        }
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const result: TwelveMonthMuhuratCalendar = {
    city,
    tradition,
    startDate,
    endDate,
    byCategory,
    monthsList,
  };

  // Cap cache size to 8 recent cities/dates
  if (calendarCache.size >= 8) {
    const oldestKey = calendarCache.keys().next().value;
    if (oldestKey) calendarCache.delete(oldestKey);
  }
  calendarCache.set(cacheKey, result);
  return result;
}

export async function buildTwelveMonthMuhuratCalendarAsync(
  startDateInput: Date,
  city: CityLocation
): Promise<TwelveMonthMuhuratCalendar> {
  const startDate = new Date(
    startDateInput.getFullYear(),
    startDateInput.getMonth(),
    startDateInput.getDate()
  );
  const startKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(startDate.getDate()).padStart(2, '0')}`;
  const sig = getPanchangEngineSignature();
  const cacheKey = `${startKey}::${city.id}::${sig}`;
  const cached = calendarCache.get(cacheKey);
  if (cached) return cached;

  const idbCalendarKey = `cal12::${cacheKey}`;
  const idbHit = await idbReadRecord<TwelveMonthMuhuratCalendar>('panchang_tables', idbCalendarKey);
  if (idbHit && idbHit.byCategory) {
    const revivedByCat = {} as Record<MuhuratEventCategoryId, MuhuratDateEntry[]>;
    for (const cat of MUHURAT_EVENT_CATEGORIES) {
      revivedByCat[cat.id] = (idbHit.byCategory[cat.id] ?? []).map(reviveMuhuratEntryDates);
    }
    const revived: TwelveMonthMuhuratCalendar = {
      ...idbHit,
      startDate: new Date(idbHit.startDate),
      endDate: new Date(idbHit.endDate),
      byCategory: revivedByCat,
    };
    calendarCache.set(cacheKey, revived);
    return revived;
  }

  const tradition = getRegionalPanchangTradition(city);
  const byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]> = {
    vivah: [],
    'griha-pravesh': [],
    'vahan-sampatti': [],
    'vyapar-arambh': [],
    'namakaran-mundan': [],
    'bhoomi-pujan': [],
  };

  const monthsList: TwelveMonthMuhuratCalendar['monthsList'] = [];
  for (let mOff = 0; mOff < 12; mOff++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth() + mOff, 1);
    const y = d.getFullYear();
    const mIdx = d.getMonth();
    const monthKey = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
    const shortMonthHi = HINDI_MONTHS_GREGORIAN[mIdx];
    monthsList.push({
      monthKey,
      year: y,
      monthIndex: mIdx,
      monthLabelHi: `${shortMonthHi} ${y}`,
      shortMonthHi,
    });
  }

  const allowedMonthKeys = new Set(monthsList.map((m) => m.monthKey));
  const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 12, 0);
  const categoryIds = MUHURAT_EVENT_CATEGORIES.map((c) => c.id);

  const dayMetaList: { date: Date; dateKey: string; monthKey: string }[] = [];
  const cursor = new Date(startDate.getTime());
  while (cursor <= endDate) {
    const y = cursor.getFullYear();
    const mIdx = cursor.getMonth();
    const day = cursor.getDate();
    const monthKey = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
    if (allowedMonthKeys.has(monthKey)) {
      dayMetaList.push({
        date: new Date(cursor.getTime()),
        dateKey: `${monthKey}-${String(day).padStart(2, '0')}`,
        monthKey,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const panchangs = await runPanchangBatchOffThread(
    dayMetaList.map((d) => d.date),
    city
  );

  for (let i = 0; i < dayMetaList.length; i++) {
    const panchang = panchangs[i];
    const meta = dayMetaList[i];
    for (const catId of categoryIds) {
      const entry = evaluateCategoryForDay(
        panchang,
        catId,
        tradition,
        meta.dateKey,
        meta.monthKey
      );
      if (entry) {
        byCategory[catId].push(entry);
      }
    }
  }

  const result: TwelveMonthMuhuratCalendar = {
    city,
    tradition,
    startDate,
    endDate,
    byCategory,
    monthsList,
  };

  if (calendarCache.size >= 8) {
    const oldestKey = calendarCache.keys().next().value;
    if (oldestKey) calendarCache.delete(oldestKey);
  }
  calendarCache.set(cacheKey, result);
  void idbWriteRecord('panchang_tables', idbCalendarKey, result);
  return result;
}

export function groupMuhuratsByMonth(
  calendar: TwelveMonthMuhuratCalendar,
  category: MuhuratEventCategoryId,
  onlyAtiShubh: boolean
): MuhuratMonthBucket[] {
  const allEntries = calendar.byCategory[category] ?? [];
  const filtered = onlyAtiShubh
    ? allEntries.filter((e) => e.quality === 'ati-shubh')
    : allEntries;

  const mapByMonth = new Map<string, MuhuratDateEntry[]>();
  for (const e of filtered) {
    const arr = mapByMonth.get(e.monthKey) ?? [];
    arr.push(e);
    mapByMonth.set(e.monthKey, arr);
  }

  return calendar.monthsList.map((m) => {
    const entries = mapByMonth.get(m.monthKey) ?? [];
    const atiShubhCount = entries.filter((e) => e.quality === 'ati-shubh').length;

    let emptyReasonHi: string | null = null;
    if (entries.length === 0) {
      emptyReasonHi = getMonthlyEmptyReasonHi(category, m.monthIndex, onlyAtiShubh);
    }

    return {
      ...m,
      entries,
      atiShubhCount,
      emptyReasonHi,
    };
  });
}

export function getMonthlyEmptyReasonHi(
  category: MuhuratEventCategoryId,
  monthIndex: number,
  onlyAtiShubh: boolean
): string {
  if (category === 'vivah' || category === 'griha-pravesh') {
    if (monthIndex >= 6 && monthIndex <= 9) {
      return 'चातुर्मास अवधि होने के कारण शास्त्रीय परंपरा अनुसार इस माह में विवाह / गृह प्रवेश के शुभ मुहूर्त नहीं रहते।';
    }
    if (monthIndex === 11 || monthIndex === 2) {
      return 'खरमास (धनु/मीन संक्रांति) अथवा शुद्ध नक्षत्र अभाव के कारण इस माह में सीमित/शून्य मुहूर्त हैं।';
    }
    return onlyAtiShubh
      ? 'इस माह में "अति शुभ" श्रेणी का मुहूर्त नहीं है — "सभी शुभ" विकल्प चुनकर अन्य तिथियाँ देखें।'
      : 'इस माह में इस संस्कार हेतु शुद्ध नक्षत्र-तिथि संयोग उपलब्ध नहीं है।';
  }
  return onlyAtiShubh
    ? 'इस माह में "अति शुभ" श्रेणी की तिथि नहीं है — सभी शुभ मुहूर्त देखने हेतु फ़िल्टर बदलें।'
    : 'इस माह में इस श्रेणी हेतु प्रमुख मुहूर्त नहीं मिला।';
}

// ============================================================================
// SINGLE-MONTH MUHURAT SEARCH DATA & BILINGUAL QUERY ENGINE
// ============================================================================

export interface MonthlyMuhuratSearchData {
  year: number;
  monthIndex: number; // 0..11
  monthKey: string; // YYYY-MM
  monthLabelHi: string; // e.g. 'नवम्बर 2026'
  shortMonthHi: string;
  city: CityLocation;
  tradition: RegionalTraditionInfo;
  byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]>;
  allEntries: MuhuratDateEntry[];
}

const singleMonthCache = new Map<string, MonthlyMuhuratSearchData>();

export function buildMonthlyMuhuratSearchData(
  year: number,
  monthIndex: number,
  city: CityLocation
): MonthlyMuhuratSearchData {
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const sig = getPanchangEngineSignature();
  const cacheKey = `${monthKey}::${city.id}::${sig}`;
  const cached = singleMonthCache.get(cacheKey);
  if (cached) return cached;

  const tradition = getRegionalPanchangTradition(city);
  const byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]> = {
    vivah: [],
    'griha-pravesh': [],
    'vahan-sampatti': [],
    'vyapar-arambh': [],
    'namakaran-mundan': [],
    'bhoomi-pujan': [],
  };

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const categoryIds = MUHURAT_EVENT_CATEGORIES.map((c) => c.id);
  const allEntries: MuhuratDateEntry[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const cursor = new Date(year, monthIndex, day);
    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
    const panchang = calculateVedicPanchang(cursor, city);

    for (const catId of categoryIds) {
      const entry = evaluateCategoryForDay(
        panchang,
        catId,
        tradition,
        dateKey,
        monthKey
      );
      if (entry) {
        byCategory[catId].push(entry);
        allEntries.push(entry);
      }
    }
  }

  const shortMonthHi = HINDI_MONTHS_GREGORIAN[monthIndex] ?? '';
  const result: MonthlyMuhuratSearchData = {
    year,
    monthIndex,
    monthKey,
    monthLabelHi: `${shortMonthHi} ${year}`,
    shortMonthHi,
    city,
    tradition,
    byCategory,
    allEntries,
  };

  if (singleMonthCache.size >= 16) {
    const oldestKey = singleMonthCache.keys().next().value;
    if (oldestKey) singleMonthCache.delete(oldestKey);
  }
  singleMonthCache.set(cacheKey, result);
  return result;
}

export async function buildMonthlyMuhuratSearchDataAsync(
  year: number,
  monthIndex: number,
  city: CityLocation
): Promise<MonthlyMuhuratSearchData> {
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const sig = getPanchangEngineSignature();
  const cacheKey = `${monthKey}::${city.id}::${sig}`;
  const cached = singleMonthCache.get(cacheKey);
  if (cached) return cached;

  const idbMonthKey = `m1::${cacheKey}`;
  const idbHit = await idbReadRecord<MonthlyMuhuratSearchData>('panchang_tables', idbMonthKey);
  if (idbHit && idbHit.byCategory) {
    const revived = reviveMonthlyMuhuratData(idbHit);
    singleMonthCache.set(cacheKey, revived);
    return revived;
  }

  const tradition = getRegionalPanchangTradition(city);
  const byCategory: Record<MuhuratEventCategoryId, MuhuratDateEntry[]> = {
    vivah: [],
    'griha-pravesh': [],
    'vahan-sampatti': [],
    'vyapar-arambh': [],
    'namakaran-mundan': [],
    'bhoomi-pujan': [],
  };

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const categoryIds = MUHURAT_EVENT_CATEGORIES.map((c) => c.id);
  const allEntries: MuhuratDateEntry[] = [];
  const dates: Date[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    dates.push(new Date(year, monthIndex, day));
  }

  const panchangs = await runPanchangBatchOffThread(dates, city, {
    channelKey: `muhurat-month-${monthKey}`,
  });
  for (let dayIdx = 0; dayIdx < dates.length; dayIdx++) {
    const day = dayIdx + 1;
    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
    const panchang = panchangs[dayIdx];
    for (const catId of categoryIds) {
      const entry = evaluateCategoryForDay(
        panchang,
        catId,
        tradition,
        dateKey,
        monthKey
      );
      if (entry) {
        byCategory[catId].push(entry);
        allEntries.push(entry);
      }
    }
  }

  const shortMonthHi = HINDI_MONTHS_GREGORIAN[monthIndex] ?? '';
  const result: MonthlyMuhuratSearchData = {
    year,
    monthIndex,
    monthKey,
    monthLabelHi: `${shortMonthHi} ${year}`,
    shortMonthHi,
    city,
    tradition,
    byCategory,
    allEntries,
  };

  if (singleMonthCache.size >= 16) {
    const oldestKey = singleMonthCache.keys().next().value;
    if (oldestKey) singleMonthCache.delete(oldestKey);
  }
  singleMonthCache.set(cacheKey, result);
  void idbWriteRecord('panchang_tables', idbMonthKey, result);
  return result;
}

const prefetchedTokens = new Set<string>();

/**
 * Silently prefetches the upcoming 3 months of Panchang/Muhurat lookup tables
 * into IndexedDB when the browser main thread is idle.
 */
export function scheduleIdlePanchangPrefetch(
  anchorDate: Date,
  city: CityLocation,
  monthsAhead = 3
): void {
  if (typeof window === 'undefined') return;
  const sig = getPanchangEngineSignature();
  const baseToken = `${anchorDate.getFullYear()}-${anchorDate.getMonth()}::${city.id}::${sig}`;
  if (prefetchedTokens.has(baseToken)) return;
  prefetchedTokens.add(baseToken);
  if (prefetchedTokens.size > 12) {
    const first = prefetchedTokens.values().next().value;
    if (first) prefetchedTokens.delete(first);
  }

  const runPrefetch = async () => {
    for (let offset = 0; offset < monthsAhead; offset++) {
      const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + offset, 1);
      try {
        await buildMonthlyMuhuratSearchDataAsync(d.getFullYear(), d.getMonth(), city);
      } catch {
        // Ignore superseded/aborted prefetch
      }
    }
  };

  const ric = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  }).requestIdleCallback;
  if (typeof ric === 'function') {
    ric(() => void runPrefetch(), { timeout: 2500 });
  } else {
    window.setTimeout(() => void runPrefetch(), 900);
  }
}

const ENGLISH_NAKSHATRA_ALIASES: Record<string, string> = {
  'अश्विनी': 'ashwini aswini',
  'रोहिणी': 'rohini',
  'मृगशिरा': 'mrigashira mrigashirsha mrigshira',
  'पुनर्वसु': 'punarvasu',
  'पुष्य': 'pushya pushyam',
  'मघा': 'magha',
  'उत्तराफाल्गुनी': 'uttaraphalguni uttara phalguni',
  'हस्त': 'hasta hastha',
  'चित्रा': 'chitra',
  'स्वाति': 'swati svati',
  'अनुराधा': 'anuradha',
  'मूल': 'mula moola',
  'उत्तराषाढ़ा': 'uttarashadha uttara ashadha',
  'श्रवण': 'shravana sravana',
  'धनिष्ठा': 'dhanishta dhanishtha',
  'शतभिषा': 'shatabhisha satabhisha',
  'उत्तराभाद्रपद': 'uttarabhadrapada uttara bhadrapada',
  'रेवती': 'revati',
};

const ENGLISH_WEEKDAY_ALIASES: Record<string, string> = {
  'रविवार': 'sunday raviwar',
  'सोमवार': 'monday somwar',
  'मंगलवार': 'tuesday mangalwar',
  'बुधवार': 'wednesday budhwar',
  'गुरुवार': 'thursday guruwar brihaspatiwar',
  'शुक्रवार': 'friday shukrawar',
  'शनिवार': 'saturday shaniwar',
};

export interface MonthlyMuhuratSearchResult {
  entries: MuhuratDateEntry[];
  matchedCategoryIds: MuhuratEventCategoryId[];
}

export function searchMonthlyMuhurats(
  monthData: MonthlyMuhuratSearchData,
  query: string,
  selectedCategory: MuhuratEventCategoryId | 'all',
  onlyAtiShubh: boolean
): MonthlyMuhuratSearchResult {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);

  // Detect which categories match the typed query (useful for helpful empty-state reasons)
  const matchedCategoryIds: MuhuratEventCategoryId[] = [];
  if (selectedCategory !== 'all') {
    matchedCategoryIds.push(selectedCategory);
  } else if (tokens.length > 0) {
    for (const cat of MUHURAT_EVENT_CATEGORIES) {
      const catHaystack = [
        cat.labelHi,
        cat.shortLabelHi,
        cat.englishLabel,
        cat.subtitleHi,
        ...cat.searchKeywords,
      ]
        .join(' ')
        .toLowerCase();
      if (tokens.every((t) => catHaystack.includes(t))) {
        matchedCategoryIds.push(cat.id);
      }
    }
  }

  const categoryMetaMap = new Map<MuhuratEventCategoryId, MuhuratEventCategoryMeta>(
    MUHURAT_EVENT_CATEGORIES.map((c) => [c.id, c])
  );

  const pool =
    selectedCategory === 'all'
      ? monthData.allEntries
      : monthData.byCategory[selectedCategory] ?? [];

  const filtered = pool.filter((entry) => {
    if (onlyAtiShubh && entry.quality !== 'ati-shubh') return false;
    if (tokens.length === 0) return true;

    const cat = categoryMetaMap.get(entry.category);
    const nakAlias = ENGLISH_NAKSHATRA_ALIASES[entry.nakshatraNameHi] ?? '';
    const dayAlias = ENGLISH_WEEKDAY_ALIASES[entry.weekdayHi] ?? '';
    const yogaAlias =
      entry.specialYogaHi === 'सर्वार्थ सिद्धि योग'
        ? 'sarvartha siddhi sarvarth'
        : entry.specialYogaHi === 'गुरु पुष्य योग'
        ? 'guru pushya'
        : entry.specialYogaHi === 'रवि पुष्य योग'
        ? 'ravi pushya'
        : '';
    const qualityAlias =
      entry.quality === 'ati-shubh' ? 'ati shubh best auspicious' : 'shubh auspicious';

    const haystack = [
      cat?.labelHi ?? '',
      cat?.shortLabelHi ?? '',
      cat?.englishLabel ?? '',
      cat?.subtitleHi ?? '',
      ...(cat?.searchKeywords ?? []),
      entry.dateStrHi,
      String(entry.dayNum),
      entry.weekdayHi,
      dayAlias,
      entry.regionalMonthHi,
      entry.pakshaHi,
      entry.tithiNameHi,
      entry.nakshatraNameHi,
      nakAlias,
      entry.yogaNameHi,
      entry.specialYogaHi ?? '',
      yogaAlias,
      entry.qualityLabelHi,
      qualityAlias,
      entry.primaryWindowLabelHi,
      entry.summaryHi,
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });

  // Sort chronologically by day, then higher score first on the same day
  const sorted = [...filtered].sort((a, b) => {
    if (a.dayNum !== b.dayNum) return a.dayNum - b.dayNum;
    return b.score - a.score;
  });

  return {
    entries: sorted,
    matchedCategoryIds,
  };
}

