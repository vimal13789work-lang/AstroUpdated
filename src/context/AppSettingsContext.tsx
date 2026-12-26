import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CacheNamespace,
  OfflineCacheStats,
  clearOfflineCache,
  getOfflineCacheStats,
} from '../lib/offlineCache';
import {
  UsageAnalyticsStats,
  UsageEventSource,
  loadUsageAnalytics,
  recordUsageAnalyticsEvent,
  resetUsageAnalytics,
} from '../lib/usageAnalytics';

import {
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_WIDGET_SPANS,
  HomepageBlockConfigItem,
  HomepageBlockId,
  WidgetSpanOption,
  mergeHomepageConfig,
} from '../types/homepageConfig';
import { AppLanguageMode } from '../lib/i18n';
import {
  AstroEngineTier,
  HighPrecisionEngineStatus,
  SWISS_EPH_EXPECTED_TOTAL_BYTES,
  SWISS_EPH_FILES,
  SWISS_EPH_PACK_VERSION,
  SwissEphDownloadProgress,
  checkOfflinePackIntegrity,
  downloadAndInstallHighPrecisionPack,
  getActiveAstroEngineTier,
  getSelectedAstroEngineTier,
  initializeSwissEphFromOfflineStorage,
  isSwissEphLoadedInMemory,
  isWebAssemblySupported,
  loadStoredPackMeta,
  removeHighPrecisionPack,
  setSelectedAstroEngineTier,
} from '../lib/swissEphManager';

import {
  ACCENT_PALETTE_IDS,
  type AccentPaletteId,
  type ReadingComfortId,
  type UiDensityId,
} from '../lib/uxEnhancements';
import {
  type AyanamsaSystem,
  type LunarNodeMode,
  type JaiminiSchool,
  getJaiminiSchool,
  setJaiminiSchool as persistJaiminiSchool,
  type PanchangRulesetConfig,
  getCustomAyanamsaOffsetDeg,
  getPanchangRuleset,
  getSelectedAyanamsaSystem,
  getSelectedNodeMode,
  getTopocentricMoonEnabled,
  setCustomAyanamsaOffsetDeg as persistCustomAyanamsaOffsetDeg,
  setPanchangRuleset as persistPanchangRuleset,
  setSelectedAyanamsaSystem as persistSelectedAyanamsaSystem,
  setSelectedNodeMode as persistSelectedNodeMode,
  setTopocentricMoonEnabled as persistTopocentricMoonEnabled,
} from '../lib/jyotishCore';

export type AppConnectionMode = 'offline' | 'online';
export type AppThemeMode = 'light' | 'dark';
export type AppMode = 'simple' | 'advanced';

export interface AppConnectionSettings {
  mode: AppConnectionMode;
  /**
   * When in Online mode, if true, cards still will NOT auto-call the API on mount —
   * they only call the API when the user explicitly clicks the card's online fetch button.
   */
  onlineManualOnly: boolean;
}

const STORAGE_APP_MODE_KEY = 'astropi_app_mode_v1';
const STORAGE_APP_SETTINGS_KEY = 'surya_panchang_app_settings_v1';
const STORAGE_HOMEPAGE_CONFIG_KEY = 'surya_panchang_homepage_config_v2';
const STORAGE_LEGACY_HOMEPAGE_KEY = 'surya_panchang_homepage_config_v1';
const STORAGE_THEME_KEY = 'surya_panchang_theme_v1';
const STORAGE_FOLLOW_SYSTEM_KEY = 'ui.followSystemTheme';
const STORAGE_LANGUAGE_KEY = 'surya_panchang_language_v1';
const STORAGE_TEXT_SCALE_KEY = 'ui.textScale';
const STORAGE_UI_MODE_KEY = 'ui.mode';
const STORAGE_WIDGET_SPANS_KEY = 'surya_panchang_widget_spans_v1';
const STORAGE_REDUCED_MOTION_KEY = 'ui.reducedMotion';
const STORAGE_HIGH_CONTRAST_KEY = 'ui.highContrast';
const STORAGE_ZEN_READING_KEY = 'ui.zenReading';
const STORAGE_NUMERAL_STYLE_KEY = 'ui.numeralStyle';
const STORAGE_NARRATION_STYLE_KEY = 'ui.narrationStyle';
const STORAGE_ACCENT_PALETTE_KEY = 'ui.accentPalette';
const STORAGE_AUTO_THEME_KEY = 'ui.autoTheme';
const STORAGE_UI_DENSITY_KEY = 'ui.density';
const STORAGE_READING_COMFORT_KEY = 'ui.readingComfort';
const STORAGE_HAPTICS_KEY = 'ui.hapticsEnabled';
const STORAGE_SHORTCUT_HINTS_KEY = 'ui.showShortcutHints';

export type TextScaleOption = '100' | '112.5' | '125';
export type UiModeOption = 'simple' | 'expert';
export type NumeralStyleOption = 'western' | 'devanagari';
export type NarrationStyleOption = 'layman' | 'classic';

const DEFAULT_SETTINGS: AppConnectionSettings = {
  mode: 'offline',
  onlineManualOnly: false,
};

const systemTheme = (): AppThemeMode =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

function loadFollowSystemTheme(): boolean {
  try {
    return localStorage.getItem(STORAGE_FOLLOW_SYSTEM_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadInitialTheme(): AppThemeMode {
  if (loadFollowSystemTheme()) return systemTheme();
  try {
    const raw = localStorage.getItem(STORAGE_THEME_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function loadInitialLanguage(): AppLanguageMode {
  try {
    const raw = localStorage.getItem(STORAGE_LANGUAGE_KEY);
    if (raw === 'hi' || raw === 'en' || raw === 'hinglish') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'hi';
}

function loadInitialTextScale(): TextScaleOption {
  try {
    const raw = localStorage.getItem(STORAGE_TEXT_SCALE_KEY);
    if (raw === '100' || raw === '112.5' || raw === '125') return raw;
  } catch {
    // ignore
  }
  return '100';
}

function loadInitialUiMode(): UiModeOption {
  try {
    const raw = localStorage.getItem(STORAGE_UI_MODE_KEY);
    if (raw === 'simple' || raw === 'expert') return raw;
  } catch {
    // ignore
  }
  return 'simple';
}

function loadInitialAppMode(): AppMode {
  try {
    const raw = localStorage.getItem(STORAGE_APP_MODE_KEY);
    if (raw === 'simple' || raw === 'advanced') return raw;
  } catch {
    // ignore
  }
  return 'simple';
}

function loadBoolPref(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function loadInitialNumeralStyle(): NumeralStyleOption {
  try {
    const raw = localStorage.getItem(STORAGE_NUMERAL_STYLE_KEY);
    return raw === 'devanagari' ? 'devanagari' : 'western';
  } catch {
    return 'western';
  }
}

function loadInitialNarrationStyle(): NarrationStyleOption {
  try {
    const raw = localStorage.getItem(STORAGE_NARRATION_STYLE_KEY);
    return raw === 'classic' ? 'classic' : 'layman';
  } catch {
    return 'layman';
  }
}

/** पहली बार चालू; जिसने पहले से कोई रंग चुन रखा है, उसका रंग न बदले */
function loadInitialAutoTheme(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_AUTO_THEME_KEY);
    if (raw === 'true' || raw === 'false') return raw === 'true';
  } catch {
    // ignore
  }
  return loadInitialAccentPalette() === 'classic';
}

function loadInitialAccentPalette(): AccentPaletteId {
  try {
    const raw = localStorage.getItem(STORAGE_ACCENT_PALETTE_KEY);
    const known = ACCENT_PALETTE_IDS.find((id) => id === raw);
    if (known) return known;
  } catch {
    // ignore
  }
  return 'classic';
}

function loadInitialUiDensity(): UiDensityId {
  try {
    const raw = localStorage.getItem(STORAGE_UI_DENSITY_KEY);
    if (raw === 'compact' || raw === 'spacious') return raw;
  } catch {
    // ignore
  }
  return 'comfortable';
}

function loadInitialReadingComfort(): ReadingComfortId {
  try {
    const raw = localStorage.getItem(STORAGE_READING_COMFORT_KEY);
    if (raw === 'relaxed' || raw === 'dyslexia') return raw;
  } catch {
    // ignore
  }
  return 'standard';
}

function loadDefaultTrueBool(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'false';
  } catch {
    return true;
  }
}

function loadAppSettings(): AppConnectionSettings {
  try {
    const raw = localStorage.getItem(STORAGE_APP_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppConnectionSettings>;
    return {
      mode: parsed.mode === 'online' ? 'online' : 'offline',
      onlineManualOnly: Boolean(parsed.onlineManualOnly),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveAppSettings(settings: AppConnectionSettings): void {
  try {
    localStorage.setItem(STORAGE_APP_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function loadHomepageConfig(): HomepageBlockConfigItem[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_HOMEPAGE_CONFIG_KEY);
    if (rawV2) {
      return mergeHomepageConfig(JSON.parse(rawV2));
    }
    // Preserve legacy user configuration only if the user explicitly enabled at least 1 block
    const rawLegacy = localStorage.getItem(STORAGE_LEGACY_HOMEPAGE_KEY);
    if (rawLegacy) {
      const mergedLegacy = mergeHomepageConfig(JSON.parse(rawLegacy));
      if (mergedLegacy.some((b) => b.enabled)) {
        return mergedLegacy;
      }
    }
    return DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item }));
  } catch {
    return DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item }));
  }
}

function saveHomepageConfig(config: HomepageBlockConfigItem[]): void {
  try {
    localStorage.setItem(STORAGE_HOMEPAGE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

function loadWidgetSpans(): Partial<Record<HomepageBlockId, WidgetSpanOption>> {
  try {
    const raw = localStorage.getItem(STORAGE_WIDGET_SPANS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<Record<HomepageBlockId, WidgetSpanOption>> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'sm' || v === 'md' || v === 'lg') {
        out[k as HomepageBlockId] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveWidgetSpans(
  spans: Partial<Record<HomepageBlockId, WidgetSpanOption>>
): void {
  try {
    localStorage.setItem(STORAGE_WIDGET_SPANS_KEY, JSON.stringify(spans));
  } catch {
    // ignore
  }
}

interface AppSettingsContextValue {
  settings: AppConnectionSettings;
  isOffline: boolean;
  isOnline: boolean;
  setMode: (mode: AppConnectionMode) => void;
  setOnlineManualOnly: (manualOnly: boolean) => void;
  themeMode: AppThemeMode;
  isDarkMode: boolean;
  setThemeMode: (theme: AppThemeMode) => void;
  /** फ़ोन का लाइट/डार्क ही ऐप का भी */
  followSystemTheme: boolean;
  setFollowSystemTheme: (on: boolean) => void;
  toggleThemeMode: () => void;
  languageMode: AppLanguageMode;
  setLanguageMode: (lang: AppLanguageMode) => void;
  cycleLanguageMode: () => void;
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  toggleAppMode: () => void;
  textScale: TextScaleOption;
  setTextScale: (scale: TextScaleOption) => void;
  uiMode: UiModeOption;
  setUiMode: (mode: UiModeOption) => void;
  toggleUiMode: () => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  zenReading: boolean;
  toggleZenReading: () => void;
  numeralStyle: NumeralStyleOption;
  toggleNumeralStyle: () => void;
  narrationStyle: NarrationStyleOption;
  toggleNarrationStyle: () => void;
  accentPalette: AccentPaletteId;
  /** कुंडली के शुभ रंगों से थीम */
  autoTheme: boolean;
  /** स्वर्ण रात थीम चालू: अपना अलग रूप, हमेशा गहरा */
  goldLook: boolean;
  setAutoTheme: (on: boolean) => void;
  setAccentPalette: (palette: AccentPaletteId) => void;
  uiDensity: UiDensityId;
  setUiDensity: (density: UiDensityId) => void;
  readingComfort: ReadingComfortId;
  setReadingComfort: (comfort: ReadingComfortId) => void;
  hapticsEnabled: boolean;
  toggleHapticsEnabled: () => void;
  showShortcutHints: boolean;
  toggleShowShortcutHints: () => void;
  cacheStats: OfflineCacheStats;
  refreshCacheStats: () => void;
  clearCache: (namespace?: CacheNamespace) => void;
  usageStats: UsageAnalyticsStats;
  trackUsageEvent: (
    namespace: CacheNamespace,
    source: UsageEventSource,
    dedupeKey?: string
  ) => void;
  resetUsageStats: () => void;
  /** Opens the App Settings section from anywhere in the UI */
  onOpenSettings: () => void;
  /** Customizable Homepage configuration (ordered blocks + visibility) */
  homepageConfig: HomepageBlockConfigItem[];
  widgetSpans: Partial<Record<HomepageBlockId, WidgetSpanOption>>;
  canUndoHomepageLayout: boolean;
  toggleHomepageBlock: (id: HomepageBlockId) => void;
  reorderHomepageBlocks: (fromIndex: number, toIndex: number) => void;
  reorderHomepageBlockById: (sourceId: HomepageBlockId, targetId: HomepageBlockId) => void;
  moveHomepageBlockByStep: (id: HomepageBlockId, delta: -1 | 1) => void;
  setWidgetSpan: (id: HomepageBlockId, span: WidgetSpanOption) => void;
  cycleWidgetSpan: (id: HomepageBlockId) => void;
  setAllHomepageBlocks: (enabled: boolean) => void;
  applyHomepagePreset: (enabledIdsInOrder: HomepageBlockId[]) => void;
  undoHomepageLayout: () => void;
  resetHomepageConfig: () => void;
  /** Whole-page fullscreen state (native Browser Fullscreen API + mobile/iOS edge-to-edge fallback) */
  isPageFullscreen: boolean;
  enterPageFullscreen: () => void;
  exitPageFullscreen: () => void;
  togglePageFullscreen: () => void;
  /** Dual Offline Ephemeris Engine (Low Size vs. Downloadable High Size Swiss Ephemeris WASM) */
  astroEngineStatus: HighPrecisionEngineStatus;
  astroEngineDownload: SwissEphDownloadProgress;
  astroEngineRevision: number;
  selectAstroEngine: (tier: AstroEngineTier) => Promise<void>;
  downloadHighPrecisionEngine: () => Promise<void>;
  cancelHighPrecisionDownload: () => void;
  removeHighPrecisionEngine: () => Promise<void>;
  /** Astronomical Ayanamsa, Node, Topocentric Parallax & Regional Panchang Ruleset */
  ayanamsaSystem: AyanamsaSystem;
  setAyanamsaSystem: (system: AyanamsaSystem) => void;
  customAyanamsaOffsetDeg: number;
  setCustomAyanamsaOffsetDeg: (offsetDeg: number) => void;
  lunarNodeMode: LunarNodeMode;
  jaiminiSchool: JaiminiSchool;
  setJaiminiSchool: (school: JaiminiSchool) => void;
  setLunarNodeMode: (mode: LunarNodeMode) => void;
  topocentricMoonEnabled: boolean;
  setTopocentricMoonEnabled: (enabled: boolean) => void;
  panchangRuleset: PanchangRulesetConfig;
  updatePanchangRuleset: (partial: Partial<PanchangRulesetConfig>) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

interface AppSettingsProviderProps {
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const AppSettingsProvider: React.FC<AppSettingsProviderProps> = ({
  onOpenSettings,
  children,
}) => {
  const [settings, setSettings] = useState<AppConnectionSettings>(() =>
    loadAppSettings()
  );
  const [themeMode, setThemeModeState] = useState<AppThemeMode>(() =>
    loadInitialTheme()
  );
  const [languageMode, setLanguageModeState] = useState<AppLanguageMode>(() =>
    loadInitialLanguage()
  );
  const [appMode, setAppModeState] = useState<AppMode>(() =>
    loadInitialAppMode()
  );
  const [textScale, setTextScaleState] = useState<TextScaleOption>(() =>
    loadInitialTextScale()
  );
  const [uiMode, setUiModeState] = useState<UiModeOption>(() =>
    loadInitialUiMode()
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    loadBoolPref(STORAGE_REDUCED_MOTION_KEY)
  );
  const [highContrast, setHighContrast] = useState<boolean>(() =>
    loadBoolPref(STORAGE_HIGH_CONTRAST_KEY)
  );
  const [zenReading, setZenReading] = useState<boolean>(() =>
    loadBoolPref(STORAGE_ZEN_READING_KEY)
  );
  const [numeralStyle, setNumeralStyle] = useState<NumeralStyleOption>(() =>
    loadInitialNumeralStyle()
  );
  const [narrationStyle, setNarrationStyle] = useState<NarrationStyleOption>(() =>
    loadInitialNarrationStyle()
  );
  const [autoTheme, setAutoTheme] = useState<boolean>(loadInitialAutoTheme);
  const [followSystemTheme, setFollowSystemThemeState] = useState<boolean>(loadFollowSystemTheme);
  const [accentPalette, setAccentPaletteState] = useState<AccentPaletteId>(() =>
    loadInitialAccentPalette()
  );
  const [uiDensity, setUiDensityState] = useState<UiDensityId>(() =>
    loadInitialUiDensity()
  );
  const [readingComfort, setReadingComfortState] = useState<ReadingComfortId>(() =>
    loadInitialReadingComfort()
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() =>
    loadDefaultTrueBool(STORAGE_HAPTICS_KEY)
  );
  const [showShortcutHints, setShowShortcutHints] = useState<boolean>(() =>
    loadDefaultTrueBool(STORAGE_SHORTCUT_HINTS_KEY)
  );
  const [homepageConfig, setHomepageConfig] = useState<HomepageBlockConfigItem[]>(
    () => loadHomepageConfig()
  );
  const [homepageHistory, setHomepageHistory] = useState<HomepageBlockConfigItem[][]>([]);
  const [widgetSpans, setWidgetSpans] = useState<
    Partial<Record<HomepageBlockId, WidgetSpanOption>>
  >(() => loadWidgetSpans());
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats>(() =>
    getOfflineCacheStats()
  );
  const [usageStats, setUsageStats] = useState<UsageAnalyticsStats>(() =>
    loadUsageAnalytics()
  );
  const [isPageFullscreen, setIsPageFullscreen] = useState<boolean>(false);

  const [astroEngineRevision, setAstroEngineRevision] = useState<number>(0);
  const [ayanamsaSystem, setAyanamsaSystemState] = useState<AyanamsaSystem>(() =>
    getSelectedAyanamsaSystem()
  );
  const [customAyanamsaOffsetDeg, setCustomAyanamsaOffsetDegState] = useState<number>(() =>
    getCustomAyanamsaOffsetDeg()
  );
  const [jaiminiSchool, setJaiminiSchoolState] = useState<JaiminiSchool>(() => getJaiminiSchool());
  const [lunarNodeMode, setLunarNodeModeState] = useState<LunarNodeMode>(() =>
    getSelectedNodeMode()
  );
  const [topocentricMoonEnabled, setTopocentricMoonEnabledState] = useState<boolean>(() =>
    getTopocentricMoonEnabled()
  );
  const [panchangRuleset, setPanchangRulesetState] = useState<PanchangRulesetConfig>(() =>
    getPanchangRuleset()
  );
  const [astroEngineStatus, setAstroEngineStatus] = useState<HighPrecisionEngineStatus>(() => {
    const savedTier = getSelectedAstroEngineTier();
    const meta = loadStoredPackMeta();
    return {
      selectedTier: savedTier,
      activeTier: getActiveAstroEngineTier(),
      isDownloaded: Boolean(meta),
      isLoadedInMemory: isSwissEphLoadedInMemory(),
      isInitializing: false,
      storedBytes: meta?.totalBytes ?? 0,
      downloadedAt: meta?.downloadedAt ?? null,
      packVersion: meta?.version ?? SWISS_EPH_PACK_VERSION,
      wasmSupported: isWebAssemblySupported(),
    };
  });
  const [astroEngineDownload, setAstroEngineDownload] = useState<SwissEphDownloadProgress>({
    stage: 'idle',
    loadedBytes: 0,
    totalBytes: SWISS_EPH_EXPECTED_TOTAL_BYTES,
    percent: 0,
    currentFileEn: SWISS_EPH_FILES[0].labelEn,
    currentFileHi: SWISS_EPH_FILES[0].labelHi,
    currentFileIndex: 1,
    totalFiles: SWISS_EPH_FILES.length,
  });
  const downloadAbortRef = useRef<AbortController | null>(null);
  const homepageConfigRef = useRef<HomepageBlockConfigItem[]>(homepageConfig);
  const homepageHistoryRef = useRef<HomepageBlockConfigItem[][]>(homepageHistory);

  useEffect(() => {
    homepageConfigRef.current = homepageConfig;
  }, [homepageConfig]);

  useEffect(() => {
    homepageHistoryRef.current = homepageHistory;
  }, [homepageHistory]);

  useEffect(() => {
    return () => {
      if (downloadAbortRef.current) {
        downloadAbortRef.current.abort();
        downloadAbortRef.current = null;
      }
    };
  }, []);

  const skipAutoSyncRef = useRef(true);
  const nativePageFsActiveRef = useRef(false);

  // Verify local offline pack integrity on startup; auto-hydrate from local storage if user chose 'high'
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const integrity = await checkOfflinePackIntegrity();
      if (cancelled) return;
      const meta = loadStoredPackMeta();
      const savedTier = getSelectedAstroEngineTier();

      if (!integrity.isDownloaded) {
        if (savedTier === 'high') {
          setSelectedAstroEngineTier('low');
        }
        setAstroEngineStatus((prev) => ({
          ...prev,
          selectedTier: 'low',
          activeTier: 'low',
          isDownloaded: false,
          isLoadedInMemory: false,
          isInitializing: false,
          storedBytes: 0,
          downloadedAt: null,
        }));
        return;
      }

      setAstroEngineStatus((prev) => ({
        ...prev,
        isDownloaded: true,
        storedBytes: integrity.storedBytes,
        downloadedAt: meta?.downloadedAt ?? prev.downloadedAt,
        packVersion: meta?.version ?? SWISS_EPH_PACK_VERSION,
      }));

      if (savedTier === 'high' && !isSwissEphLoadedInMemory()) {
        setAstroEngineStatus((prev) => ({ ...prev, isInitializing: true }));
        const ok = await initializeSwissEphFromOfflineStorage();
        if (cancelled) return;
        if (!ok) {
          setSelectedAstroEngineTier('low');
        }
        setAstroEngineStatus((prev) => ({
          ...prev,
          selectedTier: ok ? 'high' : 'low',
          activeTier: getActiveAstroEngineTier(),
          isLoadedInMemory: isSwissEphLoadedInMemory(),
          isInitializing: false,
        }));
        if (ok) {
          setAstroEngineRevision((r) => r + 1);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectAstroEngine = useCallback(async (tier: AstroEngineTier) => {
    if (tier === 'low') {
      setSelectedAstroEngineTier('low');
      setAstroEngineStatus((prev) => ({
        ...prev,
        selectedTier: 'low',
        activeTier: 'low',
        isInitializing: false,
      }));
      setAstroEngineRevision((r) => r + 1);
      return;
    }

    // Switching to 'high' — must already be downloaded in offline storage
    const integrity = await checkOfflinePackIntegrity();
    if (!integrity.isDownloaded) {
      setAstroEngineStatus((prev) => ({
        ...prev,
        isDownloaded: false,
        storedBytes: 0,
        activeTier: 'low',
      }));
      return;
    }

    setAstroEngineStatus((prev) => ({ ...prev, isInitializing: true }));
    const ok = await initializeSwissEphFromOfflineStorage();
    if (ok) {
      setSelectedAstroEngineTier('high');
      setAstroEngineStatus((prev) => ({
        ...prev,
        selectedTier: 'high',
        activeTier: 'high',
        isDownloaded: true,
        isLoadedInMemory: true,
        isInitializing: false,
        storedBytes: integrity.storedBytes,
      }));
      setAstroEngineRevision((r) => r + 1);
    } else {
      setSelectedAstroEngineTier('low');
      setAstroEngineStatus((prev) => ({
        ...prev,
        selectedTier: 'low',
        activeTier: 'low',
        isLoadedInMemory: false,
        isInitializing: false,
      }));
    }
  }, []);

  const downloadHighPrecisionEngine = useCallback(async () => {
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
    }
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    setAstroEngineDownload({
      stage: 'downloading',
      loadedBytes: 0,
      totalBytes: SWISS_EPH_EXPECTED_TOTAL_BYTES,
      percent: 0,
      currentFileEn: SWISS_EPH_FILES[0].labelEn,
      currentFileHi: SWISS_EPH_FILES[0].labelHi,
      currentFileIndex: 1,
      totalFiles: SWISS_EPH_FILES.length,
    });

    try {
      const result = await downloadAndInstallHighPrecisionPack(
        (progress) => {
          setAstroEngineDownload(progress);
        },
        controller.signal
      );

      setAstroEngineStatus({
        selectedTier: 'high',
        activeTier: getActiveAstroEngineTier(),
        isDownloaded: true,
        isLoadedInMemory: isSwissEphLoadedInMemory(),
        isInitializing: false,
        storedBytes: result.totalBytes,
        downloadedAt: result.downloadedAt,
        packVersion: SWISS_EPH_PACK_VERSION,
        wasmSupported: isWebAssemblySupported(),
      });
      setAstroEngineRevision((r) => r + 1);
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === 'AbortError';
      if (isAbort) {
        setAstroEngineDownload({
          stage: 'idle',
          loadedBytes: 0,
          totalBytes: SWISS_EPH_EXPECTED_TOTAL_BYTES,
          percent: 0,
          currentFileEn: SWISS_EPH_FILES[0].labelEn,
          currentFileHi: SWISS_EPH_FILES[0].labelHi,
          currentFileIndex: 1,
          totalFiles: SWISS_EPH_FILES.length,
        });
      } else {
        setAstroEngineDownload((prev) => ({
          ...prev,
          stage: 'error',
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Failed to download High-Precision Engine pack.',
        }));
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null;
      }
    }
  }, []);

  const cancelHighPrecisionDownload = useCallback(() => {
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
      downloadAbortRef.current = null;
    }
  }, []);

  const removeHighPrecisionEngine = useCallback(async () => {
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
      downloadAbortRef.current = null;
    }
    await removeHighPrecisionPack();
    setAstroEngineStatus((prev) => ({
      ...prev,
      selectedTier: 'low',
      activeTier: 'low',
      isDownloaded: false,
      isLoadedInMemory: false,
      isInitializing: false,
      storedBytes: 0,
      downloadedAt: null,
    }));
    setAstroEngineDownload({
      stage: 'idle',
      loadedBytes: 0,
      totalBytes: SWISS_EPH_EXPECTED_TOTAL_BYTES,
      percent: 0,
      currentFileEn: SWISS_EPH_FILES[0].labelEn,
      currentFileHi: SWISS_EPH_FILES[0].labelHi,
      currentFileIndex: 1,
      totalFiles: SWISS_EPH_FILES.length,
    });
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const setAyanamsaSystem = useCallback((system: AyanamsaSystem) => {
    persistSelectedAyanamsaSystem(system);
    setAyanamsaSystemState(getSelectedAyanamsaSystem());
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const setCustomAyanamsaOffsetDeg = useCallback((offsetDeg: number) => {
    persistCustomAyanamsaOffsetDeg(offsetDeg);
    setCustomAyanamsaOffsetDegState(getCustomAyanamsaOffsetDeg());
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const setLunarNodeMode = useCallback((mode: LunarNodeMode) => {
    persistSelectedNodeMode(mode);
    setLunarNodeModeState(getSelectedNodeMode());
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const setJaiminiSchool = useCallback((school: JaiminiSchool) => {
    persistJaiminiSchool(school);
    setJaiminiSchoolState(getJaiminiSchool());
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const setTopocentricMoonEnabled = useCallback((enabled: boolean) => {
    persistTopocentricMoonEnabled(enabled);
    setTopocentricMoonEnabledState(getTopocentricMoonEnabled());
    setAstroEngineRevision((r) => r + 1);
  }, []);

  const updatePanchangRuleset = useCallback((partial: Partial<PanchangRulesetConfig>) => {
    const updated = persistPanchangRuleset(partial);
    setPanchangRulesetState(updated);
    setAstroEngineRevision((r) => r + 1);
  }, []);

  useEffect(() => {
    const handleHydrated = () => {
      skipAutoSyncRef.current = true;
      setSettings(loadAppSettings());
      setThemeModeState(loadInitialTheme());
      setLanguageModeState(loadInitialLanguage());
      setAppModeState(loadInitialAppMode());
      setTextScaleState(loadInitialTextScale());
      setUiModeState(loadInitialUiMode());
      setReducedMotion(loadBoolPref(STORAGE_REDUCED_MOTION_KEY));
      setHighContrast(loadBoolPref(STORAGE_HIGH_CONTRAST_KEY));
      setZenReading(loadBoolPref(STORAGE_ZEN_READING_KEY));
      setNumeralStyle(loadInitialNumeralStyle());
      setNarrationStyle(loadInitialNarrationStyle());
      setAccentPaletteState(loadInitialAccentPalette());
      setAutoTheme(loadInitialAutoTheme());
      setUiDensityState(loadInitialUiDensity());
      setReadingComfortState(loadInitialReadingComfort());
      setHomepageConfig(loadHomepageConfig());
      setWidgetSpans(loadWidgetSpans());
      window.setTimeout(() => {
        skipAutoSyncRef.current = false;
      }, 0);
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    const readyTimer = window.setTimeout(() => {
      skipAutoSyncRef.current = false;
    }, 0);
    return () => {
      window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
      window.clearTimeout(readyTimer);
    };
  }, []);

  useEffect(() => {
    saveAppSettings(settings);
    if (!skipAutoSyncRef.current) {
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    }
  }, [settings]);

  const darkNow = themeMode === 'dark' || (accentPalette === 'gold' && !autoTheme);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', darkNow);
  }, [darkNow]);

  useEffect(() => {
    const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
    themeMetas.forEach((meta) => {
      if (!meta.hasAttribute('media')) {
        meta.setAttribute('content', themeMode === 'dark' ? '#060A1C' : '#111A45');
      }
    });
    try {
      localStorage.setItem(STORAGE_THEME_KEY, themeMode);
    } catch {
      // Ignore storage quota errors
    }
    if (!skipAutoSyncRef.current) {
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    }
  }, [themeMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-text-scale', textScale);
    try {
      localStorage.setItem(STORAGE_TEXT_SCALE_KEY, textScale);
    } catch {
      // ignore
    }
  }, [textScale]);

  const setTextScale = useCallback((scale: TextScaleOption) => {
    setTextScaleState(scale);
  }, []);

  const setAppMode = useCallback((mode: AppMode) => {
    setAppModeState(mode);
    try {
      localStorage.setItem(STORAGE_APP_MODE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  const toggleAppMode = useCallback(() => {
    setAppModeState((prev) => {
      const next = prev === 'advanced' ? 'simple' : 'advanced';
      try {
        localStorage.setItem(STORAGE_APP_MODE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APP_MODE_KEY, appMode);
    } catch {
      // ignore
    }
  }, [appMode]);

  const setUiMode = useCallback((mode: UiModeOption) => {
    setUiModeState(mode);
    try {
      localStorage.setItem(STORAGE_UI_MODE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  const toggleUiMode = useCallback(() => {
    setUiModeState((prev) => {
      const next = prev === 'expert' ? 'simple' : 'expert';
      try {
        localStorage.setItem(STORAGE_UI_MODE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UI_MODE_KEY, uiMode);
    } catch {
      // ignore
    }
  }, [uiMode]);

  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) root.setAttribute('data-reduced-motion', 'true');
    else root.removeAttribute('data-reduced-motion');
    try {
      localStorage.setItem(STORAGE_REDUCED_MOTION_KEY, String(reducedMotion));
    } catch {
      // ignore
    }
  }, [reducedMotion]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) root.setAttribute('data-high-contrast', 'true');
    else root.removeAttribute('data-high-contrast');
    try {
      localStorage.setItem(STORAGE_HIGH_CONTRAST_KEY, String(highContrast));
    } catch {
      // ignore
    }
  }, [highContrast]);

  useEffect(() => {
    const root = document.documentElement;
    if (zenReading) root.setAttribute('data-zen-reading', 'true');
    else root.removeAttribute('data-zen-reading');
    try {
      localStorage.setItem(STORAGE_ZEN_READING_KEY, String(zenReading));
    } catch {
      // ignore
    }
  }, [zenReading]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NUMERAL_STYLE_KEY, numeralStyle);
    } catch {
      // ignore
    }
  }, [numeralStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NARRATION_STYLE_KEY, narrationStyle);
    } catch {
      // ignore
    }
  }, [narrationStyle]);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((p) => !p);
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((p) => !p);
  }, []);

  const toggleZenReading = useCallback(() => {
    setZenReading((p) => !p);
  }, []);

  const toggleNumeralStyle = useCallback(() => {
    setNumeralStyle((p) => (p === 'western' ? 'devanagari' : 'western'));
  }, []);

  const toggleNarrationStyle = useCallback(() => {
    setNarrationStyle((p) => (p === 'layman' ? 'classic' : 'layman'));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (accentPalette === 'classic') root.removeAttribute('data-accent-palette');
    else root.setAttribute('data-accent-palette', accentPalette);
    try {
      localStorage.setItem(STORAGE_ACCENT_PALETTE_KEY, accentPalette);
    } catch {
      // ignore
    }
  }, [accentPalette]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AUTO_THEME_KEY, String(autoTheme));
    } catch {
      // ignore
    }
  }, [autoTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (uiDensity === 'comfortable') root.removeAttribute('data-ui-density');
    else root.setAttribute('data-ui-density', uiDensity);
    try {
      localStorage.setItem(STORAGE_UI_DENSITY_KEY, uiDensity);
    } catch {
      // ignore
    }
  }, [uiDensity]);

  useEffect(() => {
    const root = document.documentElement;
    if (readingComfort === 'standard') root.removeAttribute('data-reading-comfort');
    else root.setAttribute('data-reading-comfort', readingComfort);
    try {
      localStorage.setItem(STORAGE_READING_COMFORT_KEY, readingComfort);
    } catch {
      // ignore
    }
  }, [readingComfort]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HAPTICS_KEY, String(hapticsEnabled));
    } catch {
      // ignore
    }
  }, [hapticsEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SHORTCUT_HINTS_KEY, String(showShortcutHints));
    } catch {
      // ignore
    }
  }, [showShortcutHints]);

  const goldLook = accentPalette === 'gold' && !autoTheme;

  const setAccentPalette = useCallback((palette: AccentPaletteId) => {
    setAccentPaletteState(palette);
    // खुद रंग चुना, तो वही रहे
    setAutoTheme(false);
  }, []);

  const setUiDensity = useCallback((density: UiDensityId) => {
    setUiDensityState(density);
  }, []);

  const setReadingComfort = useCallback((comfort: ReadingComfortId) => {
    setReadingComfortState(comfort);
  }, []);

  const toggleHapticsEnabled = useCallback(() => {
    setHapticsEnabled((p) => !p);
  }, []);

  const toggleShowShortcutHints = useCallback(() => {
    setShowShortcutHints((p) => !p);
  }, []);

  useEffect(() => {
    saveHomepageConfig(homepageConfig);
    if (!skipAutoSyncRef.current) {
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    }
  }, [homepageConfig]);

  useEffect(() => {
    saveWidgetSpans(widgetSpans);
  }, [widgetSpans]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANGUAGE_KEY, languageMode);
    } catch {
      // Ignore storage quota errors
    }
    if (!skipAutoSyncRef.current) {
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    }
  }, [languageMode]);

  const setMode = useCallback((mode: AppConnectionMode) => {
    setSettings((prev) => ({ ...prev, mode }));
  }, []);

  const setOnlineManualOnly = useCallback((onlineManualOnly: boolean) => {
    setSettings((prev) => ({ ...prev, onlineManualOnly }));
  }, []);

  const setThemeMode = useCallback((theme: AppThemeMode) => {
    setFollowSystemThemeState(false);
    setThemeModeState(theme);
  }, []);

  const setFollowSystemTheme = useCallback((on: boolean) => {
    setFollowSystemThemeState(on);
    if (on) setThemeModeState(systemTheme());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FOLLOW_SYSTEM_KEY, String(followSystemTheme));
    } catch {
      // ignore
    }
    if (!followSystemTheme || typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setThemeModeState(systemTheme());
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [followSystemTheme]);

  const toggleThemeMode = useCallback(() => {
    setFollowSystemThemeState(false);
    setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLanguageMode = useCallback((lang: AppLanguageMode) => {
    setLanguageModeState(lang);
  }, []);

  const cycleLanguageMode = useCallback(() => {
    setLanguageModeState((prev) =>
      prev === 'hi' ? 'hinglish' : prev === 'hinglish' ? 'en' : 'hi'
    );
  }, []);

  const refreshCacheStats = useCallback(() => {
    setCacheStats(getOfflineCacheStats());
  }, []);

  const clearCache = useCallback((namespace?: CacheNamespace) => {
    clearOfflineCache(namespace);
    setCacheStats(getOfflineCacheStats());
  }, []);

  const trackUsageEvent = useCallback(
    (namespace: CacheNamespace, source: UsageEventSource, dedupeKey?: string) => {
      const updated = recordUsageAnalyticsEvent(namespace, source, dedupeKey);
      setUsageStats(updated);
    },
    []
  );

  const resetUsageStats = useCallback(() => {
    const empty = resetUsageAnalytics();
    setUsageStats(empty);
  }, []);

  const pushHistory = useCallback((snapshot: HomepageBlockConfigItem[]) => {
    setHomepageHistory((h) => [...h.slice(-14), snapshot.map((x) => ({ ...x }))]);
  }, []);

  const toggleHomepageBlock = useCallback(
    (id: HomepageBlockId) => {
      const prev = homepageConfigRef.current;
      pushHistory(prev);
      setHomepageConfig(
        prev.map((item) =>
          item.id === id ? { ...item, enabled: !item.enabled } : item
        )
      );
    },
    [pushHistory]
  );

  const reorderHomepageBlocks = useCallback(
    (fromIndex: number, toIndex: number) => {
      const prev = homepageConfigRef.current;
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return;
      }
      pushHistory(prev);
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setHomepageConfig(next);
    },
    [pushHistory]
  );

  const reorderHomepageBlockById = useCallback(
    (sourceId: HomepageBlockId, targetId: HomepageBlockId) => {
      if (sourceId === targetId) return;
      const prev = homepageConfigRef.current;
      const fromIndex = prev.findIndex((item) => item.id === sourceId);
      const toIndex = prev.findIndex((item) => item.id === targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
        return;
      }
      pushHistory(prev);
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setHomepageConfig(next);
    },
    [pushHistory]
  );

  const moveHomepageBlockByStep = useCallback(
    (id: HomepageBlockId, delta: -1 | 1) => {
      const prev = homepageConfigRef.current;
      const index = prev.findIndex((item) => item.id === id);
      if (index === -1) return;
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= prev.length) return;
      pushHistory(prev);
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      setHomepageConfig(next);
    },
    [pushHistory]
  );

  const setWidgetSpan = useCallback((id: HomepageBlockId, span: WidgetSpanOption) => {
    setWidgetSpans((prev) => ({ ...prev, [id]: span }));
  }, []);

  const cycleWidgetSpan = useCallback((id: HomepageBlockId) => {
    setWidgetSpans((prev) => {
      const current = prev[id] ?? DEFAULT_WIDGET_SPANS[id] ?? 'md';
      const next: WidgetSpanOption =
        current === 'sm' ? 'md' : current === 'md' ? 'lg' : 'sm';
      return { ...prev, [id]: next };
    });
  }, []);

  const setAllHomepageBlocks = useCallback(
    (enabled: boolean) => {
      const prev = homepageConfigRef.current;
      pushHistory(prev);
      setHomepageConfig(prev.map((item) => ({ ...item, enabled })));
    },
    [pushHistory]
  );

  const applyHomepagePreset = useCallback(
    (enabledIdsInOrder: HomepageBlockId[]) => {
      const presetSet = new Set(enabledIdsInOrder);
      const prev = homepageConfigRef.current;
      pushHistory(prev);
      const prioritized = enabledIdsInOrder.map((id) => ({
        id,
        enabled: true,
      }));
      const remaining = prev
        .filter((item) => !presetSet.has(item.id))
        .map((item) => ({ id: item.id, enabled: false }));
      setHomepageConfig([...prioritized, ...remaining]);
    },
    [pushHistory]
  );

  const undoHomepageLayout = useCallback(() => {
    const history = homepageHistoryRef.current;
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHomepageConfig(last);
    setHomepageHistory(history.slice(0, -1));
  }, []);

  const resetHomepageConfig = useCallback(() => {
    const prev = homepageConfigRef.current;
    pushHistory(prev);
    setHomepageConfig(DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item })));
    setWidgetSpans({});
  }, [pushHistory]);

  useEffect(() => {
    const root = document.documentElement;
    if (isPageFullscreen) {
      root.setAttribute('data-page-fullscreen', 'true');
    } else {
      root.removeAttribute('data-page-fullscreen');
    }
  }, [isPageFullscreen]);

  useEffect(() => {
    const getFsElement = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        mozFullScreenElement?: Element | null;
        msFullscreenElement?: Element | null;
      };
      return (
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement ||
        null
      );
    };

    const handleFsChange = () => {
      const fsEl = getFsElement();
      if (fsEl === document.documentElement) {
        nativePageFsActiveRef.current = true;
        setIsPageFullscreen(true);
      } else if (!fsEl && nativePageFsActiveRef.current) {
        nativePageFsActiveRef.current = false;
        setIsPageFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('mozfullscreenchange', handleFsChange);
    document.addEventListener('MSFullscreenChange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('mozfullscreenchange', handleFsChange);
      document.removeEventListener('MSFullscreenChange', handleFsChange);
    };
  }, []);

  const enterPageFullscreen = useCallback(() => {
    setIsPageFullscreen(true);
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: (opts?: FullscreenOptions) => Promise<void> | void;
        mozRequestFullScreen?: () => Promise<void> | void;
        msRequestFullscreen?: () => Promise<void> | void;
      };
      if (el.requestFullscreen) {
        nativePageFsActiveRef.current = true;
        Promise.resolve(el.requestFullscreen({ navigationUI: 'hide' })).catch(() => {
          try {
            Promise.resolve(el.requestFullscreen()).catch(() => {
              nativePageFsActiveRef.current = false;
            });
          } catch {
            nativePageFsActiveRef.current = false;
          }
        });
      } else if (el.webkitRequestFullscreen) {
        nativePageFsActiveRef.current = true;
        Promise.resolve(el.webkitRequestFullscreen()).catch(() => {
          nativePageFsActiveRef.current = false;
        });
      } else if (el.mozRequestFullScreen) {
        nativePageFsActiveRef.current = true;
        Promise.resolve(el.mozRequestFullScreen()).catch(() => {
          nativePageFsActiveRef.current = false;
        });
      } else if (el.msRequestFullscreen) {
        nativePageFsActiveRef.current = true;
        Promise.resolve(el.msRequestFullscreen()).catch(() => {
          nativePageFsActiveRef.current = false;
        });
      }
    } catch {
      nativePageFsActiveRef.current = false;
    }
  }, []);

  const exitPageFullscreen = useCallback(() => {
    setIsPageFullscreen(false);
    nativePageFsActiveRef.current = false;
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
        mozCancelFullScreen?: () => Promise<void> | void;
        msExitFullscreen?: () => Promise<void> | void;
      };
      const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
      if (fsEl) {
        if (doc.exitFullscreen) {
          Promise.resolve(doc.exitFullscreen()).catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
        } else if (doc.mozCancelFullScreen) {
          Promise.resolve(doc.mozCancelFullScreen()).catch(() => {});
        } else if (doc.msExitFullscreen) {
          Promise.resolve(doc.msExitFullscreen()).catch(() => {});
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const togglePageFullscreen = useCallback(() => {
    if (isPageFullscreen) {
      exitPageFullscreen();
    } else {
      enterPageFullscreen();
    }
  }, [isPageFullscreen, enterPageFullscreen, exitPageFullscreen]);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      settings,
      isOffline: settings.mode === 'offline',
      isOnline: settings.mode === 'online',
      setMode,
      setOnlineManualOnly,
      themeMode,
      isDarkMode: themeMode === 'dark' || goldLook,
      goldLook,
      setThemeMode,
      followSystemTheme,
      setFollowSystemTheme,
      toggleThemeMode,
      languageMode,
      setLanguageMode,
      cycleLanguageMode,
      appMode,
      setAppMode,
      toggleAppMode,
      textScale,
      setTextScale,
      uiMode,
      setUiMode,
      toggleUiMode,
      reducedMotion,
      toggleReducedMotion,
      highContrast,
      toggleHighContrast,
      zenReading,
      toggleZenReading,
      numeralStyle,
      toggleNumeralStyle,
      narrationStyle,
      toggleNarrationStyle,
      accentPalette,
      autoTheme,
      setAutoTheme,
      setAccentPalette,
      uiDensity,
      setUiDensity,
      readingComfort,
      setReadingComfort,
      hapticsEnabled,
      toggleHapticsEnabled,
      showShortcutHints,
      toggleShowShortcutHints,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      widgetSpans,
      canUndoHomepageLayout: homepageHistory.length > 0,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      reorderHomepageBlockById,
      moveHomepageBlockByStep,
      setWidgetSpan,
      cycleWidgetSpan,
      setAllHomepageBlocks,
      applyHomepagePreset,
      undoHomepageLayout,
      resetHomepageConfig,
      isPageFullscreen,
      enterPageFullscreen,
      exitPageFullscreen,
      togglePageFullscreen,
      astroEngineStatus,
      astroEngineDownload,
      astroEngineRevision,
      selectAstroEngine,
      downloadHighPrecisionEngine,
      cancelHighPrecisionDownload,
      removeHighPrecisionEngine,
      ayanamsaSystem,
      setAyanamsaSystem,
      customAyanamsaOffsetDeg,
      setCustomAyanamsaOffsetDeg,
      lunarNodeMode,
      setLunarNodeMode,
      jaiminiSchool,
      setJaiminiSchool,
      topocentricMoonEnabled,
      setTopocentricMoonEnabled,
      panchangRuleset,
      updatePanchangRuleset,
    }),
    [
      settings,
      setMode,
      setOnlineManualOnly,
      themeMode,
      setThemeMode,
      followSystemTheme,
      setFollowSystemTheme,
      toggleThemeMode,
      languageMode,
      setLanguageMode,
      cycleLanguageMode,
      appMode,
      setAppMode,
      toggleAppMode,
      textScale,
      setTextScale,
      uiMode,
      setUiMode,
      toggleUiMode,
      reducedMotion,
      toggleReducedMotion,
      highContrast,
      toggleHighContrast,
      zenReading,
      toggleZenReading,
      numeralStyle,
      toggleNumeralStyle,
      narrationStyle,
      toggleNarrationStyle,
      accentPalette,
      autoTheme,
      setAutoTheme,
      setAccentPalette,
      uiDensity,
      setUiDensity,
      readingComfort,
      setReadingComfort,
      hapticsEnabled,
      toggleHapticsEnabled,
      showShortcutHints,
      toggleShowShortcutHints,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      widgetSpans,
      homepageHistory.length,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      reorderHomepageBlockById,
      moveHomepageBlockByStep,
      setWidgetSpan,
      cycleWidgetSpan,
      setAllHomepageBlocks,
      applyHomepagePreset,
      undoHomepageLayout,
      resetHomepageConfig,
      isPageFullscreen,
      enterPageFullscreen,
      exitPageFullscreen,
      togglePageFullscreen,
      astroEngineStatus,
      astroEngineDownload,
      astroEngineRevision,
      selectAstroEngine,
      downloadHighPrecisionEngine,
      cancelHighPrecisionDownload,
      removeHighPrecisionEngine,
      ayanamsaSystem,
      setAyanamsaSystem,
      customAyanamsaOffsetDeg,
      setCustomAyanamsaOffsetDeg,
      lunarNodeMode,
      setLunarNodeMode,
      jaiminiSchool,
      setJaiminiSchool,
      topocentricMoonEnabled,
      setTopocentricMoonEnabled,
      panchangRuleset,
      updatePanchangRuleset,
    ]
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}
