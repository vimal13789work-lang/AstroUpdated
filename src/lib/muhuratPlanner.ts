import { isHidden } from '../data/unverifiedFeatures';
import { attachPlannedMuhuratPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import { computeDailyRashifal } from './dailyRashifal';
import { KundaliData, NAKSHATRA_NAMES_HI } from './vedicKundali';
import {
  ActivityCategory,
  calculateVedicPanchang,
  formatTimeShortHi,
  PanchangData,
  TimeWindow,
} from './vedicPanchang';

export type MuhuratDecisionCategory =
  | 'yatra'
  | 'vyapar'
  | 'vidya'
  | 'medical'
  | 'puja';

export interface MuhuratCategorySpec {
  id: MuhuratDecisionCategory;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  mappedActivity: ActivityCategory;
  icon: string;
}

export const MUHURAT_CATEGORY_SPECS: MuhuratCategorySpec[] = [
  {
    id: 'vyapar',
    titleEn: 'Contracts & Finance',
    titleHi: 'व्यापार व अनुबंध',
    subtitleEn: 'Agreements, investments, career decisions',
    subtitleHi: 'समझौते, निवेश, कार्य व व्यापार आरंभ',
    mappedActivity: 'vyapar',
    icon: 'handshake',
  },
  {
    id: 'yatra',
    titleEn: 'Travel & Departure',
    titleHi: 'यात्रा व प्रस्थान',
    subtitleEn: 'Journeys, relocation & Disha Shool check',
    subtitleHi: 'शुभ यात्रा, प्रस्थान व दिशाशूल मिलान',
    mappedActivity: 'yatra',
    icon: 'flight_takeoff',
  },
  {
    id: 'vidya',
    titleEn: 'Study & Launch',
    titleHi: 'अध्ययन व शुभारंभ',
    subtitleEn: 'Learning, product launch, exams & creative starts',
    subtitleHi: 'विद्या, परीक्षा, लेखन व नवीन प्रोजेक्ट',
    mappedActivity: 'vidya',
    icon: 'school',
  },
  {
    id: 'medical',
    titleEn: 'Health & Therapy',
    titleHi: 'स्वास्थ्य व उपचार',
    subtitleEn: 'Consultations, wellness start & recovery plans',
    subtitleHi: 'चिकित्सा परामर्श, औषधि व आरोग्य संकल्प',
    mappedActivity: 'all',
    icon: 'health_and_safety',
  },
  {
    id: 'puja',
    titleEn: 'Puja & Sankalpa',
    titleHi: 'पूजा व जप संकल्प',
    subtitleEn: 'Sacred rituals, initiation, fasting & vows',
    subtitleHi: 'अनुष्ठान, मंत्र दीक्षा, व्रत व देव पूजन',
    mappedActivity: 'puja',
    icon: 'temple_hindu',
  },
];

export interface PlannedMuhuratOption {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  date: Date;
  dateKey: string;
  dayLabelEn: string;
  dayLabelHi: string;
  windowNameHi: string;
  windowNameEn: string;
  startMinutes: number;
  endMinutes: number;
  timeRangeFormatted: string;
  score: number; // 0..100
  chandrabalaFavorable: boolean;
  tarabalaFavorable: boolean;
  isPanchakActive: boolean;
  tithiNameHi: string;
  nakshatraNameHi: string;
  chandraRashiHi: string;
  dishaShoolHi: string;
  reasonsEn: string[];
  reasonsHi: string[];
  city: CityLocation;
}

const PANCHAK_NAKSHATRAS = new Set([
  'धनिष्ठा',
  'शतभिषा',
  'पूर्व भाद्रपद',
  'उत्तर भाद्रपद',
  'रेवती',
]);

const FAVORABLE_TARABALA = new Set([2, 4, 6, 8, 9]);

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function overlapsAshubh(
  win: TimeWindow,
  ashubhList: TimeWindow[]
): boolean {
  return ashubhList.some(
    (a) => win.startMinutes < a.endMinutes && win.endMinutes > a.startMinutes
  );
}

function getWindowEnglishName(win: TimeWindow): string {
  if (win.id.includes('abhijit')) return 'Abhijit Muhurat';
  if (win.id.includes('amrit')) return 'Amrit Kaal';
  if (win.id.includes('brahma')) return 'Brahma Muhurta';
  if (win.nameHi.includes('अमृत')) return 'Amrit Choghadiya';
  if (win.nameHi.includes('शुभ')) return 'Shubh Choghadiya';
  if (win.nameHi.includes('लाभ')) return 'Labh Choghadiya';
  if (win.nameHi.includes('चर')) return 'Char Choghadiya';
  return win.nameHi;
}

function evaluateTarabala(
  natalNakNameHi: string,
  transitNakNameHi: string
): boolean {
  const natalIdx = NAKSHATRA_NAMES_HI.indexOf(natalNakNameHi);
  const transitIdx = NAKSHATRA_NAMES_HI.indexOf(transitNakNameHi);
  if (natalIdx < 0 || transitIdx < 0) return true;
  const dist = ((transitIdx - natalIdx + 27) % 27) + 1;
  const tara = ((dist - 1) % 9) + 1;
  return FAVORABLE_TARABALA.has(tara);
}

function planBestUpcomingMuhuratsCore(params: {
  startDate: Date;
  city: CityLocation;
  kundali: KundaliData;
  category: MuhuratDecisionCategory;
  daysAhead?: number;
}): PlannedMuhuratOption[] {
  const { startDate, city, kundali, category, daysAhead = 7 } = params;
  const natalMoonRashi =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ??
    kundali.lagnaRashiIndex;
  const natalNak = kundali.avakahada.janmaNakshatraHi;
  const spec =
    MUHURAT_CATEGORY_SPECS.find((s) => s.id === category) ??
    MUHURAT_CATEGORY_SPECS[0];

  const candidates: PlannedMuhuratOption[] = [];

  for (let offset = 0; offset < daysAhead; offset++) {
    const d = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + offset,
      12,
      0,
      0,
      0
    );
    const p: PanchangData = calculateVedicPanchang(d, city);
    const tithiLimb = p.limbs.find((l) => l.key === 'tithi');
    const nakLimb = p.limbs.find((l) => l.key === 'nakshatra');
    const rashifal = computeDailyRashifal(p, natalMoonRashi);
    const chandrabalaFavorable =
      rashifal.forecast.toneLevel === 'uttam' ||
      rashifal.forecast.toneLevel === 'shubh';
    const tarabalaFavorable = evaluateTarabala(
      natalNak,
      nakLimb?.nameHi ?? ''
    );
    const isPanchakActive = PANCHAK_NAKSHATRAS.has(nakLimb?.nameHi ?? '');

    const allDayWindows: TimeWindow[] = [
      ...p.shubhMuhurats,
      ...p.dayChoghadiya.filter(
        (w) => w.quality === 'ati-shubh' || w.quality === 'shubh'
      ),
    ];

    for (const win of allDayWindows) {
      if (win.quality === 'ashubh') continue;
      if (overlapsAshubh(win, p.ashubhKaals)) continue;
      // Avoid late night / pre-dawn Brahma Muhurta for general vyapar/yatra unless puja/vidya
      if (
        win.id === 'brahma' &&
        (category === 'vyapar' || category === 'medical')
      ) {
        continue;
      }

      let score = win.quality === 'ati-shubh' ? 58 : 48;
      const reasonsEn: string[] = [];
      const reasonsHi: string[] = [];

      if (win.categories.includes(spec.mappedActivity)) {
        score += 14;
        reasonsEn.push(`Aligned for ${spec.titleEn}`);
        reasonsHi.push(`${spec.titleHi} के अनुकूल`);
      } else if (
        category === 'medical' &&
        (win.nameHi.includes('अमृत') || win.nameHi.includes('अभिजित'))
      ) {
        score += 14;
        reasonsEn.push('Restorative Amrit/Abhijit window');
        reasonsHi.push('आरोग्यवर्धक अमृत/अभिजित योग');
      }

      if (chandrabalaFavorable) {
        score += 14;
        reasonsEn.push('Favorable Chandrabala');
        reasonsHi.push('शुभ चन्द्रबल');
      }
      if (tarabalaFavorable) {
        score += 10;
        reasonsEn.push('Favorable Tarabala');
        reasonsHi.push('अनुकूल ताराबल');
      }
      if (!isPanchakActive) {
        score += 4;
        reasonsEn.push('Panchak-free');
        reasonsHi.push('पंचक-रहित');
      } else {
        score -= 8;
        reasonsEn.push('Panchak caution');
        reasonsHi.push('पंचक सावधानी');
      }

      reasonsEn.push('Clear of Rahu Kaal');
      reasonsHi.push('राहुकाल से मुक्त');

      const clampedScore = Math.max(40, Math.min(99, score));
      const dk = formatDateKey(d);

      candidates.push({
        id: `${dk}-${win.id}-${Math.round(win.startMinutes)}`,
        date: d,
        dateKey: dk,
        dayLabelEn: `${WEEKDAYS_EN[d.getDay()]}, ${d.getDate()} ${MONTHS_EN[d.getMonth()]}`,
        dayLabelHi: `${p.weekdayHi} · ${d.getDate()} ${MONTHS_EN[d.getMonth()]}`,
        windowNameHi: win.nameHi,
        windowNameEn: getWindowEnglishName(win),
        startMinutes: win.startMinutes,
        endMinutes: win.endMinutes,
        timeRangeFormatted: `${formatTimeShortHi(win.startMinutes)} – ${formatTimeShortHi(
          win.endMinutes
        )}`,
        score: clampedScore,
        chandrabalaFavorable,
        tarabalaFavorable,
        isPanchakActive,
        tithiNameHi: tithiLimb?.nameHi ?? '',
        nakshatraNameHi: nakLimb?.nameHi ?? '',
        chandraRashiHi: p.chandraRashiHi,
        dishaShoolHi: p.dishaShoolHi,
        reasonsEn,
        reasonsHi,
        city,
      });
    }
  }

  // Sort by highest auspicious score first, then chronological, keeping distinct top windows
  candidates.sort(
    (a, b) =>
      b.score - a.score ||
      a.date.getTime() - b.date.getTime() ||
      a.startMinutes - b.startMinutes
  );

  // Deduplicate overlapping windows on the exact same day/start
  const picked: PlannedMuhuratOption[] = [];
  const seenKeys = new Set<string>();
  for (const item of candidates) {
    const slotKey = `${item.dateKey}-${Math.round(item.startMinutes / 15)}`;
    if (seenKeys.has(slotKey)) continue;
    seenKeys.add(slotKey);
    picked.push(item);
    if (picked.length >= 6) break;
  }

  return picked;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(baseDate: Date, totalMinutes: number): string {
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    0,
    Math.round(totalMinutes),
    0,
    0
  );
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(
    d.getHours()
  )}${pad2(d.getMinutes())}00`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildMuhuratIcsContent(
  option: PlannedMuhuratOption,
  category: MuhuratDecisionCategory,
  isEn: boolean
): string {
  const dtStart = formatIcsLocalDateTime(option.date, option.startMinutes);
  const dtEnd = formatIcsLocalDateTime(option.date, option.endMinutes);
  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(
    now.getUTCDate()
  )}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(
    now.getUTCSeconds()
  )}Z`;

  const spec =
    MUHURAT_CATEGORY_SPECS.find((s) => s.id === category) ??
    MUHURAT_CATEGORY_SPECS[0];

  const summary = isEn
    ? `${option.windowNameEn} — ${spec.titleEn} (AstroPI Muhurat)`
    : `${option.windowNameHi} — ${spec.titleHi} (AstroPI मुहूर्त)`;

  const description = isEn
    ? `${isHidden('own-scores') ? '' : `Score: ${option.score}% | `}Tithi: ${option.tithiNameHi} | Nakshatra: ${option.nakshatraNameHi} | Moon: ${option.chandraRashiHi} | Factors: ${option.reasonsEn.join(', ')} | Disha Shool: ${option.dishaShoolHi}`
    : `${isHidden('own-scores') ? '' : `शुभता स्कोर: ${option.score}% | `}तिथि: ${option.tithiNameHi} | नक्षत्र: ${option.nakshatraNameHi} | चन्द्र: ${option.chandraRashiHi} | आधार: ${option.reasonsHi.join(', ')} | दिशाशूल: ${option.dishaShoolHi}`;

  const location = isEn
    ? `${option.city.nameEn}, India`
    : `${option.city.nameHi}`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI//Vedic Muhurat Planner//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${option.id}@astropi.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadMuhuratIcs(
  option: PlannedMuhuratOption,
  category: MuhuratDecisionCategory,
  isEn: boolean
): void {
  const ics = buildMuhuratIcsContent(option, category, isEn);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `astropi-muhurat-${category}-${option.dateKey}.ics`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function planBestUpcomingMuhurats(
  ...args: Parameters<typeof planBestUpcomingMuhuratsCore>
): ReturnType<typeof planBestUpcomingMuhuratsCore> {
  return withPlain(attachPlannedMuhuratPlain, planBestUpcomingMuhuratsCore(...args));
}
