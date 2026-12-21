import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { BhavishyaSubViewId, KundaliSubViewId } from '../../types/navigation';
import type { PanchangData } from '../../lib/vedicPanchang';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { BHAVISHYA_VIDYA_TABS } from './BhavishyaVidyaWorkspace';
import { SmallResultPill } from '../common/SmallResultPill';
import { calculateVedicKundali } from '../../lib/vedicKundali';
import { calculateVimshottariDasha } from '../../lib/vimshottariDasha';
import {
  calculateGanitiyaNumerology,
  buildNandiNadiReport,
  analyzeHastarekha,
  getRecommendedPalmSelection,
  getRecommendedThumbPattern,
  THUMB_PATTERNS,
  calculateChineseAstrology,
} from '../../lib/bhavishyaVidyaEngine';
import { SWARA_VIGYAN_MAP, buildRamalPrashnavali } from '../../lib/ramalAndOraclesEngine';
import {
  computeChouganDestinyCross,
  diagnoseLalKitabTevas,
  computeForeheadLines,
  computeDailyRealTimeSync,
} from '../../lib/bhavishyaDeepEngines';
import { calculateKPAstrology } from '../../lib/kpAstrologyEngine';
import { calculateJaiminiProfile } from '../../lib/jaiminiSutramEngine';
import { calculateAyurJyotish } from '../../lib/ayurJyotishEngine';
import { buildLalKitabDeepSuite } from '../../lib/lalKitabDeepEngine';
import { buildPanchapakshiSchedule } from '../../lib/panchapakshi';
import {
  auditKarmicDebtsAndSoulContract,
  buildEightCrisisResolutions,
  buildLiveTriClockPilot,
  buildTripleConvergence12MonthTimeline,
  evaluateGrandConsensusDecisions,
  resolveMultiOracleDiscrepancies,
} from '../../lib/bhavishyaMultiReportEngine';
import {
  DiscrepancyResolverPanel,
  EightCrisisResolutionPanel,
  GrandConsensusDecisionPanel,
  KarmicDebtAuditorPanel,
  LiveTriClockPilotPanel,
  TripleConvergenceTimelinePanel,
} from './BhavishyaMultiReportPanels';
import { buildUnifiedLifeForecastReport } from '../../lib/dashaGocharAshtakavargaEngine';
import { UnifiedTriSynthesisForecastView } from './UnifiedTriSynthesisForecastView';
import { AllShastraTimeSpanView } from './AllShastraTimeSpanView';
import {
  loadDecisionJournal,
  saveDecisionJournal,
  type SavedDecisionJournalEntry,
} from '../../lib/bhavishyaAdvancedSuiteEngine';
import {
  BhavishyaForecastDossierModal,
  DecisionJournalPanel,
  HistoricalBacktesterPanel,
  PrashnaQuestionPanel,
  TwoPersonCompatibilityPanel,
  Unified43DayRemedyTrackerPanel,
  type JournalSavePayload,
} from './BhavishyaAdvancedPanels';

interface BhavishyaMahaSynthesisViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onChangeSubView: (sub: BhavishyaSubViewId) => void;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
}

type SynthesisModeGroup = 'forecast' | 'timing' | 'diagnostics';

type SynthesisSubTab =
  | 'timespan'
  | 'triforecast'
  | 'consensus'
  | 'prashna'
  | 'compat'
  | 'conflicts'
  | 'timeline12'
  | 'backtest'
  | 'karmic'
  | 'realtime'
  | 'crises'
  | 'remedies'
  | 'journal'
  | 'spheres'
  | 'chougan'
  | 'teva'
  | 'forehead'
  | 'matrix';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysToIso(base: Date, days: number): string {
  const copy = new Date(base.getTime());
  copy.setDate(copy.getDate() + days);
  return toIsoDate(copy);
}

interface LifeSphereDiagnostic {
  id: 'health' | 'career' | 'marriage' | 'mind';
  titleHi: string;
  titleEn: string;
  icon: string;
  score: number;
  rulerHi: string;
  rulerEn: string;
  dayToDayImpactHi: string;
  dayToDayImpactEn: string;
  deficiencyRisksHi: string;
  deficiencyRisksEn: string;
  improvementStepsHi: string[];
  improvementStepsEn: string[];
}

export const BhavishyaMahaSynthesisView: React.FC<BhavishyaMahaSynthesisViewProps> = ({
  panchang,
  selectedDate,
  nowMinutes,
  languageMode,
  onChangeSubView,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const {
    kundali,
    transitKundali,
    profile,
    savedProfiles,
    activeProfileId,
    dasha,
    ashtakavargaReport,
    birthCity,
  } = useUserProfile();

  const [modeGroup, setModeGroup] = useState<SynthesisModeGroup>('forecast');
  const [activeTab, setActiveTab] = useState<SynthesisSubTab>('timespan');
  const [activeSphere, setActiveSphere] = useState<'all' | 'health' | 'career' | 'marriage' | 'mind'>('all');

  // Date / Future Time-Travel Simulator state
  const baseDateIso = useMemo(() => toIsoDate(selectedDate), [selectedDate]);
  const [simDateStr, setSimDateStr] = useState<string>('');
  const isTimeTravelActive = Boolean(simDateStr && simDateStr !== baseDateIso);
  const effectiveDateIso = simDateStr || baseDateIso;

  const effectiveDate = useMemo(() => {
    if (!isTimeTravelActive) return selectedDate;
    const parts = simDateStr.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
    }
    return selectedDate;
  }, [isTimeTravelActive, simDateStr, selectedDate]);

  const effectiveTransitKundali = useMemo(() => {
    if (!isTimeTravelActive) return transitKundali;
    return calculateVedicKundali({
      name: 'समय-यात्रा गोचर',
      birthDateStr: simDateStr,
      birthTimeStr: '12:00',
      city: birthCity,
      referenceDate: effectiveDate,
    });
  }, [isTimeTravelActive, transitKundali, simDateStr, birthCity, effectiveDate]);

  const effectiveDasha = useMemo(() => {
    if (!isTimeTravelActive) return dasha;
    return calculateVimshottariDasha(
      {
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        cityId: birthCity.id,
        cityNameHi: birthCity.nameHi,
        tzOffset: birthCity.tzOffset,
        isDefault: Boolean(profile.isDefault),
      },
      effectiveDate
    );
  }, [
    isTimeTravelActive,
    dasha,
    profile.birthDateStr,
    profile.birthTimeStr,
    profile.isDefault,
    birthCity.id,
    birthCity.nameHi,
    birthCity.tzOffset,
    effectiveDate,
  ]);

  // Decision Journal & Dossier Modal & Voice Readout state
  const [journalEntries, setJournalEntries] = useState<SavedDecisionJournalEntry[]>(() =>
    loadDecisionJournal()
  );
  const [isDossierOpen, setIsDossierOpen] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const handleSaveToJournal = useCallback(
    (payload: JournalSavePayload) => {
      setJournalEntries((prev) => {
        const created: SavedDecisionJournalEntry = {
          id: `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAtIso: toIsoDate(new Date()),
          targetDateIso: payload.targetDateIso || effectiveDateIso,
          sourceLabelHi: payload.sourceLabelHi,
          sourceLabelEn: payload.sourceLabelEn,
          title: payload.title,
          score: payload.score,
          verdictLabel: payload.verdictLabel,
          formulaStr: payload.formulaStr,
          generalLifeImpact: payload.generalLifeImpact,
          outcome: 'pending',
          notes: '',
        };
        const next = [created, ...prev].slice(0, 50);
        saveDecisionJournal(next);
        return next;
      });
    },
    [effectiveDateIso]
  );

  const handleUpdateJournal = useCallback(
    (id: string, patch: Partial<SavedDecisionJournalEntry>) => {
      setJournalEntries((prev) => {
        const next = prev.map((e) => (e.id === id ? { ...e, ...patch } : e));
        saveDecisionJournal(next);
        return next;
      });
    },
    []
  );

  const handleDeleteJournal = useCallback((id: string) => {
    setJournalEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveDecisionJournal(next);
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Compute live multi-oracle data for the synthesis
  const numerology = useMemo(
    () => calculateGanitiyaNumerology(kundali.birthDateStr, profile.name, effectiveDate.getFullYear()),
    [kundali.birthDateStr, profile.name, effectiveDate]
  );

  const nandiNadi = useMemo(() => buildNandiNadiReport(kundali), [kundali]);

  const palmSel = useMemo(() => getRecommendedPalmSelection(kundali), [kundali]);
  const hastarekha = useMemo(() => analyzeHastarekha(palmSel), [palmSel]);

  const thumbPatternId = useMemo(() => getRecommendedThumbPattern(kundali), [kundali]);
  const thumbMeta = THUMB_PATTERNS[thumbPatternId];

  const chinese = useMemo(
    () => calculateChineseAstrology(kundali.birthDateStr),
    [kundali.birthDateStr]
  );

  const activeNostril = (Math.floor(nowMinutes / 60) % 2 === 0 ? 'left' : 'right') as 'left' | 'right';
  const swara = SWARA_VIGYAN_MAP[activeNostril];

  const ramal = useMemo(() => buildRamalPrashnavali([3, 1, 4], ''), []);

  // Deep Engines Computations
  const chougan = useMemo(() => computeChouganDestinyCross(kundali), [kundali]);
  const tevaDiagnostics = useMemo(() => diagnoseLalKitabTevas(kundali), [kundali]);
  const foreheadLines = useMemo(() => computeForeheadLines(kundali), [kundali]);
  const realTimeSync = useMemo(
    () => computeDailyRealTimeSync(nowMinutes, panchang),
    [nowMinutes, panchang]
  );

  // Additional Commercial-Safe In-House Engines for Multi-Report Synthesis
  const kpReport = useMemo(() => calculateKPAstrology(kundali, effectiveDate), [kundali, effectiveDate]);
  const jaiminiReport = useMemo(() => calculateJaiminiProfile(kundali), [kundali]);
  const ayurJyotish = useMemo(() => calculateAyurJyotish(kundali), [kundali]);
  const lalKitabSuite = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, effectiveDate),
    [kundali, ashtakavargaReport, effectiveDate]
  );

  const pakshiSchedule = useMemo(() => {
    const natalMoon = kundali.planets.find((p) => p.key === 'moon');
    const natalSun = kundali.planets.find((p) => p.key === 'sun');
    const janmaNakshatraIndex = natalMoon?.nakshatraIndex ?? 0;
    const birthIsShukla =
      natalMoon && natalSun
        ? ((natalMoon.siderealLon - natalSun.siderealLon + 360) % 360) < 180
        : true;
    return buildPanchapakshiSchedule({
      panchang,
      janmaNakshatraIndex,
      birthIsShukla,
      nowMinutes,
    });
  }, [kundali, panchang, nowMinutes]);

  // 6 Multi-Report Cross-Synthesis Suites
  const consensusDecisions = useMemo(
    () =>
      evaluateGrandConsensusDecisions({
        kundali,
        dasha: effectiveDasha,
        ashtakavargaReport,
        kpReport,
        lalKitabSuite,
        nandiNadi,
        numerology,
        pakshiSchedule,
        activeNostril,
        swaraSync: realTimeSync,
      }),
    [
      kundali,
      effectiveDasha,
      ashtakavargaReport,
      kpReport,
      lalKitabSuite,
      nandiNadi,
      numerology,
      pakshiSchedule,
      activeNostril,
      realTimeSync,
    ]
  );

  const discrepancyReport = useMemo(
    () =>
      resolveMultiOracleDiscrepancies({
        kundali,
        dasha: effectiveDasha,
        ashtakavargaReport,
        kpReport,
        lalKitabSuite,
        hastarekha,
        ayurJyotish,
        pakshiSchedule,
        swaraSync: realTimeSync,
      }),
    [
      kundali,
      effectiveDasha,
      ashtakavargaReport,
      kpReport,
      lalKitabSuite,
      hastarekha,
      ayurJyotish,
      pakshiSchedule,
      realTimeSync,
    ]
  );

  const convergence12Months = useMemo(
    () =>
      buildTripleConvergence12MonthTimeline({
        kundali,
        ashtakavargaReport,
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        birthCity,
        startDate: effectiveDate,
        numerology,
        lalKitabSuite,
      }),
    [
      kundali,
      ashtakavargaReport,
      profile.birthDateStr,
      profile.birthTimeStr,
      birthCity,
      effectiveDate,
      numerology,
      lalKitabSuite,
    ]
  );

  const karmicAudit = useMemo(
    () =>
      auditKarmicDebtsAndSoulContract({
        kundali,
        lalKitabSuite,
        jaiminiReport,
        hastarekha,
      }),
    [kundali, lalKitabSuite, jaiminiReport, hastarekha]
  );

  const liveTriClockPilot = useMemo(
    () =>
      buildLiveTriClockPilot({
        pakshiSchedule,
        sunriseMinutes: panchang.sunriseMinutes,
      }),
    [pakshiSchedule, panchang.sunriseMinutes]
  );

  const eightCrises = useMemo(
    () =>
      buildEightCrisisResolutions({
        kundali,
        ashtakavargaReport,
        lalKitabSuite,
        kpReport,
        ayurJyotish,
      }),
    [kundali, ashtakavargaReport, lalKitabSuite, kpReport, ayurJyotish]
  );

  // Deep Tri-Synthesis: Vimshottari Dasha × Gochar Transits × Ashtakavarga Bindus
  const unifiedTriForecast = useMemo(
    () =>
      buildUnifiedLifeForecastReport({
        kundali,
        transitKundali: effectiveTransitKundali,
        dasha: effectiveDasha,
        ashtakavargaReport,
        selectedDate: effectiveDate,
      }),
    [kundali, effectiveTransitKundali, effectiveDasha, ashtakavargaReport, effectiveDate]
  );

  // Composite Life Power Index
  const compositeScores = [
    numerology.harmonyScore,
    nandiNadi.verdict.goodPct,
    hastarekha.verdict.goodPct,
    thumbMeta.verdict.goodPct,
    chinese.verdict.goodPct,
    swara.verdict.goodPct,
    ramal.verdict.goodPct,
  ];
  const overallCosmicIndex = Math.round(
    compositeScores.reduce((acc, v) => acc + v, 0) / compositeScores.length
  );

  // 4 Cardinal Life Spheres Diagnostics
  const lifeSpheres: LifeSphereDiagnostic[] = useMemo(
    () => [
      {
        id: 'health',
        titleHi: 'आरोग्य, शारीरिक स्फूर्ति व प्राण-ऊर्जा',
        titleEn: 'Health, Vitality & Prana Energy',
        icon: 'vital_signs',
        score: Math.round((hastarekha.scores[0]?.pct + swara.verdict.goodPct) / 2) || 82,
        rulerHi: 'सूर्य, मंगल एवं प्राण स्वरोदय',
        rulerEn: 'Sun, Mars & Breath Rhythm',
        dayToDayImpactHi: 'प्रातःकाल जागने पर शारीरिक स्फूर्ति, कार्य के दौरान सहनशक्ति, पाचन और दिनभर की ताजगी सीधे इस क्षेत्र से नियंत्रित होती है। जब यह ऊर्जा संतुलित होती है तो व्यक्ति बिना थकान महसूस किए लंबे समय तक एकाग्र रहता है।',
        dayToDayImpactEn: 'Governs morning stamina, digestive flow, sustained physical drive, and immune resilience during everyday work.',
        deficiencyRisksHi: 'यदि यह क्षेत्र निर्बल हो तो: निरंतर आलस्य, सिरदर्द, पाचन में सुस्ती, मौसम बदलने पर जल्दी बीमार पड़ना, अकारण चिड़चिड़ापन और दोपहर बाद ऊर्जा में भारी गिरावट आती है।',
        deficiencyRisksEn: 'When weak: Chronic morning fatigue, digestive heaviness, low immune threshold, recurring sluggishness after lunch, and irritable nervous stamina.',
        improvementStepsHi: [
          'प्रातः सूर्योदय के समय ५ मिनट ताड़ासन व अनुलोम-विलोम प्राणायाम का नियम बनाएँ।',
          'घर से निकलते समय सक्रिय स्वर (दायाँ या बायाँ नथुना) के अनुसार पहला कदम बढ़ाएँ।',
          'ताँबे के बर्तन में रखा स्वच्छ जल पिएँ और भोजन में गुड़ व ताजे फलों को प्राथमिकता दें।',
          'लाल किताब उपाय: मंगलवार को ताँबे का सिक्का अपने पॉकेट में रखें या लाल चंदन का तिलक लगाएँ।'
        ],
        improvementStepsEn: [
          'Practice 5 minutes of Anulom-Vilom breathwork facing East at sunrise.',
          'Align major physical departures with your active nostril current (Swara Vigyan).',
          'Hydrate with copper-infused water and include mild warming spices in meals.',
          'Keep a small copper coin or touch mild red sandalwood paste for Mars grounding.'
        ]
      },
      {
        id: 'career',
        titleHi: 'आजीविका, धन-प्रवाह व कर्म-सिद्धि',
        titleEn: 'Career, Wealth Circulation & Karma Execution',
        icon: 'trending_up',
        score: Math.round((nandiNadi.verdict.goodPct + numerology.harmonyScore + hastarekha.scores[3]?.pct) / 3) || 84,
        rulerHi: 'शनि (कर्म), गुरु (जीव) व भाग्यांक',
        rulerEn: 'Saturn, Jupiter & Destiny Root',
        dayToDayImpactHi: 'कार्यालय में निर्णय-शक्ति, व्यापारिक लेन-देन, ग्राहक-संबंध और लंबे समय से अटके कार्यों को पूरा करने की गति इसी से निर्धारित होती है। यह धन संचय और अप्रत्याशित वित्तीय लाभ की नींव है।',
        dayToDayImpactEn: 'Steers daily workplace authority, negotiation confidence, steady commercial cash-flow, and closing stalled initiatives.',
        deficiencyRisksHi: 'यदि यह क्षेत्र निर्बल हो तो: बार-बार नौकरी या व्यवसाय में अड़चन, प्रयासों का पूरा श्रेय न मिलना, अनावश्यक आर्थिक खर्च, कर्ज का दबाव, और कार्यक्षेत्र में वरिष्ठों के साथ गलतफहमियाँ।',
        deficiencyRisksEn: 'When weak: Frequent project stalls, uncredited labor, sudden expenditure leaks, hesitation in pricing/asking for raises, and friction with seniors.',
        improvementStepsHi: [
          'कार्यस्थल पर उत्तर या पूर्व दिशा की ओर मुख करके महत्वपूर्ण निर्णय लें व हस्ताक्षर करें।',
          'अपने शुभ अंक व शुभ दिन (मूलांक अनुसार) पर नई योजनाओं और अनुबंधों का शुभारंभ करें।',
          'नंदी नाड़ी विधान: शनिवार को किसी वृद्ध या श्रमिक की निष्काम सहायता करें।',
          'लाल किताब उपाय: शनिवार को काले तिल या सरसो के तेल का छायापात्र दान करें और माथे पर केसर का तिलक लगाएँ।'
        ],
        improvementStepsEn: [
          'Face North or East while reviewing contracts or launching critical emails.',
          'Schedule major contract signatures on personal lucky days aligned with your Driver number.',
          'Honor Nandi Nadi by assisting elderly or blue-collar workers on Saturdays.',
          'Apply a gentle saffron tilak daily to activate Jupiter-Saturn career harmony.'
        ]
      },
      {
        id: 'marriage',
        titleHi: 'दांपत्य, पारिवारिक सौहार्द व संबंध',
        titleEn: 'Marriage, Family Harmony & Bonds',
        icon: 'favorite',
        score: Math.round((hastarekha.scores[2]?.pct + numerology.nameNumber * 8) / 2) || 80,
        rulerHi: 'शुक्र, चन्द्र व हृदयांक',
        rulerEn: 'Venus, Moon & Soul Urge',
        dayToDayImpactHi: 'जीवनसाथी के साथ संवाद की मधुरता, पारिवारिक वातावरण में शांति, दूसरों के दृष्टिकोण को समझने की संवेदनशीलता और घर लौटने पर मिलने वाला सुकून इसी क्षेत्र पर निर्भर करता है।',
        dayToDayImpactEn: 'Directly impacts evening peace at home, patient communication with partners, mutual trust, and resolving sensitive differences.',
        deficiencyRisksHi: 'यदि यह क्षेत्र निर्बल हो तो: छोटी-छोटी बातों पर तीखा वाद-विवाद, मनमुटाव, संशय की भावना, एक-दूसरे की भावनाओं की उपेक्षा और घर में अशांति का वातावरण बनता है।',
        deficiencyRisksEn: 'When weak: Petty domestic arguments escalate rapidly, emotional coldness sets in, unspoken assumptions brew mistrust, and restorative peace is lost.',
        improvementStepsHi: [
          'प्रतिदिन सायंकाल घर के मंदिर या तुलसी के समक्ष घी का दीपक प्रज्वलित करें।',
          'सप्ताह में एक शाम बिना मोबाइल स्क्रीन के शांत पारिवारिक संवाद हेतु आरक्षित रखें।',
          'चाँदी के गिलास में जल पीना या चाँदी का सरल छल्ला कनिष्ठिका में धारण करना लाभकारी है।',
          'लाल किताब उपाय: शुक्रवार को सफेद वस्तु (दूध, चावल या सफेद मिठाई) का आदरपूर्वक दान करें।'
        ],
        improvementStepsEn: [
          'Light a clean ghee lamp near your family altar or Tulsi at dusk.',
          'Reserve one screen-free evening weekly for heartfelt dialogue and active listening.',
          'Sip water from a pure silver tumbler or wear an unjointed silver ring to pacify the Moon.',
          'Offer white sweets or rice to birds/needful persons on Fridays.'
        ]
      },
      {
        id: 'mind',
        titleHi: 'मानसिक शांति, विवेक व आंतरिक स्पष्टता',
        titleEn: 'Mental Peace, Intellect & Inner Vision',
        icon: 'psychology',
        score: Math.round((hastarekha.scores[1]?.pct + swara.verdict.goodPct) / 2) || 85,
        rulerHi: 'बुध, चन्द्र व इड़ा नाड़ी',
        rulerEn: 'Mercury, Moon & Ida Current',
        dayToDayImpactHi: 'तनावपूर्ण परिस्थितियों में मानसिक संतुलन बनाए रखना, त्वरित व सही निर्णय लेना, आत्म-संदेह से मुक्ति और रात में गहरी शांतिपूर्ण निद्रा इसी से प्राप्त होती है।',
        dayToDayImpactEn: 'Controls cognitive calm under pressure, lucid decision-making, freedom from overthinking loops, and restorative deep sleep.',
        deficiencyRisksHi: 'यदि यह क्षेत्र निर्बल हो तो: निरंतर विचारों का बवंडर (Overthinking), निर्णय लेने में अनिर्णय की स्थिति, अनिद्रा, पुरानी बातों को सोचकर पछताना और अचानक घबराहट होना।',
        deficiencyRisksEn: 'When weak: Chronic overthinking loops, paralysis by analysis, insomnia, reliving past regrets, and sudden spikes of ungrounded panic.',
        improvementStepsHi: [
          'सोने से पहले १० मिनट त्राटक या किसी एक बिंदु पर शांत दृष्टि एकाग्र करने का अभ्यास करें।',
          'जब भी मन अशांत हो, बाईं नासिका (इड़ा स्वर) से धीमी और गहरी श्वास लें।',
          'हरे रंग के वस्त्र, पौधे या प्राकृतिक वातावरण के संपर्क में दैनिक समय बिताएँ।',
          'लाल किताब उपाय: पक्षियों को नियमित हरी मूँग की दाल डालें और फिटकरी से दाँत साफ रखें।'
        ],
        improvementStepsEn: [
          'Practice 5 minutes of candle-gazing (Trataka) or quiet breath-awareness before sleep.',
          'Shift to your left nostril (Ida breath) whenever mental turbulence surges.',
          'Keep vibrant indoor plants and green accents in your work desk periphery.',
          'Feed soaked green lentils (Moong) to birds on Wednesdays for Mercury clarity.'
        ]
      }
    ],
    [hastarekha, swara, nandiNadi, numerology]
  );

  const filteredSpheres =
    activeSphere === 'all'
      ? lifeSpheres
      : lifeSpheres.filter((s) => s.id === activeSphere);

  const handleOpenDossier = () => {
    setIsDossierOpen(true);
  };

  const handleToggleVoiceReadout = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const spokenText = isEn
      ? `Unified Life Forecast for ${profile.name || 'Seeker'} on ${effectiveDateIso}. Overall index ${unifiedTriForecast.overallScore} percent, ${unifiedTriForecast.verdictLabelEn}. ${unifiedTriForecast.generalLifeImpactEn} ${unifiedTriForecast.executiveSummaryEn}`
      : `${profile.name || 'साधक'} का त्रिसूत्र जीवन पूर्वानुमान। समग्र अंक ${unifiedTriForecast.overallScore} प्रतिशत, ${unifiedTriForecast.verdictLabelHi}। ${unifiedTriForecast.generalLifeImpactHi} ${unifiedTriForecast.executiveSummaryHi}`;
    const utter = new SpeechSynthesisUtterance(spokenText);
    utter.lang = isEn ? 'en-IN' : 'hi-IN';
    utter.rate = 0.96;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const MODE_GROUPS: {
    id: SynthesisModeGroup;
    hi: string;
    en: string;
    icon: string;
    defaultTab: SynthesisSubTab;
    tabs: {
      id: SynthesisSubTab;
      hi: string;
      en: string;
      icon: string;
      hintHi: string;
      hintEn: string;
    }[];
  }[] = [
    {
      id: 'forecast',
      hi: 'पूर्वानुमान, निर्णय व प्रश्न',
      en: 'Forecast, Decisions & Prashna',
      icon: 'insights',
      defaultTab: 'timespan',
      tabs: [
        {
          id: 'timespan',
          hi: 'सर्व-शास्त्र कालखंड निर्णय',
          en: 'All-Shastra Time-Span',
          icon: 'date_range',
          hintHi: 'इंजन: कस्टम तिथि-समय पर सभी १४ शास्त्रों (कुंडली, दशा, गोचर, लाल किताब, KP, नाड़ी, अंक, पंचांग, पक्षी, हस्तरेखा, अंगूठा, आयु, वास्तु) का संयुक्त निर्णय',
          hintEn: 'Engine: Complete 14-Shastra combined analysis & final verdict across your chosen Start -> End DateTime span',
        },
        {
          id: 'triforecast',
          hi: 'त्रिसूत्र जीवन पूर्वानुमान',
          en: 'Unified Life Forecast',
          icon: 'insights',
          hintHi: 'इंजन: विंशोत्तरी दशा + गोचर वेध/कक्ष्या + अष्टकवर्ग BAV/SAV सह-संबंध इंजन',
          hintEn: 'Engines: Vimshottari Dasha + Gochar Vedha/Kakshya + Ashtakavarga BAV/SAV Correlation',
        },
        {
          id: 'consensus',
          hi: 'महा-निर्णय सर्व-सम्मति',
          en: 'Grand Consensus (7-Sys)',
          icon: 'how_to_vote',
          hintHi: 'इंजन: KP + पाराशरी दशा/SAV + लाल किताब १९३९ + नंदी नाड़ी + अंक विद्या + पंच पक्षी + स्वरोदय',
          hintEn: 'Engines: KP + Parashari Dasha/SAV + Lal Kitab 1939 + Nandi Nadi + Numerology + Pakshi + Swara',
        },
        {
          id: 'prashna',
          hi: 'व्यक्तिगत प्रश्न-शास्त्र',
          en: 'Custom Prashna (KP 249)',
          icon: 'help_center',
          hintHi: 'इंजन: KP प्रश्न अंक (१–२४९) + रमल प्रश्नावली + श्री राम शलाका + पंच पक्षी',
          hintEn: 'Engines: KP Horary (1–249) + Ramal + Shri Ram Shalaka + Panch Pakshi',
        },
        {
          id: 'compat',
          hi: 'द्वि-व्यक्ति सामंजस्य',
          en: '2-Person Compatibility',
          icon: 'diversity_1',
          hintHi: 'इंजन: दशा-लय + चन्द्र/सप्तम अष्टकवर्ग + मूलांक + जैमिनी दारकारक',
          hintEn: 'Engines: Active Dasha Overlap + Moon/H7 SAV + Numerology + Jaimini Darakaraka',
        },
        {
          id: 'spheres',
          hi: '४ जीवन क्षेत्र',
          en: '4 Life Spheres',
          icon: 'grid_view',
          hintHi: 'इंजन: हस्तरेखा + नंदी नाड़ी + अंकशास्त्र + स्वरोदय',
          hintEn: 'Engines: Palmistry + Nandi Nadi + Numerology + Swara Vigyan',
        },
      ],
    },
    {
      id: 'timing',
      hi: 'समय, अभिसरण व अतीत सत्यापन',
      en: 'Timing, Convergence & Backtest',
      icon: 'timeline',
      defaultTab: 'timeline12',
      tabs: [
        {
          id: 'timeline12',
          hi: '१२-माह त्रिकाल अभिसरण',
          en: '12-Month Convergence',
          icon: 'timeline',
          hintHi: 'इंजन: दशा+गोचर+अष्टकवर्ग + पर्सनल मंथ अंकशास्त्र + लाल किताब वर्षफल',
          hintEn: 'Engines: Dasha+Gochar+SAV + Numerology Personal Months + Lal Kitab Varshaphal',
        },
        {
          id: 'realtime',
          hi: 'त्रि-घड़ी लाइव पायलट',
          en: 'Live Tri-Clock Pilot',
          icon: 'schedule',
          hintHi: 'इंजन: पंच पक्षी १० याम + ग्रह होरा + इड़ा/पिंगला स्वरोदय लाइव इंजन',
          hintEn: 'Engines: Panch Pakshi 10-Yama + Planetary Hora + Live Ida/Pingala Swara',
        },
        {
          id: 'backtest',
          hi: 'मेरा अतीत जाँचें',
          en: 'Verify My Past',
          icon: 'fact_check',
          hintHi: 'इंजन: ऐतिहासिक विंशोत्तरी दशा + गोचर + साढ़ेसाती + आयु-आधारित लाल किताब वर्षफल',
          hintEn: 'Engines: Historical Dasha + Gochar + Sade Sati + Age-matched Lal Kitab Varshaphal',
        },
        {
          id: 'chougan',
          hi: 'चौगान भाग्य चक्र',
          en: 'Chougan Cross',
          icon: 'explore',
          hintHi: 'इंजन: चौगान चतुष्कोण भाग्य इंजन',
          hintEn: 'Engine: Chougan 4-Corner Destiny Engine',
        },
      ],
    },
    {
      id: 'diagnostics',
      hi: 'निदान, ४३-दिन उपाय व डायरी',
      en: 'Diagnostics, Remedies & Journal',
      icon: 'health_and_safety',
      defaultTab: 'remedies',
      tabs: [
        {
          id: 'remedies',
          hi: '४३-दिन उपाय ट्रैकर',
          en: '43-Day Remedy Tracker',
          icon: 'task_alt',
          hintHi: 'इंजन: विरोध-मुक्त महादशा + लाल किताब + संकट + आयुर्ज्योतिष दैनिक ट्रैकर',
          hintEn: 'Engine: Conflict-checked 43-day Dasha + Lal Kitab + Crisis + Ayur-Jyotish checklist',
        },
        {
          id: 'journal',
          hi: `निर्णय डायरी (${fmt(journalEntries.length)})`,
          en: `Decision Journal (${journalEntries.length})`,
          icon: 'bookmark',
          hintHi: 'सहेजे गए पूर्वानुमान व वास्तविक परिणामों का व्यक्तिगत सत्यापन लॉग',
          hintEn: 'Saved forecasts, decisions & real-life outcome accuracy log',
        },
        {
          id: 'conflicts',
          hi: 'विरोधाभास समाधान',
          en: 'Conflict Resolver',
          icon: 'compare_arrows',
          hintHi: 'इंजन: ५-परत तुलनात्मक निदान (पाराशरी + लाल किताब + KP + आयुर्ज्योतिष + पंच पक्षी/स्वर)',
          hintEn: 'Engines: 5-Layer Cross-Audit (Parashari + Lal Kitab + KP + Ayur-Jyotish + Pakshi/Swara)',
        },
        {
          id: 'karmic',
          hi: 'कर्मिक ऋण व अनुबंध',
          en: 'Karmic Debt Auditor',
          icon: 'history_edu',
          hintHi: 'इंजन: लाल किताब ९-ऋण + महर्षि जैमिनी चर कारक + नंदी नाड़ी राहु-केतु + हस्तरेखा',
          hintEn: 'Engines: Lal Kitab 9-Rins + Jaimini Chara Karakas + Nandi Nadi Axis + Palmistry',
        },
        {
          id: 'crises',
          hi: '८ संकट समाधान',
          en: '8 Crisis Resolver',
          icon: 'health_and_safety',
          hintHi: 'इंजन: पाराशरी भाव ६/८/१२ + लाल किताब + KP कार्येश + आयुर्ज्योतिष त्रिदोष',
          hintEn: 'Engines: Parashari H6/8/12 + Lal Kitab + KP Significators + Ayur-Jyotish Tridosha',
        },
        {
          id: 'teva',
          hi: 'लाल किताब तेवा',
          en: 'Lal Kitab Teva',
          icon: 'menu_book',
          hintHi: 'इंजन: लाल किताब १९३९ विशेष तेवा निदान (अंधा, धर्मी, रतौंधी, बीमार)',
          hintEn: 'Engine: Lal Kitab 1939 Special Teva Diagnostic Engine',
        },
        {
          id: 'forehead',
          hi: 'ललाट सप्त-रेखा',
          en: 'Forehead 7-Lines',
          icon: 'face',
          hintHi: 'इंजन: सामुद्रिक ललाट सप्त-ग्रह रेखा इंजन',
          hintEn: 'Engine: Samudrika Forehead 7-Line Planetary Engine',
        },
        {
          id: 'matrix',
          hi: '१४ विद्या मैट्रिक्स',
          en: '14-Oracle Matrix',
          icon: 'dashboard',
          hintHi: 'इंजन: सभी १४ भविष्य विद्याओं का लाइव संकलित डैशबोर्ड',
          hintEn: 'Engine: All 14 Divinatory Oracles Live Matrix',
        },
      ],
    },
  ];

  const activeGroupObj = MODE_GROUPS.find((g) => g.id === modeGroup) ?? MODE_GROUPS[0];

  const handleSelectGroup = (nextGroup: SynthesisModeGroup) => {
    setModeGroup(nextGroup);
    const target = MODE_GROUPS.find((g) => g.id === nextGroup);
    if (target && !target.tabs.some((t) => t.id === activeTab)) {
      setActiveTab(target.defaultTab);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Grand Cosmic Synthesis Header Banner */}
      <section className="rounded-md border border-amber-800/40 dark:border-amber-500/40 bg-gradient-to-br from-[#FFFBF2] via-[#FAF3E0] to-[#F5EAD0] dark:from-[#201A12] dark:via-[#261E14] dark:to-[#1C1710] p-4 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums tracking-wider uppercase text-amber-800 dark:text-amber-300">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                all_inclusive
              </span>
              <span>
                {isEn
                  ? 'Master Life Resonance & 14-Oracle Synthesis'
                  : 'समग्र जीवन शक्ति व १४ भविष्य विद्या महा-संश्लेषण'}
              </span>
            </div>
            <h2 className="font-headline text-lg sm:text-2xl font-bold text-[#4A2511] dark:text-amber-100 leading-snug">
              {isEn
                ? `${profile.name || 'Seeker'}’s Future Life Compass & Deficiency Diagnostic Center`
                : `${profile.name || 'साधक'} का समग्र भविष्य जीवन चक्र एवं निर्बलता निदान केंद्र`}
            </h2>
            <p className="text-xs sm:text-sm text-[#5C381E] dark:text-amber-200/90 leading-relaxed max-w-3xl">
              {isEn
                ? 'This multi-oracle suite evaluates all 14 classical divinatory disciplines together—synthesizing daily life impacts, vulnerability red flags, and concrete corrective steps into one actionable master roadmap.'
                : 'यह महा-संश्लेषण वैदिक ज्योतिष, लाल किताब, अंकशास्त्र, नंदी नाड़ी, हस्तरेखा, सामुद्रिक एवं प्राण विद्या के १४ सूत्रों को एक साथ जोड़कर आपके दैनिक जीवन पर पड़ने वाले प्रभाव, निर्बलता के खतरे और सुधार की स्पष्ट कार्ययोजना प्रस्तुत करता है।'}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <SmallResultPill
              percentage={overallCosmicIndex}
              label={isEn ? 'Cosmic Resonance' : 'समग्र जीवन शक्ति'}
              tone={overallCosmicIndex >= 80 ? 'good' : overallCosmicIndex <= 60 ? 'caution' : 'mixed'}
              calculationReasonHi={`१४ भविष्य विद्याओं का भारित संश्लेषण: मूलांक-भाग्यांक (${numerology.harmonyScore}%) + नंदी नाड़ी (${nandiNadi.verdict.goodPct}%) + हस्तरेखा (${hastarekha.verdict.goodPct}%) + अंगूठा शास्त्र (${thumbMeta.verdict.goodPct}%) + स्वरोदय प्राण (${swara.verdict.goodPct}%) + चीनी राशि (${chinese.verdict.goodPct}%) + रमल (${ramal.verdict.goodPct}%) का औसत = ${overallCosmicIndex}%`}
              calculationReasonEn={`14-Oracle Weighted Synthesis: Numerology (${numerology.harmonyScore}%) + Nadi (${nandiNadi.verdict.goodPct}%) + Palmistry (${hastarekha.verdict.goodPct}%) + Thumb (${thumbMeta.verdict.goodPct}%) + Swara (${swara.verdict.goodPct}%) + Chinese (${chinese.verdict.goodPct}%) + Ramal (${ramal.verdict.goodPct}%) average = ${overallCosmicIndex}%`}
              calculationFormula={`(${compositeScores.join(' + ')}) / 7 = ${overallCosmicIndex}%`}
              contextTitleHi="समग्र भविष्य विद्या सूचकांक"
              contextTitleEn="Master Cosmic Resilience Index"
              size="md"
              showProgressBar={true}
            />

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={handleToggleVoiceReadout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-800/60 dark:border-amber-500/60 bg-light-surface dark:bg-dark-surface text-[#4A2511] dark:text-amber-200 text-xs font-semibold hover:bg-amber-100/70 dark:hover:bg-amber-900/40 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {isSpeaking ? 'stop_circle' : 'volume_up'}
                </span>
                <span>
                  {isSpeaking
                    ? isEn
                      ? 'Stop Audio'
                      : 'वाणी रोकें'
                    : isEn
                      ? 'Listen Forecast'
                      : 'पूर्वानुमान सुनें'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenDossier}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-800/60 dark:border-amber-500/60 bg-[#F4E3C1] dark:bg-amber-900/40 text-[#4A2511] dark:text-amber-200 text-xs font-semibold hover:bg-amber-200/80 transition-colors shadow-xs cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  description
                </span>
                <span>{isEn ? 'Printable Dossier' : 'प्रिंट महा-दस्तावेज़'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Natal Coordinates Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-amber-800/20 dark:border-amber-500/20 text-xs">
          <div className="flex flex-col">
            <span className="text-[10px] text-[#7A4E2B] dark:text-amber-300/80">
              {isEn ? 'Driver & Destiny' : 'मूलांक व भाग्यांक'}
            </span>
            <span className="font-mono tabular-nums font-bold text-[#4A2511] dark:text-amber-200">
              {fmt(numerology.mulank)} / {fmt(numerology.bhagyank)} ({numerology.mulankProfile.planetHi})
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] text-[#7A4E2B] dark:text-amber-300/80">
              {isEn ? 'Ascendant & Moon' : 'लग्न व जन्म राशि'}
            </span>
            <span className="font-semibold text-[#4A2511] dark:text-amber-200 truncate">
              {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] text-[#7A4E2B] dark:text-amber-300/80">
              {isEn ? 'Birth Nakshatra' : 'जन्म नक्षत्र व चरण'}
            </span>
            <span className="font-semibold text-[#4A2511] dark:text-amber-200 truncate">
              {kundali.avakahada.janmaNakshatraHi} (चरण {fmt(kundali.avakahada.janmaPada)})
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] text-[#7A4E2B] dark:text-amber-300/80">
              {isEn
                ? isTimeTravelActive
                  ? `Simulated Dasha (${effectiveDateIso})`
                  : 'Active Dasha'
                : isTimeTravelActive
                  ? `सिम्युलेटेड दशा (${effectiveDateIso})`
                  : 'वर्तमान महादशा'}
            </span>
            <span className="font-semibold text-[#4A2511] dark:text-amber-200 truncate">
              {effectiveDasha.activeMahadasha.planet.nameHi} - {effectiveDasha.activeAntardasha.planet.nameHi}
            </span>
          </div>
        </div>

        {/* Date / Future Time-Travel Simulator Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-amber-800/20 dark:border-amber-500/20 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-[#4A2511] dark:text-amber-200">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                event_upcoming
              </span>
              <span>{isEn ? 'Time-Travel Forecast Date:' : 'भविष्य तिथि सिम्युलेटर:'}</span>
            </span>
            <input
              type="date"
              value={effectiveDateIso}
              onChange={(e) => setSimDateStr(e.target.value)}
              aria-label={isEn ? 'Simulate forecast date' : 'भविष्य तिथि चुनें'}
              className="px-2 py-1 rounded border border-amber-800/40 dark:border-amber-500/40 bg-light-surface dark:bg-dark-surface font-mono tabular-nums text-xs text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { labelHi: 'आज', labelEn: 'Today', days: 0 },
              { labelHi: '+३० दिन', labelEn: '+30d', days: 30 },
              { labelHi: '+६ माह', labelEn: '+6m', days: 180 },
              { labelHi: '+१ वर्ष', labelEn: '+1y', days: 365 },
            ].map((preset) => {
              const targetIso = preset.days === 0 ? '' : addDaysToIso(selectedDate, preset.days);
              const isSelectedPreset =
                (preset.days === 0 && !isTimeTravelActive) ||
                (preset.days > 0 && simDateStr === targetIso);
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => setSimDateStr(targetIso)}
                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelectedPreset
                      ? 'bg-[#4A2511] dark:bg-amber-400 text-amber-50 dark:text-[#1F150A]'
                      : 'border border-amber-800/35 dark:border-amber-500/35 bg-light-surface/80 dark:bg-dark-surface/80 text-[#4A2511] dark:text-amber-200 hover:border-amber-700'
                  }`}
                >
                  {isEn ? preset.labelEn : preset.labelHi}
                </button>
              );
            })}
            {isTimeTravelActive && (
              <span className="text-[11px] font-mono tabular-nums font-semibold text-amber-900 dark:text-amber-300">
                · {isEn ? 'Live Simulated Sky Active' : 'भविष्य आकाश सक्रिय'}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* 2. Clean 3-Group Mode Navigation + Focused Sub-Tab Bar */}
      <div className="flex flex-col gap-2">
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
          role="tablist"
          aria-label={isEn ? 'Synthesis Mode Groups' : 'महा-संश्लेषण मुख्य समूह'}
        >
          {MODE_GROUPS.map((grp) => {
            const isActiveGroup = grp.id === modeGroup;
            return (
              <button
                key={grp.id}
                type="button"
                role="tab"
                aria-selected={isActiveGroup}
                onClick={() => handleSelectGroup(grp.id)}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isActiveGroup
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {grp.icon}
                </span>
                <span>{isEn ? grp.en : grp.hi}</span>
              </button>
            );
          })}
        </div>

        <nav
          aria-label={isEn ? 'Maha Synthesis Sub-Navigation' : 'महा-संश्लेषण उप-मेनू'}
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
        >
          {activeGroupObj.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              title={isEn ? tab.hintEn : tab.hintHi}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {tab.icon}
              </span>
              <span>{isEn ? tab.en : tab.hi}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* COMPLETE ALL-14-SHASTRA CUSTOM DATE-TIME SPAN ENGINE */}
      {activeTab === 'timespan' && (
        <AllShastraTimeSpanView
          kundali={kundali}
          ashtakavargaReport={ashtakavargaReport}
          profile={profile}
          birthCity={birthCity}
          currentCity={panchang.city}
          selectedDate={selectedDate}
          languageMode={languageMode}
          onSaveToJournal={handleSaveToJournal}
          onChangeSubView={onChangeSubView}
        />
      )}

      {/* DEEP TRI-SYNTHESIS UNIFIED LIFE FORECAST (DASHA × GOCHAR × ASHTAKAVARGA) */}
      {activeTab === 'triforecast' && (
        <UnifiedTriSynthesisForecastView
          report={unifiedTriForecast}
          languageMode={languageMode}
          targetDateIso={effectiveDateIso}
          onSaveToJournal={handleSaveToJournal}
          onJumpToKundaliSubView={onJumpToKundaliSubView}
        />
      )}

      {/* MULTI-REPORT CROSS-SYNTHESIS PANELS */}
      {activeTab === 'consensus' && (
        <GrandConsensusDecisionPanel
          decisions={consensusDecisions}
          languageMode={languageMode}
          targetDateIso={effectiveDateIso}
          onChangeSubView={onChangeSubView}
          onSaveToJournal={handleSaveToJournal}
        />
      )}

      {activeTab === 'prashna' && (
        <PrashnaQuestionPanel
          kundali={kundali}
          pakshiSchedule={pakshiSchedule}
          activeNostril={activeNostril}
          refDate={effectiveDate}
          languageMode={languageMode}
          onSaveToJournal={handleSaveToJournal}
        />
      )}

      {activeTab === 'compat' && (
        <TwoPersonCompatibilityPanel
          personAName={profile.name}
          kundaliA={kundali}
          dashaA={effectiveDasha}
          ashtakavargaA={ashtakavargaReport}
          numerologyA={numerology}
          savedProfiles={savedProfiles}
          activeProfileId={activeProfileId}
          referenceDate={effectiveDate}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'backtest' && (
        <HistoricalBacktesterPanel
          kundali={kundali}
          ashtakavargaReport={ashtakavargaReport}
          birthDateStr={profile.birthDateStr}
          birthTimeStr={profile.birthTimeStr}
          birthCity={birthCity}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'remedies' && (
        <Unified43DayRemedyTrackerPanel
          dasha={effectiveDasha}
          lalKitabSuite={lalKitabSuite}
          crises={eightCrises}
          ayurJyotish={ayurJyotish}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'journal' && (
        <DecisionJournalPanel
          entries={journalEntries}
          onUpdateEntry={handleUpdateJournal}
          onDeleteEntry={handleDeleteJournal}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'conflicts' && (
        <DiscrepancyResolverPanel
          report={discrepancyReport}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'timeline12' && (
        <TripleConvergenceTimelinePanel
          months={convergence12Months}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'karmic' && (
        <KarmicDebtAuditorPanel
          audit={karmicAudit}
          languageMode={languageMode}
        />
      )}

      {activeTab === 'crises' && (
        <EightCrisisResolutionPanel
          crises={eightCrises}
          languageMode={languageMode}
        />
      )}

      {/* 3. SUB-TAB 1: 4 CORE LIFE SPHERES DIAGNOSTICS */}
      {activeTab === 'spheres' && (
        <section className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? '4 Core Life Spheres: Daily Impact, Deficiency Risks & Corrective Roadmaps'
                  : '४ प्रमुख जीवन क्षेत्र: दैनिक जीवन प्रभाव, निर्बलता के खतरे एवं सुधार कार्ययोजना'}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Select a domain to examine real-world daily behavior, red flags when afflicted, and practical improvement steps.'
                  : 'प्रत्येक क्षेत्र के वास्तविक दैनिक प्रभाव, निर्बल होने पर आने वाली समस्याओं और सुधार उपायों का गहन अध्ययन करें।'}
              </p>
            </div>

            {/* Sphere Filter Chips */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', hi: 'सभी ४ क्षेत्र', en: 'All 4 Areas' },
                { id: 'health', hi: 'आरोग्य व स्फूर्ति', en: 'Health & Vitality' },
                { id: 'career', hi: 'आजीविका व धन', en: 'Career & Wealth' },
                { id: 'marriage', hi: 'दांपत्य व संबंध', en: 'Marriage & Family' },
                { id: 'mind', hi: 'मानसिक शांति', en: 'Mental Peace' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveSphere(f.id as typeof activeSphere)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    activeSphere === f.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                  }`}
                >
                  {isEn ? f.en : f.hi}
                </button>
              ))}
            </div>
          </div>

          {/* Life Sphere Diagnostic Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSpheres.map((sphere) => (
              <article
                key={sphere.id}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3 shadow-xs"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary p-1.5 rounded-md bg-light-primary/10 dark:bg-dark-primary/10" aria-hidden="true">
                      {sphere.icon}
                    </span>
                    <div className="flex flex-col">
                      <h4 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? sphere.titleEn : sphere.titleHi}
                      </h4>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? `Governed by: ${sphere.rulerEn}` : `संचालक शक्ति: ${sphere.rulerHi}`}
                      </span>
                    </div>
                  </div>

                  <SmallResultPill
                    percentage={sphere.score}
                    label={isEn ? 'Strength' : 'बल'}
                    tone={sphere.score >= 82 ? 'good' : sphere.score <= 65 ? 'caution' : 'mixed'}
                    contextTitleHi={sphere.titleHi}
                    contextTitleEn={sphere.titleEn}
                    showProgressBar={true}
                  />
                </div>

                {/* Day-to-Day Life Impact */}
                <div className="flex flex-col gap-1 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-light-primary dark:text-dark-primary">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      calendar_month
                    </span>
                    <span>{isEn ? 'Day-to-Day Life Impact:' : 'दैनिक जीवन में वास्तविक प्रभाव:'}</span>
                  </div>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pl-5">
                    {isEn ? sphere.dayToDayImpactEn : sphere.dayToDayImpactHi}
                  </p>
                </div>

                {/* Problems if not powerful */}
                <div className="flex flex-col gap-1 text-xs rounded border border-rose-700/25 dark:border-rose-400/25 bg-rose-700/5 dark:bg-rose-400/5 p-2.5">
                  <div className="flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-300">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      error_outline
                    </span>
                    <span>
                      {isEn
                        ? 'Problems if this area is weak / afflicted:'
                        : 'यदि यह क्षेत्र निर्बल हो तो क्या संकट या परेशानियाँ आती हैं?'}
                    </span>
                  </div>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pl-5">
                    {isEn ? sphere.deficiencyRisksEn : sphere.deficiencyRisksHi}
                  </p>
                </div>

                {/* Action Plan: What should be done */}
                <div className="flex flex-col gap-1.5 text-xs pt-1">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>
                      {isEn
                        ? 'What should be done to improve this? (Remedial Action Plan):'
                        : 'सुधार व सशक्तिकरण हेतु क्या करें? (शास्त्रीय कार्ययोजना):'}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1 pl-5 list-disc text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {(isEn ? sphere.improvementStepsEn : sphere.improvementStepsHi).map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. SUB-TAB 2: CHOUGAN 4-CORNER DESTINY CROSS */}
      {activeTab === 'chougan' && (
        <section className="flex flex-col gap-4">
          <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
              <div className="flex flex-col">
                <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Chougan / 4-Corner Destiny Cross (चौगान भाग्य चक्र)' : 'चौगान भाग्य चक्र · चार दिशाओं का जीवन संतुलन'}
                </h3>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Synthesizes East (Identity), South (Work/Karma), West (Fortune/Partners), and North (Sanctuary/Moksha).'
                    : 'पूर्व (आत्म-प्रतिष्ठा), दक्षिण (कर्म व आजीविका), पश्चिम (भाग्य व साझेदारी), और उत्तर (शांति व गृह-सुख) का समग्र समन्वय।'}
                </span>
              </div>

              <SmallResultPill
                percentage={chougan.overallBalanceScore}
                label={isEn ? 'Cross Balance' : 'चक्र संतुलन'}
                tone={chougan.overallBalanceScore >= 80 ? 'good' : 'mixed'}
                calculationReasonHi={chougan.synthesisHi}
                calculationReasonEn={chougan.synthesisEn}
                contextTitleHi="चौगान भाग्य चक्र"
                contextTitleEn="Chougan Destiny Cross"
                showProgressBar={true}
              />
            </div>

            <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? chougan.synthesisEn : chougan.synthesisHi}
            </p>

            {/* 4 Corners Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
              {chougan.corners.map((corner) => (
                <div
                  key={corner.direction}
                  className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col gap-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2">
                    <div>
                      <h4 className="font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? corner.titleEn : corner.titleHi}
                      </h4>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? corner.domainEn : corner.domainHi}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                      {fmt(corner.score)}%
                    </span>
                  </div>

                  <div>
                    <strong className="text-light-primary dark:text-dark-primary">
                      {isEn ? 'Day-to-Day Impact: ' : 'दैनिक जीवन प्रभाव: '}
                    </strong>
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? corner.dayToDayImpactEn : corner.dayToDayImpactHi}
                    </span>
                  </div>

                  <div className="rounded border border-rose-700/20 bg-rose-700/5 p-2">
                    <strong className="text-rose-800 dark:text-rose-300">
                      {isEn ? 'If Weak: ' : 'निर्बल होने पर संकट: '}
                    </strong>
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? corner.deficiencyRisksEn : corner.deficiencyRisksHi}
                    </span>
                  </div>

                  <div>
                    <strong className="text-emerald-800 dark:text-emerald-300">
                      {isEn ? 'Remedial Steps: ' : 'सुधार उपाय: '}
                    </strong>
                    <ul className="list-disc pl-4 mt-0.5 flex flex-col gap-0.5 text-light-on-surface dark:text-dark-on-surface">
                      {(isEn ? corner.improvementStepsEn : corner.improvementStepsHi).map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. SUB-TAB 3: LAL KITAB SPECIAL TEVA DIAGNOSTICS */}
      {activeTab === 'teva' && (
        <section className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Lal Kitab Special Teva Diagnostics (लाल किताब तेवा व फरमान निदान)' : 'लाल किताब विशेष तेवा निदान · धर्मी, अंधा, रतौंधी व बीमार तेवा'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Classical 1939 Lal Kitab diagnostic classifications determining congenital strengths, vulnerable blind spots, and household remedies.'
                : 'पंडित रूपचंद जोशी (१९३९) की मूल लाल किताब अनुसार जन्म-कुंडली के विशेष तेवा प्रकार, संकट के कारण एवं अचूक घरेलू उपाय।'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {tevaDiagnostics.map((teva) => (
              <div
                key={teva.id}
                className={`rounded-md border p-4 flex flex-col gap-2.5 text-xs ${
                  teva.active
                    ? 'border-amber-800/60 dark:border-amber-500/60 bg-amber-50/60 dark:bg-amber-950/30'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2">
                  <div>
                    <h4 className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? teva.titleEn : teva.titleHi}
                    </h4>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? teva.conditionEn : teva.conditionHi}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      teva.active
                        ? 'bg-amber-700/20 text-amber-900 dark:text-amber-200 border border-amber-700/30'
                        : 'bg-light-surface-container-high text-light-on-surface-variant'
                    }`}
                  >
                    {isEn ? teva.badgeEn : teva.badgeHi}
                  </span>
                </div>

                <div>
                  <strong className="text-light-primary dark:text-dark-primary">
                    {isEn ? 'Life Expression: ' : 'जीवन प्रभाव: '}
                  </strong>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? teva.lifeEffectEn : teva.lifeEffectHi}
                  </span>
                </div>

                <div className="rounded border border-rose-700/20 bg-rose-700/5 p-2">
                  <strong className="text-rose-800 dark:text-rose-300">
                    {isEn ? 'Deficiency Risk: ' : 'यदि उपाय न हो तो संकट: '}
                  </strong>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? teva.deficiencyRisksEn : teva.deficiencyRisksHi}
                  </span>
                </div>

                <div className="rounded border border-emerald-700/20 bg-emerald-700/5 p-2">
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Lal Kitab Household Remedy: ' : 'लाल किताब घरेलू टोटका/उपाय: '}
                  </strong>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? teva.householdRemedyEn : teva.householdRemedyHi}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. SUB-TAB 4: SAMUDRIKA FOREHEAD 7-LINE READER */}
      {activeTab === 'forehead' && (
        <section className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Samudrika Forehead 7-Line Reader (ललाट सप्त-रेखा शास्त्र)' : 'सामुद्रिक ललाट सप्त-रेखा शास्त्र · माथे की ७ ग्रहों की रेखाएँ'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Ancient Indian body-reading maps seven horizontal planetary bands across the forehead from hairline to brows.'
                : 'प्राचीन भारतीय सामुद्रिक शास्त्र अनुसार केश सीमा से लेकर भौहों तक माथे की सात क्षैतिज रेखाएँ सात ग्रहों के प्रभाव व चरित्र को दर्शाती हैं।'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {foreheadLines.map((line) => (
              <div
                key={line.planetKey}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 flex flex-col gap-2 text-xs shadow-xs"
              >
                <div className="flex items-start justify-between gap-1.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2">
                  <div>
                    <h4 className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? line.nameEn : line.nameHi}
                    </h4>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? line.positionEn : line.positionHi}
                    </span>
                  </div>
                  <SmallResultPill
                    percentage={line.score}
                    label=""
                    tone={line.score >= 82 ? 'good' : 'mixed'}
                    contextTitleHi={line.nameHi}
                    contextTitleEn={line.nameEn}
                    showProgressBar={false}
                  />
                </div>

                <div>
                  <strong className="text-light-primary dark:text-dark-primary">
                    {isEn ? 'Daily Life Impact: ' : 'दैनिक जीवन प्रभाव: '}
                  </strong>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? line.dayToDayImpactEn : line.dayToDayImpactHi}
                  </span>
                </div>

                <div className="rounded border border-rose-700/20 bg-rose-700/5 p-2">
                  <strong className="text-rose-800 dark:text-rose-300">
                    {isEn ? 'If Broken/Weak: ' : 'रेखा खंडित होने पर संकट: '}
                  </strong>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? line.deficiencyRisksEn : line.deficiencyRisksHi}
                  </span>
                </div>

                <div className="text-[11px] text-emerald-800 dark:text-emerald-300 pt-1 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                  <strong>{isEn ? 'Remedy: ' : 'सुधार उपाय: '}</strong>
                  <span>{isEn ? line.remedyEn : line.remedyHi}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. SUB-TAB 5: UPGRADED LIVE 24-HOUR TRI-CLOCK PILOT (PAKSHI + HORA + SWARA) */}
      {activeTab === 'realtime' && (
        <LiveTriClockPilotPanel
          pilot={liveTriClockPilot}
          languageMode={languageMode}
        />
      )}

      {/* 8. SUB-TAB 6: 14-ORACLE MATRIX GRID */}
      {activeTab === 'matrix' && (
        <section className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            <div>
              <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '14 Future Prediction Disciplines · Live Status Matrix' : '१४ भविष्य विद्याएँ · लाइव स्थिति मैट्रिक्स'}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Click on any oracle to directly open its specialized calculation engine and remedies.'
                  : 'किसी भी विद्या पर क्लिक करके उसके विस्तृत गणना इंजन और व्यक्तिगत उपायों पर सीधे जाएँ।'}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? '14 Active Systems Synced' : '१४ प्रणालियाँ सक्रिय रूप से संयोजित'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {BHAVISHYA_VIDYA_TABS.map((tab) => {
              const score =
                tab.id === 'kundali-jyotish'
                  ? unifiedTriForecast.overallScore
                  : tab.id === 'lal-kitab'
                    ? lalKitabSuite.nekScorePct
                    : tab.id === 'panch-pakshi'
                      ? pakshiSchedule.currentSlot.activity.strengthPct
                      : tab.id === 'ganitiya-ank'
                        ? numerology.harmonyScore
                        : tab.id === 'nandi-nadi'
                          ? nandiNadi.verdict.goodPct
                          : tab.id === 'hastarekha'
                            ? hastarekha.verdict.goodPct
                            : tab.id === 'angootha'
                              ? thumbMeta.verdict.goodPct
                              : tab.id === 'chinese'
                                ? chinese.verdict.goodPct
                                : tab.id === 'prana'
                                  ? swara.verdict.goodPct
                                  : tab.id === 'ramal-shalaka'
                                    ? ramal.verdict.goodPct
                                    : overallCosmicIndex;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeSubView(tab.id)}
                  className="group p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:border-light-primary/80 dark:hover:border-dark-primary/80 text-left flex flex-col justify-between gap-2 transition-all hover:shadow-xs cursor-pointer select-none motion-reduce:transition-none"
                >
                  <div className="flex items-start justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[17px] text-light-primary dark:text-dark-primary group-hover:scale-110 transition-transform motion-reduce:transition-none" aria-hidden="true">
                        {tab.icon}
                      </span>
                      <span className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface truncate">
                        {isEn ? tab.en : tab.hi}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] font-bold text-light-primary dark:text-dark-primary shrink-0">
                      {fmt(score)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                    <span className="truncate">
                      {tab.id === 'ganitiya-ank'
                        ? `मूलांक ${fmt(numerology.mulank)} · भाग्यांक ${fmt(numerology.bhagyank)}`
                        : tab.id === 'nandi-nadi'
                          ? `पत्रांक ${nandiNadi.palmLeafCode}`
                          : tab.id === 'prana'
                            ? `स्वर: ${swara.nadiHi.split(' ')[0]}`
                            : tab.id === 'chinese'
                              ? `${chinese.yearElement.hi} ${chinese.animal.nameHi}`
                              : 'व्यक्तिगत विश्लेषण'}
                    </span>
                    <span className="material-symbols-outlined text-[13px] group-hover:translate-x-0.5 transition-transform motion-reduce:transition-none" aria-hidden="true">
                      arrow_forward
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Structured Printable Executive Forecast Dossier Modal */}
      <BhavishyaForecastDossierModal
        open={isDossierOpen}
        onClose={() => setIsDossierOpen(false)}
        seekerName={profile.name}
        targetDateIso={effectiveDateIso}
        kundali={kundali}
        unifiedForecast={unifiedTriForecast}
        convergence12Months={convergence12Months}
        languageMode={languageMode}
      />

      {/* 9. Complete Printable / Exportable Archive Styles */}
      <style>{`
        @media print {
          body {
            background: #fff !important;
            color: #000 !important;
          }
          nav, header, button, .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
