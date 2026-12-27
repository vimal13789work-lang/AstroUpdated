/**
 * Daily Vedic Timing Intelligence Engine
 * Computes authentic Tarabala, Chandrabala, Panchaka, Bhadra Vaas,
 * Live Hora/Choghadiya countdowns, Solar Daylight progress,
 * Lucky Daily Vibrations, Karya-Akarya checklist, Sandhya greeting, and .ics calendar exports.
 */

import { HORA_WORKS, type HoraWork } from './horaWorks';
import { dayBala, daySky, natalMoonOf, taraNote } from './muhuratRules';
import { dayNumberAndColor } from './bhavishyaVidyaEngine';
import type { KundaliData } from './vedicKundali';
import type { PanchangData, TimeWindow } from './vedicPanchang';
import { cleanPart } from './timeWindows';
import { formatTimeShortHi } from './vedicPanchang';

export interface TarabalaResult {
  taraIndex: number; // 1..9
  taraNameEn: string;
  taraNameHi: string;
  isAuspicious: boolean;
  tone: 'good' | 'caution' | 'neutral';
  guidanceEn: string;
  guidanceHi: string;
  janmaNakshatraIndex: number;
  todayNakshatraIndex: number;
}

export interface ChandrabalaResult {
  houseFromMoon: number; // 1..12
  isFavorable: boolean;
  tone: 'good' | 'caution' | 'neutral';
  labelEn: string;
  labelHi: string;
  guidanceEn: string;
  guidanceHi: string;
}

export interface PanchakaBhadraReport {
  panchakaActive: boolean;
  panchakaNameEn: string;
  panchakaNameHi: string;
  panchakaAdviceEn: string;
  panchakaAdviceHi: string;
  bhadraActive: boolean;
  bhadraVaasEn: string;
  bhadraVaasHi: string;
  bhadraSafe: boolean;
  bhadraAdviceEn: string;
  bhadraAdviceHi: string;
}

export interface LiveCountdownStatus {
  activeHora: TimeWindow | null;
  horaRemainingMins: number;
  activeChoghadiya: TimeWindow | null;
  choghadiyaRemainingMins: number;
  nextShubhWindow: TimeWindow | null;
  minutesToNextShubh: number | null;
}

export interface DailyLuckyAlignment {
  colorEn: string;
  colorHi: string;
  colorHex: string;
  directionEn: string;
  directionHi: string;
  number: number;
  beejEn: string;
  beejHi: string;
  deityEn: string;
  deityHi: string;
}

export interface KaryaAkaryaChecklist {
  dosEn: string[];
  dosHi: string[];
  dontsEn: string[];
  dontsHi: string[];
}

export type HoraTaskGuide = HoraWork;

/** नौ तारा और फल: मुहूर्त चिन्तामणि 4.12 और वहीं नारद; तीसरी, पाँचवीं और सातवीं वर्जित */
const TARA_NAMES: readonly (readonly [string, string])[] = [
  ['जन्म तारा', 'Janma Tara'], ['सम्पत् तारा', 'Sampat Tara'], ['विपत् तारा', 'Vipat Tara'], ['क्षेम तारा', 'Kshema Tara'],
  ['प्रत्यरि तारा', 'Pratyari Tara'], ['साधक तारा', 'Sadhaka Tara'], ['वध तारा', 'Vadha Tara'], ['मित्र तारा', 'Mitra Tara'], ['अतिमित्र तारा', 'Ati-Mitra Tara'],
];
const TARABALA_TABLE = TARA_NAMES.map(([hi, en], i) => {
  const barred = [2, 4, 6].includes(i);
  return {
    hi,
    en,
    good: !barred && i !== 0,
    tone: (barred ? 'caution' : i === 0 ? 'neutral' : 'good') as 'good' | 'caution' | 'neutral',
    gHi: barred ? 'यह वर्जित तारा है: शुभ काम की शुरुआत किसी और दिन रखें। रोज़ के काम कर सकते हैं।' : i === 0 ? 'यह जन्म नक्षत्र वाला तारा है; तीन वर्जित ताराओं में नहीं है।' : 'यह शुभ तारा है: शुभ काम की शुरुआत के लिए ठीक।',
    gEn: barred ? 'A barred star: start good work on another day. Routine work is fine.' : i === 0 ? 'The star of your birth; not one of the three barred ones.' : 'A good star for starting good work.',
  };
});

export function computeTarabalaAndChandrabala(
  kundali: KundaliData,
  panchang: PanchangData
): { tarabala: TarabalaResult; chandrabala: ChandrabalaResult } {
  const moonNatal = kundali.planets.find((p) => p.key === 'moon')!;
  const natal = natalMoonOf(moonNatal.siderealLon);
  const sky = daySky(panchang);
  const { moon, tara } = dayBala(natal, sky);
  const base = TARABALA_TABLE[tara.number - 1];
  const note = taraNote(tara);
  const tMeta = tara.relieved
    ? {
        ...base, hi: base.hi + note.hi, en: base.en + note.en, good: false, tone: 'neutral' as const,
        gHi: 'यह तारा इस आवृत्ति में वर्जित नहीं है। काम रुकेगा नहीं, पर सबसे अच्छा दिन भी नहीं।',
        gEn: 'This star is not barred in this round. Work need not stop, though it is not the best day.',
      }
    : base;
  const houseFromMoon = moon.house;
  const isFavorable = moon.quality === 'shubh';
  const tone: 'good' | 'caution' | 'neutral' = isFavorable ? 'good' : moon.quality === 'sanyam' ? 'caution' : 'neutral';

  const chandraGuidanceEn = isFavorable
    ? `The Moon is in house ${houseFromMoon} from your birth sign: good for starting work.`
    : moon.quality === 'sanyam'
      ? `The Moon is in house ${houseFromMoon} from your birth sign, a barred place: start good work on another day.`
      : `The Moon is in house ${houseFromMoon} from your birth sign: neither good nor barred today.`;
  const chandraGuidanceHi = isFavorable
    ? `चन्द्र आपकी जन्म राशि से ${houseFromMoon}वाँ है: काम शुरू करने के लिए अच्छा।`
    : moon.quality === 'sanyam'
      ? `चन्द्र आपकी जन्म राशि से ${houseFromMoon}वाँ है, जो वर्जित जगह है: शुभ काम किसी और दिन शुरू करें।`
      : `चन्द्र आपकी जन्म राशि से ${houseFromMoon}वाँ है: आज न अच्छा, न वर्जित।`;

  return {
    tarabala: {
      taraIndex: tara.number,
      taraNameEn: tMeta.en,
      taraNameHi: tMeta.hi,
      isAuspicious: tMeta.good,
      tone: tMeta.tone,
      guidanceEn: tMeta.gEn,
      guidanceHi: tMeta.gHi,
      janmaNakshatraIndex: natal.nakshatraIndex,
      todayNakshatraIndex: sky.nakshatra,
    },
    chandrabala: {
      houseFromMoon,
      isFavorable,
      tone,
      labelEn:
        houseFromMoon === 8
          ? 'Ashtama Chandra (Caution)'
          : isFavorable
            ? `Strong Chandrabala (H${houseFromMoon})`
            : `Moderate Chandrabala (H${houseFromMoon})`,
      labelHi:
        houseFromMoon === 8
          ? 'अष्टम चन्द्र (सावधानी)'
          : isFavorable
            ? `शुभ चन्द्रबल (भाव ${houseFromMoon})`
            : `मध्यम चन्द्रबल (भाव ${houseFromMoon})`,
      guidanceEn: chandraGuidanceEn,
      guidanceHi: chandraGuidanceHi,
    },
  };
}

export function evaluatePanchakaAndBhadra(panchang: PanchangData): PanchakaBhadraReport {
  // Traditional Panchaka occurs when Moon transits Dhanishta (second half) through Revati (Aquarius & Pisces: Rashi 10, 11)
  const moonLon = ((panchang.moonLongitude % 360) + 360) % 360;
  const panchakaActive = moonLon >= 300; // Aquarius 0° to Pisces 30° (Dhanishta 3rd pada -> Revati)
  // Bhadra (Vishti Karana) check
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');
  const bhadraActive =
    (karanaLimb?.nameHi ?? '').includes('विष्टि') ||
    (panchang.karanaSecondHi ?? '').includes('विष्टि');

  const moonRashi = Math.floor(moonLon / 30); // 0=Aries..11=Pisces
  let bhadraVaasEn = 'Clear (No Vishti Karana)';
  let bhadraVaasHi = 'भद्रा मुक्त दिन';
  let bhadraSafe = true;
  let bhadraAdviceEn = 'There is no Bhadra today.';
  let bhadraAdviceHi = 'आज भद्रा नहीं है।';

  if (bhadraActive) {
    if ([0, 1, 2, 7].includes(moonRashi)) {
      bhadraVaasEn = 'Swarga Bhadra (Heaven — Benign)';
      bhadraVaasHi = 'स्वर्ग लोक भद्रा (अनिष्टकारक नहीं)';
      bhadraSafe = true;
      bhadraAdviceEn = 'Bhadra resides in Swarga today, so earthly routines remain auspicious.';
      bhadraAdviceHi = 'आज भद्रा का वास स्वर्ग लोक में है, अतः पृथ्वी पर सामान्य शुभ कार्य सुरक्षित हैं।';
    } else if ([5, 6, 8, 9].includes(moonRashi)) {
      bhadraVaasEn = 'Patala Bhadra (no effect on earth)';
      bhadraVaasHi = 'पाताल लोक की भद्रा (पृथ्वी पर फल नहीं)';
      bhadraSafe = true;
      bhadraAdviceEn = 'Bhadra gives its result where it stays, and today that is Patala (Muhurta Chintamani 1.45).';
      bhadraAdviceHi = 'भद्रा जहाँ रहती है वहीं फल देती है, और आज वह पाताल में है (मुहूर्त चिन्तामणि 1.45)।';
    } else {
      bhadraVaasEn = 'Prithvi Bhadra (Earth — Pause New Starts)';
      bhadraVaasHi = 'पृथ्वी लोक भद्रा (शुभ प्रारंभ टालें)';
      bhadraSafe = false;
      bhadraAdviceEn = 'Avoid launching new ceremonies or major contracts during Vishti Karana; routine work is unaffected.';
      bhadraAdviceHi = 'विष्टि करण के समय नए मंगल कार्य या बड़े अनुबंध टालें; नियमित कार्य सामान्य रहेंगे।';
    }
  }

  return {
    panchakaActive,
    panchakaNameEn: panchakaActive ? 'Panchaka' : 'No Panchaka today',
    panchakaNameHi: panchakaActive ? 'पंचक है' : 'आज पंचक नहीं है',
    panchakaAdviceEn: panchakaActive
      ? 'Do not travel south, collect wood or grass, or put on a roof. Other work is not barred (Muhurta Chintamani 2.48).'
      : 'The few works barred in Panchaka are not barred today.',
    panchakaAdviceHi: panchakaActive
      ? 'दक्षिण की यात्रा, लकड़ी-घास जमा करना और छत डालना न करें। बाकी कामों की मनाही नहीं है (मुहूर्त चिन्तामणि 2.48)।'
      : 'पंचक में रोके गए गिने-चुने काम आज मना नहीं हैं।',
    bhadraActive,
    bhadraVaasEn,
    bhadraVaasHi,
    bhadraSafe,
    bhadraAdviceEn,
    bhadraAdviceHi,
  };
}

function findWindowAndRemaining(
  windows: TimeWindow[],
  nowMinutes: number
): { window: TimeWindow | null; remaining: number } {
  const candidates = [nowMinutes, nowMinutes + 1440];
  for (const m of candidates) {
    const found = windows.find((w) => m >= w.startMinutes && m < w.endMinutes);
    if (found) {
      return { window: found, remaining: Math.max(1, Math.round(found.endMinutes - m)) };
    }
  }
  return { window: windows[0] ?? null, remaining: 0 };
}

export function computeLiveWindowCountdown(
  panchang: PanchangData,
  nowMinutes: number
): LiveCountdownStatus {
  const allHoras = [...panchang.dayHoras, ...panchang.nightHoras];
  const allChogh = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];

  const horaRes = findWindowAndRemaining(allHoras, nowMinutes);
  const choghRes = findWindowAndRemaining(allChogh, nowMinutes);

  const upcomingShubh = panchang.shubhMuhurats
    // वर्जित समय में पड़ने वाला मुहूर्त 'अगला शुभ' न कहलाए
    .flatMap((w) => cleanPart(w, panchang.ashubhKaals.filter((k) => k.quality === 'ashubh')) ?? [])
    .filter((w) => w.endMinutes > nowMinutes)
    .sort((a, b) => a.startMinutes - b.startMinutes)[0] ?? null;

  const minutesToNextShubh = upcomingShubh
    ? Math.max(0, Math.round(upcomingShubh.startMinutes - nowMinutes))
    : null;

  return {
    activeHora: horaRes.window,
    horaRemainingMins: horaRes.remaining,
    activeChoghadiya: choghRes.window,
    choghadiyaRemainingMins: choghRes.remaining,
    nextShubhWindow: upcomingShubh,
    minutesToNextShubh,
  };
}

/** वार के ग्रह और उनके अधिदेवता: पाराशर 3.18, बृहज्जातक 2.5; दोनों में एक जैसे */
export const WEEKDAY_DEITY: readonly { planet: readonly [string, string]; deity: readonly [string, string] }[] = [
  { planet: ['सूर्य', 'Sun'], deity: ['अग्नि', 'Agni'] },
  { planet: ['चन्द्र', 'Moon'], deity: ['वरुण (जल)', 'Varuna (water)'] },
  { planet: ['मंगल', 'Mars'], deity: ['कार्तिकेय', 'Kartikeya'] },
  { planet: ['बुध', 'Mercury'], deity: ['विष्णु', 'Vishnu'] },
  { planet: ['बृहस्पति', 'Jupiter'], deity: ['इन्द्र', 'Indra'] },
  { planet: ['शुक्र', 'Venus'], deity: ['इन्द्राणी (शची)', 'Indrani (Shachi)'] },
  { planet: ['शनि', 'Saturn'], deity: ['ब्रह्मा', 'Brahma'] },
];

export function computeDailyLuckyAlignment(
  panchang: PanchangData,
  kundali: KundaliData
): DailyLuckyAlignment {
  const weekdayMap: DailyLuckyAlignment[] = [
    { colorEn: 'Saffron / Warm Gold', colorHi: 'केसरिया / स्वर्ण', colorHex: '#D97706', directionEn: 'East', directionHi: 'पूर्व', number: 1, beejEn: 'Om Hraam Suryaya Namah', beejHi: 'ॐ ह्रां सूर्याय नमः', deityEn: 'Surya Narayana', deityHi: 'सूर्य नारायण' },
    { colorEn: 'Pearl White / Silver', colorHi: 'मोती श्वेत / रजत', colorHex: '#0284C7', directionEn: 'North-West', directionHi: 'वायव्य (उत्तर-पश्चिम)', number: 2, beejEn: 'Om Shraam Chandramase Namah', beejHi: 'ॐ श्रां चन्द्रमसे नमः', deityEn: 'Lord Shiva', deityHi: 'भगवान शिव' },
    { colorEn: 'Coral Red / Vermilion', colorHi: 'सिंदूरी लाल / मूंगा', colorHex: '#DC2626', directionEn: 'South', directionHi: 'दक्षिण', number: 9, beejEn: 'Om Kraam Bhaumaya Namah', beejHi: 'ॐ क्रां भौमाय नमः', deityEn: 'Shri Hanuman', deityHi: 'श्री हनुमान' },
    { colorEn: 'Emerald Green', colorHi: 'पन्ना हरा', colorHex: '#059669', directionEn: 'North', directionHi: 'उत्तर', number: 5, beejEn: 'Om Braam Budhaya Namah', beejHi: 'ॐ ब्रां बुधाय नमः', deityEn: 'Shri Ganesha', deityHi: 'श्री गणेश' },
    { colorEn: 'Turmeric Yellow', colorHi: 'पीताम्बर पीला', colorHex: '#CA8A04', directionEn: 'North-East', directionHi: 'ईशान (उत्तर-पूर्व)', number: 3, beejEn: 'Om Graam Gurave Namah', beejHi: 'ॐ ग्रां गुरवे नमः', deityEn: 'Shri Vishnu / Brihaspati', deityHi: 'श्री विष्णु / बृहस्पति' },
    { colorEn: 'Ivory Cream / Pastel Rose', colorHi: 'हाथीदांत श्वेत / हल्का गुलाबी', colorHex: '#C026D3', directionEn: 'South-East', directionHi: 'आग्नेय (दक्षिण-पूर्व)', number: 6, beejEn: 'Om Draam Shukraya Namah', beejHi: 'ॐ द्रां शुक्राय नमः', deityEn: 'Maa Lakshmi', deityHi: 'माँ लक्ष्मी' },
    { colorEn: 'Deep Indigo / Slate Blue', colorHi: 'गहरा नीला / जामुनी', colorHex: '#4338CA', directionEn: 'West', directionHi: 'पश्चिम', number: 8, beejEn: 'Om Praam Shanaye Namah', beejHi: 'ॐ प्रां शनैश्चराय नमः', deityEn: 'Shani Dev / Hanuman', deityHi: 'शनि देव / हनुमान' },
  ];
  const base = weekdayMap[panchang.weekdayIndex] ?? weekdayMap[0];
  // अंक और रंग वही जो "आज का अंक और रंग" में है; दिशा, मंत्र और देवता वार के
  const day = dayNumberAndColor(kundali.birthDateStr, panchang.date);
  return { ...base, number: day.number, colorHi: day.color.name[0], colorEn: day.color.name[1], colorHex: day.color.hex };
}

export function buildKaryaAkaryaChecklist(
  tarabala: TarabalaResult,
  chandrabala: ChandrabalaResult,
  pb: PanchakaBhadraReport,
  panchang: PanchangData
): KaryaAkaryaChecklist {
  const dosEn: string[] = [];
  const dosHi: string[] = [];
  const dontsEn: string[] = [];
  const dontsHi: string[] = [];

  const time = (w: TimeWindow) => `${formatTimeShortHi(w.startMinutes)}–${formatTimeShortHi(w.endMinutes)}`;
  const say = (good: boolean, hi: string, en: string) => {
    (good ? dosHi : dontsHi).push(hi);
    (good ? dosEn : dontsEn).push(en);
  };
  if (tarabala.tone !== 'neutral')
    say(tarabala.isAuspicious, tarabala.isAuspicious ? `${tarabala.taraNameHi}: शुभ काम की शुरुआत के लिए ठीक।` : `${tarabala.taraNameHi} वर्जित है: शुभ काम आज शुरू न करें।`, tarabala.isAuspicious ? `${tarabala.taraNameEn}: fine for starting good work.` : `${tarabala.taraNameEn} is barred: do not start good work today.`);
  if (chandrabala.tone !== 'neutral')
    say(chandrabala.isFavorable, `चन्द्र जन्म राशि से ${chandrabala.houseFromMoon}वाँ: ${chandrabala.isFavorable ? 'काम शुरू करने के लिए अच्छा।' : 'शुभ काम के लिए वर्जित जगह।'}`, `Moon in house ${chandrabala.houseFromMoon} from birth sign: ${chandrabala.isFavorable ? 'good for starting work.' : 'a barred place for good work.'}`);

  // भद्रा पृथ्वी पर न हो तो उसका दोष नहीं
  const bad = panchang.ashubhKaals.filter((w) => w.quality === 'ashubh' && !(pb.bhadraSafe && w.id.startsWith('bhadra')));
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  if (abhijit && abhijit.quality !== 'samanya') {
    const clean = cleanPart(abhijit, bad);
    if (clean) say(true, `अभिजित (${time(clean)}) शुभ है; इसमें दक्षिण की यात्रा न करें।`, `Abhijit (${time(clean)}) is good; do not travel south in it.`);
    else say(false, `आज अभिजित (${time(abhijit)}) वर्जित समय में पड़ता है, इसलिए उसे शुभ न गिनें।`, `Abhijit (${time(abhijit)}) falls inside a barred time today, so do not count it as good.`);
  }
  for (const id of ['rahu-kaal', 'bhadra-1']) {
    const w = bad.find((x) => x.id === id);
    if (w) say(false, `${w.nameHi} (${time(w)}) में शुभ काम शुरू न करें।`, `Do not start good work in ${id === 'rahu-kaal' ? 'Rahu Kaal' : 'Bhadra'} (${time(w)}).`);
  }
  if (dosHi.length === 0) say(true, 'रोज़ के काम की कोई मनाही नहीं है।', 'Routine work is not barred.');

  return { dosEn, dosHi, dontsEn, dontsHi };
}

/** जिस वार को जो काम बताया है वही उस ग्रह की होरा में करें (मुहूर्त चिन्तामणि 1.56, 2.2-8 और नारद) */
export function resolveHoraGuide(titleHi: string): HoraTaskGuide {
  return HORA_WORKS.find((h) => titleHi.includes(h.planetHi)) ?? HORA_WORKS[0];
}

export function getVedicSandhyaSalutation(
  panchang: PanchangData,
  nowMinutes: number
): { greetingEn: string; greetingHi: string; periodEn: string; periodHi: string } {
  const sr = panchang.sunriseMinutes;
  const noon = panchang.solarNoonMinutes;
  const ss = panchang.sunsetMinutes;

  if (nowMinutes >= sr - 96 && nowMinutes < sr + 180) {
    return {
      greetingEn: 'Suprabhatam',
      greetingHi: 'सुप्रभातम् · प्रातः संध्या',
      periodEn: 'Pratah Kaal (Morning)',
      periodHi: 'प्रातःकाल',
    };
  }
  if (nowMinutes >= sr + 180 && nowMinutes < noon + 180) {
    return {
      greetingEn: 'Shubh Madhyahna',
      greetingHi: 'शुभ मध्याह्न · नमस्ते',
      periodEn: 'Madhyahna Kaal (Midday)',
      periodHi: 'मध्याह्नकाल',
    };
  }
  if (nowMinutes >= noon + 180 && nowMinutes < ss + 90) {
    return {
      greetingEn: 'Shubh Sandhya',
      greetingHi: 'शुभ संध्या · सायं वंदन',
      periodEn: 'Sayam Sandhya (Evening)',
      periodHi: 'सायंकाल',
    };
  }
  return {
    greetingEn: 'Shubh Ratri',
    greetingHi: 'शुभ रात्रि · शांत चिंतन',
    periodEn: 'Nisha Kaal (Night)',
    periodHi: 'रात्रिकाल',
  };
}

function formatIcsDateTime(date: Date, minutesFromMidnight: number): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  d.setMinutes(Math.round(minutesFromMidnight));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

export function downloadMuhuratWindowsIcs(panchang: PanchangData, selectedDate: Date): number {
  const windows = panchang.shubhMuhurats.slice(0, 4);
  if (windows.length === 0) return 0;

  const stamp = formatIcsDateTime(new Date(), new Date().getHours() * 60 + new Date().getMinutes());
  const events = windows.map((w, idx) => {
    const dtStart = formatIcsDateTime(selectedDate, w.startMinutes);
    const dtEnd = formatIcsDateTime(selectedDate, w.endMinutes);
    const summary = `${w.nameHi} (${panchang.city.nameEn})`;
    const desc = `${w.subtitleHi || 'Auspicious Vedic Muhurat'} — AstroPI Panchang`;
    return [
      'BEGIN:VEVENT',
      `UID:astropi-muhurat-${dtStart}-${idx}@astropi`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT',
    ].join('\r\n');
  });

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI//Vedic Muhurat Calendar//EN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const localStamp = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  a.download = `shubh-muhurat-${localStamp}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return windows.length;
}
