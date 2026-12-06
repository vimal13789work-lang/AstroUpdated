import React, { useState } from 'react';
import { CityLocation } from '../data/indianCities';
import { AppLanguageMode, LANGUAGE_MODE_META } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import { PanchangData } from '../lib/vedicPanchang';
import { useTodayCautions } from '../hooks/useTodayCautions';
import { useAppSettings } from '../context/AppSettingsContext';
import { PWAInstallButton } from './PWAInstallButton';
import { useAmbientAudio } from '../context/AmbientAudioContext';

interface AppShellHeaderProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  city: CityLocation;
  selectedDate: Date;
  customTimeMinutes?: number | null;
  languageMode: AppLanguageMode;
  onCycleLanguage: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenDateCity: () => void;
  onOpenQuickJump: () => void;
  onOpenShareStudio: () => void;
  onOpenGlossary: () => void;
  onOpenCloudSettings: () => void;
  onOpenWhatsAppBulletin?: () => void;
  panchang: PanchangData;
  onShiftDate?: (deltaDays: number) => void;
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
    activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white',
    activeGlow: 'shadow-md shadow-amber-500/25',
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
    activeGlow: 'shadow-md shadow-emerald-500/25',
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
    activeGlow: 'shadow-md shadow-indigo-500/25',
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
    activeGlow: 'shadow-md shadow-teal-600/25',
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
    activeGlow: 'shadow-md shadow-rose-500/25',
    inactiveIconColor: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'mann',
    icon: 'psychology',
    hi: 'मन',
    en: 'Mann',
    mobileHi: 'मन',
    mobileEn: 'Mann',
    activeGradient: 'bg-gradient-to-r from-sky-500 to-blue-600 text-white',
    activeGlow: 'shadow-md shadow-sky-500/25',
    inactiveIconColor: 'text-sky-600 dark:text-sky-400',
  },
];

function formatHeaderDate(date: Date, lang: AppLanguageMode): string {
  const day = date.getDate();
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  return lang === 'en' ? `${day} ${monthsEn[date.getMonth()]}` : `${day} ${monthsHi[date.getMonth()]}`;
}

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
  languageMode,
  onCycleLanguage,
  isDarkMode,
  onToggleTheme,
  onOpenDateCity,
  onOpenQuickJump,
  onOpenShareStudio,
  onOpenGlossary,
  onOpenCloudSettings,
  onOpenWhatsAppBulletin,
  panchang,
  onShiftDate,
}) => {
  const isEn = languageMode === 'en';
  const langBadge = LANGUAGE_MODE_META[languageMode].nativeLabel;
  const compactDate = formatCompactDate(selectedDate, languageMode);
  const cautions = useTodayCautions(panchang);
  const { textScale, setTextScale, uiMode, toggleUiMode } = useAppSettings();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const {
    isPlaying: isSoundscapePlaying,
    togglePlay: toggleSoundscapePlay,
  } = useAmbientAudio();

  return (
    <>
      {/* Radiant Vedic Rainbow Accent Ribbon */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-amber-500 via-rose-500 via-purple-500 via-indigo-500 to-emerald-500 shrink-0" />

      {/* Persistent Marquee Ticker Bar (Vikram Samvat & Today Caution) */}
      <div className="bg-amber-100/90 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 text-xs py-1.5 px-4 overflow-x-auto whitespace-nowrap flex items-center gap-4 shrink-0 shadow-2xs">
        <div className="inline-flex items-center gap-2">
          <span className="font-bold inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-200">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">wb_twilight</span>
            <span>विक्रम संवत् {panchang.vikramSamvat} · {panchang.purnimantaMonthHi} {panchang.pakshaHi} · {panchang.limbs.find(l => l.key === 'tithi')?.nameHi}</span>
          </span>
          <span className="text-amber-400 dark:text-amber-600">·</span>
          <span className="font-semibold inline-flex items-center gap-1.5 text-rose-800 dark:text-rose-300">
            <span className="material-symbols-outlined text-[15px] animate-pulse" aria-hidden="true">warning</span>
            <span>आज की सावधानी: {cautions.length > 0 ? cautions.map(c => `${c.titleHi} (${c.timeRangeHi})`).join(' · ') : (isEn ? 'No malefic hour' : 'आज कोई विशेष अशुभ काल नहीं')}</span>
          </span>
        </div>
      </div>

      {/* Persistent TopBar — Luminous Header */}
      <header className="sticky top-0 z-30 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/80 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md shadow-xs">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-14 md:h-16 flex items-center justify-start gap-3 lg:gap-5">
          {/* Brand Zone with Radiant Sunburst Badge */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="group flex items-center gap-2.5 shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary rounded-md"
          >
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-tr from-amber-600 via-orange-500 to-yellow-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-orange-500/30 group-hover:scale-105 transition-transform">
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
            <span className="font-headline font-bold text-base md:text-lg tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-orange-600 to-rose-700 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300 whitespace-nowrap">
              AstroPI
            </span>
          </button>

          {/* Location & Date Pill Button (Left of Home Tab) */}
          <button
            type="button"
            onClick={onOpenDateCity}
            className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 transition-all shrink-0 shadow-2xs group"
            title="स्थान व तिथि बदलें (Change City & Date)"
          >
            <span className="material-symbols-outlined text-[18px] text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
              location_on
            </span>
            <span className="font-bold text-xs tracking-tight">
              {city.nameHi} <span className="text-amber-500 font-bold px-0.5">·</span> {formatCompactDate(selectedDate, languageMode)}
            </span>
          </button>

          {/* Primary Workspace Tabs (Desktop) */}
          <nav aria-label="Primary Workspaces" className="hidden lg:flex items-center gap-1.5 p-1 rounded-full bg-light-surface-container/60 dark:bg-dark-surface-container/60 border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isActive
                      ? `${item.activeGradient} ${item.activeGlow}`
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high/80 dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      isActive ? 'text-white' : item.inactiveIconColor
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{isEn ? item.en : item.hi}</span>
                </button>
              );
            })}
          </nav>

          {/* Minimalist Right Controls (PWA Install + Unified Profile/Settings Menu) */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {/* PWA Install Button */}
            <PWAInstallButton languageMode={languageMode} variant="header" />

            {/* Profile & Settings Unified Menu Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-label="प्रोफ़ाइल व सेटिंग्स मेन्यू"
                className="w-10 h-10 rounded-full bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-bold flex items-center justify-center border border-light-primary/30 dark:border-dark-primary/30 hover:opacity-90 transition-opacity shrink-0 shadow-2xs"
                title="प्रोफ़ाइल, सेटिंग्स व उपयोगिता केंद्र"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  account_circle
                </span>
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl z-50 p-3.5 flex flex-col gap-2 max-h-[85vh] overflow-y-auto">
                    {/* User Profile Header / Sign In */}
                    <div className="px-2 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                          विमल जी 🙏
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          AstroPI · व्यक्तिगत सत्र
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onSelectTab('settings'); }}
                        className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                      >
                        SIGN IN
                      </button>
                    </div>

                    {/* Consolidated Settings & Options List */}
                    <div className="flex flex-col gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onSelectTab('kundali'); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-500">chat</span>
                        <span>आचार्य परामर्श (Chat with Astrologer)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onOpenDateCity(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[16px] text-amber-600">location_on</span>
                          <span>{city.nameHi} · {compactDate}</span>
                        </span>
                        <span className="text-[10px] text-light-on-surface-variant underline">बदलें</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onCycleLanguage(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[16px] text-indigo-600">translate</span>
                          <span>भाषा: {langBadge}</span>
                        </span>
                        <span className="text-[10px] text-light-on-surface-variant underline">बदलें</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); toggleSoundscapePlay(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[16px] text-rose-600">music_note</span>
                          <span>नाद (Soundscapes)</span>
                        </span>
                        <span className="text-[10px] font-semibold text-light-primary">{isSoundscapePlaying ? 'चालू' : 'बंद'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onOpenQuickJump(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]">search</span>
                        <span>त्वरित खोज (Quick Search)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onOpenShareStudio(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-amber-600">auto_awesome_mosaic</span>
                        <span>विजुअल शेयर कार्ड स्टूडियो</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onOpenGlossary(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-violet-600">menu_book</span>
                        <span>वैदिक ज्योतिष शब्दकोश</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen(false); onOpenCloudSettings(); }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2.5 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px] text-teal-600">cloud_sync</span>
                        <span>क्लाउड सिंक व बैकअप</span>
                      </button>

                      <div className="border-t border-light-outline-variant dark:border-dark-outline-variant my-1 pt-1 flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => { setProfileMenuOpen(false); onToggleTheme(); }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[16px]">
                              {isDarkMode ? 'light_mode' : 'dark_mode'}
                            </span>
                            <span>{isDarkMode ? 'स्वर्ण पत्र (Light Mode)' : 'संध्या दीप (Dark Mode)'}</span>
                          </span>
                        </button>

                        <div className="px-3 py-1.5 flex flex-col gap-1">
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                            टेक्स्ट साइज़ (A− A A+)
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
                          onClick={() => { setProfileMenuOpen(false); toggleUiMode(); }}
                          className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[16px]">
                              {uiMode === 'expert' ? 'science' : 'person'}
                            </span>
                            <span>{uiMode === 'expert' ? 'विशेषज्ञ मोड (Expert)' : 'सरल मोड (Simple)'}</span>
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container">
                            {uiMode === 'expert' ? 'विस्तृत' : 'आसान'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => { setProfileMenuOpen(false); onSelectTab('settings'); }}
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

      {/* Thumb-Friendly Native Mobile Bottom Navigation Bar (6 Tabs) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-lg px-2 h-[64px] grid grid-cols-6 items-center shadow-[0_-4px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.5)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeTab === item.id ||
            (item.id === 'sadhana' && activeTab === 'pooja') ||
            (item.id === 'mann' && activeTab === 'jyotish');

          const hasPanchangAlert = item.id === 'panchang' && cautions.length > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-all duration-150 active:scale-95 ${
                isActive
                  ? `${item.activeGradient} ${item.activeGlow} font-bold`
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <div className="relative">
                <span
                  className={`material-symbols-outlined text-[22px] transition-transform ${
                    isActive ? 'scale-110 font-bold' : ''
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>

                {/* Live Context Indicators */}
                {hasPanchangAlert && (
                  <span
                    className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-pulse ring-2 ring-light-surface dark:ring-dark-surface"
                    title="आज की सावधानी"
                  />
                )}
                {item.id === 'sadhana' && (
                  <span
                    className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-amber-400 ring-2 ring-light-surface dark:ring-dark-surface"
                    title="दैनिक साधना"
                  />
                )}
              </div>
              <span className="text-[10px] tracking-tight leading-none whitespace-nowrap mt-0.5">
                {isEn ? item.mobileEn : item.mobileHi}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
