import { attachConsensusPlain, attachConvergencePlain, attachCrisisPlain, attachDiscrepancyPlain, attachKarmicPlain, attachTriClockPlain, type PlainReading, withPlain } from './plainReading';
/**
 * ============================================================================
 * BHAVISHYA MULTI-REPORT CROSS-SYNTHESIS & DECISION REASONING ENGINE
 * ============================================================================
 * 100% Offline, Deterministic, Commercial-Safe (Zero GPL, zero paid APIs).
 *
 * Synthesizes 7+ independent in-house predictive systems with explicit
 * mathematical formulas and classical reasoning for every verdict:
 *  1. Grand Consensus Decision Engine (6 Real-Life Decisions x 7 Systems)
 *  2. Multi-Oracle Discrepancy & Conflict Resolver (5 Predictive Layers)
 *  3. 12-Month Multi-Stream Convergence Timeline (Dasha+Gochar+SAV + Numerology + Lal Kitab)
 *  4. Karmic Debt & Soul Contract Auditor (Lal Kitab 9 Rins + Jaimini + Nadi Axis + Palmistry)
 *  5. Live 24-Hour Tri-Clock Pilot (Panch-Pakshi Yama + Planetary Hora + Swara Vigyan)
 *  6. 8 Everyday Crisis Quick-Resolution Engine (Parashari + Lal Kitab + KP + Ayur-Jyotish)
 */

import type { CityLocation } from '../data/indianCities';
import type { AshtakavargaReport } from './ashtakavarga';
import type { AyurJyotishReport } from './ayurJyotishEngine';
import type { RealTimeSyncPlan } from './bhavishyaDeepEngines';
import type {
  analyzeHastarekha,
  NandiNadiReport,
  NumerologyReport,
} from './bhavishyaVidyaEngine';

type HastarekhaReport = ReturnType<typeof analyzeHastarekha>;
import {
  build12MonthOpportunityRoadmap,
  type MonthlyOpportunityPoint,
} from './engagementInsightsEngine';
import type { JaiminiReport } from './jaiminiSutramEngine';
import { KP_ANSWER_SCORE, KP_QUESTION_HOUSES, kpAnswer, type KPAnalysisReport, type KPQuestion } from './kpAstrologyEngine';
import type { LalKitabDeepSuiteReport } from './lalKitabDeepEngine';
import type { PakshiYamaSlot, PanchapakshiSchedule } from './panchapakshi';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';
import {
  PLANET_NAMES_EN as PLANET_EN,
  PLANET_NAMES_HI as PLANET_HI,
  clampScore,
  computeUnifiedShastraConsensus,
} from './jyotishCore';

function clamp(v: number, min = 18, max = 96): number {
  return clampScore(v, min, max);
}

function reduceToSingleDigit(n: number): number {
  let x = Math.abs(Math.floor(n));
  while (x > 9) {
    x = String(x)
      .split('')
      .reduce((acc, d) => acc + Number(d), 0);
  }
  return x || 1;
}

function getPlanet(kundali: KundaliData, key: PlanetKey): KundaliPlanetPosition | undefined {
  return kundali.planets.find((p) => p.key === key);
}

function getHouseSav(ashtakavargaReport: AshtakavargaReport, houseNumber: number): number {
  const idx = (houseNumber - 1 + 12) % 12;
  return ashtakavargaReport.houses[idx]?.savBindus ?? 28;
}

// ============================================================================
// 1. GRAND CONSENSUS DECISION ENGINE (6 REAL-LIFE DECISIONS x 7 SYSTEMS)
// ============================================================================

export type ConsensusDecisionId =
  | 'career-switch'
  | 'property-vehicle'
  | 'legal-contract'
  | 'marriage-partnership'
  | 'medical-wellness'
  | 'foreign-travel';

export interface EngineDecisionVote {
  engineId: 'kp' | 'parashari' | 'lalkitab' | 'nadi' | 'numerology' | 'pakshi' | 'swara';
  engineNameHi: string;
  engineNameEn: string;
  score: number;
  vote: 'favorable' | 'mixed' | 'caution';
  formula: string;
  reasonHi: string;
  reasonEn: string;
}

export interface GrandConsensusDecisionResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: ConsensusDecisionId;
  icon: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  primaryHouses: number[];
  karakaPlanets: PlanetKey[];
  consensusScore: number;
  agreeCount: number;
  mixedCount: number;
  cautionCount: number;
  totalEngines: number;
  verdictTier: 'strong_go' | 'proceed_with_care' | 'wait_remedy';
  verdictLabelHi: string;
  verdictLabelEn: string;
  formulaStr: string;
  masterReasoningHi: string;
  masterReasoningEn: string;
  actionStepHi: string;
  actionStepEn: string;
  engineBreakdowns: EngineDecisionVote[];
}

interface DecisionSpec {
  id: ConsensusDecisionId;
  icon: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  primaryHouses: number[];
  karakas: PlanetKey[];
  favorableNumbers: number[];
  preferredSwara: 'left' | 'right';
}

const KP_QUESTION_OF: Record<string, KPQuestion> = {
  'career-switch': 'career', 'property-vehicle': 'property', 'marriage-partnership': 'marriage', 'medical-wellness': 'health', 'foreign-travel': 'travel',
};

const DECISION_SPECS: DecisionSpec[] = [
  {
    id: 'career-switch',
    icon: 'work_history',
    titleHi: 'नौकरी परिवर्तन या नया व्यवसाय आरंभ',
    titleEn: 'Job Change / New Business Launch',
    subtitleHi: 'दशम, एकादश, द्वितीय व षष्ठ भाव + शनि-सूर्य-बुध विश्लेषण',
    subtitleEn: 'Houses 10, 11, 2, 6 + Saturn, Sun & Mercury cross-audit',
    primaryHouses: [10, 11, 2, 6],
    karakas: ['saturn', 'sun', 'mercury'],
    favorableNumbers: [1, 3, 5, 8],
    preferredSwara: 'right',
  },
  {
    id: 'property-vehicle',
    icon: 'home_work',
    titleHi: 'भूमि, भवन या वाहन क्रय निर्णय',
    titleEn: 'Buy Property, Home or Vehicle',
    subtitleHi: 'चतुर्थ, एकादश व द्वितीय भाव + मंगल-शुक्र-चन्द्र विश्लेषण',
    subtitleEn: 'Houses 4, 11, 2 + Mars, Venus & Moon cross-audit',
    primaryHouses: [4, 11, 2],
    karakas: ['mars', 'venus', 'moon'],
    favorableNumbers: [2, 4, 6, 8],
    preferredSwara: 'left',
  },
  {
    id: 'legal-contract',
    icon: 'gavel',
    titleHi: 'कानूनी अनुबंध, हस्ताक्षर या बड़ा निवेश',
    titleEn: 'Sign Legal Contract / Major Investment',
    subtitleHi: 'द्वितीय, सप्तम, नवम व एकादश भाव + गुरु-बुध-शनि विश्लेषण',
    subtitleEn: 'Houses 2, 7, 9, 11 + Jupiter, Mercury & Saturn cross-audit',
    primaryHouses: [2, 7, 9, 11],
    karakas: ['jupiter', 'mercury', 'saturn'],
    favorableNumbers: [1, 3, 5, 6],
    preferredSwara: 'left',
  },
  {
    id: 'marriage-partnership',
    icon: 'diversity_1',
    titleHi: 'विवाह प्रस्ताव या व्यावसायिक साझेदारी',
    titleEn: 'Marriage Proposal / Business Partnership',
    subtitleHi: 'सप्तम, द्वितीय, पंचम व एकादश भाव + शुक्र-गुरु-चन्द्र विश्लेषण',
    subtitleEn: 'Houses 7, 2, 5, 11 + Venus, Jupiter & Moon cross-audit',
    primaryHouses: [7, 2, 5, 11],
    karakas: ['venus', 'jupiter', 'moon'],
    favorableNumbers: [2, 3, 6, 9],
    preferredSwara: 'left',
  },
  {
    id: 'medical-wellness',
    icon: 'medical_services',
    titleHi: 'चिकित्सा उपचार, शल्यक्रिया या स्वास्थ्य संकल्प',
    titleEn: 'Medical Procedure / Wellness Protocol',
    subtitleHi: 'प्रथम, षष्ठ, अष्टम व एकादश भाव + सूर्य-मंगल-चन्द्र विश्लेषण',
    subtitleEn: 'Houses 1, 6, 8, 11 + Sun, Mars & Moon cross-audit',
    primaryHouses: [1, 6, 8, 11],
    karakas: ['sun', 'mars', 'moon'],
    favorableNumbers: [1, 3, 7, 9],
    preferredSwara: 'right',
  },
  {
    id: 'foreign-travel',
    icon: 'flight_takeoff',
    titleHi: 'विदेश यात्रा, वीज़ा या स्थान परिवर्तन',
    titleEn: 'Foreign Travel, Visa or Relocation',
    subtitleHi: 'नवम, द्वादश, तृतीय व सप्तम भाव + राहु-चन्द्र-गुरु विश्लेषण',
    subtitleEn: 'Houses 9, 12, 3, 7 + Rahu, Moon & Jupiter cross-audit',
    primaryHouses: [9, 12, 3, 7],
    karakas: ['rahu', 'moon', 'jupiter'],
    favorableNumbers: [4, 5, 7, 9],
    preferredSwara: 'right',
  },
];

function scoreToVote(score: number): 'favorable' | 'mixed' | 'caution' {
  if (score >= 68) return 'favorable';
  if (score >= 54) return 'mixed';
  return 'caution';
}

function evaluateGrandConsensusDecisionsCore(params: {
  kundali: KundaliData;
  dasha: VimshottariResult;
  ashtakavargaReport: AshtakavargaReport;
  kpReport: KPAnalysisReport;
  lalKitabSuite: LalKitabDeepSuiteReport;
  nandiNadi: NandiNadiReport;
  numerology: NumerologyReport;
  pakshiSchedule: PanchapakshiSchedule;
  activeNostril: 'left' | 'right';
  swaraSync: RealTimeSyncPlan;
}): GrandConsensusDecisionResult[] {
  const {
    kundali,
    dasha,
    ashtakavargaReport,
    kpReport,
    lalKitabSuite,
    nandiNadi,
    numerology,
    pakshiSchedule,
    activeNostril,
    swaraSync,
  } = params;

  const mahaKey = dasha.activeMahadasha.planet.key as PlanetKey;
  const antarKey = dasha.activeAntardasha.planet.key as PlanetKey;
  const mahaPlanet = getPlanet(kundali, mahaKey);
  const antarPlanet = getPlanet(kundali, antarKey);

  return DECISION_SPECS.map((spec) => {
    // 1. KP SYSTEM
    const primaryCusp = kpReport.cusps.find((c) => c.houseNumber === spec.primaryHouses[0]);
    const subLordSig = primaryCusp ? kpReport.significators[primaryCusp.subLord] : undefined;
    const kpQuestion = KP_QUESTION_HOUSES[KP_QUESTION_OF[spec.id] ?? 'general'];
    const kpSays = primaryCusp ? kpAnswer(primaryCusp.subLord, kpReport.significators, kpQuestion.yes, kpQuestion.no) : 'mixed';
    const kpScore = KP_ANSWER_SCORE[kpSays];
    const kpVote: EngineDecisionVote = {
      engineId: 'kp',
      engineNameHi: 'कृष्णमूर्ति पद्धति (KP Sub-Lord)',
      engineNameEn: 'KP System (Cuspal Sub-Lord)',
      score: kpScore,
      vote: scoreToVote(kpScore),
      formula: `${kpSays}: ${kpQuestion.yes.join(', ')} / ${kpQuestion.no.join(', ')}`,
      reasonHi: primaryCusp
        ? `भाव ${spec.primaryHouses[0]} का KP उप-स्वामी ${primaryCusp.subLordHi} भाव ${(subLordSig?.primaryHouses ?? []).join(', ')} से जुड़ा है। इस काम में भाव ${kpQuestion.yes.join(', ')} मदद करते हैं, ${kpQuestion.no.join(', ')} रोकते हैं: ${{ yes: 'पक्ष में', mixed: 'मिला-जुला', no: 'रुकावट ज़्यादा' }[kpSays]}।`
        : 'KP उपनक्षत्र गणना संतुलित फल दर्शाती है।',
      reasonEn: primaryCusp
        ? `House ${spec.primaryHouses[0]} sub-lord ${PLANET_EN[primaryCusp.subLord]} is linked to houses ${(subLordSig?.primaryHouses ?? []).join(', ')}. Houses ${kpQuestion.yes.join(', ')} help this matter and ${kpQuestion.no.join(', ')} obstruct it: ${{ yes: 'in favour', mixed: 'mixed', no: 'obstructed' }[kpSays]}.`
        : 'KP Cuspal Sub-Lord shows moderate promise.',
    };

    // 2. PARASHARI (VIMSHOTTARI DASHA + SAV ASHTAKAVARGA)
    const savVals = spec.primaryHouses.map((h) => getHouseSav(ashtakavargaReport, h));
    const avgSav = Math.round(savVals.reduce((a, b) => a + b, 0) / savVals.length);
    const dashaMatchesKaraka =
      spec.karakas.includes(mahaKey) || spec.karakas.includes(antarKey);
    const dashaInTargetHouse =
      (mahaPlanet && spec.primaryHouses.includes(mahaPlanet.house)) ||
      (antarPlanet && spec.primaryHouses.includes(antarPlanet.house));
    const paraDeltaSav = Math.round((avgSav - 28) * 2.2);
    const paraDashaBonus = (dashaMatchesKaraka ? 10 : 0) + (dashaInTargetHouse ? 9 : 2);
    const paraScore = clamp(62 + paraDeltaSav + paraDashaBonus, 36, 95);
    const paraVote: EngineDecisionVote = {
      engineId: 'parashari',
      engineNameHi: 'पाराशरी दशा + अष्टकवर्ग (SAV)',
      engineNameEn: 'Parashari Dasha + Ashtakavarga',
      score: paraScore,
      vote: scoreToVote(paraScore),
      formula: `62 + SAV(${avgSav}-28)×2.2 + Dasha(+${paraDashaBonus}) = ${paraScore}%`,
      reasonHi: `वर्तमान ${dasha.activeMahadasha.planet.nameHi}-${dasha.activeAntardasha.planet.nameHi} दशा और लक्ष्य भावों (${spec.primaryHouses.join(', ')}) का औसत सर्वाष्टकवर्ग बल ${avgSav} बिंदु है (मानक २८)। ${avgSav >= 28 ? 'भाव-बल मजबूत है।' : 'अष्टकवर्ग बल औसत से कम होने के कारण अतिरिक्त धैर्य आवश्यक है।'}`,
      reasonEn: `Active ${PLANET_EN[mahaKey]}–${PLANET_EN[antarKey]} Dasha with target houses (${spec.primaryHouses.join(', ')}) averaging ${avgSav} SAV Bindus (benchmark 28). ${avgSav >= 28 ? 'Strong structural house support.' : 'Below-28 SAV calls for methodical pacing.'}`,
    };

    // 3. LAL KITAB 1939 (NEK/BAD + VARSHAPHAL + SLEEPING PLANETS)
    const karakaEvals = spec.karakas.map((k) =>
      lalKitabSuite.baseReport.planets.find((p) => p.planet.key === k)
    );
    const nekHits = karakaEvals.filter((e) => e?.verdict === 'good').length;
    const badHits = karakaEvals.filter((e) => e?.verdict === 'challenging').length;
    const sleepingHits = lalKitabSuite.sleepingPlanets.filter(
      (s) => s.isSleeping && spec.karakas.includes(s.planet.key)
    ).length;
    const varshaSupport = lalKitabSuite.varshaphalShifts.filter(
      (v) => spec.karakas.includes(v.planet.key) && v.annualVerdict === 'good'
    ).length;
    const lkScore = clamp(
      64 + nekHits * 9 + varshaSupport * 5 - badHits * 11 - sleepingHits * 7,
      34,
      94
    );
    const lkVote: EngineDecisionVote = {
      engineId: 'lalkitab',
      engineNameHi: 'लाल किताब १९३९ (वर्षफल व नेक/मंदा)',
      engineNameEn: 'Lal Kitab 1939 (Varshaphal & Nek/Bad)',
      score: lkScore,
      vote: scoreToVote(lkScore),
      formula: `64 + Nek(${nekHits}×9) + Varsh(${varshaSupport}×5) - Bad(${badHits}×11) - Sleep(${sleepingHits}×7) = ${lkScore}%`,
      reasonHi: `वर्षफल आयु ${lalKitabSuite.runningAge} में कारक ग्रहों (${spec.karakas.map((k) => PLANET_HI[k]).join(', ')}) में ${nekHits} नेक, ${badHits} सुधार-योग्य व ${sleepingHits} सुप्त अवस्था में हैं। ${sleepingHits > 0 ? 'सोए ग्रह को जगाने का घरेलू उपाय कार्य गति बढ़ाएगा।' : 'ग्रह जाग्रत हैं और स्पष्ट परिणाम देने में सक्षम हैं।'}`,
      reasonEn: `At Varshaphal age ${lalKitabSuite.runningAge}, decision karakas (${spec.karakas.map((k) => PLANET_EN[k]).join(', ')}) show ${nekHits} Nek (benefic), ${badHits} challenging, and ${sleepingHits} sleeping planet(s). ${sleepingHits > 0 ? 'Awakening the dormant planet unlocks momentum.' : 'Planets are awake and responsive.'}`,
    };

    // 4. NANDI NADI (JEEVA-KARMA TRINE)
    const jupHouse = getPlanet(kundali, 'jupiter')?.house ?? 1;
    const satHouse = getPlanet(kundali, 'saturn')?.house ?? 10;
    const nadiTrineHit = spec.primaryHouses.some(
      (h) => (h - jupHouse + 12) % 4 === 0 || (h - satHouse + 12) % 4 === 0
    );
    const nadiScore = clamp(
      Math.round(nandiNadi.verdict.goodPct * 0.85) + (nadiTrineHit ? 11 : -3),
      44,
      94
    );
    const nadiVote: EngineDecisionVote = {
      engineId: 'nadi',
      engineNameHi: 'नंदी नाड़ी (जीव-कर्म त्रिकोण)',
      engineNameEn: 'Nandi Nadi (Jeeva–Karma Trine)',
      score: nadiScore,
      vote: scoreToVote(nadiScore),
      formula: `NadiBase(${nandiNadi.verdict.goodPct}×0.85) ${nadiTrineHit ? '+ TrineLink(+11)' : '- NoDirectTrine(-3)'} = ${nadiScore}%`,
      reasonHi: `गुरु (जीव कारक, भाव ${jupHouse}) एवं शनि (कर्म कारक, भाव ${satHouse}) का नाड़ी त्रिकोण संबंध ${nadiTrineHit ? 'लक्ष्य भाव से प्रत्यक्ष जुड़ रहा है—अतः दीर्घकालीन सफलता का योग प्रबल है।' : 'अप्रत्यक्ष है—क्रमिक प्रयास और मार्गदर्शन से कार्य सिद्ध होगा।'}`,
      reasonEn: `Jupiter (Jeeva, House ${jupHouse}) and Saturn (Karma, House ${satHouse}) Nadi trine axis ${nadiTrineHit ? 'directly links to the target houses, confirming durable karmic backing.' : 'is indirect; steady discipline and mentorship bridge the gap.'}`,
    };

    // 5. GANITIYA NUMEROLOGY (MULANK + PERSONAL YEAR)
    const mulankHit = spec.favorableNumbers.includes(numerology.mulank);
    const pyHit = spec.favorableNumbers.includes(numerology.personalYear);
    const numScore = clamp(
      Math.round(numerology.harmonyScore * 0.72) + (mulankHit ? 14 : 4) + (pyHit ? 12 : 2),
      45,
      95
    );
    const numVote: EngineDecisionVote = {
      engineId: 'numerology',
      engineNameHi: 'गणितीय अंक विद्या (मूलांक व पर्सनल ईयर)',
      engineNameEn: 'Ganitiya Numerology (Driver & Year)',
      score: numScore,
      vote: scoreToVote(numScore),
      formula: `Harmony(${numerology.harmonyScore}×0.72) + Driver(${mulankHit ? '+14' : '+4'}) + Year(${pyHit ? '+12' : '+2'}) = ${numScore}%`,
      reasonHi: `मूलांक ${numerology.mulank} एवं चालू पर्सनल ईयर ${numerology.personalYear} इस कार्य के शुभ अंकों [${spec.favorableNumbers.join(', ')}] के साथ ${mulankHit && pyHit ? 'दोहरा सामंजस्य' : mulankHit || pyHit ? 'सकारात्मक सहयोग' : 'तटस्थ (सम) कंपन'} बना रहे हैं।`,
      reasonEn: `Driver ${numerology.mulank} and Personal Year ${numerology.personalYear} show ${mulankHit && pyHit ? 'double resonance' : mulankHit || pyHit ? 'supportive resonance' : 'neutral vibration'} with target decision numbers [${spec.favorableNumbers.join(', ')}].`,
    };

    // 6. PANCH PAKSHI (LIVE BIRD YAMA)
    const birdPct = pakshiSchedule.currentSlot.activity.strengthPct;
    const pakshiScore = clamp(Math.round(birdPct * 0.8 + 14), 22, 95);
    const pakshiVote: EngineDecisionVote = {
      engineId: 'pakshi',
      engineNameHi: `पंच पक्षी (${pakshiSchedule.userBird.nameHi})`,
      engineNameEn: `Panch Pakshi (${pakshiSchedule.userBird.nameEn})`,
      score: pakshiScore,
      vote: scoreToVote(pakshiScore),
      formula: `BirdActivity(${birdPct}% × 0.8) + 14 = ${pakshiScore}%`,
      reasonHi: `आपका जन्म पक्षी ${pakshiSchedule.userBird.nameHi} इस समय "${pakshiSchedule.currentSlot.activity.nameHi}" (${birdPct}% बल) में है (${pakshiSchedule.currentSlot.timeRangeLabel})। ${birdPct >= 80 ? 'तत्काल पहल करने हेतु उत्तम याम।' : 'इस याम के बाद "शासन" या "भोजन" याम की प्रतीक्षा करना बेहतर रहेगा।'}`,
      reasonEn: `Your natal bird ${pakshiSchedule.userBird.nameEn} is currently in "${pakshiSchedule.currentSlot.activity.nameEn}" (${birdPct}% drive, ${pakshiSchedule.currentSlot.timeRangeLabel}). ${birdPct >= 80 ? 'Prime immediate execution window.' : 'Wait for the upcoming Rule or Eat Yama for key actions.'}`,
    };

    // 7. SWARA VIGYAN (IDA / PINGALA POLARITY)
    const swaraAligned = activeNostril === spec.preferredSwara;
    const swaraScore = clamp(swaraAligned ? Math.max(82, swaraSync.resonancePct) : 52, 42, 94);
    const swaraVote: EngineDecisionVote = {
      engineId: 'swara',
      engineNameHi: 'स्वरोदय प्राण विद्या (इड़ा / पिंगला)',
      engineNameEn: 'Swara Vigyan (Nostril Bio-Rhythm)',
      score: swaraScore,
      vote: scoreToVote(swaraScore),
      formula: swaraAligned
        ? `PolarityMatch(${activeNostril === 'left' ? 'Ida' : 'Pingala'}) = ${swaraScore}%`
        : `PolarityMismatch(Active:${activeNostril} vs Ideal:${spec.preferredSwara}) = ${swaraScore}%`,
      reasonHi: swaraAligned
        ? `वर्तमान सक्रिय ${activeNostril === 'left' ? 'इड़ा (बायाँ/चन्द्र)' : 'पिंगला (दायाँ/सूर्य)'} स्वर इस निर्णय की ऊर्जा प्रकृति से पूर्ण मेल खाता है—मन व प्राण एक लय में हैं।`
        : `इस निर्णय के लिए ${spec.preferredSwara === 'left' ? 'इड़ा (सौम्य/बायाँ)' : 'पिंगला (सक्रिय/दायाँ)'} स्वर श्रेष्ठ है, जबकि अभी विपरीत स्वर सक्रिय है। ५ मिनट अनुलोम-विलोम कर स्वर बदलें।`,
      reasonEn: swaraAligned
        ? `Current active ${activeNostril === 'left' ? 'Ida (Left/Lunar)' : 'Pingala (Right/Solar)'} nostril matches this decision's ideal polarity—mind and prana are aligned.`
        : `This decision thrives under ${spec.preferredSwara === 'left' ? 'Ida (Left/Calm)' : 'Pingala (Right/Dynamic)'} flow, while the opposite nostril is currently active. Shift breath gently before signing.`,
    };

    const engineBreakdowns: EngineDecisionVote[] = [
      kpVote,
      paraVote,
      lkVote,
      nadiVote,
      numVote,
      pakshiVote,
      swaraVote,
    ];

    const weights = [0.2, 0.2, 0.16, 0.14, 0.12, 0.1, 0.08];
    const consensusMeta = computeUnifiedShastraConsensus(
      engineBreakdowns.map((e, i) => ({
        id: e.engineId,
        label: e.engineNameEn,
        score: e.score,
        weight: weights[i],
      }))
    );
    const consensusScore = clamp(consensusMeta.score, 30, 95);
    const agreeCount = engineBreakdowns.filter((e) => e.vote === 'favorable').length;
    const mixedCount = engineBreakdowns.filter((e) => e.vote === 'mixed').length;
    const cautionCount = engineBreakdowns.filter((e) => e.vote === 'caution').length;

    const verdictTier: GrandConsensusDecisionResult['verdictTier'] =
      agreeCount >= 5 || (consensusScore >= 74 && cautionCount <= 1)
        ? 'strong_go'
        : agreeCount >= 3 || consensusScore >= 60
          ? 'proceed_with_care'
          : 'wait_remedy';

    const verdictLabelHi =
      verdictTier === 'strong_go'
        ? 'प्रबल सर्व-सम्मति · आगे बढ़ें'
        : verdictTier === 'proceed_with_care'
          ? 'संतुलित सहमति · सावधानीपूर्वक कदम बढ़ाएँ'
          : 'प्रतीक्षा व उपाय आवश्यक';

    const verdictLabelEn =
      verdictTier === 'strong_go'
        ? 'Strong Consensus · Green Signal'
        : verdictTier === 'proceed_with_care'
          ? 'Moderate Consensus · Proceed Carefully'
          : 'Hold & Harmonize First';

    const strongest = [...engineBreakdowns].sort((a, b) => b.score - a.score)[0];
    const weakest = [...engineBreakdowns].sort((a, b) => a.score - b.score)[0];

    const formulaStr = `Weighted(KP ${kpScore}×.20 + Para ${paraScore}×.20 + LK ${lkScore}×.16 + Nadi ${nadiScore}×.14 + Num ${numScore}×.12 + Pakshi ${pakshiScore}×.10 + Swara ${swaraScore}×.08 · Agree ${consensusMeta.agreementPct}%) = ${consensusScore}%`;

    const masterReasoningHi = `७ स्वतंत्र शास्त्रों में से ${agreeCount} प्रणालियाँ इस निर्णय के स्पष्ट पक्ष में हैं, ${mixedCount} संतुलित हैं और ${cautionCount} सावधानी दर्शाती हैं। सबसे प्रबल समर्थन "${strongest.engineNameHi}" (${strongest.score}%) से मिल रहा है, जबकि "${weakest.engineNameHi}" (${weakest.score}%) सबसे कमजोर कड़ी है जिसे साधकर सफलता सुनिश्चित की जा सकती है।`;
    const masterReasoningEn = `${agreeCount} of 7 independent engines explicitly back this decision, ${mixedCount} are neutral, and ${cautionCount} advise caution. Strongest backing comes from ${strongest.engineNameEn} (${strongest.score}%), while ${weakest.engineNameEn} (${weakest.score}%) is the bottleneck to harmonize before finalizing.`;

    const actionStepHi =
      verdictTier === 'strong_go'
        ? `लक्ष्य भाव ${spec.primaryHouses[0]} का बल प्रबल है—प्रमुख कदम अपने अनुकूल पक्षी याम (शासन/भोजन) व ${spec.preferredSwara === 'left' ? 'बाएँ (इड़ा)' : 'दाएँ (पिंगला)'} स्वर के साथ आगे बढ़ाएँ।`
        : verdictTier === 'proceed_with_care'
          ? `निर्णय संभव है, पर "${weakest.engineNameHi}" के अवरोध को कम करने हेतु दस्तावेज़ दो बार जाँचें और पहले ${PLANET_HI[spec.karakas[0]]} का सरल सात्त्विक उपाय करें।`
          : `जल्दबाज़ी टालें—पहले "${weakest.engineNameHi}" और लाल किताब कारक (${PLANET_HI[spec.karakas[0]]}) को संतुलित कर अगले शुभ अभिसरण माह में निर्णय लें।`;

    const actionStepEn =
      verdictTier === 'strong_go'
        ? `House ${spec.primaryHouses[0]} momentum is clear—execute during a Rule/Eat Pakshi Yama while breathing through your ${spec.preferredSwara === 'left' ? 'Left (Ida)' : 'Right (Pingala)'} nostril.`
        : verdictTier === 'proceed_with_care'
          ? `Feasible with preparation—double-check fine print to offset ${weakest.engineNameEn} friction and ground ${PLANET_EN[spec.karakas[0]]} before committing.`
          : `Avoid rushing—stabilize ${weakest.engineNameEn} and ${PLANET_EN[spec.karakas[0]]} first, then revisit during your next Triple Convergence month.`;

    return {
      id: spec.id,
      icon: spec.icon,
      titleHi: spec.titleHi,
      titleEn: spec.titleEn,
      subtitleHi: spec.subtitleHi,
      subtitleEn: spec.subtitleEn,
      primaryHouses: spec.primaryHouses,
      karakaPlanets: spec.karakas,
      consensusScore,
      agreeCount,
      mixedCount,
      cautionCount,
      totalEngines: 7,
      verdictTier,
      verdictLabelHi,
      verdictLabelEn,
      formulaStr,
      masterReasoningHi,
      masterReasoningEn,
      actionStepHi,
      actionStepEn,
      engineBreakdowns,
    };
  });
}

// ============================================================================
// 2. MULTI-ORACLE DISCREPANCY & CONFLICT RESOLVER (5 LAYERS)
// ============================================================================

export interface PredictiveLayerScore {
  id: 'macro' | 'micro' | 'trigger' | 'bio' | 'realtime';
  nameHi: string;
  nameEn: string;
  engineLabelHi: string;
  engineLabelEn: string;
  timeframeHi: string;
  timeframeEn: string;
  score: number;
  formula: string;
  detailHi: string;
  detailEn: string;
}

export interface DiscrepancyResolutionCard {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  pairTitleHi: string;
  pairTitleEn: string;
  layerANameHi: string;
  layerANameEn: string;
  layerAScore: number;
  layerBNameHi: string;
  layerBNameEn: string;
  layerBScore: number;
  gapPoints: number;
  severity: 'conflict' | 'tension' | 'harmony';
  whyDisagreeHi: string;
  whyDisagreeEn: string;
  priorityRuleHi: string;
  priorityRuleEn: string;
  bridgeRemedyHi: string;
  bridgeRemedyEn: string;
}

export interface DiscrepancyResolverReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  layers: PredictiveLayerScore[];
  coherenceScore: number;
  maxSpread: number;
  coherenceFormula: string;
  summaryHi: string;
  summaryEn: string;
  resolutions: DiscrepancyResolutionCard[];
}

function resolveMultiOracleDiscrepanciesCore(params: {
  kundali: KundaliData;
  dasha: VimshottariResult;
  ashtakavargaReport: AshtakavargaReport;
  kpReport: KPAnalysisReport;
  lalKitabSuite: LalKitabDeepSuiteReport;
  hastarekha: HastarekhaReport;
  ayurJyotish: AyurJyotishReport;
  pakshiSchedule: PanchapakshiSchedule;
  swaraSync: RealTimeSyncPlan;
}): DiscrepancyResolverReport {
  const {
    kundali,
    dasha,
    ashtakavargaReport,
    kpReport,
    lalKitabSuite,
    hastarekha,
    ayurJyotish,
    pakshiSchedule,
    swaraSync,
  } = params;

  const avgSavAll = Math.round(
    ashtakavargaReport.houses.reduce((acc, h) => acc + h.savBindus, 0) / 12
  );
  const kendraSav = Math.round(
    [1, 4, 7, 10].reduce((acc, h) => acc + getHouseSav(ashtakavargaReport, h), 0) / 4
  );
  const macroScore = clamp(Math.round(58 + (kendraSav - 28) * 2.5 + (avgSavAll - 28) * 1.5), 40, 94);

  const sleepingCount = lalKitabSuite.sleepingPlanets.filter((s) => s.isSleeping).length;
  const microScore = clamp(
    Math.round(lalKitabSuite.nekScorePct - lalKitabSuite.activeExtendedRinCount * 4 - sleepingCount * 3),
    32,
    92
  );

  const triggerScore = kpReport.confidenceScore;

  const doshaImbalance = Math.max(
    ayurJyotish.vataScore,
    ayurJyotish.pittaScore,
    ayurJyotish.kaphaScore
  ) - Math.min(ayurJyotish.vataScore, ayurJyotish.pittaScore, ayurJyotish.kaphaScore);
  const bioScore = clamp(Math.round(hastarekha.verdict.goodPct * 0.7 + (88 - doshaImbalance) * 0.3), 42, 94);

  const realtimeScore = clamp(
    Math.round(pakshiSchedule.currentSlot.activity.strengthPct * 0.55 + swaraSync.resonancePct * 0.45),
    24,
    95
  );

  const layers: PredictiveLayerScore[] = [
    {
      id: 'macro',
      nameHi: 'दीर्घकालीन भाग्य परत (Macro-Destiny)',
      nameEn: 'Macro-Destiny Layer',
      engineLabelHi: 'पाराशरी दशा + सर्वाष्टकवर्ग (SAV)',
      engineLabelEn: 'Parashari Dasha + Ashtakavarga SAV',
      timeframeHi: 'वर्षों का दीर्घकालीन आधार',
      timeframeEn: 'Multi-Year Structural Promise',
      score: macroScore,
      formula: `58 + KendraSAV(${kendraSav}-28)×2.5 = ${macroScore}%`,
      detailHi: `${dasha.activeMahadasha.planet.nameHi}-${dasha.activeAntardasha.planet.nameHi} दशा सक्रिय · केंद्र भाव औसत SAV = ${kendraSav} बिंदु।`,
      detailEn: `${PLANET_EN[dasha.activeMahadasha.planet.key as PlanetKey]}–${PLANET_EN[dasha.activeAntardasha.planet.key as PlanetKey]} Dasha active · Kendra SAV avg = ${kendraSav} bindus.`,
    },
    {
      id: 'micro',
      nameHi: 'गृह व कर्म-वातावरण परत (Micro-Environment)',
      nameEn: 'Micro-Environment Layer',
      engineLabelHi: 'लाल किताब १९३९ (नेक/मंदा, ऋण व सुप्त ग्रह)',
      engineLabelEn: 'Lal Kitab 1939 (Nek/Bad, Rins & Sleep)',
      timeframeHi: 'वार्षिक वर्षफल व घरेलू प्रभाव',
      timeframeEn: 'Annual Varshaphal & Household Climate',
      score: microScore,
      formula: `Nek(${lalKitabSuite.nekScorePct}) - Rins(${lalKitabSuite.activeExtendedRinCount}×4) - Sleep(${sleepingCount}×3) = ${microScore}%`,
      detailHi: `${lalKitabSuite.nekCount} नेक ग्रह, ${lalKitabSuite.badCount} सुधार-योग्य, ${lalKitabSuite.activeExtendedRinCount} सक्रिय ऋण व ${sleepingCount} सुप्त ग्रह।`,
      detailEn: `${lalKitabSuite.nekCount} Nek, ${lalKitabSuite.badCount} challenging, ${lalKitabSuite.activeExtendedRinCount} active Rin(s), ${sleepingCount} sleeping planet(s).`,
    },
    {
      id: 'trigger',
      nameHi: 'घटना प्रस्फुटन परत (Event Trigger)',
      nameEn: 'Event Trigger Layer',
      engineLabelHi: 'कृष्णमूर्ति पद्धति (KP Sub-Lord)',
      engineLabelEn: 'KP System (Cuspal Sub-Lords)',
      timeframeHi: 'सटीक घटना फलित (हाँ/ना स्तर)',
      timeframeEn: 'Exact Event Fruition (Yes/No Level)',
      score: triggerScore,
      formula: kpReport.answer,
      detailHi: `${kpReport.summaryHi} जन्म के वार का स्वामी: ${kpReport.rulingPlanets.dayLord.nameHi}।`,
      detailEn: `${kpReport.summaryEn} Birth day lord: ${PLANET_EN[kpReport.rulingPlanets.dayLord.key]}.`,
    },
    {
      id: 'bio',
      nameHi: 'शारीरिक व जैविक अभिव्यक्ति (Bio-Manifestation)',
      nameEn: 'Biological Manifestation Layer',
      engineLabelHi: 'हस्तरेखा + आयुर्ज्योतिष त्रिदोष',
      engineLabelEn: 'Palmistry + Ayur-Jyotish Tridosha',
      timeframeHi: 'शारीरिक ऊर्जा व तंत्रिका क्षमता',
      timeframeEn: 'Physical Stamina & Dosha Balance',
      score: bioScore,
      formula: `Palm(${hastarekha.verdict.goodPct}×.7) + DoshaBalance(${88 - doshaImbalance}×.3) = ${bioScore}%`,
      detailHi: `प्रमुख प्रकृति: ${ayurJyotish.dominantDoshaHi} (वात ${ayurJyotish.vataScore}%, पित्त ${ayurJyotish.pittaScore}%, कफ ${ayurJyotish.kaphaScore}%)।`,
      detailEn: `Dominant constitution: ${ayurJyotish.dominantDoshaHi} (Vata ${ayurJyotish.vataScore}%, Pitta ${ayurJyotish.pittaScore}%, Kapha ${ayurJyotish.kaphaScore}%).`,
    },
    {
      id: 'realtime',
      nameHi: 'तात्कालिक जैव-घड़ी परत (Live Bio-Rhythm)',
      nameEn: 'Live Bio-Rhythm Layer',
      engineLabelHi: 'पंच पक्षी याम + स्वरोदय प्राण',
      engineLabelEn: 'Panch Pakshi Yama + Swara Vigyan',
      timeframeHi: 'वर्तमान घंटा व याम (तात्कालिक)',
      timeframeEn: 'Current Hour & Yama (Immediate)',
      score: realtimeScore,
      formula: `Pakshi(${pakshiSchedule.currentSlot.activity.strengthPct}×.55) + Swara(${swaraSync.resonancePct}×.45) = ${realtimeScore}%`,
      detailHi: `${pakshiSchedule.userBird.nameHi} पक्षी "${pakshiSchedule.currentSlot.activity.nameHi}" में · ${swaraSync.activeSwaraHi}।`,
      detailEn: `${pakshiSchedule.userBird.nameEn} in "${pakshiSchedule.currentSlot.activity.nameEn}" · ${swaraSync.activeSwaraEn}.`,
    },
  ];

  const scores = layers.map((l) => l.score);
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);
  const maxSpread = maxScore - minScore;
  const coherenceScore = clamp(100 - Math.round(maxSpread * 1.15), 35, 98);
  const coherenceFormula = `100 - (MaxLayer ${maxScore}% - MinLayer ${minScore}%) × 1.15 = ${coherenceScore}%`;

  const makeCard = (
    id: string,
    a: PredictiveLayerScore,
    b: PredictiveLayerScore,
    whyHi: string,
    whyEn: string,
    ruleHi: string,
    ruleEn: string,
    remHi: string,
    remEn: string
  ): DiscrepancyResolutionCard => {
    const gap = Math.abs(a.score - b.score);
    return {
      id,
      pairTitleHi: `${a.nameHi.split(' (')[0]} बनाम ${b.nameHi.split(' (')[0]}`,
      pairTitleEn: `${a.nameEn} vs. ${b.nameEn}`,
      layerANameHi: a.engineLabelHi,
      layerANameEn: a.engineLabelEn,
      layerAScore: a.score,
      layerBNameHi: b.engineLabelHi,
      layerBNameEn: b.engineLabelEn,
      layerBScore: b.score,
      gapPoints: gap,
      severity: gap >= 22 ? 'conflict' : gap >= 12 ? 'tension' : 'harmony',
      whyDisagreeHi: whyHi,
      whyDisagreeEn: whyEn,
      priorityRuleHi: ruleHi,
      priorityRuleEn: ruleEn,
      bridgeRemedyHi: remHi,
      bridgeRemedyEn: remEn,
    };
  };

  const [macro, micro, trigger, bio, realtime] = layers;
  const weakLk = lalKitabSuite.baseReport.challengingPlanets[0];

  const resolutions: DiscrepancyResolutionCard[] = [
    makeCard(
      'macro-vs-micro',
      macro,
      micro,
      macro.score >= micro.score
        ? `आपकी दीर्घकालीन पाराशरी दशा व अष्टकवर्ग (${macro.score}%) अवसर दे रही है, किंतु लाल किताब की वार्षिक/घरेलू परत (${micro.score}%) में ${lalKitabSuite.activeExtendedRinCount} सक्रिय ऋण व ${sleepingCount} सुप्त ग्रहों के कारण परिणाम अटक या विलंबित हो सकते हैं।`
        : `लाल किताब वर्षफल व घरेलू वातावरण (${micro.score}%) पाराशरी दशा (${macro.score}%) से अधिक सहयोगी है—अर्थात् व्यावहारिक सूझबूझ व दैनिक अनुशासन से आप भाग्य के औसत चरण को भी लाभ में बदल सकते हैं।`,
      macro.score >= micro.score
        ? `Your long-term Parashari Dasha & SAV (${macro.score}%) promises growth, yet Lal Kitab's micro-environment (${micro.score}%) detects ${lalKitabSuite.activeExtendedRinCount} active Karmic Rin(s) and ${sleepingCount} sleeping planet(s) creating avoidable day-to-day friction.`
        : `Your Lal Kitab annual/household alignment (${micro.score}%) outperforms long-term Dasha (${macro.score}%)—meaning practical habits and grounded actions can outperform baseline fate.`,
      'प्राथमिकता नियम: दीर्घकालीन लक्ष्य (१-३ वर्ष) हेतु पाराशरी दशा प्रमुख है; अड़चन हटाने हेतु लाल किताब का ४३-दिवसीय उपाय पहले लागू करें।',
      'Priority Rule: Trust Parashari for 1–3 year direction, but clear Lal Kitab household friction first so promised results aren’t delayed.',
      weakLk
        ? `${weakLk.planet.nameHi} (भाव ${weakLk.planet.house}) के लिए लाल किताब का शांत घरेलू उपाय करें: ${weakLk.lalKitabHomeRemediesHi[0] ?? 'प्रतिदिन दिन के समय सात्त्विक दान व स्वच्छता रखें।'}`
        : 'घर के उत्तर-पूर्व को स्वच्छ रखें और प्रतिदिन प्रातः तांबे के लोटे से सूर्य को जल दें।',
      weakLk
        ? `Pacify ${PLANET_EN[weakLk.planet.key]} (House ${weakLk.planet.house}) via Lal Kitab daytime practice: keep home clutter-free and follow a 43-day sattvic habit.`
        : 'Keep the Northeast corner clean and offer morning water to the Sun.'
    ),
    makeCard(
      'trigger-vs-realtime',
      trigger,
      realtime,
      trigger.score >= realtime.score
        ? `KP उपनक्षत्र (${trigger.score}%) घटना के घटित होने की पुष्टि करता है, लेकिन वर्तमान तात्कालिक जैव-घड़ी (${realtime.score}% — ${pakshiSchedule.currentSlot.activity.nameHi}) अभी निम्न चरण में है। गलत घंटे में कदम उठाने पर अनावश्यक घर्षण हो सकता है।`
        : `तात्कालिक पंच पक्षी व स्वरोदय (${realtime.score}%) अत्यंत ऊर्जावान है, जो KP स्तर (${trigger.score}%) के औसत योग को भी आज त्वरित गति दे सकता है।`,
      trigger.score >= realtime.score
        ? `KP Sub-Lords (${trigger.score}%) confirm the event is promised, yet your live Bio-Rhythm (${realtime.score}% — ${pakshiSchedule.currentSlot.activity.nameEn}) is currently in a low-drive Yama. Acting in the wrong hour creates friction.`
        : `Your live Pakshi & Swara window (${realtime.score}%) is surging right now—ideal for knocking out quick calls, drafts, and tactical steps even under moderate KP strength (${trigger.score}%).`,
      'प्राथमिकता नियम: "क्या कार्य होगा?" के लिए KP देखें; "किस घंटे में कॉल/हस्ताक्षर करें?" के लिए पंच पक्षी व स्वर को अंतिम मानें।',
      'Priority Rule: Use KP to verify "Will it happen?" and Live Pakshi/Swara to pick "Which exact hour to send or sign?"',
      `आज के "शासन" या "भोजन" पक्षी याम की प्रतीक्षा करें और कार्य आरंभ करने से पहले ३ मिनट अनुलोम-विलोम करें।`,
      `Wait for today's Rule/Eat Pakshi Yama in the Live Tri-Clock tab and perform 3 minutes of alternate-nostril breathing first.`
    ),
    makeCard(
      'macro-vs-bio',
      macro,
      bio,
      Math.abs(macro.score - bio.score) < 12
        ? `आपकी कुंडली की भाग्य-रेखा (${macro.score}%) और जैविक/हस्तरेखा ऊर्जा (${bio.score}%) एक ही दिशा में पूर्ण सामंजस्य में हैं—यह उच्च आत्मविश्वास का संकेत है।`
        : macro.score > bio.score
          ? `भाग्य के अवसर (${macro.score}%) बड़े हैं, पर शारीरिक/त्रिदोष क्षमता (${bio.score}% · ${ayurJyotish.dominantDoshaHi}) थकान या अनियमित दिनचर्या के कारण पीछे छूट सकती है।`
          : `आपकी शारीरिक और मानसिक सहनशक्ति (${bio.score}%) वर्तमान दशा (${macro.score}%) से अधिक मजबूत है—यह कठिन समय को सहजता से पार करने की ढाल है।`,
      Math.abs(macro.score - bio.score) < 12
        ? `Your chart promise (${macro.score}%) and physical/palm vitality (${bio.score}%) are closely synchronized—a strong foundation for sustained execution.`
        : macro.score > bio.score
          ? `External opportunities (${macro.score}%) are abundant, but biological stamina (${bio.score}% · ${ayurJyotish.dominantDoshaHi}) could bottleneck execution if sleep and digestion are neglected.`
          : `Your constitutional resilience (${bio.score}%) exceeds current transit ease (${macro.score}%), giving you steady endurance to outlast delays.`,
      'प्राथमिकता नियम: अवसर का पूरा लाभ तभी मिलता है जब जैविक ऊर्जा (आयुर्ज्योतिष) दशा के साथ कदम मिलाए।',
      'Priority Rule: Destiny opportunities only convert fully when physical stamina (Ayur-Jyotish) matches external demand.',
      ayurJyotish.preventativeUpaayHi[0] ?? 'प्रातः सूर्योदय के साथ १० मिनट प्राणायाम व सात्त्विक जल ग्रहण करें।',
      `Balance your ${ayurJyotish.dominantDoshaHi} constitution with morning copper-water hydration, sunlight, and 10 minutes of gentle Pranayama.`
    ),
  ];

  // Sort conflicts/tensions first
  const order = { conflict: 0, tension: 1, harmony: 2 };
  resolutions.sort((a, b) => order[a.severity] - order[b.severity]);

  const summaryHi =
    maxSpread >= 22
      ? `५ भविष्य परतों के बीच ${maxSpread} अंक का अंतर (विरोधाभास) पाया गया है—नीचे स्पष्ट किया गया है कि अलग-अलग रिपोर्ट भिन्न संकेत क्यों दे रही हैं और पहले किसे साधना है।`
      : maxSpread >= 12
        ? `सभी ५ परतों में मध्यम संतुलन (${maxSpread} अंक का अंतर) है—नीचे दिए सेतु उपायों से सभी शास्त्र एक लय में आ जाएँगे।`
        : `उत्कृष्ट सामंजस्य: आपकी सभी ५ प्रमुख भविष्य परतें ${maxSpread} अंक के भीतर एक ही सकारात्मक दिशा में संरेखित हैं।`;

  const summaryEn =
    maxSpread >= 22
      ? `A ${maxSpread}-point spread was detected across your 5 predictive layers—below is the exact explanation of why reports differ and which layer governs your next step.`
      : maxSpread >= 12
        ? `Moderate alignment (${maxSpread}-point spread) across all 5 predictive layers—use the bridge remedies below to lock them into unison.`
        : `High cross-system harmony: all 5 predictive layers align within ${maxSpread} points, signaling minimal internal friction.`;

  return {
    layers,
    coherenceScore,
    maxSpread,
    coherenceFormula,
    summaryHi,
    summaryEn,
    resolutions,
  };
}

// ============================================================================
// 3. 12-MONTH MULTI-STREAM CONVERGENCE TIMELINE
// ============================================================================

export type ConvergenceTier = 'triple_golden' | 'dual_support' | 'balanced' | 'dual_caution';

export interface TripleConvergenceMonth {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  monthIndex: number;
  isoMonth: string;
  labelHi: string;
  labelEn: string;
  shortLabelHi: string;
  shortLabelEn: string;
  parashariPoint: MonthlyOpportunityPoint;
  parashariScore: number;
  personalMonthNum: number;
  numerologyScore: number;
  numerologyThemeHi: string;
  numerologyThemeEn: string;
  lalKitabScore: number;
  lalKitabRunningAge: number;
  isBirthdayTurnover: boolean;
  lalKitabNoteHi: string;
  lalKitabNoteEn: string;
  convergenceScore: number;
  alignedPositiveCount: number;
  cautionStreamsCount: number;
  convergenceTier: ConvergenceTier;
  tierLabelHi: string;
  tierLabelEn: string;
  formulaStr: string;
  reasoningHi: string;
  reasoningEn: string;
}

const PERSONAL_MONTH_THEMES: Record<number, { hi: string; en: string }> = {
  1: { hi: 'नई शुरुआत, नेतृत्व व स्वतंत्र निर्णय', en: 'Fresh Starts, Leadership & Initiative' },
  2: { hi: 'साझेदारी, संवाद व भावनात्मक संतुलन', en: 'Partnerships, Tact & Cooperation' },
  3: { hi: 'विस्तार, सृजन, शिक्षा व सामाजिक लाभ', en: 'Expansion, Creativity & Social Gains' },
  4: { hi: 'नींव निर्माण, अनुशासन व संपत्ति व्यवस्था', en: 'Structure, Systems & Solid Foundations' },
  5: { hi: 'परिवर्तन, यात्रा, व्यापार व त्वरित अवसर', en: 'Change, Travel, Trade & Agility' },
  6: { hi: 'परिवार, गृह-सुख, विवाह व वित्तीय स्थिरता', en: 'Family, Comfort, Marriage & Stability' },
  7: { hi: 'गहन शोध, आध्यात्मिक स्पष्टता व समीक्षा', en: 'Deep Research, Strategy & Inner Clarity' },
  8: { hi: 'कर्मफल, पदोन्नति, बड़ा धन व अधिकार', en: 'Authority, Promotions & Material Harvest' },
  9: { hi: 'पूर्णता, ऋण मुक्ति व पुराने अध्यायों का समापन', en: 'Completion, Closure & Debt Release' },
};

const FRIENDLY_NUMBERS: Record<number, number[]> = {
  1: [1, 2, 3, 5, 9],
  2: [1, 2, 3, 5, 6],
  3: [1, 2, 3, 6, 9],
  4: [1, 4, 5, 6, 8],
  5: [1, 3, 5, 6, 8],
  6: [2, 3, 5, 6, 8, 9],
  7: [2, 5, 6, 7, 9],
  8: [3, 4, 5, 6, 8],
  9: [1, 2, 3, 6, 9],
};

function buildTripleConvergence12MonthTimelineCore(params: {
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  birthDateStr: string;
  birthTimeStr: string;
  birthCity: CityLocation;
  startDate: Date;
  numerology: NumerologyReport;
  lalKitabSuite: LalKitabDeepSuiteReport;
}): TripleConvergenceMonth[] {
  const {
    kundali,
    ashtakavargaReport,
    birthDateStr,
    birthTimeStr,
    birthCity,
    startDate,
    numerology,
    lalKitabSuite,
  } = params;

  const base12 = build12MonthOpportunityRoadmap({
    kundali,
    ashtakavargaReport,
    birthDateStr,
    birthTimeStr,
    birthCity,
    startDate,
  });

  const bParts = birthDateStr.split('-').map(Number);
  const birthMonth = bParts[1] || 1;
  const birthDay = bParts[2] || 1;

  const nekHouses = new Set(
    lalKitabSuite.baseReport.goodPlanets.map((p) => p.planet.house)
  );
  const badHouses = new Set(
    lalKitabSuite.baseReport.challengingPlanets.map((p) => p.planet.house)
  );

  return base12.map((pt, idx) => {
    const sampleDate = new Date(startDate.getFullYear(), startDate.getMonth() + idx, 15, 12, 0, 0);
    const y = sampleDate.getFullYear();
    const m = sampleDate.getMonth() + 1; // 1..12

    // Stream 2: Numerology Personal Month
    const personalYear = reduceToSingleDigit(birthDay + birthMonth + y);
    const personalMonthNum = reduceToSingleDigit(personalYear + m);
    const mulankFriendly = (FRIENDLY_NUMBERS[numerology.mulank] ?? []).includes(personalMonthNum);
    const bhagyankFriendly = (FRIENDLY_NUMBERS[numerology.bhagyank] ?? []).includes(personalMonthNum);
    const numerologyScore = clamp(
      56 + (mulankFriendly ? 18 : -4) + (bhagyankFriendly ? 14 : -2),
      44,
      92
    );
    const numTheme = PERSONAL_MONTH_THEMES[personalMonthNum] ?? PERSONAL_MONTH_THEMES[1];

    // Stream 3: Lal Kitab Solar House Activation + Varshaphal Birthday Turnover
    const isBirthdayTurnover = m === birthMonth;
    const monthsPastBirth = m >= birthMonth ? 0 : -1;
    const lkAgeAtMonth = Math.max(1, y - (bParts[0] || 1995) + 1 + monthsPastBirth);
    const sunHouse = pt.sunHouseFromLagna;
    const sunHitsNek = nekHouses.has(sunHouse);
    const sunHitsBad = badHouses.has(sunHouse);
    const lalKitabScore = clamp(
      Math.round(lalKitabSuite.nekScorePct * 0.72) +
        (sunHitsNek ? 20 : 8) -
        (sunHitsBad ? 14 : 0) +
        (isBirthdayTurnover ? 6 : 0),
      42,
      93
    );

    const lalKitabNoteHi = isBirthdayTurnover
      ? `जन्म-माह वर्षफल परिवर्तन (आयु ${lkAgeAtMonth}): नया लाल किताब वार्षिक चार्ट सक्रिय—नए संकल्पों व दान-नियम समीक्षा का महत्वपूर्ण माह।`
      : sunHitsNek
        ? `सूर्य गोचर आपके लाल किताब नेक भाव ${sunHouse} को जाग्रत कर रहा है—अटके कार्य सहजता से पूरे होंगे।`
        : sunHitsBad
          ? `सूर्य भाव ${sunHouse} (सुधार-योग्य लाल किताब भाव) को सक्रिय कर रहा है—घरेलू शांति व खर्च-नियंत्रण रखें।`
          : `लाल किताब वर्षफल आयु ${lkAgeAtMonth} में भाव ${sunHouse} संतुलित प्रवाह में है।`;

    const lalKitabNoteEn = isBirthdayTurnover
      ? `Birthday Varshaphal Turnover (Age ${lkAgeAtMonth}): Your annual Lal Kitab house rotation shifts this month—prime time to review annual remedies.`
      : sunHitsNek
        ? `Transit Sun illuminates your Lal Kitab Nek House ${sunHouse}, effortlessly accelerating stalled goals.`
        : sunHitsBad
          ? `Transit Sun activates challenging Lal Kitab House ${sunHouse}—keep household peace and watch impulsive spending.`
          : `Steady Lal Kitab balance for House ${sunHouse} under running age ${lkAgeAtMonth}.`;

    const convergenceScore = clamp(
      Math.round(pt.score * 0.48 + numerologyScore * 0.26 + lalKitabScore * 0.26),
      35,
      94
    );

    const streams = [pt.score, numerologyScore, lalKitabScore];
    const alignedPositiveCount = streams.filter((s) => s >= 68).length;
    const cautionStreamsCount = streams.filter((s) => s < 56).length;

    const convergenceTier: ConvergenceTier =
      alignedPositiveCount === 3 || (convergenceScore >= 75 && alignedPositiveCount >= 2)
        ? 'triple_golden'
        : alignedPositiveCount >= 2
          ? 'dual_support'
          : cautionStreamsCount >= 2 || convergenceScore < 55
            ? 'dual_caution'
            : 'balanced';

    const tierLabelHi =
      convergenceTier === 'triple_golden'
        ? 'त्रि-अभिसरण स्वर्ण माह'
        : convergenceTier === 'dual_support'
          ? 'द्वि-शास्त्र शुभ माह'
          : convergenceTier === 'balanced'
            ? 'संतुलित प्रगति माह'
            : 'द्वि-सावधानी माह';

    const tierLabelEn =
      convergenceTier === 'triple_golden'
        ? 'Triple Convergence Gold'
        : convergenceTier === 'dual_support'
          ? 'Dual-Stream Support'
          : convergenceTier === 'balanced'
            ? 'Balanced Progress'
            : 'Dual Caution Window';

    const formulaStr = `Parashari(${pt.score}×.48) + Num(${numerologyScore}×.26) + LalKitab(${lalKitabScore}×.26) = ${convergenceScore}%`;

    const reasoningHi = `${pt.labelHi} में ३ में से ${alignedPositiveCount} धाराएँ प्रबल शुभ हैं: पाराशरी (${pt.mahaHi}-${pt.antarHi}, गुरु चन्द्र से ${pt.jupiterHouseFromMoon}वें भाव = ${pt.score}%), पर्सनल मंथ अंक ${personalMonthNum} (${numTheme.hi} = ${numerologyScore}%), और लाल किताब सूर्य-भाव ${sunHouse} (${lalKitabScore}%)।`;
    const reasoningEn = `In ${pt.labelEn}, ${alignedPositiveCount} of 3 streams align positively: Parashari (${pt.mahaEn}–${pt.antarEn}, Jupiter H${pt.jupiterHouseFromMoon} from Moon = ${pt.score}%), Personal Month ${personalMonthNum} (${numTheme.en} = ${numerologyScore}%), and Lal Kitab House ${sunHouse} activation (${lalKitabScore}%).`;

    return {
      monthIndex: idx,
      isoMonth: pt.isoMonth,
      labelHi: pt.labelHi,
      labelEn: pt.labelEn,
      shortLabelHi: pt.shortLabelHi,
      shortLabelEn: pt.shortLabelEn,
      parashariPoint: pt,
      parashariScore: pt.score,
      personalMonthNum,
      numerologyScore,
      numerologyThemeHi: numTheme.hi,
      numerologyThemeEn: numTheme.en,
      lalKitabScore,
      lalKitabRunningAge: lkAgeAtMonth,
      isBirthdayTurnover,
      lalKitabNoteHi,
      lalKitabNoteEn,
      convergenceScore,
      alignedPositiveCount,
      cautionStreamsCount,
      convergenceTier,
      tierLabelHi,
      tierLabelEn,
      formulaStr,
      reasoningHi,
      reasoningEn,
    };
  });
}

// ============================================================================
// 4. KARMIC DEBT & SOUL CONTRACT AUDITOR
// ============================================================================

export interface KarmicAuditReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  karmicClarityScore: number;
  formulaStr: string;
  activeRinCount: number;
  totalRinCount: number;
  atmakarakaHi: string;
  atmakarakaEn: string;
  gnatikarakaHi: string;
  gnatikarakaEn: string;
  darakarakaHi: string;
  darakarakaEn: string;
  ishtaDevataHi: string;
  karakamshaRashiHi: string;
  rahuHouse: number;
  ketuHouse: number;
  nadiAxisLessonHi: string;
  nadiAxisLessonEn: string;
  recurringCyclePatternHi: string;
  recurringCyclePatternEn: string;
  palmKarmicLinkHi: string;
  palmKarmicLinkEn: string;
  activeRins: LalKitabDeepSuiteReport['extendedRins'];
  clearRins: LalKitabDeepSuiteReport['extendedRins'];
  clearanceProtocol43Day: {
    titleHi: string;
    titleEn: string;
    stepHi: string;
    stepEn: string;
    whyHi: string;
    whyEn: string;
  }[];
}

const RAHU_KETU_AXIS_LESSONS: Record<number, { hi: string; en: string }> = {
  1: {
    hi: 'राहु प्रथम व केतु सप्तम भाव में: आत्म-विकास और जीवनसाथी/साझेदारी के बीच अहं छोड़ कर संतुलन साधना आपका प्रमुख पूर्वजन्म अनुबंध है।',
    en: 'Rahu H1 / Ketu H7: Balancing personal identity with patient partnership without ego friction is your central soul contract.',
  },
  2: {
    hi: 'राहु द्वितीय व केतु अष्टम भाव में: पारिवारिक संपत्ति, वाणी की मधुरता और अचानक परिवर्तन में स्थिरता सीखना मुख्य कर्म-पाठ है।',
    en: 'Rahu H2 / Ketu H8: Mastering speech, steady family savings, and calm composure during sudden transitions is your core lesson.',
  },
  3: {
    hi: 'राहु तृतीय व केतु नवम भाव में: स्वयं के पराक्रम, संवाद-कौशल और व्यावहारिक साहस से भाग्य रचना आपका कर्म-अनुबंध है।',
    en: 'Rahu H3 / Ketu H9: Building destiny through bold personal initiative, communication, and self-reliance rather than waiting passively.',
  },
  4: {
    hi: 'राहु चतुर्थ व केतु दशम भाव में: बाहरी पद-प्रतिष्ठा की दौड़ के बीच घर, माता और मन की शांति को प्राथमिकता देना मुख्य कर्म-पाठ है।',
    en: 'Rahu H4 / Ketu H10: Anchoring emotional peace, home warmth, and maternal blessings alongside career ambitions.',
  },
  5: {
    hi: 'राहु पंचम व केतु एकादश भाव में: सृजनात्मक बुद्धि, संतान-संस्कार और सट्टेबाजी के बजाय प्रामाणिक विद्या से उन्नति आपका अनुबंध है।',
    en: 'Rahu H5 / Ketu H11: Channeling sharp intellect into authentic creativity, ethical mentorship, and disciplined long-term investing.',
  },
  6: {
    hi: 'राहु षष्ठ व केतु द्वादश भाव में: सेवा, स्वास्थ्य अनुशासन, शत्रु/ऋण विजय और व्यावहारिक समस्या-समाधान से आध्यात्मिक शुद्धि होती है।',
    en: 'Rahu H6 / Ketu H12: Transforming daily service, debt discipline, and health routines into tangible spiritual mastery.',
  },
};

function auditKarmicDebtsAndSoulContractCore(params: {
  kundali: KundaliData;
  lalKitabSuite: LalKitabDeepSuiteReport;
  jaiminiReport: JaiminiReport;
  hastarekha: HastarekhaReport;
}): KarmicAuditReport {
  const { kundali, lalKitabSuite, jaiminiReport, hastarekha } = params;

  const activeRins = lalKitabSuite.extendedRins.filter((r) => r.present);
  const clearRins = lalKitabSuite.extendedRins.filter((r) => !r.present);

  const ak = jaiminiReport.charaKarakas[0];
  const gk = jaiminiReport.charaKarakas[5];
  const dk = jaiminiReport.charaKarakas[6];

  const rahuHouse = getPlanet(kundali, 'rahu')?.house ?? 1;
  const ketuHouse = getPlanet(kundali, 'ketu')?.house ?? 7;
  const axisKey = rahuHouse <= 6 ? rahuHouse : rahuHouse - 6;
  const axisLesson = RAHU_KETU_AXIS_LESSONS[axisKey] ?? RAHU_KETU_AXIS_LESSONS[1];

  const karmicClarityScore = clamp(
    Math.round(92 - activeRins.length * 9 + (hastarekha.verdict.goodPct - 70) * 0.25),
    38,
    96
  );
  const formulaStr = `92 - ActiveRins(${activeRins.length}×9) + PalmAdj(${Math.round((hastarekha.verdict.goodPct - 70) * 0.25)}) = ${karmicClarityScore}%`;

  const recurringCyclePatternHi = `जैमिनी ज्ञातिकारक (${gk ? `${gk.planetHi} · ${gk.signNameHi}` : 'शनि'}) और लाल किताब ३५-वर्षीय ${lalKitabSuite.activeCycle35.planetHi} चक्र के कारण हर ३–४ वर्ष में ${activeRins[0] ? `"${activeRins[0].nameHi}" से जुड़ी परीक्षा` : 'आत्म-विकास व धैर्य की परीक्षा'} दोहराई जाती है। जब तक मूल कर्मिक कारण शांत नहीं होता, वही परिस्थिति नए रूप में सामने आती है।`;
  const recurringCyclePatternEn = `Driven by Jaimini Gnatikaraka (${gk ? PLANET_EN[gk.planetKey] : 'Saturn'}) and Lal Kitab’s 35-Year ${lalKitabSuite.activeCycle35.planetEn} Cycle, recurring 3–4 year tests often surface around ${activeRins[0] ? activeRins[0].nameEn : 'patience and self-mastery'}. Addressing the root karmic pattern breaks the loop permanently.`;

  const palmScoreAvg = hastarekha.verdict.goodPct;
  const palmKarmicLinkHi = `हस्तरेखा संश्लेषण (${palmScoreAvg}%) पुष्टि करता है कि ${palmScoreAvg >= 78 ? 'आपकी भाग्य व मस्तिष्क रेखा में कर्मिक भार सहने और उसे अनुभव में बदलने की श्रेष्ठ क्षमता है।' : 'अतिरिक्त मानसिक तनाव व अनिर्णय से बचने हेतु नियमित प्राणायाम व दान-नियम आवश्यक है।'}`;
  const palmKarmicLinkEn = `Palmistry synthesis (${palmScoreAvg}%) confirms ${palmScoreAvg >= 78 ? 'strong constitutional capacity to transmute karmic tests into wisdom and stability.' : 'heightened nervous load—grounding breathwork and simple household seva are strongly advised.'}`;

  const clearanceProtocol43Day = [
    {
      titleHi: activeRins[0] ? `प्राथमिक ऋण मुक्ति: ${activeRins[0].nameHi}` : 'पितृ व कुल-आशीर्वाद शुद्धि',
      titleEn: activeRins[0] ? `Primary Clearance: ${activeRins[0].nameEn}` : 'Ancestral & Family Harmony',
      stepHi: activeRins[0]?.remedyHi ?? 'प्रतिदिन प्रातः घर के बुजुर्गों का चरण-स्पर्श करें और पक्षियों को स्वच्छ जल व दाना दें।',
      stepEn: activeRins[0]?.remedyEn ?? 'Offer daily gratitude to elders and leave fresh water and grains for birds every morning.',
      whyHi: activeRins[0]
        ? `तर्क: ${activeRins[0].triggerHi} — ४३ दिन लगातार दिन के समय यह सात्त्विक क्रिया करने से लाल किताब का कर्मिक अवरोध शांत होता है।`
        : 'तर्क: सक्रिय ऋण कम होने के कारण यह सरल नित्य सेवा भाग्य की सुरक्षा ढाल बनाए रखती है।',
      whyEn: activeRins[0]
        ? `Why: ${activeRins[0].triggerEn} — 43 consecutive daytime repetitions neutralize this specific Lal Kitab karmic debt.`
        : 'Why: With minimal active debts, daily gratitude preserves long-term protective grace.',
    },
    {
      titleHi: `जैमिनी इष्ट देव व आत्मकारक (${ak?.planetHi ?? 'सूर्य'}) साधना`,
      titleEn: `Jaimini Ishta Devata & Atmakaraka (${ak ? PLANET_EN[ak.planetKey] : 'Sun'}) Alignment`,
      stepHi: `प्रातः ५ मिनट ${jaiminiReport.ishtaDevataHi} का शांत स्मरण या मानस-जप करें और एक सात्त्विक संकल्प लें।`,
      stepEn: `Dedicate 5 quiet minutes each morning to remembering your Jaimini Ishta Devata (${jaiminiReport.ishtaDevataHi}) before checking screens.`,
      whyHi: `तर्क: महर्षि जैमिनी सूत्र अनुसार आत्मकारक ${ak?.planetHi ?? 'ग्रह'} (${ak?.degreeInSign.toFixed(1) ?? '0'}°) आत्मा के सर्वोच्च उद्देश्य को संचालित करता है; इष्ट स्मरण से भटकाव मिटता है।`,
      whyEn: `Why: Per Jaimini Sutram, your Atmakaraka ${ak ? PLANET_EN[ak.planetKey] : 'planet'} (${ak?.degreeInSign.toFixed(1) ?? '0'}°) steers soul evolution; honoring your Ishta Devata removes chronic confusion.`,
    },
    {
      titleHi: `राहु (भाव ${rahuHouse}) – केतु (भाव ${ketuHouse}) नाड़ी संतुलन`,
      titleEn: `Rahu (H${rahuHouse}) – Ketu (H${ketuHouse}) Nadi Grounding`,
      stepHi: 'सप्ताह में एक बार किसी आवारा कुत्ते या गोवंश को भोजन दें तथा घर के प्रवेश द्वार व शौचालय को पूर्णतः स्वच्छ रखें।',
      stepEn: 'Feed stray dogs or cows once weekly and keep your home entrance and restrooms spotless and odor-free.',
      whyHi: 'तर्क: केतु की करुणा-सेवा और राहु के स्वच्छता-नियम से अचानक आने वाले भ्रम, अनपेक्षित खर्च व मानसिक उद्वेग शांत होते हैं।',
      whyEn: 'Why: Animal compassion pacifies Ketu while cleanliness grounds Rahu, preventing sudden illusions and unexpected leaks.',
    },
  ];

  return {
    karmicClarityScore,
    formulaStr,
    activeRinCount: activeRins.length,
    totalRinCount: lalKitabSuite.extendedRins.length,
    atmakarakaHi: ak ? `${ak.planetHi} (${ak.signNameHi}, ${ak.degreeInSign.toFixed(1)}°)` : 'सूर्य',
    atmakarakaEn: ak ? `${PLANET_EN[ak.planetKey]} (${ak.degreeInSign.toFixed(1)}°)` : 'Sun',
    gnatikarakaHi: gk ? `${gk.planetHi} (${gk.signNameHi})` : 'शनि',
    gnatikarakaEn: gk ? PLANET_EN[gk.planetKey] : 'Saturn',
    darakarakaHi: dk ? `${dk.planetHi} (${dk.signNameHi})` : 'शुक्र',
    darakarakaEn: dk ? PLANET_EN[dk.planetKey] : 'Venus',
    ishtaDevataHi: jaiminiReport.ishtaDevataHi,
    karakamshaRashiHi: jaiminiReport.karakamshaRashiHi,
    rahuHouse,
    ketuHouse,
    nadiAxisLessonHi: axisLesson.hi,
    nadiAxisLessonEn: axisLesson.en,
    recurringCyclePatternHi,
    recurringCyclePatternEn,
    palmKarmicLinkHi,
    palmKarmicLinkEn,
    activeRins,
    clearRins,
    clearanceProtocol43Day,
  };
}

// ============================================================================
// 5. LIVE 24-HOUR TRI-CLOCK PILOT (PAKSHI + HORA + SWARA)
// ============================================================================

export interface TriClockYamaEntry {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  slot: PakshiYamaSlot;
  swaraSide: 'left' | 'right';
  swaraLabelHi: string;
  swaraLabelEn: string;
  pakshiScore: number;
  horaScore: number;
  swaraScore: number;
  triClockScore: number;
  verdictTier: 'triple_green' | 'steady' | 'pause';
  verdictLabelHi: string;
  verdictLabelEn: string;
  formulaStr: string;
  reasoningHi: string;
  reasoningEn: string;
  bestUseHi: string;
  bestUseEn: string;
  avoidHi: string;
  avoidEn: string;
}

export interface LiveTriClockPilotReport {
  userBirdHi: string;
  userBirdEn: string;
  userBirdElementHi: string;
  userBirdElementEn: string;
  currentEntry: TriClockYamaEntry;
  nextPeakEntry: TriClockYamaEntry | null;
  peakCountToday: number;
  slots: TriClockYamaEntry[];
}

function scoreHoraPlanet(horaPlanetHi: string): { score: number; nature: 'benefic' | 'dynamic' | 'slow' } {
  if (
    horaPlanetHi.includes('गुरु') ||
    horaPlanetHi.includes('बृहस्पति') ||
    horaPlanetHi.includes('शुक्र') ||
    horaPlanetHi.includes('बुध') ||
    horaPlanetHi.includes('चन्द्र')
  ) {
    return { score: 88, nature: 'benefic' };
  }
  if (horaPlanetHi.includes('सूर्य') || horaPlanetHi.includes('मंगल')) {
    return { score: 74, nature: 'dynamic' };
  }
  return { score: 56, nature: 'slow' };
}

function buildLiveTriClockPilotCore(params: {
  pakshiSchedule: PanchapakshiSchedule;
  sunriseMinutes: number;
}): LiveTriClockPilotReport {
  const { pakshiSchedule, sunriseMinutes } = params;

  const entries: TriClockYamaEntry[] = pakshiSchedule.slots.map((slot) => {
    const midMin = (slot.startMinutes + slot.endMinutes) / 2;
    const hoursSinceSunrise = Math.floor(Math.max(0, midMin - sunriseMinutes) / 60);
    // Classical Swara alternates hourly from sunrise; Shukla favours Left first, Krishna favours Right first
    const swaraSide: 'left' | 'right' =
      (hoursSinceSunrise + (pakshiSchedule.isTodayShukla ? 0 : 1)) % 2 === 0
        ? 'left'
        : 'right';

    const swaraLabelHi = swaraSide === 'left' ? 'इड़ा (बायाँ / चन्द्र स्वर)' : 'पिंगला (दायाँ / सूर्य स्वर)';
    const swaraLabelEn = swaraSide === 'left' ? 'Ida (Left / Lunar Breath)' : 'Pingala (Right / Solar Breath)';

    const pakshiScore = slot.activity.strengthPct;
    const horaEval = scoreHoraPlanet(slot.horaPlanetHi);
    const horaScore = horaEval.score;

    // Swara-Hora polarity synergy: Ida harmonizes with Benefic/Lunar Horas; Pingala harmonizes with Dynamic/Solar Horas
    const swaraHarmony =
      (swaraSide === 'left' && horaEval.nature === 'benefic') ||
      (swaraSide === 'right' && horaEval.nature === 'dynamic');
    const swaraScore = swaraHarmony ? 88 : horaEval.nature === 'slow' ? 62 : 74;

    const triClockScore = clamp(
      Math.round(pakshiScore * 0.5 + horaScore * 0.25 + swaraScore * 0.25),
      20,
      96
    );

    const verdictTier: TriClockYamaEntry['verdictTier'] =
      triClockScore >= 76 && pakshiScore >= 80
        ? 'triple_green'
        : triClockScore >= 52
          ? 'steady'
          : 'pause';

    const verdictLabelHi =
      verdictTier === 'triple_green'
        ? 'त्रि-घड़ी स्वर्ण काल (कार्य करें)'
        : verdictTier === 'steady'
          ? 'संतुलित याम (नियमित कार्य)'
          : 'विश्राम व संयम याम (बड़ा जोखिम टालें)';

    const verdictLabelEn =
      verdictTier === 'triple_green'
        ? 'Triple-Green Peak (Execute)'
        : verdictTier === 'steady'
          ? 'Steady Window (Routine)'
          : 'Restraint Window (Postpone High Stakes)';

    const formulaStr = `Pakshi(${pakshiScore}×.50) + Hora(${horaScore}×.25) + Swara(${swaraScore}×.25) = ${triClockScore}%`;

    const reasoningHi = `आपका पक्षी ${pakshiSchedule.userBird.nameHi} "${slot.activity.nameHi}" (${pakshiScore}%) में है, होरा स्वामी ${slot.horaPlanetHi} (${horaScore}%) है और ${swaraLabelHi} (${swaraScore}%) सक्रिय है। ${verdictTier === 'triple_green' ? 'तीनों घड़ियाँ एक साथ अनुकूल होने से कठिन व महत्वपूर्ण कार्य तुरंत सिद्ध होंगे।' : verdictTier === 'steady' ? 'ऊर्जा मध्यम है—दैनिक संवाद, समीक्षा और नियमित कार्य बिना तनाव पूरे होंगे।' : 'पक्षी बल न्यून होने से बड़े निर्णय, विवाद या वित्तीय हस्ताक्षर अगले स्वर्ण याम तक टालें।'}`;
    const reasoningEn = `Your birth bird ${pakshiSchedule.userBird.nameEn} is in "${slot.activity.nameEn}" (${pakshiScore}%), paired with ${slot.horaPlanetHi} Hora (${horaScore}%) and ${swaraLabelEn} (${swaraScore}%). ${verdictTier === 'triple_green' ? 'All three clocks align—ideal for pivotal calls, negotiations, and signing.' : verdictTier === 'steady' ? 'Moderate momentum—well suited for steady execution and follow-ups.' : 'Low bird drive—defer high-stakes commitments or tough arguments until the next Peak slot.'}`;

    const bestUseHi =
      verdictTier === 'triple_green'
        ? `${slot.activity.bestForHi} · ${swaraSide === 'left' ? 'स्थायी सौदे, अनुबंध व सौम्य संवाद' : 'निर्णायक पहल, कठिन कार्य व नेतृत्व'}`
        : slot.activity.bestForHi;

    const bestUseEn =
      verdictTier === 'triple_green'
        ? `${slot.activity.bestForEn} · ${swaraSide === 'left' ? 'Long-term agreements & calm diplomacy' : 'Decisive pitches & bold action'}`
        : slot.activity.bestForEn;

    const avoidHi =
      verdictTier === 'pause'
        ? 'नए कर्ज, महत्वपूर्ण हस्ताक्षर, क्रोधपूर्ण बहस या जोखिम भरा निवेश इस याम में न करें।'
        : swaraSide === 'left'
          ? 'अत्यधिक आक्रामक बहस या जल्दबाज़ी के टकराव से बचें।'
          : 'भावनात्मक या अति-संवेदनशील पारिवारिक विवाद सुलझाने से बचें।';

    const avoidEn =
      verdictTier === 'pause'
        ? 'Avoid signing binding deals, taking loans, or entering heated debates during this Yama.'
        : swaraSide === 'left'
          ? 'Avoid aggressive confrontations or impulsive haste.'
          : 'Avoid overly delicate emotional disputes while solar drive runs hot.';

    return {
      slot,
      swaraSide,
      swaraLabelHi,
      swaraLabelEn,
      pakshiScore,
      horaScore,
      swaraScore,
      triClockScore,
      verdictTier,
      verdictLabelHi,
      verdictLabelEn,
      formulaStr,
      reasoningHi,
      reasoningEn,
      bestUseHi,
      bestUseEn,
      avoidHi,
      avoidEn,
    };
  });

  const currentIdx = Math.max(
    0,
    entries.findIndex((e) => e.slot.isCurrent)
  );
  const currentEntry = entries[currentIdx] ?? entries[0];

  // Find next upcoming peak slot after current
  let nextPeakEntry: TriClockYamaEntry | null = null;
  for (let offset = 1; offset <= entries.length; offset++) {
    const cand = entries[(currentIdx + offset) % entries.length];
    if (cand.verdictTier === 'triple_green') {
      nextPeakEntry = cand;
      break;
    }
  }
  if (!nextPeakEntry) {
    nextPeakEntry = [...entries].sort((a, b) => b.triClockScore - a.triClockScore)[0] ?? null;
  }

  return {
    userBirdHi: pakshiSchedule.userBird.nameHi,
    userBirdEn: pakshiSchedule.userBird.nameEn,
    userBirdElementHi: pakshiSchedule.userBird.elementHi,
    userBirdElementEn: pakshiSchedule.userBird.elementEn,
    currentEntry,
    nextPeakEntry,
    peakCountToday: entries.filter((e) => e.verdictTier === 'triple_green').length,
    slots: entries,
  };
}

// ============================================================================
// 6. 8 EVERYDAY CRISIS QUICK-RESOLUTION ENGINE
// ============================================================================

export type CrisisId =
  | 'money-drain'
  | 'career-stall'
  | 'domestic-friction'
  | 'child-focus'
  | 'health-sluggish'
  | 'legal-property'
  | 'mental-anxiety'
  | 'nazar-pressure';

export interface CrisisRemedyItem {
  titleHi: string;
  titleEn: string;
  actionHi: string;
  actionEn: string;
  whyItWorksHi: string;
  whyItWorksEn: string;
}

export interface CrisisResolutionReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: CrisisId;
  icon: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  housesAudited: number[];
  karakasAudited: PlanetKey[];
  resilienceScore: number; // higher = protected, lower = active vulnerability requiring remedy
  priorityLevel: 'priority' | 'moderate' | 'protected';
  priorityLabelHi: string;
  priorityLabelEn: string;
  formulaStr: string;
  rootCauseHi: string;
  rootCauseEn: string;
  multiEngineAudit: {
    parashariHi: string;
    parashariEn: string;
    lalKitabHi: string;
    lalKitabEn: string;
    kpHi: string;
    kpEn: string;
    ayurHi: string;
    ayurEn: string;
  };
  remedies: CrisisRemedyItem[];
}

interface CrisisSpec {
  id: CrisisId;
  icon: string;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  houses: number[];
  karakas: PlanetKey[];
  remedies: CrisisRemedyItem[];
}

const CRISIS_SPECS: CrisisSpec[] = [
  {
    id: 'money-drain',
    icon: 'account_balance_wallet',
    titleHi: 'अचानक धन-हानि या कर्ज का दबाव',
    titleEn: 'Sudden Financial Outflow / Debt Stress',
    subtitleHi: 'भाव २, ११, १२ · गुरु, शुक्र व राहु परीक्षण',
    subtitleEn: 'Houses 2, 11, 12 · Jupiter, Venus & Rahu Audit',
    houses: [2, 11, 12],
    karakas: ['jupiter', 'venus', 'rahu'],
    remedies: [
      {
        titleHi: 'लाल किताब रसोई व धन-स्थिरता नियम',
        titleEn: 'Lal Kitab Kitchen & Cashflow Grounding',
        actionHi: 'रसोईघर में बैठकर भोजन करें और गुरुवार को केसर या हल्दी का तिलक नाभि व माथे पर लगाएँ।',
        actionEn: 'Eat at least one calm meal inside the kitchen area and apply a mild saffron/turmeric tilak on Thursdays.',
        whyItWorksHi: 'राहु का अनियंत्रित व्यय अग्नि (मंगल/रसोई) और गुरु की शुद्धता से शांत होता है—अनावश्यक रिसाव तुरंत रुकता है।',
        whyItWorksEn: 'Kitchen warmth (Mars) paired with turmeric (Jupiter) cools Rahu’s erratic expenditure leaks.',
      },
      {
        titleHi: 'द्वितीय भाव वाणी व बचत संकल्प',
        titleEn: '2nd-House Speech & Automated Reserve',
        actionHi: 'शुक्रवार को सफेद चावल या दूध का विनम्र दान करें और आय आते ही १०% अलग खाते में सुरक्षित रखें।',
        actionEn: 'Offer white rice or milk humbly on Fridays and ring-fence 10% of incoming cash before spending.',
        whyItWorksHi: 'शुक्र की तृप्ति और अनुशासित संचय द्वितीय भाव (धन-कोष) के सर्वाष्टकवर्ग बल को सक्रिय करता है।',
        whyItWorksEn: 'Honoring Venus stabilizes liquidity while disciplined ring-fencing reinforces 2nd-house wealth retention.',
      },
      {
        titleHi: 'कर्ज-मुक्ति मंगलवार स्तोत्र',
        titleEn: 'Tuesday Debt-Release Recitation',
        actionHi: 'मंगलवार को ऋणमोचक मंगल स्तोत्र या हनुमान चालीसा का पाठ करें और मंगलवार को नया कर्ज न लें।',
        actionEn: 'Recite Hanuman Chalisa on Tuesdays and avoid initiating new debt on Tuesdays.',
        whyItWorksHi: 'षष्ठ भाव के ऋण-कारक मंगल को शांत कर ब्याज व वित्तीय दबाव से बाहर निकलने का मार्ग खोलता है।',
        whyItWorksEn: 'Pacifies Mars (6th-house debt trigger) and clears mental panic around repayments.',
      },
    ],
  },
  {
    id: 'career-stall',
    icon: 'trending_flat',
    titleHi: 'करियर में ठहराव या नौकरी असुरक्षा',
    titleEn: 'Career Stagnation / Job Insecurity',
    subtitleHi: 'भाव १०, ६, ११ · शनि, सूर्य व बुध परीक्षण',
    subtitleEn: 'Houses 10, 6, 11 · Saturn, Sun & Mercury Audit',
    houses: [10, 6, 11],
    karakas: ['saturn', 'sun', 'mercury'],
    remedies: [
      {
        titleHi: 'प्रातः सूर्यार्घ्य व उत्तर-पूर्व डेस्क व्यवस्था',
        titleEn: 'Sunrise Arghya & Clean Workstation',
        actionHi: 'प्रातः तांबे के लोटे से सूर्य को जल दें और अपनी कार्य-मेज पर टूटी या बेकार वस्तुएँ न रखें।',
        actionEn: 'Offer sunrise water from a copper vessel and clear broken gadgets or clutter from your desk.',
        whyItWorksHi: 'सूर्य दशम भाव के अधिकार व पहचान का कारक है; स्वच्छ कार्यस्थल बुध व शनि के अवरोध दूर करता है।',
        whyItWorksEn: 'Sun drives 10th-house visibility and authority; decluttering immediately removes Saturn–Mercury stagnation.',
      },
      {
        titleHi: 'शनि कर्म-सेवा (लाल किताब व नंदी नाड़ी)',
        titleEn: 'Saturn Karma-Seva (Lal Kitab & Nadi)',
        actionHi: 'शनिवार को किसी मेहनतकश श्रमिक या सफाईकर्मी को आदरपूर्वक भोजन या चाय-जल भेंट करें।',
        actionEn: 'Respectfully offer tea, water, or a warm meal to a hardworking laborer or support staff member on Saturdays.',
        whyItWorksHi: 'शनि कर्म का न्यायाधीश है—अधीनस्थों व श्रमिकों के प्रति करुणा रुके हुए प्रमोशन और अवसर खोलती है।',
        whyItWorksEn: 'Saturn governs Karma; sincere respect for blue-collar workers directly unlocks delayed career recognition.',
      },
      {
        titleHi: 'बुध कौशल-संवाद जागरण',
        titleEn: 'Mercury Skill & Communication Sharpening',
        actionHi: 'बुधवार को पक्षियों को भिगोई हुई हरी मूँग डालें और अपने मुख्य कार्यों की साप्ताहिक लिखित समीक्षा करें।',
        actionEn: 'Feed soaked green moong lentils to birds on Wednesdays and document weekly wins clearly.',
        whyItWorksHi: 'बुध की स्पष्टता से साक्षात्कार, क्लाइंट संवाद और वरिष्ठों के सामने आपका प्रभाव दोगुना होता है।',
        whyItWorksEn: 'Strengthens Mercury for sharper interviews, negotiations, and executive visibility.',
      },
    ],
  },
  {
    id: 'domestic-friction',
    icon: 'heart_broken',
    titleHi: 'दांपत्य या पारिवारिक कलह व मनमुटाव',
    titleEn: 'Spouse / Domestic Friction',
    subtitleHi: 'भाव ७, ४, २ · शुक्र, मंगल व चन्द्र परीक्षण',
    subtitleEn: 'Houses 7, 4, 2 · Venus, Mars & Moon Audit',
    houses: [7, 4, 2],
    karakas: ['venus', 'mars', 'moon'],
    remedies: [
      {
        titleHi: 'संध्या घी दीपक व तुलसी-शांति',
        titleEn: 'Evening Ghee Lamp & Calm Home Ritual',
        actionHi: 'प्रतिदिन सूर्यास्त के समय घर के मंदिर या तुलसी के पास शुद्ध घी का दीपक जलाएँ।',
        actionEn: 'Light a pure ghee lamp near your home altar or Tulsi plant every dusk.',
        whyItWorksHi: 'सात्त्विक अग्नि घर के चतुर्थ व सप्तम भाव में जमा राहु-मंगल के तीखे उद्वेग को शांत करती है।',
        whyItWorksEn: 'Gentle sattvic light calms Mars/Rahu emotional heat accumulating in the 4th and 7th houses.',
      },
      {
        titleHi: 'चाँदी जल व चन्द्र-शुक्र सामंजस्य',
        titleEn: 'Silver Water & Lunar-Venus Cooling',
        actionHi: 'चाँदी के गिलास में जल पिएँ और शुक्रवार को जीवनसाथी या परिवार के साथ मधुर, स्क्रीन-मुक्त भोजन करें।',
        actionEn: 'Sip water from a silver tumbler and share one calm, phone-free meal together on Fridays.',
        whyItWorksHi: 'चन्द्र मन की शीतलता और शुक्र प्रेम का कारक है—यह अभ्यास कठोर वाणी को तुरंत कोमल बनाता है।',
        whyItWorksEn: 'Moon cools reactive emotions while Venus restores warmth and mutual appreciation.',
      },
      {
        titleHi: 'मंगल क्रोध-नियंत्रण श्वास',
        titleEn: 'Ida Breath Pause Before Responding',
        actionHi: 'तीखी बहस शुरू होते ही १० सेकंड रुकें और बाईं नासिका (इड़ा स्वर) से गहरी श्वास लेकर उत्तर दें।',
        actionEn: 'When tension rises, pause 10 seconds and take 3 slow breaths through the left nostril (Ida).',
        whyItWorksHi: 'इड़ा नाड़ी सीधे चंद्र-तत्त्व को सक्रिय कर मंगल के आवेशी शब्द-बाणों को रोकती है।',
        whyItWorksEn: 'Left-nostril breathing activates the cooling parasympathetic response, preventing regretful words.',
      },
    ],
  },
  {
    id: 'child-focus',
    icon: 'school',
    titleHi: 'संतान शिक्षा, एकाग्रता या स्मरण बाधा',
    titleEn: 'Child Education / Concentration Issues',
    subtitleHi: 'भाव ५, ४, ९ · बुध व बृहस्पति परीक्षण',
    subtitleEn: 'Houses 5, 4, 9 · Mercury & Jupiter Audit',
    houses: [5, 4, 9],
    karakas: ['mercury', 'jupiter', 'moon'],
    remedies: [
      {
        titleHi: 'पूर्वमुखी अध्ययन व सरस्वती स्मरण',
        titleEn: 'East-Facing Study & 2-Minute Focus Chant',
        actionHi: 'अध्ययन की मेज पूर्व या उत्तर दिशा में रखें और पढ़ाई से पूर्व २ मिनट शांत बैठकर गहरी श्वास लें।',
        actionEn: 'Face East or North while studying and begin with 2 minutes of quiet rhythmic breathing.',
        whyItWorksHi: 'सूर्य-गुरु दिशा में एकाग्रता बैठने से पंचम भाव (बुद्धि) की ग्रहण-शक्ति और स्मरण-बल बढ़ता है।',
        whyItWorksEn: 'East/North orientation aligns with solar clarity and Jupiterian memory retention.',
      },
      {
        titleHi: 'गुरु-बुध सात्त्विक पोषण',
        titleEn: 'Jupiter–Mercury Sattvic Support',
        actionHi: 'गुरुवार को पीले फल/चने की दाल का दान करें और अध्ययन कक्ष में ताजे हरे पौधे रखें।',
        actionEn: 'Donate yellow fruit or chana dal on Thursdays and keep a healthy green plant near the study space.',
        whyItWorksHi: 'गुरु विवेक देता है और हरा रंग बुध की चंचलता को स्थिर एकाग्रता में परिवर्तित करता है।',
        whyItWorksEn: 'Jupiter deepens comprehension while Mercury’s green element steadies scattered attention.',
      },
      {
        titleHi: 'रात्रि स्क्रीन-विश्राम (चन्द्र रक्षा)',
        titleEn: 'Pre-Sleep Screen Detox for Moon Clarity',
        actionHi: 'सोने से ४५ मिनट पूर्व मोबाइल/टीवी बंद कर हल्का पठन या शांत संवाद करें।',
        actionEn: 'Turn off glowing screens 45 minutes before bed to protect restorative lunar sleep.',
        whyItWorksHi: 'चन्द्र मन व स्मृति का आधार है; गहरी निद्रा के बिना पंचम भाव की बुद्धि पूर्ण फल नहीं देती।',
        whyItWorksEn: 'Deep sleep consolidates memory—essential for Moon and 5th-house academic performance.',
      },
    ],
  },
  {
    id: 'health-sluggish',
    icon: 'monitor_heart',
    titleHi: 'बार-बार अस्वस्थता, आलस्य या पाचन मंदता',
    titleEn: 'Health Sluggishness / Recurrent Illness',
    subtitleHi: 'भाव १, ६, ८ · आयुर्ज्योतिष त्रिदोष + सूर्य-मंगल',
    subtitleEn: 'Houses 1, 6, 8 · Ayur-Jyotish Tridosha + Sun/Mars',
    houses: [1, 6, 8],
    karakas: ['sun', 'mars', 'moon'],
    remedies: [
      {
        titleHi: 'आयुर्ज्योतिष प्रातः ताम्र-जल व धूप',
        titleEn: 'Ayur-Jyotish Copper Water & Morning Sunlight',
        actionHi: 'प्रातः खाली पेट तांबे के बर्तन में रखा गुनगुना जल पिएँ और १० मिनट कोमल धूप में टहलें।',
        actionEn: 'Drink lukewarm water stored in copper upon waking and take 10 minutes of gentle morning sunlight.',
        whyItWorksHi: 'सूर्य लग्न व प्राण-अग्नि (जठराग्नि) का स्वामी है; यह सीधे त्रिदोष व प्रतिरक्षा तंत्र को जगाता है।',
        whyItWorksEn: 'Sun governs Lagna vitality and digestive Agni, rebalancing Tridosha immunity naturally.',
      },
      {
        titleHi: 'अनुलोम-विलोम व षष्ठ-भाव शुद्धि',
        titleEn: 'Daily Pranayama & 6th-House Rhythm',
        actionHi: 'प्रतिदिन प्रातः ७ मिनट अनुलोम-विलोम करें और रात्रि भोजन सूर्यास्त के २ घंटे के भीतर हल्का रखें।',
        actionEn: 'Practice 7 minutes of Anulom-Vilom each morning and keep dinner light and early.',
        whyItWorksHi: 'षष्ठ भाव की रोग-प्रवृत्ति को नियमित दिनचर्या और स्वच्छ प्राण-प्रवाह से जड़ से नियंत्रित किया जाता है।',
        whyItWorksEn: 'Regular meal timing and breath oxygenation directly pacify 6th-house digestive/nervous wear.',
      },
      {
        titleHi: 'शनि-मंगल रक्षा हेतु सात्त्विक सेवा',
        titleEn: 'Sattvic Seva for Chronic Recovery',
        actionHi: 'किसी रोगी या जरूरतमंद को स्वच्छ फल या औषधि में यथाशक्ति सहायता दें (चिकित्सकीय सलाह जारी रखें)।',
        actionEn: 'Contribute fresh fruit or basic wellness support to someone in need (alongside proper medical care).',
        whyItWorksHi: 'अष्टम व षष्ठ भाव के दीर्घकालीन कर्मिक भार को आरोग्य-सेवा द्वारा कोमल किया जाता है।',
        whyItWorksEn: 'Compassionate health seva softens chronic 6th/8th-house planetary heaviness.',
      },
    ],
  },
  {
    id: 'legal-property',
    icon: 'balance',
    titleHi: 'कानूनी विवाद, कोर्ट-कचहरी या संपत्ति अड़चन',
    titleEn: 'Legal Conflict / Property Disputes',
    subtitleHi: 'भाव ४, ६, ८ · मंगल, शनि व राहु परीक्षण',
    subtitleEn: 'Houses 4, 6, 8 · Mars, Saturn & Rahu Audit',
    houses: [4, 6, 8],
    karakas: ['mars', 'saturn', 'rahu'],
    remedies: [
      {
        titleHi: 'मंगल-भूमि शांति व लिखित पारदर्शिता',
        titleEn: 'Mars Grounding & Document Precision',
        actionHi: 'मंगलवार को मीठी रोटी या गुड़-चना बाँटें और हर संपत्ति/कानूनी कागज़ की स्वतंत्र जाँच करवाएँ।',
        actionEn: 'Share sweet bread or jaggery-gram on Tuesdays and verify every clause with an independent expert.',
        whyItWorksHi: 'मंगल भूमि व विवाद का कारक है—सात्त्विक मिठास मंगल को नेक बनाती है और दस्तावेजी स्पष्टता राहु के धोखे रोकती है।',
        whyItWorksEn: 'Sweet Mars charity cools aggressive disputes while rigorous paperwork blocks Rahu deception.',
      },
      {
        titleHi: 'शनि न्याय-सत्य नियम',
        titleEn: 'Saturn Integrity & Patience Rule',
        actionHi: 'शनिवार को पीपल के वृक्ष के नीचे सरसों के तेल का दीपक जलाएँ और किसी भी प्रकार के झूठे दावे से बचें।',
        actionEn: 'Light a mustard-oil lamp under a Peepal tree on Saturdays and stay strictly factual in proceedings.',
        whyItWorksHi: 'शनि न्याय का देवता है; सत्य और धैर्य के पक्ष में रहने पर षष्ठ भाव से विजय सुनिश्चित होती है।',
        whyItWorksEn: 'Saturn rewards factual integrity and patience, turning 6th-house disputes in your favor.',
      },
      {
        titleHi: 'चतुर्थ भाव गृह-शुद्धि',
        titleEn: '4th-House Sanctuary Reset',
        actionHi: 'घर की छत पर कबाड़, जंग लगा लोहा या टूटा फर्नीचर तुरंत हटाएँ।',
        actionEn: 'Remove scrap metal, broken furniture, and junk from your rooftop or storage immediately.',
        whyItWorksHi: 'लाल किताब अनुसार छत पर कबाड़ राहु-शनि को भड़काकर संपत्ति विवादों को लंबा खींचता है।',
        whyItWorksEn: 'Per Lal Kitab, rooftop clutter aggravates Rahu–Saturn and prolongs property deadlocks.',
      },
    ],
  },
  {
    id: 'mental-anxiety',
    icon: 'self_improvement',
    titleHi: 'मानसिक बेचैनी, ओवरथिंकिंग या अनिद्रा',
    titleEn: 'Mental Anxiety, Overthinking & Insomnia',
    subtitleHi: 'भाव ४, ८, १२ · चन्द्र, बुध व राहु परीक्षण',
    subtitleEn: 'Houses 4, 8, 12 · Moon, Mercury & Rahu Audit',
    houses: [4, 8, 12],
    karakas: ['moon', 'mercury', 'rahu'],
    remedies: [
      {
        titleHi: 'चन्द्र-शांति व शीतल जल अभ्यास',
        titleEn: 'Lunar Cooling & Bedside Water Grounding',
        actionHi: 'सोने से पहले हाथ-पैर गुनगुने पानी से धोएँ और सिरहाने काँच/चाँदी के पात्र में स्वच्छ जल रखें (सुबह पौधे में डालें)।',
        actionEn: 'Wash feet with lukewarm water before sleep and keep a covered glass of water nearby (pour into a plant at dawn).',
        whyItWorksHi: 'चन्द्रमा जल-तत्त्व है; यह सरल लाल किताब विधि राहु-चन्द्र ग्रहण जैसी रात की घबराहट को शांत करती है।',
        whyItWorksEn: 'Water absorbs stagnant Rahu–Moon restlessness and calms 12th-house sleep disturbances.',
      },
      {
        titleHi: 'इड़ा नाड़ी व ५-मिनट त्राटक ध्यान',
        titleEn: 'Ida Breath & 5-Minute Quiet Gaze',
        actionHi: 'रात्रि में ५ मिनट धीमी भ्रामरी या बाईं नासिका से लंबी श्वास छोड़ने का अभ्यास करें।',
        actionEn: 'Practice 5 minutes of soft Bhramari humming or extended left-nostril exhalations at night.',
        whyItWorksHi: 'धीमा श्वास-प्रश्वास बुध के विचारों के बवंडर (Overthinking) को तुरंत धीमा करता है।',
        whyItWorksEn: 'Long exhalations soothe Mercury’s hyperactive thought loops and lower cortisol.',
      },
      {
        titleHi: 'सोमवार शिव-अभिषेक / मानस शांति',
        titleEn: 'Monday Lunar Gratitude Practice',
        actionHi: 'सोमवार को स्वच्छ जल व थोड़ा कच्चा दूध शिवलिंग पर अर्पित करें या माता का आशीर्वाद लें।',
        actionEn: 'Offer clean water with a few drops of milk on Mondays or spend calm time honoring your mother/elders.',
        whyItWorksHi: 'चन्द्र और चतुर्थ भाव को पोषित कर भीतर स्थायी सुरक्षा-भाव और गहरी नींद लौटती है।',
        whyItWorksEn: 'Strengthens Moon and the 4th house of emotional sanctuary.',
      },
    ],
  },
  {
    id: 'nazar-pressure',
    icon: 'shield_moon',
    titleHi: 'नज़र दोष, ईर्ष्या या नकारात्मक वातावरण दबाव',
    titleEn: 'Nazar / Negative Environmental Pressure',
    subtitleHi: 'भाव ६, ८, १२ · राहु, केतु व शनि + गृह-समीक्षा',
    subtitleEn: 'Houses 6, 8, 12 · Rahu, Ketu & Saturn + Home Audit',
    houses: [6, 8, 12],
    karakas: ['rahu', 'ketu', 'saturn'],
    remedies: [
      {
        titleHi: 'सेंधा नमक व कपूर गृह-शुद्धि',
        titleEn: 'Rock-Salt Mop & Camphor Purification',
        actionHi: 'सप्ताह में दो बार घर में चुटकी भर सेंधा नमक मिले जल से पोंछा लगाएँ और संध्या को शुद्ध भीमसेनी कपूर जलाएँ।',
        actionEn: 'Mop floors twice weekly with a pinch of rock salt in water and burn pure natural camphor at dusk.',
        whyItWorksHi: 'कपूर और लवण घर के स्थिर नकारात्मक आयनों व राहु-केतु के सूक्ष्म भारीपन को तुरंत हल्का करते हैं।',
        whyItWorksEn: 'Natural camphor and salt clear stagnant domestic energy associated with Rahu–Ketu heaviness.',
      },
      {
        titleHi: 'गोपनीयता व वाणी-संयम कवच',
        titleEn: 'Strategic Silence Shield',
        actionHi: 'अपनी आगामी योजनाओं, आय और पारिवारिक सुख की चर्चा पूर्ण होने से पहले बाहरी लोगों से न करें।',
        actionEn: 'Keep upcoming career plans, financial milestones, and private joy discreet until completed.',
        whyItWorksHi: 'अष्टम व द्वादश भाव की गुप्त शक्तियाँ तभी रक्षा करती हैं जब आप अनावश्यक ईर्ष्या-दृष्टि को आमंत्रित न करें।',
        whyItWorksEn: 'Protects 8th/12th-house momentum by preventing premature social friction and envy.',
      },
      {
        titleHi: 'शनि-केतु रक्षा: हनुमान कवच व स्वच्छ प्रवेश द्वार',
        titleEn: 'Threshold Cleanliness & Protective Chant',
        actionHi: 'मुख्य द्वार पर जूते-चप्पल व्यवस्थित रखें और शनिवार को हनुमान चालीसा या सुंदरकांड का पाठ करें।',
        actionEn: 'Keep shoes neatly tucked away from the front door and recite Hanuman Chalisa on Saturdays.',
        whyItWorksHi: 'लाल किताब अनुसार स्वच्छ देहलीज़ केतु को शुभ रखती है और मंगल-हनुमान ऊर्जा हर बाहरी दबाव से रक्षा करती है।',
        whyItWorksEn: 'An orderly doorway keeps Ketu benefic while Mars/Hanuman energy builds fearless mental shielding.',
      },
    ],
  },
];

function buildEightCrisisResolutionsCore(params: {
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  lalKitabSuite: LalKitabDeepSuiteReport;
  kpReport: KPAnalysisReport;
  ayurJyotish: AyurJyotishReport;
}): CrisisResolutionReport[] {
  const { kundali, ashtakavargaReport, lalKitabSuite, kpReport, ayurJyotish } = params;

  return CRISIS_SPECS.map((spec) => {
    // 1. Parashari check: house SAV + karaka dignity/dusthana
    const avgSav = Math.round(
      spec.houses.reduce((a, h) => a + getHouseSav(ashtakavargaReport, h), 0) / spec.houses.length
    );
    const afflictedKarakas: string[] = [];
    let dignityDelta = 0;

    spec.karakas.forEach((k) => {
      const p = getPlanet(kundali, k);
      if (!p) return;
      if (p.dignity === 'exalted' || p.dignity === 'own') dignityDelta += 7;
      else if (p.dignity === 'debilitated' || p.isCombust) {
        dignityDelta -= 10;
        afflictedKarakas.push(`${p.nameHi} (भाव ${p.house})`);
      } else if ([6, 8, 12].includes(p.house)) {
        dignityDelta -= 5;
        afflictedKarakas.push(`${p.nameHi} (भाव ${p.house})`);
      }
    });

    // 2. Lal Kitab check
    const badLk = spec.karakas.filter(
      (k) => lalKitabSuite.baseReport.planets.find((e) => e.planet.key === k)?.verdict === 'challenging'
    );
    const sleepingLk = lalKitabSuite.sleepingPlanets.filter(
      (s) => s.isSleeping && spec.karakas.includes(s.planet.key)
    );
    const lkPenalty = badLk.length * 10 + sleepingLk.length * 6;

    // 3. KP check: do karakas signify 6/8/12 heavily?
    const kpDusthanaHits = spec.karakas.reduce((acc, k) => {
      const sig = kpReport.significators[k];
      if (!sig) return acc;
      const dHits = sig.primaryHouses.filter((h) => [6, 8, 12].includes(h)).length;
      return acc + dHits;
    }, 0);
    const kpPenalty = Math.min(16, kpDusthanaHits * 3);

    const resilienceScore = clamp(
      Math.round(74 + (avgSav - 28) * 1.8 + dignityDelta - lkPenalty - kpPenalty),
      28,
      94
    );

    const priorityLevel: CrisisResolutionReport['priorityLevel'] =
      resilienceScore < 56 ? 'priority' : resilienceScore < 72 ? 'moderate' : 'protected';

    const priorityLabelHi =
      priorityLevel === 'priority'
        ? 'उच्च प्राथमिकता · शीघ्र उपाय करें'
        : priorityLevel === 'moderate'
          ? 'मध्यम संवेदनशीलता · सतर्क रहें'
          : 'सुरक्षित स्थिति · निवारक अभ्यास पर्याप्त';

    const priorityLabelEn =
      priorityLevel === 'priority'
        ? 'High Priority · Apply Remedy First'
        : priorityLevel === 'moderate'
          ? 'Moderate Sensitivity · Stay Mindful'
          : 'Well-Protected · Preventive Care Enough';

    const formulaStr = `74 + SAV(${avgSav}-28)×1.8 + Dignity(${dignityDelta >= 0 ? `+${dignityDelta}` : dignityDelta}) - LK(${lkPenalty}) - KP(${kpPenalty}) = ${resilienceScore}%`;

    const rootCauseHi =
      priorityLevel === 'priority'
        ? `चार-शास्त्र निदान में भाव [${spec.houses.join(', ')}] का औसत अष्टकवर्ग ${avgSav} है तथा ${badLk.length > 0 ? `लाल किताब में ${badLk.map((k) => PLANET_HI[k]).join(', ')} सुधार-योग्य अवस्था में हैं` : 'त्रिक भाव (६/८/१२) का KP प्रभाव सक्रिय है'}—यही इस समस्या का मुख्य जड़ कारण है।`
        : priorityLevel === 'moderate'
          ? `आपकी कुंडली में मूल ढाँचा संतुलित है (SAV ${avgSav}), परंतु ${afflictedKarakas.length > 0 ? afflictedKarakas.join(', ') : spec.karakas.map((k) => PLANET_HI[k]).join(' व ')} पर गोचर/तनाव का दबाव आने पर यह परेशानी उभर सकती है।`
          : `शुभ संकेत: इस विषय के कारक ग्रह (${spec.karakas.map((k) => PLANET_HI[k]).join(', ')}) व भाव [${spec.houses.join(', ')}] तुलनात्मक रूप से सुरक्षित हैं (SAV ${avgSav})—नीचे दिए सात्त्विक अभ्यास सुरक्षा कवच बनाए रखेंगे।`;

    const rootCauseEn =
      priorityLevel === 'priority'
        ? `Cross-engine audit shows Houses [${spec.houses.join(', ')}] averaging ${avgSav} SAV, with ${badLk.length > 0 ? `${badLk.map((k) => PLANET_EN[k]).join(', ')} flagged challenging in Lal Kitab` : 'active 6/8/12 KP significator friction'}—this is the exact root driver behind recurring stress here.`
        : priorityLevel === 'moderate'
          ? `Baseline support is moderate (SAV ${avgSav}), but temporary transit or lifestyle pressure on ${spec.karakas.map((k) => PLANET_EN[k]).join(' & ')} can trigger flare-ups.`
          : `Good news: target houses [${spec.houses.join(', ')}] and karakas (${spec.karakas.map((k) => PLANET_EN[k]).join(', ')}) are comparatively protected (SAV ${avgSav}); preventive habits keep it smooth.`;

    return {
      id: spec.id,
      icon: spec.icon,
      titleHi: spec.titleHi,
      titleEn: spec.titleEn,
      subtitleHi: spec.subtitleHi,
      subtitleEn: spec.subtitleEn,
      housesAudited: spec.houses,
      karakasAudited: spec.karakas,
      resilienceScore,
      priorityLevel,
      priorityLabelHi,
      priorityLabelEn,
      formulaStr,
      rootCauseHi,
      rootCauseEn,
      multiEngineAudit: {
        parashariHi: `लक्ष्य भाव [${spec.houses.join(', ')}] औसत SAV = ${avgSav} बिंदु · ${afflictedKarakas.length > 0 ? `संवेदनशील ग्रह: ${afflictedKarakas.join(', ')}` : 'कोई गंभीर नीच/अस्त दोष नहीं'}।`,
        parashariEn: `Target houses [${spec.houses.join(', ')}] avg SAV = ${avgSav} bindus · ${afflictedKarakas.length > 0 ? `Sensitive planets detected in dusthana/weakness` : 'No severe debilitation/combustion flagged'}.`,
        lalKitabHi:
          badLk.length > 0 || sleepingLk.length > 0
            ? `${badLk.length} सुधार-योग्य (${badLk.map((k) => PLANET_HI[k]).join(', ') || 'शून्य'}) · ${sleepingLk.length} सुप्त ग्रह।`
            : 'संबंधित सभी लाल किताब कारक नेक या संतुलित स्थिति में हैं।',
        lalKitabEn:
          badLk.length > 0 || sleepingLk.length > 0
            ? `${badLk.length} challenging (${badLk.map((k) => PLANET_EN[k]).join(', ') || 'none'}) · ${sleepingLk.length} sleeping planet(s).`
            : 'All relevant Lal Kitab karakas are Nek or balanced.',
        kpHi: `KP 4-Fold कार्येश तालिका में त्रिक भाव (६/८/१२) संपर्क सूचकांक: ${kpDusthanaHits} (${kpDusthanaHits <= 2 ? 'नियंत्रित' : 'सावधानी योग्य'})।`,
        kpEn: `KP 4-Fold significators show ${kpDusthanaHits} dusthana (6/8/12) link(s) (${kpDusthanaHits <= 2 ? 'controlled' : 'needs calming'}).`,
        ayurHi: `आयुर्ज्योतिष प्रकृति (${ayurJyotish.dominantDoshaHi}) अनुसार तनाव में पाचन व निद्रा रक्षा प्राथमिक है।`,
        ayurEn: `Per Ayur-Jyotish (${ayurJyotish.dominantDoshaHi}), protecting sleep and digestive fire accelerates recovery.`,
      },
      remedies: spec.remedies,
    };
  });
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function evaluateGrandConsensusDecisions(
  ...args: Parameters<typeof evaluateGrandConsensusDecisionsCore>
): ReturnType<typeof evaluateGrandConsensusDecisionsCore> {
  return withPlain(attachConsensusPlain, evaluateGrandConsensusDecisionsCore(...args));
}

export function resolveMultiOracleDiscrepancies(
  ...args: Parameters<typeof resolveMultiOracleDiscrepanciesCore>
): ReturnType<typeof resolveMultiOracleDiscrepanciesCore> {
  return withPlain(attachDiscrepancyPlain, resolveMultiOracleDiscrepanciesCore(...args));
}

export function buildTripleConvergence12MonthTimeline(
  ...args: Parameters<typeof buildTripleConvergence12MonthTimelineCore>
): ReturnType<typeof buildTripleConvergence12MonthTimelineCore> {
  return withPlain(attachConvergencePlain, buildTripleConvergence12MonthTimelineCore(...args));
}

export function auditKarmicDebtsAndSoulContract(
  ...args: Parameters<typeof auditKarmicDebtsAndSoulContractCore>
): ReturnType<typeof auditKarmicDebtsAndSoulContractCore> {
  return withPlain(attachKarmicPlain, auditKarmicDebtsAndSoulContractCore(...args));
}

export function buildLiveTriClockPilot(
  ...args: Parameters<typeof buildLiveTriClockPilotCore>
): ReturnType<typeof buildLiveTriClockPilotCore> {
  return withPlain(attachTriClockPlain, buildLiveTriClockPilotCore(...args));
}

export function buildEightCrisisResolutions(
  ...args: Parameters<typeof buildEightCrisisResolutionsCore>
): ReturnType<typeof buildEightCrisisResolutionsCore> {
  return withPlain(attachCrisisPlain, buildEightCrisisResolutionsCore(...args));
}
