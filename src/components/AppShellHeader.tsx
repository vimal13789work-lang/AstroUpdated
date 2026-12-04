import React, { useState } from 'react';
import { CityLocation } from '../data/indianCities';
import { AppLanguageMode, LANGUAGE_MODE_META } from '../lib/i18n';
import { WorkspaceTabId } from '../types/navigation';
import { PanchangData } from '../lib/vedicPanchang';
import { useTodayCautions } from '../hooks/useTodayCautions';
import { useAppSettings } from '../context/AppSettingsContext';
import { PWAInstallButton } from './PWAInstallButton';
import { CloudSyncPopover } from './CloudSyncPopover';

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
  panchang: PanchangData;
}

const NAV_ITEMS: {
  id: WorkspaceTabId;
  icon: string;
  hi: string;
  en: string;
  mobileHi: string;
  mobileEn: string;
}[] = [
  { id: 'home', icon: 'home', hi: 'आज', en: 'Today', mobileHi: 'आज', mobileEn: 'Today' },
  { id: 'panchang', icon: 'calendar_month', hi: 'पंचांग', en: 'Panchang', mobileHi: 'पंचांग', mobileEn: 'Panchang' },
  { id: 'kundali', icon: 'auto_awesome', hi: 'कुंडली', en: 'Kundali', mobileHi: 'कुंडली', mobileEn: 'Kundali' },
  { id: 'sadhana', icon: 'temple_hindu', hi: 'साधना', en: 'Sadhana', mobileHi: 'साधना', mobileEn: 'Sadhana' },
  { id: 'mann', icon: 'psychology', hi: 'मन', en: 'Mann', mobileHi: 'मन', mobileEn: 'Mann' },
];

function formatCompactDate(date: Date, lang: AppLanguageMode): string {
  const day = date.getDate();
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्तू', 'नव', 'दिस'];
  return lang === 'en' ? `${day} ${monthsEn[date.getMonth()]}` : `${day} ${monthsHi[date.getMonth()]}`;
}

function formatCompactClock(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
  panchang,
}) => {
  const isEn = languageMode === 'en';
  const langBadge = LANGUAGE_MODE_META[languageMode].nativeLabel;
  const compactDate = formatCompactDate(selectedDate, languageMode);
  const cautions = useTodayCautions(panchang);
  const { textScale, setTextScale, uiMode, toggleUiMode } = useAppSettings();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  return (
    <>
      {/* Persistent TopBar — Heritage Broadsheet Header (Step 3 Simplified) */}
      <header className="sticky top-0 z-30 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-14 md:h-16 flex items-center justify-between gap-3 lg:gap-6">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary rounded-md"
          >
            <span className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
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
            <span className="font-headline font-semibold text-base md:text-lg tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {isEn ? 'AstroPI' : 'AstroPI · सूर्य पंचांग'}
            </span>
          </button>

          {/* Primary 5 Workspace Tabs (Desktop) */}
          <nav aria-label="Primary Workspaces" className="hidden lg:flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id || (item.id === 'sadhana' && activeTab === 'pooja') || (item.id === 'mann' && activeTab === 'jyotish');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? item.en : item.hi}
                </button>
              );
            })}
          </nav>

          {/* Simplified Quick Controls (Location pill, Language chip, Search, Profile menu) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* PWA Install Button */}
            <PWAInstallButton languageMode={languageMode} variant="header" />

            {/* Location & Date Pill */}
            <button
              type="button"
              onClick={onOpenDateCity}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] md:min-h-[40px] rounded-full border transition-colors text-xs font-medium whitespace-nowrap shrink-0 ${
                customTimeMinutes !== null
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
              }`}
              title="वाराणसी · तिथि व स्थान बदलें"
            >
              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                location_on
              </span>
              <span className="max-w-[80px] sm:max-w-none truncate font-medium">
                {city.nameHi}
              </span>
              <span className="text-light-outline dark:text-dark-outline" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{compactDate}</span>
            </button>

            {/* Language Chip */}
            <button
              type="button"
              onClick={onCycleLanguage}
              className="inline-flex items-center justify-center px-2.5 min-h-[38px] md:min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors text-xs font-semibold whitespace-nowrap shrink-0"
              title="भाषा बदलें (हिन्दी / Hinglish / English)"
            >
              {langBadge}
            </button>

            {/* Search Icon */}
            <button
              type="button"
              onClick={onOpenQuickJump}
              aria-label="त्वरित खोज"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container transition-colors shrink-0"
              title="त्वरित खोज (⌘K)"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                search
              </span>
            </button>

            {/* Profile Menu Dropdown Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-label="प्रोफ़ाइल मेन्यू"
                className="w-10 h-10 rounded-full bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-bold flex items-center justify-center border border-light-primary/30 dark:border-dark-primary/30 hover:opacity-90 transition-opacity shrink-0"
                title="प्रोफ़ाइल व सेटिंग्स मेन्यू"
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
                  <div className="absolute right-0 mt-2 w-64 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-xl z-50 p-3 flex flex-col gap-2">
                    <div className="px-3 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                        विमल जी 🙏
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        AstroPI · व्यक्तिगत सत्र
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onToggleTheme();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px]">
                          {isDarkMode ? 'light_mode' : 'dark_mode'}
                        </span>
                        <span>{isDarkMode ? 'स्वर्ण पत्र (Light Mode)' : 'संध्या दीप (Dark Mode)'}</span>
                      </span>
                    </button>

                    <div className="px-3 py-1.5 flex flex-col gap-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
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
                      onClick={() => {
                        setProfileMenuOpen(false);
                        toggleUiMode();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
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
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenShareStudio();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">auto_awesome_mosaic</span>
                      <span>विजुअल शेयर कार्ड स्टूडियो</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenGlossary();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">menu_book</span>
                      <span>वैदिक ज्योतिष शब्दकोश</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenCloudSettings();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">cloud_sync</span>
                      <span>क्लाउड सिंक व बैकअप</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSelectTab('settings');
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 flex items-center gap-2 border-t border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <span className="material-symbols-outlined text-[16px]">tune</span>
                      <span>पूर्ण सेटिंग्स</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* "आज की सावधानी" Permanent Thin Strip (Step 3) */}
      <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/60 dark:border-amber-800/60 px-4 py-1.5 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-center gap-3 overflow-x-auto whitespace-nowrap">
        <span className="font-semibold flex items-center gap-1 shrink-0">
          <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[14px]">warning</span>
          आज की सावधानी:
        </span>
        {cautions.length > 0 ? (
          cautions.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0">
              <span className={`w-2 h-2 rounded-full ${c.variant === 'bad' ? 'bg-rose-600' : 'bg-amber-600'}`} />
              <strong>{c.titleHi}</strong> ({c.timeRangeHi})
            </span>
          ))
        ) : (
          <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
            ✓ आज कोई विशेष अशुभ काल नहीं · सभी कार्य शुभ
          </span>
        )}
      </div>

      {/* Thumb-Friendly Mobile Bottom Navigation Bar (5 core items: आज, पंचांग, कुंडली, साधना, मन) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md px-1 h-[60px] grid grid-cols-5 items-center shadow-lg"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id || (item.id === 'sadhana' && activeTab === 'pooja') || (item.id === 'mann' && activeTab === 'jyotish');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary font-bold'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-[11px] leading-none whitespace-nowrap">
                {isEn ? item.mobileEn : item.mobileHi}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
