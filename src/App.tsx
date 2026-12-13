import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from './lib/appRouter';
import {
  BehaviourCheckInEntry,
  BehaviourMoodId,
  deleteBehaviourCheckIn,
  loadBehaviourCheckIns,
  saveBehaviourCheckIn,
} from './lib/vedicBehaviour';
import { AppSettingsProvider, useAppSettings } from './context/AppSettingsContext';
import { UserProfileProvider, useUserProfile } from './context/UserProfileContext';
import { CloudSyncProvider } from './context/CloudSyncContext';
import { AmbientAudioProvider, useAmbientAudio } from './context/AmbientAudioContext';
import { BhavishyaSubViewId, KundaliSubViewId, WorkspaceTabId } from './types/navigation';
import { AppShellHeader } from './components/AppShellHeader';
import {
  DateCityModal,
  QuickJumpModal,
  STORAGE_CUSTOM_GPS_CITY_KEY,
} from './components/GlobalModals';
import {
  GlossaryJumpTarget,
  VedicGlossaryModal,
} from './components/VedicGlossaryModal';
import { HomeDashboard } from './components/HomeDashboard';
import { PanchangWorkspace } from './components/panchang/PanchangWorkspace';
import { KundaliWorkspace } from './components/kundali/KundaliWorkspace';
import { LiveOrreryTransitView } from './components/kundali/LiveOrreryTransitView';
import { TransitsDashboardSection } from './components/kundali/TransitsDashboardSection';
import { JyotishBehaviourWorkspace } from './components/jyotish/JyotishBehaviourWorkspace';
import { BhaktiPoojaWorkspace } from './components/bhakti/BhaktiPoojaWorkspace';
import { BhavishyaVidyaWorkspace } from './components/bhavishya/BhavishyaVidyaWorkspace';
import { SettingsWorkspace } from './components/settings/SettingsWorkspace';
import {
  StudioTemplateMode,
  VisualShareCardStudio,
} from './components/share/VisualShareCardStudio';
import { OfflineIndicator } from './components/PWAInstallButton';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import { WhatsAppMorningBulletinModal } from './components/share/WhatsAppMorningBulletinModal';
import { AmbientAudioMiniBar } from './components/common/AmbientAudioMiniBar';
import { FloatingAstrologerChatDrawer } from './components/common/AstrologerChatAssistant';
import { ToastProvider, useToast } from './context/ToastContext';
import { ReadingProgressBar } from './components/common/ReadingProgressBar';
import {
  KeyboardShortcutsModal,
  type ShortcutActionId,
} from './components/common/KeyboardShortcutsModal';
import { UpgradesExplorerModal } from './components/common/UpgradesExplorerModal';
import { WorkspaceBreadcrumbsBar } from './components/common/WorkspaceBreadcrumbsBar';
import { getPlanetNameEn } from './lib/dashaTransitionEngine';
import {
  RecentViewItem,
  loadRecentViews,
  recordRecentCity,
  recordRecentView,
  triggerHaptic,
} from './lib/uxEnhancements';
import type { UpgradeCatalogItem } from './data/upgradesCatalog250';

const STORAGE_CITY_KEY = 'astropi_selected_city_v1';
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
  languageMode: 'hi' | 'hinglish' | 'en';
}> = ({ show, scrollPct, isObservatory, languageMode }) => {
  const { isPlaying } = useAmbientAudio();
  if (!show || isObservatory) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={languageMode === 'en' ? 'Back to top' : 'ऊपर जाएँ'}
      title={languageMode === 'en' ? `Back to top (${scrollPct}%)` : `शीर्ष पर जाएँ (${scrollPct}%)`}
      className={`fixed ${
        isPlaying
          ? 'bottom-[calc(142px+env(safe-area-inset-bottom))] lg:bottom-5'
          : 'bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-5'
      } left-3 sm:left-5 z-35 px-2.5 h-10 rounded-full border border-amber-400/70 dark:border-amber-600/70 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high/95 backdrop-blur-md text-amber-800 dark:text-amber-300 shadow-lg hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-1 print:hidden`}
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        arrow_upward
      </span>
      <span className="font-mono tabular-nums text-[10px] font-semibold">{scrollPct}%</span>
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

  const effectiveNowMinutes = customTimeMinutes ?? nowMinutes;

  const openShareStudio = useCallback(
    (mode: StudioTemplateMode = 'panchang', festival: UpcomingVedicEvent | null = null) => {
      setShareStudio({ open: true, mode, festival });
    },
    []
  );

  // Refresh behaviour logs when Cloud Sync merges remote entries
  useEffect(() => {
    const handleHydrated = () => {
      setBehaviourLogs(loadBehaviourCheckIns());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, []);

  // Keep live clock updated every 30 seconds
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

  // Sync dynamic document.title & record recent visited views across all workspaces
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

  // Global shortcuts: Cmd/Ctrl + K Quick Jump, Alt+1..8 Workspace tabs, Alt+D/L/S/G/U/T/C/F/Arrows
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
            window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const onScroll = () => {
      const y = window.scrollY;
      setShowScrollTop(y > 380);
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.round((y / maxS) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const panchang = useMemo(() => {
    void astroEngineRevision;
    return calculateVedicPanchang(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, astroEngineRevision]);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTabId, subView?: string) => {
      scrollByTabRef.current[routeState.activeTab] = window.scrollY;
      const patch: Partial<AppRouteState> = { activeTab: tab };
      if (subView) {
        if (tab === 'panchang') patch.panchangSubView = subView as PanchangSubViewId;
        else if (tab === 'kundali') patch.kundaliSubView = subView as KundaliSubViewId;
        else if (tab === 'mann' || tab === 'jyotish') patch.jyotishSubView = subView as JyotishSubViewId;
        else if (tab === 'bhavishya') patch.bhavishyaSubView = subView as BhavishyaSubViewId;
        else if (tab === 'settings') patch.settingsSubView = subView as SettingsSubViewId;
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
      <div
        className={`min-h-[100dvh] flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background vedic-cosmic-bg transition-colors duration-300 ${
          isPageFullscreen
            ? 'pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-4'
            : 'pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-10'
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
      />

      <main
        id="main-content"
        tabIndex={-1}
        className={
          routeState.activeTab === 'observatory'
            ? 'flex-1 w-full flex flex-col focus:outline-none'
            : isPageFullscreen
              ? 'flex-1 w-full max-w-none mx-auto px-2.5 sm:px-4 lg:px-6 pt-3 focus:outline-none'
              : 'flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 pt-5 lg:pt-7 focus:outline-none'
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
            onResetToday={() => setSelectedDate(new Date())}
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
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            behaviourLogs={behaviourLogs}
            onQuickMoodLog={handleQuickMoodLog}
            onOpenShareStudio={(targetMode) => openShareStudio(targetMode ?? 'panchang', null)}
            recentViews={recentViews}
            onOpenUpgrades={() => setUpgradesOpen(true)}
          />
        ) : routeState.activeTab === 'panchang' ? (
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
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(tab) => updateRoute({ activeTab: tab })}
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
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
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
              window.scrollTo({ top: 0, behavior: 'smooth' });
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
          />
        )}
      </main>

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
          window.scrollTo({ top: 0, behavior: 'smooth' });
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

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        languageMode={languageMode}
        onRunAction={handleRunShortcutAction}
      />

      <UpgradesExplorerModal
        isOpen={upgradesOpen}
        onClose={() => setUpgradesOpen(false)}
        languageMode={languageMode}
        onLaunchUpgrade={handleLaunchUpgrade}
      />

      <VedicGlossaryModal
        isOpen={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        onJumpToSection={handleGlossaryJump}
        languageMode={languageMode}
      />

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

      <WhatsAppMorningBulletinModal
        isOpen={whatsAppModalOpen}
        onClose={() => setWhatsAppModalOpen(false)}
        panchang={panchang}
        languageMode={languageMode}
      />

      <AmbientAudioMiniBar
        languageMode={languageMode}
        onOpenSoundscapes={() =>
          updateRoute({ activeTab: 'mann', jyotishSubView: 'behaviour-hub' })
        }
      />

      <FloatingScrollTopButton
        show={showScrollTop}
        scrollPct={scrollPct}
        isObservatory={routeState.activeTab === 'observatory'}
        languageMode={languageMode}
      />

      <FloatingAstrologerChatDrawer
        panchang={panchang}
        isHidden={
          routeState.activeTab === 'kundali' &&
          routeState.kundaliSubView === 'acharya-qa'
        }
      />

      <OfflineIndicator languageMode={languageMode} />
      </div>
    </AmbientAudioProvider>
  );
};

export default function App() {
  const initialRoute = useMemo(() => readInitialRoute(), []);
  const [routeState, setRouteState] = useState<AppRouteState>(initialRoute);
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const parsed = parseDateParam(initialRoute.dateParam);
    return parsed ? new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0) : new Date();
  });
  const [selectedCity, setSelectedCityState] = useState<CityLocation>(() =>
    loadInitialCity()
  );
  const [customTimeMinutes, setCustomTimeMinutes] = useState<number | null>(null);

  const isPoppingRef = useRef(false);
  const didMountUrlSyncRef = useRef(false);

  const updateRoute = useCallback((patch: Partial<AppRouteState>) => {
    setRouteState((prev) => ({ ...prev, ...patch }));
  }, []);

  // Sync browser URL path and ?date= query param whenever route or selectedDate changes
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

  // Restore exact route and date on browser Back / Forward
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
              />
            </UserProfileProvider>
          </AppSettingsProvider>
        </CloudSyncProvider>
      </ToastProvider>
    </FirebaseErrorBoundary>
  );
}
