/**
 * ============================================================================
 * COMPLETE ALL-SHASTRA TIME-SPAN SYNTHESIS ENGINE (14 INDEPENDENT DISCIPLINES)
 * ============================================================================
 * 100% Offline Deterministic Multi-Oracle Evaluator for Any Chosen [Start -> End]
 * Date-Time Span.
 *
 * Synthesizes:
 *  1. Parashari Kundali, Shadbala & Vimshottari Dasha Triad
 *  2. Gochar Transits (Vedha / Kakshya / Double Transit) x Ashtakavarga (SAV/BAV)
 *  3. Vedic Panchang, Tarabala, Chandrabala, Abhijit & Rahu Kaal Muhurat
 *  4. Krishnamurti Paddhati (KP 249 Sub-Lords)
 *  5. Lal Kitab 1939 (Varshaphal Shifts, Nek/Bad & Teva Diagnostics)
 *  6. Jaimini Sutram (Atmakaraka & Chara Karakas)
 *  7. Nandi Nadi (Jeeva–Karma Trine)
 *  8. Ganitiya Numerology (Mulank, Bhagyank & Personal Year/Month/Day)
 *  9. Micro-Timing Triad (Panch Pakshi Yama + Planetary Hora + Swara Vigyan)
 * 10. Hastarekha Palmistry (Real Saved Hand Photo Scan or Natal-Synced Lines)
 * 11. Angootha Shastra (Real Saved Thumb/Ink Scan or Natal-Synced Nadi Class)
 * 12. Samudrika Vidya & Forehead 7-Line Age Cycle
 * 13. Ayur-Jyotish (Tridosha Balance & Transit Vitality)
 * 14. Chinese Zodiac, Chougan Cross & Vastu/Disha-Shool Direction Alignment
 */

import { shastraReports } from './shastraHub';
import type { AshtakavargaReport } from './ashtakavarga';
import { faceSelectionFor, loadBodyScans } from './bodyScans';
import {
  computeChouganDestinyCross,
  computeDailyRealTimeSync,
  computeForeheadLines,
  diagnoseLalKitabTevas,
} from './bhavishyaDeepEngines';
import {
  analyzeHastarekha,
  analyzeSamudrikaVidya,
  calculatePersonalCycle,
  getRecommendedPalmSelection,
  getRecommendedThumbPattern,
  THUMB_PATTERNS,
} from './bhavishyaVidyaEngine';
import { computeDailyRashifal } from './dailyRashifal';
import { buildUnifiedLifeForecastReport } from './dashaGocharAshtakavargaEngine';
import type { AppLanguageMode } from './i18n';
import { calculateJaiminiProfile } from './jaiminiSutramEngine';
import { jaiminiNow, KP_CAREER, kpNow, nadiNow, palmMeaning, vastuNow } from './shastraScores';
import { yoginiAt } from './yoginiDasha';
import { timeEffect, type TimeTrust } from './birthTimeTrust';
import { buildPanchapakshiSchedule } from './panchapakshi';
import type { BhavishyaSubViewId } from '../types/navigation';
import {
  getPersonalLagnaVastuDirection,
  VASTU_SECTORS,
  WEEKDAY_DISHA_SHOOL_ID,
} from './vastuShastra';
import { calculateVedicKundali, type KundaliData } from './vedicKundali';
import {
  calculateVedicPanchang,
  formatTimeShortHi,
  inspectMomentOfDay,
} from './vedicPanchang';
import type { CityLocation } from '../data/indianCities';
import { clampScore } from './jyotishCore';
import { degreeTransits } from './gocharDegree';
import { readThreeSigns, vargaStrength, vote, type ThreeSigns, placed } from './threeSigns';
import { calibrateScore } from './scoreCalibration';
import { AREAS } from './combinedVerdict';
import { FAMILY_AREA, TIER_ANCHOR, VOTE_ANCHOR, agreementOf, areaVerdict, averageVote, dashaSign, gocharSign, janmaSign, tierOf, type Agreement, type SignReading, type VerdictTier, VOTE_WORD } from './parashariVerdict';
import { SHASTRA_SOURCE, type ShastraSource } from './shastraSources';
import { calculateVimshottariDasha } from './vimshottariDasha';

export type ShastraCategoryGroup = 'vedic' | 'timing' | 'body' | 'remedy';

/** decides: नतीजा यही तय करते हैं; opinion: अलग राय; timing: दिन के भीतर समय चुनने में; extra: साथ की जानकारी; estimate: फ़ोटो नहीं, गिना नहीं */
export type ShastraRole = 'decides' | 'opinion' | 'timing' | 'extra' | 'estimate';
export const ROLE_LABEL: Record<ShastraRole, readonly [string, string]> = {
  decides: ['नतीजा यही तय करता है', 'Decides the result'],
  opinion: ['अलग राय', 'Separate opinion'],
  timing: ['दिन का समय चुनने में', 'Used to pick the time of day'],
  extra: ['साथ की जानकारी, नतीजे में नहीं', 'Extra information, not in the result'],
  estimate: ['फ़ोटो नहीं: सिर्फ़ अनुमान, गिना नहीं', 'No photo: only a guess, not counted'],
};
const ROLE_OF: Record<string, ShastraRole> = {
  'parashari-dasha': 'decides', 'gochar-sav': 'decides',
  'kp-system': 'opinion', jaimini: 'opinion', 'lal-kitab': 'opinion',
  'panchang-muhurat': 'timing', 'micro-timing': 'timing',
};

export interface ShastraSpanReading {
  id: string;
  targetSubView: BhavishyaSubViewId;
  category: ShastraCategoryGroup;
  nameHi: string;
  nameEn: string;
  /** नतीजे में इसकी भूमिका */
  role: ShastraRole;
  source: ShastraSource;
  score: number; // 0..100; सिर्फ़ रंग और क्रम के लिए
  status: 'favorable' | 'balanced' | 'caution';
  statusLabelHi: string;
  statusLabelEn: string;
  usesRealScan?: boolean;
  headlineHi: string;
  headlineEn: string;
  detailHi: string;
  detailEn: string;
  keyFactorHi: string;
  keyFactorEn: string;
  plainLanguageHi: string;
  plainLanguageEn: string;
  dailyLifeActionHi: string;
  dailyLifeActionEn: string;
}

export interface TimeSpanCheckpoint {
  isoDateTime: string;
  /** "सबसे अच्छा समय" जैसे टुकड़े का अंत */
  untilIso?: string;
  labelHi: string;
  labelEn: string;
  score: number;
  dashaLabelHi: string;
  dashaLabelEn: string;
  moonRashiHi: string;
  nakshatraHi: string;
  pakshiHi: string;
  pakshiEn: string;
  highlightHi: string;
  highlightEn: string;
  plainLanguageNoteHi: string;
  plainLanguageNoteEn: string;
  practicalStepHi: string;
  practicalStepEn: string;
}

export interface TimeSpanDomainVerdict {
  tier: VerdictTier;
  /** भाव, दशा और गोचर का तकनीकी आधार */
  basisHi: string;
  basisEn: string;
  id: 'career' | 'wealth' | 'relationships' | 'health' | 'spiritual';
  nameHi: string;
  nameEn: string;
  score: number;
  summaryHi: string;
  summaryEn: string;
  plainMeaningHi: string;
  plainMeaningEn: string;
  practicalStepHi: string;
  practicalStepEn: string;
}

export interface AllShastraTimeSpanReport {
  /** दशा, गोचर, वर्ग कुंडली कितने सहमत हैं */
  threeSigns: ThreeSigns;
  /** जन्म समय कच्चा हो तो क्या ध्यान रखें */
  timeNoteHi: string | null;
  timeNoteEn: string | null;
  startDateIso: string;
  endDateIso: string;
  spanLabelHi: string;
  spanLabelEn: string;
  spanKind: 'intraday' | 'multi-day' | 'multi-month';
  overallScore: number;
  verdictTier: VerdictTier;
  /** जन्म, दशा, गोचर: हर एक का मत और कारण */
  parashari: { janma: SignReading; dasha: SignReading; gochar: SignReading };
  /** पाराशरी के साथ केपी, जैमिनी, लाल किताब कितने सहमत */
  agreement: Agreement;
  verdictLabelHi: string;
  verdictLabelEn: string;
  favorableCount: number;
  balancedCount: number;
  cautionCount: number;
  formulaStr: string;
  finalHeadlineHi: string;
  finalHeadlineEn: string;
  finalVerdictStoryHi: string;
  finalVerdictStoryEn: string;
  laymanVerdictSummaryHi: string;
  laymanVerdictSummaryEn: string;
  dailyRoutineStepsHi: string[];
  dailyRoutineStepsEn: string[];
  peakWindow: TimeSpanCheckpoint;
  cautionWindow: TimeSpanCheckpoint;
  dashaRangeSummaryHi: string;
  dashaRangeSummaryEn: string;
  checkpoints: TimeSpanCheckpoint[];
  shastras: ShastraSpanReading[];
  domains: TimeSpanDomainVerdict[];
  dosHi: string[];
  dosEn: string[];
  dontsHi: string[];
  dontsEn: string[];
  remediesHi: string[];
  remediesEn: string[];
  /** सिंपल मोड के लिए वही नतीजा आम बोलचाल में, तकनीकी शब्दों के बिना */
  easy: { hi: EasySpanReading; en: EasySpanReading };
  usedRealScans: {
    palm: boolean;
    thumb: boolean;
    samudrika: boolean;
  };
}

export interface EasyArea {
  id: 'career' | 'wealth' | 'relationships' | 'health';
  name: string;
  score: number;
  text: string;
}

/** हर हिस्से की तीन हालत: अच्छा (68+), ठीक-ठाक (56+), संभलकर */
const EASY_AREAS: Record<EasyArea['id'], { name: [string, string]; good: [string, string]; mixed: [string, string]; care: [string, string] }> = {
  career: {
    name: ['काम', 'Work'],
    good: ['काम आगे बढ़ेगा, आपकी बात मानी जाएगी।', 'Work moves ahead and your word counts.'],
    mixed: ['काम चलता रहेगा, नतीजा थोड़ी देर से दिखेगा।', 'Work continues; results may come a bit late.'],
    care: ['रुकावट आ सकती है, एक समय में एक ही काम करें।', 'Expect some blocks; do one thing at a time.'],
  },
  wealth: {
    name: ['पैसा', 'Money'],
    good: ['पैसे की स्थिति अच्छी है, रुका पैसा मिल सकता है।', 'Money looks good; dues may come in.'],
    mixed: ['कमाई और खर्च बराबर रहेंगे, हिसाब रखें।', 'Income and spending balance out; keep track.'],
    care: ['खर्च बढ़ सकता है, उधार और बड़ी खरीदारी टालें।', 'Spending may rise; avoid loans and big buys.'],
  },
  relationships: {
    name: ['परिवार', 'Family'],
    good: ['घर में साथ और अपनापन मिलेगा।', 'Warmth and support at home.'],
    mixed: ['माहौल सामान्य है, बात करते रहें।', 'Things are normal; keep talking.'],
    care: ['छोटी बात बढ़ सकती है, नरमी से बोलें।', 'Small things may grow; speak gently.'],
  },
  health: {
    name: ['सेहत', 'Health'],
    good: ['शरीर में ताज़गी और ताकत रहेगी।', 'You should feel fresh and strong.'],
    mixed: ['सेहत ठीक है, नींद और खाना समय पर रखें।', 'Health is fine; keep sleep and meals on time.'],
    care: ['थकान हो सकती है, आराम को पहले रखें।', 'You may feel tired; put rest first.'],
  },
};

export interface EasySpanReading {
  /** चुनी हुई अवधि में काम, पैसा, परिवार, सेहत */
  areas: EasyArea[];
  verdict: string;
  dos: string[];
  donts: string[];
  remedies: string[];
  peakWhen: string;
  peakUse: string;
  cautionWhen: string;
  cautionUse: string;
}

/** "27 दिसंबर" या छोटी अवधि में "24 दिसंबर, शाम 4:30 बजे" */
export function formatEasyMoment(iso: string, withTime: boolean, isEn: boolean): string {
  const d = new Date(iso);
  const locale = isEn ? 'en-IN' : 'hi-IN-u-nu-latn';
  const day = d.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  if (!withTime) return day;
  const h = d.getHours();
  const clock = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (isEn) return `${day}, ${clock} ${h < 12 ? 'am' : 'pm'}`;
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात';
  return `${day}, ${part} ${clock} बजे`;
}

function formatEasyRange(w: { isoDateTime: string; untilIso?: string }, withTime: boolean, isEn: boolean): string {
  const from = formatEasyMoment(w.isoDateTime, withTime, isEn);
  if (!withTime || !w.untilIso) return from;
  const to = new Date(w.untilIso);
  const clock = `${to.getHours() % 12 || 12}:${String(to.getMinutes()).padStart(2, '0')}`;
  return isEn ? `${from} to ${clock}` : from.replace(/ बजे$/, ` से ${clock} बजे`);
}

function clamp(v: number, min = 24, max = 96): number {
  return clampScore(v, min, max);
}

function toStatus(score: number): ShastraSpanReading['status'] {
  if (score >= 68) return 'favorable';
  if (score >= 54) return 'balanced';
  return 'caution';
}

function formatSpanDuration(
  start: Date,
  end: Date
): { hi: string; en: string; kind: AllShastraTimeSpanReport['spanKind'] } {
  const diffMs = Math.max(60_000, end.getTime() - start.getTime());
  const totalHours = diffMs / 3_600_000;
  const totalDays = totalHours / 24;

  if (totalHours <= 36) {
    const hrs = Math.max(1, Math.round(totalHours));
    return {
      hi: `${hrs} घंटे की सूक्ष्म अवधि`,
      en: `${hrs}-hour intraday window`,
      kind: 'intraday',
    };
  }
  if (totalDays <= 45) {
    const days = Math.max(1, Math.round(totalDays));
    return {
      hi: `${days} दिनों का कालखंड`,
      en: `${days}-day window`,
      kind: 'multi-day',
    };
  }
  const months = Math.max(2, Math.round(totalDays / 30.4375));
  return {
    hi: `${months} माह (${Math.round(totalDays)} दिन) का दीर्घकालखंड`,
    en: `${months}-month span (${Math.round(totalDays)} days)`,
    kind: 'multi-month',
  };
}

function formatLocalLabel(d: Date, isIntraday: boolean): { hi: string; en: string } {
  const day = d.getDate();
  const mon = d.getMonth() + 1;
  const yr = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const datePart = `${day}/${mon}/${String(yr).slice(2)}`;
  if (isIntraday) {
    return { hi: `${datePart} · ${hh}:${mm}`, en: `${datePart} · ${hh}:${mm}` };
  }
  return { hi: datePart, en: datePart };
}

export interface ComputeAllShastraTimeSpanParams {
  startDateTime: Date;
  endDateTime: Date;
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  profile: {
    name: string;
    birthDateStr: string;
    birthTimeStr: string;
    isDefault?: boolean;
    timeTrust?: TimeTrust;
  };
  birthCity: CityLocation;
  currentCity: CityLocation;
  languageMode: AppLanguageMode;
}

/** योगिनी दशा किस ओर है: योगिनी का स्वभाव और उसका स्वामी जन्म कुंडली में कितना मज़बूत है */
function yoginiVote(kundali: KundaliData, at: Date) {
  const [y, mo, d] = kundali.birthDateStr.split('-').map(Number);
  const [h, m] = kundali.birthTimeStr.split(':').map(Number);
  const now = yoginiAt(kundali.planets.find((p) => p.key === 'moon')?.siderealLon ?? 0, new Date(y, mo - 1, d, h, m).getTime(), at.getTime());
  const worth = ({ lord, nature }: typeof now.main) => nature * 12 + (placed(lord, kundali.planets.find((p) => p.key === lord)?.rashiIndex ?? 0) - 62) * 0.6;
  return { vote: vote(worth(now.main) * 0.6 + worth(now.sub) * 0.4, 5, -5), hi: `${now.main.hi}–${now.sub.hi}`, en: `${now.main.en}–${now.sub.en}` };
}

/** साफ़ झुकाव हो तभी मत; वरना बीच का */
const leaning = (v: number, need: number): 1 | 0 | -1 => (v >= need ? 1 : v <= -need ? -1 : 0);

export function evaluateAllShastrasForTimeSpan(
  params: ComputeAllShastraTimeSpanParams
): AllShastraTimeSpanReport {
  const rawStart = params.startDateTime;
  const rawEnd = params.endDateTime;
  const start = rawStart.getTime() <= rawEnd.getTime() ? rawStart : rawEnd;
  const end = rawStart.getTime() <= rawEnd.getTime() ? rawEnd : rawStart;

  const { kundali, ashtakavargaReport, profile, birthCity, currentCity } = params;
  const spanMeta = formatSpanDuration(start, end);
  const isIntraday = spanMeta.kind === 'intraday';

  const natalMoon = kundali.planets.find((p) => p.key === 'moon');
  const natalSun = kundali.planets.find((p) => p.key === 'sun');
  const natalMoonRashiIdx = natalMoon?.rashiIndex ?? 0;
  const janmaNakshatraIdx = natalMoon?.nakshatraIndex ?? 0;
  const birthIsShukla =
    natalMoon && natalSun
      ? ((natalMoon.siderealLon - natalSun.siderealLon + 360) % 360) < 180
      : true;

  // एक दिन की अवधि में हर आधे घंटे (छोटी अवधि में हर 15 मिनट) की अलग जाँच; लंबी अवधि में कुछ चुने हुए दिन
  const spanMin = (end.getTime() - start.getTime()) / 60_000;
  const slotMin = spanMin <= 360 ? 15 : 30;
  const slotCount = isIntraday ? Math.max(2, Math.round(spanMin / slotMin)) : 0;
  const sampleCount = isIntraday ? slotCount : spanMeta.kind === 'multi-day' ? Math.min(31, Math.max(7, Math.round(spanMin / 1440) + 1)) : 12;
  const sampleDates: Date[] = [];
  for (let i = 0; i < sampleCount; i++) {
    sampleDates.push(
      isIntraday
        ? new Date(start.getTime() + i * slotMin * 60_000)
        : new Date(start.getTime() + (i / (sampleCount - 1)) * (end.getTime() - start.getTime()))
    );
  }

  const midDate = new Date((start.getTime() + end.getTime()) / 2);

  // Sample core dynamic time-bound engines across checkpoints
  const dashaConfig = {
    birthDateStr: profile.birthDateStr,
    birthTimeStr: profile.birthTimeStr,
    cityId: birthCity.id,
    cityNameHi: birthCity.nameHi,
    tzOffset: birthCity.tzOffset,
    isDefault: Boolean(profile.isDefault),
  };

  interface CheckpointCalc {
    date: Date;
    triReport: ReturnType<typeof buildUnifiedLifeForecastReport>;
    dasha: ReturnType<typeof calculateVimshottariDasha>;
    panchang: ReturnType<typeof calculateVedicPanchang>;
    rashifal: ReturnType<typeof computeDailyRashifal>;
    moment: ReturnType<typeof inspectMomentOfDay>;
    pakshi: ReturnType<typeof buildPanchapakshiSchedule>;
    personalCycle: ReturnType<typeof calculatePersonalCycle>;
    compositePointScore: number;
    degrees: ReturnType<typeof degreeTransits>;
    /** उस समय का आकाश */
    sky: KundaliData;
    /** इस हिस्से का कोई भाग राहु काल जैसे अशुभ समय में है */
    bad: boolean;
  }

  // ग्रह धीरे चलते हैं: भारी गणना हर 3 घंटे के खंड पर एक बार, समय वाली गणना हर हिस्से पर
  const skyCache = new Map<string, Pick<CheckpointCalc, 'dasha' | 'triReport' | 'degrees' | 'sky'>>();
  const skyAt = (dt: Date) => {
    const at = isIntraday ? new Date(Math.floor(dt.getTime() / 10_800_000) * 10_800_000 + 5_400_000) : dt;
    const key = at.toISOString();
    const known = skyCache.get(key);
    if (known) return known;
    const transitChart = calculateVedicKundali({
      name: 'कालखंड गोचर',
      birthDateStr: `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`,
      birthTimeStr: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`,
      city: currentCity,
      referenceDate: at,
    });
    const dasha = calculateVimshottariDasha(dashaConfig, at);
    const made = {
      dasha,
      sky: transitChart,
      degrees: degreeTransits(kundali, transitChart),
      triReport: buildUnifiedLifeForecastReport({ kundali, transitKundali: transitChart, dasha, ashtakavargaReport, selectedDate: at }),
    };
    skyCache.set(key, made);
    return made;
  };
  const panchangCache = new Map<string, ReturnType<typeof calculateVedicPanchang>>();
  const panchangAt = (dt: Date) => {
    const key = dt.toDateString();
    if (!panchangCache.has(key)) panchangCache.set(key, calculateVedicPanchang(dt, currentCity));
    return panchangCache.get(key)!;
  };

  const dayCache = new Map<string, { rashifal: CheckpointCalc['rashifal']; schedule: CheckpointCalc['pakshi']; personalCycle: CheckpointCalc['personalCycle'] }>();
  const dayAt = (dt: Date) => {
    const key = dt.toDateString();
    const known = dayCache.get(key);
    if (known) return known;
    const panchang = panchangAt(dt);
    const made = {
      rashifal: computeDailyRashifal(panchang, natalMoonRashiIdx, janmaNakshatraIdx),
      schedule: buildPanchapakshiSchedule({ panchang, janmaNakshatraIndex: janmaNakshatraIdx, birthIsShukla, nowMinutes: 720 }),
      personalCycle: calculatePersonalCycle(kundali.birthDateStr, dt),
    };
    dayCache.set(key, made);
    return made;
  };

  const cpCalcs: CheckpointCalc[] = sampleDates.map((dt) => {
    const slotStart = dt.getHours() * 60 + dt.getMinutes();
    const minuteOfDay = isIntraday ? slotStart + slotMin / 2 : slotStart;
    const { dasha, triReport, degrees, sky } = skyAt(dt);
    const panchang = panchangAt(dt);
    const bad =
      isIntraday &&
      panchang.ashubhKaals.some(
        (k) => k.quality === 'ashubh' && Math.min(k.endMinutes, slotStart + slotMin) - Math.max(k.startMinutes, slotStart) > 3
      );
    const { rashifal, schedule, personalCycle } = dayAt(dt);
    const moment = inspectMomentOfDay(panchang, minuteOfDay);
    const clock = minuteOfDay < schedule.slots[0].startMinutes ? minuteOfDay + 1440 : minuteOfDay;
    const currentSlot = schedule.slots.find((x) => clock >= x.startMinutes && clock < x.endMinutes) ?? schedule.slots[0];
    const pakshi = { ...schedule, currentSlot, currentSubSlot: currentSlot.subSlots?.find((x) => clock >= x.startMinutes && clock < x.endMinutes) };

    const panchangScore =
      rashifal.forecast.toneLevel === 'uttam'
        ? 88
        : rashifal.forecast.toneLevel === 'shubh'
          ? 77
          : 56;
    const taraBonus =
      rashifal.tarabala?.quality === 'shubh'
        ? 6
        : rashifal.tarabala?.quality === 'sanyam'
          ? -7
          : 0;
    const muhuratShift =
      moment.overallQuality === 'ati-shubh'
        ? 8
        : moment.overallQuality === 'shubh'
          ? 5
          : moment.overallQuality === 'ashubh'
            ? -8
            : 0;
    // याम की अवस्था के साथ उसके भीतर के छोटे हिस्से की अवस्था भी
    const pakshiPct = pakshi.currentSlot.activity.strengthPct * 0.65 + (pakshi.currentSubSlot?.subActivity.strengthPct ?? pakshi.currentSlot.activity.strengthPct) * 0.35;
    const pakshiScore = clamp(Math.round(pakshiPct * 0.72 + 22));

    const pointScore = clamp(
      Math.round(
        (triReport.overallScore + degrees.shift) * 0.6 +
          (panchangScore + taraBonus + muhuratShift) * 0.3 +
          pakshiScore * 0.1
      )
    );

    return {
      date: dt,
      triReport,
      dasha,
      panchang,
      rashifal,
      moment,
      pakshi,
      personalCycle,
      compositePointScore: pointScore,
      degrees,
      sky,
      bad,
    };
  });

  const midCalc = cpCalcs[Math.floor(cpCalcs.length / 2)];

  // Track unique Dasha transitions across the span
  const uniqueDashas: string[] = [];
  const uniqueDashasEn: string[] = [];
  for (const cp of cpCalcs) {
    const labelHi = `${cp.dasha.activeMahadasha.planet.nameHi}–${cp.dasha.activeAntardasha.planet.nameHi}`;
    const labelEn = `${cp.dasha.activeMahadasha.planet.key}–${cp.dasha.activeAntardasha.planet.key}`;
    if (!uniqueDashas.includes(labelHi)) uniqueDashas.push(labelHi);
    if (!uniqueDashasEn.includes(labelEn)) uniqueDashasEn.push(labelEn);
  }

  // Static + Mid-point Shastras
  const atStart = shastraReports(kundali, ashtakavargaReport, start);
  const atMid = shastraReports(kundali, ashtakavargaReport, midDate);
  const kpMid = atMid.kp();
  const lalKitabStart = atStart.lalKitab();
  const lalKitabEnd = shastraReports(kundali, ashtakavargaReport, end).lalKitab();
  const tevaList = diagnoseLalKitabTevas(kundali);
  const jaimini = calculateJaiminiProfile(kundali);
  const nandiNadi = atMid.nadi();
  const ayurJyotish = atMid.ayur();
  const numerology = atMid.numerology();
  const chougan = computeChouganDestinyCross(kundali);
  const foreheadLines = computeForeheadLines(kundali);
  const samudrika = analyzeSamudrikaVidya(faceSelectionFor(kundali, loadBodyScans()));
  const realTimeMid = computeDailyRealTimeSync(
    midDate.getHours() * 60 + midDate.getMinutes(),
    midCalc.panchang
  );

  // Check if user has real saved Palm / Thumb scans on device
  // दोनों हाथ हों तो दोनों का औसत; लिखा हुआ नतीजा दाएँ (कर्म वाले) हाथ का
  const scans = loadBodyScans();
  const bothPalms = [scans.rightPalm, scans.leftPalm].filter((r) => r !== undefined);
  const latestPalm = bothPalms[0];
  const fallbackPalm = analyzeHastarekha(getRecommendedPalmSelection(kundali));
  const palmUsedReal = Boolean(latestPalm?.isValidHand);

  const latestThumb = scans.thumb ? { result: scans.thumb } : undefined;
  const fallbackThumbId = getRecommendedThumbPattern(kundali);
  const thumbUsedReal = latestThumb !== undefined;
  const effectiveThumbMeta = latestThumb
    ? THUMB_PATTERNS[latestThumb.result.primaryPattern]
    : THUMB_PATTERNS[fallbackThumbId];

  const latestSamudrika = scans.face ? { result: scans.face } : undefined;
  const samudrikaUsedReal = latestSamudrika !== undefined;

  // Aggregate scores per Shastra across checkpoints
  const avgPanchangScore = calibrateScore('panchang-muhurat', Math.round(
    cpCalcs.reduce((s, c) => {
      const base =
        c.rashifal.forecast.toneLevel === 'uttam'
          ? 86
          : c.rashifal.forecast.toneLevel === 'shubh'
            ? 76
            : 56;
      const tara =
        c.rashifal.tarabala?.quality === 'shubh'
          ? 6
          : c.rashifal.tarabala?.quality === 'sanyam'
            ? -6
            : 0;
      const muh =
        c.moment.overallQuality === 'ati-shubh'
          ? 7
          : c.moment.overallQuality === 'shubh'
            ? 4
            : c.moment.overallQuality === 'ashubh'
              ? -7
              : 0;
      return s + clamp(base + tara + muh);
    }, 0) / cpCalcs.length
  ));

  // जन्म, दशा, गोचर: नियमों के मत, अवधि के हर अलग आकाश पर
  const skies = [...new Map(cpCalcs.map((c) => [c.sky, c])).values()];
  const janma = janmaSign(kundali);
  const dashaReads = skies.map((c) => dashaSign(kundali, c.dasha));
  const gocharReads = skies.map((c) => gocharSign(kundali, c.sky, ashtakavargaReport));
  const at = Math.floor(skies.length / 2);
  const dashaRead: SignReading = { ...dashaReads[at], vote: averageVote(dashaReads.map((r) => r.vote)) };
  const gocharRead: SignReading = { ...gocharReads[at], vote: averageVote(gocharReads.map((r) => r.vote)) };
  const avgDashaScore = VOTE_ANCHOR[dashaRead.vote];
  const avgGocharSavScore = VOTE_ANCHOR[gocharRead.vote];

  const over = (pick: (c: CheckpointCalc) => number) => skies.reduce((t, c) => t + pick(c), 0) / skies.length;
  const lordsOf = (c: CheckpointCalc) => [c.dasha.activeMahadasha.planet.key, c.dasha.activeAntardasha.planet.key, c.dasha.activePratyantardasha.planet.key];
  // केपी: दशा के ग्रह और गोचर 2, 6, 10, 11 के कार्येश ज़्यादा हैं या 5, 8, 9, 12 के (50 = बराबर)
  const kpVote = leaning(over((c) => kpNow(kundali, kpMid, lordsOf(c), c.sky, KP_CAREER)) - 50, 5);
  const kpScore = VOTE_ANCHOR[kpVote];
  const kpGood = kpVote === 1;

  // लाल किताब: वर्षफल में नेक बैठे ग्रह और कमज़ोर बैठे ग्रह, कौन ज़्यादा
  const lkBalance = (suite: typeof lalKitabStart) =>
    suite.varshaphalShifts.reduce((t, v) => t + (v.annualVerdict === 'good' ? 1 : v.annualVerdict === 'challenging' ? -1 : 0), 0);
  const lkVote = leaning((lkBalance(lalKitabStart) + lkBalance(lalKitabEnd)) / 2, 2);
  const lkScore = VOTE_ANCHOR[lkVote];
  const lkNekStart = lalKitabStart.baseReport.planets.filter((p) => p.verdict === 'good').length;
  const lkVarshaStart = lalKitabStart.varshaphalShifts.filter((v) => v.annualVerdict === 'good').length;
  const activeTevaIssues = tevaList.filter((t) => t.active).length;

  const atmakaraka = jaimini.charaKarakas[0];
  const jaiminiAt = jaiminiNow(kundali, jaimini, midCalc.date);
  // जैमिनी: चर दशा की राशि पर शुभ असर ज़्यादा या पाप (60 = बराबर)
  const jaiminiVote = leaning(over((c) => jaiminiNow(kundali, jaimini, c.date).score) - 60, 5);
  const jaiminiScore = VOTE_ANCHOR[jaiminiVote];

  const nadiScore = calibrateScore('nandi-nadi', over((c) => nadiNow(kundali, c.sky)));

  const avgNumScore = calibrateScore('numerology', Math.round(
    cpCalcs.reduce((s, c) => {
      const pyBoost = [1, 3, 5, 6, 8, 9].includes(c.personalCycle.personalYear) ? 6 : 0;
      const pmBoost = [1, 3, 5, 6, 8].includes(c.personalCycle.personalMonth) ? 5 : 0;
      return s + clamp(Math.round(numerology.harmonyScore * 0.82) + pyBoost + pmBoost);
    }, 0) / cpCalcs.length
  ));

  const avgPakshiScore = Math.round(
    cpCalcs.reduce(
      (s, c) => s + clamp(Math.round(c.pakshi.currentSlot.activity.strengthPct * 0.75 + 20)),
      0
    ) / cpCalcs.length
  );
  const microTimingScore = calibrateScore('micro-timing', avgPakshiScore);

  const palmScore = calibrateScore('hastarekha', bothPalms.length > 0
    ? bothPalms.reduce((t, p) => t + palmMeaning(p.lineMappings, p.majorLines), 0) / bothPalms.length
    : palmMeaning(getRecommendedPalmSelection(kundali)));

  const thumbScore = calibrateScore('angootha', thumbUsedReal
    ? clamp(
        Math.round(
          // पहचान कितनी पक्की है, यह भाग्य का अंक नहीं; पैटर्न का अपना फल और यव का चिह्न गिना जाता है
          effectiveThumbMeta.verdict.goodPct * 0.85 + (latestThumb.result.yavaStatus === 'clear' ? 90 : 70) * 0.15
        )
      )
    : clamp(effectiveThumbMeta.verdict.goodPct));

  const samudrikaScore = calibrateScore('samudrika-forehead', samudrikaUsedReal
    ? clamp(
        Math.round(
          latestSamudrika.result.overallHarmonyScore * 0.58 +
            (latestSamudrika.result.facial.triBhag?.balanceScore ?? latestSamudrika.result.facial.goldenRatioScore) * 0.22 +
            (foreheadLines[0]?.score ?? 75) * 0.2
        )
      )
    : clamp(
        Math.round((samudrika.verdict.goodPct + (foreheadLines[0]?.score ?? 75)) / 2)
      ));

  const ayurVitalityScore = clamp(
    Math.round(
      92 -
        (Math.abs(ayurJyotish.vataScore - 33) +
          Math.abs(ayurJyotish.pittaScore - 33) +
          Math.abs(ayurJyotish.kaphaScore - 34)) *
          0.45
    )
  );
  const ayurScore = calibrateScore('ayur-jyotish', clamp(
    Math.round(
      ayurVitalityScore * 0.65 +
        (midCalc.triReport.domainForecasts.find((d) => d.id === 'health')?.unifiedScore ?? 72) * 0.35
    )
  ));

  // वास्तु: सिर्फ़ दिशा और भावों का संतुलन; रमल और चीनी राशि इसमें नहीं मिलाए जाते
  const personalDirId = getPersonalLagnaVastuDirection(kundali.lagnaRashiIndex);
  const personalDirObj = VASTU_SECTORS.find((v) => v.id === personalDirId);
  // कितने प्रतिशत दिन दिशा-शूल है (एक ही दिन के कई हिस्से अलग-अलग दिन न गिने जाएँ)
  const dishaShoolMatches = Math.round(
    (cpCalcs.filter((c) => WEEKDAY_DISHA_SHOOL_ID[c.panchang.weekdayIndex] === personalDirId).length / cpCalcs.length) * 100
  );
  const globalVastuScore = calibrateScore('global-vastu', vastuNow(kundali, chougan.overallBalanceScore, dishaShoolMatches / 100));

  // Build 14 Shastra Span Readings
  const drafts: Omit<ShastraSpanReading, 'role' | 'source'>[] = [
    {
      id: 'parashari-dasha',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'पाराशरी कुंडली व विंशोत्तरी दशा',
      nameEn: 'Parashari Kundali & Vimshottari Dasha',
      score: avgDashaScore,
      status: toStatus(avgDashaScore),
      statusLabelHi: avgDashaScore >= 68 ? 'प्रबल पक्ष' : avgDashaScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: avgDashaScore >= 68 ? 'Favorable' : avgDashaScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi:
        uniqueDashas.length > 1
          ? `अवधि में दशा परिवर्तन: ${uniqueDashas.join(' → ')}`
          : `सक्रिय दशा: ${uniqueDashas[0]}`,
      headlineEn:
        uniqueDashasEn.length > 1
          ? `Dasha transition in span: ${uniqueDashasEn.join(' -> ')}`
          : `Active Dasha: ${uniqueDashasEn[0]}`,
      detailHi: `${dashaRead.reasonHi}। जन्म का वादा: ${janma.reasonHi}`,
      detailEn: `${dashaRead.reasonEn}. Birth promise: ${janma.reasonEn}`,
      keyFactorHi: `${kundali.avakahada.lagnaRashiHi} लग्न · षड्बल समन्वय`,
      keyFactorEn: `Lagna ${kundali.lagnaRashiIndex + 1} · Shadbala active`,
      plainLanguageHi:
        avgDashaScore >= 68
          ? `सरल शब्दों में: आपकी जीवन-दशा (${uniqueDashas[0]}) इस समय मुख्य इंजन की तरह काम पूरा करवाने के पक्ष में है—मेहनत का फल अपेक्षाकृत जल्दी दिखेगा।`
          : `सरल शब्दों में: आपकी दशा धीमे और संभलकर आगे बढ़ने का संकेत दे रही है—इस अवधि में शॉर्टकट की बजाय नियमित अभ्यास फल देगा।`,
      plainLanguageEn:
        avgDashaScore >= 68
          ? `In plain words: your active life period (${uniqueDashasEn[0]}) acts like a strong tailwind—consistent effort brings faster visible recognition.`
          : `In plain words: your active life period asks for steady pacing rather than shortcuts—preparation and patience pay off best.`,
      dailyLifeActionHi:
        avgDashaScore >= 68
          ? 'सुबह अपने दिन के सबसे महत्वपूर्ण १–२ लक्ष्य तय करें और लंबित प्रस्ताव, इंटरव्यू या बड़े काम बिना टाले आगे बढ़ाएँ।'
          : 'रोज़ केवल १ मुख्य काम चुनकर पूरा करें, ज़रूरी कागज़ात की दो बार जाँच करें और कार्यभार संतुलित रखें।',
      dailyLifeActionEn:
        avgDashaScore >= 68
          ? 'Pick your top 1–2 priorities every morning and push important proposals, applications, or leadership talks forward without delay.'
          : 'Focus on finishing one key priority daily, double-check paperwork, and avoid overloading your weekly calendar.',
    },
    {
      id: 'gochar-sav',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'ग्रह गोचर व अष्टकवर्ग (SAV/BAV)',
      nameEn: 'Gochar Transits & Ashtakavarga',
      score: avgGocharSavScore,
      status: toStatus(avgGocharSavScore),
      statusLabelHi: avgGocharSavScore >= 68 ? 'प्रबल पक्ष' : avgGocharSavScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: avgGocharSavScore >= 68 ? 'Favorable' : avgGocharSavScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: `गोचर वेध + ${ashtakavargaReport.totalSavBindus}/337 SAV बिंदु संतुलन`,
      headlineEn: `Transit Vedha + ${ashtakavargaReport.totalSavBindus}/337 SAV Bindu alignment`,
      detailHi: gocharRead.reasonHi,
      detailEn: gocharRead.reasonEn,
      keyFactorHi: midCalc.degrees.hits[0]?.noteHi ?? midCalc.triReport.pillars[2].headlineHi,
      keyFactorEn: midCalc.degrees.hits[0]?.noteEn ?? midCalc.triReport.pillars[2].headlineEn,
      plainLanguageHi:
        avgGocharSavScore >= 68
          ? 'सरल भाषा में: वर्तमान आसमानी ग्रह (गोचर) आपकी जन्म कुंडली के मजबूत घरों को छू रहे हैं, इसलिए बाहरी परिस्थितियाँ और लोग सहयोगी रहेंगे।'
          : 'सरल भाषा में: बाहरी माहौल में थोड़ा खिंचाव या देरी संभव है—किसी काम का तुरंत परिणाम न मिले तो धैर्य बनाए रखें।',
      plainLanguageEn:
        avgGocharSavScore >= 68
          ? 'In plain words: today’s sky transits pass through your chart’s well-supported houses, so external timing and people tend to cooperate.'
          : 'In plain words: outer circumstances may feel slightly slower or tighter—treat minor delays as cues to refine details, not failure.',
      dailyLifeActionHi:
        avgGocharSavScore >= 68
          ? 'नेटवर्किंग, ग्राहकों से बातचीत और रुकी हुई सरकारी/व्यावसायिक फाइलों को आगे बढ़ाने के लिए यह अच्छा समय है।'
          : 'बड़े बदलाव या नौकरी/पैसे से जुड़े अचानक जोखिम टालें और हर मीटिंग से पहले बैकअप समय रखकर निकलें।',
      dailyLifeActionEn:
        avgGocharSavScore >= 68
          ? 'Use this window for client outreach, follow-ups on pending approvals, and collaborative meetings.'
          : 'Avoid sudden high-risk pivots; keep buffer time before travel or meetings and confirm commitments in writing.',
    },
    {
      id: 'panchang-muhurat',
      targetSubView: 'panch-pakshi',
      category: 'timing',
      nameHi: 'पंचांग, ताराबल, चन्द्रबल व मुहूर्त',
      nameEn: 'Panchang, Tarabala & Muhurat',
      score: avgPanchangScore,
      status: toStatus(avgPanchangScore),
      statusLabelHi: avgPanchangScore >= 68 ? 'शुभ योग' : avgPanchangScore >= 54 ? 'मध्यम' : 'संयम',
      statusLabelEn: avgPanchangScore >= 68 ? 'Shubha' : avgPanchangScore >= 54 ? 'Moderate' : 'Caution',
      headlineHi: `${midCalc.panchang.limbs[0].nameHi} · ${midCalc.panchang.limbs[2].nameHi} (${midCalc.rashifal.tarabala?.nameHi ?? 'ताराबल'})`,
      headlineEn: `${midCalc.panchang.limbs[0].nameHi} · ${midCalc.panchang.limbs[2].nameHi} Moon Transit H${midCalc.rashifal.gocharHouse}`,
      detailHi: `${midCalc.rashifal.forecast.summaryHi} (चन्द्र गोचर भाव ${midCalc.rashifal.gocharHouse} · ${midCalc.moment.overallLabelHi})`,
      detailEn: `Transit Moon in house ${midCalc.rashifal.gocharHouse} from natal Moon; ${midCalc.moment.summaryHi}`,
      keyFactorHi: midCalc.rashifal.abhijit
        ? `अभिजीत: ${formatTimeShortHi(midCalc.rashifal.abhijit.startMinutes)}–${formatTimeShortHi(midCalc.rashifal.abhijit.endMinutes)}`
        : midCalc.moment.overallLabelHi,
      keyFactorEn: midCalc.moment.overallLabelHi,
      plainLanguageHi: `सरल अर्थ: पंचांग दिन के 'ट्रैफ़िक सिग्नल' जैसा है—${midCalc.panchang.limbs[0].nameHi} और चन्द्रमा की स्थिति मन के मूड व कार्य की सहजता तय करती है।`,
      plainLanguageEn: `In plain words: Panchang acts like daily weather & traffic lights—today’s Moon in House ${midCalc.rashifal.gocharHouse} shapes emotional ease and timing flow.`,
      dailyLifeActionHi: midCalc.rashifal.abhijit
        ? `ज़रूरी कॉल, खरीदारी या नई शुरुआत दोपहर अभिजीत मुहूर्त (${formatTimeShortHi(midCalc.rashifal.abhijit.startMinutes)}–${formatTimeShortHi(midCalc.rashifal.abhijit.endMinutes)}) में रखें और राहुकाल में नियमित काम ही करें।`
        : 'नया काम सुबह के शांत व शुभ चौघड़िया में शुरू करें और राहुकाल के दौरान केवल रूटीन काम निपटाएँ।',
      dailyLifeActionEn: midCalc.rashifal.abhijit
        ? `Schedule key calls, purchases, or starts around Abhijit (${formatTimeShortHi(midCalc.rashifal.abhijit.startMinutes)}–${formatTimeShortHi(midCalc.rashifal.abhijit.endMinutes)}) and stick to routine tasks during Rahu Kaal.`
        : 'Launch important calls in the clean morning window and keep Rahu Kaal reserved for routine admin work.',
    },
    {
      id: 'kp-system',
      targetSubView: 'nakshatra-kp',
      category: 'vedic',
      nameHi: 'कृष्णमूर्ति पद्धति (KP 249 उप-स्वामी)',
      nameEn: 'KP System (249 Sub-Lords)',
      score: kpScore,
      status: toStatus(kpScore),
      statusLabelHi: kpScore >= 68 ? 'सकारात्मक' : kpScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: kpScore >= 68 ? 'Favorable' : kpScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: kpGood
        ? 'कार्येश उपनक्षत्र स्वामी कार्य-सिद्धि के पक्ष में'
        : 'मिश्रित उपनक्षत्र संकेत — स्पष्ट शर्तें लाभकारी',
      headlineEn: kpGood
        ? 'Ruling Sub-Lords signal fruitful execution'
        : 'Mixed Sub-Lord significators — verify fine print',
      detailHi: 'भाव 2, 6, 10, 11 के KP कार्येश, चल रही दशा और गोचर चन्द्र के उप-स्वामी मिलाकर पढ़ा गया; 5, 8, 9, 12 के कार्येश इसके उलट गिने गए।',
      detailEn: 'KP significators of houses 2, 6, 10, 11 are read with the running dasha and the transiting Moon; houses 5, 8, 9, 12 count against.',
      keyFactorHi: `KP की राय: ${VOTE_WORD[kpVote][0]}`,
      keyFactorEn: `KP view: ${VOTE_WORD[kpVote][1]}`,
      plainLanguageHi: kpGood
        ? 'आम भाषा में: KP पद्धति सीधे "हाँ या ना" के करीब परिणाम दिखाती है—इस अवधि में आपके ठोस काम, आवेदन या सौदे परिणाम देने के मूड में हैं।'
        : 'आम भाषा में: परिणाम मिलने में एक अतिरिक्त चरण या शर्त जुड़ सकती है—पहली बार में स्पष्ट नियम लिखकर काम करना सुरक्षित रहेगा।',
      plainLanguageEn: kpGood
        ? 'In plain words: KP checks crisp yes/no outcome odds—your practical efforts, negotiations, and filings lean toward measurable delivery.'
        : 'In plain words: outcomes may require one extra verification loop—clear terms and written follow-ups prevent last-minute rework.',
      dailyLifeActionHi: kpGood
        ? 'दस्तावेज़ जमा करने, वेतन/फीस वार्ता करने या किसी स्पष्ट निर्णय पर अंतिम मोहर लगाने के लिए कदम बढ़ाएँ।'
        : 'ईमेल, एग्रीमेंट और बिल के बारीक नियम पढ़कर ही हामी भरें; मौखिक वादे पर निर्भर न रहें।',
      dailyLifeActionEn: kpGood
        ? 'Move ahead with submitting applications, pricing discussions, or finalizing clear decisions.'
        : 'Read contract fine print, invoice terms, and deadlines twice before signing off.',
    },
    {
      id: 'lal-kitab',
      targetSubView: 'lal-kitab',
      category: 'remedy',
      nameHi: 'लाल किताब १९३९ (वर्षफल व तेवा)',
      nameEn: 'Lal Kitab 1939 (Varshaphal & Teva)',
      score: lkScore,
      status: toStatus(lkScore),
      statusLabelHi: lkScore >= 68 ? 'नेक प्रभाव' : lkScore >= 54 ? 'मिश्रित' : 'उपाय योग्य',
      statusLabelEn: lkScore >= 68 ? 'Nek (Benefic)' : lkScore >= 54 ? 'Mixed' : 'Needs Remedy',
      headlineHi:
        lalKitabStart.runningAge !== lalKitabEnd.runningAge
          ? `अवधि में वर्षफल आयु परिवर्तन: ${lalKitabStart.runningAge} → ${lalKitabEnd.runningAge} वर्ष`
          : `वर्षफल आयु ${lalKitabStart.runningAge}: ${lkVarshaStart} ग्रह शुभ फल में`,
      headlineEn:
        lalKitabStart.runningAge !== lalKitabEnd.runningAge
          ? `Varshaphal birthday shift in span: Age ${lalKitabStart.runningAge} -> ${lalKitabEnd.runningAge}`
          : `Varshaphal Age ${lalKitabStart.runningAge}: ${lkVarshaStart} planets supportive`,
      detailHi: `${lkNekStart} जन्म-नेक ग्रह व ${activeTevaIssues > 0 ? `${activeTevaIssues} सक्रिय तेवा दोष (सरल घरेलू उपाय से शांत)` : 'स्वच्छ तेवा स्थिति'}।`,
      detailEn: `${lkNekStart} natal Nek planets; ${activeTevaIssues > 0 ? `${activeTevaIssues} active Teva pattern(s) mitigated via simple home upaay.` : 'clean Teva chart alignment.'}`,
      keyFactorHi: `ऋण जाँच व सुप्त ग्रह स्थिति सक्रिय`,
      keyFactorEn: `Karmic Rin & Sleeping-Planet audit included`,
      plainLanguageHi: `सरल अर्थ: लाल किताब आपके घर-परिवार के व्यवहार, आदतों और वार्षिक भाव-बदलाव (आयु ${lalKitabStart.runningAge}) को देखती है—छोटे अच्छे कर्म सीधे भाग्य बदलते हैं।`,
      plainLanguageEn: `In plain words: Lal Kitab links your yearly house shifts (Age ${lalKitabStart.runningAge}) with everyday household habits—simple ethical acts keep luck flowing.`,
      dailyLifeActionHi:
        lalKitabStart.baseReport.challengingPlanets[0]?.lalKitabHomeRemediesHi[0] ??
        'घर में अनुपयोगी कबाड़ या टूटी चीज़ें हटाएँ, माता-पिता/बड़ों का सम्मान करें और चिड़ियों को दाना डालें।',
      dailyLifeActionEn:
        'Keep your entryway and workspace clutter-free, respect elders/mentors daily, and practice simple charity such as feeding birds.',
    },
    {
      id: 'jaimini',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'महर्षि जैमिनी सूत्र (चर दशा)',
      nameEn: 'Jaimini Sutram (Chara Dasha)',
      score: jaiminiScore,
      status: toStatus(jaiminiScore),
      statusLabelHi: jaiminiScore >= 68 ? 'उन्नत' : jaiminiScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: jaiminiScore >= 68 ? 'Strong' : jaiminiScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: `चर दशा: ${jaiminiAt.labelHi} · आत्मकारक ${atmakaraka?.planetHi ?? 'सूर्य'}`,
      headlineEn: `Chara Dasha: ${jaiminiAt.labelEn} · Atmakaraka ${atmakaraka?.planetKey ?? 'sun'}`,
      detailHi: `इस अवधि में ${jaiminiAt.labelHi} राशि की चर दशा है। इन राशियों पर बैठे और उन्हें देखने वाले ग्रहों से राय: ${VOTE_WORD[jaiminiVote][0]}।`,
      detailEn: `The Chara Dasha of ${jaiminiAt.labelEn} runs in this period. Planets in or aspecting these signs: ${VOTE_WORD[jaiminiVote][1]}.`,
      keyFactorHi: `कारकांश व ${jaimini.arudhaPadas.length} आरूढ़ पद सक्रिय`,
      keyFactorEn: `Karakamsa & ${jaimini.arudhaPadas.length} Arudha Padas active`,
      plainLanguageHi: `सरल भाषा में: आत्मकारक (${atmakaraka?.planetHi ?? 'सूर्य'}) बताता है कि आपका मन अंदर से क्या चाहता है और समाज में आपकी छवि (आरूढ़ पद) कैसे बनेगी।`,
      plainLanguageEn: `In plain words: your Atmakaraka (${atmakaraka?.planetKey ?? 'sun'}) reflects your core life drive and how your public reputation is perceived.`,
      dailyLifeActionHi: 'ऐसे काम को प्राथमिकता दें जिसमें आपकी असली रुचि व सम्मान जुड़ा हो; दूसरों की नकल करने से बचें।',
      dailyLifeActionEn: 'Choose work aligned with your authentic strengths and long-term reputation rather than chasing short-lived trends.',
    },
    {
      id: 'nandi-nadi',
      targetSubView: 'nandi-nadi',
      category: 'vedic',
      nameHi: 'नंदी नाड़ी (जीव–कर्म त्रिकोण)',
      nameEn: 'Nandi Nadi (Jeeva–Karma Trine)',
      score: nadiScore,
      status: toStatus(nadiScore),
      statusLabelHi: nadiScore >= 68 ? 'शुभ संयोग' : nadiScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: nadiScore >= 68 ? 'Auspicious' : nadiScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: nandiNadi.verdict.titleHi,
      headlineEn: nandiNadi.verdict.titleEn,
      detailHi: nandiNadi.verdict.lifeStoryHi,
      detailEn: nandiNadi.verdict.lifeStoryEn,
      keyFactorHi: 'गुरु (जीव) × शनि (कर्म) नाड़ी योग',
      keyFactorEn: 'Jupiter (Jeeva) x Saturn (Karma) Nadi axis',
      plainLanguageHi: 'आम बोलचाल में: नाड़ी ज्योतिष बताता है कि आपका विवेक/ज्ञान (गुरु) और आपका असली परिश्रम/पेशा (शनि) आपस में कितना तालमेल बिठा रहे हैं।',
      plainLanguageEn: 'In plain words: Nandi Nadi tracks how well your wisdom/luck (Jupiter) cooperates with your daily hard work and profession (Saturn).',
      dailyLifeActionHi: 'अपने कौशल को निखारने में रोज़ ३० मिनट लगाएँ और अनुभवी गुरु या सीनियर से सलाह लेकर बड़ा कदम उठाएँ।',
      dailyLifeActionEn: 'Invest 30 minutes daily in upskilling and consult an experienced mentor before major career moves.',
    },
    {
      id: 'numerology',
      targetSubView: 'ganitiya-ank',
      category: 'timing',
      nameHi: 'गणितीय अंक विद्या व पर्सनल चक्र',
      nameEn: 'Numerology & Personal Cycle',
      score: avgNumScore,
      status: toStatus(avgNumScore),
      statusLabelHi: avgNumScore >= 68 ? 'शुभ कंपन' : 'संतुलित',
      statusLabelEn: avgNumScore >= 68 ? 'Harmonious' : 'Balanced',
      headlineHi: `मूलांक ${numerology.mulank} · पर्सनल ईयर ${midCalc.personalCycle.personalYear} · मास ${midCalc.personalCycle.personalMonth}`,
      headlineEn: `Driver ${numerology.mulank} · Personal Year ${midCalc.personalCycle.personalYear} · Month ${midCalc.personalCycle.personalMonth}`,
      detailHi: `${midCalc.personalCycle.personalYearThemeHi} ${midCalc.personalCycle.personalMonthThemeHi}`,
      detailEn: `${midCalc.personalCycle.personalYearThemeEn} ${midCalc.personalCycle.personalMonthThemeEn}`,
      keyFactorHi: `भाग्यांक ${numerology.bhagyank} · सामंजस्य ${numerology.harmonyScore}%`,
      keyFactorEn: `Destiny ${numerology.bhagyank} · Harmony ${numerology.harmonyScore}%`,
      plainLanguageHi: `सरल अर्थ: आपकी जन्मतिथि के अंक (मूलांक ${numerology.mulank} व भाग्यांक ${numerology.bhagyank}) आज के वर्ष व महीने के अंकों के साथ ऊर्जा मिला रहे हैं—ये आपके लिए अनुकूल तारीखें तय करते हैं।`,
      plainLanguageEn: `In plain words: your core birth numbers (Driver ${numerology.mulank} & Destiny ${numerology.bhagyank}) interact with the current Personal Year/Month rhythm to spotlight favorable dates.`,
      dailyLifeActionHi: `ज़रूरी अपॉइंटमेंट, आवेदन या मीटिंग तय करते समय अपने मूलांक (${numerology.mulank}) व भाग्यांक (${numerology.bhagyank}) से जुड़ी तारीखों को प्राथमिकता दें।`,
      dailyLifeActionEn: `When scheduling key appointments or launches, favor calendar dates matching your Driver (${numerology.mulank}) or Destiny (${numerology.bhagyank}) numbers.`,
    },
    {
      id: 'micro-timing',
      targetSubView: 'panch-pakshi',
      category: 'timing',
      nameHi: 'पंच पक्षी, होरा व स्वरोदय (सूक्ष्म समय)',
      nameEn: 'Panch Pakshi, Hora & Swara',
      score: microTimingScore,
      status: toStatus(microTimingScore),
      statusLabelHi: microTimingScore >= 68 ? 'तीव्र बल' : microTimingScore >= 54 ? 'मध्यम' : 'विश्राम याम',
      statusLabelEn: microTimingScore >= 68 ? 'Peak Yama' : microTimingScore >= 54 ? 'Steady' : 'Rest Yama',
      headlineHi: `${midCalc.pakshi.userBird.nameHi} (${midCalc.pakshi.currentSlot.activity.nameHi}) · ${midCalc.moment.activeHora?.nameHi ?? 'होरा'}`,
      headlineEn: `${midCalc.pakshi.userBird.nameEn} (${midCalc.pakshi.currentSlot.activity.nameEn}) `,
      detailHi: `पक्षी याम बल ${midCalc.pakshi.currentSlot.activity.strengthPct}%। क्रम से ${realTimeMid.activeSwaraHi} चलनी चाहिए; साँस नापी नहीं गई, इसलिए अंक में नहीं जुड़ी।`,
      detailEn: `Bird Yama strength is ${midCalc.pakshi.currentSlot.activity.strengthPct}%. By the order, ${realTimeMid.activeSwaraEn} should be flowing; your breath is not measured, so it is not in the score.`,
      keyFactorHi: `${midCalc.pakshi.currentSlot.timeRangeLabel}`,
      keyFactorEn: `${midCalc.pakshi.currentSlot.timeRangeLabel}`,
      plainLanguageHi: `सरल भाषा में: दिन के अलग-अलग घंटे हमारी ऊर्जा के पीक और लो टाइम होते हैं—इस समय आपका पक्षी "${midCalc.pakshi.currentSlot.activity.nameHi}" अवस्था में है।`,
      plainLanguageEn: `In plain words: your focus and energy rise and fall across 2.5-hour day windows—your birth bird is currently in "${midCalc.pakshi.currentSlot.activity.nameEn}" mode.`,
      dailyLifeActionHi:
        microTimingScore >= 68
          ? 'जब आपका पक्षी राज्य/भोजन याम में हो तब कठिन मीटिंग, बिक्री या क्रिएटिव काम करें और निकलते समय सक्रिय नासिका वाला पैर पहले बढ़ाएँ।'
          : 'कमज़ोर या विश्राम याम में बहस व थकाऊ काम टालें; ईमेल उत्तर, पढ़ाई व योजना बनाना बेहतर रहेगा।',
      dailyLifeActionEn:
        microTimingScore >= 68
          ? 'Tackle high-focus negotiations or creative execution during Rule/Eat Yamas, and check your active nostril breath before stepping out.'
          : 'Avoid tough confrontations during Sleep/Weak Yamas; use them for reading, planning, or light admin tasks.',
    },
    {
      id: 'hastarekha',
      targetSubView: 'hastarekha',
      category: 'body',
      nameHi: palmUsedReal ? 'हस्तरेखा (आपका लाइव फ़ोटो स्कैन)' : 'हस्तरेखा ज्योतिष (कुंडली समन्वित)',
      nameEn: palmUsedReal ? 'Hastarekha (Your Saved Photo Scan)' : 'Hastarekha (Natal-Synced Palm)',
      score: palmScore,
      status: toStatus(palmScore),
      usesRealScan: palmUsedReal,
      statusLabelHi: palmScore >= 68 ? 'सबल रेखाएँ' : palmScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: palmScore >= 68 ? 'Strong Lines' : palmScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: latestPalm ? latestPalm.headline : fallbackPalm.verdict.titleHi,
      headlineEn: latestPalm ? latestPalm.headline : fallbackPalm.verdict.titleEn,
      detailHi: latestPalm ? latestPalm.overallSummary : fallbackPalm.summaryHi,
      detailEn: latestPalm ? latestPalm.overallSummary : fallbackPalm.summaryEn,
      keyFactorHi: palmUsedReal ? 'डिवाइस पर सहेजे गए हस्त स्कैन से लिया गया' : 'कुंडली पर्वत समन्वय आधारित',
      keyFactorEn: palmUsedReal ? 'Using your saved on-device palm scan' : 'Synced to natal palm mounts',
      plainLanguageHi: palmUsedReal
        ? 'आम शब्दों में: आपके हाथ की रेखाएँ आपकी मेहनत की दिशा, स्वास्थ्य क्षमता और मानसिक स्थिरता का जीवंत नक्शा दिखाती हैं।'
        : 'आम शब्दों में: आपकी कुंडली के अनुसार हाथ के मुख्य पर्वत आपकी कार्यशैली, निर्णय गति और भावुक संतुलन को दर्शाते हैं।',
      plainLanguageEn: palmUsedReal
        ? 'In plain words: your saved palm lines map your natural work stamina, decision clarity, and resilience pattern.'
        : 'In plain words: your natal-synced palm mounts highlight how you naturally balance focus, emotion, and career drive.',
      dailyLifeActionHi: 'नियमित हस्ताक्षर, लेखन व अपने मुख्य कौशल का दैनिक अभ्यास आपकी मस्तिष्क व भाग्य रेखा की सकारात्मक ऊर्जा बढ़ाता है।',
      dailyLifeActionEn: 'Daily deliberate writing, planning by hand, and consistent skill practice reinforce the discipline shown in your palm mounts.',
    },
    {
      id: 'angootha',
      targetSubView: 'angootha',
      category: 'body',
      nameHi: thumbUsedReal ? 'अंगूठा शास्त्र (आपका लाइव स्कैन)' : 'अंगूठा शास्त्र (नाड़ी वर्ग)',
      nameEn: thumbUsedReal ? 'Angootha Shastra (Your Saved Scan)' : 'Angootha Shastra (Nadi Class)',
      score: thumbScore,
      status: toStatus(thumbScore),
      usesRealScan: thumbUsedReal,
      statusLabelHi: thumbScore >= 68 ? 'शुभ नाड़ी' : 'संतुलित',
      statusLabelEn: thumbScore >= 68 ? 'Auspicious' : 'Balanced',
      headlineHi: thumbUsedReal ? latestThumb.result.patternSubTypeHi : effectiveThumbMeta.nameHi,
      headlineEn: thumbUsedReal ? latestThumb.result.patternSubTypeEn : effectiveThumbMeta.nameEn,
      detailHi: thumbUsedReal
        ? `${latestThumb.result.yavaSummary} ${latestThumb.result.phalanxSummary}`
        : effectiveThumbMeta.essenceHi,
      detailEn: thumbUsedReal
        ? `${latestThumb.result.yavaSummary} ${latestThumb.result.phalanxSummary}`
        : effectiveThumbMeta.essenceEn,
      keyFactorHi: thumbUsedReal
        ? `यव ${latestThumb.result.yavaScore}% · इच्छा ${latestThumb.result.willpowerPct}%`
        : effectiveThumbMeta.nadiGroupHi,
      keyFactorEn: thumbUsedReal
        ? `Yava ${latestThumb.result.yavaScore}% · Will ${latestThumb.result.willpowerPct}%`
        : effectiveThumbMeta.nadiGroupEn,
      plainLanguageHi: 'सरल अर्थ: अंगूठे की बनावट आपकी इच्छाशक्ति (पहला पोर) और तर्कशक्ति (दूसरा पोर) के संतुलन को बताती है—यानी आप सोचने के बाद कितना ठोस अमल करते हैं।',
      plainLanguageEn: 'In plain words: thumb analysis reflects the balance between willpower (action) and logic (planning) in everyday decisions.',
      dailyLifeActionHi: 'जो भी काम हाथ में लें, पहले २ मिनट तर्क से रूपरेखा लिखें और फिर अडिग इच्छाशक्ति से उसे पूरा करके ही उठें।',
      dailyLifeActionEn: 'Before starting a task, spend 2 minutes outlining the logic, then commit cleanly until completion without second-guessing.',
    },
    {
      id: 'samudrika-forehead',
      targetSubView: 'samudrika',
      category: 'body',
      nameHi: samudrikaUsedReal
        ? 'सामुद्रिक विद्या (आपका लाइव मुख/देह स्कैन)'
        : 'सामुद्रिक विद्या व ललाट सप्त-रेखा',
      nameEn: samudrikaUsedReal
        ? 'Samudrika (Your Saved Face/Body Scan)'
        : 'Samudrika & Forehead 7-Lines',
      score: samudrikaScore,
      status: toStatus(samudrikaScore),
      usesRealScan: samudrikaUsedReal,
      statusLabelHi: samudrikaScore >= 68 ? 'संतुलित लक्षण' : 'मध्यम',
      statusLabelEn: samudrikaScore >= 68 ? 'Harmonious' : 'Balanced',
      headlineHi: samudrikaUsedReal ? latestSamudrika.result.headlineHi : samudrika.verdict.titleHi,
      headlineEn: samudrikaUsedReal ? latestSamudrika.result.headlineEn : samudrika.verdict.titleEn,
      detailHi: samudrikaUsedReal ? latestSamudrika.result.summaryHi : samudrika.verdict.goodHi,
      detailEn: samudrikaUsedReal ? latestSamudrika.result.summaryEn : samudrika.verdict.goodEn,
      keyFactorHi: samudrikaUsedReal
        ? `समरूपता ${latestSamudrika.result.facial.symmetryScore}% · त्रिभाग ${latestSamudrika.result.facial.triBhag?.balanceScore ?? latestSamudrika.result.facial.goldenRatioScore}%`
        : `${foreheadLines[0]?.nameHi ?? 'ललाट रेखा'} सक्रिय`,
      keyFactorEn: samudrikaUsedReal
        ? `Symmetry ${latestSamudrika.result.facial.symmetryScore}% · Tri-Bhag ${latestSamudrika.result.facial.triBhag?.balanceScore ?? latestSamudrika.result.facial.goldenRatioScore}%`
        : `${foreheadLines[0]?.nameEn ?? 'Forehead Line'} active`,
      plainLanguageHi: 'आम भाषा में: सामुद्रिक शास्त्र चेहरे के भाव, मुस्कान और शारीरिक मुद्रा से दिखने वाले आत्मविश्वास व जनसंपर्क प्रभाव को पढ़ता है।',
      plainLanguageEn: 'In plain words: Samudrika reads how your facial poise, posture, and expression project calm confidence to people you meet.',
      dailyLifeActionHi: 'मीटिंग या पारिवारिक बातचीत में चेहरा शांत व प्रसन्न रखें, कंधे सीधे रखें और जल्दीबाज़ी में तीखी प्रतिक्रिया न दें।',
      dailyLifeActionEn: 'Bring calm posture, steady eye contact, and an unhurried smile to key conversations—your demeanor sets the room’s tone.',
    },
    {
      id: 'ayur-jyotish',
      targetSubView: 'kundali-jyotish',
      category: 'remedy',
      nameHi: 'आयुर्ज्योतिष (त्रिदोष व प्राण-बल)',
      nameEn: 'Ayur-Jyotish (Tridosha & Vitality)',
      score: ayurScore,
      status: toStatus(ayurScore),
      statusLabelHi: ayurScore >= 68 ? 'उत्तम ओज' : 'सावधानी',
      statusLabelEn: ayurScore >= 68 ? 'High Vitality' : 'Careful',
      headlineHi: `${ayurJyotish.dominantDoshaHi} प्रकृति · प्राण सूचकांक ${ayurScore}%`,
      headlineEn: `Tridosha Balance · Vitality ${ayurScore}%`,
      detailHi: `इस कालखंड में शारीरिक स्फूर्ति व प्रतिरोधक संतुलन हेतु ${ayurJyotish.dominantDoshaHi} को शांत रखने वाली दिनचर्या लाभप्रद है।`,
      detailEn: ayurJyotish.summaryEn,
      keyFactorHi: 'दैनिक ऋतुचर्या व आहार संतुलन',
      keyFactorEn: 'Seasonal Dinacharya aligned',
      plainLanguageHi: `सरल अर्थ: आपकी शरीर प्रकृति (${ayurJyotish.dominantDoshaHi}) के हिसाब से आपकी ऊर्जा, पाचन और नींद इस समय कैसा व्यवहार करेगी—ताकि थकान से बचा जा सके।`,
      plainLanguageEn: `In plain words: shows how your body constitution and seasonal rhythm affect daily stamina, digestion, and mental freshness.`,
      dailyLifeActionHi: 'सुबह गुनगुना पानी पिएँ, समय पर हल्का ताज़ा भोजन लें, और रात को सोने से ३० मिनट पहले मोबाइल स्क्रीन बंद कर दें।',
      dailyLifeActionEn: 'Start with warm hydration, eat fresh meals on time, and step away from screens 30 minutes before sleep.',
    },
    {
      id: 'global-vastu',
      targetSubView: 'vastu',
      category: 'remedy',
      nameHi: 'वास्तु दिशा व चौगान',
      nameEn: 'Vastu Direction & Chougan',
      score: globalVastuScore,
      status: toStatus(globalVastuScore),
      statusLabelHi: dishaShoolMatches === 0 ? 'दिशा अनुकूल' : 'दिशा सावधानी',
      statusLabelEn: dishaShoolMatches === 0 ? 'Aligned' : 'Watch Direction',
      headlineHi: `शुभ लग्न दिशा: ${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'}`,
      headlineEn: `Favorable Direction: ${personalDirObj?.nameEn ?? 'North-East'}`,
      detailHi: `${chougan.synthesisHi} (अवधि के ${dishaShoolMatches}% समय इसी दिशा में दिशा-शूल है)`,
      detailEn: `${chougan.synthesisEn} (Disha-Shool falls in this direction for ${dishaShoolMatches}% of the span)`,
      keyFactorHi: `दिशा: ${personalDirObj?.nameHi ?? 'पूर्व/उत्तर'}`,
      keyFactorEn: `Focus Dir: ${personalDirObj?.nameEn ?? 'East/North'}`,
      plainLanguageHi: `सरल शब्दों में: आपके बैठने-काम करने की दिशा (${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'}) और आसपास के वातावरण की व्यवस्था मन की एकाग्रता बढ़ाती है।`,
      plainLanguageEn: `In plain words: aligns your seating direction (${personalDirObj?.nameEn ?? 'North-East'}) and room setup so focus flows with minimal mental friction.`,
      dailyLifeActionHi: `अपनी कार्य-मेज़ पर ${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'} दिशा की ओर मुँह रखकर बैठें, मेज़ साफ रखें और उस कोने में अच्छी रोशनी रखें।`,
      dailyLifeActionEn: `Face ${personalDirObj?.nameEn ?? 'North-East'} while studying or working, keep your desk tidy, and maintain bright natural lighting there.`,
    },
  ];

  const time = timeEffect(kundali, profile.isDefault ? null : profile.timeTrust);
  const shastras: ShastraSpanReading[] = drafts.map((x) => ({
    ...x,
    role: x.usesRealScan === false ? 'estimate' : ROLE_OF[x.id] ?? 'extra',
    source: SHASTRA_SOURCE[x.id],
  }));

  const mean = (pick: (c: CheckpointCalc) => number) => cpCalcs.reduce((t, c) => t + pick(c), 0) / cpCalcs.length;
  const threeSigns = readThreeSigns(
    dashaRead.vote,
    gocharRead.vote,
    vote(
      vargaStrength(kundali, [
        midCalc.dasha.activeMahadasha.planet.key,
        midCalc.dasha.activeAntardasha.planet.key,
        midCalc.dasha.activePratyantardasha.planet.key,
      ]),
      71,
      57
    ),
    { yogini: yoginiVote(kundali, midDate), timeUnsure: time.lagnaMayChange }
  );

  // दशा, गोचर और वर्ग कुंडली एक-दूसरे के उलट हों तो अच्छा या बुरा कहने का आधार नहीं
  const verdictTier: VerdictTier = threeSigns.level === 'unsure' ? 'madhyam' : tierOf(janma.vote, dashaRead.vote, gocharRead.vote);
  // एक ही दर्जे के दिनों में क्रम के लिए बारीक फ़र्क; दर्जा इससे नहीं बदलता
  const fine = (mean((c) => c.triReport.overallScore + c.degrees.shift) - 64) / 5;
  const overallScore = clamp(Math.round(TIER_ANCHOR[verdictTier] + Math.max(-4, Math.min(4, fine))));

  // कच्चे जन्म समय में केपी के भाव और जैमिनी/लाल किताब का लग्न भरोसे के नहीं
  const trusted = (id: string) => (time.weights[id] ?? 1) > 0.5;
  const agreement = agreementOf(verdictTier, [
    { id: 'kp-system', nameHi: 'केपी', nameEn: 'KP', vote: trusted('kp-system') ? kpVote : null },
    { id: 'jaimini', nameHi: 'जैमिनी', nameEn: 'Jaimini', vote: trusted('jaimini') ? jaiminiVote : null },
    { id: 'lal-kitab', nameHi: 'लाल किताब', nameEn: 'Lal Kitab', vote: trusted('lal-kitab') ? lkVote : null },
  ]);


  const counted = shastras.filter((s) => s.role !== 'estimate');
  const favorableCount = counted.filter((s) => s.status === 'favorable').length;
  const balancedCount = counted.filter((s) => s.status === 'balanced').length;
  const cautionCount = counted.filter((s) => s.status === 'caution').length;

  const verdictLabelHi =
    verdictTier === 'ati-uttam'
      ? 'अति-उत्तम सर्व-शास्त्र संयोग'
      : verdictTier === 'uttam'
        ? 'शुभ एवं प्रगतिशील कालखंड'
        : verdictTier === 'madhyam'
          ? 'मिश्रित व संतुलित कालखंड'
          : 'संयम व उपाय-प्रधान कालखंड';

  const verdictLabelEn =
    verdictTier === 'ati-uttam'
      ? 'Highly Auspicious All-Shastra Alignment'
      : verdictTier === 'uttam'
        ? 'Favorable & Progressive Time Span'
        : verdictTier === 'madhyam'
          ? 'Balanced / Mixed Time Span'
          : 'Restraint & Remedy Recommended';

  // राहु काल, यमगण्ड जैसे अशुभ समय में पड़ा बिंदु दिन का "सबसे अच्छा समय" न बने: बाकी बिंदुओं के औसत से नीचे रखें
  const inBadKaal = (cp: CheckpointCalc) => cp.bad;
  const clean = cpCalcs.filter((cp) => !inBadKaal(cp));
  // पूरी अवधि ही भद्रा जैसे अशुभ समय में हो, तो "मीटिंग के लिए अच्छा" न लिखें
  const noCleanTime = isIntraday && clean.length === 0;
  if (clean.length > 0) {
    const cleanAvg = clean.reduce((s, cp) => s + cp.compositePointScore, 0) / clean.length;
    for (const cp of cpCalcs) {
      if (inBadKaal(cp)) cp.compositePointScore = Math.min(cp.compositePointScore - 4, Math.floor(cleanAvg) - 2);
    }
  }
  // बिंदुओं का अंक सिर्फ़ रोज़ बदलने वाली विद्याओं से बनता है, पूरी अवधि का सभी १४ से। दोनों एक ही पैमाने पर रहें,
  // इसलिए हर बिंदु = पूरी अवधि का अंक + उस बिंदु का औसत से अंतर (सबसे अच्छा समय कभी पूरी अवधि से कम नहीं)।
  const pointAvg = cpCalcs.reduce((s, cp) => s + cp.compositePointScore, 0) / cpCalcs.length;
  for (const cp of cpCalcs) cp.compositePointScore = clamp(Math.round(overallScore + (cp.compositePointScore - pointAvg) * (isIntraday ? 1.6 : 1.3)));

  // Build Timeline Checkpoints + identify Peak & Caution windows
  const allPoints: TimeSpanCheckpoint[] = cpCalcs.map((cp) => {
    const lbl = formatLocalLabel(cp.date, isIntraday);
    const isStrongCp = cp.compositePointScore >= 68;
    const isCautionCp = cp.compositePointScore < 56;
    return {
      isoDateTime: cp.date.toISOString(),
      labelHi: lbl.hi,
      labelEn: lbl.en,
      score: cp.compositePointScore,
      dashaLabelHi: `${cp.dasha.activeMahadasha.planet.nameHi}–${cp.dasha.activeAntardasha.planet.nameHi}`,
      dashaLabelEn: `${cp.dasha.activeMahadasha.planet.key}–${cp.dasha.activeAntardasha.planet.key}`,
      moonRashiHi: cp.panchang.chandraRashiHi,
      nakshatraHi: cp.panchang.limbs[2].nameHi,
      pakshiHi: cp.pakshi.currentSlot.activity.nameHi,
      pakshiEn: cp.pakshi.currentSlot.activity.nameEn,
      highlightHi: `${cp.panchang.limbs[0].nameHi} · चन्द्र भाव ${cp.rashifal.gocharHouse} · ${cp.moment.overallLabelHi}`,
      highlightEn: `Moon H${cp.rashifal.gocharHouse} · ${cp.pakshi.currentSlot.activity.nameEn} Yama · ${cp.moment.overallLabelHi}`,
      plainLanguageNoteHi: isStrongCp
        ? `इस बिंदु पर चन्द्र गोचर (भाव ${cp.rashifal.gocharHouse}) और ${cp.pakshi.currentSlot.activity.nameHi} याम दोनों सहयोगी हैं—दिमाग़ साफ़ रहेगा और बातचीत आसानी से बनेगी।`
        : isCautionCp
          ? `इस समय चन्द्रमा या पक्षी याम की ऊर्जा थोड़ी धीमी है—महत्वपूर्ण बात टालना या बहुत सावधानी से बोलना हितकर है।`
          : `यह एक स्थिर व सामान्य समय बिंदु है—रोज़मर्रा के कार्य बिना किसी विशेष अड़चन के पूरे होंगे।`,
      plainLanguageNoteEn: isStrongCp
        ? `Moon House ${cp.rashifal.gocharHouse} and your ${cp.pakshi.currentSlot.activity.nameEn} bird state work in sync here—clarity and persuasion come easily.`
        : isCautionCp
          ? `Energy dips slightly at this window—pause before reacting and keep major decisions for your stronger window.`
          : `Steady, neutral momentum—well suited for regular execution and clearing routine tasks.`,
      practicalStepHi: isStrongCp
        ? 'जरूरी फ़ोन कॉल, मीटिंग, आवेदन या निर्णय इसी समय के आसपास रखें।'
        : isCautionCp
          ? 'जल्दबाज़ी में वादा न करें; दस्तावेज़ की जाँच, पढ़ाई या हल्का विश्राम चुनें।'
          : 'ईमेल, योजना, फ़ॉलो-अप और टीम समन्वय आराम से पूरा करें।',
      practicalStepEn: isStrongCp
        ? 'Anchor high-priority calls, interviews, signing, or launches around this slot.'
        : isCautionCp
          ? 'Avoid rushed commitments; use this slot for double-checking details or light prep.'
          : 'Handle scheduled work, follow-ups, and steady routines smoothly.',
    };
  });

  // ग्राफ़ और सूची के लिए ज़्यादा से ज़्यादा 8 बिंदु; सबसे अच्छा/सावधानी का समय सारे हिस्सों से
  const every = Math.max(1, Math.ceil(allPoints.length / 8));
  const checkpoints = allPoints.filter((_, i) => i % every === 0);

  const windowOf = (best: boolean): TimeSpanCheckpoint => {
    if (!isIntraday) {
      const sorted = [...allPoints].sort((a, b) => b.score - a.score);
      return best ? sorted[0] : sorted[sorted.length - 1];
    }
    // लगातार एक से दो घंटे का टुकड़ा; अच्छा समय अशुभ काल को छुए बिना
    const usable = (i: number) => !best || noCleanTime || !cpCalcs[i].bad;
    const want = Math.max(1, Math.round((spanMin <= 360 ? 45 : 60) / slotMin));
    let at = 0;
    let len = 1;
    let top = -Infinity;
    for (let n = Math.min(want, allPoints.length); n >= 1 && top === -Infinity; n--) {
      for (let i = 0; i + n <= allPoints.length; i++) {
        let sum = 0;
        let ok = true;
        for (let j = i; j < i + n; j++) {
          if (!usable(j)) ok = false;
          sum += allPoints[j].score;
        }
        const v = (best ? 1 : -1) * (sum / n);
        if (ok && v > top) {
          top = v;
          at = i;
          len = n;
        }
      }
    }
    const avg = Math.abs(top);
    while (len * slotMin < 120 && at + len < allPoints.length && usable(at + len) && Math.abs(allPoints[at + len].score - avg) <= 1) len++;
    const part = allPoints.slice(at, at + len);
    const score = Math.round(part.reduce((t, p) => t + p.score, 0) / len);
    const until = new Date(new Date(part[0].isoDateTime).getTime() + len * slotMin * 60_000);
    const hhmm = `${String(until.getHours()).padStart(2, '0')}:${String(until.getMinutes()).padStart(2, '0')}`;
    return { ...part[0], score, untilIso: until.toISOString(), labelHi: `${part[0].labelHi}–${hhmm}`, labelEn: `${part[0].labelEn}–${hhmm}` };
  };
  const peakRaw = windowOf(true);
  const cautionRaw = windowOf(false);
  const peakWindow = { ...peakRaw, score: Math.max(overallScore, peakRaw.score) };
  const cautionWindow = { ...cautionRaw, score: Math.min(overallScore, cautionRaw.score) };

  // हर हिस्से का नतीजा भी उसी क्रम से: भाव का वादा, दशा, गोचर
  const power = atStart.power();
  const areaSpec = {
    career: AREAS.find((a) => a.id === 'work')!,
    wealth: AREAS.find((a) => a.id === 'money')!,
    relationships: FAMILY_AREA,
    health: AREAS.find((a) => a.id === 'health')!,
    spiritual: AREAS.find((a) => a.id === 'mind')!,
  };
  const areaReads = Object.fromEntries(
    Object.entries(areaSpec).map(([id, spec]) => [id, areaVerdict(spec, kundali, power, ashtakavargaReport, skies)])
  ) as Record<keyof typeof areaSpec, ReturnType<typeof areaVerdict>>;
  const avgDomain = (id: keyof typeof areaSpec) => TIER_ANCHOR[areaReads[id].tier];

  const careerScore = avgDomain('career');
  const wealthScore = avgDomain('wealth');
  const relScore = avgDomain('relationships');
  const healthScore = avgDomain('health');
  const spiritScore = avgDomain('spiritual');

  const domainDrafts: Omit<TimeSpanDomainVerdict, 'tier' | 'basisHi' | 'basisEn'>[] = [
    {
      id: 'career',
      nameHi: 'आजीविका, पद व कार्य-सिद्धि',
      nameEn: 'Career, Authority & Execution',
      score: careerScore,
      summaryHi:
        careerScore >= 68
          ? 'दशा, KP कार्येश और अष्टकवर्ग कर्म क्षेत्र में ठोस उन्नति व निर्णय-शक्ति दे रहे हैं।'
          : 'नियमित योजना और महत्वपूर्ण कार्य पीक विंडो में करने से अवरोध टलेंगे।',
      summaryEn:
        careerScore >= 68
          ? 'Dasha, KP significators, and Ashtakavarga actively reinforce career initiatives.'
          : 'Anchor major meetings during the peak sub-window and confirm details carefully.',
      plainMeaningHi:
        careerScore >= 68
          ? 'आम भाषा में: कामकाज में आपकी बात का वज़न बढ़ेगा और मेहनत साफ दिखाई देगी।'
          : 'आम भाषा में: काम में अतिरिक्त एकाग्रता चाहिए—बड़े बदलाव की जगह वर्तमान काम पक्का करें।',
      plainMeaningEn:
        careerScore >= 68
          ? 'Plain view: your credibility is high and steady effort translates smoothly into results.'
          : 'Plain view: steady execution beats risky leaps—lock down details before presenting.',
      practicalStepHi:
        careerScore >= 68
          ? `मुख्य मीटिंग या प्रोजेक्ट डिलीवरी ${peakWindow.labelHi} के आसपास तय करें।`
          : 'सुबह की पहली 90 मिनट की पक्की कार्य-सूची बनाकर बिना भटके निपटाएँ।',
      practicalStepEn:
        careerScore >= 68
          ? `Schedule key presentations or pitches near ${peakWindow.labelEn}.`
          : 'Block the first 90 minutes of your workday for single-task execution.',
    },
    {
      id: 'wealth',
      nameHi: 'धन-प्रवाह, निवेश व संचय',
      nameEn: 'Wealth Flow, Savings & Contracts',
      score: wealthScore,
      summaryHi:
        wealthScore >= 68
          ? 'लाल किताब वर्षफल, अंक चक्र व धन भाव के बिंदु वित्तीय स्थिरता के पक्ष में हैं।'
          : 'अनावश्यक खर्च व जल्दबाजी भरे बड़े निवेश से बचकर बचत पर ध्यान दें।',
      summaryEn:
        wealthScore >= 68
          ? 'Lal Kitab Varshaphal, Personal cycle, and H2/H11 bindus favor structured gains.'
          : 'Guard against impulse outflows and verify written agreements twice.',
      plainMeaningHi:
        wealthScore >= 68
          ? 'आम भाषा में: आमदनी, बकाया वसूली और समझदारी भरी बचत के मौके मजबूत हैं।'
          : 'आम भाषा में: जेब से बेवजह खर्च या भावावेश में खरीदारी रोकने से ही मुनाफ़ा बचेगा।',
      plainMeaningEn:
        wealthScore >= 68
          ? 'Plain view: receivables, structured savings, and steady income are well supported.'
          : 'Plain view: protecting cash reserves and avoiding impulse buys creates your biggest win.',
      practicalStepHi:
        wealthScore >= 68
          ? 'बकाया भुगतान याद दिलाएँ और अनुशासित बचत या SIP की समीक्षा करें।'
          : 'किसी भी बड़े ख़र्च या उधार देने से पहले २४ घंटे रुककर बजट दोबारा देखें।',
      practicalStepEn:
        wealthScore >= 68
          ? 'Follow up on overdue payments and allocate surplus cleanly into savings.'
          : 'Apply a 24-hour cooling-off rule before unplanned purchases or lending.',
    },
    {
      id: 'relationships',
      nameHi: 'परिवार, दांपत्य व साझेदारी',
      nameEn: 'Relationships, Home & Partnerships',
      score: relScore,
      summaryHi:
        relScore >= 68
          ? 'चन्द्र गोचर, सप्तम बल व सामुद्रिक सामंजस्य से मधुर संवाद व सहयोग बढ़ेगा।'
          : 'संवाद में कोमलता रखें और संवेदनशील चर्चा शांत स्वर (इड़ा) के समय करें।',
      summaryEn:
        relScore >= 68
          ? 'Lunar harmony and partnership indicators nurture warm understanding.'
          : 'Lead sensitive discussions gently and allow breathing room for mutual clarity.',
      plainMeaningHi:
        relScore >= 68
          ? 'आम भाषा में: घर-परिवार और जीवनसाथी/सहयोगियों से अपनापन व सहयोग आसानी से मिलेगा।'
          : 'आम भाषा में: छोटी बात का गलत मतलब न निकले इसलिए सुनने में धैर्य और बोलने में नरमी रखें।',
      plainMeaningEn:
        relScore >= 68
          ? 'Plain view: warmth, mutual understanding, and family cooperation flow naturally.'
          : 'Plain view: listen first and keep tone gentle so minor misunderstandings don’t grow.',
      practicalStepHi:
        relScore >= 68
          ? 'परिवार या साथी के साथ बिना फोन के २० मिनट शांत बातचीत व साझा भोजन रखें।'
          : 'संवेदनशील बात पर तुरंत जवाब देने के बजाय थोड़ा रुककर शांत मन से संवाद करें।',
      practicalStepEn:
        relScore >= 68
          ? 'Share 20 screen-free minutes of relaxed conversation with loved ones.'
          : 'Pause before replying in tense moments and ask clarifying questions calmly.',
    },
    {
      id: 'health',
      nameHi: 'आरोग्य, प्राण-शक्ति व स्फूर्ति',
      nameEn: 'Health, Stamina & Prana Vitality',
      score: healthScore,
      summaryHi:
        healthScore >= 68
          ? 'आयुर्ज्योतिष व पंच पक्षी प्राण-बल इस अवधि में उत्तम ऊर्जा व रिकवरी दिखा रहे हैं।'
          : `${ayurJyotish.dominantDoshaHi} संतुलन हेतु पर्याप्त नींद, जल और हल्का सात्त्विक भोजन रखें।`,
      summaryEn:
        healthScore >= 68
          ? 'Ayur-Jyotish and Panch Pakshi vitality sustain crisp daily resilience.'
          : 'Honor Tridosha balance with steady hydration, light sattvic meals, and unhurried sleep.',
      plainMeaningHi:
        healthScore >= 68
          ? 'आम भाषा में: शारीरिक ऊर्जा, पाचन और काम करने की ताज़गी अच्छी बनी रहेगी।'
          : 'आम भाषा में: थकान व चिड़चिड़ेपन से बचने के लिए समय पर भोजन और गहरी नींद सबसे बड़ा सहारा है।',
      plainMeaningEn:
        healthScore >= 68
          ? 'Plain view: physical stamina, recovery, and daily mental freshness hold steady.'
          : 'Plain view: simple sleep discipline and warm light food guard against fatigue.',
      practicalStepHi: 'रोज़ २० मिनट टहलें, धूप लें और रात का खाना सोने से कम से कम २ घंटे पहले कर लें।',
      practicalStepEn: 'Walk 20 minutes outdoors in natural light and finish dinner 2 hours before sleep.',
    },
    {
      id: 'spiritual',
      nameHi: 'मानसिक शांति, साधना व अंतर्ज्ञान',
      nameEn: 'Peace of Mind, Sadhana & Intuition',
      score: spiritScore,
      summaryHi: 'नंदी नाड़ी, अंगूठा-यव और पंचांग योग ध्यान व सही अंतर्दृष्टि को बल प्रदान कर रहे हैं।',
      summaryEn: 'Nandi Nadi, Angootha intuition cues, and Panchang alignment deepen inner clarity.',
      plainMeaningHi: 'आम भाषा में: आपका अंतर्मन सही-गलत का साफ़ संकेत देगा—शांत रहने से समाधान जल्दी दिखेगा।',
      plainMeaningEn: 'Plain view: your gut instinct is clear—quiet reflection brings crisp answers faster than overthinking.',
      practicalStepHi: 'दिन की शुरुआत ५ मिनट गहरी श्वास (अनुलोम-विलोम) और इष्ट स्मरण से करें।',
      practicalStepEn: 'Begin the morning with 5 minutes of quiet breathing or gratitude meditation.',
    },
  ];

  const domains: TimeSpanDomainVerdict[] = domainDrafts.map((d) => ({
    ...d,
    tier: areaReads[d.id].tier,
    basisHi: areaReads[d.id].reasonHi,
    basisEn: areaReads[d.id].reasonEn,
  }));

  // Top Do's, Don'ts & Consolidated Remedies
  const main = shastras.filter((x) => x.role === 'decides' || x.role === 'opinion');
  const topShastras = [...main].sort((a, b) => b.score - a.score);
  const weakShastras = [...main].sort((a, b) => a.score - b.score);
  const personalLuckyNums = [numerology.mulank, numerology.bhagyank];

  const dosHi = [
    `इस पूरे कालखंड का सबसे प्रबल समय (${peakWindow.labelHi}) महत्वपूर्ण निर्णयों, हस्ताक्षर या नई शुरुआत के लिए चुनें।`,
    `लग्न के स्वामी की दिशा (${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'}) की ओर मुख कर मुख्य कार्य व योजना बनाएँ।`,
    midCalc.rashifal.tarabala?.quality === 'shubh'
      ? `शुभ ताराबल (${midCalc.rashifal.tarabala.nameHi}) सक्रिय है—अटके कार्य पूरे करने के लिए उत्तम अवसर है।`
      : `दैनिक पंचांग में अभिजीत मुहूर्त व अपने मूलांक-भाग्यांक (${personalLuckyNums.join(', ')}) का उपयोग करें।`,
  ];

  const dosEn = [
    `Schedule high-stakes talks or launches during your Peak Sub-Window (${peakWindow.labelEn}).`,
    `Face your favorable Lagna Vastu direction (${personalDirObj?.nameEn ?? 'North-East'}) when planning or signing.`,
    `Leverage active ${topShastras[0].nameEn} momentum and your core Personal Numbers (${personalLuckyNums.join(', ')}).`,
  ];

  const dontsHi = [
    `सावधानी बिंदु (${cautionWindow.labelHi}) के आसपास आवेशपूर्ण विवाद, ऋण लेन-देन या जल्दबाज़ी न करें।`,
    `${weakShastras[0].nameHi} इस अवधि की सबसे संवेदनशील कड़ी है—बिना दोहरी जाँच के जोखिम न लें।`,
    dishaShoolMatches > 0
      ? 'अवधि के दिशा-शूल दिनों में अनावश्यक लंबी यात्रा बिना स्वस्ति-उपाय के टालें।'
      : 'राहु काल या संध्या संधि समय में नए वित्तीय अनुबंध टालना श्रेष्ठ रहेगा।',
  ];

  const dontsEn = [
    `Avoid heated confrontations or rushed financial commitments near ${cautionWindow.labelEn}.`,
    `Treat ${weakShastras[0].nameEn} as your watch-area—verify documents and assumptions twice.`,
    `Skip major contract launches during Rahu Kaal or weak Pakshi Rest Yamas.`,
  ];

  const activeMahaPlanet = midCalc.dasha.activeMahadasha.planet.nameHi;
  const lkRemedyLine =
    lalKitabStart.baseReport.challengingPlanets[0]?.lalKitabHomeRemediesHi[0] ??
    lalKitabStart.baseReport.planets[0]?.lalKitabHomeRemediesHi[0] ??
    'रविवार को सूर्य को जल दें व बड़ों का आशीर्वाद लें।';
  const remediesHi = [
    `दशा-शांति: चलती ${activeMahaPlanet} महादशा के अनुसार प्रातः शुद्ध मन से संबंधित बीज मंत्र या सरल दान करें।`,
    `लाल किताब उपाय (आयु ${lalKitabStart.runningAge}): ${lkRemedyLine}`,
    `अंगूठा व प्राण समन्वय: मुख्य काम से पूर्व ५ मिनट शांत अनुलोम-विलोम करें और ${effectiveThumbMeta.verdict.laymanRemedyHi}`,
  ];

  const remediesEn = [
    `Dasha Grounding: Anchor active ${midCalc.dasha.activeMahadasha.planet.key} Mahadasha with calm morning mantra or charity.`,
    `Lal Kitab Upaay (Age ${lalKitabStart.runningAge}): Honor simple household remedies—feed birds/cows or offer water to Sun at sunrise.`,
    `Prana & Nadi Sync: Practice 5 minutes of slow alternate-nostril breathing before major decisions; ${effectiveThumbMeta.verdict.laymanRemedyEn}`,
  ];

  const finalHeadlineHi = `${verdictLabelHi} · ${agreement.shortHi}`;
  const finalHeadlineEn = `${verdictLabelEn} · ${agreement.shortEn}`;

  const word = (v: SignReading, en: boolean) => VOTE_WORD[v.vote][en ? 1 : 0];
  const finalVerdictStoryHi = `${spanMeta.hi} का नतीजा पाराशरी क्रम से है। जन्म का वादा ${word(janma, false)}: ${janma.reasonHi}। दशा ${uniqueDashas.join(' → ')}, ${word(dashaRead, false)}: ${dashaRead.reasonHi}। गोचर ${word(gocharRead, false)}: ${gocharRead.reasonHi}। ${agreement.lineHi} सबसे अच्छा समय ${peakWindow.labelHi} है।`;
  const finalVerdictStoryEn = `The result for ${spanMeta.en} follows the Parashari order. Birth promise ${word(janma, true)}: ${janma.reasonEn}. Dasha ${uniqueDashasEn.join(' -> ')}, ${word(dashaRead, true)}: ${dashaRead.reasonEn}. Transits ${word(gocharRead, true)}: ${gocharRead.reasonEn}. ${agreement.lineEn} The best time is ${peakWindow.labelEn}.`;

  const laymanVerdictSummaryHi =
    overallScore >= 72
      ? `सीधी और सरल बात: यह पूरा कालखंड आपकी मेहनत को तेजी से परिणाम में बदलने वाला है। जहाँ ${topShastras[0].nameHi} और ${topShastras[1].nameHi} पूरा साथ दे रहे हैं, वहीं केवल ${cautionWindow.labelHi} के आसपास जल्दबाज़ी से बचना है। कामकाज व परिवार—दोनों में स्पष्ट पहल करें।`
      : overallScore >= 58
        ? `सीधी और सरल बात: यह कालखंड 'असफलता' का नहीं, बल्कि सही समय चुनकर चलने का है। रोज़मर्रा के काम आसानी से चलेंगे; बस बड़े और संवेदनशील फैसले ${peakWindow.labelHi} की शुभ विंडो में रखें और ${weakShastras[0].nameHi} क्षेत्र में दोहरी जाँच करें।`
        : `सीधी और सरल बात: इस समय ऊर्जा थोड़ी संवेदनशील है, इसलिए तेज़ी से नया जोखिम उठाने के बजाय चल रहे काम को सँभालना, बजट सुरक्षित रखना और रिश्ते शांत रखना सबसे बड़ा लाभ देगा। सरल घरेलू उपाय व नियमित नींद तुरंत राहत देंगे।`;

  const laymanVerdictSummaryEn =
    overallScore >= 72
      ? `In everyday terms: this timeframe converts focused effort into visible results smoothly. Your strongest tailwinds come from ${topShastras[0].nameEn} and ${topShastras[1].nameEn}—take confident initiative while pacing carefully near ${cautionWindow.labelEn}.`
      : overallScore >= 58
        ? `In everyday terms: this is a steady, workable period where timing makes the difference. Keep routine work moving calmly, place major calls around ${peakWindow.labelEn}, and double-check details in ${weakShastras[0].nameEn}.`
        : `In everyday terms: treat this span as a protect-and-consolidate phase rather than a high-risk sprint. Guarding budgets, reading contracts twice, keeping sleep steady, and using simple grounding remedies will protect your momentum.`;

  const dailyRoutineStepsHi = [
    `सुबह (५ मिनट): ${personalDirObj?.nameHi ?? 'उत्तर-पूर्व दिशा'} में बैठकर गहरी श्वास लें और दिन के २ सबसे जरूरी काम लिखें।`,
    `दोपहर (मुख्य कार्य): सबसे ज़रूरी फ़ोन, मीटिंग या लेन-देन ${peakWindow.labelHi} / अभिजीत मुहूर्त में रखें; ${cautionWindow.labelHi} के समय केवल सामान्य कार्य करें।`,
    `शाम व रात्रि (संतुलन): अनावश्यक बहस या आवेगी ख़र्च से बचें, परिवार संग २० मिनट शांत समय बिताएँ और समय पर हल्का भोजन कर विश्राम करें।`,
  ];

  const dailyRoutineStepsEn = [
    `Morning (5 min): Sit facing ${personalDirObj?.nameEn ?? 'North-East'}, take 5 calm breaths, and write down your top 2 priorities.`,
    `Midday (Key Work): Place vital talks, decisions, or submissions near ${peakWindow.labelEn} / Abhijit; keep routine admin for ${cautionWindow.labelEn}.`,
    `Evening (Reset): Pause before reactive replies or impulse buys, spend 20 screen-free minutes with family, and keep sleep regular.`,
  ];

  const buildEasy = (isEn: boolean): EasySpanReading => {
    const peakWhen = formatEasyRange(peakWindow, isIntraday, isEn);
    const cautionWhen = formatEasyRange(cautionWindow, isIntraday, isEn);
    const nums = [...new Set(personalLuckyNums)].join(', ');
    const lang = isEn ? 1 : 0;
    const areas = (['career', 'wealth', 'relationships', 'health'] as const).map((id): EasyArea => {
      const score = domains.find((d) => d.id === id)?.score ?? overallScore;
      const a = EASY_AREAS[id];
      return { id, score, name: a.name[lang], text: (score >= 68 ? a.good : score >= 56 ? a.mixed : a.care)[lang] };
    });
    if (isEn) {
      return {
        areas,
        verdict:
          verdictTier === 'ati-uttam' || verdictTier === 'uttam'
            ? 'A good time; go ahead with your plans.'
            : verdictTier === 'madhyam'
              ? 'A mixed time; keep big decisions for the best day.'
              : 'Go slow and avoid new risks.',
        dos: [
          `Keep your most important work for ${peakWhen}.`,
          `Face ${personalDirObj?.nameEn ?? 'North-East'} while working.`,
          `Your lucky numbers: ${nums}.`,
        ],
        donts: [
          `Avoid arguments, lending and haste around ${cautionWhen}.`,
          dishaShoolMatches > 0
            ? 'Put off long trips that are not necessary.'
            : 'Do not sign new money deals during Rahu Kaal.',
        ],
        remedies: [
          'Say a short prayer or give a small donation in the morning.',
          'Offer water to the rising Sun, or feed birds or cows.',
          'Breathe slowly for 5 minutes before important work.',
        ],
        peakWhen,
        peakUse: noCleanTime
          ? 'Best of this span, but not a clean good time; keep new starts for later.'
          : 'Good for meetings, decisions and new starts.',
        cautionWhen,
        cautionUse: 'Do only routine work; do not promise in a hurry.',
      };
    }
    return {
      areas,
      verdict:
        verdictTier === 'ati-uttam' || verdictTier === 'uttam'
          ? 'समय अच्छा है, सोचा हुआ काम आगे बढ़ाएँ।'
          : verdictTier === 'madhyam'
            ? 'समय मिला-जुला है, बड़े फ़ैसले अच्छे दिन पर रखें।'
            : 'अभी धीरे चलें, नया जोखिम न लें।',
      dos: [
        `सबसे ज़रूरी काम ${peakWhen} के लिए रखें।`,
        `काम करते समय मुँह ${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'} की ओर रखें।`,
        `आपके शुभ अंक: ${nums}।`,
      ],
      donts: [
        `${cautionWhen} के आसपास बहस, उधार और जल्दबाज़ी से बचें।`,
        dishaShoolMatches > 0
          ? 'जो लंबी यात्रा ज़रूरी न हो, उसे टाल दें।'
          : 'राहु काल में पैसों का नया समझौता न करें।',
      ],
      remedies: [
        `सुबह ${activeMahaPlanet} का मंत्र जपें या छोटा-सा दान करें।`,
        lkRemedyLine,
        'ज़रूरी काम से पहले 5 मिनट धीरे-धीरे गहरी साँस लें।',
      ],
      peakWhen,
      peakUse: noCleanTime
        ? 'बाकी से ठीक है, पर पूरा शुभ समय नहीं; नया काम बाद में शुरू करें।'
        : 'मीटिंग, बड़ा फ़ैसला या नई शुरुआत के लिए अच्छा।',
      cautionWhen,
      cautionUse: 'सिर्फ़ रोज़ के काम करें, जल्दी में वादा न करें।',
    };
  };

  const formulaStr = `दशा ${dashaRead.vote} × 2 + गोचर ${gocharRead.vote} + जन्म ${janma.vote} = ${dashaRead.vote * 2 + gocharRead.vote + janma.vote}`;

  return {
    threeSigns,
    timeNoteHi: time.noteHi,
    timeNoteEn: time.noteEn,
    startDateIso: start.toISOString(),
    endDateIso: end.toISOString(),
    spanLabelHi: spanMeta.hi,
    spanLabelEn: spanMeta.en,
    spanKind: spanMeta.kind,
    overallScore,
    verdictTier,
    parashari: { janma, dasha: dashaRead, gochar: gocharRead },
    agreement,
    verdictLabelHi,
    verdictLabelEn,
    favorableCount,
    balancedCount,
    cautionCount,
    formulaStr,
    finalHeadlineHi,
    finalHeadlineEn,
    finalVerdictStoryHi,
    finalVerdictStoryEn,
    laymanVerdictSummaryHi,
    laymanVerdictSummaryEn,
    dailyRoutineStepsHi,
    dailyRoutineStepsEn,
    peakWindow,
    cautionWindow,
    dashaRangeSummaryHi: uniqueDashas.join(' → '),
    dashaRangeSummaryEn: uniqueDashasEn.join(' → '),
    checkpoints,
    shastras,
    domains,
    dosHi,
    dosEn,
    dontsHi,
    dontsEn,
    remediesHi,
    remediesEn,
    easy: { hi: buildEasy(false), en: buildEasy(true) },
    usedRealScans: {
      palm: palmUsedReal,
      thumb: thumbUsedReal,
      samudrika: samudrikaUsedReal,
    },
  };
}

/** "आज" की अवधि: सुबह 6:00 से रात 11:30। सिंपल मोड और एडवांस का स्कोरकार्ड, दोनों यही लेते हैं। */
export function todaySpan(date: Date): { start: Date; end: Date } {
  const [y, m, d] = [date.getFullYear(), date.getMonth(), date.getDate()];
  return { start: new Date(y, m, d, 6, 0, 0), end: new Date(y, m, d, 23, 30, 0) };
}
