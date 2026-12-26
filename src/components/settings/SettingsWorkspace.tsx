import { HIDDEN_FEATURES, UnverifiedFeaturesDialog, type UnverifiedExtras } from './UnverifiedFeaturesDialog';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AutoThemeOption } from '../common/ThemeEngine';
import { CityLocation, INDIAN_CITIES } from '../../data/indianCities';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { AppLanguageMode, LANGUAGE_MODE_META } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  HOMEPAGE_BLOCK_MAP,
  HOMEPAGE_ROLE_PRESETS,
} from '../../types/homepageConfig';
import {
  ALL_CACHE_NAMESPACES,
  CACHE_NAMESPACE_LABELS_HI,
  formatBytesHi,
} from '../../lib/offlineCache';
import {
  BrowserPermissionState,
  DeliveryResult,
  MorningScheduleMode,
  NotificationPreferences,
  buildAbhijitAlertPayload,
  buildMorningSummaryPayload,
  buildRahuKaalAlertPayload,
  deliverPanchangNotification,
  getBrowserPermissionState,
  loadNotificationPrefs,
  requestBrowserNotificationPermission,
  saveNotificationPrefs,
} from '../../lib/notifications';
import {
  SuryaBackupPayload,
  applyBackupPayloadToLocal,
  buildBackupPayloadFromLocal,
  downloadBackupJsonFile,
  getBackupSummaryCounts,
  parseAndValidateBackupJson,
} from '../../lib/backupAndSync';
import { AstroLeadDays } from '../../lib/astroAlerts';
import { PWAInstallButton } from '../PWAInstallButton';
import { useCloudSync } from '../../context/CloudSyncContext';
import { CLOUD_LOGIN_ENABLED } from '../../lib/featureFlags';
import { MotionSubTabBar } from '../ui';
import { useToast } from '../../context/ToastContext';
import { AstroEngineSettingsCard } from './AstroEngineSettingsCard';
import {
  ACCENT_PALETTES,
  clearStorageKeys,
  downloadTextFile,
  getLocalStorageBreakdown,
  triggerHaptic, getPreferredScrollBehavior } from '../../lib/uxEnhancements';

export type SettingsTabId = 'general' | 'homepage' | 'alerts' | 'data-pwa';

interface SettingsWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  languageMode: AppLanguageMode;
  onOpenShareStudio: () => void;
  initialSubTab?: SettingsTabId;
  onChangeSubTab?: (tab: SettingsTabId) => void;
  onOpenUpgrades?: () => void;
  onOpenShortcuts?: () => void;
  unverified?: UnverifiedExtras;
  /** सेटिंग के पहले पन्ने से सीधे पॉपअप खोलना */
  startUnverified?: boolean;
}

const FEATURED_CITY_IDS = ['varanasi', 'delhi', 'mumbai', 'ujjain', 'jaipur', 'bengaluru'];

const CACHE_LABELS_EN: Record<(typeof ALL_CACHE_NAMESPACES)[number], string> = {
  panchang_wisdom: 'Panchang Wisdom & Guidance',
  vedic_insight: 'Tithi & Nakshatra Insights',
  vedic_mantra: 'Daily Vedic Mantras',
  astronomy_fact: 'Surya Siddhanta Facts',
  kundali_reading: 'Detailed Kundali Readings',
};

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const SettingsWorkspace: React.FC<SettingsWorkspaceProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
  selectedCity,
  onSelectCity,
  languageMode,
  onOpenShareStudio,
  initialSubTab,
  onChangeSubTab,
  onOpenUpgrades,
  onOpenShortcuts,
  unverified,
  startUnverified = false,
}) => {
  const [unverifiedOpen, setUnverifiedOpen] = useState(startUnverified);
  const isEn = languageMode === 'en';
  const { showToast } = useToast();
  const {
    settings,
    setMode,
    setOnlineManualOnly,
    themeMode,
    setThemeMode,
    setLanguageMode,
    textScale,
    setTextScale,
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
    setAccentPalette,
    autoTheme,
    setAutoTheme,
    uiDensity,
    setUiDensity,
    readingComfort,
    setReadingComfort,
    hapticsEnabled,
    toggleHapticsEnabled,
    showShortcutHints,
    toggleShowShortcutHints,
    homepageConfig,
    toggleHomepageBlock,
    moveHomepageBlockByStep,
    setAllHomepageBlocks,
    applyHomepagePreset,
    resetHomepageConfig,
    cacheStats,
    refreshCacheStats,
    clearCache,
    astroEngineStatus,
  } = useAppSettings();

  const { astrologyPrefs, updateAstrologyPrefs, resetAstrologyPrefs } = useUserProfile();
  const {
    user: cloudUser,
    authReady,
    isSignedIn: isCloudSignedIn,
    isOnlineNetwork,
    syncStatus,
    lastSyncedAt,
    syncSummary,
    syncScheduleMode,
    setSyncScheduleMode,
    errorMessage: cloudError,
    quotaUpgradeUrl,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
    pushLocalToCloud,
    pullCloudToLocal,
  } = useCloudSync();

  const [activeSubTab, setActiveSubTabState] = useState<SettingsTabId>(
    initialSubTab ?? 'general'
  );

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTabState(initialSubTab);
    }
  }, [initialSubTab]);

  const setActiveSubTab = (tab: SettingsTabId) => {
    setActiveSubTabState(tab);
    onChangeSubTab?.(tab);
  };

  // Notifications state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const [browserPerm, setBrowserPerm] = useState<BrowserPermissionState>(() =>
    getBrowserPermissionState()
  );
  const [testAlertBanner, setTestAlertBanner] = useState<DeliveryResult | null>(null);

  // Backup / Restore / Reset state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<SuryaBackupPayload | null>(null);
  const [dataFeedback, setDataFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const layoutImportInputRef = useRef<HTMLInputElement | null>(null);
  const [storageRefreshTick, setStorageRefreshTick] = useState(0);
  const [confirmClearCatId, setConfirmClearCatId] = useState<string | null>(null);

  const storageBreakdown = useMemo(
    () => getLocalStorageBreakdown(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSubTab, dataFeedback, storageRefreshTick]
  );

  const filteredCityGroups = useMemo(() => {
    const q = citySearchQuery.trim().toLowerCase();
    const list = q
      ? INDIAN_CITIES.filter(
          (c) =>
            c.nameHi.toLowerCase().includes(q) ||
            (c.nameEn ?? '').toLowerCase().includes(q) ||
            c.stateHi.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
        )
      : INDIAN_CITIES;
    return {
      total: list.length,
      india: list.filter((c) => c.region !== 'global'),
      global: list.filter((c) => c.region === 'global'),
    };
  }, [citySearchQuery]);

  const handleExportHomepageLayoutJson = () => {
    const enabledIds = homepageConfig.filter((b) => b.enabled).map((b) => b.id);
    const payload = JSON.stringify({ version: 1, enabledBlockIds: enabledIds }, null, 2);
    downloadTextFile('astropi-homepage-layout.json', payload, 'application/json;charset=utf-8');
    triggerHaptic('success');
    showToast(
      isEn ? 'Homepage layout JSON exported!' : 'होमपेज लेआउट JSON डाउनलोड हुआ!',
      'success'
    );
  };

  const handleImportHomepageLayoutJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast(
        isEn ? 'Layout file is too large (max 5 MB).' : 'लेआउट फ़ाइल बहुत बड़ी है (अधिकतम 5 MB)।',
        'error'
      );
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      showToast(
        isEn ? 'Failed to read layout file.' : 'लेआउट फ़ाइल पढ़ने में त्रुटि आई।',
        'error'
      );
    };
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as {
          enabledBlockIds?: unknown;
        };
        if (!Array.isArray(parsed.enabledBlockIds)) {
          throw new Error('Invalid layout');
        }
        const validIds = parsed.enabledBlockIds.filter(
          (id): id is keyof typeof HOMEPAGE_BLOCK_MAP =>
            typeof id === 'string' && id in HOMEPAGE_BLOCK_MAP
        );
        if (validIds.length === 0) {
          throw new Error('No valid blocks');
        }
        applyHomepagePreset(validIds);
        triggerHaptic('success');
        showToast(
          isEn
            ? `Imported homepage layout (${validIds.length} widgets)`
            : `होमपेज लेआउट आयात हुआ (${validIds.length} विजेट)`,
          'success'
        );
      } catch {
        showToast(
          isEn ? 'Invalid homepage layout JSON file.' : 'अमान्य होमपेज लेआउट JSON फ़ाइल।',
          'error'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetVisualPreferences = () => {
    setAccentPalette('classic');
    setAutoTheme(true);
    setUiDensity('comfortable');
    setReadingComfort('standard');
    setTextScale('100');
    if (highContrast) toggleHighContrast();
    if (zenReading) toggleZenReading();
    if (reducedMotion) toggleReducedMotion();
    triggerHaptic('medium');
    showToast(
      isEn ? 'Visual & reading preferences reset to defaults' : 'दृश्य व पठन प्राथमिकताएँ डिफ़ॉल्ट पर बहाल हुईं',
      'info'
    );
  };

  const localBackupSummary = useMemo(
    () => getBackupSummaryCounts(buildBackupPayloadFromLocal()),
    // Re-read counts whenever dataFeedback or subtab changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeSubTab, dataFeedback]
  );

  const enabledBlocksCount = useMemo(
    () => homepageConfig.filter((b) => b.enabled).length,
    [homepageConfig]
  );

  const featuredCities = useMemo(
    () =>
      FEATURED_CITY_IDS.map((id) => INDIAN_CITIES.find((c) => c.id === id)).filter(
        (c): c is CityLocation => Boolean(c)
      ),
    []
  );

  const updateNotif = (patch: Partial<NotificationPreferences>) => {
    const next = { ...notifPrefs, ...patch };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  };

  const handleRequestPermission = async () => {
    const res = await requestBrowserNotificationPermission();
    setBrowserPerm(res);
  };

  const handleSendTestAlert = async (kind: 'morning' | 'abhijit' | 'rahu') => {
    const payload =
      kind === 'abhijit'
        ? buildAbhijitAlertPayload(panchang)
        : kind === 'rahu'
          ? buildRahuKaalAlertPayload(panchang)
          : buildMorningSummaryPayload(panchang, notifPrefs);
    const result = await deliverPanchangNotification(payload);
    setTestAlertBanner(result);
  };

  const handleDownloadBackup = () => {
    try {
      const data = downloadBackupJsonFile();
      const counts = getBackupSummaryCounts(data);
      setDataFeedback({
        tone: 'ok',
        text: isEn
          ? `Backup JSON exported (${counts.profilesCount} profiles, ${counts.journalCount} journal entries, ${counts.bhaktiFavoritesCount} bookmarks).`
          : `बैकअप JSON डाउनलोड हो गया (${counts.profilesCount} कुंडली प्रोफ़ाइल, ${counts.journalCount} जर्नल प्रविष्टियाँ, ${counts.bhaktiFavoritesCount} भक्ति बुकमार्क)।`,
      });
    } catch {
      setDataFeedback({
        tone: 'err',
        text: isEn ? 'Failed to export backup JSON.' : 'बैकअप फ़ाइल तैयार करने में त्रुटि आई।',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setPendingRestore(null);
      setDataFeedback({
        tone: 'err',
        text: isEn
          ? 'Backup file exceeds the 5 MB safety limit.'
          : 'बैकअप फ़ाइल 5 MB की सुरक्षा सीमा से बड़ी है।',
      });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setPendingRestore(null);
      setDataFeedback({
        tone: 'err',
        text: isEn ? 'Could not read the selected backup file.' : 'चुनी गई बैकअप फ़ाइल पढ़ी नहीं जा सकी।',
      });
    };
    reader.onload = () => {
      try {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseAndValidateBackupJson(raw);
        setPendingRestore(parsed);
        setDataFeedback(null);
      } catch (err) {
        setPendingRestore(null);
        setDataFeedback({
          tone: 'err',
          text:
            err instanceof Error
              ? err.message
              : isEn
                ? 'Invalid backup JSON file.'
                : 'अमान्य बैकअप JSON फ़ाइल।',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyRestore = () => {
    if (!pendingRestore) return;
    applyBackupPayloadToLocal(pendingRestore);
    setPendingRestore(null);
    refreshCacheStats();
    setDataFeedback({
      tone: 'ok',
      text: isEn
        ? 'Backup restored into local storage. Reloading to apply all profiles & settings...'
        : 'बैकअप सफलतापूर्वक पुनर्स्थापित हो गया। सभी प्रोफ़ाइल व सेटिंग्स लागू करने हेतु पृष्ठ रीलोड हो रहा है...',
    });
    window.setTimeout(() => {
      window.location.reload();
    }, 900);
  };

  const handleResetLocalData = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
          key &&
          (key.startsWith('surya_panchang_') ||
            key.startsWith('surya_offline_cache_') ||
            key.startsWith('astropi_') ||
            key.startsWith('ui.'))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    setConfirmResetStep(false);
    setDataFeedback({
      tone: 'ok',
      text: isEn
        ? 'All local AstroPI data cleared. Reloading clean state...'
        : 'सभी स्थानीय AstroPI डेटा साफ़ कर दिए गए। नया सत्र प्रारंभ हो रहा है...',
    });
    window.setTimeout(() => {
      window.location.reload();
    }, 900);
  };

  const SUB_TABS: { id: SettingsTabId; icon: string; hi: string; en: string }[] = [
    { id: 'general', icon: 'tune', hi: 'सामान्य व ज्योतिष', en: 'General & Astro' },
    { id: 'homepage', icon: 'dashboard_customize', hi: 'होमपेज बिल्डर', en: 'Homepage Builder' },
    { id: 'alerts', icon: 'notifications_active', hi: 'मुहूर्त अलर्ट', en: 'Muhurat Alerts' },
    { id: 'data-pwa', icon: 'database', hi: 'स्थानीय डेटाबेस, बैकअप व PWA', en: 'Local Database, Backup & PWA' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Workspace Header */}
      <section className="rounded-2xl border border-rose-200/80 dark:border-amber-500/30 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/85 dark:from-indigo-950/45 dark:via-dark-surface-container-low dark:to-amber-950/25 p-5 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 text-xs font-bold text-light-primary dark:text-dark-primary">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">verified_user</span>
            {isEn
              ? 'Local-First Configuration · Privacy-Preserving PWA'
              : 'स्थानीय-प्रथम सेटिंग्स · पूर्ण गोपनीयता व ऑफ़लाइन PWA'}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-light-on-surface dark:text-dark-on-surface mt-2">
            {isEn ? 'Settings & Utilities' : 'सेटिंग्स एवं उपयोगिताएँ'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {onOpenUpgrades && (
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl border border-light-primary/40 dark:border-dark-primary/50 bg-white/90 dark:bg-dark-surface-container text-light-primary dark:text-dark-primary text-xs font-bold hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>{isEn ? '1,000 Upgrades (Alt+U)' : '१,००० उन्नयन (Alt+U)'}</span>
            </button>
          )}
          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white/90 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-bold hover:border-light-primary whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                keyboard
              </span>
              <span>{isEn ? 'Shortcuts (?)' : 'शॉर्टकट्स (?)'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShareStudio}
            className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-gradient-to-r from-[#C81E3A] via-[#EA580C] to-[#F59E0B] text-white text-xs font-bold hover:brightness-110 shadow-sm shadow-orange-600/25 whitespace-nowrap cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_awesome_mosaic
            </span>
            <span>{isEn ? 'Share Card Studio' : 'शेयर कार्ड स्टूडियो'}</span>
          </button>
        </div>
      </section>

      {/* जिन फीचर्स की किताब नहीं मिली: सिर्फ़ यहीं, पॉपअप में */}
      {unverified && (<button
        type="button"
        data-unverified-open
        onClick={() => setUnverifiedOpen(true)}
        className="w-full flex items-center justify-between gap-3 rounded-xl border border-amber-400/70 dark:border-amber-600/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-left hover:bg-amber-100/70 dark:hover:bg-amber-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
      >
        <span className="flex flex-col gap-0.5 min-w-0">
          <span className="text-base font-bold text-amber-950 dark:text-amber-100">
            {isEn ? 'Unverified features' : 'अनवेरिफ़ाइड फीचर्स'} ({HIDDEN_FEATURES.length})
          </span>
          <span className="text-sm text-amber-900 dark:text-amber-200">
            {isEn ? 'No book was found for these, so they are shown only here.' : 'इनकी किताब नहीं मिली, इसलिए ये सिर्फ़ यहाँ दिखते हैं।'}
          </span>
        </span>
        <span className="material-symbols-outlined shrink-0 text-amber-900 dark:text-amber-200" aria-hidden="true">chevron_right</span>
      </button>)}
      {unverified && unverifiedOpen && (
        <UnverifiedFeaturesDialog
          {...unverified}
          panchang={panchang}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          languageMode={languageMode}
          onClose={() => setUnverifiedOpen(false)}
        />
      )}

      {/* Sub-navigation Tabs */}
      <MotionSubTabBar
        layoutId="settings-subtabs"
        ariaLabel="Settings Sections"
        accent="amber"
        activeId={activeSubTab}
        onSelect={setActiveSubTab}
        items={SUB_TABS.map((tab) => ({
          id: tab.id,
          label: isEn ? tab.en : tab.hi,
          icon: tab.icon,
        }))}
      />

      {/* TAB 1: GENERAL & ASTRO */}
      {activeSubTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Language & Theme */}
          <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-5">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Language & Script' : 'भाषा एवं लिपि चयन'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'Switch instantly between pure Devanagari Hindi, Hinglish, and English.'
                  : 'शुद्ध देवनागरी हिन्दी, Hinglish और English के बीच तुरंत स्विच करें।'}
              </p>
              <div className="grid grid-cols-3 gap-2 mt-3">
                {(['hi', 'hinglish', 'en'] as AppLanguageMode[]).map((lang) => {
                  const meta = LANGUAGE_MODE_META[lang];
                  const active = languageMode === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguageMode(lang)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <div className="text-sm font-semibold">{meta.nativeLabel}</div>
                      <div className="text-[11px] opacity-80 mt-0.5">{meta.shortBadge}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Appearance Theme' : 'दृश्य थीम (Light / Dark)'}
              </h2>
              <div className="grid grid-cols-2 gap-2.5 mt-3">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                    themeMode === 'light'
                      ? 'border-light-primary dark:border-dark-primary bg-gradient-to-r from-rose-50 to-amber-50 dark:from-dark-primary/15 dark:to-dark-secondary/10 shadow-xs'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary/40'
                  } motion-reduce:transition-none`}
                >
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C81E3A] to-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">light_mode</span>
                  </span>
                  <div>
                    <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Surya Utsav (Light)' : 'सूर्य उत्सव (Light)'}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Vibrant Warm Radiance' : 'उज्ज्वल व जीवंत रंग'}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                    themeMode === 'dark'
                      ? 'border-light-primary dark:border-dark-primary bg-indigo-950/20 dark:bg-indigo-950/60 shadow-xs'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-dark-primary/40'
                  } motion-reduce:transition-none`}
                >
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#141831] to-[#312E81] text-[#FFB703] border border-indigo-500/40 flex items-center justify-center shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">dark_mode</span>
                  </span>
                  <div>
                    <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Nakshatra Deep (Dark)' : 'नक्षत्र दीप (Dark)'}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Starlit Cosmic Indigo' : 'जगमगाती नील रात्रि'}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Text Size (A− A A+)' : 'टेक्स्ट आकार (A− A A+)'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn ? 'Adjust reading size for enhanced clarity (persisted in ui.textScale).' : 'बड़ी उम्र या स्पष्टता के लिए पाठ का आकार बढ़ाएँ।'}
              </p>
              <div className="grid grid-cols-3 gap-2 mt-3">
                {(
                  [
                    { id: '100', label: 'A− सामान्य', desc: '100%' },
                    { id: '112.5', label: 'A बड़ा', desc: '112.5%' },
                    { id: '125', label: 'A+ अति बड़ा', desc: '125%' },
                  ] as const
                ).map((opt) => {
                  const active = textScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTextScale(opt.id)}
                      className={`p-3 rounded-lg border text-center transition-colors ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-bold'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-medium'
                      }`}
                    >
                      <div className="text-sm">{opt.label}</div>
                      <div className="text-[11px] opacity-75 mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </article>

          {/* Date, Time & Default City */}
          <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Active Date & Default City' : 'तिथि एवं मुख्य नगर (स्थान)'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'All Sunrise, Sunset, Hora and Muhurat times use these coordinates.'
                  : 'सूर्योदय, सूर्यास्त, होरा और मुहूर्त इन्हीं अक्षांश-देशांतर पर आधारित होते हैं।'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label={isEn ? 'Select Date' : 'दिनांक चुनें'}
                value={toInputDateValue(selectedDate)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m, d] = e.target.value.split('-').map(Number);
                  if (y && m && d) onSelectDate(new Date(y, m - 1, d, 12, 0, 0));
                }}
                className="flex-1 min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
              <button
                type="button"
                onClick={() => onSelectDate(new Date())}
                className="px-3.5 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold"
              >
                {isEn ? 'Reset to Today' : 'आज की तिथि'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="settings-city-select"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {isEn
                    ? `Cities Directory (${filteredCityGroups.total} matches)`
                    : `नगर निर्देशिका (${filteredCityGroups.total} नगर)`}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const kashi = INDIAN_CITIES.find((c) => c.id === 'varanasi');
                    if (kashi) onSelectCity(kashi);
                    setCitySearchQuery('');
                  }}
                  className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                >
                  {isEn ? 'Reset to Varanasi' : 'वाराणसी (डिफ़ॉल्ट)'}
                </button>
              </div>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none" aria-hidden="true">
                  search
                </span>
                <input
                  type="text"
                  value={citySearchQuery}
                  onChange={(e) => setCitySearchQuery(e.target.value)}
                  placeholder={isEn ? 'Search Indian or global city...' : 'भारत या विश्व का नगर खोजें...'}
                  aria-label={isEn ? 'Filter cities' : 'नगर खोजें'}
                  className="w-full h-9 pl-8 pr-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                />
                {citySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCitySearchQuery('')}
                    aria-label={isEn ? 'Clear city search' : 'खोज हटाएँ'}
                    className="absolute right-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                  </button>
                )}
              </div>
              <select
                id="settings-city-select"
                value={selectedCity.id}
                onChange={(e) => {
                  const found = INDIAN_CITIES.find((c) => c.id === e.target.value);
                  if (found) onSelectCity(found);
                }}
                className="min-h-[42px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface"
              >
                {filteredCityGroups.india.length > 0 && (
                  <optgroup label={isEn ? 'India & Sacred Cities' : 'भारत एवं तीर्थ नगर'}>
                    {filteredCityGroups.india.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn
                          ? `${c.nameEn} (${c.lat.toFixed(2)}°N, ${c.lon.toFixed(2)}°E)`
                          : `${c.nameHi} · ${c.nameEn} (${c.stateHi})`}
                      </option>
                    ))}
                  </optgroup>
                )}
                {filteredCityGroups.global.length > 0 && (
                  <optgroup label={isEn ? 'Global & NRI Cities' : 'वैश्विक एवं प्रवासी नगर'}>
                    {filteredCityGroups.global.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn
                          ? `${c.nameEn} (UTC${c.tzOffset >= 0 ? '+' : ''}${c.tzOffset})`
                          : `${c.nameHi} · ${c.nameEn} (${c.stateHi})`}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {featuredCities.map((c) => {
                const active = c.id === selectedCity.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCity(c)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    {isEn ? c.nameEn : c.nameHi}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                {selectedCity.lat.toFixed(3)}°N, {selectedCity.lon.toFixed(3)}°E
              </span>
              <span>
                {isEn ? 'Sunrise' : 'सूर्योदय'} {formatTimeShortHi(panchang.sunriseMinutes)} ·{' '}
                {isEn ? 'Sunset' : 'सूर्यास्त'} {formatTimeShortHi(panchang.sunsetMinutes)}
              </span>
            </div>
          </article>

          {/* Appearance, Accent Palette, Density & Accessibility Comfort Studio */}
          <article className="lg:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Appearance, Accent Palette & Reading Comfort Studio'
                    : 'रंग पैलेट, घनत्व एवं पठन आराम स्टूडियो'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn
                    ? 'Personalize WCAG-AA accent palettes, interface spacing, Devanagari line comfort, haptics, and accessibility preferences.'
                    : 'रंग पैलेट, स्पेसिंग, देवनागरी पठन आराम, हैप्टिक स्पर्श और सुगम्यता सेटिंग्स अपनी सुविधा अनुसार चुनें।'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetVisualPreferences}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:border-light-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                {isEn ? 'Reset Visuals' : 'दृश्य रीसेट करें'}
              </button>
            </div>

            <AutoThemeOption />

            {/* 4 Accent Palettes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ACCENT_PALETTES.map((p) => {
                const active = !autoTheme && accentPalette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setAccentPalette(p.id);
                      triggerHaptic('light');
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors flex items-center gap-3 ${
                      active
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: themeMode === 'dark' ? p.swatchDark : p.swatchLight }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {isEn ? p.labelEn : p.labelHi}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {isEn ? p.descEn : p.descHi}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* UI Density + Reading Comfort */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Interface Density' : 'इंटरफ़ेस घनत्व'}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'compact', en: 'Compact', hi: 'संक्षिप्त' },
                      { id: 'comfortable', en: 'Comfortable', hi: 'संतुलित' },
                      { id: 'spacious', en: 'Spacious', hi: 'विस्तृत' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setUiDensity(d.id)}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        uiDensity === d.id
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      {isEn ? d.en : d.hi}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Reading Comfort & Line Rhythm' : 'पठन आराम व पंक्ति दूरी'}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'standard', en: 'Standard', hi: 'सामान्य' },
                      { id: 'relaxed', en: 'Relaxed', hi: 'सहज' },
                      { id: 'dyslexia', en: 'Extra Clear', hi: 'अति स्पष्ट' },
                    ] as const
                  ).map((rc) => (
                    <button
                      key={rc.id}
                      type="button"
                      onClick={() => setReadingComfort(rc.id)}
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        readingComfort === rc.id
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      {isEn ? rc.en : rc.hi}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Accessibility & Comfort Quick Toggles Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {(
                [
                  {
                    labelEn: 'High Contrast Mode',
                    labelHi: 'उच्च कंट्रास्ट मोड',
                    checked: highContrast,
                    onToggle: toggleHighContrast,
                  },
                  {
                    labelEn: 'Zen Focus Width',
                    labelHi: 'एकाग्र पठन चौड़ाई (Zen)',
                    checked: zenReading,
                    onToggle: toggleZenReading,
                  },
                  {
                    labelEn: 'Reduced Motion',
                    labelHi: 'न्यूनतम एनीमेशन',
                    checked: reducedMotion,
                    onToggle: toggleReducedMotion,
                  },
                  {
                    labelEn: 'Devanagari Numerals (०-९)',
                    labelHi: 'देवनागरी अंक (०-९)',
                    checked: numeralStyle === 'devanagari',
                    onToggle: toggleNumeralStyle,
                  },
                  {
                    labelEn: 'Plain-Spoken Layman Style',
                    labelHi: 'सरल बोलचाल व्याख्या',
                    checked: narrationStyle === 'layman',
                    onToggle: toggleNarrationStyle,
                  },
                  {
                    labelEn: 'Tactile Haptics',
                    labelHi: 'स्पर्श वाइब्रेशन (Haptics)',
                    checked: hapticsEnabled,
                    onToggle: toggleHapticsEnabled,
                  },
                  {
                    labelEn: 'Keyboard Shortcut Hints',
                    labelHi: 'कीबोर्ड शॉर्टकट संकेत',
                    checked: showShortcutHints,
                    onToggle: toggleShowShortcutHints,
                  },
                ] as const
              ).map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container cursor-pointer"
                >
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? item.labelEn : item.labelHi}
                  </span>
                  <input aria-label="Toggle option in Settings Workspace"
                    type="checkbox"
                    checked={item.checked}
                    onChange={item.onToggle}
                    className="w-4 h-4 accent-light-primary dark:accent-dark-primary shrink-0"
                  />
                </label>
              ))}
            </div>
          </article>

          {/* Astro Engine Selection (Low Size vs. Downloadable High Size Offline WASM) */}
          <AstroEngineSettingsCard languageMode={languageMode} />

          {/* Kundali & Astrology Preferences */}
          <article className="lg:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Kundali & Jyotish Module Preferences' : 'कुंडली एवं ज्योतिष गणना प्राथमिकताएँ'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Control classical analytical modules and remedy prioritization across your Birth Chart workspace.'
                    : 'अपनी जन्म कुंडली में लाल किताब, अष्टकवर्ग, और उपाय प्राथमिकता नियंत्रित करें।'}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAstrologyPrefs}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                {isEn ? 'Reset Astro Prefs' : 'डिफ़ॉल्ट करें'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(
                [
                  {
                    key: 'showLalKitabInKundali',
                    hi: 'कुंडली में लाल किताब विश्लेषण व ऋण दिखाएँ',
                    en: 'Show Lal Kitab House & Debt Analysis in Kundali',
                  },
                  {
                    key: 'showAshtakavargaDetailedReport',
                    hi: 'विस्तृत सर्वाष्टकवर्ग (SAV) बिंदु तालिका दिखाएँ',
                    en: 'Show Detailed Sarvashtakavarga (SAV) Matrix',
                  },
                  {
                    key: 'showEasternAstrology',
                    hi: 'पूर्वी पंचांग व नक्षत्र तत्व तुलना शामिल करें',
                    en: 'Include Eastern / Lunar Element Correspondences',
                  },
                  {
                    key: 'showHomeRemediesChecklist',
                    hi: 'दैनिक शांति व ग्रह उपाय चेकलिस्ट दिखाएँ',
                    en: 'Enable Interactive Graha Remedy Checklist',
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer"
                >
                  <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? item.en : item.hi}
                  </span>
                  <input aria-label="Toggle option in Settings Workspace"
                    type="checkbox"
                    checked={astrologyPrefs[item.key]}
                    onChange={(e) =>
                      updateAstrologyPrefs({ [item.key]: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#6E091C] shrink-0"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Remedy Sorting Strategy' : 'उपाय क्रम प्राथमिकता'}
              </span>
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'weak-first', hi: 'कमज़ोर ग्रह पहले', en: 'Weakest Planets First' },
                    { id: 'all', hi: 'सभी ग्रह क्रमानुसार', en: 'All Planets in Order' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAstrologyPrefs({ remedyFocusMode: opt.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      astrologyPrefs.remedyFocusMode === opt.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? opt.en : opt.hi}
                  </button>
                ))}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: HOMEPAGE BUILDER */}
      {activeSubTab === 'homepage' && (
        <section className="flex flex-col gap-5">
          {/* Role Presets & Bulk Actions */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Home Dashboard Builder' : 'होमपेज विजेट बिल्डर'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `Toggle and reorder widgets on your Home Dashboard (${enabledBlocksCount} / ${homepageConfig.length} active). Persisted automatically in localStorage.`
                    : `होम डैशबोर्ड पर दिखने वाले खंड चुनें व क्रम बदलें (${enabledBlocksCount} / ${homepageConfig.length} सक्रिय)। सभी बदलाव स्वतः स्थानीय रूप से सहेजे जाते हैं।`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input aria-label="Input in Settings Workspace"
                  ref={layoutImportInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportHomepageLayoutJson}
                  className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/50 dark:focus-visible:ring-dark-primary/50"
                />
                <button
                  type="button"
                  onClick={handleExportHomepageLayoutJson}
                  className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Export Layout JSON' : 'लेआउट निर्यात'}
                </button>
                <button
                  type="button"
                  onClick={() => layoutImportInputRef.current?.click()}
                  className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
                >
                  {isEn ? 'Import Layout' : 'लेआउट आयात'}
                </button>
                <button
                  type="button"
                  onClick={() => setAllHomepageBlocks(true)}
                  className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                >
                  {isEn ? 'Enable All' : 'सभी चालू करें'}
                </button>
                <button
                  type="button"
                  onClick={resetHomepageConfig}
                  className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Reset Default' : 'डिफ़ॉल्ट क्रम'}
                </button>
              </div>
            </div>

            {/* Curated Role Presets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {HOMEPAGE_ROLE_PRESETS.map((preset) => {
                const enabledSet = new Set(homepageConfig.filter((b) => b.enabled).map((b) => b.id));
                const isPresetActive =
                  preset.blockIds.length === enabledSet.size &&
                  preset.blockIds.every((id) => enabledSet.has(id));
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyHomepagePreset(preset.blockIds)}
                    className={`p-3.5 rounded-lg border text-left transition-colors flex flex-col gap-1 ${
                      isPresetActive
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {preset.labelHi}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary">
                        {preset.blockIds.length} {isEn ? 'blocks' : 'खंड'}
                      </span>
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {preset.subtitleHi}
                    </p>
                  </button>
                );
              })}
            </div>
          </article>

          {/* Ordered 15-Widget List */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
            <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {homepageConfig.map((item, idx) => {
                const meta = HOMEPAGE_BLOCK_MAP[item.id];
                if (!meta) return null;
                return (
                  <div
                    key={item.id}
                    className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                      item.enabled
                        ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                        : 'bg-light-surface-container-low/60 dark:bg-dark-surface-container/40 opacity-75'
                    }`}
                  >
                    <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer">
                      <input aria-label="Toggle option in Settings Workspace"
                        type="checkbox"
                        checked={item.enabled}
                        onChange={() => toggleHomepageBlock(item.id)}
                        className="mt-1 w-4 h-4 accent-[#6E091C] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {isEn ? meta.subtitleEn : meta.titleHi}
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            · {isEn ? meta.titleHi : meta.categoryHi}
                          </span>
                        </div>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
                          {meta.descriptionHi}
                        </p>
                      </div>
                    </label>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] font-mono tabular-nums text-light-outline dark:text-dark-outline mr-1.5">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveHomepageBlockByStep(item.id, -1)}
                        aria-label={isEn ? 'Move up' : 'ऊपर ले जाएँ'}
                        className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_upward</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === homepageConfig.length - 1}
                        onClick={() => moveHomepageBlockByStep(item.id, 1)}
                        aria-label={isEn ? 'Move down' : 'नीचे ले जाएँ'}
                        className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_downward</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>
      )}

      {/* TAB 3: MUHURAT & ASTRO ALERTS */}
      {activeSubTab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Muhurat, Rahu Kaal & Transit Alerts' : 'मुहूर्त, राहुकाल व गोचर सूचनाएँ'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Browser permission status:'
                    : 'ब्राउज़र सूचना अनुमति:'}{' '}
                  <strong className="font-mono tabular-nums">{browserPerm}</strong>
                </p>
              </div>
              {browserPerm !== 'granted' && browserPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleRequestPermission}
                  className="px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Enable Browser Alerts' : 'अनुमति सक्रिय करें'}
                </button>
              )}
            </div>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-light-primary/35 dark:border-dark-primary/35 bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Activate Daily Panchang & Muhurat Alerts' : 'दैनिक पंचांग एवं मुहूर्त अलर्ट चालू करें'}
                </div>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Works natively when granted and falls back cleanly to in-app notices.'
                    : 'अनुमति मिलने पर पुश सूचना एवं अन्यथा इन-ऐप सूचना दिखाता है।'}
                </div>
              </div>
              <input aria-label="Toggle option in Settings Workspace"
                type="checkbox"
                checked={notifPrefs.enabled}
                onChange={(e) => updateNotif({ enabled: e.target.checked })}
                className="w-5 h-5 accent-[#6E091C]"
              />
            </label>

            {/* Morning Schedule */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Morning Summary Schedule' : 'प्रातःकालीन पंचांग सारांश समय'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'sunrise', hi: 'सूर्योदय पर', en: 'At Sunrise' },
                    { id: 'brahma', hi: 'ब्रह्म मुहूर्त', en: 'Brahma Muhurat' },
                    { id: 'custom', hi: 'कस्टम समय', en: 'Custom Time' },
                  ] as { id: MorningScheduleMode; hi: string; en: string }[]
                ).map((modeOpt) => (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() => updateNotif({ morningMode: modeOpt.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      notifPrefs.morningMode === modeOpt.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? modeOpt.en : modeOpt.hi}
                  </button>
                ))}
                {notifPrefs.morningMode === 'custom' && (
                  <input aria-label="Select time"
                    type="time"
                    value={notifPrefs.customTime}
                    onChange={(e) => updateNotif({ customTime: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
                  />
                )}
              </div>
            </div>

            {/* Individual Alert Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  { key: 'includePanchangSummary', hi: 'प्रातः पंचांग सारांश', en: 'Morning Panchang Summary' },
                  { key: 'includeAbhijitAlert', hi: 'अभिजित मुहूर्त स्मरण', en: 'Abhijit Muhurat Reminder' },
                  { key: 'includeRahuKaalAlert', hi: 'राहुकाल सावधानी अलर्ट', en: 'Rahu Kaal Caution Alert' },
                  { key: 'includeFestivalAlert', hi: 'एकादशी व प्रमुख पर्व', en: 'Ekadashi & Vedic Festivals' },
                  { key: 'includeGocharAlerts', hi: 'ग्रह गोचर परिवर्तन', en: 'Planetary Gochar Shifts' },
                  { key: 'includeDashaAlerts', hi: 'विंशोत्तरी दशा संधि', en: 'Vimshottari Dasha Shifts' },
                ] as const
              ).map((row) => (
                <label
                  key={row.key}
                  className="flex items-center justify-between gap-2 p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer"
                >
                  <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? row.en : row.hi}
                  </span>
                  <input aria-label="Toggle option in Settings Workspace"
                    type="checkbox"
                    checked={notifPrefs[row.key]}
                    onChange={(e) => updateNotif({ [row.key]: e.target.checked })}
                    className="w-4 h-4 accent-[#6E091C]"
                  />
                </label>
              ))}
            </div>

            {/* Lead Days */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Transit / Dasha Lead Notice' : 'गोचर / दशा पूर्व-सूचना अंतराल'}
              </span>
              <div className="flex items-center gap-1.5">
                {([1, 3, 7, 15] as AstroLeadDays[]).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => updateNotif({ astroLeadDays: days })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums ${
                      notifPrefs.astroLeadDays === days
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
            </div>
          </article>

          {/* Live Test Alert Panel */}
          <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Preview & Test Alerts' : 'अलर्ट प्रीव्यू व परीक्षण'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'Trigger a live preview using today’s computed Panchang timings.'
                  : 'आज की गणना पर आधारित वास्तविक पंचांग अलर्ट का तुरंत परीक्षण करें।'}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleSendTestAlert('morning')}
                className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-left text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary flex items-center justify-between transition-colors"
              >
                <span>{isEn ? 'Test Morning Panchang Summary' : 'प्रातः पंचांग सारांश परीक्षण'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">send</span>
              </button>
              <button
                type="button"
                onClick={() => handleSendTestAlert('abhijit')}
                className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-left text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary flex items-center justify-between transition-colors"
              >
                <span>{isEn ? 'Test Abhijit Muhurat Alert' : 'अभिजित मुहूर्त अलर्ट परीक्षण'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">send</span>
              </button>
              <button
                type="button"
                onClick={() => handleSendTestAlert('rahu')}
                className="min-h-[40px] px-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-left text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary flex items-center justify-between transition-colors"
              >
                <span>{isEn ? 'Test Rahu Kaal Caution Alert' : 'राहुकाल सावधानी अलर्ट परीक्षण'}</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">send</span>
              </button>
            </div>

            {testAlertBanner && (
              <div className="p-4 rounded-lg border border-light-tertiary/40 dark:border-dark-tertiary/40 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-light-tertiary dark:text-dark-tertiary">
                  <span>{testAlertBanner.payload.categoryHi}</span>
                  <span className="font-mono tabular-nums">{testAlertBanner.payload.sentAtHi}</span>
                </div>
                <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {testAlertBanner.payload.title}
                </div>
                <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {testAlertBanner.payload.body}
                </p>
                <div className="text-[11px] text-light-secondary dark:text-dark-secondary pt-1">
                  {testAlertBanner.noteHi}
                </div>
              </div>
            )}
          </article>
        </div>
      )}

      {/* TAB 4: CLOUD SYNC, BACKUP, CACHE & PWA */}
      {activeSubTab === 'data-pwa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Google Cloud Sync (Firebase Firestore) Card */}
          {CLOUD_LOGIN_ENABLED && (
          <article className="lg:col-span-12 rounded-xl border border-light-primary/35 dark:border-dark-primary/35 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {isCloudSignedIn && cloudUser?.photoURL ? (
                  <img
                    src={cloudUser.photoURL}
                    alt={cloudUser.displayName || 'Google Account'}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-11 h-11 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                  />
                ) : (
                  <span className="w-11 h-11 rounded-full bg-light-primary/12 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {isCloudSignedIn ? 'cloud_done' : 'cloud_sync'}
                    </span>
                  </span>
                )}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-light-secondary dark:text-dark-secondary">
                    {isEn
                      ? 'Firebase Cloud Sync · Local-First Merge'
                      : 'फ़ायरबेस क्लाउड सिंक · स्थानीय-प्रथम मर्ज'}
                  </div>
                  <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isCloudSignedIn
                      ? cloudUser?.displayName || (isEn ? 'Google Account Connected' : 'Google खाता जुड़ा हुआ है')
                      : isEn
                        ? 'Google Sign-In Cloud Sync'
                        : 'Google साइन-इन क्लाउड सिंक'}
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    {isCloudSignedIn
                      ? `${cloudUser?.email ?? ''} · ${
                          lastSyncedAt
                            ? `${isEn ? 'Last synced' : 'अंतिम सिंक'}: ${new Date(lastSyncedAt).toLocaleString(isEn ? 'en-IN' : 'hi-IN')}`
                            : isEn
                              ? 'Ready to sync'
                              : 'सिंक हेतु तैयार'
                        }`
                      : isEn
                        ? 'Optionally sign in with Google to securely sync user profiles, Guna Milan partners, behaviour check-ins, Vedic journals, Sadhana streaks, and Homepage builder settings across devices.'
                        : 'अपनी कुंडली प्रोफ़ाइल, गुण मिलान साथी, व्यवहार चेक-इन, वैदिक जर्नल, साधना स्ट्रीक व होमपेज सेटिंग्स को सभी उपकरणों पर सुरक्षित रूप से सिंक करें।'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isCloudSignedIn ? (
                  <button
                    type="button"
                    disabled={!authReady || syncStatus === 'syncing'}
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      account_circle
                    </span>
                    <span>
                      {syncStatus === 'syncing'
                        ? isEn
                          ? 'Connecting...'
                          : 'जुड़ रहा है...'
                        : isEn
                          ? 'Sign in with Google'
                          : 'Google से साइन-इन करें'}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                      onClick={() => void syncNow()}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold disabled:opacity-50"
                    >
                      <span
                        className={`material-symbols-outlined text-[16px] ${
                          syncStatus === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''
                        }`}
                        aria-hidden="true"
                      >
                        sync
                      </span>
                      <span>
                        {syncStatus === 'syncing'
                          ? isEn
                            ? 'Syncing...'
                            : 'सिंक हो रहा है...'
                          : isEn
                            ? 'Merge & Sync Now'
                            : 'मर्ज व सिंक करें'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutGoogle()}
                      className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-error hover:text-light-error transition-colors"
                    >
                      <span>{isEn ? 'Sign Out' : 'साइन-आउट'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {isCloudSignedIn && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center">
                  {[
                    {
                      val: syncSummary?.profilesCount ?? localBackupSummary.profilesCount,
                      hi: 'कुंडली प्रोफ़ाइल',
                      en: 'Profiles',
                    },
                    {
                      val: syncSummary?.partnersCount ?? 2,
                      hi: 'गुण मिलान साथी',
                      en: 'Partners',
                    },
                    {
                      val: syncSummary?.behaviourCheckInsCount ?? 0,
                      hi: 'व्यवहार चेक-इन',
                      en: 'Check-Ins',
                    },
                    {
                      val: syncSummary?.vedicJournalsCount ?? localBackupSummary.journalCount,
                      hi: 'वैदिक जर्नल',
                      en: 'Journals',
                    },
                    {
                      val: syncSummary?.sadhanaDaysCount ?? 0,
                      hi: 'साधना दिवस',
                      en: 'Sadhana Days',
                    },
                    {
                      val: syncSummary?.hasSettings ? '✓' : '—',
                      hi: 'होमपेज सेटिंग्स',
                      en: 'Homepage',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.en}
                      className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container"
                    >
                      <div className="font-mono text-base font-bold tabular-nums text-light-primary dark:text-dark-primary">
                        {stat.val}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? stat.en : stat.hi}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Cloud Sync Frequency' : 'क्लाउड सिंक आवृत्ति'}
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                      <button
                        type="button"
                        onClick={() => setSyncScheduleMode('manual')}
                        aria-pressed={syncScheduleMode === 'manual'}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          syncScheduleMode === 'manual'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? 'Manual Only' : 'केवल मैनुअल'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSyncScheduleMode('interval_3m')}
                        aria-pressed={syncScheduleMode === 'interval_3m'}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          syncScheduleMode === 'interval_3m'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? 'Every 3 Minutes' : 'हर ३ मिनट'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                      onClick={() => void pushLocalToCloud()}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary disabled:opacity-50 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">cloud_upload</span>
                      <span>{isEn ? 'Push Local → Cloud' : 'स्थानीय → क्लाउड भेजें'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                      onClick={() => void pullCloudToLocal()}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary disabled:opacity-50 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">cloud_download</span>
                      <span>{isEn ? 'Pull Cloud → Local' : 'क्लाउड → स्थानीय लाएँ'}</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {!isOnlineNetwork && (
              <p className="text-xs text-light-secondary dark:text-dark-secondary">
                {isEn
                  ? 'You are currently offline. All edits are saved locally and will merge automatically once internet connectivity returns.'
                  : 'आप अभी ऑफ़लाइन हैं। सभी बदलाव स्थानीय रूप से सहेजे जा रहे हैं और ऑनलाइन आते ही स्वतः मर्ज हो जाएँगे।'}
              </p>
            )}

            {cloudError && (
              <div className="p-3 rounded-lg border border-light-error/35 dark:border-dark-error/35 bg-light-error-container/25 dark:bg-dark-error-container text-xs text-light-error dark:text-dark-error flex flex-col gap-1">
                <span>{cloudError}</span>
                {quotaUpgradeUrl && (
                  <a
                    href={quotaUpgradeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold self-start"
                  >
                    {isEn ? 'Open Firestore Quota & Upgrade Console' : 'Firestore कोटा कंसोल खोलें'}
                  </a>
                )}
              </div>
            )}
          </article>
          )}

          {/* PWA Install Card */}
          <div className="lg:col-span-12">
            <PWAInstallButton languageMode={languageMode} variant="card" />
          </div>

          {/* Local JSON Backup & Restore */}
          <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Local JSON Backup & Restore' : 'स्थानीय JSON बैकअप एवं पुनर्स्थापन'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'All birth profiles, Sadhana streaks, Behaviour journals, Bhakti bookmarks and Homepage settings stay strictly on your device.'
                  : 'आपकी जन्म कुंडलियाँ, साधना रिकॉर्ड, व्यवहार जर्नल, भक्ति बुकमार्क व होमपेज सेटिंग्स पूरी तरह आपके उपकरण पर सुरक्षित हैं।'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-mono text-lg font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {localBackupSummary.profilesCount}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Profiles' : 'प्रोफ़ाइल'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-mono text-lg font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {localBackupSummary.journalCount}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Journals' : 'जर्नल'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="font-mono text-lg font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {localBackupSummary.bhaktiFavoritesCount}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Bookmarks' : 'बुकमार्क'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  download
                </span>
                <span>{isEn ? 'Export Backup JSON' : 'बैकअप JSON डाउनलोड करें'}</span>
              </button>

              <input aria-label="Input in Settings Workspace"
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/50 dark:focus-visible:ring-dark-primary/50"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  upload_file
                </span>
                <span>{isEn ? 'Import Backup JSON' : 'बैकअप फ़ाइल चुनें'}</span>
              </button>
            </div>

            {pendingRestore && (
              <div className="p-3.5 rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Backup File Verified — Ready to Restore' : 'बैकअप फ़ाइल सत्यापित — पुनर्स्थापन हेतु तैयार'}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pendingRestore.deviceLabel} · {new Date(pendingRestore.exportedAt).toLocaleString(isEn ? 'en-IN' : 'hi-IN')} ·{' '}
                  {getBackupSummaryCounts(pendingRestore).profilesCount} {isEn ? 'profiles' : 'प्रोफ़ाइल'}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleApplyRestore}
                    className="px-3.5 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                  >
                    {isEn ? 'Confirm & Restore' : 'पुष्टि करें व पुनर्स्थापित करें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {isEn ? 'Cancel' : 'रद्द करें'}
                  </button>
                </div>
              </div>
            )}

            {dataFeedback && (
              <p
                className={`text-xs font-medium ${
                  dataFeedback.tone === 'ok'
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : 'text-light-error dark:text-dark-error'
                }`}
              >
                {dataFeedback.text}
              </p>
            )}

            {/* 2-Step Safe Local Reset */}
            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
              {!confirmResetStep ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(true)}
                  className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error text-xs font-medium hover:bg-light-error/10 dark:hover:bg-dark-error/10 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    delete_forever
                  </span>
                  <span>{isEn ? 'Reset All Local Data' : 'सभी स्थानीय डेटा रीसेट करें'}</span>
                </button>
              ) : (
                <div className="p-3 rounded-lg border border-light-error/40 dark:border-dark-error/40 bg-light-error-container/30 dark:bg-dark-error-container/20 flex flex-col gap-2">
                  <p className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? 'This will erase all locally saved profiles, journals, bookmarks, and preferences. Export a backup first if needed.'
                      : 'यह सभी स्थानीय प्रोफ़ाइल, जर्नल, बुकमार्क व सेटिंग्स हटा देगा। आवश्यक हो तो पहले बैकअप डाउनलोड कर लें।'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetLocalData}
                      className="px-3.5 py-1.5 rounded-lg bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                    >
                      {isEn ? 'Yes, Reset Everything' : 'हाँ, सब रीसेट करें'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(false)}
                      className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                    >
                      {isEn ? 'Cancel' : 'रद्द करें'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </article>

          {/* Offline Cache & Connection Mode */}
          <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Offline-First Mode & Cache' : 'ऑफ़लाइन-प्रथम मोड व कैश स्थिति'}
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn
                    ? `${cacheStats.totalItems} cached items · ${formatBytesHi(cacheStats.totalBytes)} stored locally`
                    : `${cacheStats.totalItems} सहेजे गए आइटम · ${formatBytesHi(cacheStats.totalBytes)} स्थानीय भंडारण`}
                </p>
              </div>
              <button
                type="button"
                onClick={refreshCacheStats}
                aria-label={isEn ? 'Refresh cache stats' : 'कैश ताज़ा करें'}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
              </button>
            </div>

            {/* Connection Mode Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('offline')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  settings.mode === 'offline'
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                }`}
              >
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Offline-First (Default)' : 'ऑफ़लाइन-प्रथम (डिफ़ॉल्ट)'}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn ? 'Instant local astronomy & cache' : 'त्वरित स्थानीय गणना व कैश'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMode('online')}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  settings.mode === 'online'
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                }`}
              >
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Online Enhanced' : 'ऑनलाइन संवर्धित'}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn ? 'Enables AI Q&A & TTS audio' : 'आचार्य प्रश्न व TTS पाठ सक्रिय'}
                </div>
              </button>
            </div>

            {settings.mode === 'online' && (
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
                <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Manual AI fetch only (never auto-call on mount)' : 'केवल मैन्युअल क्लिक पर AI कॉल करें'}
                </span>
                <input aria-label="Toggle option in Settings Workspace"
                  type="checkbox"
                  checked={settings.onlineManualOnly}
                  onChange={(e) => setOnlineManualOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#6E091C]"
                />
              </label>
            )}

            {/* Cache Namespaces Breakdown */}
            <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border border-light-outline-variant dark:border-dark-outline-variant rounded-lg overflow-hidden">
              {ALL_CACHE_NAMESPACES.map((ns) => {
                const count = cacheStats.byNamespace[ns] ?? 0;
                return (
                  <div
                    key={ns}
                    className="px-3 py-2.5 flex items-center justify-between gap-2 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-xs"
                  >
                    <span className="text-light-on-surface dark:text-dark-on-surface truncate">
                      {isEn ? CACHE_LABELS_EN[ns] : CACHE_NAMESPACE_LABELS_HI[ns]}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {count}
                      </span>
                      {count > 0 && (
                        <button
                          type="button"
                          onClick={() => clearCache(ns)}
                          className="text-[11px] font-medium text-light-primary dark:text-dark-primary hover:underline"
                        >
                          {isEn ? 'Clear' : 'साफ़'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {cacheStats.totalItems > 0 && (
              <button
                type="button"
                onClick={() => clearCache()}
                className="self-start px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
              >
                {isEn ? 'Clear All Offline Cache' : 'संपूर्ण ऑफ़लाइन कैश साफ़ करें'}
              </button>
            )}
            {/* Offline Astro Engine Status Shortcut */}
            <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Offline Astro Calculation Engine' : 'ऑफ़लाइन ज्योतिष गणना इंजन'}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                  {astroEngineStatus.activeTier === 'high'
                    ? isEn
                      ? 'High Size · Swiss Ephemeris WASM (Offline)'
                      : 'उच्च सटीकता · स्विस इफेमेरिस (ऑफ़लाइन)'
                    : astroEngineStatus.isDownloaded
                      ? isEn
                        ? 'Low Size Active · High Size Pack Cached Offline'
                        : 'कम आकार सक्रिय · उच्च सटीकता पैक कैश में उपलब्ध'
                      : isEn
                        ? 'Low Size · NASA VSOP87 (Default)'
                        : 'कम आकार · NASA VSOP87 (डिफ़ॉल्ट)'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab('general');
                  window.setTimeout(() => {
                    document
                      .getElementById('astro-engine-settings')
                      ?.scrollIntoView({ behavior: getPreferredScrollBehavior(), block: 'start' });
                  }, 60);
                }}
                className="px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 whitespace-nowrap transition-colors"
              >
                {isEn ? 'Manage Engine' : 'इंजन प्रबंधन'}
              </button>
            </div>

            {/* Local Storage Usage Breakdown Inspector & Safe Selective Clear */}
            <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Local Storage Usage Inspector' : 'स्थानीय स्टोरेज उपयोग विवरण'}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? `Total used: ${formatBytesHi(storageBreakdown.totalBytes)}`
                      : `कुल उपयोग: ${formatBytesHi(storageBreakdown.totalBytes)}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStorageRefreshTick((t) => t + 1)}
                  className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold hover:border-light-primary transition-colors"
                >
                  {isEn ? 'Refresh' : 'ताज़ा करें'}
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {storageBreakdown.categories.map((cat) => {
                  const pct =
                    storageBreakdown.totalBytes > 0
                      ? Math.max(2, Math.round((cat.bytes / storageBreakdown.totalBytes) * 100))
                      : 0;
                  const isConfirming = confirmClearCatId === cat.id;
                  return (
                    <div
                      key={cat.id}
                      className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-2.5 flex flex-col gap-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                          {isEn ? cat.labelEn : cat.labelHi}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {formatBytesHi(cat.bytes)} ({cat.keys.length})
                          </span>
                          {cat.keys.length > 0 && cat.id !== 'profiles' && (
                            isConfirming ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const removed = clearStorageKeys(cat.keys);
                                    setConfirmClearCatId(null);
                                    setStorageRefreshTick((t) => t + 1);
                                    refreshCacheStats();
                                    showToast(
                                      isEn
                                        ? `Cleared ${removed} keys from ${cat.labelEn}`
                                        : `${cat.labelHi} से ${removed} प्रविष्टियाँ साफ़ हुईं`,
                                      'info'
                                    );
                                  }}
                                  className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold"
                                >
                                  {isEn ? 'Confirm' : 'पुष्टि'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmClearCatId(null)}
                                  className="px-1.5 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[10px]"
                                >
                                  {isEn ? 'Cancel' : 'रद्द'}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmClearCatId(cat.id)}
                                className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                              >
                                {isEn ? 'Clear' : 'साफ़'}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-light-outline-variant/40 dark:bg-dark-outline-variant/40 overflow-hidden">
                        <div
                          className="h-full bg-light-primary dark:bg-dark-primary"
                          style={{ width: `${cat.bytes > 0 ? pct : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
