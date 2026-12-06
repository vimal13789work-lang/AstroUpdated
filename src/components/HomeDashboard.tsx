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
  HOMEPAGE_ROLE_PRESETS,
  HomepageBlockId,
} from '../types/homepageConfig';
import { SolarMuhuratDialCard } from './SolarMuhuratDialCard';
import { DayRibbonTimeline } from './panchang/DayRibbonTimeline';
import { InstantActionAdvisorCard } from './panchang/InstantActionAdvisorCard';
import { ShubhMuhuratQuickPlannerCard } from './panchang/ShubhMuhuratQuickPlannerCard';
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
import { WhatsAppMorningBulletinModal } from './share/WhatsAppMorningBulletinModal';
import { MorningAudioBriefingBar } from './common/MorningAudioBriefingBar';
import { CelestialSphere3DCanvas } from './kundali/CelestialSphere3DCanvas';
import {
  ObservatoryAspectKind,
  ObservatoryChartMode,
  buildObservatorySceneData,
} from '../lib/observatory3d';
import { PlanetKey } from '../lib/vedicKundali';
import { StudioTemplateMode } from './share/VisualShareCardStudio';

interface HomeDashboardProps {
  panchang: PanchangData;
  selectedDate: Date;
  onShiftDate: (deltaDays: number) => void;
  onResetToday?: () => void;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onNavigate: (tab: WorkspaceTabId) => void;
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

const PRESET_EN_LABELS: Record<string, string> = {
  'daily-panchang': 'Daily Panchang',
  'jyotish-analyst': 'Jyotish & Behaviour',
  'bhakti-sadhana': 'Bhakti & Sadhana',
};

const STORAGE_JAPA_KEY = 'astropi_daily_japa_v1';
const STORAGE_SADHANA_DAYS_KEY = 'astropi_sadhana_days_v1';
const STORAGE_DISMISSED_ANTAR_ALERTS_KEY = 'astropi_dismissed_antar_alerts_v1';
const STORAGE_HOME_DENSITY_KEY = 'astropi_home_density_v1';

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
  onResetToday,
  nowMinutes,
  languageMode,
  onNavigate,
  behaviourLogs,
  onQuickMoodLog,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, dasha, ashtakavargaReport } = useUserProfile();
  const { homepageConfig, applyHomepagePreset } = useAppSettings();
  const dateKey = getDateKey(selectedDate);
  const todayDateKey = getDateKey(new Date());
  const isSelectedToday = dateKey === todayDateKey;

  const [japaCount, setJapaCount] = useState<number>(() => loadJapaCount(dateKey));
  const [sadhanaDays, setSadhanaDays] = useState<string[]>(() => loadSadhanaDays());
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() =>
    loadDismissedAntarAlerts()
  );
  const [densityMode, setDensityMode] = useState<'deep' | 'compact'>(() =>
    loadInitialDensityMode()
  );
  const [guidedSadhanaOpen, setGuidedSadhanaOpen] = useState(false);
  const [previewTransitionAlert, setPreviewTransitionAlert] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [muhuratCardMode, setMuhuratCardMode] = useState<'ribbon' | 'dial'>('ribbon');
  const [dashboardView, setDashboardView] = useState<'list' | 'celestial3d'>('list');
  const [previewMode, setPreviewMode] = useState<ObservatoryChartMode>('sky');
  const [previewSelectedPlanet, setPreviewSelectedPlanet] = useState<PlanetKey>('moon');
  const [previewAutoRotate, setPreviewAutoRotate] = useState<boolean>(true);
  const [previewAspects, setPreviewAspects] = useState<Set<ObservatoryAspectKind>>(
    () => new Set<ObservatoryAspectKind>(['parashari', 'trine', 'conjunction'])
  );
  const [previewFocusRequest, setPreviewFocusRequest] = useState<{
    key: PlanetKey;
    nonce: number;
  } | null>(null);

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

  const handleIncrementJapa = () => {
    setJapaCount((prev) => {
      const next = prev >= 108 ? 1 : prev + 1;
      try {
        localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: next }));
        window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetJapa = () => {
    setJapaCount(0);
    try {
      localStorage.setItem(STORAGE_JAPA_KEY, JSON.stringify({ dateKey, count: 0 }));
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    } catch {
      // ignore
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

  const live3DSceneData = useMemo(() => {
    if (dashboardView !== 'celestial3d') return null;
    const transitMoment = new Date(selectedDate);
    transitMoment.setHours(Math.floor(nowMinutes / 60), nowMinutes % 60, 0, 0);
    return buildObservatorySceneData({
      natalKundali: kundali,
      transitDate: transitMoment,
      city: panchang.city,
      mode: previewMode,
    });
  }, [dashboardView, selectedDate, nowMinutes, kundali, panchang.city, previewMode]);

  const togglePreviewAspect = (kind: ObservatoryAspectKind) => {
    setPreviewAspects((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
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

  const activePresetId = useMemo(() => {
    const enabledSet = new Set(enabledBlockIds);
    for (const preset of HOMEPAGE_ROLE_PRESETS) {
      if (
        preset.blockIds.length === enabledBlockIds.length &&
        preset.blockIds.every((id) => enabledSet.has(id))
      ) {
        return preset.id;
      }
    }
    return null;
  }, [enabledBlockIds]);

  const greetingText = useMemo(() => {
    const hour = Math.floor(nowMinutes / 60);
    const nameSuffix = profile.name.trim()
      ? `, ${profile.name.trim()}`
      : isEn
        ? ', Seeker'
        : ', साधक';
    if (hour < 12) return isEn ? `Good Morning${nameSuffix}` : `शुभ प्रभात${nameSuffix}`;
    if (hour < 17) return isEn ? `Good Afternoon${nameSuffix}` : `शुभ मध्याह्न${nameSuffix}`;
    return isEn ? `Good Evening${nameSuffix}` : `शुभ संध्या${nameSuffix}`;
  }, [nowMinutes, profile.name, isEn]);

  const handleAskAcharya = async (questionOverride?: string) => {
    const q = (questionOverride ?? qaInput).trim();
    if (!q || qaLoading) return;
    if (questionOverride) setQaInput(questionOverride);
    setQaLoading(true);
    setQaError(null);
    try {
      const res = await fetch('/api/jyotish-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      const data = (await res.json()) as {
        answerHi?: string;
        answer?: string;
        summaryHi?: string;
        error?: string;
      };
      if (!res.ok) {
        setQaError(
          data.error ||
            (isEn ? 'Unable to reach Acharya service.' : 'आचार्य सेवा से संपर्क नहीं हो सका।')
        );
      } else {
        setQaAnswer(
          data.answerHi ||
            data.answer ||
            data.summaryHi ||
            (isEn ? 'Insight generated.' : 'मार्गदर्शन प्राप्त हुआ।')
        );
      }
    } catch {
      setQaError(
        isEn
          ? 'Network unavailable. All Panchang and Behaviour calculations remain fully available offline.'
          : 'नेटवर्क अनुपलब्ध है। सभी पंचांग व व्यवहार गणनाएँ ऑफ़लाइन पूर्णतः उपलब्ध हैं।'
      );
    } finally {
      setQaLoading(false);
    }
  };

  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const renderBehaviourPulseCard = () => (
    <article
      key="astropi-behaviour-pulse"
      className="md:col-span-6 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/80 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/50 dark:from-indigo-950/40 dark:via-dark-surface-container-low dark:to-sky-950/30 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden"
    >
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-gradient-to-br from-indigo-500/15 to-purple-500/15 blur-2xl pointer-events-none" />

      <header className="flex items-start justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-500/25 shrink-0">
            <span className="material-symbols-outlined text-[22px]">psychology</span>
          </span>
          <div>
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex flex-wrap items-center gap-1.5">
              <span>{isEn ? 'AstroPI Behaviour Pulse' : 'AstroPI व्यवहार पल्स'}</span>
              <span aria-hidden="true" className="text-indigo-400">·</span>
              <span className="font-bold text-indigo-900 dark:text-indigo-200">
                {behaviourPulse.mahadashaNameHi}/{behaviourPulse.antardashaNameHi} {isEn ? 'Dasha' : 'दशा'}
              </span>
            </div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5 text-balance">
              {isEn ? behaviourPulse.weatherLabelEn : behaviourPulse.weatherLabelHi}
            </h2>
          </div>
        </div>
        <div className="text-right shrink-0 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-dark-surface-container border border-indigo-200/70 dark:border-indigo-800/70 shadow-xs">
          <div className="font-mono text-xl font-bold tabular-nums text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">
            {behaviourPulse.harmonyScore}%
          </div>
          <div className="text-[10px] font-semibold text-indigo-600/80 dark:text-indigo-300/80 uppercase tracking-wider">
            {isEn
              ? `Moon H${behaviourPulse.chandraHouseFromNatal}`
              : `चन्द्र भाव ${behaviourPulse.chandraHouseFromNatal}`}
          </div>
        </div>
      </header>

      <p className="text-sm text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed relative z-10 font-medium">
        {isEn ? behaviourPulse.mindToneEn : behaviourPulse.mindToneHi}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs relative z-10">
        <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs">
          <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400">check_circle</span>
            <span>{isEn ? 'Aligned Action' : 'आज का सार्थक अभ्यास'}</span>
          </div>
          <p className="text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
            {isEn ? behaviourPulse.doActionEn : behaviourPulse.doActionHi}
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60 shadow-2xs">
          <div className="font-bold text-rose-800 dark:text-rose-300 mb-1 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-rose-600 dark:text-rose-400">warning</span>
            <span>{isEn ? 'Watch Out For' : 'मानसिक सावधानी'}</span>
          </div>
          <p className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
            {isEn ? behaviourPulse.avoidActionEn : behaviourPulse.avoidActionHi}
          </p>
        </div>
      </div>

      {/* 1-Tap Mood Check-in */}
      <div className="pt-3 border-t border-indigo-100 dark:border-indigo-900/60 flex flex-col gap-2 relative z-10">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {todayMoodLogged
              ? isEn
                ? `Logged today: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelEn}`
                : `आज दर्ज मनःस्थिति: ${BEHAVIOUR_MOOD_META[todayMoodLogged.mood].labelHi}`
              : isEn
                ? 'Quick Mood Check-in (auto-tagged with Tithi & Dasha):'
                : 'त्वरित मनःस्थिति दर्ज करें:'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('jyotish')}
            className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline whitespace-nowrap"
          >
            {isEn ? 'Behaviour Hub →' : 'व्यवहार हब →'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map((moodKey) => {
            const meta = BEHAVIOUR_MOOD_META[moodKey];
            const isSelected = todayMoodLogged?.mood === moodKey;
            return (
              <button
                key={moodKey}
                type="button"
                onClick={() => onQuickMoodLog(moodKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm'
                    : 'border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-300'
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
      case 'daily-summary':
        return (
          <article
            key={id}
            className="md:col-span-5 rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-rose-500/10 dark:from-amber-950/50 dark:via-orange-950/30 dark:to-rose-950/35 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden"
          >
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 blur-2xl pointer-events-none" />

            <header className="flex items-start justify-between gap-3 relative z-10">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-bold shadow-md shadow-orange-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[24px]">wb_sunny</span>
                </span>
                <div>
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {isEn ? "Today's Panchang" : 'आज का पंचांग'} · {panchang.dateStrHi}
                  </div>
                  <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {isEn
                      ? WEEKDAY_EN[panchang.weekdayIndex]
                      : `${panchang.weekdayHi} · ${WEEKDAY_EN[panchang.weekdayIndex].split(' · ')[0]}`}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onShiftDate(-1)}
                  aria-label={isEn ? 'Previous day' : 'पिछला दिन'}
                  className="w-8 h-8 rounded-lg border border-amber-300/60 dark:border-amber-700/60 bg-white/80 dark:bg-dark-surface-container flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 transition-colors shadow-2xs"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShiftDate(1)}
                  aria-label={isEn ? 'Next day' : 'अगला दिन'}
                  className="w-8 h-8 rounded-lg border border-amber-300/60 dark:border-amber-700/60 bg-white/80 dark:bg-dark-surface-container flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 transition-colors shadow-2xs"
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </div>
            </header>

            {/* Clean Hairline-Separated Auspicious & Caution Timing Summary */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 relative z-10 text-xs pt-0.5">
              {abhijit && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300 font-mono tabular-nums">
                  <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">verified</span>
                  <span>अभिजित: {formatTimeShortHi(abhijit.startMinutes)}–{formatTimeShortHi(abhijit.endMinutes)}</span>
                </span>
              )}
              {rahuKaal && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-300 font-mono tabular-nums">
                  <span className="material-symbols-outlined text-[15px] text-rose-600 dark:text-rose-400" aria-hidden="true">block</span>
                  <span>राहुकाल: {formatTimeShortHi(rahuKaal.startMinutes)}–{formatTimeShortHi(rahuKaal.endMinutes)}</span>
                </span>
              )}
            </div>

            <div className="divide-y divide-amber-200/60 dark:divide-amber-800/40 border-y border-amber-200/70 dark:border-amber-800/50 relative z-10">
              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Tithi' : 'तिथि'}
                </span>
                <div className="text-right flex items-center gap-2">
                  <span className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                    {tithiLimb?.nameHi}
                  </span>
                  {tithiLimb?.endTimeMinutes !== null &&
                    tithiLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-xs tabular-nums text-amber-800 dark:text-amber-300 font-semibold">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(tithiLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Nakshatra' : 'नक्षत्र'}
                </span>
                <div className="text-right flex items-center gap-2">
                  <span className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                    {nakshatraLimb?.nameHi}
                  </span>
                  {nakshatraLimb?.endTimeMinutes !== null &&
                    nakshatraLimb?.endTimeMinutes !== undefined && (
                      <span className="font-mono text-xs tabular-nums text-emerald-800 dark:text-emerald-300 font-semibold">
                        {isEn ? 'till' : 'तक'} {formatTimeShortHi(nakshatraLimb.endTimeMinutes)}
                      </span>
                    )}
                </div>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Yoga / Karana' : 'योग · करण'}
                </span>
                <span className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface">
                  {yogaLimb?.nameHi} · {karanaLimb?.nameHi}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <span className="text-xs font-semibold text-amber-900/80 dark:text-amber-200/80">
                  {isEn ? 'Sunrise / Sunset' : 'सूर्योदय · सूर्यास्त'}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2 relative z-10">
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 dark:text-amber-300 font-bold">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">schedule</span>
                <span>होरा: {activeHoraState.activeHora.nameHi}</span>
              </span>
              <div className="flex items-center gap-3">
                {onOpenShareStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenShareStudio('panchang')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 hover:underline"
                    title={isEn ? 'Share Panchang Card' : 'पंचांग कार्ड शेयर करें'}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      auto_awesome_mosaic
                    </span>
                    <span>{isEn ? 'Share Card' : 'शेयर कार्ड'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('panchang')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 hover:underline"
                >
                  <span>{isEn ? 'Full Panchang' : 'संपूर्ण पंचांग'}</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </footer>
          </article>
        );

      case 'solar-dial':
        return (
          <div key={id} className="md:col-span-7 flex flex-col gap-4">
            {/* View Mode Toggle: 24h Ribbon vs Solar Dial */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-amber-500">
                  {muhuratCardMode === 'ribbon' ? 'linear_scale' : 'timelapse'}
                </span>
                <span>{isEn ? 'Muhurat Timeline View' : 'मुहूर्त दृश्य मोड'}</span>
              </span>
              <div className="flex rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden p-0.5 bg-light-surface-container dark:bg-dark-surface-container text-xs">
                <button
                  type="button"
                  onClick={() => setMuhuratCardMode('ribbon')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors flex items-center gap-1 ${
                    muhuratCardMode === 'ribbon'
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:text-light-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">linear_scale</span>
                  <span>{isEn ? '24h Ribbon' : '२४-घंटे रेखा'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMuhuratCardMode('dial')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors flex items-center gap-1 ${
                    muhuratCardMode === 'dial'
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:text-light-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">timelapse</span>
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

            {/* Instant Action Advisor */}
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
            className="md:col-span-3 rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-orange-500/15 dark:from-amber-950/50 dark:via-yellow-950/30 dark:to-orange-950/40 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4 relative overflow-hidden"
          >
            <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-gradient-to-br from-amber-400/20 to-orange-500/20 blur-2xl pointer-events-none" />

            <header className="flex items-start justify-between gap-2 relative z-10">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-md shadow-orange-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[20px]">temple_hindu</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Daily Mantra Japa' : 'दैनिक मंत्र जप'}
                  </h2>
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {isEn
                      ? `${todayMantra.planetEn} · 108 Mala`
                      : `${todayMantra.planetHi} · १०८ माला`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetJapa}
                aria-label={isEn ? 'Reset Japa count' : 'जप रीसेट करें'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 dark:hover:bg-dark-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
              </button>
            </header>

            <div className="flex flex-col gap-2 relative z-10">
              <p className="font-headline text-xl leading-snug font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-orange-600 to-rose-700 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300">
                {todayMantra.mantra}
              </p>
              <p className="text-xs leading-relaxed text-light-on-surface/90 dark:text-dark-on-surface/90 font-medium">
                {isEn ? todayMantra.meaningEn : todayMantra.meaningHi}
              </p>
            </div>

            <footer className="pt-3 border-t border-amber-200/60 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-2 relative z-10">
              <div className="flex items-baseline gap-1 font-mono tabular-nums">
                <span className="text-2xl font-bold text-amber-800 dark:text-amber-300">
                  {japaCount}
                </span>
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  / 108
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGuidedSadhanaOpen(true)}
                  className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-xl border border-amber-500/60 bg-white/80 dark:bg-dark-surface-container text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    self_improvement
                  </span>
                  <span>{isEn ? 'Guided' : 'सजीव साधना'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleIncrementJapa}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold transition-all active:scale-95 text-xs shadow-md shadow-orange-500/25 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    touch_app
                  </span>
                  <span>{isEn ? '+1 Bead' : '+१ मनका'}</span>
                </button>
              </div>
            </footer>
          </article>
        );

      case 'daily-rashifal':
        return (
          <article
            key={id}
            className="md:col-span-6 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/40 via-white to-orange-50/30 dark:from-dark-surface-container-low dark:to-dark-surface-container p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-md shadow-amber-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[22px]">auto_stories</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {dailyRashifal.rashiMeta.nameHi} {isEn ? 'Rashifal' : 'राशिफल'} ·{' '}
                    {dailyRashifal.rashiMeta.nameEn.split(' · ')[0]}
                  </h2>
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {dailyRashifal.forecast.chandrabalaLabelHi} · {dailyRashifal.forecast.toneHi}
                  </p>
                </div>
              </div>
              <select
                aria-label={isEn ? 'Select Moon Sign' : 'राशि चुनें'}
                value={selectedRashiIdx}
                onChange={(e) => setSelectedRashiIdx(Number(e.target.value))}
                className="rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-white/90 dark:bg-dark-surface-container px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 shadow-2xs"
              >
                {RASHI_META_TABLE.map((r) => (
                  <option key={r.rashiIndex} value={r.rashiIndex}>
                    {isEn ? r.nameEn : `${r.nameHi} (${r.nameEn.split(' · ')[0]})`}
                  </option>
                ))}
              </select>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-sky-50/90 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60 shadow-2xs">
                <div className="font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5 mb-1">
                  <span className="material-symbols-outlined text-[16px] text-sky-600 dark:text-sky-400">work</span>
                  <span>{isEn ? 'Career & Work' : 'कार्य व कर्मक्षेत्र'}</span>
                </div>
                <p className="text-sky-950 dark:text-sky-100 leading-relaxed font-medium">
                  {dailyRashifal.forecast.careerHi}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                  <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400">payments</span>
                  <span>{isEn ? 'Finance' : 'अर्थ व निर्णय'}</span>
                </div>
                <p className="text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
                  {dailyRashifal.forecast.financeHi}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60 shadow-2xs">
                <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5 mb-1">
                  <span className="material-symbols-outlined text-[16px] text-rose-600 dark:text-rose-400">diversity_1</span>
                  <span>{isEn ? 'Family & Bonds' : 'परिवार व संबंध'}</span>
                </div>
                <p className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                  {dailyRashifal.forecast.familyHi}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 shadow-2xs">
                <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                  <span className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400">self_improvement</span>
                  <span>{isEn ? 'Health & Mind' : 'स्वास्थ्य व मन'}</span>
                </div>
                <p className="text-amber-950 dark:text-amber-100 leading-relaxed font-medium">
                  {dailyRashifal.forecast.healthHi}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 text-xs pt-3 border-t border-amber-200/50 dark:border-amber-800/50">
              <span className="inline-flex items-center gap-1.5 font-medium text-light-on-surface dark:text-dark-on-surface">
                <span>{isEn ? 'Lucky' : 'शुभ रंग/अंक'}:</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/80 font-bold text-amber-900 dark:text-amber-200 border border-amber-300/60">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 inline-block shadow-2xs" />
                  <span>{dailyRashifal.rashiMeta.luckyColorHi} · {dailyRashifal.rashiMeta.luckyNumber}</span>
                </span>
              </span>
              <span className="text-xs text-amber-800 dark:text-amber-300 font-semibold truncate max-w-full">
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
            className="md:col-span-4 rounded-2xl border border-sky-200/80 dark:border-sky-800/60 bg-gradient-to-br from-sky-50/50 via-white to-indigo-50/40 dark:from-sky-950/40 dark:via-dark-surface-container-low dark:to-indigo-950/30 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-sky-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[20px]">bedtime</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {id === 'chandra-gochar'
                      ? isEn
                        ? 'Chandra Gochar'
                        : 'चन्द्र गोचर स्थिति'
                      : isEn
                        ? 'Graha Hora & Moon'
                        : 'ग्रह होरा व चन्द्र गोचर'}
                  </h2>
                  <p className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                    {id === 'chandra-gochar'
                      ? isEn
                        ? 'Sidereal Lunar Transit & Nakshatra Pada'
                        : 'वर्तमान चन्द्र राशि, नक्षत्र व पद'
                      : isEn
                        ? 'Live Planetary Hour & Transit'
                        : 'सक्रिय होरा व चन्द्र राशि स्थिति'}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums font-bold px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950/80 text-sky-900 dark:text-sky-200 border border-sky-300/80">
                {Math.round(panchang.moonIllumination)}% {isEn ? 'Moon' : 'प्रकाश'}
              </span>
            </header>

            <div className="flex flex-col gap-2.5">
              <div className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-200 truncate flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400">schedule</span>
                    <span>{activeHoraState.activeHora.nameHi}</span>
                  </div>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 line-clamp-1 font-medium mt-0.5">
                    {activeHoraState.activeHora.descriptionHi}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums font-bold text-amber-900 dark:text-amber-200 bg-amber-200/70 dark:bg-amber-900/60 px-2 py-0.5 rounded-md shrink-0">
                  {formatTimeShortHi(activeHoraState.activeHora.startMinutes)}–
                  {formatTimeShortHi(activeHoraState.activeHora.endMinutes)}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-sky-950 dark:text-sky-200 truncate flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-sky-600 dark:text-sky-400">brightness_medium</span>
                    <span>{chandraGochar.currentRashi.nameHi} {isEn ? 'Moon' : 'राशि में चन्द्र'}</span>
                  </div>
                  <p className="text-[11px] text-sky-800/90 dark:text-sky-300/90 truncate font-medium mt-0.5">
                    {chandraGochar.currentNakshatraNameHi} · {isEn ? 'Pada' : 'पद'}{' '}
                    {chandraGochar.currentNakshatraPada}
                  </p>
                </div>
                <span className="font-bold text-xs text-sky-800 dark:text-sky-300">
                  {chandraGochar.currentRashi.elementHi}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-2.5 border-t border-sky-200/60 dark:border-sky-800/60 text-xs">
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
                className="font-bold text-sky-700 dark:text-sky-400 hover:underline shrink-0"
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
            className="md:col-span-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 dark:from-emerald-950/40 dark:via-dark-surface-container-low dark:to-teal-950/30 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[20px]">explore</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Daily Guide' : 'दैनिक मार्गदर्शिका'}
                  </h2>
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Do, Avoid & Disha Shool' : 'शुभ कार्य, सावधानी व दिशाशूल'}
                  </p>
                </div>
              </div>
            </header>

            <ul className="flex flex-col gap-2.5 text-xs">
              <li className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-100/60 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60">
                <span
                  className="material-symbols-outlined text-[18px] text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="text-emerald-950 dark:text-emerald-100 leading-relaxed font-medium">
                  {tithiLimb?.guidanceHi ||
                    (isEn
                      ? 'Plan high-focus tasks around Abhijit Muhurat.'
                      : 'महत्वपूर्ण कार्य अभिजित मुहूर्त में प्रारंभ करें।')}
                </span>
              </li>
              <li className="flex items-start gap-2 p-2.5 rounded-xl bg-teal-100/60 dark:bg-teal-950/40 border border-teal-200/70 dark:border-teal-800/60">
                <span
                  className="material-symbols-outlined text-[18px] text-teal-600 dark:text-teal-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  spa
                </span>
                <span className="text-teal-950 dark:text-teal-100 leading-relaxed font-medium">
                  {chandraGochar.currentRashi.sadhanaTipHi}
                </span>
              </li>
              <li className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-100/60 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/60">
                <span
                  className="material-symbols-outlined text-[18px] text-rose-600 dark:text-rose-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  cancel
                </span>
                <span className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                  {isEn ? 'Disha Shool' : 'दिशाशूल'}: {panchang.dishaShoolHi} (
                  {panchang.dishaShoolRemedyHi})
                </span>
              </li>
            </ul>

            <footer className="pt-2.5 border-t border-emerald-200/60 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between font-medium">
              <span>
                {isEn ? 'Choghadiya' : 'चौघड़िया'}:{' '}
                <strong className="text-emerald-900 dark:text-emerald-100 font-bold">
                  {activeChoghadiya?.nameHi ?? '—'}
                </strong>
              </span>
              {activeChoghadiya && (
                <span className="font-mono tabular-nums font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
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
            className="md:col-span-4 rounded-2xl border border-rose-200/80 dark:border-rose-800/60 bg-gradient-to-br from-rose-50/50 via-white to-amber-50/40 dark:from-rose-950/40 dark:via-dark-surface-container-low dark:to-amber-950/30 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-md shadow-rose-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[20px]">self_improvement</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Sadhana & Festivals' : 'साधना व आगामी व्रत'}
                  </h2>
                  <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                    {isEn
                      ? `${completedCount14}/14 Days Logged`
                      : `गत १४ दिनों में ${completedCount14} दिन पूर्ण`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTodaySadhana}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-xs ${
                  sadhanaDays.includes(dateKey)
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-500/20'
                    : 'border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-dark-surface-container text-rose-800 dark:text-rose-300 hover:bg-rose-50'
                }`}
              >
                {sadhanaDays.includes(dateKey)
                  ? isEn
                    ? 'Done Today ✓'
                    : 'आज पूर्ण ✓'
                  : isEn
                    ? 'Mark Today'
                    : 'आज दर्ज करें'}
              </button>
            </header>

            {/* Glowing Jewel Beads for 14-day Sadhana Streak */}
            <div>
              <div className="text-[11px] font-semibold text-rose-900/80 dark:text-rose-300/80 mb-2">
                {isEn ? '14-Day Sadhana Rhythm' : '१४-दिवसीय साधना चक्र'}:
              </div>
              <div className="flex items-center gap-2 flex-wrap" aria-label="14 day Sadhana streak">
                {recent14Days.map((d) => (
                  <span
                    key={d.key}
                    title={d.key}
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-transform ${
                      d.done
                        ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-xs shadow-emerald-500/30 scale-105'
                        : d.isToday
                          ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-white ring-2 ring-amber-300 dark:ring-amber-700 animate-pulse'
                          : 'border border-rose-200 dark:border-rose-800/60 bg-white/60 dark:bg-dark-surface-container text-rose-300'
                    }`}
                  >
                    {d.done ? '✓' : ''}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2.5 border-t border-rose-200/60 dark:border-rose-800/60">
              {upcomingFestivals.slice(0, 2).map((fest) => (
                <div
                  key={fest.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/80 dark:bg-dark-surface-container border border-amber-200/70 dark:border-amber-800/60 text-xs shadow-2xs"
                >
                  <span className="font-bold text-amber-950 dark:text-amber-200 truncate flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400">celebration</span>
                    <span>{fest.titleHi}</span>
                  </span>
                  <span className="font-mono tabular-nums font-bold text-amber-800 dark:text-amber-300 bg-amber-200/60 dark:bg-amber-900/40 px-2 py-0.5 rounded-md shrink-0">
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
            className="md:col-span-4 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/50 via-white to-orange-50/40 dark:from-amber-950/40 dark:via-dark-surface-container-low dark:to-orange-950/30 p-5 md:p-6 shadow-sm flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-md shadow-amber-500/25 shrink-0">
                  <span className="material-symbols-outlined text-[20px]">schedule</span>
                </span>
                <div>
                  <h2 className="font-title text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Muhurat & Rahu Kaal' : 'शुभ मुहूर्त व राहुकाल'}
                  </h2>
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {isEn ? 'Key Auspicious & Caution Windows' : 'प्रमुख शुभ व वर्ज्य समय'}
                  </p>
                </div>
              </div>
            </header>
            <div className="flex flex-col gap-2 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between shadow-2xs">
                <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400">verified</span>
                  <span>{isEn ? 'Abhijit Muhurat' : 'अभिजित मुहूर्त'}</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-900 dark:text-emerald-100">
                  {abhijit
                    ? `${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
                    : isEn
                      ? 'None today'
                      : 'आज नहीं'}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/60 flex items-center justify-between shadow-2xs">
                <span className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-rose-600 dark:text-rose-400">block</span>
                  <span>{isEn ? 'Rahu Kaal' : 'राहुकाल'}</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-rose-900 dark:text-rose-100">
                  {rahuKaal
                    ? `${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}`
                    : '—'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 hover:underline"
            >
              {isEn ? 'All Choghadiya →' : 'संपूर्ण चौघड़िया →'}
            </button>
          </article>
        );

      case 'vedic-festivals':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Upcoming Festivals & Vrats' : 'आगामी पर्व व व्रत'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Next 30 days' : 'आगामी ३० दिवस'}
                </p>
              </div>
              <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary">
                celebration
              </span>
            </header>
            <div className="flex flex-col gap-2">
              {upcomingFestivals.map((fest) => (
                <div
                  key={fest.id}
                  className="px-3 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {fest.titleHi}
                  </span>
                  <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {fest.dayNum} {fest.monthShortHi}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Festival Calendar →' : 'पर्व कैलेंडर →'}
            </button>
          </article>
        );

      case 'daily-rituals':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Daily Rituals & Sandhya' : 'दैनिक साधना व अनुष्ठान'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {panchang.weekdayHi} · {tithiLimb?.deityHi}
                </p>
              </div>
              <span className="material-symbols-outlined text-light-primary dark:text-dark-primary">
                temple_hindu
              </span>
            </header>
            <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Light a lamp at sunset (${formatTimeShortHi(panchang.sunsetMinutes)}) and recite ${todayMantra.planetEn} or pause for 5 minutes of silent breathwork.`
                : `सूर्यास्त (${formatTimeShortHi(panchang.sunsetMinutes)}) पर दीप प्रज्वलन कर ${todayMantra.planetHi} मंत्र अथवा ५ मिनट शांत प्राणायाम करें।`}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('pooja')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Open Bhakti Library →' : 'भक्ति व पूजा संग्रह →'}
            </button>
          </article>
        );

      case 'lunar-phase-calendar':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Lunar Phase & Paksha' : 'चन्द्र कला व पक्ष स्थिति'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {panchang.purnimantaMonthHi} · {panchang.pakshaHi}
                </p>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                {Math.round(panchang.moonIllumination)}%
              </span>
            </header>
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tithiLimb?.nameHi} · {panchang.chandraRashiHi} {isEn ? 'Moon' : 'राशि'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="self-end text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
            >
              {isEn ? 'Monthly Calendar →' : 'मासिक कैलेंडर →'}
            </button>
          </article>
        );

      case 'vedic-insights':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <span className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
              {isEn ? 'Daily Vedic Principle' : 'दैनिक वैदिक अंतर्दृष्टि'}
            </span>
            <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
            </h2>
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tithiLimb?.guidanceHi}
            </p>
          </article>
        );

      case 'astronomy-fact':
        return (
          <article
            key={id}
            className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3"
          >
            <span className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {isEn ? 'Surya Siddhanta Astronomy' : 'सूर्य सिद्धांत · खगोल तथ्य'}
            </span>
            <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Lahiri Sidereal Ayanamsha' : 'लाहिड़ी चित्रपक्ष अयनांश'}
            </h2>
            <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
            </p>
          </article>
        );

      case 'jyotish-qa':
        return (
          <article
            key={id}
            className="md:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4"
          >
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Jyotish Acharya & Behaviour Q&A' : 'ज्योतिष आचार्य एवं व्यवहार प्रश्नोत्तरी'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `Grounded in ${kundali.lagnaRashiNameHi} Lagna · ${dasha.activeMahadasha.planet.nameHi} Mahadasha · Today's ${nakshatraLimb?.nameHi ?? ''} Transit`
                    : `${kundali.lagnaRashiNameHi} लग्न · ${dasha.activeMahadasha.planet.nameHi} महादशा · आज का ${nakshatraLimb?.nameHi ?? ''} गोचर आधारित`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kundali')}
                className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline self-start sm:self-auto"
              >
                {isEn ? 'Edit Birth Profile →' : 'जन्म विवरण संपादित करें →'}
              </button>
            </header>

            <div className="flex flex-wrap gap-2">
              {(isEn
                ? [
                    `How does today's ${nakshatraLimb?.nameHi ?? ''} Moon affect my focus and communication?`,
                    `What behavioural habits work best during ${dasha.activeMahadasha.planet.nameHi} Mahadasha?`,
                    'When is the best Muhurat window today for an important decision?',
                  ]
                : [
                    `आज का ${nakshatraLimb?.nameHi ?? ''} चन्द्र गोचर मेरे मन और संवाद को कैसे प्रभावित करेगा?`,
                    `${dasha.activeMahadasha.planet.nameHi} महादशा में कौन-सी दैनिक आदतें सर्वश्रेष्ठ हैं?`,
                    'आज महत्वपूर्ण निर्णय लेने के लिए सर्वश्रेष्ठ शुभ मुहूर्त कौन-सा है?',
                  ]
              ).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleAskAcharya(prompt)}
                  className="px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors text-left"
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
                    ? 'Ask Acharya about your Kundali, active Dasha, emotions, or today’s Muhurat...'
                    : 'अपनी कुंडली, दशा, मानसिक प्रवृत्ति या आज के मुहूर्त के बारे में प्रश्न पूछें...'
                }
                className="flex-1 min-h-[42px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline px-3.5 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
              <button
                type="submit"
                disabled={qaLoading || !qaInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container disabled:opacity-50 text-xs font-semibold whitespace-nowrap"
              >
                <span>
                  {qaLoading
                    ? isEn
                      ? 'Consulting...'
                      : 'विश्लेषण जारी...'
                    : isEn
                      ? 'Ask Acharya'
                      : 'प्रश्न पूछें'}
                </span>
              </button>
            </form>

            {qaError && (
              <div className="p-3 rounded-lg border border-light-error/30 bg-light-error-container/50 dark:bg-dark-error-container/30 text-xs text-light-on-error-container dark:text-dark-on-error-container">
                {qaError}
              </div>
            )}

            {qaAnswer && (
              <div className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre-line">
                {qaAnswer}
              </div>
            )}
          </article>
        );

      case 'dasha-psychology':
        return (
          <div key={id} id="home-dasha-psychology" className="md:col-span-12">
            <DashaPsychologyInsightCard
              dasha={dasha}
              kundali={kundali}
              selectedDate={selectedDate}
              languageMode={languageMode}
              onNavigate={onNavigate}
              onOpenShareStudio={() => onOpenShareStudio('dasha')}
            />
          </div>
        );

      case 'dasha-timeline':
        return (
          <div key={id} id="home-dasha-timeline" className="md:col-span-12">
            <DashaTimelineCard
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
          </div>
        );

      case 'cosmic-alignment':
        return (
          <div key={id} id="home-cosmic-alignment" className="md:col-span-12">
            <CosmicAlignmentWidgets
              panchang={panchang}
              chandraGochar={chandraGochar}
              nowMinutes={nowMinutes}
              kundali={kundali}
              languageMode={languageMode}
              onNavigate={onNavigate}
            />
          </div>
        );

      case 'monthly-cosmic-trend':
        return (
          <div key={id} id="home-monthly-cosmic-trend" className="md:col-span-12">
            <MonthlyCosmicTrendCard
              selectedDate={selectedDate}
              city={panchang.city}
              kundali={kundali}
              languageMode={languageMode}
              onShiftDate={onShiftDate}
              onNavigate={onNavigate}
              onOpenShareStudio={() => onOpenShareStudio('monthly-trend')}
            />
          </div>
        );

      case 'cosmic-transit-map':
        return (
          <div key={id} id="home-cosmic-transit-map" className="md:col-span-12">
            <CosmicTransitMapCard
              selectedDate={selectedDate}
              kundali={kundali}
              city={panchang.city}
              ashtakavargaReport={ashtakavargaReport}
              languageMode={languageMode}
              onShiftDate={onShiftDate}
              onNavigate={onNavigate}
              onOpenShareStudio={() => onOpenShareStudio('transit-map')}
            />
          </div>
        );

      case 'muhurat-planner':
        return (
          <div key={id} id="home-muhurat-planner" className="md:col-span-12">
            <MuhuratDecisionPlannerCard
              selectedDate={selectedDate}
              city={panchang.city}
              kundali={kundali}
              languageMode={languageMode}
              onShiftDate={onShiftDate}
              onNavigate={onNavigate}
            />
          </div>
        );

      case 'mood-correlation':
        return (
          <div key={id} id="home-mood-correlation" className="md:col-span-12">
            <MoodDashaCorrelationCard
              behaviourLogs={behaviourLogs}
              selectedDate={selectedDate}
              panchang={panchang}
              kundali={kundali}
              dasha={dasha}
              languageMode={languageMode}
              onQuickMoodLog={onQuickMoodLog}
              onNavigate={onNavigate}
            />
          </div>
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

  const hiddenInCompactCount = enabledBlockIds.length - visibleBlockIds.length;

  // Build final ordered Bento elements, inserting AstroPI Behaviour Pulse right after the top trio (or at start if fewer blocks)
  const orderedBentoElements = useMemo(() => {
    const elements: React.ReactNode[] = [];
    const pulseInsertIdx = Math.min(3, visibleBlockIds.length);
    visibleBlockIds.forEach((id, idx) => {
      if (idx === pulseInsertIdx) {
        elements.push(renderBehaviourPulseCard());
      }
      elements.push(renderBlock(id));
    });
    if (visibleBlockIds.length <= pulseInsertIdx) {
      elements.push(renderBehaviourPulseCard());
    }
    return elements;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    visibleBlockIds,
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
  ]);

  return (
    <div className="flex flex-col gap-6">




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

      {/* Spoken Morning Panchang Briefing */}
      <MorningAudioBriefingBar
        panchang={panchang}
        kundali={kundali}
        dasha={dasha}
        nowMinutes={nowMinutes}
        languageMode={languageMode}
        userName={profile.name}
      />



      {/* Personalized Daily Vedic Scorecard ("आज का आपका दिन") */}
      <PersonalDailyVedicScorecard
        panchang={panchang}
        kundali={kundali}
        dasha={dasha}
        languageMode={languageMode}
        onNavigate={onNavigate}
      />

      {/* Broadsheet 12-Column Customizable Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {orderedBentoElements}
      </section>

      {densityMode === 'compact' && hiddenInCompactCount > 0 && (
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Compact Focus View · ${hiddenInCompactCount} extended 30-day trend, D3 transit & deep insight cards collapsed.`
              : `संक्षिप्त एकाग्र दृश्य सक्रिय · ${hiddenInCompactCount} ३०-दिवसीय प्रवृत्ति, गोचर मानचित्र व गहन विश्लेषक खंड छिपे हैं।`}
          </span>
          <button
            type="button"
            onClick={() => setDensityMode('deep')}
            className="min-h-[40px] px-3.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {isEn ? 'Expand Deep Dive' : 'विस्तृत दृश्य खोलें'}
          </button>
        </div>
      )}

      {/* Progressive Disclosure: More Daily Insights & Astronomy Drawer */}
      <section className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
          className="w-full flex items-center justify-between py-2 text-left text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Surya Siddhanta · Astronomy' : 'सूर्य सिद्धांत · खगोल'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lahiri Sidereal Offset' : 'लाहिड़ी अयनांश व ऋतु'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                {panchang.ayanamsa.toFixed(3)}° · {panchang.ayanaHi} · {panchang.rituHi}
              </p>
            </article>

            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                {isEn ? 'Daily Vedic Principle' : 'दैनिक तिथि तत्व'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {tithiLimb?.nameHi} ({tithiLimb?.deityHi})
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tithiLimb?.guidanceHi}
              </p>
            </article>

            <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {isEn ? 'Evening Ritual' : 'संध्या वंदन'}
              </span>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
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
