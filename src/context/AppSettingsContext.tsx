import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  HomepageBlockConfigItem,
  HomepageBlockId,
  mergeHomepageConfig,
} from '../types/homepageConfig';
import { AppLanguageMode } from '../lib/i18n';

export type AppConnectionMode = 'offline' | 'online';
export type AppThemeMode = 'light' | 'dark';

export interface AppConnectionSettings {
  mode: AppConnectionMode;
  /**
   * When in Online mode, if true, cards still will NOT auto-call the API on mount —
   * they only call the API when the user explicitly clicks the card's online fetch button.
   */
  onlineManualOnly: boolean;
}

const STORAGE_APP_SETTINGS_KEY = 'surya_panchang_app_settings_v1';
const STORAGE_HOMEPAGE_CONFIG_KEY = 'surya_panchang_homepage_config_v2';
const STORAGE_LEGACY_HOMEPAGE_KEY = 'surya_panchang_homepage_config_v1';
const STORAGE_THEME_KEY = 'surya_panchang_theme_v1';
const STORAGE_LANGUAGE_KEY = 'surya_panchang_language_v1';
const STORAGE_TEXT_SCALE_KEY = 'ui.textScale';
const STORAGE_UI_MODE_KEY = 'ui.mode';

export type TextScaleOption = '100' | '112.5' | '125';
export type UiModeOption = 'simple' | 'expert';

const DEFAULT_SETTINGS: AppConnectionSettings = {
  mode: 'offline',
  onlineManualOnly: false,
};

function loadInitialTheme(): AppThemeMode {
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

interface AppSettingsContextValue {
  settings: AppConnectionSettings;
  isOffline: boolean;
  isOnline: boolean;
  setMode: (mode: AppConnectionMode) => void;
  setOnlineManualOnly: (manualOnly: boolean) => void;
  themeMode: AppThemeMode;
  isDarkMode: boolean;
  setThemeMode: (theme: AppThemeMode) => void;
  toggleThemeMode: () => void;
  languageMode: AppLanguageMode;
  setLanguageMode: (lang: AppLanguageMode) => void;
  cycleLanguageMode: () => void;
  textScale: TextScaleOption;
  setTextScale: (scale: TextScaleOption) => void;
  uiMode: UiModeOption;
  setUiMode: (mode: UiModeOption) => void;
  toggleUiMode: () => void;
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
  toggleHomepageBlock: (id: HomepageBlockId) => void;
  reorderHomepageBlocks: (fromIndex: number, toIndex: number) => void;
  moveHomepageBlockByStep: (id: HomepageBlockId, delta: -1 | 1) => void;
  setAllHomepageBlocks: (enabled: boolean) => void;
  applyHomepagePreset: (enabledIdsInOrder: HomepageBlockId[]) => void;
  resetHomepageConfig: () => void;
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
  const [textScale, setTextScaleState] = useState<TextScaleOption>(() =>
    loadInitialTextScale()
  );
  const [uiMode, setUiModeState] = useState<UiModeOption>(() =>
    loadInitialUiMode()
  );
  const [homepageConfig, setHomepageConfig] = useState<HomepageBlockConfigItem[]>(
    () => loadHomepageConfig()
  );
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats>(() =>
    getOfflineCacheStats()
  );
  const [usageStats, setUsageStats] = useState<UsageAnalyticsStats>(() =>
    loadUsageAnalytics()
  );

  const skipAutoSyncRef = useRef(true);

  useEffect(() => {
    const handleHydrated = () => {
      skipAutoSyncRef.current = true;
      setSettings(loadAppSettings());
      setThemeModeState(loadInitialTheme());
      setLanguageModeState(loadInitialLanguage());
      setTextScaleState(loadInitialTextScale());
      setHomepageConfig(loadHomepageConfig());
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

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        themeMode === 'dark' ? '#14110E' : '#FAF8F4'
      );
    }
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
    saveHomepageConfig(homepageConfig);
    if (!skipAutoSyncRef.current) {
      window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    }
  }, [homepageConfig]);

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
    setThemeModeState(theme);
  }, []);

  const toggleThemeMode = useCallback(() => {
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

  const toggleHomepageBlock = useCallback((id: HomepageBlockId) => {
    setHomepageConfig((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  }, []);

  const reorderHomepageBlocks = useCallback((fromIndex: number, toIndex: number) => {
    setHomepageConfig((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const moveHomepageBlockByStep = useCallback(
    (id: HomepageBlockId, delta: -1 | 1) => {
      setHomepageConfig((prev) => {
        const index = prev.findIndex((item) => item.id === id);
        if (index === -1) return prev;
        const targetIndex = index + delta;
        if (targetIndex < 0 || targetIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      });
    },
    []
  );

  const setAllHomepageBlocks = useCallback((enabled: boolean) => {
    setHomepageConfig((prev) => prev.map((item) => ({ ...item, enabled })));
  }, []);

  const applyHomepagePreset = useCallback(
    (enabledIdsInOrder: HomepageBlockId[]) => {
      const presetSet = new Set(enabledIdsInOrder);
      setHomepageConfig((prev) => {
        const prioritized = enabledIdsInOrder.map((id) => ({
          id,
          enabled: true,
        }));
        const remaining = prev
          .filter((item) => !presetSet.has(item.id))
          .map((item) => ({ id: item.id, enabled: false }));
        return [...prioritized, ...remaining];
      });
    },
    []
  );

  const resetHomepageConfig = useCallback(() => {
    setHomepageConfig(DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item })));
  }, []);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      settings,
      isOffline: settings.mode === 'offline',
      isOnline: settings.mode === 'online',
      setMode,
      setOnlineManualOnly,
      themeMode,
      isDarkMode: themeMode === 'dark',
      setThemeMode,
      toggleThemeMode,
      languageMode,
      setLanguageMode,
      cycleLanguageMode,
      textScale,
      setTextScale,
      uiMode,
      setUiMode,
      toggleUiMode,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      moveHomepageBlockByStep,
      setAllHomepageBlocks,
      applyHomepagePreset,
      resetHomepageConfig,
    }),
    [
      settings,
      setMode,
      setOnlineManualOnly,
      themeMode,
      setThemeMode,
      toggleThemeMode,
      languageMode,
      setLanguageMode,
      cycleLanguageMode,
      textScale,
      setTextScale,
      uiMode,
      setUiMode,
      toggleUiMode,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      moveHomepageBlockByStep,
      setAllHomepageBlocks,
      applyHomepagePreset,
      resetHomepageConfig,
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
