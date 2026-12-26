import { attachPlannedMuhuratPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import { WORK_DAYS, type WorkDays, balaOrder, compareInOrder, moonStrength, skyAt, taraStrength, yogaOk } from './muhuratRules';
import { GENERAL_SHUBH_TITHIS, VYAPAR_NAKSHATRAS } from './vedicMuhuratCalendar';
import { KundaliData, NAKSHATRA_NAMES_HI, RASHI_NAMES_HI } from './vedicKundali';
import {
  ActivityCategory,
  calculateVedicPanchang,
  formatTimeShortHi,
  PanchangData,
  tithiNameHi,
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
  /** तिथि, नक्षत्र और वार तीनों इस काम के लिए किताब में गिनाए गए हैं */
  dayFits: boolean;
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

/** व्यापार के दिन वही जो साल भर के मुहूर्त पन्ने पर हैं */
const DAYS_FOR: Record<MuhuratDecisionCategory, WorkDays> = {
  ...WORK_DAYS,
  vyapar: {
    tithi: (t, shukla) => GENERAL_SHUBH_TITHIS.has(t) && (shukla || t !== 15),
    nakshatra: VYAPAR_NAKSHATRAS,
    vara: new Set([0, 1, 3, 4, 5]),
  },
};

/** एक दिन के इतने ही समय दिखाएँ, ताकि सूची में अगले दिन भी आएँ */
const PER_DAY = 2;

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
  const natalNak = Math.max(0, NAKSHATRA_NAMES_HI.indexOf(kundali.avakahada.janmaNakshatraHi));
  const spec =
    MUHURAT_CATEGORY_SPECS.find((s) => s.id === category) ??
    MUHURAT_CATEGORY_SPECS[0];

  const days = DAYS_FOR[category];
  const candidates: { option: PlannedMuhuratOption; order: number[] }[] = [];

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
    const allDayWindows: TimeWindow[] = [
      ...p.shubhMuhurats,
      ...p.dayChoghadiya.filter(
        (w) => w.quality === 'ati-shubh' || w.quality === 'shubh'
      ),
    ];

    for (const win of allDayWindows) {
      if (win.quality === 'ashubh') continue;
      if (overlapsAshubh(win, p.ashubhKaals)) continue;
      // पूजा छोड़कर बाकी काम दिन के उजाले में, जैसे साल भर के मुहूर्त पन्ने पर
      if (category !== 'puja' && (win.startMinutes < p.sunriseMinutes || win.endMinutes > p.sunsetMinutes)) continue;

      // सब कुछ उसी पल का, जब यह समय शुरू होता है
      const sky = skyAt(p, win.startMinutes);
      const weekday = win.startMinutes < p.sunriseMinutes ? (p.weekdayIndex + 6) % 7 : p.weekdayIndex;
      const moon = moonStrength(natalMoonRashi, sky);
      const tara = taraStrength(natalNak, sky.moonLon);
      const tithiOk = days.tithi(sky.shukla ? sky.tithi : sky.tithi - 15, sky.shukla);
      const nakOk = days.nakshatra.has(sky.nakshatra) && !(days.notJanmaNakshatra && sky.nakshatra === natalNak);
      const varaOk = !days.vara || days.vara.has(weekday);
      const dayFits = tithiOk && nakOk && varaOk;
      const isPanchakActive = sky.moonLon >= 300;

      const reasonsEn: string[] = [];
      const reasonsHi: string[] = [];
      const say = (hi: string, en: string) => {
        reasonsHi.push(hi);
        reasonsEn.push(en);
      };
      if (dayFits) say('तिथि, नक्षत्र और वार इस काम के लिए ठीक', 'Tithi, star and weekday suit this work');
      else {
        const off = ([[tithiOk, 'तिथि', 'tithi'], [nakOk, 'नक्षत्र', 'star'], [varaOk, 'वार', 'weekday']] as const).filter(([ok]) => !ok);
        say(`${off.map((x) => x[1]).join(', ')} इस काम का नहीं`, `Not listed for this work: ${off.map((x) => x[2]).join(', ')}`);
      }
      const moonSays = {
        shubh: () => say(`चन्द्र शुभ (${moon.house}वाँ)`, `Moon good (house ${moon.house})`),
        madhyam: () => say(`चन्द्र मध्यम (${moon.house}वाँ)`, `Moon moderate (house ${moon.house})`),
        sanyam: () => say(`चन्द्र कमज़ोर (${moon.house}वाँ)`, `Moon weak (house ${moon.house})`),
      };
      const taraSays = {
        shubh: () => say('तारा शुभ', 'Star count good'),
        madhyam: () => say('तारा मध्यम', 'Star count moderate'),
        sanyam: () => say('तारा वर्जित', 'Star count to avoid'),
      };
      if (sky.shukla) {
        moonSays[moon.quality]();
        taraSays[tara.quality]();
      } else {
        taraSays[tara.quality]();
        moonSays[moon.quality]();
      }
      // पंचक सिर्फ़ गिने हुए कामों में रोकता है; यहाँ उनमें से दक्षिण की यात्रा आती है (मुहूर्त चिन्तामणि 2.48)
      if (category === 'yatra' && isPanchakActive) say('पंचक है: दक्षिण की यात्रा न करें', 'Panchak: do not travel south');
      // 11.54 की टीका में श्रीपति
      if (category === 'yatra' && win.id === 'abhijit') say('अभिजित में दक्षिण की यात्रा न करें', 'Do not travel south in Abhijit');
      say('राहुकाल से बाहर', 'Clear of Rahu Kaal');

      const allowed = Number(moon.quality !== 'sanyam') + Number(tara.quality !== 'sanyam');
      const dk = formatDateKey(d);

      const option: PlannedMuhuratOption = {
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
        dayFits,
        chandrabalaFavorable: moon.quality === 'shubh',
        tarabalaFavorable: tara.quality !== 'sanyam',
        isPanchakActive,
        tithiNameHi: tithiNameHi(sky.tithi),
        nakshatraNameHi: NAKSHATRA_NAMES_HI[sky.nakshatra],
        chandraRashiHi: RASHI_NAMES_HI[sky.rashi.moon],
        dishaShoolHi: p.dishaShoolHi,
        reasonsEn,
        reasonsHi,
        city,
      };
      candidates.push({
        option,
        // काम का दिन, चन्द्र-तारा वर्जित न हों, फिर पक्ष में प्रधान बल, योग; चौघड़िया लोक-रीति है, इसलिए आख़िर में
        order: [
          Number(dayFits),
          allowed,
          ...balaOrder(sky.shukla, moon.quality, tara.quality),
          Number(yogaOk(sky.yoga)),
          Number(p.shubhMuhurats.includes(win)),
        ],
      });
    }
  }

  candidates.sort(
    (a, b) =>
      compareInOrder(a.order, b.order) ||
      a.option.date.getTime() - b.option.date.getTime() ||
      a.option.startMinutes - b.option.startMinutes
  );

  const picked: PlannedMuhuratOption[] = [];
  const seenKeys = new Set<string>();
  const perDay = new Map<string, number>();
  for (const { option } of candidates) {
    const slotKey = `${option.dateKey}-${Math.round(option.startMinutes / 15)}`;
    const used = perDay.get(option.dateKey) ?? 0;
    if (seenKeys.has(slotKey) || used >= PER_DAY) continue;
    seenKeys.add(slotKey);
    perDay.set(option.dateKey, used + 1);
    picked.push(option);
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
    ? `Tithi: ${option.tithiNameHi} | Nakshatra: ${option.nakshatraNameHi} | Moon: ${option.chandraRashiHi} | Factors: ${option.reasonsEn.join(', ')} | Disha Shool: ${option.dishaShoolHi}`
    : `तिथि: ${option.tithiNameHi} | नक्षत्र: ${option.nakshatraNameHi} | चन्द्र: ${option.chandraRashiHi} | आधार: ${option.reasonsHi.join(', ')} | दिशाशूल: ${option.dishaShoolHi}`;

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
