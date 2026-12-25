/**
 * ============================================================================
 * BHAVISHYA ADVANCED SUITE ENGINE:
 * 1. Unified Custom-Question Prashna Evaluator (KP 1-249 + Ramal + Ram Shalaka + Pakshi)
 * 2. Historical Accuracy Backtester ("Verify My Past" with Dasha + Gochar + SAV + Lal Kitab)
 * 3. 2-Person / Family Cross-Synthesis Compatibility Engine
 * 4. Conflict-Checked Unified 43-Day Remedy Protocol & Tracker Storage
 * 5. Saved Decision Journal & Outcome Accuracy Log Storage
 * ============================================================================
 * 100% Offline, Deterministic, Commercial-Safe.
 */

import type { CityLocation } from '../data/indianCities';
import { INDIAN_CITIES } from '../data/indianCities';
import { calculateAshtakavarga, type AshtakavargaReport } from './ashtakavarga';
import {
  evaluateGocharVedhaAndAshtakavarga,
  getNaisargikaScore,
  type SevenGrahaKey,
} from './advancedParashariEngine';
import type { AyurJyotishReport } from './ayurJyotishEngine';
import {
  calculateGanitiyaNumerology,
  type NumerologyReport,
} from './bhavishyaVidyaEngine';
import type { CrisisResolutionReport } from './bhavishyaMultiReportEngine';
import {
  analyzePastLifeEvent,
  type PastEventCategory,
  type SavedPastMilestone,
} from './engagementInsightsEngine';
import { calculateJaiminiProfile } from './jaiminiSutramEngine';
import {
  calculateLiveKPRulingPlanets,
  KP_ANSWER_SCORE,
  evaluateKPHorarySeed,
  type KPHorarySeedResult,
  type KPQuestion,
  type LiveKPRulingPlanetsResult,
} from './kpAstrologyEngine';
import {
  buildLalKitabDeepSuite,
  type LalKitabDeepSuiteReport,
} from './lalKitabDeepEngine';
import type { PanchapakshiSchedule } from './panchapakshi';
import {
  buildRamalPrashnavali,
  RAM_SHALAKA_CHAUPAIS,
  type RamShalakaChaupai,
} from './ramalAndOraclesEngine';
import {
  calculateVedicKundali,
  type KundaliData,
  type PlanetKey,
} from './vedicKundali';
import {
  calculateVimshottariDasha,
  type VimshottariResult,
} from './vimshottariDasha';

const PLANET_HI: Record<PlanetKey, string> = {
  sun: 'सूर्य',
  moon: 'चन्द्र',
  mars: 'मंगल',
  mercury: 'बुध',
  jupiter: 'बृहस्पति',
  venus: 'शुक्र',
  saturn: 'शनि',
  rahu: 'राहु',
  ketu: 'केतु',
};

const PLANET_EN: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

function clamp(v: number, min = 20, max = 96): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function hashStringToInt(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ============================================================================
// 1. UNIFIED CUSTOM-QUESTION PRASHNA EVALUATOR
// ============================================================================

export type PrashnaTopicId = KPQuestion;

export interface UnifiedPrashnaResult {
  question: string;
  topic: PrashnaTopicId;
  seedNumber: number;
  unifiedScore: number;
  verdictTier: 'yes' | 'conditional' | 'wait';
  verdictLabelHi: string;
  verdictLabelEn: string;
  formulaStr: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  actionStepHi: string;
  actionStepEn: string;
  kpHorary: KPHorarySeedResult;
  liveRulingPlanets: LiveKPRulingPlanetsResult;
  ramalScore: number;
  ramalSummaryHi: string;
  ramalSummaryEn: string;
  shalaka: RamShalakaChaupai;
  shalakaScore: number;
  pakshiScore: number;
  pakshiNoteHi: string;
  pakshiNoteEn: string;
}

export function evaluateUnifiedPrashnaQuestion(params: {
  question: string;
  topic: PrashnaTopicId;
  seedNumber: number;
  kundali: KundaliData;
  pakshiSchedule: PanchapakshiSchedule;
  activeNostril: 'left' | 'right';
  /** जिस पल सवाल पूछा और जिस जगह से; जन्म का शहर या चुनी हुई तारीख नहीं */
  askedAt: Date;
  city: CityLocation;
}): UnifiedPrashnaResult {
  const { question, topic, seedNumber, kundali, pakshiSchedule, activeNostril, askedAt, city } = params;

  // 1. KP Horary 1-249
  const kpHorary = evaluateKPHorarySeed(seedNumber, city, askedAt, topic);

  // 2. Ramal Prashnavali (3 dice seeded deterministically from question + seed)
  const h = hashStringToInt(`${question.trim().toLowerCase()}|${seedNumber}|${topic}`);
  const d1 = (h % 4) + 1;
  const d2 = (Math.floor(h / 7) % 4) + 1;
  const d3 = (Math.floor(h / 31) % 4) + 1;
  const ramal = buildRamalPrashnavali([d1, d2, d3], question);
  const ramalScore = clamp(ramal.verdict.goodPct, 35, 95);

  // 3. Shri Ram Shalaka (index 0..8 deterministically from seed + question hash)
  const shalakaIdx = (seedNumber + (h % 9)) % RAM_SHALAKA_CHAUPAIS.length;
  const shalaka = RAM_SHALAKA_CHAUPAIS[shalakaIdx] ?? RAM_SHALAKA_CHAUPAIS[0];
  const shalakaScore = clamp(shalaka.verdict.goodPct, 40, 96);

  // 4. Live Panch-Pakshi + Swara
  const birdPct = pakshiSchedule.currentSlot.activity.strengthPct;
  const swaraAdj = activeNostril === 'left' ? 6 : 4;
  const pakshiScore = clamp(Math.round(birdPct * 0.78 + 16 + swaraAdj), 25, 95);

  // उत्तर केपी से; रमल, शलाका और पक्षी अलग राय हैं, इन्हें एक अंक में मिलाने का आधार किसी ग्रंथ में नहीं
  const unifiedScore = KP_ANSWER_SCORE[kpHorary.answer];
  const verdictTier = ({ yes: 'yes', mixed: 'conditional', no: 'wait' } as const)[kpHorary.answer];
  const verdictLabelHi = { yes: 'हाँ, काम बनने के संकेत हैं', mixed: 'मिला-जुला: बनेगा, पर रुकावट के साथ', no: 'अभी रुकावट ज़्यादा है' }[kpHorary.answer];
  const verdictLabelEn = { yes: 'Yes, the signs support it', mixed: 'Mixed: possible, with obstacles', no: 'Obstacles are stronger for now' }[kpHorary.answer];
  const timingHi = kpHorary.timingPlanets.map((k) => PLANET_HI[k]).join(', ');
  const timingEn = kpHorary.timingPlanets.map((k) => PLANET_EN[k]).join(', ');
  const houses = kpHorary.judged.map((j) => j.house).join(', ');
  const formulaStr = '';
  const generalLifeImpactHi = `केपी में उत्तर भाव ${houses} के उप-स्वामी से देखा जाता है। नीचे रमल, शलाका और पक्षी की राय अलग से है।`;
  const generalLifeImpactEn = `In KP the answer comes from the sub-lord of house ${houses}. Ramal, Shalaka and Pakshi are separate opinions below.`;
  const actionStepHi = kpHorary.answer === 'no' ? 'कुछ समय बाद, हालात बदलने पर फिर पूछें।' : timingHi
    ? `समय: इस पल के रूलिंग ग्रहों में ${timingHi} इस काम से जुड़े हैं। केपी के हिसाब से काम इन्हीं की दशा या अन्तर्दशा में बनता है।`
    : 'इस पल का कोई रूलिंग ग्रह इस काम से नहीं जुड़ा, इसलिए समय साफ़ नहीं है।';
  const actionStepEn = kpHorary.answer === 'no' ? 'Ask again after some time, when circumstances change.' : timingEn
    ? `Timing: of the ruling planets now, ${timingEn} are linked to this matter. In KP it comes about in their periods or sub-periods.`
    : 'No ruling planet of this moment is linked to the matter, so the timing is not clear.';

  // 1b. Live Sky KP Ruling Planets for query timestamp & location
  const liveRulingPlanets = calculateLiveKPRulingPlanets(askedAt, city, kundali);

  return {
    question: question.trim(),
    topic,
    seedNumber: kpHorary.seedNumber,
    unifiedScore,
    verdictTier,
    verdictLabelHi,
    verdictLabelEn,
    formulaStr,
    generalLifeImpactHi,
    generalLifeImpactEn,
    actionStepHi,
    actionStepEn,
    kpHorary,
    liveRulingPlanets,
    ramalScore,
    ramalSummaryHi: `${ramal.verdict.titleHi} (${ramalScore}%) — ${ramal.verdict.lifeStoryHi}`,
    ramalSummaryEn: `${ramal.verdict.titleEn} (${ramalScore}%) — ${ramal.verdict.lifeStoryEn}`,
    shalaka,
    shalakaScore,
    pakshiScore,
    pakshiNoteHi: `जन्म पक्षी ${pakshiSchedule.userBird.nameHi} अभी "${pakshiSchedule.currentSlot.activity.nameHi}" (${birdPct}%) में है।`,
    pakshiNoteEn: `Birth bird ${pakshiSchedule.userBird.nameEn} is currently in "${pakshiSchedule.currentSlot.activity.nameEn}" (${birdPct}%).`,
  };
}

// ============================================================================
// 2. EXACT PAST-EVENT ACCURACY BACKTESTER ("VERIFY MY PAST")
// ============================================================================

export const STORAGE_PAST_EVENTS_KEY = 'astropi_bhavishya_past_events_v1';

export interface BacktestEventReport {
  milestone: SavedPastMilestone;
  alignmentScore: number;
  mahaHi: string;
  mahaEn: string;
  antarHi: string;
  antarEn: string;
  jupiterHouseFromMoon: number;
  saturnHouseFromMoon: number;
  sadeSatiWasActive: boolean;
  lalKitabAgeThen: number;
  lalKitabNekPctThen: number;
  transitFavorableCount: number;
  formulaStr: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  explanationHi: string;
  explanationEn: string;
  futureLessonHi: string;
  futureLessonEn: string;
}

export function loadSavedPastMilestones(): SavedPastMilestone[] {
  try {
    const raw = localStorage.getItem(STORAGE_PAST_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SavedPastMilestone =>
        Boolean(x && typeof x.id === 'string' && typeof x.dateStr === 'string' && typeof x.title === 'string')
    );
  } catch {
    return [];
  }
}

export function savePastMilestones(items: SavedPastMilestone[]): void {
  try {
    localStorage.setItem(STORAGE_PAST_EVENTS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function runHistoricalBacktestVerification(params: {
  milestones: SavedPastMilestone[];
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  birthDateStr: string;
  birthTimeStr: string;
  birthCity: CityLocation;
}): { overallCalibrationScore: number; reports: BacktestEventReport[] } {
  const { milestones, kundali, ashtakavargaReport, birthDateStr, birthTimeStr, birthCity } = params;

  const reports: BacktestEventReport[] = milestones.map((milestone) => {
    const baseMatch = analyzePastLifeEvent({
      milestone,
      kundali,
      birthDateStr,
      birthTimeStr,
      birthCity,
    });

    const parts = milestone.dateStr.split('-').map(Number);
    const eventDate =
      parts.length === 3 && !parts.some(Number.isNaN)
        ? new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0)
        : new Date();

    const histTransit = calculateVedicKundali({
      name: 'ऐतिहासिक गोचर',
      birthDateStr: milestone.dateStr,
      birthTimeStr: '12:00',
      city: birthCity,
      referenceDate: eventDate,
    });
    const histGochar = evaluateGocharVedhaAndAshtakavarga(
      kundali,
      histTransit,
      ashtakavargaReport
    );
    const transitFavorableCount = Object.values(histGochar).filter(
      (g) => g.isEffectiveGocharFavorable
    ).length;

    const histLk = buildLalKitabDeepSuite(kundali, ashtakavargaReport, eventDate);

    // Determine how accurately chart triggers explain the reported event category
    const isChallenge = milestone.category === 'challenge';
    const jupGood = [2, 5, 7, 9, 11].includes(baseMatch.jupiterHouseFromMoon);
    const satTough = [1, 4, 8, 12].includes(baseMatch.saturnHouseFromMoon) || baseMatch.sadeSatiWasActive;

    let alignmentScore = 66;
    if (isChallenge) {
      alignmentScore += (satTough ? 16 : 4) + (!jupGood ? 10 : 0) + (transitFavorableCount <= 3 ? 6 : 0);
    } else {
      alignmentScore += (jupGood ? 14 : 4) + (transitFavorableCount >= 4 ? 10 : 3) + (histLk.nekScorePct >= 60 ? 6 : 2);
    }
    alignmentScore = clamp(alignmentScore, 52, 96);

    const formulaStr = isChallenge
      ? `ChallengeMatch: Base 66 + Sat/SadeSati(${satTough ? '+16' : '+4'}) + LowGochar(${transitFavorableCount <= 3 ? '+6' : '0'}) = ${alignmentScore}%`
      : `MilestoneMatch: Base 66 + JupH${baseMatch.jupiterHouseFromMoon}(${jupGood ? '+14' : '+4'}) + Gochar(${transitFavorableCount}/7) + LKAge${histLk.runningAge} = ${alignmentScore}%`;

    const generalLifeImpactHi = isChallenge
      ? `संयुक्त फल सत्यापन: उस समय ${baseMatch.mahaHi}-${baseMatch.antarHi} दशा और शनि भाव ${baseMatch.saturnHouseFromMoon}${baseMatch.sadeSatiWasActive ? ' (साढ़ेसाती)' : ''} ने वास्तविक जीवन में धैर्य व पुनर्गठन की परीक्षा पैदा की थी।`
      : `संयुक्त फल सत्यापन: ${baseMatch.mahaHi}-${baseMatch.antarHi} दशा, गुरु भाव ${baseMatch.jupiterHouseFromMoon} व वर्षफल आयु ${histLk.runningAge} ने मिलकर इस जीवन-मोड़ को प्रत्यक्ष रूप से सक्रिय किया था।`;

    const generalLifeImpactEn = isChallenge
      ? `Life-Impact Verification: ${baseMatch.mahaEn}–${baseMatch.antarEn} Dasha with Saturn in H${baseMatch.saturnHouseFromMoon}${baseMatch.sadeSatiWasActive ? ' (Sade Sati)' : ''} directly mirrors the pressure and restructuring you felt then.`
      : `Life-Impact Verification: ${baseMatch.mahaEn}–${baseMatch.antarEn} Dasha, Jupiter in H${baseMatch.jupiterHouseFromMoon}, and Lal Kitab Age ${histLk.runningAge} converged to open this milestone.`;

    return {
      milestone,
      alignmentScore,
      mahaHi: baseMatch.mahaHi,
      mahaEn: baseMatch.mahaEn,
      antarHi: baseMatch.antarHi,
      antarEn: baseMatch.antarEn,
      jupiterHouseFromMoon: baseMatch.jupiterHouseFromMoon,
      saturnHouseFromMoon: baseMatch.saturnHouseFromMoon,
      sadeSatiWasActive: baseMatch.sadeSatiWasActive,
      lalKitabAgeThen: histLk.runningAge,
      lalKitabNekPctThen: histLk.nekScorePct,
      transitFavorableCount,
      formulaStr,
      generalLifeImpactHi,
      generalLifeImpactEn,
      explanationHi: baseMatch.explanationHi,
      explanationEn: baseMatch.explanationEn,
      futureLessonHi: baseMatch.lessonForFutureHi,
      futureLessonEn: baseMatch.lessonForFutureEn,
    };
  });

  const overallCalibrationScore =
    reports.length > 0
      ? Math.round(reports.reduce((a, r) => a + r.alignmentScore, 0) / reports.length)
      : 0;

  return { overallCalibrationScore, reports };
}

// ============================================================================
// 3. TWO-PERSON / FAMILY COMPATIBILITY CROSS-SYNTHESIS
// ============================================================================

export interface CompatibilityPersonInput {
  name: string;
  birthDateStr: string;
  birthTimeStr: string;
  cityId: string;
}

export interface TwoPersonCompatibilityReport {
  personAName: string;
  personBName: string;
  overallScore: number;
  verdictTier: 'excellent' | 'supportive' | 'workable' | 'sensitive';
  verdictLabelHi: string;
  verdictLabelEn: string;
  formulaStr: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  dimensions: {
    id: string;
    titleHi: string;
    titleEn: string;
    score: number;
    metricHi: string;
    metricEn: string;
    reasonHi: string;
    reasonEn: string;
  }[];
  sharedAgreementsHi: string[];
  sharedAgreementsEn: string[];
}

export function evaluateTwoPersonCompatibilitySynthesis(params: {
  personAName: string;
  kundaliA: KundaliData;
  dashaA: VimshottariResult;
  ashtakavargaA: AshtakavargaReport;
  numerologyA: NumerologyReport;
  personB: CompatibilityPersonInput;
  referenceDate: Date;
}): TwoPersonCompatibilityReport {
  const {
    personAName,
    kundaliA,
    dashaA,
    ashtakavargaA,
    numerologyA,
    personB,
    referenceDate,
  } = params;

  const cityB = INDIAN_CITIES.find((c) => c.id === personB.cityId) ?? kundaliA.city;
  const kundaliB = calculateVedicKundali({
    name: personB.name || 'सहयोगी',
    birthDateStr: personB.birthDateStr,
    birthTimeStr: personB.birthTimeStr || '12:00',
    city: cityB,
    referenceDate,
  });
  const dashaB = calculateVimshottariDasha(
    {
      birthDateStr: personB.birthDateStr,
      birthTimeStr: personB.birthTimeStr || '12:00',
      cityId: cityB.id,
      cityNameHi: cityB.nameHi,
      tzOffset: cityB.tzOffset,
      isDefault: false,
    },
    referenceDate
  );
  const avB = calculateAshtakavarga(kundaliB);
  const numB = calculateGanitiyaNumerology(
    personB.birthDateStr,
    personB.name || 'Partner',
    referenceDate.getFullYear()
  );
  const jaiminiA = calculateJaiminiProfile(kundaliA);
  const jaiminiB = calculateJaiminiProfile(kundaliB);

  // 1. Dasha Rhythm Synergy
  const mdA = dashaA.activeMahadasha.planet.key as PlanetKey;
  const mdB = dashaB.activeMahadasha.planet.key as PlanetKey;
  let dashaFriend = 0;
  if (mdA !== 'rahu' && mdA !== 'ketu' && mdB !== 'rahu' && mdB !== 'ketu') {
    dashaFriend = getNaisargikaScore(mdA as SevenGrahaKey, mdB as SevenGrahaKey);
  }
  const dashaSynergyScore = clamp(
    70 + dashaFriend * 16 + (mdA === mdB ? 8 : 0),
    44,
    95
  );

  // 2. Moon Sign + Ashtakavarga H7/H11 Synergy
  const moonA = kundaliA.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
  const moonB = kundaliB.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;
  const moonDist = ((moonB - moonA + 12) % 12) + 1;
  const moonHarmonic = [1, 3, 4, 5, 7, 9, 10, 11].includes(moonDist);
  const h7AvgSav = Math.round(
    ((ashtakavargaA.houses[6]?.savBindus ?? 28) + (avB.houses[6]?.savBindus ?? 28)) / 2
  );
  const h11AvgSav = Math.round(
    ((ashtakavargaA.houses[10]?.savBindus ?? 28) + (avB.houses[10]?.savBindus ?? 28)) / 2
  );
  const avSynergyScore = clamp(
    Math.round(58 + (moonHarmonic ? 15 : -10) + (h7AvgSav - 28) * 1.6 + (h11AvgSav - 28) * 1.2),
    36,
    95
  );

  // 3. Numerology Driver/Destiny Bridge
  const mulDiff = Math.abs(numerologyA.mulank - numB.mulank);
  const numFriendly = mulDiff === 0 || [1, 2, 3, 5].includes(mulDiff);
  const numSynergyScore = clamp(
    Math.round((numerologyA.harmonyScore + numB.harmonyScore) / 2) + (numFriendly ? 7 : -6),
    42,
    95
  );

  // 4. Jaimini Darakaraka & Lagna Bridge
  const dkA = jaiminiA.charaKarakas[6]?.planetKey ?? 'venus';
  const dkB = jaiminiB.charaKarakas[6]?.planetKey ?? 'jupiter';
  const lagnaDist = ((kundaliB.lagnaRashiIndex - kundaliA.lagnaRashiIndex + 12) % 12) + 1;
  const lagnaHarmonic = [1, 5, 7, 9, 11].includes(lagnaDist);
  const jaiminiScore = clamp(64 + (lagnaHarmonic ? 16 : 2) + (dkA === dkB ? 8 : 4), 45, 94);

  const overallScore = clamp(
    Math.round(
      dashaSynergyScore * 0.28 +
        avSynergyScore * 0.32 +
        numSynergyScore * 0.2 +
        jaiminiScore * 0.2
    ),
    38,
    95
  );

  const verdictTier: TwoPersonCompatibilityReport['verdictTier'] =
    overallScore >= 78
      ? 'excellent'
      : overallScore >= 65
        ? 'supportive'
        : overallScore >= 52
          ? 'workable'
          : 'sensitive';

  const verdictLabelHi =
    verdictTier === 'excellent'
      ? 'उत्कृष्ट दीर्घकालीन सामंजस्य'
      : verdictTier === 'supportive'
        ? 'सकारात्मक व सहयोगी जोड़ी'
        : verdictTier === 'workable'
          ? 'संतुलित संबंध · स्पष्ट संवाद आवश्यक'
          : 'संवेदनशील समीकरण · धैर्य व सीमाएँ आवश्यक';

  const verdictLabelEn =
    verdictTier === 'excellent'
      ? 'High-Resonance Synergy'
      : verdictTier === 'supportive'
        ? 'Supportive & Constructive Match'
        : verdictTier === 'workable'
          ? 'Balanced · Thrives on Clear Dialogue'
          : 'Sensitive Dynamic · Requires Patience';

  const formulaStr = `Dasha(${dashaSynergyScore}×.28) + SAV/Moon(${avSynergyScore}×.32) + Num(${numSynergyScore}×.20) + Jaimini(${jaiminiScore}×.20) = ${overallScore}%`;

  const generalLifeImpactHi =
    verdictTier === 'excellent' || verdictTier === 'supportive'
      ? `संयुक्त जीवन प्रभाव: साथ काम करने, पारिवारिक निर्णय लेने और कठिन समय में एक-दूसरे का संबल बनने की प्राकृतिक क्षमता मजबूत है—संयुक्त वित्त व दीर्घकालीन योजनाओं में स्थायित्व रहेगा।`
      : `संयुक्त जीवन प्रभाव: दोनों की कार्यशैली और भावनात्मक गति भिन्न है—यदि भूमिकाएँ स्पष्ट रखी जाएँ और आर्थिक/घरेलू निर्णय शांत संवाद से लिए जाएँ तो अनावश्यक टकराव सहजता से टल जाएगा।`;

  const generalLifeImpactEn =
    verdictTier === 'excellent' || verdictTier === 'supportive'
      ? `General Life Impact: Natural mutual backing in daily decisions, shared finances, and long-term commitments—your combined timing reinforces stability.`
      : `General Life Impact: Different emotional tempos and decision styles—defining clear roles and communicating calmly before major decisions prevents avoidable friction.`;

  return {
    personAName: personAName || 'स्वयं',
    personBName: personB.name || 'सहयोगी',
    overallScore,
    verdictTier,
    verdictLabelHi,
    verdictLabelEn,
    formulaStr,
    generalLifeImpactHi,
    generalLifeImpactEn,
    dimensions: [
      {
        id: 'dasha-overlap',
        titleHi: 'दशा काल-लय मिलान',
        titleEn: 'Active Dasha Rhythm',
        score: dashaSynergyScore,
        metricHi: `${PLANET_HI[mdA]} महादशा × ${PLANET_HI[mdB]} महादशा`,
        metricEn: `${PLANET_EN[mdA]} MD × ${PLANET_EN[mdB]} MD`,
        reasonHi:
          dashaFriend >= 0
            ? 'दोनों की चालू महादशाओं के ग्रह परस्पर मित्र/सम हैं—जीवन की प्राथमिकताएँ एक दिशा में चल रही हैं।'
            : 'दोनों की महादशा ऊर्जाएँ भिन्न प्रकृति की हैं—एक व्यक्ति विस्तार चाहता है तो दूसरा स्थिरता।',
        reasonEn:
          dashaFriend >= 0
            ? 'Active Mahadasha lords are naturally friendly or neutral—shared life priorities align well right now.'
            : 'Contrasting Mahadasha temperaments—one leans toward expansion while the other values caution.',
      },
      {
        id: 'moon-sav',
        titleHi: 'चन्द्र-अक्ष व अष्टकवर्ग सप्तम/एकादश',
        titleEn: 'Moon Axis & H7/H11 SAV',
        score: avSynergyScore,
        metricHi: `चन्द्र अंतर: ${moonDist}वां · औसत H7 SAV ${h7AvgSav} · H11 SAV ${h11AvgSav}`,
        metricEn: `Moon Axis: ${moonDist}th · Avg H7 SAV ${h7AvgSav} · H11 SAV ${h11AvgSav}`,
        reasonHi: moonHarmonic
          ? `चन्द्रमा का ${moonDist}वां संबंध भावनात्मक समझ व सहज संवाद देता है; सप्तम भाव का औसत SAV ${h7AvgSav} साझेदारी को मजबूत करता है।`
          : `चन्द्रमा का ${moonDist}वां (षडाष्टक/द्विर्द्वादश) अंतर संवेदनशील संवाद की माँग करता है—मौन या तीखी प्रतिक्रिया से बचें।`,
        reasonEn: moonHarmonic
          ? `A ${moonDist}th Moon relationship fosters instinctive emotional rapport, backed by ${h7AvgSav} average 7th-house SAV.`
          : `A ${moonDist}th Moon axis brings different emotional reactions—patient listening prevents minor misunderstandings.`,
      },
      {
        id: 'numerology-bridge',
        titleHi: 'मूलांक व भाग्यांक सामंजस्य',
        titleEn: 'Numerology Driver Bridge',
        score: numSynergyScore,
        metricHi: `मूलांक ${numerologyA.mulank}/${numerologyA.bhagyank} × ${numB.mulank}/${numB.bhagyank}`,
        metricEn: `Driver ${numerologyA.mulank}/${numerologyA.bhagyank} × ${numB.mulank}/${numB.bhagyank}`,
        reasonHi: numFriendly
          ? 'दोनों के मूलांक परस्पर पूरक हैं—दैनिक निर्णयों व कार्य-विभाजन में सहज तालमेल रहता है।'
          : 'मूलांक कंपन अलग हैं—अहं के बजाय एक-दूसरे की भिन्न खूबियों का सम्मान करना लाभकारी होगा।',
        reasonEn: numFriendly
          ? 'Complementary birth numbers make everyday teamwork and coordination smooth.'
          : 'Contrasting birth numbers succeed best when you treat differences as complementary strengths.',
      },
      {
        id: 'jaimini-dk',
        titleHi: 'जैमिनी दारकारक व लग्न त्रिकोण',
        titleEn: 'Jaimini Darakaraka & Lagna',
        score: jaiminiScore,
        metricHi: `DK: ${PLANET_HI[dkA]} × ${PLANET_HI[dkB]} · लग्न अंतर ${lagnaDist}वां`,
        metricEn: `DK: ${PLANET_EN[dkA]} × ${PLANET_EN[dkB]} · Lagna Axis ${lagnaDist}th`,
        reasonHi: lagnaHarmonic
          ? 'दोनों के लग्न शुभ केंद्र/त्रिकोण में हैं—दीर्घकालीन लक्ष्य व जीवन-दृष्टि में गहरी समानता है।'
          : 'लग्न दृष्टिकोण भिन्न हैं, पर दारकारक ग्रह साझेदारी में परिपक्वता व आपसी सीख देते हैं।',
        reasonEn: lagnaHarmonic
          ? 'Ascendants align harmoniously across trine/angular signs, sharing a compatible life compass.'
          : 'Different outward temperaments that balance each other through Jaimini Darakaraka maturity.',
      },
    ],
    sharedAgreementsHi: [
      'महत्वपूर्ण वित्तीय या पारिवारिक निर्णय दोनों के शुभ दिन (विशेषकर गुरुवार या शुक्रवार) को शांत संवाद के बाद लें।',
      'सप्ताह में एक बार बिना मोबाइल स्क्रीन के १५ मिनट आगामी योजना व भावनात्मक समीक्षा करें।',
      `दोनों के संयुक्त सप्तम भाव बल (${h7AvgSav} SAV) को स्थिर रखने हेतु घर के उत्तर-पूर्व को स्वच्छ व प्रकाशमय रखें।`,
    ],
    sharedAgreementsEn: [
      'Finalize major joint financial or family commitments on mutually supportive days (Thursday/Friday) after calm review.',
      'Hold one 15-minute screen-free check-in weekly to clear small misunderstandings early.',
      `Keep shared living or workspace northeast corners clutter-free to preserve your combined H7 SAV (${h7AvgSav}) harmony.`,
    ],
  };
}

// ============================================================================
// 4. UNIFIED 43-DAY REMEDY TRACKER & CONFLICT-CHECKED PROTOCOL
// ============================================================================

export const STORAGE_REMEDY_TRACKER_KEY = 'astropi_bhavishya_remedy_tracker_v1';

export interface UnifiedRemedyProtocolItem {
  id: string;
  sourceHi: string;
  sourceEn: string;
  titleHi: string;
  titleEn: string;
  instructionHi: string;
  instructionEn: string;
  timingHi: string;
  timingEn: string;
  whyItWorksHi: string;
  whyItWorksEn: string;
  isLalKitabDaytime: boolean;
}

export interface RemedyTrackerState {
  daysCompleted: Record<string, number>; // remedyId -> 0..43
  lastCheckedDate: Record<string, string>; // remedyId -> YYYY-MM-DD
}

export function loadRemedyTrackerState(): RemedyTrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_REMEDY_TRACKER_KEY);
    if (!raw) return { daysCompleted: {}, lastCheckedDate: {} };
    const parsed = JSON.parse(raw) as Partial<RemedyTrackerState>;
    return {
      daysCompleted: parsed.daysCompleted ?? {},
      lastCheckedDate: parsed.lastCheckedDate ?? {},
    };
  } catch {
    return { daysCompleted: {}, lastCheckedDate: {} };
  }
}

export function saveRemedyTrackerState(state: RemedyTrackerState): void {
  try {
    localStorage.setItem(STORAGE_REMEDY_TRACKER_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function buildUnified43DayRemedyPlan(params: {
  dasha: VimshottariResult;
  lalKitabSuite: LalKitabDeepSuiteReport;
  crises: CrisisResolutionReport[];
  ayurJyotish: AyurJyotishReport;
}): {
  items: UnifiedRemedyProtocolItem[];
  conflictGuardHi: string;
  conflictGuardEn: string;
  doNotDonateWarningHi: string;
  doNotDonateWarningEn: string;
} {
  const { dasha, lalKitabSuite, crises, ayurJyotish } = params;

  const activeRin = lalKitabSuite.extendedRins.find((r) => r.present);
  const urgentCrisis = [...crises].sort((a, b) => a.resilienceScore - b.resilienceScore)[0];
  const doNotDonate = lalKitabSuite.donationCautions.find((c) => c.status === 'do-not-donate');

  const items: UnifiedRemedyProtocolItem[] = [
    {
      id: `dasha-${dasha.activeMahadasha.planet.key}`,
      sourceHi: `महादशा स्वामी (${dasha.activeMahadasha.planet.nameHi})`,
      sourceEn: `Mahadasha Lord (${PLANET_EN[dasha.activeMahadasha.planet.key as PlanetKey]})`,
      titleHi: `${dasha.activeMahadasha.planet.nameHi} महादशा संतुलन साधना`,
      titleEn: `${PLANET_EN[dasha.activeMahadasha.planet.key as PlanetKey]} Mahadasha Grounding`,
      instructionHi: dasha.activeMahadasha.planet.sadhanaUpayaHi,
      instructionEn: `Practice daily calm mantra/sadhana for ${PLANET_EN[dasha.activeMahadasha.planet.key as PlanetKey]}: ${dasha.activeMahadasha.planet.mantraHi}`,
      timingHi: 'प्रातः स्नान के बाद (नित्य ५ मिनट)',
      timingEn: 'Morning after bath (5 min daily)',
      whyItWorksHi: 'महादशा स्वामी आपके दीर्घकालीन जीवन का मुख्य संचालक है—इसकी सात्त्विक शांति सभी छोटे गोचर तनावों को हल्का करती है।',
      whyItWorksEn: 'Your Mahadasha lord governs the overarching multi-year current—grounding it cushions minor transit friction.',
      isLalKitabDaytime: false,
    },
    {
      id: activeRin ? `lk-rin-${activeRin.id}` : 'lk-primary-general',
      sourceHi: activeRin ? `लाल किताब ऋण (${activeRin.nameHi})` : 'लाल किताब प्राथमिक शुद्धि',
      sourceEn: activeRin ? `Lal Kitab Rin (${activeRin.nameEn})` : 'Lal Kitab Core Alignment',
      titleHi: activeRin ? `${activeRin.nameHi} निवारण (४३ दिन)` : 'दैनिक लाल किताब सात्त्विक नियम (४३ दिन)',
      titleEn: activeRin ? `${activeRin.nameEn} Clearance (43 Days)` : 'Daily Lal Kitab Harmony (43 Days)',
      instructionHi: activeRin?.remedyHi ?? lalKitabSuite.overallLaymanVerdict.lalKitabRemedyHi,
      instructionEn: activeRin?.remedyEn ?? lalKitabSuite.overallLaymanVerdict.lalKitabRemedyEn,
      timingHi: 'केवल दिन के उजाले में (सूर्योदय से सूर्यास्त तक)',
      timingEn: 'Daytime only (Sunrise to Sunset)',
      whyItWorksHi: activeRin
        ? `तर्क: ${activeRin.triggerHi} — लगातार ४३ दिन करने से जन्म-कुंडली का सुप्त/ऋण प्रभाव शांत होता है।`
        : 'तर्क: एक समय में एक ही लाल किताब दिन-कालीन उपाय करने से ग्रह-ऊर्जा बिना टकराव के शुद्ध होती है।',
      whyItWorksEn: activeRin
        ? `Why: ${activeRin.triggerEn} — 43 consecutive daytime repetitions neutralize this karmic drag.`
        : 'Why: Practicing one clean daytime Lal Kitab habit clears environmental friction without planetary clash.',
      isLalKitabDaytime: true,
    },
    {
      id: `crisis-${urgentCrisis?.id ?? 'general'}`,
      sourceHi: `शीर्ष प्राथमिकता क्षेत्र (${urgentCrisis?.titleHi ?? 'सुरक्षा'})`,
      sourceEn: `Priority Area (${urgentCrisis?.titleEn ?? 'Protection'})`,
      titleHi: urgentCrisis?.remedies[0]?.titleHi ?? 'संध्या घी दीपक व गृह-शांति',
      titleEn: urgentCrisis?.remedies[0]?.titleEn ?? 'Evening Lamp & Home Harmony',
      instructionHi: urgentCrisis?.remedies[0]?.actionHi ?? 'प्रतिदिन संध्या को घर के मंदिर में घी का दीपक जलाएँ।',
      instructionEn: urgentCrisis?.remedies[0]?.actionEn ?? 'Light a calm ghee lamp at dusk.',
      timingHi: 'संध्या / दैनिक नियम',
      timingEn: 'Evening / Daily habit',
      whyItWorksHi: urgentCrisis?.remedies[0]?.whyItWorksHi ?? 'यह घर के वातावरण और मन की अस्थिरता को शांत करता है।',
      whyItWorksEn: urgentCrisis?.remedies[0]?.whyItWorksEn ?? 'Steadies domestic peace and mental focus.',
      isLalKitabDaytime: false,
    },
    {
      id: 'ayur-dosha-daily',
      sourceHi: `आयुर्ज्योतिष (${ayurJyotish.dominantDoshaHi})`,
      sourceEn: `Ayur-Jyotish (${ayurJyotish.dominantDoshaHi})`,
      titleHi: 'त्रिदोष व प्राण-ऊर्जा दैनिक अभ्यास',
      titleEn: 'Tridosha & Prana Daily Vitality',
      instructionHi: ayurJyotish.preventativeUpaayHi[0] ?? 'प्रातः तांबे के बर्तन का जल पिएँ व ७ मिनट अनुलोम-विलोम करें।',
      instructionEn: 'Drink copper-infused lukewarm water upon waking and practice 7 minutes of Anulom-Vilom breathwork.',
      timingHi: 'प्रातः सूर्योदय समय',
      timingEn: 'Dawn / Sunrise',
      whyItWorksHi: 'शारीरिक और तंत्रिका बल मजबूत रहने पर ही कुंडली के शुभ योग वास्तविक सफलता में परिवर्तित होते हैं।',
      whyItWorksEn: 'Physical stamina and nervous calm ensure favorable astrological windows convert into tangible wins.',
      isLalKitabDaytime: false,
    },
  ];

  const conflictGuardHi =
    'विरोध-रक्षा नियम: एक समय में केवल एक ही लाल किताब (दिन-कालीन) उपाय ४३ दिन तक करें। प्रातः साधना, प्राणायाम और संध्या दीपक इसके साथ बिना किसी विरोध के किए जा सकते हैं।';
  const conflictGuardEn =
    'Conflict-Guard Rule: Run only ONE daytime Lal Kitab remedy per 43-day cycle so planetary energies don’t clash. Morning mantra, Pranayama, and evening lamp combine safely alongside it.';

  const doNotDonateWarningHi = doNotDonate
    ? `दान सावधानी: आपका ${doNotDonate.planetHi} (भाव ${doNotDonate.house}) नेक/बलवान है—${doNotDonate.itemsHi} का दान न करें (${doNotDonate.whyHi})।`
    : 'दान सावधानी: अपने नेक व उच्च ग्रहों की वस्तुओं का अनावश्यक दान न करें।';

  const doNotDonateWarningEn = doNotDonate
    ? `Donation Caution: Your ${doNotDonate.planetEn} (House ${doNotDonate.house}) is strong/Nek—avoid donating ${doNotDonate.itemsEn} (${doNotDonate.whyEn}).`
    : 'Donation Caution: Avoid donating items associated with your strongest/exalted natal planets.';

  return {
    items,
    conflictGuardHi,
    conflictGuardEn,
    doNotDonateWarningHi,
    doNotDonateWarningEn,
  };
}

// ============================================================================
// 5. SAVED DECISION JOURNAL & OUTCOME LOG STORAGE
// ============================================================================

export const STORAGE_DECISION_JOURNAL_KEY = 'astropi_bhavishya_decision_journal_v1';

export type DecisionOutcomeStatus = 'pending' | 'matched' | 'partial' | 'different';

export interface SavedDecisionJournalEntry {
  id: string;
  createdAtIso: string;
  targetDateIso: string;
  sourceLabelHi: string;
  sourceLabelEn: string;
  title: string;
  score: number;
  verdictLabel: string;
  formulaStr: string;
  generalLifeImpact: string;
  outcome: DecisionOutcomeStatus;
  notes: string;
}

export function loadDecisionJournal(): SavedDecisionJournalEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_DECISION_JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is SavedDecisionJournalEntry => Boolean(x && typeof x.id === 'string'));
  } catch {
    return [];
  }
}

export function saveDecisionJournal(entries: SavedDecisionJournalEntry[]): void {
  try {
    localStorage.setItem(STORAGE_DECISION_JOURNAL_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}
