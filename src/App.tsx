import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import type { SadhanaModeId } from './components/bhakti/BhaktiPoojaWorkspace';
import { CityLocation, DEFAULT_CITY, INDIAN_CITIES } from './data/indianCities';
import { BHAKTI_ENTRIES, BhaktiCategoryId } from './data/bhaktiLibrary';
import { calculateVedicPanchang } from './lib/vedicPanchang';
import { UpcomingVedicEvent } from './lib/vedicFestivals';
import {
  AppRouteState,
  JyotishSubViewId,
  PanchangSubViewId,
  SettingsSubViewId,
  buildPathFromRoute,
  formatDateParam,
  getWorkspacePageTitle,
  parseDateParam,
  parseLocationToRoute,
  withoutHiddenViews,
} from './lib/appRouter';
import {
  BehaviourCheckInEntry,
  BehaviourMoodId,
  deleteBehaviourCheckIn,
  loadBehaviourCheckIns,
  saveBehaviourCheckIn,
} from './lib/vedicBehaviour';
import { AppSettingsProvider, useAppSettings } from './context/AppSettingsContext';
import { ThemeEngine } from './components/common/ThemeEngine';
import { AppUpdateNotice } from './components/common/AppUpdateNotice';
import { UserProfileProvider, useUserProfile } from './context/UserProfileContext';
import { CloudSyncProvider } from './context/CloudSyncContext';
import { AmbientAudioProvider, useAmbientAudio } from './context/AmbientAudioContext';
import { BhavishyaSubViewId, KundaliSubViewId, WorkspaceTabId } from './types/navigation';
import { AppShellHeader, AppShellSidebar } from './components/AppShellHeader';
import {
  DateCityModal,
  QuickJumpModal,
  STORAGE_CUSTOM_GPS_CITY_KEY,
} from './components/GlobalModals';
import { HomeDashboard } from './components/HomeDashboard';
import type { GlossaryJumpTarget } from './components/VedicGlossaryModal';
import type { StudioTemplateMode } from './components/share/VisualShareCardStudio';
import { OfflineIndicator } from './components/PWAInstallButton';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import { AmbientAudioMiniBar } from './components/common/AmbientAudioMiniBar';
import { ToastProvider, useToast } from './context/ToastContext';
import { ReadingProgressBar } from './components/common/ReadingProgressBar';
import type { ShortcutActionId } from './components/common/KeyboardShortcutsModal';
import { WorkspaceBreadcrumbsBar } from './components/common/WorkspaceBreadcrumbsBar';
import { WorkspaceLoadingFallback } from './components/ui';
import { getPlanetNameEn } from './lib/dashaTransitionEngine';
import {
  RecentViewItem,
  loadRecentViews,
  recordRecentCity,
  recordRecentView,
  triggerHaptic, getPreferredScrollBehavior } from './lib/uxEnhancements';
import type { UpgradeCatalogItem } from './data/upgradesCatalog250';

const SimpleHome = lazy(() => import('./components/simple/SimpleHome'));

// Route-level code splitting so Home loads fast without downloading Three.js, D3, or secondary workspaces upfront
const PanchangWorkspace = lazy(() =>
  import('./components/panchang/PanchangWorkspace').then((m) => ({ default: m.PanchangWorkspace }))
);
const KundaliWorkspace = lazy(() =>
  import('./components/kundali/KundaliWorkspace').then((m) => ({ default: m.KundaliWorkspace }))
);
const LiveOrreryTransitView = lazy(() =>
  import('./components/kundali/LiveOrreryTransitView').then((m) => ({
    default: m.LiveOrreryTransitView,
  }))
);
const JyotishBehaviourWorkspace = lazy(() =>
  import('./components/jyotish/JyotishBehaviourWorkspace').then((m) => ({
    default: m.JyotishBehaviourWorkspace,
  }))
);
const BhaktiPoojaWorkspace = lazy(() =>
  import('./components/bhakti/BhaktiPoojaWorkspace').then((m) => ({
    default: m.BhaktiPoojaWorkspace,
  }))
);
const BhavishyaVidyaWorkspace = lazy(() =>
  import('./components/bhavishya/BhavishyaVidyaWorkspace').then((m) => ({
    default: m.BhavishyaVidyaWorkspace,
  }))
);
const SettingsWorkspace = lazy(() =>
  import('./components/settings/SettingsWorkspace').then((m) => ({ default: m.SettingsWorkspace }))
);
const VedicGlossaryModal = lazy(() =>
  import('./components/VedicGlossaryModal').then((m) => ({ default: m.VedicGlossaryModal }))
);
const VisualShareCardStudio = lazy(() =>
  import('./components/share/VisualShareCardStudio').then((m) => ({
    default: m.VisualShareCardStudio,
  }))
);
const WhatsAppMorningBulletinModal = lazy(() =>
  import('./components/share/WhatsAppMorningBulletinModal').then((m) => ({
    default: m.WhatsAppMorningBulletinModal,
  }))
);
const KeyboardShortcutsModal = lazy(() =>
  import('./components/common/KeyboardShortcutsModal').then((m) => ({
    default: m.KeyboardShortcutsModal,
  }))
);
const UpgradesExplorerModal = lazy(() =>
  import('./components/common/UpgradesExplorerModal').then((m) => ({
    default: m.UpgradesExplorerModal,
  }))
);
const FloatingAstrologerChatDrawer = lazy(() =>
  import('./components/common/AstrologerChatAssistant').then((m) => ({
    default: m.FloatingAstrologerChatDrawer,
  }))
);

const MOVED_MANN_VIEWS: Partial<Record<JyotishSubViewId, SadhanaModeId | 'vastu' | 'glossary'>> = {
  'mantra-rituals': 'mantra-rituals',
  'sadhana-journal': 'tracker',
  'scriptural-guide': 'shastra',
  'vastu-shastra': 'vastu',
  'wisdom-glossary': 'glossary',
};

const STORAGE_CITY_KEY = 'astropi_selected_city_v1';
const STORAGE_SIDEBAR_COLLAPSED_KEY = 'astropi_sidebar_collapsed_v1';
const KNOWN_BHAKTI_IDS = new Set<string>(BHAKTI_ENTRIES.map((e) => e.id));

function loadInitialCity(): CityLocation {
  try {
    const savedId = localStorage.getItem(STORAGE_CITY_KEY);
    if (savedId === 'gps-custom') {
      const rawGps = localStorage.getItem(STORAGE_CUSTOM_GPS_CITY_KEY);
      if (rawGps) {
        const parsed = JSON.parse(rawGps) as Partial<CityLocation>;
        if (
          parsed &&
          typeof parsed.lat === 'number' &&
          typeof parsed.lon === 'number' &&
          typeof parsed.tzOffset === 'number' &&
          typeof parsed.nameHi === 'string'
        ) {
          return {
            id: 'gps-custom',
            nameHi: parsed.nameHi,
            nameEn: parsed.nameEn ?? 'My GPS Location',
            stateHi: parsed.stateHi ?? 'GPS स्थान',
            lat: parsed.lat,
            lon: parsed.lon,
            tzOffset: parsed.tzOffset,
            region: parsed.region ?? 'india',
          };
        }
      }
    }
    if (savedId) {
      const found = INDIAN_CITIES.find((c) => c.id === savedId);
      if (found) return found;
    }
  } catch {
    // ignore
  }
  return INDIAN_CITIES.find((c) => c.id === 'varanasi') ?? DEFAULT_CITY;
}

function getDateKey(date: Date): string {
  return formatDateParam(date);
}

function getTodayDateKey(): string {
  return formatDateParam(new Date());
}

function readInitialRoute(): AppRouteState {
  if (typeof window === 'undefined') {
    return parseLocationToRoute('/', '', KNOWN_BHAKTI_IDS);
  }
  return parseLocationToRoute(
    window.location.pathname,
    window.location.search,
    KNOWN_BHAKTI_IDS
  );
}

interface ShareStudioLaunchState {
  open: boolean;
  mode: StudioTemplateMode;
  festival: UpcomingVedicEvent | null;
}

const FloatingScrollTopButton: React.FC<{
  show: boolean;
  scrollPct: number;
  isObservatory: boolean;
  sidebarCollapsed: boolean;
  isPageFullscreen: boolean;
  languageMode: 'hi' | 'hinglish' | 'en';
}> = ({ show, scrollPct, isObservatory, sidebarCollapsed, isPageFullscreen, languageMode }) => {
  const { isPlaying } = useAmbientAudio();
  if (!show || isObservatory) return null;

  const leftOffsetClass = isPageFullscreen
    ? 'left-3'
    : sidebarCollapsed
      ? 'left-3 md:left-[88px]'
      : 'left-3 md:left-[88px] lg:left-[260px]';

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, scrollPct));
  const strokeOffset = circumference * (1 - clampedPct / 100);

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      aria-label={
        languageMode === 'en'
          ? `Back to top (${clampedPct}% read)`
          : `ऊपर जाएँ (${clampedPct}% पढ़ा गया)`
      }
      title={languageMode === 'en' ? `Back to top (${clampedPct}%)` : `शीर्ष पर जाएँ (${clampedPct}%)`}
      className={`fixed ${
        isPlaying
          ? 'bottom-[calc(142px+env(safe-area-inset-bottom))] md:bottom-5'
          : 'bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-5'
      } ${leftOffsetClass} z-[35] w-11 h-11 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 text-amber-700 dark:text-amber-300 shadow-lg shadow-orange-500/20 border border-amber-300/70 dark:border-amber-500/40 hover:scale-105 active:scale-95 transition-transform motion-reduce:transition-none inline-flex items-center justify-center print:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
    >
      <svg
        viewBox="0 0 44 44"
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="3"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="url(#scrollRingGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeOffset}
        />
        <defs>
          <linearGradient id="scrollRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#f43f5e" />
          </linearGradient>
        </defs>
      </svg>
      <ArrowUp className="h-4 w-4 relative z-10" aria-hidden="true" />
    </button>
  );
};

interface InnerAppProps {
  routeState: AppRouteState;
  updateRoute: (patch: Partial<AppRouteState>) => void;
  selectedDate: Date;
  setSelectedDate: React.Dispatch<React.SetStateAction<Date>>;
  selectedCity: CityLocation;
  setSelectedCity: (city: CityLocation) => void;
  customTimeMinutes: number | null;
  setCustomTimeMinutes: (minutes: number | null) => void;
  onOpenCloudSettings: () => void;
  effectiveMode: 'simple' | 'advanced';
  onSwitchToSimple: () => void;
}

const AstroPiShell: React.FC<InnerAppProps> = ({
  routeState,
  updateRoute,
  selectedDate,
  setSelectedDate,
  selectedCity,
  setSelectedCity,
  customTimeMinutes,
  setCustomTimeMinutes,
  onOpenCloudSettings,
  effectiveMode,
  onSwitchToSimple,
}) => {
  const {
    languageMode,
    cycleLanguageMode,
    isDarkMode,
    toggleThemeMode,
    isPageFullscreen,
    togglePageFullscreen,
    exitPageFullscreen,
    toggleHighContrast,
    toggleZenReading,
    toggleNumeralStyle,
    astroEngineRevision,
  } = useAppSettings();
  const { dasha, kundali, setIsProfileEditorOpen } = useUserProfile();
  const { showToast } = useToast();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [dateCityOpen, setDateCityOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [upgradesOpen, setUpgradesOpen] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [recentViews, setRecentViews] = useState<RecentViewItem[]>(() => loadRecentViews());
  const [shareStudio, setShareStudio] = useState<ShareStudioLaunchState>({
    open: false,
    mode: 'panchang',
    festival: null,
  });
  const scrollByTabRef = useRef<Partial<Record<WorkspaceTabId, number>>>({});
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });
  const [behaviourLogs, setBehaviourLogs] = useState<BehaviourCheckInEntry[]>(() =>
    loadBehaviourCheckIns()
  );

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const effectiveNowMinutes = customTimeMinutes ?? nowMinutes;

  const openShareStudio = useCallback(
    (mode: StudioTemplateMode = 'panchang', festival: UpcomingVedicEvent | null = null) => {
      setShareStudio({ open: true, mode, festival });
    },
    []
  );

  useEffect(() => {
    const handleHydrated = () => {
      setBehaviourLogs(loadBehaviourCheckIns());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const pageMeta = useMemo(
    () => getWorkspacePageTitle(routeState, languageMode === 'en'),
    [routeState, languageMode]
  );

  useEffect(() => {
    document.title = pageMeta.title;
    if (routeState.activeTab !== 'home') {
      const subView =
        routeState.activeTab === 'panchang'
          ? routeState.panchangSubView
          : routeState.activeTab === 'kundali'
            ? routeState.kundaliSubView
            : routeState.activeTab === 'mann' || routeState.activeTab === 'jyotish'
              ? routeState.jyotishSubView
              : routeState.activeTab === 'bhavishya'
                ? routeState.bhavishyaSubView
                : routeState.activeTab === 'settings'
                  ? routeState.settingsSubView
                  : undefined;
      const enMeta = getWorkspacePageTitle(routeState, true);
      const hiMeta = getWorkspacePageTitle(routeState, false);
      const iconMap: Record<WorkspaceTabId, string> = {
        home: 'home',
        panchang: 'calendar_month',
        kundali: 'auto_awesome',
        observatory: 'public',
        transits: 'explore',
        sadhana: 'temple_hindu',
        pooja: 'temple_hindu',
        mann: 'psychology',
        jyotish: 'psychology',
        bhavishya: 'stars',
        settings: 'tune',
      };
      setRecentViews(
        recordRecentView({
          key: `${routeState.activeTab}:${subView ?? 'root'}`,
          tab: routeState.activeTab,
          subView,
          labelEn: enMeta.subLabel || enMeta.sectionLabel,
          labelHi: hiMeta.subLabel || hiMeta.sectionLabel,
          icon: iconMap[routeState.activeTab] ?? 'explore',
        })
      );
    }
  }, [pageMeta.title, routeState]);

  useEffect(() => {
    const TAB_SHORTCUTS: WorkspaceTabId[] = [
      'home',
      'panchang',
      'kundali',
      'observatory',
      'sadhana',
      'mann',
      'bhavishya',
      'settings',
    ];
    const isEditable = (target: HTMLElement | null) =>
      Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (e.altKey && !e.ctrlKey && !e.metaKey && !isEditable(target)) {
        const lower = e.key.toLowerCase();
        if (lower === 'f') {
          e.preventDefault();
          togglePageFullscreen();
          return;
        }
        if (lower === 'd') {
          e.preventDefault();
          toggleThemeMode();
          showToast(
            languageMode === 'en' ? 'Toggled Light / Dark theme' : 'थीम बदली गई',
            { tone: 'info' }
          );
          return;
        }
        if (lower === 'l') {
          e.preventDefault();
          cycleLanguageMode();
          return;
        }
        if (lower === 's') {
          e.preventDefault();
          openShareStudio('panchang', null);
          return;
        }
        if (lower === 'g') {
          e.preventDefault();
          setGlossaryOpen((prev) => !prev);
          return;
        }
        if (lower === 'u') {
          e.preventDefault();
          setUpgradesOpen((prev) => !prev);
          return;
        }
        if (lower === 't') {
          e.preventDefault();
          setSelectedDate(new Date());
          setCustomTimeMinutes(null);
          showToast(
            languageMode === 'en' ? 'Returned to today & live clock' : 'आज की तिथि व लाइव समय लागू',
            { tone: 'success' }
          );
          return;
        }
        if (lower === 'c') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('astropi-toggle-astrologer-chat'));
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const step = e.shiftKey ? 7 : 1;
          const delta = e.key === 'ArrowLeft' ? -step : step;
          setSelectedDate((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + delta);
            return next;
          });
          return;
        }
        if (!e.shiftKey) {
          const idx = Number(e.key) - 1;
          if (idx >= 0 && idx < TAB_SHORTCUTS.length) {
            e.preventDefault();
            updateRoute({ activeTab: TAB_SHORTCUTS[idx] });
            window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
            return;
          }
        }
      }
      if (
        e.key === 'Escape' &&
        isPageFullscreen &&
        !document.fullscreenElement &&
        !dateCityOpen &&
        !quickJumpOpen &&
        !glossaryOpen &&
        !shortcutsOpen &&
        !upgradesOpen &&
        !whatsAppModalOpen &&
        !shareStudio.open
      ) {
        exitPageFullscreen();
        return;
      }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && e.key === '?' && !isEditable(target)) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    updateRoute,
    togglePageFullscreen,
    exitPageFullscreen,
    toggleThemeMode,
    cycleLanguageMode,
    openShareStudio,
    isPageFullscreen,
    dateCityOpen,
    quickJumpOpen,
    glossaryOpen,
    shortcutsOpen,
    upgradesOpen,
    whatsAppModalOpen,
    shareStudio.open,
    setSelectedDate,
    setCustomTimeMinutes,
    showToast,
    languageMode,
  ]);

  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setShowScrollTop(y > 380);
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.round((y / maxS) * 100)));
    };
    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const panchang = useMemo(() => {
    void astroEngineRevision;
    return calculateVedicPanchang(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, astroEngineRevision]);

  // Old "मन" links for tools that moved: send them to their new home (साधना / भविष्य विद्या).
  const [sadhanaModeRequest, setSadhanaModeRequest] = useState<SadhanaModeId | null>(null);
  useEffect(() => {
    if (routeState.activeTab !== 'mann' && routeState.activeTab !== 'jyotish') return;
    const moved = MOVED_MANN_VIEWS[routeState.jyotishSubView];
    if (!moved) return;
    if (moved === 'vastu') {
      updateRoute({ activeTab: 'bhavishya', bhavishyaSubView: 'vastu' });
    } else if (moved === 'glossary') {
      updateRoute({ activeTab: 'mann', jyotishSubView: 'behaviour-hub' });
      setGlossaryOpen(true);
    } else {
      setSadhanaModeRequest(moved);
      updateRoute({ activeTab: 'sadhana' });
    }
  }, [routeState.activeTab, routeState.jyotishSubView, updateRoute]);

  // Bhavishya no longer keeps its own copies of लाल किताब / पंच पक्षी — open their real home.
  useEffect(() => {
    if (routeState.activeTab !== 'bhavishya') return;
    if (routeState.bhavishyaSubView === 'lal-kitab') {
      updateRoute({ activeTab: 'kundali', kundaliSubView: 'lal-kitab' });
    } else if (routeState.bhavishyaSubView === 'panch-pakshi') {
      updateRoute({ activeTab: 'panchang', panchangSubView: 'panchapakshi' });
    }
  }, [routeState.activeTab, routeState.bhavishyaSubView, updateRoute]);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTabId, subView?: string) => {
      scrollByTabRef.current[routeState.activeTab] = window.scrollY;
      const patch: Partial<AppRouteState> = { activeTab: tab };
      if (subView) {
        if (tab === 'panchang') {
          const panchangMap: Record<string, PanchangSubViewId> = {
            ephemeris: 'table',
            'ghati-clock': 'summary',
            muhurat: 'muhurat',
            hora: 'muhurat',
            choghadiya: 'muhurat',
            limbs: 'table',
            ashubh: 'summary',
            'muhurat-search': 'muhurat-calendar',
            calendar: 'calendar',
            festivals: 'calendar',
            export: 'calendar',
            share: 'summary',
            print: 'table',
            compare: 'compare-dates',
            history: 'table',
            cache: 'table',
          };
          patch.panchangSubView = panchangMap[subView] || (subView as PanchangSubViewId);
        } else if (tab === 'kundali') {
          const kundaliMap: Record<string, KundaliSubViewId> = {
            'chart-style': 'charts',
            'chart-view': 'charts',
            vargas: 'charts',
            shadbala: 'overview',
            dasha: 'dasha-calendar',
            jaimini: 'overview',
            ashtakavarga: 'charts',
            yogas: 'yogas-doshas',
            doshas: 'yogas-doshas',
            matching: 'compatibility',
            btr: 'rectification',
            'pdf-export': 'overview',
            profiles: 'overview',
            'birth-time': 'rectification',
          };
          patch.kundaliSubView = kundaliMap[subView] || (subView as KundaliSubViewId);
        } else if (tab === 'mann' || tab === 'jyotish') {
          const mannMap: Record<string, JyotishSubViewId> = {
            'chandra-pulse': 'chandra-science',
            'nakshatra-psyche': 'behaviour-hub',
            swapna: 'swapna-shastra',
            dinacharya: 'dinacharya',
            ritucharya: 'dinacharya',
            vastu: 'vastu-shastra',
            pranayama: 'dinacharya',
            habits: 'sadhana-journal',
          };
          patch.jyotishSubView = mannMap[subView] || (subView as JyotishSubViewId);
        } else if (tab === 'bhavishya') {
          const bhavishyaMap: Record<string, BhavishyaSubViewId> = {
            'kundali-jyotish': 'kundali-jyotish',
            'nandi-nadi': 'nandi-nadi',
            'nakshatra-kp': 'nakshatra-kp',
            'lal-kitab': 'lal-kitab',
            'ganitiya-ank': 'ganitiya-ank',
            hastarekha: 'hastarekha',
            'panch-pakshi': 'panch-pakshi',
          };
          patch.bhavishyaSubView = bhavishyaMap[subView] || (subView as BhavishyaSubViewId);
        } else if (tab === 'settings') {
          const settingsMap: Record<string, SettingsSubViewId> = {
            general: 'general',
            pwa: 'data-pwa',
            'cloud-sync': 'data-pwa',
            backup: 'data-pwa',
            calculation: 'general',
            'audio-settings': 'general',
            privacy: 'general',
            performance: 'data-pwa',
            diagnostics: 'data-pwa',
            notifications: 'alerts',
            shortcuts: 'general',
          };
          patch.settingsSubView = settingsMap[subView] || (subView as SettingsSubViewId);
        } else if (tab === 'sadhana' || tab === 'pooja') {
          const modeMap: Record<string, SadhanaModeId> = {
            prashnavali: 'prashnavali',
            anushthan: 'anushthan',
            mala: 'mala',
            soundscapes: 'library',
            scriptures: 'library',
            audio: 'library',
            yantras: 'yantra',
            yantra: 'yantra',
            sankalpa: 'sankalp',
            sankalp: 'sankalp',
            vidhi: 'mantra-rituals',
            aarti: 'library',
            gita: 'shastra',
            'vrat-katha': 'katha',
            pilgrimage: 'library',
            tracker: 'tracker',
          };
          if (modeMap[subView]) {
            setSadhanaModeRequest(modeMap[subView]);
          }
        }
      }
      updateRoute(patch);
      const savedY = subView ? 0 : (scrollByTabRef.current[tab] ?? 0);
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    },
    [routeState.activeTab, updateRoute]
  );

  const handleLaunchUpgrade = useCallback(
    (item: UpgradeCatalogItem) => {
      if (!item.targetTab) return;
      handleSelectTab(item.targetTab, item.subView);
    },
    [handleSelectTab]
  );

  const handleRunShortcutAction = useCallback(
    (action: ShortcutActionId) => {
      if (action === 'quick-jump') setQuickJumpOpen(true);
      else if (action === 'chat') window.dispatchEvent(new CustomEvent('astropi-toggle-astrologer-chat'));
      else if (action === 'today') {
        setSelectedDate(new Date());
        setCustomTimeMinutes(null);
      } else if (action === 'fullscreen') togglePageFullscreen();
      else if (action === 'theme') toggleThemeMode();
      else if (action === 'language') cycleLanguageMode();
      else if (action === 'share') openShareStudio('panchang', null);
      else if (action === 'glossary') setGlossaryOpen(true);
      else if (action === 'upgrades') setUpgradesOpen(true);
      else if (action === 'settings') updateRoute({ activeTab: 'settings', settingsSubView: 'general' });
    },
    [
      setSelectedDate,
      setCustomTimeMinutes,
      togglePageFullscreen,
      toggleThemeMode,
      cycleLanguageMode,
      openShareStudio,
      updateRoute,
    ]
  );

  const handleGlossaryJump = useCallback(
    (target: GlossaryJumpTarget) => {
      const patch: Partial<AppRouteState> = { activeTab: target.tab };
      if (target.panchangSubView) patch.panchangSubView = target.panchangSubView;
      if (target.kundaliSubView) patch.kundaliSubView = target.kundaliSubView;
      if (target.jyotishSubView) patch.jyotishSubView = target.jyotishSubView;
      updateRoute(patch);
      window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
    },
    [updateRoute]
  );

  const handleShiftDate = useCallback(
    (deltaDays: number) => {
      setSelectedDate((prev) => {
        const next = new Date(prev);
        next.setDate(next.getDate() + deltaDays);
        return next;
      });
    },
    [setSelectedDate]
  );

  const handleAddBehaviourLog = useCallback(
    (input: {
      mood: BehaviourMoodId;
      energy: number;
      focus: number;
      note: string;
      actualMood?: BehaviourMoodId;
      actualEnergy?: number;
      actualFocus?: number;
      alignmentScore?: number;
      reflectionNote?: string;
    }) => {
      const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
      const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
      const updated = saveBehaviourCheckIn({
        dateKey: getDateKey(selectedDate),
        mood: input.mood,
        energy: input.energy,
        focus: input.focus,
        note: input.note.trim(),
        tithiHi: tithiLimb?.nameHi ?? '',
        nakshatraHi: nakshatraLimb?.nameHi ?? '',
        pakshaHi: panchang.pakshaHi,
        chandraRashiHi: panchang.chandraRashiHi,
        mahadashaHi: dasha.activeMahadasha.planet.nameHi,
        antardashaHi: dasha.activeAntardasha.planet.nameHi,
        actualMood: input.actualMood,
        actualEnergy: input.actualEnergy,
        actualFocus: input.actualFocus,
        alignmentScore: input.alignmentScore,
        reflectionNote: input.reflectionNote?.trim(),
      });
      setBehaviourLogs(updated);
    },
    [panchang, selectedDate, dasha]
  );

  const handleQuickMoodLog = useCallback(
    (mood: BehaviourMoodId) => {
      handleAddBehaviourLog({ mood, energy: 4, focus: 4, note: '' });
    },
    [handleAddBehaviourLog]
  );

  const handleDeleteBehaviourLog = useCallback((id: string) => {
    setBehaviourLogs(deleteBehaviourCheckIn(id));
  }, []);

  return (
    <AmbientAudioProvider behaviourLogs={behaviourLogs} selectedDate={selectedDate}>
      <div className="min-h-[100dvh] flex bg-background text-foreground vedic-cosmic-bg transition-colors duration-300">
        {/* Desktop Collapsible Sidebar & Tablet Icon Rail */}
        {!isPageFullscreen && (
          <AppShellSidebar
            activeTab={routeState.activeTab}
            onSelectTab={handleSelectTab}
            languageMode={languageMode}
            panchang={panchang}
            collapsed={sidebarCollapsed}
            onToggleCollapsed={toggleSidebarCollapsed}
            onOpenDateCity={() => setDateCityOpen(true)}
            city={selectedCity}
            selectedDate={selectedDate}
          />
        )}

        {/* Right Primary Column: Sticky Topbar + Workspace Canvas */}
        <div
          className={`flex-1 min-w-0 flex flex-col ${
            isPageFullscreen
              ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-4'
              : 'pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-10'
          }`}
        >
          <a href="#main-content" className="skip-to-main">
            {languageMode === 'en' ? 'Skip to main content' : 'सीधे मुख्य सामग्री पर जाएँ'}
          </a>
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {pageMeta.sectionLabel} — {pageMeta.subLabel}
          </div>
          <ReadingProgressBar hidden={routeState.activeTab === 'observatory'} />

          <AppShellHeader
            activeTab={routeState.activeTab}
            onSelectTab={handleSelectTab}
            city={selectedCity}
            selectedDate={selectedDate}
            customTimeMinutes={customTimeMinutes}
            onClearCustomTime={() => setCustomTimeMinutes(null)}
            languageMode={languageMode}
            onCycleLanguage={cycleLanguageMode}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleThemeMode}
            onOpenDateCity={() => setDateCityOpen(true)}
            onOpenQuickJump={() => setQuickJumpOpen(true)}
            onOpenShareStudio={() => openShareStudio('panchang', null)}
            onOpenGlossary={() => setGlossaryOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenUpgrades={() => setUpgradesOpen(true)}
            onOpenCloudSettings={onOpenCloudSettings}
            onOpenWhatsAppBulletin={() => setWhatsAppModalOpen(true)}
            panchang={panchang}
            onShiftDate={handleShiftDate}
            onResetToday={() => {
              setSelectedDate(new Date());
              setCustomTimeMinutes(null);
            }}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebarCollapsed={toggleSidebarCollapsed}
            effectiveMode={effectiveMode}
            onSwitchToSimple={onSwitchToSimple}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className={
              routeState.activeTab === 'observatory'
                ? 'flex-1 w-full flex flex-col focus:outline-none'
                : isPageFullscreen
                  ? 'flex-1 w-full max-w-none mx-auto px-3 sm:px-5 lg:px-6 pt-3 focus:outline-none'
                  : 'flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 lg:px-6 pt-4 lg:pt-6 focus:outline-none'
            }
          >
            <WorkspaceBreadcrumbsBar
              sectionLabel={pageMeta.sectionLabel}
              subLabel={pageMeta.subLabel}
              activeTab={routeState.activeTab}
              activeProfileName={kundali.name.trim() || undefined}
              recentViews={recentViews}
              languageMode={languageMode}
              onGoHome={() => handleSelectTab('home')}
              onJumpRecent={(item) => handleSelectTab(item.tab, item.subView)}
              onOpenUpgrades={() => setUpgradesOpen(true)}
            />

            {routeState.activeTab === 'home' ? (
              <HomeDashboard
                panchang={panchang}
                selectedDate={selectedDate}
                onShiftDate={handleShiftDate}
                onResetToday={() => {
                  setSelectedDate(new Date());
                  setCustomTimeMinutes(null);
                }}
                nowMinutes={effectiveNowMinutes}
                customTimeMinutes={customTimeMinutes}
                onChangeCustomTimeMinutes={setCustomTimeMinutes}
                languageMode={languageMode}
                onNavigate={handleSelectTab}
                onOpenHomepageBuilder={() =>
                  updateRoute({ activeTab: 'settings', settingsSubView: 'homepage' })
                }
                onEditBirthProfile={() => {
                  setIsProfileEditorOpen(true);
                  updateRoute({ activeTab: 'kundali', kundaliSubView: 'overview' });
                  window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
                }}
                behaviourLogs={behaviourLogs}
                onQuickMoodLog={handleQuickMoodLog}
                onOpenShareStudio={(targetMode) => openShareStudio(targetMode ?? 'panchang', null)}
                recentViews={recentViews}
                onOpenUpgrades={() => setUpgradesOpen(true)}
              />
            ) : (
              <Suspense fallback={<WorkspaceLoadingFallback />}>
                {routeState.activeTab === 'panchang' ? (
                  <PanchangWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    onShiftDate={handleShiftDate}
                    nowMinutes={effectiveNowMinutes}
                    languageMode={languageMode}
                    subView={routeState.panchangSubView}
                    onChangeSubView={(subView: PanchangSubViewId) =>
                      updateRoute({ activeTab: 'panchang', panchangSubView: subView })
                    }
                    onShareFestival={(ev) => openShareStudio('festival', ev)}
                    onOpenShareStudio={() => openShareStudio('panchang', null)}
                    onOpenKundaliProfile={() => {
                      setIsProfileEditorOpen(true);
                      updateRoute({ activeTab: 'kundali', kundaliSubView: 'overview' });
                      window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
                    }}
                    onNavigate={(tab) => handleSelectTab(tab)}
                  />
                ) : routeState.activeTab === 'kundali' ? (
                  <KundaliWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    onSelectDate={(d) => setSelectedDate(d)}
                    languageMode={languageMode}
                    subView={routeState.kundaliSubView}
                    onChangeSubView={(subView: KundaliSubViewId) =>
                      updateRoute({ activeTab: 'kundali', kundaliSubView: subView })
                    }
                    onOpenGunaMilanShare={() => openShareStudio('guna-milan', null)}
                  />
                ) : routeState.activeTab === 'observatory' ? (
                  <LiveOrreryTransitView
                    panchang={panchang}
                    selectedDate={selectedDate}
                    onSelectDate={(d) => setSelectedDate(d)}
                    showProfileSelector
                  />
                ) : routeState.activeTab === 'transits' ? (
                  <PanchangWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    onShiftDate={handleShiftDate}
                    nowMinutes={effectiveNowMinutes}
                    languageMode={languageMode}
                    subView="gochar"
                    onChangeSubView={(subView: PanchangSubViewId) =>
                      updateRoute({ activeTab: 'panchang', panchangSubView: subView })
                    }
                    onShareFestival={(ev) => openShareStudio('festival', ev)}
                    onOpenShareStudio={() => openShareStudio('panchang', null)}
                    onOpenKundaliProfile={() => {
                      setIsProfileEditorOpen(true);
                      updateRoute({ activeTab: 'kundali', kundaliSubView: 'overview' });
                      window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
                    }}
                    onNavigate={(tab) => handleSelectTab(tab)}
                  />
                ) : routeState.activeTab === 'mann' || routeState.activeTab === 'jyotish' ? (
                  <JyotishBehaviourWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    languageMode={languageMode}
                    behaviourLogs={behaviourLogs}
                    onAddBehaviourLog={handleAddBehaviourLog}
                    onDeleteBehaviourLog={handleDeleteBehaviourLog}
                    subTab={routeState.jyotishSubView}
                    onChangeSubTab={(subTab: JyotishSubViewId) =>
                      updateRoute({ activeTab: 'mann', jyotishSubView: subTab })
                    }
                    onSelectDate={setSelectedDate}
                    onShiftDate={handleShiftDate}
                    onOpenShareStudio={() => openShareStudio('behaviour', null)}
                  />
                ) : routeState.activeTab === 'sadhana' || routeState.activeTab === 'pooja' ? (
                  <BhaktiPoojaWorkspace
                    panchang={panchang}
                    languageMode={languageMode}
                    selectedDate={selectedDate}
                    requestedMode={sadhanaModeRequest}
                    routeCategory={routeState.bhaktiCategory}
                    routeEntryId={routeState.bhaktiEntryId}
                    onRouteChange={(category: BhaktiCategoryId, entryId: string | null) =>
                      updateRoute({
                        activeTab: 'sadhana',
                        bhaktiCategory: category,
                        bhaktiEntryId: entryId,
                      })
                    }
                  />
                ) : routeState.activeTab === 'bhavishya' ? (
                  <BhavishyaVidyaWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    nowMinutes={effectiveNowMinutes}
                    languageMode={languageMode}
                    subView={routeState.bhavishyaSubView}
                    onChangeSubView={(subView: BhavishyaSubViewId) =>
                      updateRoute({ activeTab: 'bhavishya', bhavishyaSubView: subView })
                    }
                    onJumpToKundaliSubView={(subView: KundaliSubViewId) => {
                      updateRoute({ activeTab: 'kundali', kundaliSubView: subView });
                      window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
                    }}
                    onOpenPanchangSubView={(subView) => {
                      updateRoute({ activeTab: 'panchang', panchangSubView: subView });
                      window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
                    }}
                  />
                ) : (
                  <SettingsWorkspace
                    panchang={panchang}
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    selectedCity={selectedCity}
                    onSelectCity={setSelectedCity}
                    languageMode={languageMode}
                    onOpenShareStudio={() => openShareStudio('panchang', null)}
                    initialSubTab={routeState.settingsSubView}
                    onChangeSubTab={(tab: SettingsSubViewId) =>
                      updateRoute({ activeTab: 'settings', settingsSubView: tab })
                    }
                    onOpenUpgrades={() => setUpgradesOpen(true)}
                    onOpenShortcuts={() => setShortcutsOpen(true)}
                    unverified={{
                      nowMinutes: effectiveNowMinutes,
                      behaviourLogs,
                      onAddBehaviourLog: handleAddBehaviourLog,
                      onDeleteBehaviourLog: handleDeleteBehaviourLog,
                    }}
                  />
                )}
              </Suspense>
            )}
          </main>
        </div>

        {/* Fast Radix-powered Global Modals */}
        <DateCityModal
          isOpen={dateCityOpen}
          onClose={() => setDateCityOpen(false)}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          selectedCity={selectedCity}
          onSelectCity={setSelectedCity}
          customTimeMinutes={customTimeMinutes}
          onChangeCustomTimeMinutes={setCustomTimeMinutes}
          sunriseMinutes={panchang.sunriseMinutes}
          solarNoonMinutes={panchang.solarNoonMinutes}
          sunsetMinutes={panchang.sunsetMinutes}
          languageMode={languageMode}
        />

        <QuickJumpModal
          isOpen={quickJumpOpen}
          onClose={() => setQuickJumpOpen(false)}
          onJump={(tab, subRoute) => {
            const patch: Partial<AppRouteState> = { activeTab: tab };
            if (subRoute?.panchangSubView) {
              patch.panchangSubView = subRoute.panchangSubView as PanchangSubViewId;
            }
            if (subRoute?.kundaliSubView) {
              patch.kundaliSubView = subRoute.kundaliSubView as KundaliSubViewId;
            }
            if (subRoute?.jyotishSubView) {
              patch.jyotishSubView = subRoute.jyotishSubView as JyotishSubViewId;
            }
            if (subRoute?.bhavishyaSubView) {
              patch.bhavishyaSubView = subRoute.bhavishyaSubView as BhavishyaSubViewId;
            }
            if (subRoute?.bhaktiCategory) {
              patch.bhaktiCategory = subRoute.bhaktiCategory;
            }
            if (subRoute?.bhaktiEntryId) {
              patch.bhaktiEntryId = subRoute.bhaktiEntryId;
            }
            updateRoute(patch);
            window.scrollTo({ top: 0, behavior: getPreferredScrollBehavior() });
          }}
          onSelectCity={(city) => {
            setSelectedCity(city);
            showToast(
              languageMode === 'en'
                ? `Location switched to ${city.nameEn}`
                : `स्थान बदला गया: ${city.nameHi}`,
              { tone: 'success' }
            );
          }}
          onSelectDate={(date) => {
            setSelectedDate(date);
            showToast(
              languageMode === 'en'
                ? `Switched Panchang date to ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : `पंचांग तिथि बदली गई: ${date.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
              { tone: 'success' }
            );
          }}
          onJumpToday={() => {
            setSelectedDate(new Date());
            setCustomTimeMinutes(null);
            showToast(
              languageMode === 'en' ? 'Returned to today & live clock' : 'आज की तिथि व लाइव समय लागू',
              { tone: 'success' }
            );
          }}
          onShiftDate={handleShiftDate}
          onCycleLanguage={cycleLanguageMode}
          onOpenAcharyaChat={() =>
            window.dispatchEvent(new CustomEvent('astropi-toggle-astrologer-chat'))
          }
          selectedCity={selectedCity}
          selectedDate={selectedDate}
          onOpenDateCity={() => setDateCityOpen(true)}
          onToggleTheme={toggleThemeMode}
          onOpenShareStudio={() => openShareStudio('panchang', null)}
          onOpenGlossary={() => setGlossaryOpen(true)}
          onOpenWhatsAppBulletin={() => setWhatsAppModalOpen(true)}
          onTogglePageFullscreen={togglePageFullscreen}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenUpgrades={() => setUpgradesOpen(true)}
          onToggleHighContrast={toggleHighContrast}
          onToggleZenReading={toggleZenReading}
          onToggleNumeralStyle={toggleNumeralStyle}
          isPageFullscreen={isPageFullscreen}
          panchang={panchang}
          activeDashaLabel={
            languageMode === 'en'
              ? `${getPlanetNameEn(dasha.activeMahadasha.planet.key)}/${getPlanetNameEn(dasha.activeAntardasha.planet.key)} Dasha`
              : `${dasha.activeMahadasha.planet.nameHi}/${dasha.activeAntardasha.planet.nameHi} दशा`
          }
          languageMode={languageMode}
        />

        {/* Lazy-loaded Secondary Modals & Drawers (zero bundle cost until opened) */}
        <Suspense fallback={null}>
          {shortcutsOpen && (
            <KeyboardShortcutsModal
              isOpen={shortcutsOpen}
              onClose={() => setShortcutsOpen(false)}
              languageMode={languageMode}
              onRunAction={handleRunShortcutAction}
            />
          )}

          {upgradesOpen && (
            <UpgradesExplorerModal
              isOpen={upgradesOpen}
              onClose={() => setUpgradesOpen(false)}
              languageMode={languageMode}
              onLaunchUpgrade={handleLaunchUpgrade}
            />
          )}

          {glossaryOpen && (
            <VedicGlossaryModal
              isOpen={glossaryOpen}
              onClose={() => setGlossaryOpen(false)}
              onJumpToSection={handleGlossaryJump}
              languageMode={languageMode}
            />
          )}

          {shareStudio.open && (
            <VisualShareCardStudio
              isOpen={shareStudio.open}
              onClose={() => setShareStudio((prev) => ({ ...prev, open: false }))}
              panchang={panchang}
              selectedDate={selectedDate}
              languageMode={languageMode}
              initialMode={shareStudio.mode}
              initialFestival={shareStudio.festival}
              behaviourLogs={behaviourLogs}
              onJumpToGunaMilan={() =>
                updateRoute({ activeTab: 'kundali', kundaliSubView: 'compatibility' })
              }
            />
          )}

          {whatsAppModalOpen && (
            <WhatsAppMorningBulletinModal
              isOpen={whatsAppModalOpen}
              onClose={() => setWhatsAppModalOpen(false)}
              panchang={panchang}
              languageMode={languageMode}
            />
          )}

          <FloatingAstrologerChatDrawer
            panchang={panchang}
            isHidden={
              routeState.activeTab === 'kundali' &&
              routeState.kundaliSubView === 'acharya-qa'
            }
          />
        </Suspense>

        <AmbientAudioMiniBar
          languageMode={languageMode}
          onOpenSoundscapes={() => handleSelectTab('sadhana')}
        />

        <FloatingScrollTopButton
          show={showScrollTop}
          scrollPct={scrollPct}
          isObservatory={routeState.activeTab === 'observatory'}
          sidebarCollapsed={sidebarCollapsed}
          isPageFullscreen={isPageFullscreen}
          languageMode={languageMode}
        />

        <OfflineIndicator languageMode={languageMode} />
      </div>
    </AmbientAudioProvider>
  );
};

function isDeepLinkPath(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  return path !== '' && path !== '/' && path !== '/index.html';
}

interface AppModeRouterProps {
  routeState: AppRouteState;
  updateRoute: (patch: Partial<AppRouteState>) => void;
  selectedDate: Date;
  setSelectedDate: React.Dispatch<React.SetStateAction<Date>>;
  selectedCity: CityLocation;
  handleSelectCity: (city: CityLocation) => void;
  customTimeMinutes: number | null;
  setCustomTimeMinutes: (minutes: number | null) => void;
  handleOpenCloudSettings: () => void;
  initialWasDeepLink: boolean;
}

const AppModeRouter: React.FC<AppModeRouterProps> = ({
  routeState,
  updateRoute,
  selectedDate,
  setSelectedDate,
  selectedCity,
  handleSelectCity,
  customTimeMinutes,
  setCustomTimeMinutes,
  handleOpenCloudSettings,
  initialWasDeepLink,
}) => {
  const { appMode, setAppMode } = useAppSettings();
  const [deepLinkOverride, setDeepLinkOverride] = useState<boolean>(initialWasDeepLink);

  const effectiveMode: 'simple' | 'advanced' = deepLinkOverride ? 'advanced' : appMode;

  const handleSwitchToAdvanced = useCallback(() => {
    setDeepLinkOverride(false);
    setAppMode('advanced');
  }, [setAppMode]);

  const handleOpenBhavishyaSubViewFromHome = useCallback(
    (subView: BhavishyaSubViewId) => {
      setDeepLinkOverride(false);
      setAppMode('advanced');
      updateRoute({ activeTab: 'bhavishya', bhavishyaSubView: subView });
    },
    [setAppMode, updateRoute]
  );

  const handleSwitchToSimple = useCallback(() => {
    setDeepLinkOverride(false);
    setAppMode('simple');
    if (routeState.activeTab !== 'home') {
      updateRoute({ activeTab: 'home' });
    }
  }, [setAppMode, routeState.activeTab, updateRoute]);

  if (effectiveMode === 'simple') {
    return (
      <Suspense fallback={<WorkspaceLoadingFallback />}>
        <SimpleHome
          currentCity={selectedCity}
          onSelectCity={handleSelectCity}
          onSwitchToAdvanced={handleSwitchToAdvanced}
          onOpenBhavishyaSubView={handleOpenBhavishyaSubViewFromHome}
        />
      </Suspense>
    );
  }

  return (
    <AstroPiShell
      routeState={routeState}
      updateRoute={updateRoute}
      selectedDate={selectedDate}
      setSelectedDate={setSelectedDate}
      selectedCity={selectedCity}
      setSelectedCity={handleSelectCity}
      customTimeMinutes={customTimeMinutes}
      setCustomTimeMinutes={setCustomTimeMinutes}
      onOpenCloudSettings={handleOpenCloudSettings}
      effectiveMode={effectiveMode}
      onSwitchToSimple={handleSwitchToSimple}
    />
  );
};

export default function App() {
  const initialRoute = useMemo(() => readInitialRoute(), []);
  const initialWasDeepLink = useMemo(() => isDeepLinkPath(), []);
  const [routeState, setRouteState] = useState<AppRouteState>(initialRoute);
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const parsed = parseDateParam(initialRoute.dateParam);
    return parsed ? new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0) : new Date();
  });
  const [selectedCity, setSelectedCityState] = useState<CityLocation>(() =>
    loadInitialCity()
  );
  const [customTimeMinutes, setCustomTimeMinutes] = useState<number | null>(null);

  // आधी रात पार होते ही, अगर ‘आज’ खुला था तो पूरी ऐप नए दिन पर आ जाए
  const lastTodayRef = useRef(getTodayDateKey());
  useEffect(() => {
    const roll = () => {
      const previous = lastTodayRef.current;
      const today = getTodayDateKey();
      if (previous === today) return;
      lastTodayRef.current = today;
      setSelectedDate((prev) => (formatDateParam(prev) === previous ? new Date() : prev));
    };
    const timer = window.setInterval(roll, 30000);
    document.addEventListener('visibilitychange', roll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', roll);
    };
  }, []);

  const isPoppingRef = useRef(false);
  const didMountUrlSyncRef = useRef(false);

  const updateRoute = useCallback((patch: Partial<AppRouteState>) => {
    setRouteState((prev) => withoutHiddenViews({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }

    const dateKey = formatDateParam(selectedDate);
    const includeDateParam = dateKey !== getTodayDateKey() ? dateKey : null;
    const targetUrl = buildPathFromRoute(routeState, includeDateParam);
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (targetUrl !== currentUrl) {
      try {
        if (!didMountUrlSyncRef.current) {
          window.history.replaceState(null, '', targetUrl);
        } else {
          window.history.pushState(null, '', targetUrl);
        }
      } catch {
        // Ignore History API errors inside restricted iframe sandboxes
      }
    }
    didMountUrlSyncRef.current = true;
  }, [routeState, selectedDate]);

  useEffect(() => {
    const handlePopState = () => {
      isPoppingRef.current = true;
      const parsed = parseLocationToRoute(
        window.location.pathname,
        window.location.search,
        KNOWN_BHAKTI_IDS
      );
      setRouteState(parsed);
      const nextDate = parseDateParam(parsed.dateParam);
      if (nextDate) {
        setSelectedDate(
          new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate(), 12, 0, 0)
        );
      } else {
        setSelectedDate(new Date());
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleHydrated = () => {
      setSelectedCityState(loadInitialCity());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, []);

  const handleSelectCity = useCallback((city: CityLocation) => {
    setSelectedCityState(city);
    triggerHaptic('light');
    recordRecentCity(city.id);
    try {
      localStorage.setItem(STORAGE_CITY_KEY, city.id);
      if (city.id === 'gps-custom') {
        localStorage.setItem(STORAGE_CUSTOM_GPS_CITY_KEY, JSON.stringify(city));
      }
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    } catch {
      // ignore
    }
  }, []);

  const handleOpenCloudSettings = useCallback(() => {
    updateRoute({ activeTab: 'settings', settingsSubView: 'data-pwa' });
  }, [updateRoute]);

  return (
    <FirebaseErrorBoundary>
      <ToastProvider>
        <CloudSyncProvider>
          <AppSettingsProvider
            onOpenSettings={() => {
              updateRoute({ activeTab: 'settings', settingsSubView: 'general' });
            }}
          >
            <UserProfileProvider selectedDate={selectedDate} fallbackCity={selectedCity}>
              <ThemeEngine />
              <AppModeRouter
                routeState={routeState}
                updateRoute={updateRoute}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                selectedCity={selectedCity}
                handleSelectCity={handleSelectCity}
                customTimeMinutes={customTimeMinutes}
                setCustomTimeMinutes={setCustomTimeMinutes}
                handleOpenCloudSettings={handleOpenCloudSettings}
                initialWasDeepLink={initialWasDeepLink}
              />
            </UserProfileProvider>
            <AppUpdateNotice />
          </AppSettingsProvider>
        </CloudSyncProvider>
      </ToastProvider>
    </FirebaseErrorBoundary>
  );
}
