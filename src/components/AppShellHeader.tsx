import React, { useEffect, useState } from 'react';
import { CityLocation } from '../data/indianCities';
import { AppLanguageMode, LANGUAGE_MODE_META } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import { PanchangData, formatTimeShortHi } from '../lib/vedicPanchang';
import { useTodayCautions } from '../hooks/useTodayCautions';
import { useAppSettings } from '../context/AppSettingsContext';
import { useCloudSync } from '../context/CloudSyncContext';
import { useUserProfile } from '../context/UserProfileContext';
import { PWAInstallButton } from './PWAInstallButton';
import { CloudSyncPopover } from './CloudSyncPopover';
import { useAmbientAudio } from '../context/AmbientAudioContext';
import { useToast } from '../context/ToastContext';
import {
  exportCompanionPreferencesBundle,
  importCompanionPreferencesBundle,
} from '../lib/numeralUtils';
import { ACCENT_PALETTES, triggerHaptic } from '../lib/uxEnhancements';

interface AppShellHeaderProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  city: CityLocation;
  selectedDate: Date;
  customTimeMinutes?: number | null;
  onClearCustomTime?: () => void;
  languageMode: AppLanguageMode;
  onCycleLanguage: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenDateCity: () => void;
  onOpenQuickJump: () => void;
  onOpenShareStudio: () => void;
  onOpenGlossary: () => void;
  onOpenShortcuts?: () => void;
  onOpenUpgrades?: () => void;
  onOpenCloudSettings: () => void;
  onOpenWhatsAppBulletin?: () => void;
  panchang: PanchangData;
  onShiftDate?: (deltaDays: number) => void;
  onResetToday?: () => void;
}

const NAV_ITEMS: {
  id: WorkspaceTabId;
  icon: string;
  hi: string;
  en: string;
  mobileHi: string;
  mobileEn: string;
  activeGradient: string;
  activeGlow: string;
  inactiveIconColor: string;
}[] = [
  {
    id: 'home',
    icon: 'home',
    hi: 'होम',
    en: 'Home',
    mobileHi: 'होम',
    mobileEn: 'Home',
    activeGradient: 'bg-gradient-to-r from-amber-600 to-orange-600 text-white',
    activeGlow: 'shadow-sm shadow-amber-500/20',
    inactiveIconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'panchang',
    icon: 'calendar_month',
    hi: 'पंचांग',
    en: 'Panchang',
    mobileHi: 'पंचांग',
    mobileEn: 'Panchang',
    activeGradient: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white',
    activeGlow: 'shadow-sm shadow-emerald-500/20',
    inactiveIconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'kundali',
    icon: 'auto_awesome',
    hi: 'कुंडली',
    en: 'Kundali',
    mobileHi: 'कुंडली',
    mobileEn: 'Kundali',
    activeGradient: 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white',
    activeGlow: 'shadow-sm shadow-indigo-500/20',
    inactiveIconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'observatory',
    icon: 'public',
    hi: '३D खगोल',
    en: '3D Sky',
    mobileHi: '३D खगोल',
    mobileEn: '3D Sky',
    activeGradient: 'bg-gradient-to-r from-teal-700 to-emerald-600 text-white',
    activeGlow: 'shadow-sm shadow-teal-600/20',
    inactiveIconColor: 'text-teal-700 dark:text-teal-300',
  },
  {
    id: 'sadhana',
    icon: 'temple_hindu',
    hi: 'साधना',
    en: 'Sadhana',
    mobileHi: 'साधना',
    mobileEn: 'Sadhana',
    activeGradient: 'bg-gradient-to-r from-rose-600 to-amber-600 text-white',
    activeGlow: 'shadow-sm shadow-rose-500/20',
    inactiveIconColor: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'mann',
    icon: 'psychology',
    hi: 'मन',
    en: 'Mann',
    mobileHi: 'मन',
    mobileEn: 'Mann',
    activeGradient: 'bg-gradient-to-r from-sky-600 to-blue-600 text-white',
    activeGlow: 'shadow-sm shadow-sky-500/20',
    inactiveIconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'bhavishya',
    icon: 'stars',
    hi: 'भविष्य',
    en: 'Oracles',
    mobileHi: 'भविष्य',
    mobileEn: 'Oracles',
    activeGradient: 'bg-gradient-to-r from-amber-700 to-rose-700 text-white',
    activeGlow: 'shadow-sm shadow-amber-600/20',
    inactiveIconColor: 'text-amber-700 dark:text-amber-400',
  },
];

function formatCompactDate(date: Date, lang: AppLanguageMode): string {
  const day = date.getDate();
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्तू', 'नव', 'दिस'];
  return lang === 'en' ? `${day} ${monthsEn[date.getMonth()]}` : `${day} ${monthsHi[date.getMonth()]}`;
}

export const AppShellHeader: React.FC<AppShellHeaderProps> = ({
  activeTab,
  onSelectTab,
  city,
  selectedDate,
  customTimeMinutes = null,
  onClearCustomTime,
  languageMode,
  onCycleLanguage,
  isDarkMode,
  onToggleTheme,
  onOpenDateCity,
  onOpenQuickJump,
  onOpenShareStudio,
  onOpenGlossary,
  onOpenShortcuts,
  onOpenUpgrades,
  onOpenCloudSettings,
  onOpenWhatsAppBulletin,
  panchang,
  onShiftDate,
  onResetToday,
}) => {
  const isEn = languageMode === 'en';
  const langBadge = LANGUAGE_MODE_META[languageMode].nativeLabel;
  const compactDate = formatCompactDate(selectedDate, languageMode);
  const nowRef = new Date();
  const isNotToday =
    selectedDate.getFullYear() !== nowRef.getFullYear() ||
    selectedDate.getMonth() !== nowRef.getMonth() ||
    selectedDate.getDate() !== nowRef.getDate();
  const cautions = useTodayCautions(panchang);
  const {
    textScale,
    setTextScale,
    uiMode,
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
    setAccentPalette,
    isPageFullscreen,
    togglePageFullscreen,
  } = useAppSettings();
  const { user, isSignedIn, syncStatus, signInWithGoogle, syncNow } = useCloudSync();
  const {
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    setIsProfileEditorOpen,
  } = useUserProfile();
  const { showToast } = useToast();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const handleExportCompanion = () => {
    const json = exportCompanionPreferencesBundle();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astropi-companion-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(isEn ? 'Companion preferences exported (.json)' : 'सभी व्यक्तिगत प्राथमिकताएँ बैकअप हुईं', {
      tone: 'success',
    });
  };

  const handleImportCompanion = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importCompanionPreferencesBundle(text);
      if (res.error) {
        showToast(res.error, { tone: 'warning' });
      } else {
        showToast(
          isEn
            ? `Restored ${res.restoredCount} companion settings`
            : `${res.restoredCount} प्राथमिकताएँ सफलतापूर्वक पुनर्स्थापित हुईं`,
          { tone: 'success' }
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [profileMenuOpen]);

  const {
    isPlaying: isSoundscapePlaying,
    togglePlay: toggleSoundscapePlay,
  } = useAmbientAudio();

  const displayAccountName =
    (isSignedIn && user?.displayName?.trim()) ||
    profile.name.trim() ||
    (isEn ? 'Vedic Seeker' : 'साधक');

  return (
    <>
      {/* Radiant Vedic Accent Ribbon */}
      <div className="h-[2px] w-full bg-gradient-to-r from-amber-500 via-rose-500 via-indigo-500 to-emerald-500 shrink-0" />

      {/* Scrollable Panchang Status Strip (hidden in full-screen to maximize screen area) */}
      {!isPageFullscreen && (
      <div className="bg-amber-50/90 dark:bg-amber-950/50 border-b border-amber-200/80 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-xs py-1.5 px-4 overflow-x-auto no-scrollbar whitespace-nowrap flex items-center justify-between gap-4 shrink-0">
        <div className="inline-flex items-center gap-2.5">
          <span className="font-semibold inline-flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
            <span className="material-symbols-outlined text-[15px] text-amber-700 dark:text-amber-300" aria-hidden="true">wb_twilight</span>
            <span>
              {isEn
                ? `Vikram Samvat ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${panchang.limbs.find(l => l.key === 'tithi')?.nameHi ?? ''}`
                : `विक्रम संवत् ${panchang.vikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${panchang.limbs.find(l => l.key === 'tithi')?.nameHi ?? ''}`}
            </span>
          </span>
          <span className="text-amber-400 dark:text-amber-600" aria-hidden="true">·</span>
          <span className="font-medium inline-flex items-center gap-1.5 text-rose-800 dark:text-rose-300">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">warning</span>
            <span>
              {isEn ? 'Caution: ' : 'आज की सावधानी: '}
              {cautions.length > 0
                ? cautions.map(c => `${c.titleHi} (${c.timeRangeHi})`).join(' · ')
                : isEn
                  ? 'No malefic Kaal active'
                  : 'कोई विशेष अशुभ काल नहीं'}
            </span>
          </span>
        </div>

        {/* Simulated Time Banner Trigger inside Status Strip if active */}
        {customTimeMinutes !== null && (
          <div className="inline-flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums text-indigo-900 dark:text-indigo-200">
            <span className="inline-flex items-center gap-1 font-semibold">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
              <span>
                {isEn ? 'Simulated' : 'कस्टम समय'}: {formatTimeShortHi(customTimeMinutes)}
              </span>
            </span>
            {onClearCustomTime && (
              <button
                type="button"
                onClick={onClearCustomTime}
                className="underline font-sans font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-950 dark:hover:text-white"
              >
                {isEn ? 'Reset to Live' : 'लाइव समय'}
              </button>
            )}
          </div>
        )}
      </div>
      )}

      {/* Persistent TopBar — Compact Luminous Header */}
      <header className="sticky top-0 z-30 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/80 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md shadow-xs">
        <div
          className={`${
            isPageFullscreen ? 'w-full max-w-none' : 'max-w-7xl'
          } mx-auto px-3 sm:px-4 lg:px-6 ${
            isPageFullscreen ? 'h-12 md:h-14' : 'h-14 md:h-16'
          } flex items-center justify-between gap-2 lg:gap-4 transition-all duration-150`}
        >
          {/* Left: Brand + Quick Date/City Stepper */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              aria-label="AstroPI Home"
              className="group flex items-center gap-1.5 sm:gap-2 shrink-0 text-left rounded-md"
            >
              <span className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-tr from-amber-600 via-orange-500 to-yellow-400 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/25 group-hover:scale-105 transition-transform">
                <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5 fill-current" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.5" />
                  <path
                    d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="hidden min-[400px]:inline font-headline font-bold text-base md:text-lg tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-orange-600 to-rose-700 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300 whitespace-nowrap">
                AstroPI
              </span>
            </button>

            {/* Accessible Date & City Quick-Bar (Mobile + Desktop) */}
            <div className="inline-flex items-center rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200 min-w-0 shrink overflow-hidden">
              {onShiftDate && (
                <button
                  type="button"
                  onClick={() => onShiftDate(-1)}
                  aria-label={isEn ? 'Previous day' : 'पिछला दिन'}
                  className="px-1 sm:px-2 h-8 flex items-center justify-center hover:bg-amber-100/80 dark:hover:bg-amber-900/40 transition-colors shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenDateCity}
                className="flex items-center gap-1 px-1.5 sm:px-2.5 h-8 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 transition-colors text-[11px] sm:text-xs font-semibold whitespace-nowrap min-w-0"
                title={isEn ? 'Change City, Date & Simulated Time' : 'स्थान, तिथि व समय बदलें'}
              >
                <span className="material-symbols-outlined text-[15px] text-amber-700 dark:text-amber-400 hidden sm:inline shrink-0" aria-hidden="true">
                  location_on
                </span>
                <span className="truncate max-w-[68px] min-[400px]:max-w-[92px] sm:max-w-none">{isEn ? city.nameEn : city.nameHi}</span>
                <span className="text-amber-500 shrink-0" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums shrink-0">{compactDate}</span>
                {customTimeMinutes !== null && (
                  <span className="hidden md:inline font-mono tabular-nums text-[11px] text-indigo-700 dark:text-indigo-300">
                    ({formatTimeShortHi(customTimeMinutes)})
                  </span>
                )}
              </button>
              {onShiftDate && (
                <button
                  type="button"
                  onClick={() => onShiftDate(1)}
                  aria-label={isEn ? 'Next day' : 'अगला दिन'}
                  className="px-1 sm:px-2 h-8 flex items-center justify-center hover:bg-amber-100/80 dark:hover:bg-amber-900/40 transition-colors shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
                </button>
              )}
            </div>

            {onResetToday && (isNotToday || customTimeMinutes !== null) && (
              <button
                type="button"
                onClick={onResetToday}
                title={isEn ? 'Return to today and live time' : 'आज की तिथि व लाइव समय पर लौटें'}
                className="px-1.5 sm:px-2 h-8 rounded-lg border border-amber-400/80 dark:border-amber-700/70 bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 hover:bg-amber-200/80 dark:hover:bg-amber-800/50 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Today' : 'आज'}
              </button>
            )}
          </div>

          {/* Center: Primary Workspace Tabs (Desktop) */}
          <nav
            aria-label="Primary Workspaces"
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-light-surface-container/60 dark:bg-dark-surface-container/60 border border-light-outline-variant/40 dark:border-dark-outline-variant/40"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeTab === item.id ||
                (item.id === 'sadhana' && activeTab === 'pooja') ||
                (item.id === 'mann' && activeTab === 'jyotish');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
                    isActive
                      ? `${item.activeGradient} ${item.activeGlow}`
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high/80 dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      isActive ? 'text-white' : item.inactiveIconColor
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{isEn ? item.en : item.hi}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Quick Jump (Cmd+K), Cloud Sync, PWA Install, Account Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Discoverable Quick Jump Command Palette trigger */}
            <button
              type="button"
              onClick={onOpenQuickJump}
              aria-label={isEn ? 'Quick Search (Ctrl+K)' : 'त्वरित खोज (Ctrl+K)'}
              title={isEn ? 'Quick Jump (Ctrl+K)' : 'त्वरित खोज (Ctrl+K)'}
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary/50 transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">search</span>
              <span className="hidden xl:inline font-medium">{isEn ? 'Jump' : 'खोजें'}</span>
              <kbd className="hidden xl:inline font-mono text-[10px] px-1 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                ⌘K
              </kbd>
            </button>

            {/* Full-Page Fullscreen Toggle (Desktop & Mobile) */}
            <button
              type="button"
              onClick={togglePageFullscreen}
              aria-pressed={isPageFullscreen}
              aria-label={
                isPageFullscreen
                  ? isEn
                    ? 'Exit Fullscreen (Alt+F)'
                    : 'पूर्ण स्क्रीन बंद करें (Alt+F)'
                  : isEn
                    ? 'Full Screen Page (Alt+F)'
                    : 'पूर्ण स्क्रीन (Alt+F)'
              }
              title={
                isPageFullscreen
                  ? isEn
                    ? 'Exit Fullscreen (Alt+F)'
                    : 'पूर्ण स्क्रीन बंद करें (Alt+F)'
                  : isEn
                    ? 'Full Screen Page (Alt+F)'
                    : 'पूरा पेज फुलस्क्रीन करें (Alt+F)'
              }
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border text-xs font-semibold shrink-0 transition-colors ${
                isPageFullscreen
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-transparent shadow-xs'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary/50'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isPageFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>

            <PWAInstallButton languageMode={languageMode} variant="header" />

            <CloudSyncPopover
              languageMode={languageMode}
              onOpenCloudSettings={onOpenCloudSettings}
            />

            {/* Profile & Settings Unified Menu Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-label={isEn ? 'Profile and Preferences Menu' : 'प्रोफ़ाइल व सेटिंग्स मेन्यू'}
                className="w-9 h-9 rounded-full bg-light-primary/12 dark:bg-dark-primary/18 text-light-primary dark:text-dark-primary font-bold flex items-center justify-center border border-light-primary/30 dark:border-dark-primary/30 hover:opacity-90 transition-opacity shrink-0 overflow-hidden"
                title={displayAccountName}
              >
                {isSignedIn && user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayAccountName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    account_circle
                  </span>
                )}
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-76 sm:max-w-[calc(100vw-1.5rem)] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl z-50 p-3.5 flex flex-col gap-2 max-h-[82dvh] overflow-y-auto overscroll-contain">
                    {/* Real User / Profile Header & Live Google Auth Action */}
                    <div className="px-2 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                          {displayAccountName}
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {isSignedIn
                            ? user?.email || (isEn ? 'Cloud Sync Active' : 'क्लाउड सिंक सक्रिय')
                            : isEn
                              ? `${profile.name} · Local Session`
                              : 'स्थानीय सत्र (ऑफ़लाइन-प्रथम)'}
                        </div>
                      </div>
                      {isSignedIn ? (
                        <button
                          type="button"
                          onClick={() => {
                            void syncNow();
                          }}
                          disabled={syncStatus === 'syncing'}
                          className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                        >
                          {syncStatus === 'syncing'
                            ? isEn
                              ? 'Syncing...'
                              : 'सिंक...'
                            : isEn
                              ? 'Sync Now'
                              : 'सिंक करें'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void signInWithGoogle();
                          }}
                          className="px-2.5 py-1 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold whitespace-nowrap shrink-0 hover:opacity-95"
                        >
                          {isEn ? 'Sign In' : 'साइन-इन'}
                        </button>
                      )}
                    </div>

                    {/* Consolidated Actions & Preferences */}
                    <div className="flex flex-col gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setIsProfileEditorOpen(true);
                          onSelectTab('kundali');
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400">person_edit</span>
                        <span>{isEn ? 'Edit Birth Kundali Profile' : 'जन्म कुंडली विवरण संपादित करें'}</span>
                      </button>

                      {onOpenWhatsAppBulletin && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onOpenWhatsAppBulletin();
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2.5 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400">share</span>
                          <span>{isEn ? 'WhatsApp Morning Bulletin' : 'व्हाट्सऐप प्रातःकालीन बुलेटिन'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenDateCity();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="material-symbols-outlined text-[16px] text-amber-600">location_on</span>
                          <span className="truncate">{city.nameHi} · {compactDate}</span>
                        </span>
                        <span className="text-[11px] text-light-primary dark:text-dark-primary underline shrink-0">
                          {isEn ? 'Change' : 'बदलें'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onCycleLanguage();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[16px] text-indigo-600">translate</span>
                          <span>{isEn ? 'Language' : 'भाषा'}: {langBadge}</span>
                        </span>
                        <span className="text-[11px] text-light-primary dark:text-dark-primary underline shrink-0">
                          {isEn ? 'Cycle' : 'बदलें'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          toggleSoundscapePlay();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[16px] text-rose-600">music_note</span>
                          <span>{isEn ? 'Vedic Soundscapes' : 'वैदिक नाद (Soundscapes)'}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                          {isSoundscapePlaying ? (isEn ? 'Playing' : 'चालू') : isEn ? 'Off' : 'बंद'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenShareStudio();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-amber-600">auto_awesome_mosaic</span>
                        <span>{isEn ? 'Visual Share Card Studio' : 'विजुअल शेयर कार्ड स्टूडियो'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenGlossary();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-violet-600">menu_book</span>
                        <span>{isEn ? 'Vedic Glossary' : 'वैदिक ज्योतिष शब्दकोश'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenCloudSettings();
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-600">database</span>
                        <span>{isEn ? 'Local Database & Backup' : 'स्थानीय डेटाबेस व बैकअप'}</span>
                      </button>

                      <div className="border-t border-light-outline-variant dark:border-dark-outline-variant my-1 pt-1 flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onToggleTheme();
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[16px]">
                              {isDarkMode ? 'light_mode' : 'dark_mode'}
                            </span>
                            <span>
                              {isDarkMode
                                ? isEn
                                  ? 'Swarna Patra (Light)'
                                  : 'स्वर्ण पत्र (Light Mode)'
                                : isEn
                                  ? 'Sandhya Deep (Dark)'
                                  : 'संध्या दीप (Dark Mode)'}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            togglePageFullscreen();
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[16px] text-teal-600 dark:text-teal-400">
                              {isPageFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                            </span>
                            <span>
                              {isPageFullscreen
                                ? isEn
                                  ? 'Exit Page Fullscreen'
                                  : 'पूर्ण स्क्रीन से बाहर आएँ'
                                : isEn
                                  ? 'Full Screen Mode'
                                  : 'पूरा पेज फुलस्क्रीन करें'}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                            Alt+F
                          </span>
                        </button>

                        {/* Quick Family Profile Switcher */}
                        {savedProfiles.length > 1 && (
                          <div className="px-3 py-1.5 flex flex-col gap-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 mt-0.5 pt-2">
                            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                              {isEn ? 'Active Family Chart' : 'सक्रिय परिवार कुंडली'}
                            </span>
                            <select
                              aria-label={isEn ? 'Switch active family profile' : 'परिवार प्रोफ़ाइल बदलें'}
                              value={activeProfileId}
                              onChange={(e) => {
                                triggerHaptic('light');
                                selectFamilyProfile(e.target.value);
                                showToast(
                                  isEn ? 'Switched active family Kundali' : 'सक्रिय परिवार कुंडली बदली गई',
                                  { tone: 'success' }
                                );
                              }}
                              className="w-full min-h-[32px] px-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                            >
                              {savedProfiles.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.relationHi})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* Quick Accent Palette Swatches */}
                        <div className="px-3 py-1.5 flex flex-col gap-1.5">
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                            {isEn ? 'Theme Accent Palette' : 'थीम रंग पैलेट'}
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {ACCENT_PALETTES.map((pal) => {
                              const active = accentPalette === pal.id;
                              return (
                                <button
                                  key={pal.id}
                                  type="button"
                                  title={isEn ? pal.labelEn : pal.labelHi}
                                  aria-pressed={active}
                                  onClick={() => {
                                    triggerHaptic('light');
                                    setAccentPalette(pal.id);
                                    showToast(
                                      isEn
                                        ? `Accent palette: ${pal.labelEn}`
                                        : `थीम पैलेट: ${pal.labelHi}`,
                                      { tone: 'info' }
                                    );
                                  }}
                                  className={`py-1.5 px-1 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                                    active
                                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                                  }`}
                                >
                                  <span
                                    className="w-4 h-4 rounded-full border border-black/15"
                                    style={{
                                      backgroundColor: isDarkMode ? pal.swatchDark : pal.swatchLight,
                                    }}
                                  />
                                  <span className="text-[9px] truncate max-w-full text-light-on-surface dark:text-dark-on-surface">
                                    {(isEn ? pal.labelEn : pal.labelHi).split(' ')[0]}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="px-3 py-1.5 flex flex-col gap-1">
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                            {isEn ? 'Text Size (A− A A+)' : 'टेक्स्ट साइज़ (A− A A+)'}
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(['100', '112.5', '125'] as const).map((scale) => (
                              <button
                                key={scale}
                                type="button"
                                onClick={() => setTextScale(scale)}
                                className={`py-1 rounded text-center text-xs font-semibold ${
                                  textScale === scale
                                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                                    : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                                }`}
                              >
                                {scale === '100' ? 'A−' : scale === '112.5' ? 'A' : 'A+'}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            toggleUiMode();
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[16px]">
                              {uiMode === 'expert' ? 'science' : 'person'}
                            </span>
                            <span>
                              {uiMode === 'expert'
                                ? isEn
                                  ? 'Expert Mode'
                                  : 'विशेषज्ञ मोड (Expert)'
                                : isEn
                                  ? 'Simple Mode'
                                  : 'सरल मोड (Simple)'}
                            </span>
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                            {uiMode === 'expert' ? (isEn ? 'Full' : 'विस्तृत') : isEn ? 'Easy' : 'आसान'}
                          </span>
                        </button>

                        {/* Quick Reading & Accessibility Toggles */}
                        <div className="px-3 py-1.5 flex flex-col gap-1.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 mt-0.5 pt-2">
                          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {isEn ? 'Reading & Accessibility' : 'पठन व सुगमता विकल्प'}
                          </span>
                          <div className="grid grid-cols-2 gap-1 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                toggleHighContrast();
                                showToast(
                                  !highContrast
                                    ? isEn
                                      ? 'High-contrast mode enabled'
                                      : 'उच्च-कंट्रास्ट मोड सक्रिय'
                                    : isEn
                                      ? 'Standard contrast restored'
                                      : 'सामान्य कंट्रास्ट लागू',
                                  { tone: 'info' }
                                );
                              }}
                              className={`px-2 py-1.5 rounded border text-left transition-colors whitespace-nowrap truncate ${
                                highContrast
                                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-semibold'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {isEn ? 'Contrast' : 'कंट्रास्ट'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleZenReading();
                                showToast(
                                  !zenReading
                                    ? isEn
                                      ? 'Calm Focus reading width active'
                                      : 'एकाग्र पठन मोड सक्रिय'
                                    : isEn
                                      ? 'Full layout width restored'
                                      : 'पूर्ण चौड़ाई लागू',
                                  { tone: 'info' }
                                );
                              }}
                              className={`px-2 py-1.5 rounded border text-left transition-colors whitespace-nowrap truncate ${
                                zenReading
                                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-semibold'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {isEn ? 'Focus Width' : 'एकाग्र पठन'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleReducedMotion();
                                showToast(
                                  !reducedMotion
                                    ? isEn
                                      ? 'Reduced motion enabled'
                                      : 'स्थिर एनीमेशन मोड सक्रिय'
                                    : isEn
                                      ? 'Smooth motion restored'
                                      : 'सामान्य एनीमेशन लागू',
                                  { tone: 'info' }
                                );
                              }}
                              className={`px-2 py-1.5 rounded border text-left transition-colors whitespace-nowrap truncate ${
                                reducedMotion
                                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-semibold'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {isEn ? 'Calm Motion' : 'कम गति'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleNumeralStyle();
                                showToast(
                                  numeralStyle === 'western'
                                    ? isEn
                                      ? 'Devanagari numerals (१२३) enabled'
                                      : 'देवनागरी अंक (१२३) सक्रिय'
                                    : isEn
                                      ? 'Western numerals (123) enabled'
                                      : 'अंतर्राष्ट्रीय अंक (123) सक्रिय',
                                  { tone: 'info' }
                                );
                              }}
                              className={`px-2 py-1.5 rounded border text-left font-mono transition-colors whitespace-nowrap truncate ${
                                numeralStyle === 'devanagari'
                                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-semibold'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              {numeralStyle === 'devanagari' ? 'अंक: १२३' : 'Digits: 123'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                toggleNarrationStyle();
                                showToast(
                                  narrationStyle === 'layman'
                                    ? isEn
                                      ? 'Classic Jyotish depth style active'
                                      : 'शास्त्रीय ज्योतिष वर्णन शैली सक्रिय'
                                    : isEn
                                      ? 'Simple Layman & Lal Kitab narration active'
                                      : 'सरल आम-जीवन व लाल किताब शैली सक्रिय',
                                  { tone: 'info' }
                                );
                              }}
                              className={`col-span-2 px-2 py-1.5 rounded border text-left transition-colors flex items-center justify-between gap-2 ${
                                narrationStyle === 'layman'
                                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 text-light-primary dark:text-dark-primary font-semibold'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                              }`}
                            >
                              <span className="truncate">
                                {isEn ? 'Reading Style' : 'विश्लेषण भाषा'}
                              </span>
                              <span className="font-mono text-[10px] whitespace-nowrap shrink-0">
                                {narrationStyle === 'layman'
                                  ? isEn
                                    ? 'Layman + Lal Kitab'
                                    : 'सरल + लाल किताब'
                                  : isEn
                                    ? 'Classic Compact'
                                    : 'शास्त्रीय संक्षिप्त'}
                              </span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-1 text-[11px] pt-0.5">
                            <button
                              type="button"
                              onClick={handleExportCompanion}
                              className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary text-center whitespace-nowrap"
                            >
                              {isEn ? 'Export Notes' : 'बैकअप निर्यात'}
                            </button>
                            <label className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary text-center whitespace-nowrap cursor-pointer">
                              {isEn ? 'Import Notes' : 'बैकअप आयात'}
                              <input
                                type="file"
                                accept="application/json"
                                onChange={handleImportCompanion}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>

                        {onOpenUpgrades && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onOpenUpgrades();
                            }}
                            className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary">
                                auto_awesome
                              </span>
                              <span>{isEn ? '264 Upgrades Explorer' : '२६४ लागू सुधार एक्सप्लोरर'}</span>
                            </span>
                            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                              Alt+U
                            </kbd>
                          </button>
                        )}

                        {onOpenShortcuts && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onOpenShortcuts();
                            }}
                            className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="material-symbols-outlined text-[16px]">keyboard</span>
                              <span>{isEn ? 'Keyboard Shortcuts' : 'कीबोर्ड शॉर्टकट'}</span>
                            </span>
                            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                              ?
                            </kbd>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onSelectTab('settings');
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-bold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 flex items-center gap-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant mt-1 pt-2 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">tune</span>
                          <span>{isEn ? 'All Settings & Preferences' : 'पूर्ण सेटिंग्स व प्राथमिकताएँ'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Thumb-Friendly Native Mobile Bottom Navigation Bar (7 Tabs) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-lg px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] min-h-[64px] grid grid-cols-7 items-center shadow-[0_-4px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.5)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeTab === item.id ||
            (item.id === 'sadhana' && activeTab === 'pooja') ||
            (item.id === 'mann' && activeTab === 'jyotish');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onSelectTab(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-0.5 rounded-xl transition-all duration-150 active:scale-95 min-w-0 ${
                isActive
                  ? `${item.activeGradient} ${item.activeGlow} font-bold`
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] sm:text-[22px] transition-transform ${
                  isActive ? 'scale-105' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-[10px] tracking-tight leading-none whitespace-nowrap truncate max-w-full mt-0.5">
                {isEn ? item.mobileEn : item.mobileHi}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
