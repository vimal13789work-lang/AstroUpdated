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

import type { AshtakavargaReport } from './ashtakavarga';
import { calculateAyurJyotish } from './ayurJyotishEngine';
import { loadAngoothaReadings } from './angoothaPhotoEngine';
import {
  computeChouganDestinyCross,
  computeDailyRealTimeSync,
  computeForeheadLines,
  diagnoseLalKitabTevas,
} from './bhavishyaDeepEngines';
import {
  analyzeHastarekha,
  analyzeSamudrikaVidya,
  buildNandiNadiReport,
  calculateChineseAstrology,
  calculateGanitiyaNumerology,
  calculatePersonalCycle,
  getRecommendedPalmSelection,
  getRecommendedSamudrika,
  getRecommendedThumbPattern,
  THUMB_PATTERNS,
} from './bhavishyaVidyaEngine';
import { computeDailyRashifal } from './dailyRashifal';
import { buildUnifiedLifeForecastReport } from './dashaGocharAshtakavargaEngine';
import { loadHandPhotoReadings } from './handPhotoEngine';
import { loadSamudrikaReadings } from './samudrikaPhotoEngine';
import type { AppLanguageMode } from './i18n';
import { calculateJaiminiProfile } from './jaiminiSutramEngine';
import { calculateKPAstrology } from './kpAstrologyEngine';
import { buildLalKitabDeepSuite } from './lalKitabDeepEngine';
import { buildPanchapakshiSchedule } from './panchapakshi';
import { buildRamalPrashnavali } from './ramalAndOraclesEngine';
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
import { clampScore, computeUnifiedShastraConsensus } from './jyotishCore';
import { calculateVimshottariDasha } from './vimshottariDasha';

export type ShastraCategoryGroup = 'vedic' | 'timing' | 'body' | 'remedy';

export interface ShastraSpanReading {
  id: string;
  targetSubView: BhavishyaSubViewId;
  category: ShastraCategoryGroup;
  nameHi: string;
  nameEn: string;
  weightPct: number;
  score: number; // 0..100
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
}

export interface TimeSpanCheckpoint {
  isoDateTime: string;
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
}

export interface TimeSpanDomainVerdict {
  id: 'career' | 'wealth' | 'relationships' | 'health' | 'spiritual';
  nameHi: string;
  nameEn: string;
  score: number;
  summaryHi: string;
  summaryEn: string;
}

export interface AllShastraTimeSpanReport {
  startDateIso: string;
  endDateIso: string;
  spanLabelHi: string;
  spanLabelEn: string;
  spanKind: 'intraday' | 'multi-day' | 'multi-month';
  overallScore: number;
  verdictTier: 'ati-uttam' | 'uttam' | 'madhyam' | 'savdhan';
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
  usedRealScans: {
    palm: boolean;
    thumb: boolean;
    samudrika: boolean;
  };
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
  };
  birthCity: CityLocation;
  currentCity: CityLocation;
  languageMode: AppLanguageMode;
}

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

  // Build evenly spaced sample checkpoints across [start, end]
  const sampleCount = isIntraday ? 6 : spanMeta.kind === 'multi-day' ? 7 : 8;
  const sampleDates: Date[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const t = i / (sampleCount - 1);
    sampleDates.push(new Date(start.getTime() + t * (end.getTime() - start.getTime())));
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
  }

  const cpCalcs: CheckpointCalc[] = sampleDates.map((dt) => {
    const minuteOfDay = dt.getHours() * 60 + dt.getMinutes();
    const transitChart = calculateVedicKundali({
      name: 'कालखंड गोचर',
      birthDateStr: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      birthTimeStr: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
      city: currentCity,
      referenceDate: dt,
    });
    const dasha = calculateVimshottariDasha(dashaConfig, dt);
    const triReport = buildUnifiedLifeForecastReport({
      kundali,
      transitKundali: transitChart,
      dasha,
      ashtakavargaReport,
      selectedDate: dt,
    });
    const panchang = calculateVedicPanchang(dt, currentCity);
    const rashifal = computeDailyRashifal(panchang, natalMoonRashiIdx, janmaNakshatraIdx);
    const moment = inspectMomentOfDay(panchang, minuteOfDay);
    const pakshi = buildPanchapakshiSchedule({
      panchang,
      janmaNakshatraIndex: janmaNakshatraIdx,
      birthIsShukla,
      nowMinutes: minuteOfDay,
    });
    const personalCycle = calculatePersonalCycle(kundali.birthDateStr, dt);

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
    const pakshiScore = clamp(Math.round(pakshi.currentSlot.activity.strengthPct * 0.72 + 22));
    const numDayScore = [1, 3, 5, 6, 9].includes(personalCycle.personalDay) ? 78 : 65;

    const pointScore = clamp(
      Math.round(
        triReport.overallScore * 0.56 +
          (panchangScore + taraBonus + muhuratShift) * 0.22 +
          pakshiScore * 0.12 +
          numDayScore * 0.1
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
    };
  });

  const midCalc = cpCalcs[Math.floor(cpCalcs.length / 2)];
  const startCalc = cpCalcs[0];
  const endCalc = cpCalcs[cpCalcs.length - 1];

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
  const kpStart = calculateKPAstrology(kundali, start);
  const kpMid = calculateKPAstrology(kundali, midDate);
  const lalKitabStart = buildLalKitabDeepSuite(kundali, ashtakavargaReport, start);
  const lalKitabEnd = buildLalKitabDeepSuite(kundali, ashtakavargaReport, end);
  const tevaList = diagnoseLalKitabTevas(kundali);
  const jaimini = calculateJaiminiProfile(kundali);
  const nandiNadi = buildNandiNadiReport(kundali);
  const ayurJyotish = calculateAyurJyotish(kundali);
  const numerology = calculateGanitiyaNumerology(
    kundali.birthDateStr,
    profile.name,
    midDate.getFullYear()
  );
  const chineseStart = calculateChineseAstrology(kundali.birthDateStr);
  const chougan = computeChouganDestinyCross(kundali);
  const foreheadLines = computeForeheadLines(kundali);
  const samudrika = analyzeSamudrikaVidya(getRecommendedSamudrika(kundali));
  const ramal = buildRamalPrashnavali(
    [
      (start.getDate() % 4) + 1,
      (midDate.getMonth() % 4) + 1,
      (end.getHours() % 4) + 1,
    ],
    ''
  );
  const realTimeMid = computeDailyRealTimeSync(
    midDate.getHours() * 60 + midDate.getMinutes(),
    midCalc.panchang
  );

  // Check if user has real saved Palm / Thumb scans on device
  const savedPalms = loadHandPhotoReadings();
  const latestPalm = savedPalms[0];
  const fallbackPalm = analyzeHastarekha(getRecommendedPalmSelection(kundali));
  const palmUsedReal = Boolean(latestPalm?.analysis?.isValidHand);

  const savedThumbs = loadAngoothaReadings();
  const latestThumb = savedThumbs[0];
  const fallbackThumbId = getRecommendedThumbPattern(kundali);
  const thumbUsedReal = Boolean(latestThumb?.result?.isValidThumb);
  const effectiveThumbMeta = latestThumb
    ? THUMB_PATTERNS[latestThumb.result.primaryPattern]
    : THUMB_PATTERNS[fallbackThumbId];

  const savedSamudrika = loadSamudrikaReadings();
  const latestSamudrika = savedSamudrika[0];
  const samudrikaUsedReal = Boolean(latestSamudrika?.result?.isValidSubject);

  // Aggregate scores per Shastra across checkpoints
  const avgDashaScore = Math.round(
    cpCalcs.reduce((s, c) => s + c.triReport.pillars[0].score, 0) / cpCalcs.length
  );
  const avgGocharSavScore = Math.round(
    cpCalcs.reduce(
      (s, c) => s + Math.round((c.triReport.pillars[1].score + c.triReport.pillars[2].score) / 2),
      0
    ) / cpCalcs.length
  );
  const avgPanchangScore = Math.round(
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
  );

  const kpScore = clamp(
    Math.round(
      ((kpStart.favorableYesNoVerdict ? 78 : 56) +
        (kpMid.favorableYesNoVerdict ? 80 : 58) +
        kpMid.confidenceScore) /
        3
    )
  );

  const lkNekStart = lalKitabStart.baseReport.planets.filter((p) => p.verdict === 'good').length;
  const lkVarshaStart = lalKitabStart.varshaphalShifts.filter(
    (v) => v.annualVerdict === 'good'
  ).length;
  const lkVarshaEnd = lalKitabEnd.varshaphalShifts.filter(
    (v) => v.annualVerdict === 'good'
  ).length;
  const activeTevaIssues = tevaList.filter((t) => t.active).length;
  const lkScore = clamp(
    58 + lkNekStart * 3 + Math.round((lkVarshaStart + lkVarshaEnd) * 1.6) - activeTevaIssues * 5
  );

  const atmakaraka = jaimini.charaKarakas[0];
  const jaiminiScore = clamp(
    68 + (jaimini.arudhaPadas.length >= 3 ? 10 : 4) + (midCalc.triReport.overallScore >= 70 ? 8 : 0)
  );

  const nadiScore = clamp(
    Math.round(nandiNadi.verdict.goodPct * 0.8 + (midCalc.triReport.pillars[1].score >= 68 ? 14 : 6))
  );

  const avgNumScore = Math.round(
    cpCalcs.reduce((s, c) => {
      const pyBoost = [1, 3, 5, 6, 8, 9].includes(c.personalCycle.personalYear) ? 6 : 0;
      const pmBoost = [1, 3, 5, 6, 8].includes(c.personalCycle.personalMonth) ? 5 : 0;
      return s + clamp(Math.round(numerology.harmonyScore * 0.82) + pyBoost + pmBoost);
    }, 0) / cpCalcs.length
  );

  const avgPakshiScore = Math.round(
    cpCalcs.reduce(
      (s, c) => s + clamp(Math.round(c.pakshi.currentSlot.activity.strengthPct * 0.75 + 20)),
      0
    ) / cpCalcs.length
  );
  const microTimingScore = clamp(Math.round((avgPakshiScore + realTimeMid.resonancePct) / 2));

  const palmScore = palmUsedReal
    ? clamp(
        Math.round(
          latestPalm.analysis.majorLines.reduce((acc, l) => acc + l.strength, 0) /
            Math.max(1, latestPalm.analysis.majorLines.length)
        )
      )
    : clamp(fallbackPalm.verdict.goodPct);

  const thumbScore = thumbUsedReal
    ? clamp(
        Math.round(
          latestThumb.result.patternConfidence * 0.6 + latestThumb.result.yavaScore * 0.4
        )
      )
    : clamp(effectiveThumbMeta.verdict.goodPct);

  const samudrikaScore = samudrikaUsedReal
    ? clamp(
        Math.round(
          latestSamudrika.result.overallHarmonyScore * 0.58 +
            (latestSamudrika.result.facial.triBhag?.balanceScore ?? latestSamudrika.result.facial.goldenRatioScore) * 0.22 +
            (foreheadLines[0]?.score ?? 75) * 0.2
        )
      )
    : clamp(
        Math.round((samudrika.verdict.goodPct + (foreheadLines[0]?.score ?? 75)) / 2)
      );

  const ayurVitalityScore = clamp(
    Math.round(
      92 -
        (Math.abs(ayurJyotish.vataScore - 33) +
          Math.abs(ayurJyotish.pittaScore - 33) +
          Math.abs(ayurJyotish.kaphaScore - 34)) *
          0.45
    )
  );
  const ayurScore = clamp(
    Math.round(
      ayurVitalityScore * 0.65 +
        (midCalc.triReport.domainForecasts.find((d) => d.id === 'health')?.unifiedScore ?? 72) * 0.35
    )
  );

  // Vastu & Chinese
  const personalDirId = getPersonalLagnaVastuDirection(kundali.lagnaRashiIndex);
  const personalDirObj = VASTU_SECTORS.find((v) => v.id === personalDirId);
  const dishaShoolMatches = cpCalcs.filter(
    (c) => WEEKDAY_DISHA_SHOOL_ID[c.panchang.weekdayIndex] === personalDirId
  ).length;
  const globalVastuScore = clamp(
    Math.round(
      (chineseStart.verdict.goodPct + chougan.overallBalanceScore + ramal.verdict.goodPct) / 3 -
        dishaShoolMatches * 3
    )
  );

  // Build 14 Shastra Span Readings
  const shastras: ShastraSpanReading[] = [
    {
      id: 'parashari-dasha',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'पाराशरी कुंडली व विंशोत्तरी दशा',
      nameEn: 'Parashari Kundali & Vimshottari Dasha',
      weightPct: 16,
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
      detailHi: midCalc.triReport.pillars[0].reasoningHi,
      detailEn: midCalc.triReport.pillars[0].reasoningEn,
      keyFactorHi: `${kundali.avakahada.lagnaRashiHi} लग्न · षड्बल समन्वय`,
      keyFactorEn: `Lagna ${kundali.lagnaRashiIndex + 1} · Shadbala active`,
    },
    {
      id: 'gochar-sav',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'ग्रह गोचर व अष्टकवर्ग (SAV/BAV)',
      nameEn: 'Gochar Transits & Ashtakavarga',
      weightPct: 14,
      score: avgGocharSavScore,
      status: toStatus(avgGocharSavScore),
      statusLabelHi: avgGocharSavScore >= 68 ? 'प्रबल पक्ष' : avgGocharSavScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: avgGocharSavScore >= 68 ? 'Favorable' : avgGocharSavScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: `गोचर वेध + ${ashtakavargaReport.totalSavBindus}/337 SAV बिंदु संतुलन`,
      headlineEn: `Transit Vedha + ${ashtakavargaReport.totalSavBindus}/337 SAV Bindu alignment`,
      detailHi: midCalc.triReport.pillars[1].reasoningHi,
      detailEn: midCalc.triReport.pillars[1].reasoningEn,
      keyFactorHi: midCalc.triReport.pillars[2].headlineHi,
      keyFactorEn: midCalc.triReport.pillars[2].headlineEn,
    },
    {
      id: 'panchang-muhurat',
      targetSubView: 'panch-pakshi',
      category: 'timing',
      nameHi: 'पंचांग, ताराबल, चन्द्रबल व मुहूर्त',
      nameEn: 'Panchang, Tarabala & Muhurat',
      weightPct: 10,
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
    },
    {
      id: 'kp-system',
      targetSubView: 'nakshatra-kp',
      category: 'vedic',
      nameHi: 'कृष्णमूर्ति पद्धति (KP 249 उप-स्वामी)',
      nameEn: 'KP System (249 Sub-Lords)',
      weightPct: 9,
      score: kpScore,
      status: toStatus(kpScore),
      statusLabelHi: kpScore >= 68 ? 'सकारात्मक' : kpScore >= 54 ? 'संतुलित' : 'सावधानी',
      statusLabelEn: kpScore >= 68 ? 'Favorable' : kpScore >= 54 ? 'Balanced' : 'Caution',
      headlineHi: kpMid.favorableYesNoVerdict
        ? 'कार्येश उपनक्षत्र स्वामी कार्य-सिद्धि के पक्ष में'
        : 'मिश्रित उपनक्षत्र संकेत — स्पष्ट शर्तें लाभकारी',
      headlineEn: kpMid.favorableYesNoVerdict
        ? 'Ruling Sub-Lords signal fruitful execution'
        : 'Mixed Sub-Lord significators — verify fine print',
      detailHi: `अवधि के आरंभ से मध्य तक भाव २, १० व ११ के KP कार्येश ग्रहों का औसत फल-बल ${kpScore}% है।`,
      detailEn: `Across this window, KP cuspal sub-lord links for Houses 2, 10 & 11 evaluate to ${kpScore}% overall promise.`,
      keyFactorHi: `KP समग्र फल-बल: ${kpMid.confidenceScore}%`,
      keyFactorEn: `KP Overall Promise: ${kpMid.confidenceScore}%`,
    },
    {
      id: 'lal-kitab',
      targetSubView: 'lal-kitab',
      category: 'remedy',
      nameHi: 'लाल किताब १९३९ (वर्षफल व तेवा)',
      nameEn: 'Lal Kitab 1939 (Varshaphal & Teva)',
      weightPct: 10,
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
    },
    {
      id: 'jaimini',
      targetSubView: 'kundali-jyotish',
      category: 'vedic',
      nameHi: 'महर्षि जैमिनी सूत्र (आत्मकारक)',
      nameEn: 'Jaimini Sutram (Chara Karakas)',
      weightPct: 5,
      score: jaiminiScore,
      status: toStatus(jaiminiScore),
      statusLabelHi: jaiminiScore >= 68 ? 'उन्नत' : 'संतुलित',
      statusLabelEn: jaiminiScore >= 68 ? 'Strong' : 'Balanced',
      headlineHi: `आत्मकारक: ${atmakaraka?.planetHi ?? 'सूर्य'} · कारकांश ${jaimini.karakamshaRashiHi}`,
      headlineEn: `Atmakaraka: ${atmakaraka?.planetKey ?? 'sun'} · Karakamsa active`,
      detailHi: 'आत्मकारक व अमात्यकारक ग्रहों का स्वांश-पद संबंध इस अवधि में आत्म-विकास व निर्णय स्पष्टता को दिशा देता है।',
      detailEn: 'Atmakaraka & Amatyakaraka dignity steer inner purpose and career authority across this timeframe.',
      keyFactorHi: `कारकांश व ${jaimini.arudhaPadas.length} आरूढ़ पद सक्रिय`,
      keyFactorEn: `Karakamsa & ${jaimini.arudhaPadas.length} Arudha Padas active`,
    },
    {
      id: 'nandi-nadi',
      targetSubView: 'nandi-nadi',
      category: 'vedic',
      nameHi: 'नंदी नाड़ी (जीव–कर्म त्रिकोण)',
      nameEn: 'Nandi Nadi (Jeeva–Karma Trine)',
      weightPct: 6,
      score: nadiScore,
      status: toStatus(nadiScore),
      statusLabelHi: nadiScore >= 68 ? 'शुभ संयोग' : 'संतुलित',
      statusLabelEn: nadiScore >= 68 ? 'Auspicious' : 'Balanced',
      headlineHi: nandiNadi.verdict.titleHi,
      headlineEn: nandiNadi.verdict.titleEn,
      detailHi: nandiNadi.verdict.lifeStoryHi,
      detailEn: nandiNadi.verdict.lifeStoryEn,
      keyFactorHi: 'गुरु (जीव) × शनि (कर्म) नाड़ी योग',
      keyFactorEn: 'Jupiter (Jeeva) x Saturn (Karma) Nadi axis',
    },
    {
      id: 'numerology',
      targetSubView: 'ganitiya-ank',
      category: 'timing',
      nameHi: 'गणितीय अंक विद्या व पर्सनल चक्र',
      nameEn: 'Numerology & Personal Cycle',
      weightPct: 6,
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
    },
    {
      id: 'micro-timing',
      targetSubView: 'panch-pakshi',
      category: 'timing',
      nameHi: 'पंच पक्षी, होरा व स्वरोदय (सूक्ष्म समय)',
      nameEn: 'Panch Pakshi, Hora & Swara',
      weightPct: 6,
      score: microTimingScore,
      status: toStatus(microTimingScore),
      statusLabelHi: microTimingScore >= 68 ? 'तीव्र बल' : microTimingScore >= 54 ? 'मध्यम' : 'विश्राम याम',
      statusLabelEn: microTimingScore >= 68 ? 'Peak Yama' : microTimingScore >= 54 ? 'Steady' : 'Rest Yama',
      headlineHi: `${midCalc.pakshi.userBird.nameHi} (${midCalc.pakshi.currentSlot.activity.nameHi}) · ${midCalc.moment.activeHora?.nameHi ?? 'होरा'}`,
      headlineEn: `${midCalc.pakshi.userBird.nameEn} (${midCalc.pakshi.currentSlot.activity.nameEn}) · Live Swara Sync`,
      detailHi: `पक्षी याम बल ${midCalc.pakshi.currentSlot.activity.strengthPct}% और स्वरोदय तालमेल ${realTimeMid.resonancePct}% दर्शाता है।`,
      detailEn: `Bird Yama drive is ${midCalc.pakshi.currentSlot.activity.strengthPct}% with ${realTimeMid.resonancePct}% Swara breath alignment.`,
      keyFactorHi: `${midCalc.pakshi.currentSlot.timeRangeLabel}`,
      keyFactorEn: `${midCalc.pakshi.currentSlot.timeRangeLabel}`,
    },
    {
      id: 'hastarekha',
      targetSubView: 'hastarekha',
      category: 'body',
      nameHi: palmUsedReal ? 'हस्तरेखा (आपका लाइव फ़ोटो स्कैन)' : 'हस्तरेखा ज्योतिष (कुंडली समन्वित)',
      nameEn: palmUsedReal ? 'Hastarekha (Your Saved Photo Scan)' : 'Hastarekha (Natal-Synced Palm)',
      weightPct: 5,
      score: palmScore,
      status: toStatus(palmScore),
      usesRealScan: palmUsedReal,
      statusLabelHi: palmScore >= 68 ? 'सबल रेखाएँ' : 'संतुलित',
      statusLabelEn: palmScore >= 68 ? 'Strong Lines' : 'Balanced',
      headlineHi: palmUsedReal ? latestPalm.analysis.headline : fallbackPalm.verdict.titleHi,
      headlineEn: palmUsedReal ? latestPalm.analysis.headline : fallbackPalm.verdict.titleEn,
      detailHi: palmUsedReal ? latestPalm.analysis.overallSummary : fallbackPalm.summaryHi,
      detailEn: palmUsedReal ? latestPalm.analysis.overallSummary : fallbackPalm.summaryEn,
      keyFactorHi: palmUsedReal ? 'डिवाइस पर सहेजे गए हस्त स्कैन से लिया गया' : 'कुंडली पर्वत समन्वय आधारित',
      keyFactorEn: palmUsedReal ? 'Using your saved on-device palm scan' : 'Synced to natal palm mounts',
    },
    {
      id: 'angootha',
      targetSubView: 'angootha',
      category: 'body',
      nameHi: thumbUsedReal ? 'अंगूठा शास्त्र (आपका लाइव स्कैन)' : 'अंगूठा शास्त्र (नाड़ी वर्ग)',
      nameEn: thumbUsedReal ? 'Angootha Shastra (Your Saved Scan)' : 'Angootha Shastra (Nadi Class)',
      weightPct: 4,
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
      weightPct: 3,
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
    },
    {
      id: 'ayur-jyotish',
      targetSubView: 'kundali-jyotish',
      category: 'remedy',
      nameHi: 'आयुर्ज्योतिष (त्रिदोष व प्राण-बल)',
      nameEn: 'Ayur-Jyotish (Tridosha & Vitality)',
      weightPct: 3,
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
    },
    {
      id: 'global-vastu',
      targetSubView: 'vastu',
      category: 'remedy',
      nameHi: 'वास्तु दिशा, चौगान व चीनी वर्ष-चक्र',
      nameEn: 'Vastu, Chougan & Chinese Cycle',
      weightPct: 3,
      score: globalVastuScore,
      status: toStatus(globalVastuScore),
      statusLabelHi: dishaShoolMatches === 0 ? 'दिशा अनुकूल' : 'दिशा सावधानी',
      statusLabelEn: dishaShoolMatches === 0 ? 'Aligned' : 'Watch Direction',
      headlineHi: `शुभ लग्न दिशा: ${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'} · चीनी राशि: ${chineseStart.animal.nameHi}`,
      headlineEn: `Favorable Direction: ${personalDirObj?.nameEn ?? 'North-East'} · Zodiac: ${chineseStart.animal.nameEn}`,
      detailHi: `${chougan.synthesisHi} (अवधि में दिशा-शूल टकराव बिंदु: ${dishaShoolMatches})`,
      detailEn: `${chougan.synthesisEn} (Disha-Shool overlap points in span: ${dishaShoolMatches})`,
      keyFactorHi: `दिशा: ${personalDirObj?.nameHi ?? 'पूर्व/उत्तर'}`,
      keyFactorEn: `Focus Dir: ${personalDirObj?.nameEn ?? 'East/North'}`,
    },
  ];

  // Overall weighted consensus across all 14 Shastras (including cross-discipline spread)
  const shastraConsensus = computeUnifiedShastraConsensus(
    shastras.map((x) => ({
      id: x.id,
      label: x.nameEn,
      score: x.score,
      weight: x.weightPct,
    }))
  );
  const overallScore = clamp(shastraConsensus.score);

  const favorableCount = shastras.filter((s) => s.status === 'favorable').length;
  const balancedCount = shastras.filter((s) => s.status === 'balanced').length;
  const cautionCount = shastras.filter((s) => s.status === 'caution').length;

  const verdictTier: AllShastraTimeSpanReport['verdictTier'] =
    overallScore >= 76 && cautionCount <= 1
      ? 'ati-uttam'
      : overallScore >= 66
        ? 'uttam'
        : overallScore >= 54
          ? 'madhyam'
          : 'savdhan';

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

  // Build Timeline Checkpoints + identify Peak & Caution windows
  const checkpoints: TimeSpanCheckpoint[] = cpCalcs.map((cp) => {
    const lbl = formatLocalLabel(cp.date, isIntraday);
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
    };
  });

  const sortedByScore = [...checkpoints].sort((a, b) => b.score - a.score);
  const peakWindow = sortedByScore[0];
  const cautionWindow = sortedByScore[sortedByScore.length - 1];

  // 5 Domain Breakdowns averaging Dasha×Gochar×SAV + Nadi + Numerology + Palmistry + Ayur
  const avgDomain = (domainId: 'career' | 'wealth' | 'relationships' | 'health' | 'spiritual') => {
    if (domainId === 'spiritual') {
      return clamp(Math.round((nadiScore + kpScore + avgPanchangScore + thumbScore) / 4));
    }
    const triAvg =
      cpCalcs.reduce(
        (s, c) =>
          s +
          (c.triReport.domainForecasts.find((d) => d.id === domainId)?.unifiedScore ?? overallScore),
        0
      ) / cpCalcs.length;
    if (domainId === 'career') return clamp(Math.round((triAvg * 0.6 + kpScore * 0.25 + palmScore * 0.15)));
    if (domainId === 'wealth') return clamp(Math.round((triAvg * 0.6 + lkScore * 0.25 + avgNumScore * 0.15)));
    if (domainId === 'relationships') return clamp(Math.round((triAvg * 0.65 + samudrikaScore * 0.2 + nadiScore * 0.15)));
    return clamp(Math.round((triAvg * 0.55 + ayurScore * 0.3 + microTimingScore * 0.15)));
  };

  const domains: TimeSpanDomainVerdict[] = [
    {
      id: 'career',
      nameHi: 'आजीविका, पद व कार्य-सिद्धि',
      nameEn: 'Career, Authority & Execution',
      score: avgDomain('career'),
      summaryHi:
        avgDomain('career') >= 68
          ? 'दशा, KP कार्येश और अष्टकवर्ग कर्म क्षेत्र में ठोस उन्नति व निर्णय-शक्ति दे रहे हैं।'
          : 'नियमित योजना और महत्वपूर्ण कार्य पीक विंडो में करने से अवरोध टलेंगे।',
      summaryEn:
        avgDomain('career') >= 68
          ? 'Dasha, KP significators, and Ashtakavarga actively reinforce career initiatives.'
          : 'Anchor major meetings during the peak sub-window and confirm details carefully.',
    },
    {
      id: 'wealth',
      nameHi: 'धन-प्रवाह, निवेश व संचय',
      nameEn: 'Wealth Flow, Savings & Contracts',
      score: avgDomain('wealth'),
      summaryHi:
        avgDomain('wealth') >= 68
          ? 'लाल किताब वर्षफल, अंक चक्र व धन भाव के बिंदु वित्तीय स्थिरता के पक्ष में हैं।'
          : 'अनावश्यक खर्च व जल्दबाजी भरे बड़े निवेश से बचकर बचत पर ध्यान दें।',
      summaryEn:
        avgDomain('wealth') >= 68
          ? 'Lal Kitab Varshaphal, Personal cycle, and H2/H11 bindus favor structured gains.'
          : 'Guard against impulse outflows and verify written agreements twice.',
    },
    {
      id: 'relationships',
      nameHi: 'परिवार, दांपत्य व साझेदारी',
      nameEn: 'Relationships, Home & Partnerships',
      score: avgDomain('relationships'),
      summaryHi:
        avgDomain('relationships') >= 68
          ? 'चन्द्र गोचर, सप्तम बल व सामुद्रिक सामंजस्य से मधुर संवाद व सहयोग बढ़ेगा।'
          : 'संवाद में कोमलता रखें और संवेदनशील चर्चा शांत स्वर (इड़ा) के समय करें।',
      summaryEn:
        avgDomain('relationships') >= 68
          ? 'Lunar harmony and partnership indicators nurture warm understanding.'
          : 'Lead sensitive discussions gently and allow breathing room for mutual clarity.',
    },
    {
      id: 'health',
      nameHi: 'आरोग्य, प्राण-शक्ति व स्फूर्ति',
      nameEn: 'Health, Stamina & Prana Vitality',
      score: avgDomain('health'),
      summaryHi:
        avgDomain('health') >= 68
          ? 'आयुर्ज्योतिष व पंच पक्षी प्राण-बल इस अवधि में उत्तम ऊर्जा व रिकवरी दिखा रहे हैं।'
          : `${ayurJyotish.dominantDoshaHi} संतुलन हेतु पर्याप्त नींद, जल और हल्का सात्त्विक भोजन रखें।`,
      summaryEn:
        avgDomain('health') >= 68
          ? 'Ayur-Jyotish and Panch Pakshi vitality sustain crisp daily resilience.'
          : 'Honor Tridosha balance with steady hydration, light sattvic meals, and unhurried sleep.',
    },
    {
      id: 'spiritual',
      nameHi: 'मानसिक शांति, साधना व अंतर्ज्ञान',
      nameEn: 'Peace of Mind, Sadhana & Intuition',
      score: avgDomain('spiritual'),
      summaryHi: 'नंदी नाड़ी, अंगूठा-यव और पंचांग योग ध्यान व सही अंतर्दृष्टि को बल प्रदान कर रहे हैं।',
      summaryEn: 'Nandi Nadi, Angootha intuition cues, and Panchang alignment deepen inner clarity.',
    },
  ];

  // Top Do's, Don'ts & Consolidated Remedies
  const topShastras = [...shastras].sort((a, b) => b.score - a.score);
  const weakShastras = [...shastras].sort((a, b) => a.score - b.score);
  const personalLuckyNums = [numerology.mulank, numerology.bhagyank];

  const dosHi = [
    `इस पूरे कालखंड का सबसे प्रबल समय (${peakWindow.labelHi} · स्कोर ${peakWindow.score}%) महत्वपूर्ण निर्णयों, हस्ताक्षर या नई शुरुआत के लिए चुनें।`,
    `लग्न शुभ दिशा (${personalDirObj?.nameHi ?? 'उत्तर-पूर्व'}) की ओर मुख कर मुख्य कार्य व योजना बनाएँ।`,
    midCalc.rashifal.tarabala?.quality === 'shubh'
      ? `शुभ ताराबल (${midCalc.rashifal.tarabala.nameHi}) सक्रिय है—अटके कार्य पूरे करने के लिए उत्तम अवसर है।`
      : `दैनिक पंचांग में अभिजीत मुहूर्त व अपने मूलांक-भाग्यांक (${personalLuckyNums.join(', ')}) का उपयोग करें।`,
  ];

  const dosEn = [
    `Schedule high-stakes talks or launches during your Peak Sub-Window (${peakWindow.labelEn} · ${peakWindow.score}%).`,
    `Face your favorable Lagna Vastu direction (${personalDirObj?.nameEn ?? 'North-East'}) when planning or signing.`,
    `Leverage active ${topShastras[0].nameEn} momentum (${topShastras[0].score}%) and your core Personal Numbers (${personalLuckyNums.join(', ')}).`,
  ];

  const dontsHi = [
    `सावधानी बिंदु (${cautionWindow.labelHi} · स्कोर ${cautionWindow.score}%) के आसपास आवेशपूर्ण विवाद, ऋण लेन-देन या जल्दबाज़ी न करें।`,
    `${weakShastras[0].nameHi} (${weakShastras[0].score}%) इस अवधि की सबसे संवेदनशील कड़ी है—बिना दोहरी जाँच के जोखिम न लें।`,
    dishaShoolMatches > 0
      ? 'अवधि के दिशा-शूल दिनों में अनावश्यक लंबी यात्रा बिना स्वस्ति-उपाय के टालें।'
      : 'राहु काल या संध्या संधि समय में नए वित्तीय अनुबंध टालना श्रेष्ठ रहेगा।',
  ];

  const dontsEn = [
    `Avoid heated confrontations or rushed financial commitments near ${cautionWindow.labelEn} (${cautionWindow.score}%).`,
    `Treat ${weakShastras[0].nameEn} (${weakShastras[0].score}%) as your watch-area—verify documents and assumptions twice.`,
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

  const finalHeadlineHi = `${verdictLabelHi} · ${overallScore}% सर्व-शास्त्र सहमति (${favorableCount}/१४ शास्त्र पक्ष में)`;
  const finalHeadlineEn = `${verdictLabelEn} · ${overallScore}% All-Shastra Verdict (${favorableCount}/14 Favorable)`;

  const finalVerdictStoryHi = `${spanMeta.hi} में कुंडली (${kundali.avakahada.lagnaRashiHi} लग्न), ${uniqueDashas.join(' → ')} दशा, गोचर-अष्टकवर्ग, लाल किताब वर्षफल, पंचांग, KP, नाड़ी, अंकशास्त्र, पंच पक्षी, हस्तरेखा व अंगूठा शास्त्र सहित सभी १४ विद्याओं का संयुक्त परिणाम ${overallScore}% (${verdictLabelHi}) है। ${topShastras[0].nameHi} (${topShastras[0].score}%) और ${topShastras[1].nameHi} (${topShastras[1].score}%) इस समय सर्वाधिक बल दे रहे हैं, जबकि सबसे श्रेष्ठ उप-अवधि ${peakWindow.labelHi} (${peakWindow.score}%) है।`;

  const finalVerdictStoryEn = `Across your chosen ${spanMeta.en}, combining Parashari Kundali, ${uniqueDashasEn.join(' -> ')} Dasha, Gochar × Ashtakavarga, Panchang, KP, Lal Kitab Varshaphal, Jaimini, Nandi Nadi, Numerology, Panch Pakshi/Swara, Palmistry, Angootha, Ayur-Jyotish, and Vastu yields an overall ${overallScore}% (${verdictLabelEn}). Top tailwinds come from ${topShastras[0].nameEn} (${topShastras[0].score}%), peaking around ${peakWindow.labelEn} (${peakWindow.score}%).`;

  const formulaStr = `Avg(14-Shastras Weighted · Agreement ${shastraConsensus.agreementPct}% · σ=${shastraConsensus.spreadStdDev}) = ${overallScore}%`;

  return {
    startDateIso: start.toISOString(),
    endDateIso: end.toISOString(),
    spanLabelHi: spanMeta.hi,
    spanLabelEn: spanMeta.en,
    spanKind: spanMeta.kind,
    overallScore,
    verdictTier,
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
    usedRealScans: {
      palm: palmUsedReal,
      thumb: thumbUsedReal,
      samudrika: samudrikaUsedReal,
    },
  };
}
