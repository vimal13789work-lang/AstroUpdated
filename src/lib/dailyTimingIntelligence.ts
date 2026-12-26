/**
 * Daily Vedic Timing Intelligence Engine
 * Computes authentic Tarabala, Chandrabala, Panchaka, Bhadra Vaas,
 * Live Hora/Choghadiya countdowns, Solar Daylight progress,
 * Lucky Daily Vibrations, Karya-Akarya checklist, Sandhya greeting, and .ics calendar exports.
 */

import { dayNumberAndColor } from './bhavishyaVidyaEngine';
import type { KundaliData } from './vedicKundali';
import type { PanchangData, TimeWindow } from './vedicPanchang';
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

export interface HoraTaskGuide {
  planetEn: string;
  planetHi: string;
  bestForEn: string;
  bestForHi: string;
  avoidEn: string;
  avoidHi: string;
}

const TARABALA_TABLE: {
  en: string;
  hi: string;
  good: boolean;
  tone: 'good' | 'caution' | 'neutral';
  gEn: string;
  gHi: string;
}[] = [
  {
    en: 'Janma Tara',
    hi: 'जन्म तारा',
    good: false,
    tone: 'neutral',
    gEn: 'Reflective personal day — great for self-care and planning, avoid risky overexertion.',
    gHi: 'आत्मचिंतन व स्वास्थ्य-ध्यान का दिन — नए जोखिम से बचें, नियमित कार्य सहज रहेंगे।',
  },
  {
    en: 'Sampat Tara',
    hi: 'सम्पत् तारा',
    good: true,
    tone: 'good',
    gEn: 'Strong wealth & growth alignment — ideal for career talks, investments, and new starts.',
    gHi: 'धन, उन्नति व सफलता के लिए अत्यंत शुभ — नए कार्य और वित्तीय निर्णय उत्तम रहेंगे।',
  },
  {
    en: 'Vipat Tara',
    hi: 'विपत् तारा',
    good: false,
    tone: 'caution',
    gEn: 'Minor friction possible — double-check documents, drive patiently, avoid haste.',
    gHi: 'छोटी बाधाओं से सावधान रहें — कागज़ात जांचें, यात्रा व निर्णयों में जल्दबाज़ी न करें।',
  },
  {
    en: 'Kshema Tara',
    hi: 'क्षेम तारा',
    good: true,
    tone: 'good',
    gEn: 'Protection & comfort — favorable for family harmony, healing, and steady progress.',
    gHi: 'सुरक्षा, सुख और पारिवारिक शांति का योग — शुभ कार्य और मेल-मिलाप सफल होंगे।',
  },
  {
    en: 'Pratyak Tara',
    hi: 'प्रत्यक् तारा',
    good: false,
    tone: 'caution',
    gEn: 'Expect temporary delays — keep expectations flexible and defer major signings if possible.',
    gHi: 'कार्यों में थोड़ा विलंब संभव — धैर्य रखें और बड़े अनुबंध कल के लिए टालना बेहतर है।',
  },
  {
    en: 'Sadhana Tara',
    hi: 'साधना तारा',
    good: true,
    tone: 'good',
    gEn: 'High achievement energy — excellent for focused work, study, and spiritual practice.',
    gHi: 'सिद्धि और लक्ष्य-प्राप्ति का श्रेष्ठ दिन — अध्ययन, साधना और कठिन कार्य सफल होंगे।',
  },
  {
    en: 'Naidhana Tara',
    hi: 'नैधन तारा',
    good: false,
    tone: 'caution',
    gEn: 'Low external momentum — prioritize rest, routine maintenance, and calm Mantra chanting.',
    gHi: 'नए बड़े प्रारंभ से बचें — विश्राम, नियमित कार्य और शांत मंत्र जप सबसे लाभकारी है।',
  },
  {
    en: 'Mitra Tara',
    hi: 'मित्र तारा',
    good: true,
    tone: 'good',
    gEn: 'Warm alliances & support — ideal for networking, partnerships, and resolving differences.',
    gHi: 'मित्रों और सहयोगियों का साथ मिलेगा — संवाद, समझौते और संबंधों के लिए शुभ।',
  },
  {
    en: 'Parama Mitra Tara',
    hi: 'परम मित्र तारा',
    good: true,
    tone: 'good',
    gEn: 'Peak auspiciousness — prime window for milestones, ceremonies, and bold decisions.',
    gHi: 'सर्वोत्तम शुभ ताराबल — महत्वपूर्ण निर्णय, शुभारंभ और मंगल कार्यों के लिए अत्यंत अनुकूल।',
  },
];

export function computeTarabalaAndChandrabala(
  kundali: KundaliData,
  panchang: PanchangData
): { tarabala: TarabalaResult; chandrabala: ChandrabalaResult } {
  const moonNatal = kundali.planets.find((p) => p.key === 'moon')!;
  const janmaNak = Math.floor(((moonNatal.siderealLon % 360) + 360) % 360 / (360 / 27));
  const todayNak = Math.floor(((panchang.moonLongitude % 360) + 360) % 360 / (360 / 27));
  const nakDist = ((todayNak - janmaNak + 27) % 27) + 1;
  const taraIdx = ((nakDist - 1) % 9) + 1;
  const tMeta = TARABALA_TABLE[taraIdx - 1];

  const todayMoonRashi = Math.floor((((panchang.moonLongitude % 360) + 360) % 360) / 30);
  const houseFromMoon = ((todayMoonRashi - moonNatal.rashiIndex + 12) % 12) + 1;
  const goodMoonHouses = new Set([1, 3, 6, 7, 10, 11]);
  const cautionMoonHouses = new Set([4, 8, 12]);
  const isFavorable = goodMoonHouses.has(houseFromMoon);
  const tone: 'good' | 'caution' | 'neutral' = isFavorable
    ? 'good'
    : cautionMoonHouses.has(houseFromMoon)
      ? 'caution'
      : 'neutral';

  const chandraGuidanceEn =
    houseFromMoon === 8
      ? 'Ashtama Chandra (8th from Moon): Stay calm, avoid emotional arguments or speculative risks.'
      : isFavorable
        ? `Transit Moon in ${houseFromMoon}th from your Janma Rashi supports clarity, energy, and cooperation.`
        : `Transit Moon in ${houseFromMoon}th from your Janma Rashi calls for measured pacing and mindful rest.`;

  const chandraGuidanceHi =
    houseFromMoon === 8
      ? 'अष्टम चन्द्रमा: मन को शांत रखें, भावुक विवाद और जोखिम भरे निर्णयों से आज बचें।'
      : isFavorable
        ? `आपकी जन्म राशि से ${houseFromMoon}वें भाव में गोचर चन्द्रमा मानसिक स्पष्टता व कार्य-सफलता देगा।`
        : `आपकी जन्म राशि से ${houseFromMoon}वें भाव का चन्द्रमा संतुलित गति और संयम की सलाह देता है।`;

  return {
    tarabala: {
      taraIndex: taraIdx,
      taraNameEn: tMeta.en,
      taraNameHi: tMeta.hi,
      isAuspicious: tMeta.good,
      tone: tMeta.tone,
      guidanceEn: tMeta.gEn,
      guidanceHi: tMeta.gHi,
      janmaNakshatraIndex: janmaNak,
      todayNakshatraIndex: todayNak,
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
  const weekday = panchang.weekdayIndex;
  const panchakaTypeMap: Record<number, { en: string; hi: string; advEn: string; advHi: string }> = {
    0: {
      en: 'Roga Panchaka (Sun)',
      hi: 'रोग पंचक (रविवार)',
      advEn: 'Prioritize rest, warm hydration, and avoid unnecessary physical strain.',
      advHi: 'स्वास्थ्य व विश्राम का ध्यान रखें, अनावश्यक थकान से बचें।',
    },
    1: {
      en: 'Raj Panchaka (Mon)',
      hi: 'राज पंचक (सोमवार)',
      advEn: 'Favorable for administrative, property, and government paperwork.',
      advHi: 'सरकारी व संपत्ति संबंधी कार्यों के लिए अपेक्षाकृत शुभ पंचक।',
    },
    2: {
      en: 'Agni Panchaka (Tue)',
      hi: 'अग्नि पंचक (मंगलवार)',
      advEn: 'Be extra mindful around kitchen fire, electricals, and sharp tools; fine for legal filings.',
      advHi: 'अग्नि, बिजली व उपकरणों में सावधानी रखें; न्यायिक कार्यों के लिए ठीक।',
    },
    5: {
      en: 'Chora Panchaka (Fri)',
      hi: 'चोर पंचक (शुक्रवार)',
      advEn: 'Keep valuables secure and avoid hasty financial transfers or unverified deals.',
      advHi: 'यात्रा व लेन-देन में कीमती सामान व कागज़ात की विशेष सुरक्षा रखें।',
    },
    6: {
      en: 'Mrityu Panchaka (Sat)',
      hi: 'मृत्यु पंचक (शनिवार)',
      advEn: 'Defer risky travel, roof construction, or hazardous chores; stick to steady routine.',
      advHi: 'जोखिमपूर्ण यात्रा व निर्माण कार्य टालें; नियमित और शांत दिनचर्या अपनाएँ।',
    },
  };
  const pInfo = panchakaTypeMap[weekday] ?? {
    en: 'Samanya Panchaka',
    hi: 'सामान्य पंचक',
    advEn: 'Avoid southward long-distance travel and wood/roof framing; regular tasks are fine.',
    advHi: 'दक्षिण दिशा की लंबी यात्रा व छत निर्माण से बचें; सामान्य दैनिक कार्य सहज हैं।',
  };

  // Bhadra (Vishti Karana) check
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');
  const bhadraActive =
    (karanaLimb?.nameHi ?? '').includes('विष्टि') ||
    (panchang.karanaSecondHi ?? '').includes('विष्टि');

  const moonRashi = Math.floor(moonLon / 30); // 0=Aries..11=Pisces
  let bhadraVaasEn = 'Clear (No Vishti Karana)';
  let bhadraVaasHi = 'भद्रा मुक्त दिन';
  let bhadraSafe = true;
  let bhadraAdviceEn = 'No Bhadra obstacle today; auspicious activities flow smoothly.';
  let bhadraAdviceHi = 'आज भद्रा का प्रभाव नहीं है; शुभ कार्य बिना विघ्न के संपन्न होंगे।';

  if (bhadraActive) {
    if ([0, 1, 2, 7].includes(moonRashi)) {
      bhadraVaasEn = 'Swarga Bhadra (Heaven — Benign)';
      bhadraVaasHi = 'स्वर्ग लोक भद्रा (अनिष्टकारक नहीं)';
      bhadraSafe = true;
      bhadraAdviceEn = 'Bhadra resides in Swarga today, so earthly routines remain auspicious.';
      bhadraAdviceHi = 'आज भद्रा का वास स्वर्ग लोक में है, अतः पृथ्वी पर सामान्य शुभ कार्य सुरक्षित हैं।';
    } else if ([5, 6, 8, 9].includes(moonRashi)) {
      bhadraVaasEn = 'Patala Bhadra (Underworld — Wealth Gains)';
      bhadraVaasHi = 'पाताल लोक भद्रा (धन-लाभदायक)';
      bhadraSafe = true;
      bhadraAdviceEn = 'Patala Bhadra is classically considered benign and supportive of material progress.';
      bhadraAdviceHi = 'पाताल वासिनी भद्रा पृथ्वी पर अशुभ नहीं मानी जाती, नियमित कार्य सुचारु रहेंगे।';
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
    panchakaNameEn: panchakaActive ? pInfo.en : 'Panchaka-Free Day',
    panchakaNameHi: panchakaActive ? pInfo.hi : 'पंचक मुक्त दिन',
    panchakaAdviceEn: panchakaActive
      ? pInfo.advEn
      : 'No Panchaka dosha active — travel, home projects, and planning proceed freely.',
    panchakaAdviceHi: panchakaActive
      ? pInfo.advHi
      : 'आज पंचक दोष नहीं है — यात्रा, गृहकार्य और योजनाएँ निश्चिंत होकर करें।',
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

  if (tarabala.isAuspicious) {
    dosEn.push(`Leverage ${tarabala.taraNameEn} for important meetings, learning, or creative launches.`);
    dosHi.push(`${tarabala.taraNameHi} का लाभ उठाकर महत्वपूर्ण संवाद, अध्ययन या शुभ आरंभ करें।`);
  } else {
    dosEn.push('Focus on completing pending tasks, organizing finances, and gentle spiritual practice.');
    dosHi.push('लंबित कार्यों को पूर्ण करने, व्यवस्था सुधारने और शांत साधना पर ध्यान दें।');
    dontsEn.push(`Avoid rushing irreversible commitments under ${tarabala.taraNameEn}.`);
    dontsHi.push(`${tarabala.taraNameHi} में जल्दबाज़ी से बड़े स्थायी अनुबंध करने से बचें।`);
  }

  if (chandrabala.isFavorable) {
    dosEn.push('Good day for collaborative teamwork, client calls, and family decisions.');
    dosHi.push('टीमवर्क, पारिवारिक परामर्श और संवाद के लिए मन अनुकूल रहेगा।');
  } else {
    dontsEn.push('Avoid reactive emotional texting or late-night overthinking.');
    dontsHi.push('भावुक आवेश में संदेश भेजने या देर रात अधिक सोचने से बचें।');
  }

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  if (abhijit) {
    dosEn.push(
      `Use Abhijit Muhurat (${formatTimeShortHi(abhijit.startMinutes)}–${formatTimeShortHi(abhijit.endMinutes)}) for your #1 priority.`
    );
    dosHi.push(
      `अभिजित मुहूर्त (${formatTimeShortHi(abhijit.startMinutes)}–${formatTimeShortHi(abhijit.endMinutes)}) में आज का सबसे प्रमुख कार्य करें।`
    );
  }

  const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  if (rahu) {
    dontsEn.push(
      `Do not start fresh ventures during Rahu Kaal (${formatTimeShortHi(rahu.startMinutes)}–${formatTimeShortHi(rahu.endMinutes)}).`
    );
    dontsHi.push(
      `राहुकाल (${formatTimeShortHi(rahu.startMinutes)}–${formatTimeShortHi(rahu.endMinutes)}) में किसी नए कार्य का श्रीगणेश न करें।`
    );
  }

  if (!pb.bhadraSafe) {
    dontsEn.push('Pause ceremonial beginnings while Prithvi Bhadra (Vishti Karana) is active.');
    dontsHi.push('पृथ्वी लोक भद्रा के दौरान मांगलिक शुभारंभ टालें।');
  } else {
    dontsEn.push(`Mind Disha Shool (${panchang.dishaShoolHi}) if starting a long journey.`);
    dontsHi.push(`लंबी यात्रा प्रारंभ करते समय दिशा शूल (${panchang.dishaShoolHi}) का उपाय करें।`);
  }

  return { dosEn, dosHi, dontsEn, dontsHi };
}

export const HORA_TASK_GUIDES: Record<string, HoraTaskGuide> = {
  सूर्य: {
    planetEn: 'Sun (Surya)',
    planetHi: 'सूर्य होरा',
    bestForEn: 'Government work, leadership decisions, applying for jobs, meeting senior authority.',
    bestForHi: 'सरकारी कार्य, नेतृत्व निर्णय, नौकरी आवेदन और वरिष्ठों से भेंट।',
    avoidEn: 'Ego confrontations or borrowing money.',
    avoidHi: 'अहंकारपूर्ण बहस या उधार लेने से बचें।',
  },
  चन्द्र: {
    planetEn: 'Moon (Chandra)',
    planetHi: 'चन्द्र होरा',
    bestForEn: 'Family care, hospitality, creative writing, travel, buying food/essentials.',
    bestForHi: 'पारिवारिक संवाद, रचनात्मक कार्य, यात्रा और गृह-उपयोगी खरीदारी।',
    avoidEn: 'Harsh negotiations or risky speculation.',
    avoidHi: 'कठोर विवाद या जोखिमपूर्ण सट्टा निवेश।',
  },
  मंगल: {
    planetEn: 'Mars (Mangal)',
    planetHi: 'मंगल होरा',
    bestForEn: 'Physical exercise, clearing backlogs, technical/property tasks, bold execution.',
    bestForHi: 'व्यायाम, कठिन कार्य निपटाना, तकनीकी व भूमि-संपत्ति संबंधी कार्य।',
    avoidEn: 'Peace talks, marriage discussions, or impatient arguments.',
    avoidHi: 'शांति वार्ता, विवाह प्रसंग या क्रोधपूर्ण संवाद।',
  },
  बुध: {
    planetEn: 'Mercury (Budha)',
    planetHi: 'बुध होरा',
    bestForEn: 'Study, coding, accounting, contracts, presentations, trade & communication.',
    bestForHi: 'अध्ययन, लेखा-जोखा, अनुबंध, व्यापार, लेखन और महत्वपूर्ण कॉल।',
    avoidEn: 'Rushed decisions without checking numbers.',
    avoidHi: 'आंकड़े जांचे बिना जल्दबाज़ी में निर्णय।',
  },
  गुरु: {
    planetEn: 'Jupiter (Guru)',
    planetHi: 'गुरु होरा',
    bestForEn: 'Most auspicious — finances, wisdom, teaching, spiritual rituals, marriage talks, investments.',
    bestForHi: 'सर्वश्रेष्ठ शुभ होरा — धन निवेश, शिक्षा, पूजा-संकल्प और मांगलिक निर्णय।',
    avoidEn: 'Breaking promises or unethical shortcuts.',
    avoidHi: 'अनैतिक शॉर्टकट या वादा तोड़ना।',
  },
  शुक्र: {
    planetEn: 'Venus (Shukra)',
    planetHi: 'शुक्र होरा',
    bestForEn: 'Art, design, clothing/jewelry purchase, romance, social harmony, music.',
    bestForHi: 'कला, वस्त्र-आभूषण खरीद, दांपत्य सौहार्द और सामाजिक मेलजोल।',
    avoidEn: 'Over-indulgence or impulse overspending.',
    avoidHi: 'अति-विलासिता या अनावश्यक फिजूलखर्ची।',
  },
  शनि: {
    planetEn: 'Saturn (Shani)',
    planetHi: 'शनि होरा',
    bestForEn: 'Deep disciplined work, long-term planning, auditing, cleaning, machinery/real estate.',
    bestForHi: 'गहन अनुशासित कार्य, दीर्घकालिक योजना, जांच-पड़ताल और संपत्ति रखरखाव।',
    avoidEn: 'Quick-win launches, weddings, or impatient lending.',
    avoidHi: 'त्वरित लाभ की उम्मीद, विवाह कार्य या उधार देना।',
  },
};

export function resolveHoraGuide(titleHi: string): HoraTaskGuide {
  for (const key of Object.keys(HORA_TASK_GUIDES)) {
    if (titleHi.includes(key)) return HORA_TASK_GUIDES[key];
  }
  return HORA_TASK_GUIDES['गुरु'];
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
