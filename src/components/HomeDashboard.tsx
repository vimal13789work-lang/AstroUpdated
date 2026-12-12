import React, { useEffect, useMemo, useState } from 'react';
import {
  PanchangData,
  calculateChandraGochar,
  formatTimeShortHi,
  resolveActiveHora,
} from '../lib/vedicPanchang';
import {
  RASHI_META_TABLE,
  computeDailyRashifal,
} from '../lib/dailyRashifal';
import { getUpcomingVedicFestivals } from '../lib/vedicFestivals';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
} from '../lib/vedicBehaviour';
import { useUserProfile } from '../context/UserProfileContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { AppLanguageMode } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import {
  DEFAULT_WIDGET_SPANS,
  HOMEPAGE_BLOCK_MAP,
  HOMEPAGE_BLOCK_REGISTRY,
  HOMEPAGE_ROLE_PRESETS,
  HomepageBlockId,
} from '../types/homepageConfig';
import { DraggableDashboardWidget } from './dashboard/DraggableDashboardWidget';
import { SolarMuhuratDialCard } from './SolarMuhuratDialCard';
import { DayRibbonTimeline } from './panchang/DayRibbonTimeline';
import { InstantActionAdvisorCard } from './panchang/InstantActionAdvisorCard';
import { PersonalDailyVedicScorecard } from './common/PersonalDailyVedicScorecard';
import { DashaPsychologyInsightCard } from './dashboard/DashaPsychologyInsightCard';
import { DashaTimelineCard } from './dashboard/DashaTimelineCard';
import { CosmicAlignmentWidgets } from './dashboard/CosmicAlignmentWidgets';
import { MonthlyCosmicTrendCard } from './dashboard/MonthlyCosmicTrendCard';
import { CosmicTransitMapCard } from './dashboard/CosmicTransitMapCard';
import { MuhuratDecisionPlannerCard } from './dashboard/MuhuratDecisionPlannerCard';
import { MoodDashaCorrelationCard } from './dashboard/MoodDashaCorrelationCard';
import { GuidedSadhanaSessionModal } from './dashboard/GuidedSadhanaSessionModal';
import { AntardashaTransitionAlertBanner } from './dashboard/AntardashaTransitionAlertBanner';
import { evaluateAntardashaTransitionAlert } from '../lib/antardashaTransitionAlert';
import { DEEP_DASHA_PLANET_PROFILES } from '../lib/vedicDashaPsychology';
import { generateOfflineAcharyaQa } from '../lib/offlineClientEngine';
import { WhatsAppMorningBulletinModal } from './share/WhatsAppMorningBulletinModal';
import { MorningAudioBriefingBar } from './common/MorningAudioBriefingBar';
import { StudioTemplateMode } from './share/VisualShareCardStudio';
import {
  computeLiveWindowCountdown,
  computeTarabalaAndChandrabala,
  getVedicSandhyaSalutation,
} from '../lib/dailyTimingIntelligence';
import { getPlanetNameEn } from '../lib/dashaTransitionEngine';
import { formatDigits } from '../lib/numeralUtils';
import { buildDailyLaymanAndLalKitabGuide } from '../lib/lalKitabDeepEngine';
import { LaymanAnalysisVerdictStrip } from './common/LaymanAnalysisVerdictStrip';

interface HomeDashboardProps {
  panchang: PanchangData;
  selectedDate: Date;
  onShiftDate: (deltaDays: number) => void;
  onResetToday?: () => void;
  nowMinutes: number;
  customTimeMinutes?: number | null;
  onChangeCustomTimeMinutes?: (minutes: number | null) => void;
  languageMode: AppLanguageMode;
  onNavigate: (tab: WorkspaceTabId) => void;
  onOpenHomepageBuilder?: () => void;
  onEditBirthProfile?: () => void;
  behaviourLogs: BehaviourCheckInEntry[];
  onQuickMoodLog: (mood: BehaviourMoodId) => void;
  onOpenShareStudio: (mode?: StudioTemplateMode) => void;
}

const WEEKDAY_MANTRAS: {
  planetHi: string;
  planetEn: string;
  mantra: string;
  meaningHi: string;
  meaningEn: string;
}[] = [
  {
    planetHi: 'सूर्य बीज',
    planetEn: 'Surya Beej',
    mantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    meaningHi: 'आत्मबल, स्पष्टता और प्रातःकालीन प्राण-ऊर्जा का जागरण।',
    meaningEn: 'Awakens clarity, vitality, and steady leadership energy.',
  },
  {
    planetHi: 'चन्द्र बीज',
    planetEn: 'Chandra Beej',
    mantra: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः',
    meaningHi: 'मानसिक चंचलता को शांत कर भावनात्मक संतुलन देता है।',
    meaningEn: 'Calms mental restlessness and steadies emotional rhythm.',
  },
  {
    planetHi: 'मंगल बीज',
    planetEn: 'Mangal Beej',
    mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    meaningHi: 'साहस, संकल्प और ऊर्जा को रचनात्मक दिशा देता है।',
    meaningEn: 'Channels courage and high drive into constructive action.',
  },
  {
    planetHi: 'बुध बीज',
    planetEn: 'Budha Beej',
    mantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    meaningHi: 'विवेक, एकाग्रता और मधुर संवाद क्षमता बढ़ाता है।',
    meaningEn: 'Sharpens intellect, focus, and articulate communication.',
  },
  {
    planetHi: 'गुरु बीज',
    planetEn: 'Guru Beej',
    mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    meaningHi: 'ज्ञान, धैर्य और शुभ निर्णयों के लिए मार्गदर्शन देता है।',
    meaningEn: 'Cultivates wisdom, patience, and ethical perspective.',
  },
  {
    planetHi: 'शुक्र बीज',
    planetEn: 'Shukra Beej',
    mantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    meaningHi: 'सौंदर्य, सौहार्द और पारिवारिक सामंजस्य का पोषण करता है।',
    meaningEn: 'Nurtures harmony, gratitude, and creative refinement.',
  },
  {
    planetHi: 'शनि बीज',
    planetEn: 'Shani Beej',
    mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    meaningHi: 'अनुशासन, कर्मनिष्ठा और दीर्घकालिक स्थिरता प्रदान करता है।',
    meaningEn: 'Builds discipline, resilience, and grounded perseverance.',
  },
];

const WEEKDAY_EN = [
  'Ravivara · Sunday',
  'Somavara · Monday',
  'Mangalavara · Tuesday',
  'Budhavara · Wednesday',
  'Guruvara · Thursday',
  'Shukravara · Friday',
  'Shanivara · Saturday',
];

const STORAGE_JAPA_KEY = 'astropi_daily_japa_v1';
const STORAGE_SADHANA_DAYS_KEY = 'astropi_sadhana_days_v1';
const STORAGE_DISMISSED_ANTAR_ALERTS_KEY = 'astropi_dismissed_antar_alerts_v1';
const STORAGE_HOME_DENSITY_KEY = 'astropi_home_density_v1';
const STORAGE_DISMISS_PROFILE_NUDGE_KEY = 'astropi_dismiss_profile_nudge_v1';

const COMPACT_SECONDARY_BLOCKS = new Set<HomepageBlockId>([
  'monthly-cosmic-trend',
  'cosmic-transit-map',
  'dasha-timeline',
  'mood-correlation',
  'jyotish-qa',
  'vedic-insights',
  'astronomy-fact',
  'lunar-phase-calendar',
]);

function loadInitialDensityMode(): 'deep' | 'compact' {
  try {
    const raw = localStorage.getItem(STORAGE_HOME_DENSITY_KEY);
    return raw === 'compact' ? 'compact' : 'deep';
  } catch {
    return 'deep';
  }
}

function loadDismissedAntarAlerts(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_DISMISSED_ANTAR_ALERTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function loadJapaCount(dateKey: string): number {
  try {
    const raw = localStorage.getItem(STORAGE_JAPA_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { dateKey?: string; count?: number };
    return parsed.dateKey === dateKey && typeof parsed.count === 'number'
      ? parsed.count
      : 0;
  } catch {
    return 0;
  }
}

function loadSadhanaDays(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SADHANA_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  panchang,
  selectedDate,
  onShiftDate,
  nowMinutes,
  languageMode,
  onNavigate,
  onEditBirthProfile,
  behaviourLogs,
  onQuickMoodLog,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const {
    profile,
    savedProfiles,
    activeProfileId,
    completedRemedyIds,
    kundali,
    dasha,
    ashtakavargaReport,
    doshReport,
    yogasReport,
  } = useUserProfile();
  const {
    numeralStyle,
    homepageConfig,
    widgetSpans,
    canUndoHomepageLayout,
    toggleHomepageBlock,
    reorderHomepageBlockById,
    moveHomepageBlockByStep,
    cycleWidgetSpan,
    setAllHomepageBlocks,
    applyHomepagePreset,
    undoHomepageLayout,
    resetHomepageConfig,
  } = useAppSettings();
  const dateKey = getDateKey(selectedDate);

  const sandhyaSalutation = useMemo(
    () => getVedicSandhyaSalutation(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const dailyLaymanGuide = useMemo(
    () => buildDailyLaymanAndLalKitabGuide(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );
  const personalBala = useMemo(
    () => computeTarabalaAndChandrabala(kundali, panchang),
    [kundali, panchang]
  );
  const liveWindowStatus = useMemo(
    () => computeLiveWindowCountdown(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const [japaCount, setJapaCount] = useState<number>(() => loadJapaCount(dateKey));
  const [sadhanaDays, setSadhanaDays] = useState<string[]>(() => loadSadhanaDays());
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() =>
    loadDismissedAntarAlerts()
  );
  const [densityMode, setDensityMode] = useState<'deep' | 'compact'>(() =>
    loadInitialDensityMode()
  );
  const [isArrangeMode, setIsArrangeMode] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<HomepageBlockId | null>(null);
  const [dropTargetWidgetId, setDropTargetWidgetId] = useState<HomepageBlockId | null>(null);
  const [profileNudgeDismissed, setProfileNudgeDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_DISMISS_PROFILE_NUDGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [guidedSadhanaOpen, setGuidedSadhanaOpen] = useState(false);
  const [previewTransitionAlert, setPreviewTransitionAlert] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [muhuratCardMode, setMuhuratCardMode] = useState<'ribbon' | 'dial'>('ribbon');
  const [copiedQuickKey, setCopiedQuickKey] = useState<'panchang' | 'mantra' | null>(null);
  const [widgetFilterQuery, setWidgetFilterQuery] = useState('');

  const natalMoonPlanet = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon'),
    [kundali.planets]
  );
  const [selectedRashiIdx, setSelectedRashiIdx] = useState<number>(
    () => natalMoonPlanet?.rashiIndex ?? 1
  );

  // Acharya Q&A interactive state
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaError, setQaError] = useState<string | null>(null);

  useEffect(() => {
    setJapaCount(loadJapaCount(dateKey));
  }, [dateKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HOME_DENSITY_KEY, densityMode);
    } catch {
      // ignore
    }
  }, [densityMode]);

  const activeMahaDeepProfile = useMemo(
    () => DEEP_DASHA_PLANET_PROFILES[dasha.activeMahadasha.planet.key],
    [dasha.activeMahadasha.planet.key]
  );

  useEffect(() => {
    const handleHydrated = () => {
      setJapaCount(loadJapaCount(dateKey));
      setSadhanaDays(loadSadhanaDays());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, [dateKey]);

  const handleIncrementJapaBy = (delta: number) => {
    setJapaCount((prev) => {
      const next = prev >= 108 ? delta : Math.min(108, prev + delta);
      try {
        localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: next }));
        window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleIncrementJapa = () => handleIncrementJapaBy(1);

  const handleResetJapa = () => {
    setJapaCount(0);
    try {
      localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: 0 }));
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    } catch {
      // ignore
    }
  };

  const handleCopyQuickText = async (key: 'panchang' | 'mantra', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuickKey(key);
      window.setTimeout(() => setCopiedQuickKey((prev) => (prev === key ? null : prev)), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleTodaySadhana = () => {
    setSadhanaDays((prev) => {
      const exists = prev.includes(dateKey);
      const next = exists
        ? prev.filter((d) => d !== dateKey)
        : [dateKey, ...prev].slice(0, 60);
      try {
        localStorage.setItem(STORAGE_SADHANA_DAYS_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const chandraGochar = useMemo(
    () => calculateChandraGochar(selectedDate, panchang.city, nowMinutes),
    [selectedDate, panchang.city, nowMinutes]
  );

  const dailyRashifal = useMemo(
    () => computeDailyRashifal(panchang, selectedRashiIdx),
    [panchang, selectedRashiIdx]
  );

  const behaviourPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  const upcomingFestivals = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, panchang.city, 30).slice(0, 3),
    [selectedDate, panchang.city]
  );

  const antardashaTransitionAlert = useMemo(
    () => evaluateAntardashaTransitionAlert(dasha, selectedDate, kundali),
    [dasha, selectedDate, kundali]
  );

  const isLiveAlertActive = Boolean(
    antardashaTransitionAlert &&
      antardashaTransitionAlert.isWithinWindow &&
      !dismissedAlertIds.includes(antardashaTransitionAlert.id)
  );
  const showTransitionAlert = Boolean(
    antardashaTransitionAlert && (isLiveAlertActive || previewTransitionAlert)
  );

  const handleDismissTransitionAlert = () => {
    if (previewTransitionAlert) {
      setPreviewTransitionAlert(false);
    }
    if (antardashaTransitionAlert?.isWithinWindow) {
      setDismissedAlertIds((prev) => {
        if (prev.includes(antardashaTransitionAlert.id)) return prev;
        const next = [antardashaTransitionAlert.id, ...prev].slice(0, 20);
        try {
          localStorage.setItem(STORAGE_DISMISSED_ANTAR_ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  const handleTogglePreviewTransitionAlert = () => {
    if (!antardashaTransitionAlert) return;
    if (antardashaTransitionAlert.isWithinWindow) {
      setDismissedAlertIds((prev) => {
        const next = prev.filter((x) => x !== antardashaTransitionAlert.id);
        try {
          localStorage.setItem(STORAGE_DISMISSED_ANTAR_ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPreviewTransitionAlert((prev) => {
      const next = !prev;
      if (next) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return next;
    });
  };

  const activeChoghadiya = useMemo(() => {
    const all = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
    return (
      all.find((w) => nowMinutes >= w.startMinutes && nowMinutes < w.endMinutes) ??
      panchang.dayChoghadiya[0]
    );
  }, [panchang.dayChoghadiya, panchang.nightChoghadiya, nowMinutes]);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');

  const todayMantra = WEEKDAY_MANTRAS[panchang.weekdayIndex] ?? WEEKDAY_MANTRAS[1];
  const todayMoodLogged = behaviourLogs.find((entry) => entry.dateKey === dateKey);

  const recent14Days = useMemo(() => {
    const list: { key: string; isToday: boolean; done: boolean }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - i);
      const k = getDateKey(d);
      list.push({
        key: k,
        isToday: i === 0,
        done: sadhanaDays.includes(k),
      });
    }
    return list;
  }, [selectedDate, sadhanaDays]);

  const completedCount14 = recent14Days.filter((d) => d.done).length;

  const enabledBlockIds = useMemo(
    () => homepageConfig.filter((b) => b.enabled).map((b) => b.id),
    [homepageConfig]
  );

  const handleAskAcharya = async (questionOverride?: string) => {
    const q = (questionOverride ?? qaInput).trim();
    if (!q || qaLoading) return;
    if (questionOverride) setQaInput(questionOverride);
    setQaLoading(true);
    setQaError(null);

    // Instant offline computation on static hosting or offline networks
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const offlineAns = generateOfflineAcharyaQa({
        question: q,
        kundali,
        dasha,
        yogasReport,
        doshReport,
        ashtakavargaReport,
        panchang,
        isEn,
      });
      setQaAnswer(offlineAns.directAnswerHi);
      setQaLoading(false);
      return;
    }

    const timeoutCtrl = new AbortController();
    const timer = window.setTimeout(() => timeoutCtrl.abort(), 3200);

    try {
      const res = await fetch('/api/jyotish-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutCtrl.signal,
        body: JSON.stringify({
          question: q,
          languageMode,
          kundaliContext: {
            lagnaHi: kundali.lagnaRashiNameHi,
            janmaRashiHi: kundali.avakahada.janmaRashiHi,
            janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
            mahadashaHi: dasha.activeMahadasha.planet.nameHi,
            antardashaHi: dasha.activeAntardasha.planet.nameHi,
            todayTithiHi: tithiLimb?.nameHi ?? '',
            todayNakshatraHi: nakshatraLimb?.nameHi ?? '',
            todayMoonRashiHi: panchang.chandraRashiHi,
          },
        }),
      });
      window.clearTimeout(timer);
      const data = (await res.json()) as {
        answerHi?: string;
        answer?: string;
        summaryHi?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Acharya service unavailable');
      } else {
        setQaAnswer(
          data.answerHi ||
            data.answer ||
            data.summaryHi ||
            (isEn ? 'Insight generated.' : 'मार्गदर्शन प्राप्त हुआ।')
        );
      }
    } catch {
      // Deterministic chart-grounded local Parashari answer
      const offlineAns = generateOfflineAcharyaQa({
        question: q,
        kundali,
        dasha,
        yogasReport,
        doshReport,
        ashtakavargaReport,
        panchang,
        isEn,
      });
      setQaAnswer(offlineAns.directAnswerHi);
    } finally {
      window.clearTimeout(timer);
      setQaLoading(false);
    }
  };

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const renderBehaviourPulseCard = () => (
    <article
      key="astropi-behaviour-pulse"
      className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/80 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 dark:from-indigo-950/45 dark:via-dark-surface-container-low dark:to-violet-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5 relative overflow-hidden"
    >
      <header className="flex items-start justify-between gap-2.5 relative z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-sm shadow-indigo-500/25 shrink-0">
            <span className="material-symbols-outlined text-[18px]">psychology</span>
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 flex flex-wrap items-center gap-1">
              <span>{isEn ? 'Behaviour Pulse' : 'व्यवहार पल्स'}</span>
              <span aria-hidden="true" className="text-indigo-400">·</span>
              <span className="font-bold text-indigo-900 dark:text-indigo-200">
                {behaviourPulse.mahadashaNameHi}/{behaviourPulse.antardashaNameHi}
              </span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface leading-tight text-balance truncate">
              {isEn ? behaviourPulse.weatherLabelEn : behaviourPulse.weatherLabelHi}
            </h2>
          </div>
        </div>
        <div className="text-right shrink-0 px-2.5 py-1 rounded-lg bg-white/85 dark:bg-dark-surface-container border border-indigo-200/70 dark:border-indigo-800/70 shadow-2xs">
          <div className="font-mono text-base font-bold tabular-nums text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 leading-none">
            {behaviourPulse.harmonyScore}%
          </div>
          <div className="text-[10px] font-semibold text-indigo-600/80 dark:text-indigo-300/80 mt-0.5 tabular-nums">
            {isEn
              ? `Moon H${behaviourPulse.chandraHouseFromNatal}`
              : `चन्द्र भाव ${behaviourPulse.chandraHouseFromNatal}`}
          </div>
        </div>
      </header>

      <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug relative z-10 font-medium line-clamp-2">
        {isEn ? behaviourPulse.mindToneEn : behaviourPulse.mindToneHi}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs relative z-10">
        <div className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
          <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-0.5 flex items-center gap-1 text-[11px]">
            <span className="material-symbols-outlined text-[14px] text-emerald-600 dark:text-emerald-400">check_circle</span>
            <span>{isEn ? 'Aligned Action' : 'सार्थक अभ्यास'}</span>
          </div>
          <p className="text-emerald-950 dark:text-emerald-100 leading-snug font-medium text-[11px]">
            {isEn ? behaviourPulse.doActionEn : behaviourPulse.doActionHi}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60">
          <div className="font-bold text-rose-800 dark:text-rose-300 mb-0.5 flex items-center gap-1 text-[11px]">
            <span className="material-symbols-outlined text-[14px] text-rose-600 dark:text-rose-400">warning</span>
            <span>{isEn ? 'Watch Out For' : 'सावधानी'}</span>
          </div>
          <p className="text-rose-950 dark:text-rose-100 leading-snug font-medium text-[11px]">
            {isEn ? behaviourPulse.avoidActionEn : behaviourPulse.avoidActionHi}
          </p>
        </div>
      </div>

      {/* 1-Tap Mood Check-in */}
      <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-900/60 flex flex-col gap-1.5 relative z-10">
        <div className="flex items-center justify-between text-[11px] gap-2">
          <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {todayMoodLogged
              ? isEn
                ? `Mood: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelEn}`
                : `आज मनःस्थिति: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelHi}`
              : isEn
                ? 'Quick Mood Check-in:'
                : 'त्वरित मनःस्थिति दर्ज करें:'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('jyotish')}
            className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
          >
            {isEn ? 'Behaviour Hub →' : 'व्यवहार हब →'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((moodKey) => {
            const meta = BEHAVIOUR_MOOD_META[moodKey];
            const isSelected = todayMoodLogged?.mood === moodKey;
            return (
              <button
                key={moodKey}
                type="button"
                onClick={() => onQuickMoodLog(moodKey)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xs'
                    : 'border border-indigo-200/70 dark:border-indigo-800/60 bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                }`}
              >
                {isEn ? meta.labelEn.split(' ')[0] : meta.labelHi.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );

  const renderBlock = (id: HomepageBlockId): React.ReactNode => {
    switch (id) {
      case 'behaviour-pulse':
        return renderBehaviourPulseCard();

      case 'daily-summary':
        return (
          <article
            key={id}
            className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-gradient-to-br from-amber-500/12 via-orange-500/6 to-rose-500/10 dark:from-amber-950/50 dark:via-orange-950/30 dark:to-rose-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5 relative overflow-hidden"
          >
            <header className="flex items-start justify-between gap-2 relative z-10">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-bold shadow-sm shadow-orange-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">wb_sunny</span>
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                    {isEn ? "Today's Panchang" : 'आज का पंचांग'} · {panchang.dateStrHi}
                  </div>
                  <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                    {isEn
                      ? WEEKDAY_EN[panchang.weekdayIndex]
                      : `${panchang.weekdayHi} · ${WEEKDAY_EN[panchang.weekdayIndex].split(' · ')[0]}`}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const summaryText = [
                      `${isEn ? panchang.city.nameEn : panchang.city.nameHi} · ${panchang.dateStrHi} (${panchang.weekdayHi})`,
                      `${isEn ? 'Tithi' : 'तिथि'}: ${tithiLimb?.nameHi ?? '—'}`,
                      `${isEn ? 'Nakshatra' : 'नक्षत्र'}: ${nakshatraLimb?.nameHi ?? '—'}`,
                      abhijit
                        ? `${isEn ? 'Abhijit' : 'अभिजित'}: ${formatTimeShortHi(abhijit.startMinutes)}–${formatTimeShortHi(abhijit.endMinutes)}`
                        : '',
                      rahuKaal
                        ? `${isEn ? 'Rahu Kaal' : 'राहुकाल'}: ${formatTimeShortHi(rahuKaal.startMinutes)}–${formatTimeShortHi(rahuKaal.endMinutes)}`
                        : '',
                      `${isEn ? 'Sunrise / Sunset' : 'सूर्योदय / सूर्यास्त'}: ${formatTimeShortHi(panchang.sunriseMinutes)} – ${formatTimeShortHi(panchang.sunsetMinutes)}`,
                    ]
                      .filter(Boolean)
                      .join('\n');
                    void handleCopyQuickText('panchang', summaryText);
                  }}
                  aria-label={isEn ? 'Copy today Panchang' : 'आज का पंचांग कॉपी करें'}
                  title={isEn ? 'Copy Daily Panchang' : 'दैनिक पंचांग कॉपी करें'}
                  className="w-7 h-7 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-white/85 dark:bg-dark-surface-container flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {copiedQuickKey === 'panchang' ? 'check' : 'content_copy'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onShiftDate(-1)}
                  aria-label={isEn ? 'Previous day' : 'पिछला दिन'}
                  className="w-7 h-7 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-white/85 dark:bg-dark-surface-container flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShiftDate(1)}
                  aria-label={isEn ? 'Next day' : 'अगला दिन'}
                  className="w-7 h-7 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-white/85 dark:bg-dark-surface-container flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                </button>
              </div>
            </header>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 relative z-10 text-[11px]">
              {abhijit && (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300 font-mono tabular-nums">
                  <span className="material-symbols-outlined text-[14px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">verified</span>
                  <span>{isEn ? 'Abhijit' : 'अभिजित'}: {formatTimeShortHi(abhijit.startMinutes)}–{formatTimeShortHi(abhijit.endMinutes)}</span>
                </span>
              )}
              {rahuKaal && (
                <span className="inline-flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-300 font-mono tabular-nums">
                  <span className="material-symbols-outlined text-[14px] text-rose-600 dark:text-rose-400" aria-hidden="true">block</span>
                  <span>{isEn ? 'Rahu Kaal' : 'राहुकाल'}: {formatTimeShortHi(rahuKaal.startMinutes)}–{formatTimeShortHi(rahuKaal.endMinutes)}</span>
                </span>
              )}
            </div>

            <div className="divide-y divide-amber-200/60 dark:divide-amber-800/40 border-y border-amber-200/70 dark:border-amber-800/50 relative z-10 text-xs">
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Tithi' : 'तिथि'}
                </span>
                <div className="text-right flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {tithiLimb?.nameHi}
                  </span>
                  {tithiLimb?.endTimeMinutes !== null &&
                    tithiLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-[11px] tabular-nums text-amber-800 dark:text-amber-300 font-semibold shrink-0">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(tithiLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Nakshatra' : 'नक्षत्र'}
                </span>
                <div className="text-right flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {nakshatraLimb?.nameHi}
                  </span>
                  {nakshatraLimb?.endTimeMinutes !== null &&
                    nakshatraLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-[11px] tabular-nums text-emerald-800 dark:text-emerald-300 font-semibold shrink-0">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(nakshatraLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Yoga / Karana' : 'योग · करण'}
                </span>
                <span className="font-semibold text-[11px] text-light-on-surface dark:text-dark-on-surface truncate">
                  {yogaLimb?.nameHi} · {karanaLimb?.nameHi}
                </span>
              </div>

              <div className="py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Sunrise / Sunset' : 'सूर्योदय · सूर्यास्त'}
                </span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2 relative z-10 text-[11px]">
              <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 font-bold truncate">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
                <span>{isEn ? 'Hora' : 'होरा'}: {activeHoraState.activeHora.nameHi}</span>
              </span>
              <div className="flex items-center gap-2.5 shrink-0">
                {onOpenShareStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenShareStudio('panchang')}
                    className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      auto_awesome_mosaic
                    </span>
                    <span>{isEn ? 'Share' : 'शेयर'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('panchang')}
                  className="inline-flex items-center gap-0.5 font-bold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
                >
                  <span>{isEn ? 'Full Panchang' : 'संपूर्ण पंचांग'}</span>
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </footer>
          </article>
        );

      case 'solar-dial':
        return (
          <div
            key={id}
            className="rounded-2xl border border-orange-300/80 dark:border-orange-800/70 bg-gradient-to-br from-orange-500/10 via-amber-500/5 to-rose-500/10 dark:from-orange-950/40 dark:via-dark-surface-container-low dark:to-rose-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-orange-900 dark:text-orange-200 flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-md bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[14px]">
                    {muhuratCardMode === 'ribbon' ? 'linear_scale' : 'timelapse'}
                  </span>
                </span>
                <span>{isEn ? 'Muhurat Timeline' : 'मुहूर्त दृश्य'}</span>
              </span>
              <div className="flex rounded-lg border border-orange-200 dark:border-orange-800/60 overflow-hidden p-0.5 bg-white/80 dark:bg-dark-surface-container text-[11px]">
                <button
                  type="button"
                  onClick={() => setMuhuratCardMode('ribbon')}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    muhuratCardMode === 'ribbon'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-2xs'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span>{isEn ? '24h Ribbon' : '२४-घंटे'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMuhuratCardMode('dial')}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    muhuratCardMode === 'dial'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-2xs'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span>{isEn ? 'Solar Dial' : 'सौर चक्र'}</span>
                </button>
              </div>
            </div>

            {muhuratCardMode === 'ribbon' ? (
              <DayRibbonTimeline
                panchang={panchang}
                nowMinutes={nowMinutes}
                languageMode={languageMode}
              />
            ) : (
              <SolarMuhuratDialCard
                panchang={panchang}
                nowMinutes={nowMinutes}
                languageMode={languageMode}
              />
            )}

            <InstantActionAdvisorCard
              panchang={panchang}
              nowMinutes={nowMinutes}
              languageMode={languageMode}
              onExploreMuhurat={() => onNavigate('panchang')}
            />
          </div>
        );

      case 'daily-mantra':
        return (
          <article
            key={id}
            className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-orange-500/15 dark:from-amber-950/50 dark:via-yellow-950/30 dark:to-orange-950/40 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5 relative overflow-hidden"
          >
            <header className="flex items-start justify-between gap-2 relative z-10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-sm shadow-orange-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">temple_hindu</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Daily Mantra Japa' : 'दैनिक मंत्र जप'}
                  </h2>
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                    {isEn
                      ? `${todayMantra.planetEn} · 108 Mala`
                      : `${todayMantra.planetHi} · १०८ माला`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyQuickText(
                      'mantra',
                      `${todayMantra.mantra}\n${isEn ? todayMantra.meaningEn : todayMantra.meaningHi}`
                    )
                  }
                  aria-label={isEn ? 'Copy mantra' : 'मंत्र कॉपी करें'}
                  title={isEn ? 'Copy Mantra' : 'मंत्र कॉपी करें'}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 dark:hover:bg-dark-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">
                    {copiedQuickKey === 'mantra' ? 'check' : 'content_copy'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleResetJapa}
                  aria-label={isEn ? 'Reset Japa count' : 'जप रीसेट करें'}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 dark:hover:bg-dark-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">refresh</span>
                </button>
              </div>
            </header>

            <div className="flex flex-col gap-1 relative z-10">
              <p className="font-headline text-base sm:text-lg leading-snug font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-orange-600 to-rose-700 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300">
                {todayMantra.mantra}
              </p>
              <p className="text-[11px] leading-snug text-light-on-surface/90 dark:text-dark-on-surface/90 font-medium line-clamp-2">
                {isEn ? todayMantra.meaningEn : todayMantra.meaningHi}
              </p>
            </div>

            <div className="flex flex-col gap-1.5 relative z-10">
              <div className="h-1.5 w-full rounded-full bg-amber-200/70 dark:bg-amber-900/50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.round((japaCount / 108) * 100))}%` }}
                />
              </div>
              <footer className="pt-1.5 border-t border-amber-200/60 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-1 font-mono tabular-nums">
                  <span className="text-xl font-bold text-amber-800 dark:text-amber-300">
                    {japaCount}
                  </span>
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    / 108{japaCount >= 108 ? ' ✓' : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGuidedSadhanaOpen(true)}
                    className="inline-flex items-center gap-1 px-2 min-h-[34px] rounded-lg border border-amber-500/60 bg-white/85 dark:bg-dark-surface-container text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 text-[11px] font-semibold transition-colors whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      self_improvement
                    </span>
                    <span>{isEn ? 'Guided' : 'साधना'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleIncrementJapaBy(11)}
                    title={isEn ? 'Add 11 beads' : '११ मनके जोड़ें'}
                    className="inline-flex items-center px-2 min-h-[34px] rounded-lg border border-orange-400/70 bg-orange-50/90 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-900/50 font-mono tabular-nums font-bold text-[11px] transition-all active:scale-95 whitespace-nowrap"
                  >
                    {isEn ? '+11' : '+११'}
                  </button>
                  <button
                    type="button"
                    onClick={handleIncrementJapa}
                    className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold transition-all active:scale-95 text-[11px] shadow-sm shadow-orange-500/25 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      touch_app
                    </span>
                    <span>{isEn ? '+1 Bead' : '+१ मनका'}</span>
                  </button>
                </div>
              </footer>
            </div>
          </article>
        );

      case 'daily-rashifal':
        return (
          <article
            key={id}
            className="rounded-2xl border border-rose-200/80 dark:border-rose-800/60 bg-gradient-to-br from-rose-50/70 via-white to-amber-50/60 dark:from-rose-950/35 dark:via-dark-surface-container-low dark:to-amber-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-sm shadow-rose-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">auto_stories</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {dailyRashifal.rashiMeta.nameHi} {isEn ? 'Rashifal' : 'राशिफल'}
                  </h2>
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                    {dailyRashifal.forecast.chandrabalaLabelHi} · {dailyRashifal.forecast.toneHi}
                  </p>
                </div>
              </div>
              <select
                aria-label={isEn ? 'Select Moon Sign' : 'राशि चुनें'}
                value={selectedRashiIdx}
                onChange={(e) => setSelectedRashiIdx(Number(e.target.value))}
                className="rounded-lg border border-amber-300/80 dark:border-amber-700/80 bg-white/90 dark:bg-dark-surface-container px-2 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 shrink-0"
              >
                {RASHI_META_TABLE.map((r) => (
                  <option key={r.rashiIndex} value={r.rashiIndex}>
                    {isEn ? r.nameEn.split(' · ')[0] : r.nameHi}
                  </option>
                ))}
              </select>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60">
                <div className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1 mb-0.5 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-sky-600 dark:text-sky-400">work</span>
                  <span>{isEn ? 'Career' : 'कर्मक्षेत्र'}</span>
                </div>
                <p className="text-sky-950 dark:text-sky-100 leading-snug font-medium text-[11px]">
                  {dailyRashifal.forecast.careerHi}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 mb-0.5 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-emerald-600 dark:text-emerald-400">payments</span>
                  <span>{isEn ? 'Finance' : 'अर्थ'}</span>
                </div>
                <p className="text-emerald-950 dark:text-emerald-100 leading-snug font-medium text-[11px]">
                  {dailyRashifal.forecast.financeHi}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60">
                <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1 mb-0.5 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-rose-600 dark:text-rose-400">diversity_1</span>
                  <span>{isEn ? 'Family' : 'परिवार'}</span>
                </div>
                <p className="text-rose-950 dark:text-rose-100 leading-snug font-medium text-[11px]">
                  {dailyRashifal.forecast.familyHi}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60">
                <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1 mb-0.5 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-amber-600 dark:text-amber-400">self_improvement</span>
                  <span>{isEn ? 'Health' : 'स्वास्थ्य'}</span>
                </div>
                <p className="text-amber-950 dark:text-amber-100 leading-snug font-medium text-[11px]">
                  {dailyRashifal.forecast.healthHi}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-2 border-t border-amber-200/50 dark:border-amber-800/50">
              <span className="inline-flex items-center gap-1 font-bold text-amber-900 dark:text-amber-200">
                <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 inline-block" />
                <span>{dailyRashifal.rashiMeta.luckyColorHi} · {dailyRashifal.rashiMeta.luckyNumber}</span>
              </span>
              <span className="text-amber-800 dark:text-amber-300 font-semibold truncate max-w-full">
                {isEn ? 'Upaya' : 'उपाय'}: {dailyRashifal.rashiMeta.dailyUpayaHi}
              </span>
            </footer>
          </article>
        );

      case 'graha-hora':
      case 'chandra-gochar':
        return (
          <article
            key={id}
            className="rounded-2xl border border-sky-200/80 dark:border-sky-800/60 bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/60 dark:from-sky-950/40 dark:via-dark-surface-container-low dark:to-indigo-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center font-bold shadow-sm shadow-sky-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">bedtime</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {id === 'chandra-gochar'
                      ? isEn
                        ? 'Chandra Gochar'
                        : 'चन्द्र गोचर'
                      : isEn
                        ? 'Graha Hora & Moon'
                        : 'ग्रह होरा व चन्द्र'}
                  </h2>
                  <p className="text-[11px] font-semibold text-sky-800 dark:text-sky-300 truncate">
                    {id === 'chandra-gochar'
                      ? isEn
                        ? 'Lunar Transit & Pada'
                        : 'वर्तमान चन्द्र व पद'
                      : isEn
                        ? 'Live Planetary Hour'
                        : 'सक्रिय होरा व चन्द्र राशि'}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] tabular-nums font-bold px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/80 text-sky-900 dark:text-sky-200 border border-sky-300/80 shrink-0">
                {Math.round(panchang.moonIllumination)}%
              </span>
            </header>

            <div className="flex flex-col gap-2">
              <div className="p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/35 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200 truncate flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px] text-amber-600 dark:text-amber-400">schedule</span>
                    <span>{activeHoraState.activeHora.nameHi}</span>
                  </div>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 line-clamp-1 font-medium">
                    {activeHoraState.activeHora.descriptionHi}
                  </p>
                </div>
                <span className="font-mono text-[11px] tabular-nums font-bold text-amber-900 dark:text-amber-200 bg-amber-200/70 dark:bg-amber-900/60 px-1.5 py-0.5 rounded shrink-0">
                  {formatTimeShortHi(activeHoraState.activeHora.startMinutes)}–
                  {formatTimeShortHi(activeHoraState.activeHora.endMinutes)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/80 dark:bg-sky-950/35 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-sky-950 dark:text-sky-200 truncate flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px] text-sky-600 dark:text-sky-400">brightness_medium</span>
                    <span>{chandraGochar.currentRashi.nameHi} {isEn ? 'Moon' : 'राशि में चन्द्र'}</span>
                  </div>
                  <p className="text-[11px] text-sky-800/90 dark:text-sky-300/90 truncate font-medium">
                    {chandraGochar.currentNakshatraNameHi} · {isEn ? 'Pada' : 'पद'}{' '}
                    {chandraGochar.currentNakshatraPada}
                  </p>
                </div>
                <span className="font-bold text-[11px] text-sky-800 dark:text-sky-300 shrink-0">
                  {chandraGochar.currentRashi.elementHi}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-2 border-t border-sky-200/60 dark:border-sky-800/60 text-[11px]">
              <span className="text-sky-800 dark:text-sky-300 font-semibold truncate">
                {activeHoraState.nextHora
                  ? `${isEn ? 'Next' : 'अगली'}: ${activeHoraState.nextHora.nameHi}`
                  : isEn
                    ? '24h Schedule'
                    : '२४-घंटे होरा'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate(id === 'chandra-gochar' ? 'jyotish' : 'panchang')}
                className="font-bold text-sky-700 dark:text-sky-400 hover:underline shrink-0 whitespace-nowrap"
              >
                {id === 'chandra-gochar'
                  ? isEn
                    ? 'Chandra Science →'
                    : 'चन्द्र विज्ञान →'
                  : isEn
                    ? 'Hora Table →'
                    : 'होरा सारिणी →'}
              </button>
            </footer>
          </article>
        );

      case 'daily-quick-guide':
        return (
          <article
            key={id}
            className="rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/75 via-white to-teal-50/60 dark:from-emerald-950/40 dark:via-dark-surface-container-low dark:to-teal-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold shadow-sm shadow-emerald-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">explore</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Daily Guide' : 'दैनिक मार्गदर्शिका'}
                  </h2>
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                    {isEn ? 'Do, Avoid & Disha Shool' : 'शुभ कार्य व दिशाशूल'}
                  </p>
                </div>
              </div>
            </header>

            <ul className="flex flex-col gap-1.5 text-[11px]">
              <li className="flex items-start gap-1.5 p-2 rounded-xl bg-emerald-100/65 dark:bg-emerald-950/45 border border-emerald-200/70 dark:border-emerald-800/60">
                <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="text-emerald-950 dark:text-emerald-100 leading-snug font-medium">
                  {tithiLimb?.guidanceHi ||
                    (isEn
                      ? 'Plan high-focus tasks around Abhijit Muhurat.'
                      : 'महत्वपूर्ण कार्य अभिजित मुहूर्त में प्रारंभ करें।')}
                </span>
              </li>
              <li className="flex items-start gap-1.5 p-2 rounded-xl bg-teal-100/65 dark:bg-teal-950/45 border border-teal-200/70 dark:border-teal-800/60">
                <span className="material-symbols-outlined text-[15px] text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" aria-hidden="true">
                  spa
                </span>
                <span className="text-teal-950 dark:text-teal-100 leading-snug font-medium">
                  {chandraGochar.currentRashi.sadhanaTipHi}
                </span>
              </li>
              <li className="flex items-start gap-1.5 p-2 rounded-xl bg-rose-100/65 dark:bg-rose-950/45 border border-rose-200/70 dark:border-rose-800/60">
                <span className="material-symbols-outlined text-[15px] text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" aria-hidden="true">
                  cancel
                </span>
                <span className="text-rose-950 dark:text-rose-100 leading-snug font-medium">
                  {isEn ? 'Disha Shool' : 'दिशाशूल'}: {panchang.dishaShoolHi} (
                  {panchang.dishaShoolRemedyHi})
                </span>
              </li>
            </ul>

            <footer className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center justify-between font-medium">
              <span>
                {isEn ? 'Choghadiya' : 'चौघड़िया'}:{' '}
                <strong className="font-bold">{activeChoghadiya?.nameHi ?? '—'}</strong>
              </span>
              {activeChoghadiya && (
                <span className="font-mono tabular-nums font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
                  {formatTimeShortHi(activeChoghadiya.endMinutes)}
                </span>
              )}
            </footer>
          </article>
        );

      case 'sadhana-tracker':
        return (
          <article
            key={id}
            className="rounded-2xl border border-rose-200/80 dark:border-rose-800/60 bg-gradient-to-br from-rose-50/75 via-white to-amber-50/60 dark:from-rose-950/40 dark:via-dark-surface-container-low dark:to-amber-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-sm shadow-rose-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">self_improvement</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Sadhana & Festivals' : 'साधना व आगामी व्रत'}
                  </h2>
                  <p className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 tabular-nums">
                    {isEn
                      ? `${completedCount14}/14 Days Logged`
                      : `गत १४ दिनों में ${completedCount14} पूर्ण`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTodaySadhana}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all shrink-0 ${
                  sadhanaDays.includes(dateKey)
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                    : 'border border-rose-300 dark:border-rose-700 bg-white/85 dark:bg-dark-surface-container text-rose-800 dark:text-rose-300 hover:bg-rose-50'
                }`}
              >
                {sadhanaDays.includes(dateKey)
                  ? isEn
                    ? 'Done ✓'
                    : 'पूर्ण ✓'
                  : isEn
                    ? 'Mark Today'
                    : 'दर्ज करें'}
              </button>
            </header>

            <div>
              <div className="text-[11px] font-semibold text-rose-900/80 dark:text-rose-300/80 mb-1.5">
                {isEn ? '14-Day Sadhana Rhythm' : '१४-दिवसीय साधना चक्र'}:
              </div>
              <div className="flex items-center gap-1.5 flex-wrap" aria-label="14 day Sadhana streak">
                {recent14Days.map((d) => (
                  <span
                    key={d.key}
                    title={d.key}
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      d.done
                        ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-2xs'
                        : d.isToday
                          ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white ring-2 ring-amber-400/75'
                          : 'border border-rose-200 dark:border-rose-800/60 bg-white/70 dark:bg-dark-surface-container text-rose-300'
                    }`}
                  >
                    {d.done ? '✓' : ''}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-2 border-t border-rose-200/60 dark:border-rose-800/60">
              {upcomingFestivals.slice(0, 2).map((fest) => (
                <div
                  key={fest.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50/85 dark:bg-dark-surface-container border border-amber-200/70 dark:border-amber-800/60 text-[11px]"
                >
                  <span className="font-bold text-amber-950 dark:text-amber-200 truncate flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px] text-amber-600 dark:text-amber-400">celebration</span>
                    <span className="truncate">{fest.titleHi}</span>
                  </span>
                  <span className="font-mono tabular-nums font-bold text-amber-800 dark:text-amber-300 bg-amber-200/60 dark:bg-amber-900/40 px-1.5 py-0.5 rounded shrink-0">
                    {fest.dayNum} {fest.monthShortHi}
                  </span>
                </div>
              ))}
            </div>
          </article>
        );

      case 'shubh-muhurat':
        return (
          <article
            key={id}
            className="rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/75 via-white to-orange-50/60 dark:from-amber-950/40 dark:via-dark-surface-container-low dark:to-orange-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-sm shadow-amber-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">schedule</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Muhurat & Rahu Kaal' : 'शुभ मुहूर्त व राहुकाल'}
                  </h2>
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate">
                    {isEn ? 'Auspicious & Caution Windows' : 'प्रमुख शुभ व वर्ज्य समय'}
                  </p>
                </div>
              </div>
            </header>
            <div className="flex flex-col gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-2">
                <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-emerald-600 dark:text-emerald-400">verified</span>
                  <span>{isEn ? 'Abhijit Muhurat' : 'अभिजित'}</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[11px] text-emerald-900 dark:text-emerald-100">
                  {abhijit
                    ? `${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
                    : isEn
                      ? 'None today'
                      : 'आज नहीं'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60 flex items-center justify-between gap-2">
                <span className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1 text-[11px]">
                  <span className="material-symbols-outlined text-[14px] text-rose-600 dark:text-rose-400">block</span>
                  <span>{isEn ? 'Rahu Kaal' : 'राहुकाल'}</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[11px] text-rose-900 dark:text-rose-100">
                  {rahuKaal
                    ? `${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}`
                    : '—'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              {isEn ? 'All Choghadiya →' : 'संपूर्ण चौघड़िया →'}
            </button>
          </article>
        );

      case 'vedic-festivals':
        return (
          <article
            key={id}
            className="rounded-2xl border border-fuchsia-300/80 dark:border-fuchsia-800/60 bg-gradient-to-br from-fuchsia-500/12 via-pink-500/6 to-amber-500/10 dark:from-fuchsia-950/40 dark:via-dark-surface-container-low dark:to-amber-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-fuchsia-500 to-rose-500 text-white flex items-center justify-center shadow-sm shadow-fuchsia-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">celebration</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Festivals & Vrats' : 'आगामी पर्व व व्रत'}
                  </h2>
                  <p className="text-[11px] font-semibold text-fuchsia-800 dark:text-fuchsia-300">
                    {isEn ? 'Next 30 days' : 'आगामी ३० दिवस'}
                  </p>
                </div>
              </div>
            </header>
            <div className="flex flex-col gap-1.5">
              {upcomingFestivals.map((fest) => (
                <div
                  key={fest.id}
                  className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-dark-surface-container border border-fuchsia-200/70 dark:border-fuchsia-800/50 flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {fest.titleHi}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-fuchsia-800 dark:text-fuchsia-300 shrink-0">
                    {fest.dayNum} {fest.monthShortHi}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300 hover:underline whitespace-nowrap"
            >
              {isEn ? 'Festival Calendar →' : 'पर्व कैलेंडर →'}
            </button>
          </article>
        );

      case 'daily-rituals':
        return (
          <article
            key={id}
            className="rounded-2xl border border-orange-300/80 dark:border-orange-800/60 bg-gradient-to-br from-orange-500/12 via-amber-500/6 to-yellow-500/10 dark:from-orange-950/40 dark:via-dark-surface-container-low dark:to-amber-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">temple_hindu</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Daily Rituals' : 'दैनिक साधना व अनुष्ठान'}
                  </h2>
                  <p className="text-[11px] font-semibold text-orange-800 dark:text-orange-300 truncate">
                    {panchang.weekdayHi} · {tithiLimb?.deityHi}
                  </p>
                </div>
              </div>
            </header>
            <p className="text-xs leading-snug text-light-on-surface dark:text-dark-on-surface font-medium">
              {isEn
                ? `Light a lamp at sunset (${formatTimeShortHi(panchang.sunsetMinutes)}) and recite ${todayMantra.planetEn} or pause for 5 minutes of silent breathwork.`
                : `सूर्यास्त (${formatTimeShortHi(panchang.sunsetMinutes)}) पर दीप प्रज्वलन कर ${todayMantra.planetHi} मंत्र अथवा ५ मिनट शांत प्राणायाम करें।`}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('pooja')}
              className="self-end text-[11px] font-bold text-orange-700 dark:text-orange-300 hover:underline whitespace-nowrap"
            >
              {isEn ? 'Open Bhakti Library →' : 'भक्ति व पूजा संग्रह →'}
            </button>
          </article>
        );

      case 'lunar-phase-calendar':
        return (
          <article
            key={id}
            className="rounded-2xl border border-indigo-300/80 dark:border-indigo-800/60 bg-gradient-to-br from-indigo-500/12 via-sky-500/6 to-purple-500/10 dark:from-indigo-950/40 dark:via-dark-surface-container-low dark:to-purple-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[18px]">nights_stay</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Lunar Phase' : 'चन्द्र कला व पक्ष'}
                  </h2>
                  <p className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-300 truncate">
                    {panchang.purnimantaMonthHi} · {panchang.pakshaHi}
                  </p>
                </div>
              </div>
              <span className="font-mono text-base font-bold tabular-nums text-indigo-700 dark:text-indigo-300 shrink-0">
                {Math.round(panchang.moonIllumination)}%
              </span>
            </header>
            <p className="text-xs leading-snug text-light-on-surface dark:text-dark-on-surface font-medium">
              {tithiLimb?.nameHi} · {panchang.chandraRashiHi} {isEn ? 'Moon' : 'राशि'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
            >
              {isEn ? 'Monthly Calendar →' : 'मासिक कैलेंडर →'}
            </button>
          </article>
        );

      case 'vedic-insights':
        return (
          <article
            key={id}
            className="rounded-2xl border border-teal-300/80 dark:border-teal-800/60 bg-gradient-to-br from-teal-500/12 via-emerald-500/6 to-cyan-500/10 dark:from-teal-950/40 dark:via-dark-surface-container-low dark:to-emerald-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[16px]">lightbulb</span>
              </span>
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">
                {isEn ? 'Daily Vedic Principle' : 'दैनिक वैदिक अंतर्दृष्टि'}
              </span>
            </div>
            <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
            </h2>
            <p className="text-xs leading-snug text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tithiLimb?.guidanceHi}
            </p>
          </article>
        );

      case 'astronomy-fact':
        return (
          <article
            key={id}
            className="rounded-2xl border border-cyan-300/80 dark:border-cyan-800/60 bg-gradient-to-br from-cyan-500/12 via-sky-500/6 to-blue-500/10 dark:from-cyan-950/40 dark:via-dark-surface-container-low dark:to-blue-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[16px]">public</span>
              </span>
              <span className="text-[11px] font-bold text-cyan-800 dark:text-cyan-300">
                {isEn ? 'Surya Siddhanta Astronomy' : 'सूर्य सिद्धांत · खगोल तथ्य'}
              </span>
            </div>
            <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Lahiri Sidereal Ayanamsha' : 'लाहिड़ी चित्रपक्ष अयनांश'}
            </h2>
            <p className="text-xs font-mono tabular-nums font-semibold text-cyan-900 dark:text-cyan-200">
              {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
            </p>
          </article>
        );

      case 'jyotish-qa':
        return (
          <article
            key={id}
            className="rounded-2xl border border-violet-300/80 dark:border-violet-800/60 bg-gradient-to-br from-violet-500/10 via-indigo-500/5 to-sky-500/10 dark:from-violet-950/40 dark:via-dark-surface-container-low dark:to-indigo-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col gap-2.5"
          >
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-violet-500/25">
                  <span className="material-symbols-outlined text-[18px]">forum</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? 'Jyotish Acharya Q&A' : 'ज्योतिष आचार्य प्रश्नोत्तरी'}
                  </h2>
                  <p className="text-[11px] font-semibold text-violet-800 dark:text-violet-300 truncate">
                    {isEn
                      ? `${kundali.lagnaRashiNameHi} Lagna · ${dasha.activeMahadasha.planet.nameHi} Dasha · ${nakshatraLimb?.nameHi ?? ''}`
                      : `${kundali.lagnaRashiNameHi} लग्न · ${dasha.activeMahadasha.planet.nameHi} महादशा · ${nakshatraLimb?.nameHi ?? ''}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kundali')}
                className="text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:underline self-start sm:self-auto whitespace-nowrap"
              >
                {isEn ? 'Edit Birth Profile →' : 'जन्म विवरण →'}
              </button>
            </header>

            <div className="flex flex-wrap gap-1.5">
              {(isEn
                ? [
                    `How does today's ${nakshatraLimb?.nameHi ?? ''} Moon affect focus?`,
                    `Best habits during ${dasha.activeMahadasha.planet.nameHi} Mahadasha?`,
                    'Best Muhurat window today?',
                  ]
                : [
                    `आज का ${nakshatraLimb?.nameHi ?? ''} चन्द्र गोचर मन को कैसे प्रभावित करेगा?`,
                    `${dasha.activeMahadasha.planet.nameHi} महादशा की श्रेष्ठ दैनिक आदतें?`,
                    'आज निर्णय हेतु सर्वश्रेष्ठ मुहूर्त?',
                  ]
              ).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleAskAcharya(prompt)}
                  className="px-2.5 py-1 rounded-lg border border-violet-200/80 dark:border-violet-800/60 bg-white/85 dark:bg-dark-surface-container text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-violet-400 transition-colors text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAcharya();
              }}
            >
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder={
                  isEn
                    ? 'Ask about Kundali, active Dasha, or today’s Muhurat...'
                    : 'कुंडली, दशा या आज के मुहूर्त के बारे में पूछें...'
                }
                className="flex-1 min-h-[36px] rounded-lg border border-violet-200 dark:border-violet-800 bg-white/90 dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline px-3 focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                disabled={qaLoading || !qaInput.trim()}
                className="inline-flex items-center justify-center gap-1 px-4 min-h-[36px] rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:opacity-95 disabled:opacity-50 text-xs font-bold whitespace-nowrap shadow-xs"
              >
                <span>
                  {qaLoading
                    ? isEn
                      ? 'Consulting...'
                      : 'विश्लेषण...'
                    : isEn
                      ? 'Ask Acharya'
                      : 'प्रश्न पूछें'}
                </span>
              </button>
            </form>

            {qaError && (
              <div className="p-2.5 rounded-lg border border-rose-300/70 bg-rose-50/80 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
                {qaError}
              </div>
            )}

            {qaAnswer && (
              <div className="p-3 rounded-lg border border-violet-200 dark:border-violet-800 bg-white/90 dark:bg-dark-surface-container text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre-line">
                {qaAnswer}
              </div>
            )}
          </article>
        );

      case 'dasha-psychology':
        return (
          <DashaPsychologyInsightCard
            key={id}
            dasha={dasha}
            kundali={kundali}
            selectedDate={selectedDate}
            languageMode={languageMode}
            onNavigate={onNavigate}
            onOpenShareStudio={() => onOpenShareStudio('dasha')}
          />
        );

      case 'dasha-timeline':
        return (
          <DashaTimelineCard
            key={id}
            dasha={dasha}
            kundali={kundali}
            selectedDate={selectedDate}
            languageMode={languageMode}
            onNavigate={onNavigate}
            onOpenShareStudio={() => onOpenShareStudio('dasha')}
            transitionAlert={antardashaTransitionAlert}
            isAlertPreviewActive={previewTransitionAlert}
            onToggleTransitionAlertPreview={handleTogglePreviewTransitionAlert}
          />
        );

      case 'cosmic-alignment':
        return (
          <CosmicAlignmentWidgets
            key={id}
            panchang={panchang}
            chandraGochar={chandraGochar}
            nowMinutes={nowMinutes}
            kundali={kundali}
            languageMode={languageMode}
            onNavigate={onNavigate}
          />
        );

      case 'monthly-cosmic-trend':
        return (
          <MonthlyCosmicTrendCard
            key={id}
            selectedDate={selectedDate}
            city={panchang.city}
            kundali={kundali}
            languageMode={languageMode}
            onShiftDate={onShiftDate}
            onNavigate={onNavigate}
            onOpenShareStudio={() => onOpenShareStudio('monthly-trend')}
          />
        );

      case 'cosmic-transit-map':
        return (
          <CosmicTransitMapCard
            key={id}
            selectedDate={selectedDate}
            kundali={kundali}
            city={panchang.city}
            ashtakavargaReport={ashtakavargaReport}
            languageMode={languageMode}
            onShiftDate={onShiftDate}
            onNavigate={onNavigate}
            onOpenShareStudio={() => onOpenShareStudio('transit-map')}
          />
        );

      case 'muhurat-planner':
        return (
          <MuhuratDecisionPlannerCard
            key={id}
            selectedDate={selectedDate}
            city={panchang.city}
            kundali={kundali}
            languageMode={languageMode}
            onShiftDate={onShiftDate}
            onNavigate={onNavigate}
          />
        );

      case 'mood-correlation':
        return (
          <MoodDashaCorrelationCard
            key={id}
            behaviourLogs={behaviourLogs}
            selectedDate={selectedDate}
            panchang={panchang}
            kundali={kundali}
            dasha={dasha}
            languageMode={languageMode}
            onQuickMoodLog={onQuickMoodLog}
            onNavigate={onNavigate}
          />
        );
    }
  };

  const visibleBlockIds = useMemo(
    () =>
      densityMode === 'compact'
        ? enabledBlockIds.filter((id) => !COMPACT_SECONDARY_BLOCKS.has(id))
        : enabledBlockIds,
    [densityMode, enabledBlockIds]
  );

  const disabledBlocks = useMemo(
    () => homepageConfig.filter((b) => !b.enabled).map((b) => b.id),
    [homepageConfig]
  );

  const hiddenInCompactCount = enabledBlockIds.length - visibleBlockIds.length;

  const getWidgetDomId = (id: HomepageBlockId): string | undefined => {
    switch (id) {
      case 'dasha-psychology':
        return 'home-dasha-psychology';
      case 'dasha-timeline':
        return 'home-dasha-timeline';
      case 'cosmic-alignment':
        return 'home-cosmic-alignment';
      case 'monthly-cosmic-trend':
        return 'home-monthly-cosmic-trend';
      case 'cosmic-transit-map':
        return 'home-cosmic-transit-map';
      case 'muhurat-planner':
        return 'home-muhurat-planner';
      case 'mood-correlation':
        return 'home-mood-correlation';
      default:
        return undefined;
    }
  };

  const handleMoveVisibleStep = (id: HomepageBlockId, delta: -1 | 1) => {
    const idx = visibleBlockIds.indexOf(id);
    if (idx === -1) return;
    const targetId = visibleBlockIds[idx + delta];
    if (targetId) {
      reorderHomepageBlockById(id, targetId);
    } else {
      moveHomepageBlockByStep(id, delta);
    }
  };

  const orderedBentoElements = useMemo(
    () =>
      visibleBlockIds.map((id, idx) => {
        const meta = HOMEPAGE_BLOCK_MAP[id];
        const span = widgetSpans[id] ?? DEFAULT_WIDGET_SPANS[id] ?? 'md';
        return (
          <DraggableDashboardWidget
            key={id}
            id={id}
            domId={getWidgetDomId(id)}
            title={isEn ? meta.subtitleEn : meta.titleHi}
            span={span}
            isArrangeMode={isArrangeMode}
            isDragging={draggedWidgetId === id}
            isDropTarget={dropTargetWidgetId === id && draggedWidgetId !== id}
            canMovePrev={idx > 0}
            canMoveNext={idx < visibleBlockIds.length - 1}
            isEn={isEn}
            onDragStart={(dragId) => setDraggedWidgetId(dragId)}
            onDragEnter={(enterId) => {
              if (draggedWidgetId && draggedWidgetId !== enterId) {
                setDropTargetWidgetId(enterId);
              }
            }}
            onDropOn={(targetId) => {
              if (draggedWidgetId && draggedWidgetId !== targetId) {
                reorderHomepageBlockById(draggedWidgetId, targetId);
              }
              setDraggedWidgetId(null);
              setDropTargetWidgetId(null);
            }}
            onDragEnd={() => {
              setDraggedWidgetId(null);
              setDropTargetWidgetId(null);
            }}
            onCycleSpan={cycleWidgetSpan}
            onMoveStep={handleMoveVisibleStep}
            onHide={toggleHomepageBlock}
          >
            {renderBlock(id)}
          </DraggableDashboardWidget>
        );
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      visibleBlockIds,
      widgetSpans,
      isArrangeMode,
      draggedWidgetId,
      dropTargetWidgetId,
      panchang,
      nowMinutes,
      languageMode,
      japaCount,
      sadhanaDays,
      selectedRashiIdx,
      behaviourPulse,
      behaviourLogs,
      todayMoodLogged,
      qaInput,
      qaLoading,
      qaAnswer,
      qaError,
      dasha,
      kundali,
      ashtakavargaReport,
      chandraGochar,
      selectedDate,
      antardashaTransitionAlert,
      previewTransitionAlert,
      muhuratCardMode,
      copiedQuickKey,
    ]
  );

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* #48 Dynamic Vedic Sandhya Salutation & #47 Today At-a-Glance 4-Metric Actionable Command Strip */}
      <section
        aria-label={isEn ? 'Vedic Sandhya Greeting and Daily Command Strip' : 'वैदिक संध्या अभिवादन एवं दैनिक स्थिति'}
        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 sm:p-4 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="min-w-0 flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-light-primary dark:text-dark-primary">
              {isEn ? sandhyaSalutation.periodEn : sandhyaSalutation.periodHi} ·{' '}
              {isEn ? panchang.city.nameEn : panchang.city.nameHi}
            </span>
            <h1 className="font-headline text-title-md sm:text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn
                ? `${sandhyaSalutation.greetingEn}${profile.name.trim() ? `, ${profile.name.trim()}` : ''}`
                : `${sandhyaSalutation.greetingHi}${profile.name.trim() ? ` — ${profile.name.trim()} जी` : ''}`}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('astropi-toggle-astrologer-chat'))}
              className="px-2.5 py-1.5 rounded border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                forum
              </span>
              <span>{isEn ? 'Ask Acharya (Alt+C)' : 'आचार्य से पूछें'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {/* Metric 1: Personal Tarabala */}
          <button
            type="button"
            onClick={() => onNavigate('panchang')}
            className="text-left rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:border-light-primary p-2.5 transition-colors flex flex-col gap-0.5"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Personal Tarabala' : 'व्यक्तिगत ताराबल'}
            </span>
            <span
              className={`font-semibold truncate ${
                personalBala.tarabala.isAuspicious
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-amber-800 dark:text-amber-300'
              }`}
            >
              {personalBala.tarabala.isAuspicious ? '●' : '▲'}{' '}
              {isEn ? personalBala.tarabala.taraNameEn : personalBala.tarabala.taraNameHi}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Moon H${formatDigits(personalBala.chandrabala.houseFromMoon, numeralStyle)}`
                : `चन्द्र भाव ${formatDigits(personalBala.chandrabala.houseFromMoon, numeralStyle)}`}
            </span>
          </button>

          {/* Metric 2: Live Active Hora Countdown */}
          <button
            type="button"
            onClick={() => onNavigate('panchang')}
            className="text-left rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:border-light-primary p-2.5 transition-colors flex flex-col gap-0.5"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Live Hora Window' : 'वर्तमान होरा काल'}
            </span>
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {liveWindowStatus.activeHora?.nameHi ?? '—'}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary">
              {isEn
                ? `${formatDigits(liveWindowStatus.horaRemainingMins, numeralStyle)}m left`
                : `${formatDigits(liveWindowStatus.horaRemainingMins, numeralStyle)} मि. शेष`}
            </span>
          </button>

          {/* Metric 3: Active Mahadasha / Antardasha */}
          <button
            type="button"
            onClick={() => onNavigate('kundali')}
            className="text-left rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:border-light-primary p-2.5 transition-colors flex flex-col gap-0.5"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Active Dasha Cycle' : 'सक्रिय विंशोत्तरी दशा'}
            </span>
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn
                ? `${getPlanetNameEn(dasha.activeMahadasha.planet.key)} / ${getPlanetNameEn(dasha.activeAntardasha.planet.key)}`
                : `${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `PD: ${getPlanetNameEn(dasha.activePratyantardasha.planet.key)}`
                : `प्रत्यन्तर: ${dasha.activePratyantardasha.planet.nameHi}`}
            </span>
          </button>

          {/* Metric 4: Personal Sadhana & Upaay Tracker */}
          <button
            type="button"
            onClick={() => onNavigate('sadhana')}
            className="text-left rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:border-light-primary p-2.5 transition-colors flex flex-col gap-0.5"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Upaay & Sadhana' : 'उपाय व साधना प्रगति'}
            </span>
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
              {formatDigits(completedRemedyIds.length, numeralStyle)}{' '}
              {isEn ? 'Remedies Tracked' : 'उपाय सक्रिय'}
            </span>
            <span className="text-[11px] text-light-primary dark:text-dark-primary">
              {isEn ? 'Open 108 Mala & Hub →' : '१०८ माला व साधना खोलें →'}
            </span>
          </button>
        </div>
      </section>

      {/* First-Time / Default Birth Profile Personalization Nudge */}
      {!profileNudgeDismissed &&
        onEditBirthProfile &&
        savedProfiles.find((p) => p.id === activeProfileId)?.isDefault && (
          <div className="rounded-xl border border-amber-300/70 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[18px] text-amber-700 dark:text-amber-300 shrink-0" aria-hidden="true">
                person_pin
              </span>
              <span className="text-amber-950 dark:text-amber-100 font-medium">
                {isEn
                  ? 'Viewing default sample chart. Set your birth date, time & city for accurate Lagna, Dasha and daily score.'
                  : 'अभी डिफ़ॉल्ट उदाहरण कुंडली सक्रिय है। सटीक लग्न, दशा व दैनिक स्कोर हेतु अपना जन्म-विवरण जोड़ें।'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onEditBirthProfile}
                className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold hover:opacity-95 whitespace-nowrap"
              >
                {isEn ? 'Personalize Birth Chart' : 'जन्म-विवरण जोड़ें'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileNudgeDismissed(true);
                  try {
                    localStorage.setItem(STORAGE_DISMISS_PROFILE_NUDGE_KEY, '1');
                  } catch {
                    // ignore
                  }
                }}
                aria-label={isEn ? 'Dismiss personalization tip' : 'सुझाव छिपाएँ'}
                className="w-7 h-7 rounded-md text-amber-800 dark:text-amber-200 hover:bg-amber-200/50 dark:hover:bg-amber-900/40 flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
              </button>
            </div>
          </div>
        )}

      {showTransitionAlert && antardashaTransitionAlert && (
        <AntardashaTransitionAlertBanner
          alert={antardashaTransitionAlert}
          languageMode={languageMode}
          isPreview={!isLiveAlertActive && previewTransitionAlert}
          onDismiss={handleDismissTransitionAlert}
          onOpenTimeline={() => {
            const el = document.getElementById('home-dasha-timeline');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            else onNavigate('kundali');
          }}
          onOpenDeepPsychology={() => {
            const el = document.getElementById('home-dasha-psychology');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              window.dispatchEvent(new CustomEvent('astropi:expand-dasha-detail'));
            } else {
              onNavigate('kundali');
            }
          }}
        />
      )}

      {/* Daily Vedic Scorecard (Left) & Spoken Morning Panchang + Bulletin (Right) in same row */}
      <section
        aria-label={
          isEn
            ? 'Daily Vedic Scorecard and Morning Panchang Briefing'
            : 'वैदिक स्कोरकार्ड एवं प्रातःकालीन पंचांग सारांश'
        }
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        <div className="lg:col-span-6 min-w-0 flex">
          <PersonalDailyVedicScorecard
            panchang={panchang}
            kundali={kundali}
            dasha={dasha}
            languageMode={languageMode}
            onNavigate={onNavigate}
          />
        </div>

        <div className="lg:col-span-6 min-w-0 flex">
          <MorningAudioBriefingBar
            panchang={panchang}
            kundali={kundali}
            dasha={dasha}
            nowMinutes={nowMinutes}
            languageMode={languageMode}
            userName={profile.name}
            onOpenBulletin={() => setWhatsAppModalOpen(true)}
          />
        </div>
      </section>

      {/* Today's Plain-Spoken General Life Narration + Good / Watch-Out / Layman Remedy / Lal Kitab Tip */}
      <LaymanAnalysisVerdictStrip
        bundle={dailyLaymanGuide}
        compact
        onOpenLalKitabStudio={() => onNavigate('kundali')}
      />

      {/* Widget Arrange Toolbar + Drag-and-Drop 12-Column Compact Bento Grid */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant min-w-0">
            <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true">
              widgets
            </span>
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {isArrangeMode
                ? isEn
                  ? 'Drag cards, resize (1/3 · 1/2 · Full), or toggle widgets below'
                  : 'कार्ड खींचकर क्रम बदलें, चौड़ाई चुनें या विजेट जोड़ें/हटाएँ'
                : isEn
                  ? 'Interactive Widgets · Drag any card to arrange'
                  : 'इंटरैक्टिव विजेट्स · किसी भी कार्ड को खींचकर व्यवस्थित करें'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container dark:bg-dark-surface-container p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setDensityMode('compact')}
                className={`px-2 py-0.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  densityMode === 'compact'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-2xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'Compact' : 'संक्षिप्त'}
              </button>
              <button
                type="button"
                onClick={() => setDensityMode('deep')}
                className={`px-2 py-0.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  densityMode === 'deep'
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-2xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'All' : 'सभी'}
              </button>
            </div>

            {canUndoHomepageLayout && (
              <button
                type="button"
                onClick={undoHomepageLayout}
                title={isEn ? 'Undo last layout change' : 'पिछला परिवर्तन वापस लें'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">undo</span>
                <span className="hidden sm:inline">{isEn ? 'Undo' : 'पूर्ववत'}</span>
              </button>
            )}

            {isArrangeMode && (
              <button
                type="button"
                onClick={resetHomepageConfig}
                title={isEn ? 'Reset default widget order' : 'डिफ़ॉल्ट क्रम बहाल करें'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/40 text-[11px] font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">restart_alt</span>
                <span>{isEn ? 'Reset' : 'रीसेट'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsArrangeMode((v) => !v)}
              aria-pressed={isArrangeMode}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                isArrangeMode
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xs'
                  : 'border border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {isArrangeMode ? 'check' : 'drag_indicator'}
              </span>
              <span>{isArrangeMode ? (isEn ? 'Done' : 'पूर्ण') : (isEn ? 'Arrange' : 'क्रम बदलें')}</span>
            </button>
          </div>
        </div>

        {/* 1-Click Role Layout Presets + Add Hidden Widgets Shelf when Arrange Mode is active */}
        {isArrangeMode && (
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/60 dark:bg-indigo-950/30 p-3 flex flex-col gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-indigo-900 dark:text-indigo-200 mr-1">
                {isEn ? '1-Click Layouts:' : 'त्वरित लेआउट:'}
              </span>
              {HOMEPAGE_ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyHomepagePreset(preset.blockIds)}
                  title={preset.subtitleHi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-dark-surface-container text-indigo-900 dark:text-indigo-100 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[13px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                    auto_awesome_mosaic
                  </span>
                  <span>
                    {preset.id === 'daily-panchang'
                      ? isEn
                        ? 'Daily Panchang'
                        : preset.labelHi
                      : preset.id === 'jyotish-analyst'
                        ? isEn
                          ? 'Jyotish Analyst'
                          : preset.labelHi
                        : isEn
                          ? 'Bhakti & Sadhana'
                          : preset.labelHi}
                  </span>
                </button>
              ))}
            </div>

            {disabledBlocks.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-indigo-200/70 dark:border-indigo-800/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-indigo-900 dark:text-indigo-200">
                    {isEn
                      ? `Add hidden widgets (${disabledBlocks.length}):`
                      : `छिपे विजेट जोड़ें (${disabledBlocks.length}):`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {disabledBlocks.length > 3 && (
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={widgetFilterQuery}
                          onChange={(e) => setWidgetFilterQuery(e.target.value)}
                          placeholder={isEn ? 'Filter widgets...' : 'विजेट खोजें...'}
                          className="h-7 w-36 sm:w-44 pl-2.5 pr-6 rounded-lg border border-indigo-300/80 dark:border-indigo-700/70 bg-white dark:bg-dark-surface-container text-[11px] text-light-on-surface dark:text-dark-on-surface placeholder:text-indigo-400 focus:outline-none"
                        />
                        {widgetFilterQuery && (
                          <button
                            type="button"
                            onClick={() => setWidgetFilterQuery('')}
                            aria-label={isEn ? 'Clear widget filter' : 'खोज हटाएँ'}
                            className="absolute right-1.5 text-indigo-500 hover:text-indigo-800"
                          >
                            <span className="material-symbols-outlined text-[13px]">close</span>
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAllHomepageBlocks(true);
                        setWidgetFilterQuery('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 whitespace-nowrap"
                    >
                      {isEn ? 'Show All' : 'सभी जोड़ें'}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {HOMEPAGE_BLOCK_REGISTRY.filter((meta) => {
                    if (!disabledBlocks.includes(meta.id)) return false;
                    const q = widgetFilterQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      meta.titleHi.toLowerCase().includes(q) ||
                      meta.subtitleEn.toLowerCase().includes(q) ||
                      meta.id.toLowerCase().includes(q)
                    );
                  }).map((meta) => (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => toggleHomepageBlock(meta.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-300/80 dark:border-indigo-700/70 bg-white dark:bg-dark-surface-container text-indigo-800 dark:text-indigo-200 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">add</span>
                      <span>{isEn ? meta.subtitleEn : meta.titleHi}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
          {orderedBentoElements}
        </div>
      </section>

      {densityMode === 'compact' && hiddenInCompactCount > 0 && (
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Compact Focus View · ${hiddenInCompactCount} extended 30-day trend, D3 transit & deep insight cards collapsed.`
              : `संक्षिप्त एकाग्र दृश्य सक्रिय · ${hiddenInCompactCount} ३०-दिवसीय प्रवृत्ति, गोचर मानचित्र व गहन विश्लेषक खंड छिपे हैं।`}
          </span>
          <button
            type="button"
            onClick={() => setDensityMode('deep')}
            className="min-h-[36px] px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {isEn ? 'Expand All Widgets' : 'सभी विजेट खोलें'}
          </button>
        </div>
      )}

      {/* Progressive Disclosure: More Daily Insights & Astronomy Drawer */}
      <section className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-3">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
          className="w-full flex items-center justify-between py-1.5 text-left text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
        >
          <span className="font-title text-sm font-semibold">
            {isEn
              ? 'More Daily Blocks: Surya Siddhanta Ayanamsha, Tithi Insight & Sandhya Vandan'
              : 'अतिरिक्त दैनिक खंड: सूर्य सिद्धांत अयनांश, तिथि ज्ञान व संध्या वंदन'}
          </span>
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {moreOpen ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {moreOpen && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2.5">
            <article className="rounded-xl border border-cyan-300/80 dark:border-cyan-800/60 bg-gradient-to-br from-cyan-500/12 via-sky-500/6 to-blue-500/10 dark:from-cyan-950/40 dark:via-dark-surface-container-low dark:to-sky-950/30 p-3.5 flex flex-col gap-1">
              <span className="text-[11px] font-bold text-cyan-800 dark:text-cyan-300">
                {isEn ? 'Surya Siddhanta · Astronomy' : 'सूर्य सिद्धांत · खगोल'}
              </span>
              <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lahiri Sidereal Offset' : 'लाहिड़ी अयनांश व ऋतु'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
              </p>
            </article>

            <article className="rounded-xl border border-teal-300/80 dark:border-teal-800/60 bg-gradient-to-br from-teal-500/12 via-emerald-500/6 to-cyan-500/10 dark:from-teal-950/40 dark:via-dark-surface-container-low dark:to-emerald-950/30 p-3.5 flex flex-col gap-1">
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">
                {isEn ? 'Daily Vedic Principle' : 'दैनिक तिथि तत्व'}
              </span>
              <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tithiLimb?.guidanceHi}
              </p>
            </article>

            <article className="rounded-xl border border-orange-300/80 dark:border-orange-800/60 bg-gradient-to-br from-orange-500/12 via-amber-500/6 to-rose-500/10 dark:from-orange-950/40 dark:via-dark-surface-container-low dark:to-rose-950/30 p-3.5 flex flex-col gap-1">
              <span className="text-[11px] font-bold text-orange-800 dark:text-orange-300">
                {isEn ? 'Evening Ritual' : 'संध्या वंदन'}
              </span>
              <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lamp Lighting & Breathwork' : 'दीप प्रज्वलन व गायत्री ध्यान'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Sunset at ${formatTimeShortHi(panchang.sunsetMinutes)} — pause for 3 calm rounds of Gayatri Mantra or mindful breathing.`
                  : `सूर्यास्त ${formatTimeShortHi(panchang.sunsetMinutes)} पर दीप प्रज्वलन कर ३ बार शांत गायत्री मंत्र या प्राणायाम करें।`}
              </p>
            </article>
          </div>
        )}
      </section>

      {/* WhatsApp Morning Bulletin Modal */}
      <WhatsAppMorningBulletinModal
        isOpen={whatsAppModalOpen}
        onClose={() => setWhatsAppModalOpen(false)}
        panchang={panchang}
        languageMode={languageMode}
      />

      {/* Guided Sadhana & Pranayama Session Modal */}
      <GuidedSadhanaSessionModal
        isOpen={guidedSadhanaOpen}
        onClose={() => setGuidedSadhanaOpen(false)}
        mahaPlanet={activeMahaDeepProfile}
        languageMode={languageMode}
        onJapaComplete={(delta) => {
          for (let i = 0; i < delta; i++) {
            handleIncrementJapa();
          }
        }}
      />
    </div>
  );
};
