import React, { useMemo, useState } from 'react';
import { AutoThemeOption } from './common/ThemeEngine';
import { RefreshAppButton } from './common/RefreshAppButton';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  Download,
  Flame,
  Globe2,
  Home,
  Keyboard,
  Languages,
  LayoutGrid,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Music2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Sunrise,
  Upload,
  UserCircle2,
  UserPen,
  Wand2,
  MessageCircle,
} from 'lucide-react';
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
import { CLOUD_LOGIN_ENABLED } from '../lib/featureFlags';
import { useAmbientAudio } from '../context/AmbientAudioContext';
import { useToast } from '../context/ToastContext';
import {
  exportCompanionPreferencesBundle,
  formatDigits,
  importCompanionPreferencesBundle,
} from '../lib/numeralUtils';
import { formatDateParam } from '../lib/appRouter';
import { ACCENT_PALETTES, triggerHaptic } from '../lib/uxEnhancements';
import {
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui';
import { cn } from '../lib/utils';

export interface AppShellHeaderProps {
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
  sidebarCollapsed?: boolean;
  onToggleSidebarCollapsed?: () => void;
  effectiveMode?: 'simple' | 'advanced';
  onSwitchToSimple?: () => void;
}

export interface NavItemConfig {
  id: WorkspaceTabId;
  Icon: React.ComponentType<{ className?: string }>;
  hi: string;
  en: string;
  descHi: string;
  descEn: string;
  activeGradient: string;
  iconBg: string;
  iconText: string;
  glowClass: string;
  /** 'primary' = 5 main sections; 'more' = shown smaller under "और". */
  group: 'primary' | 'more';
}

export const WORKSPACE_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    group: 'primary',
    Icon: Home,
    hi: 'आज',
    en: 'Today',
    descHi: 'दैनिक सारांश व शुभ काल',
    descEn: 'Daily pulse & overview',
    activeGradient: 'from-amber-500 via-orange-500 to-rose-500',
    iconBg: 'bg-orange-100 dark:bg-orange-500/20',
    iconText: 'text-orange-600 dark:text-orange-300',
    glowClass: 'shadow-orange-500/30',
  },
  {
    id: 'panchang',
    group: 'primary',
    Icon: CalendarDays,
    hi: 'पंचांग',
    en: 'Panchang',
    descHi: 'तिथि, मुहूर्त, चौघड़िया, पर्व',
    descEn: 'Tithi, Muhurat & Calendar',
    activeGradient: 'from-emerald-500 to-teal-500',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    iconText: 'text-emerald-600 dark:text-emerald-300',
    glowClass: 'shadow-emerald-500/30',
  },
  {
    id: 'kundali',
    group: 'primary',
    Icon: Sparkles,
    hi: 'कुंडली',
    en: 'Kundali',
    descHi: 'जन्म चक्र, दशा, लाल किताब',
    descEn: 'Birth chart, Dasha & Lal Kitab',
    activeGradient: 'from-indigo-600 via-violet-600 to-purple-600',
    iconBg: 'bg-indigo-100 dark:bg-indigo-500/20',
    iconText: 'text-indigo-600 dark:text-indigo-300',
    glowClass: 'shadow-indigo-500/30',
  },
  {
    id: 'observatory',
    group: 'primary',
    Icon: Globe2,
    hi: '३D वेधशाला',
    en: '3D Vedshala',
    descHi: 'सौरमंडल, नक्षत्र व ग्रह गोचर',
    descEn: '3D Celestial Orrery & Sphere',
    activeGradient: 'from-cyan-500 via-blue-600 to-indigo-600',
    iconBg: 'bg-cyan-100 dark:bg-cyan-500/20',
    iconText: 'text-cyan-600 dark:text-cyan-300',
    glowClass: 'shadow-cyan-500/30',
  },
  {
    id: 'sadhana',
    group: 'primary',
    Icon: Flame,
    hi: 'साधना',
    en: 'Sadhana',
    descHi: 'पाठ, जप, मंत्र व साधना डायरी',
    descEn: 'Paath, Japa, Mantras & Journal',
    activeGradient: 'from-rose-500 via-pink-600 to-orange-500',
    iconBg: 'bg-rose-100 dark:bg-rose-500/20',
    iconText: 'text-rose-600 dark:text-rose-300',
    glowClass: 'shadow-rose-500/30',
  },
  {
    id: 'mann',
    group: 'primary',
    Icon: Brain,
    hi: 'मन व व्यवहार',
    en: 'Mann',
    descHi: 'मूड, चंद्र, स्वप्न व दिनचर्या',
    descEn: 'Mood, moon, dreams & routine',
    activeGradient: 'from-blue-600 to-cyan-500',
    iconBg: 'bg-blue-100 dark:bg-blue-500/20',
    iconText: 'text-blue-600 dark:text-blue-300',
    glowClass: 'shadow-blue-500/30',
  },
  {
    id: 'bhavishya',
    group: 'more',
    Icon: Wand2,
    hi: 'भविष्य विद्या',
    en: 'Oracles',
    descHi: 'अंकशास्त्र, टैरो, वास्तु, प्रश्न',
    descEn: 'Numerology, Tarot & Vastu',
    activeGradient: 'from-fuchsia-600 via-purple-600 to-amber-500',
    iconBg: 'bg-fuchsia-100 dark:bg-fuchsia-500/20',
    iconText: 'text-fuchsia-600 dark:text-fuchsia-300',
    glowClass: 'shadow-fuchsia-500/30',
  },
  {
    id: 'settings',
    group: 'more',
    Icon: Settings,
    hi: 'सेटिंग्स',
    en: 'Settings',
    descHi: 'थीम, भाषा, बैकअप व PWA',
    descEn: 'Theme, sync & preferences',
    activeGradient: 'from-amber-600 to-rose-600',
    iconBg: 'bg-amber-100 dark:bg-amber-500/20',
    iconText: 'text-amber-700 dark:text-amber-300',
    glowClass: 'shadow-amber-500/30',
  },
];

const MOBILE_PRIMARY_IDS: WorkspaceTabId[] = ['home', 'panchang', 'kundali', 'observatory', 'sadhana'];

function formatCompactDate(date: Date, lang: AppLanguageMode): string {
  const day = date.getDate();
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्तू', 'नव', 'दिस'];
  return lang === 'en' ? `${day} ${monthsEn[date.getMonth()]}` : `${day} ${monthsHi[date.getMonth()]}`;
}

function isTabActive(activeTab: WorkspaceTabId, itemId: WorkspaceTabId): boolean {
  if (activeTab === itemId) return true;
  if (itemId === 'sadhana' && activeTab === 'pooja') return true;
  if (itemId === 'mann' && activeTab === 'jyotish') return true;
  if (itemId === 'panchang' && activeTab === 'transits') return true;
  return false;
}

export const AppShellSidebar: React.FC<{
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  languageMode: AppLanguageMode;
  panchang: PanchangData;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenDateCity: () => void;
  city: CityLocation;
  selectedDate: Date;
}> = ({
  activeTab,
  onSelectTab,
  languageMode,
  panchang,
  collapsed,
  onToggleCollapsed,
  onOpenDateCity,
  city,
  selectedDate,
}) => {
  const isEn = languageMode === 'en';
  const prefersReducedMotion = useReducedMotion();
  const tithiName = panchang.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '';
  const compactDate = formatCompactDate(selectedDate, languageMode);

  return (
    <TooltipProvider delayDuration={120}>
      <aside
        aria-label={isEn ? 'Primary Sidebar Navigation' : 'मुख्य नेविगेशन पट्टी'}
        className={cn(
          'hidden md:flex flex-col shrink-0 sticky top-0 h-[100dvh] z-30 border-r border-orange-200/70 dark:border-indigo-500/25 bg-white/85 dark:bg-[#0C1026]/92 backdrop-blur-2xl transition-[width] duration-200 shadow-[4px_0_24px_-12px_rgba(234,88,12,0.12)] dark:shadow-[4px_0_28px_-12px_rgba(0,0,0,0.65)] print:hidden',
          collapsed ? 'w-[78px]' : 'md:w-[78px] lg:w-[258px]'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 px-3 flex items-center justify-between gap-2 border-b border-orange-200/60 dark:border-indigo-500/20 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 min-w-0 text-left group rounded-xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            aria-label="AstroPI Home"
          >
            <span className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 via-orange-500 to-amber-400 text-white flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/35 group-hover:scale-105 transition-transform motion-reduce:transition-none">
              <Sun className="w-5 h-5 stroke-[2.25]" />
            </span>
            <div className={cn('min-w-0', collapsed ? 'hidden' : 'hidden lg:block')}>
              <div className="font-headline font-extrabold text-lg leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300 whitespace-nowrap">
                AstroPI
              </div>
              <div className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {isEn ? 'Surya Panchang' : 'सूर्य पंचांग'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-xl border border-transparent hover:border-border text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Spring-Animated Navigation Links */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-2.5 py-3 flex flex-col gap-1 overscroll-contain">
          {WORKSPACE_NAV_ITEMS.map((item, idx) => {
            const active = isTabActive(activeTab, item.id);
            const Icon = item.Icon;
            const label = isEn ? item.en : item.hi;
            const desc = isEn ? item.descEn : item.descHi;
            const buttonEl = (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative group w-full flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-semibold transition-colors duration-150',
                  item.group === 'more' ? 'min-h-[40px]' : 'min-h-[48px]',
                  ' focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60',
                  collapsed ? 'justify-center' : 'justify-center lg:justify-start',
                  active
                    ? 'text-white'
                    : 'text-foreground/85 hover:bg-orange-50/80 dark:hover:bg-indigo-950/50 hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="astropi-sidebar-active-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }
                    }
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-0 rounded-2xl bg-gradient-to-r shadow-lg',
                      item.activeGradient,
                      item.glowClass
                    )}
                  />
                )}
                <span
                  className={cn(
                    'relative z-10 flex h-8 w-8 items-center justify-center rounded-xl shrink-0 transition-transform motion-reduce:transition-none group-hover:scale-105',
                    active ? 'bg-white/22 text-white shadow-inner' : `${item.iconBg} ${item.iconText}`
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <div
                  className={cn(
                    'relative z-10 min-w-0 flex-1 text-left',
                    collapsed ? 'hidden' : 'hidden lg:block'
                  )}
                >
                  <div className="truncate whitespace-nowrap text-[13px] font-bold leading-tight">
                    {label}
                  </div>
                  <div
                    className={cn(
                      'truncate text-[10px] leading-tight mt-0.5 font-medium',
                      item.group === 'more' && !active && 'hidden',
                      active ? 'text-white/80' : 'text-muted-foreground'
                    )}
                  >
                    {desc}
                  </div>
                </div>
                <kbd
                  className={cn(
                    'relative z-10 font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md transition-opacity shrink-0',
                    collapsed ? 'hidden' : 'hidden lg:inline-flex',
                    active
                      ? 'bg-white/20 text-white/95 opacity-100'
                      : 'bg-muted text-muted-foreground opacity-0 group-hover:opacity-100'
                  )}
                >
                  ⌥{idx + 1}
                </kbd>
              </button>
            );

            const showMoreDivider =
              item.group === 'more' && WORKSPACE_NAV_ITEMS[idx - 1]?.group === 'primary';

            return (
              <React.Fragment key={item.id}>
              {showMoreDivider && (
                <div
                  role="separator"
                  className={cn(
                    'mt-3 mb-1 border-t border-border/70 pt-2 px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground',
                    collapsed ? 'text-center' : 'text-center lg:text-left'
                  )}
                >
                  <span className={cn(collapsed ? 'hidden' : 'hidden lg:inline')}>{isEn ? 'More' : 'और'}</span>
                </div>
              )}
              <Tooltip>
                <TooltipTrigger asChild>{buttonEl}</TooltipTrigger>
                <TooltipContent side="right" className={cn(!collapsed && 'lg:hidden')}>
                  <div className="flex flex-col">
                    <span className="font-bold">{label}</span>
                    <span className="text-[10px] font-normal text-muted-foreground">
                      {desc}
                    </span>
                  </div>
                </TooltipContent>
              </Tooltip>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Bottom Luminous Panchang Quick Card (Desktop Expanded) */}
        <div className={cn('p-3 border-t border-border/70 shrink-0', collapsed ? 'hidden' : 'hidden lg:block')}>
          <button
            type="button"
            onClick={onOpenDateCity}
            className="w-full text-left rounded-xl p-3 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/15 dark:from-amber-500/15 dark:via-indigo-500/15 dark:to-rose-500/15 border border-orange-300/60 dark:border-amber-400/25 hover:border-orange-400 transition-colors flex flex-col gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-orange-700 dark:text-amber-300">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{isEn ? city.nameEn : city.nameHi}</span>
              </span>
              <span className="font-mono tabular-nums shrink-0">{compactDate}</span>
            </div>
            <div className="text-xs font-semibold text-foreground truncate">{tithiName}</div>
            <div className="text-[10px] text-muted-foreground font-mono tabular-nums flex items-center gap-1">
              <Sunrise className="h-3 w-3 text-amber-500 shrink-0" />
              <span>
                {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)}
              </span>
            </div>
          </button>
        </div>
      </aside>
    </TooltipProvider>
  );
};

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
  effectiveMode,
  onSwitchToSimple,
}) => {
  const isEn = languageMode === 'en';
  const prefersReducedMotion = useReducedMotion();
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
    autoTheme,
    isPageFullscreen,
    togglePageFullscreen,
    appMode,
    setAppMode,
  } = useAppSettings();
  const displayAppMode = effectiveMode ?? appMode;
  const handleSelectSimpleMode = () => {
    if (onSwitchToSimple) onSwitchToSimple();
    else setAppMode('simple');
  };
  const { user, isSignedIn, syncStatus, signInWithGoogle, syncNow } = useCloudSync();
  const {
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    setIsProfileEditorOpen,
  } = useUserProfile();
  const { showToast } = useToast();
  const { isPlaying: isSoundscapePlaying, togglePlay: toggleSoundscapePlay } = useAmbientAudio();

  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const activeNavMeta = useMemo(
    () => WORKSPACE_NAV_ITEMS.find((i) => isTabActive(activeTab, i.id)) ?? WORKSPACE_NAV_ITEMS[0],
    [activeTab]
  );

  const displayAccountName =
    (isSignedIn && user?.displayName?.trim()) ||
    profile.name.trim() ||
    (isEn ? 'Vedic Seeker' : 'साधक');

  const handleExportCompanion = () => {
    const json = exportCompanionPreferencesBundle();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astropi-companion-backup-${formatDateParam(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(isEn ? 'Companion preferences exported (.json)' : 'सभी व्यक्तिगत प्राथमिकताएँ बैकअप हुईं', {
      tone: 'success',
    });
  };

  const handleImportCompanion = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast(
        isEn ? 'File is too large (max 5 MB).' : 'फ़ाइल का आकार ५ MB से अधिक है।',
        { tone: 'warning' }
      );
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      showToast(
        isEn ? 'Could not read the selected file.' : 'चुनी गई फ़ाइल पढ़ी नहीं जा सकी।',
        { tone: 'error' }
      );
    };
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

  const tithiName = panchang.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '';
  const mobileIsMoreActive = !MOBILE_PRIMARY_IDS.some((id) => isTabActive(activeTab, id));
  const formattedVikramSamvat = formatDigits(String(panchang.vikramSamvat), numeralStyle);

  return (
    <>
      {/* Vibrant Spectrum Top Accent Hairline */}
      <div className="h-[3px] w-full bg-gradient-to-r from-amber-500 via-rose-500 via-fuchsia-500 via-indigo-500 to-emerald-500 shrink-0 print:hidden" />

      {/* Desktop / Tablet Panchang Live Ticker Strip (hidden on mobile to honor <=15% sticky height cap) */}
      {!isPageFullscreen && (
        <div className="hidden md:flex bg-gradient-to-r from-amber-50 via-orange-50/90 to-rose-50/80 dark:from-[#151934] dark:via-[#1A1F40] dark:to-[#1E1636] border-b border-orange-200/70 dark:border-indigo-500/25 text-xs py-1.5 px-4 lg:px-6 items-center justify-between gap-4 shrink-0 print:hidden">
          <div className="inline-flex items-center gap-2.5 min-w-0 overflow-hidden">
            <span className="inline-flex items-center gap-1.5 font-semibold text-orange-900 dark:text-amber-200 whitespace-nowrap">
              <Sunrise className="h-3.5 w-3.5 text-orange-500 dark:text-amber-400 shrink-0" />
              <span>
                {isEn
                  ? `Vikram Samvat ${formattedVikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${tithiName}`
                  : `विक्रम संवत् ${formattedVikramSamvat} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} · ${tithiName}`}
              </span>
            </span>
            <span className="text-orange-300 dark:text-indigo-500" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-300 truncate">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {isEn ? 'Caution: ' : 'आज की सावधानी: '}
                {cautions.length > 0
                  ? cautions.map((c) => `${c.titleHi} (${c.timeRangeHi})`).join(' · ')
                  : isEn
                    ? 'Auspicious day ahead'
                    : 'कोई विशेष अशुभ काल नहीं'}
              </span>
            </span>
          </div>

          {customTimeMinutes !== null && (
            <div className="inline-flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
              <span className="font-semibold">
                {isEn ? 'Simulated' : 'कस्टम समय'}: {formatTimeShortHi(customTimeMinutes)}
              </span>
              {onClearCustomTime && (
                <button
                  type="button"
                  onClick={onClearCustomTime}
                  className="underline font-sans font-bold hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Reset Live' : 'लाइव समय'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compact Sticky Top Bar (Mobile + Tablet + Laptop) */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 dark:bg-[#0B0D1C]/90 backdrop-blur-xl print:hidden">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Zone: Mobile Brand + Date/City Quick Stepper */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              aria-label="AstroPI Home"
              className="md:hidden flex items-center gap-1.5 shrink-0"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 via-orange-500 to-amber-400 text-white flex items-center justify-center shadow-md shadow-orange-500/25">
                <Sun className="w-4 h-4 stroke-[2.25]" />
              </span>
              <span className="hidden min-[400px]:inline font-headline font-bold text-base tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300 whitespace-nowrap">
                AstroPI
              </span>
            </button>

            {/* Desktop/Tablet Active Workspace Name */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <span
                className={cn(
                  'h-7 w-7 rounded-lg bg-gradient-to-tr text-white flex items-center justify-center shadow-sm',
                  activeNavMeta.activeGradient
                )}
              >
                <activeNavMeta.Icon className="h-4 w-4" />
              </span>
              <span className="font-headline font-bold text-base text-foreground whitespace-nowrap">
                {isEn ? activeNavMeta.en : activeNavMeta.hi}
              </span>
            </div>

            {/* Vibrant Date & City Switcher */}
            <div className="inline-flex items-center rounded-xl border border-orange-300/80 dark:border-amber-500/30 bg-gradient-to-r from-amber-50/90 to-orange-50/90 dark:from-amber-950/35 dark:to-indigo-950/40 text-orange-950 dark:text-amber-100 min-w-0 shrink overflow-hidden shadow-2xs">
              {onShiftDate && (
                <button
                  type="button"
                  onClick={() => onShiftDate(-1)}
                  aria-label={isEn ? 'Previous day' : 'पिछला दिन'}
                  className="px-1.5 sm:px-2 h-9 flex items-center justify-center hover:bg-orange-200/50 dark:hover:bg-amber-500/20 transition-colors shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenDateCity}
                className="flex items-center gap-1.5 px-2 sm:px-2.5 h-9 hover:bg-orange-200/50 dark:hover:bg-amber-500/20 transition-colors text-xs font-semibold whitespace-nowrap min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                title={isEn ? 'Change City, Date & Simulated Time' : 'स्थान, तिथि व समय बदलें'}
              >
                <MapPin className="h-3.5 w-3.5 text-orange-600 dark:text-amber-400 hidden sm:inline shrink-0" />
                <span className="truncate max-w-[74px] min-[420px]:max-w-[110px] sm:max-w-[140px]">
                  {isEn ? city.nameEn : city.nameHi}
                </span>
                <span className="text-orange-400 dark:text-amber-500" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums shrink-0">{compactDate}</span>
              </button>
              {onShiftDate && (
                <button
                  type="button"
                  onClick={() => onShiftDate(1)}
                  aria-label={isEn ? 'Next day' : 'अगला दिन'}
                  className="px-1.5 sm:px-2 h-9 flex items-center justify-center hover:bg-orange-200/50 dark:hover:bg-amber-500/20 transition-colors shrink-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {onResetToday && (isNotToday || customTimeMinutes !== null) && (
              <Button
                type="button"
                size="xs"
                variant="amber"
                onClick={onResetToday}
                className="h-8 px-2.5"
              >
                {isEn ? 'Today' : 'आज'}
              </Button>
            )}
          </div>

          {/* Right Zone: Search Command, Theme, Language, Fullscreen, Sync, Profile Drawer */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <RefreshAppButton className="w-9 h-9 max-sm:hidden" />
            {/* Clear Mode Switcher: "सरल | एडवांस" */}
            <div className="flex items-center rounded-full p-0.5 bg-muted/80 border border-border shadow-2xs shrink-0">
              <button
                type="button"
                onClick={handleSelectSimpleMode}
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-bold transition-colors min-h-[32px]',
                  displayAppMode === 'simple'
                    ? 'bg-theme-700 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                title={isEn ? 'Switch to Simple Mode' : 'सरल मोड (सरल १-पेज)'}
              >
                {isEn ? 'Simple' : 'सरल'}
              </button>
              <button
                type="button"
                onClick={() => setAppMode('advanced')}
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-bold transition-colors min-h-[32px]',
                  displayAppMode === 'advanced'
                    ? 'bg-theme-700 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                title={isEn ? 'Advanced Mode Active' : 'एडवांस मोड सक्रिय'}
              >
                {isEn ? 'Advanced' : 'एडवांस'}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenQuickJump}
              aria-label={isEn ? 'Quick Search (Ctrl+K)' : 'त्वरित खोज (Ctrl+K)'}
              className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border border-border bg-card hover:border-orange-400/80 dark:hover:border-amber-400/60 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <Search className="h-4 w-4 text-orange-500 dark:text-amber-400" />
              <span className="hidden xl:inline">{isEn ? 'Quick Jump' : 'त्वरित खोज'}</span>
              <kbd className="hidden xl:inline font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md bg-muted border border-border text-foreground/80">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDarkMode ? 'Switch to Light mode' : 'Switch to Dark mode'}
              title={isDarkMode ? 'Surya Utsav (Light)' : 'Nakshatra Deep (Dark)'}
              className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-xl border border-border bg-card hover:border-orange-400/80 text-amber-600 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-indigo-950/60 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onCycleLanguage}
              aria-label={isEn ? 'Switch Language' : 'भाषा बदलें'}
              title={`${isEn ? 'Language' : 'भाषा'}: ${langBadge}`}
              className="hidden md:inline-flex items-center gap-1 h-9 px-2.5 rounded-xl border border-border bg-card hover:border-indigo-400 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/50 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{langBadge}</span>
            </button>

            <button
              type="button"
              onClick={togglePageFullscreen}
              aria-pressed={isPageFullscreen}
              aria-label={isPageFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className={cn(
                'hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-xl border transition-colors shrink-0',
                isPageFullscreen
                  ? 'bg-rose-600 text-white border-transparent shadow-sm'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground hover:border-orange-400/80'
              )}
            >
              {isPageFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <div className="hidden sm:flex items-center gap-1.5">
              <PWAInstallButton languageMode={languageMode} variant="header" />
              {CLOUD_LOGIN_ENABLED && (
                <CloudSyncPopover
                  languageMode={languageMode}
                  onOpenCloudSettings={onOpenCloudSettings}
                />
              )}
            </div>

            {/* Profile & Preferences Slide-Over Trigger */}
            <button
              type="button"
              onClick={() => setProfileSheetOpen(true)}
              aria-label={isEn ? 'Open Account & Preferences' : 'प्रोफ़ाइल व सेटिंग्स खोलें'}
              title={displayAccountName}
              className="h-9 w-9 rounded-xl bg-gradient-to-tr from-rose-500/15 via-orange-500/15 to-amber-500/20 dark:from-indigo-500/25 dark:to-amber-500/25 border border-orange-300/80 dark:border-amber-400/40 text-rose-700 dark:text-amber-300 flex items-center justify-center overflow-hidden hover:scale-105 transition-transform motion-reduce:transition-none shrink-0"
            >
              {isSignedIn && user?.photoURL && !avatarLoadError ? (
                <img
                  src={user.photoURL}
                  alt={displayAccountName}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={() => setAvatarLoadError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserCircle2 className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Account, Appearance & Quick Preferences Radix Sheet */}
      <Sheet open={profileSheetOpen} onOpenChange={setProfileSheetOpen}>
        <SheetContent side="right" className="overflow-y-auto overscroll-contain">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 text-white flex items-center justify-center">
                <UserCircle2 className="h-4 w-4" />
              </span>
              <span className="truncate">{displayAccountName}</span>
            </SheetTitle>
            <SheetDescription>
              {isSignedIn
                ? user?.email || (isEn ? 'Cloud Sync Active' : 'क्लाउड सिंक सक्रिय')
                : isEn
                  ? `${profile.name} · Offline-first session`
                  : `${profile.name} · स्थानीय सत्र`}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-4 mt-4 pb-6">
            {/* Cloud Sync / Sign-in Banner */}
            {CLOUD_LOGIN_ENABLED && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-fuchsia-500/10 border border-indigo-300/60 dark:border-indigo-500/30 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">
                  {isSignedIn
                    ? isEn
                      ? 'Cloud Sync Connected'
                      : 'क्लाउड सिंक सक्रिय'
                    : isEn
                      ? 'Sync across devices'
                      : 'सभी डिवाइस पर सिंक करें'}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {isSignedIn
                    ? isEn
                      ? 'Kundali, notes & preferences backed up'
                      : 'कुंडली व नोट्स सुरक्षित'
                    : isEn
                      ? 'Sign in with Google for instant backup'
                      : 'तुरंत बैकअप हेतु Google साइन-इन'}
                </div>
              </div>
              {isSignedIn ? (
                <Button
                  size="xs"
                  variant="vibrant"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => void syncNow()}
                >
                  {syncStatus === 'syncing'
                    ? isEn
                      ? 'Syncing...'
                      : 'सिंक...'
                    : isEn
                      ? 'Sync Now'
                      : 'सिंक करें'}
                </Button>
              ) : (
                <Button
                  size="xs"
                  variant="vibrant"
                  onClick={() => {
                    setProfileSheetOpen(false);
                    void signInWithGoogle();
                  }}
                >
                  {isEn ? 'Sign In' : 'साइन-इन'}
                </Button>
              )}
            </div>
            )}

            {/* Quick Action Tiles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  setIsProfileEditorOpen(true);
                  onSelectTab('kundali');
                }}
                className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/35 hover:brightness-95 text-left flex flex-col gap-1 transition-all motion-reduce:transition-none"
              >
                <UserPen className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
                <span className="text-xs font-bold text-foreground">
                  {isEn ? 'Birth Profile' : 'जन्म कुंडली'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onOpenShareStudio();
                }}
                className="p-3 rounded-xl border border-orange-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/35 hover:brightness-95 text-left flex flex-col gap-1 transition-all motion-reduce:transition-none"
              >
                <Share2 className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                <span className="text-xs font-bold text-foreground">
                  {isEn ? 'Share Studio' : 'शेयर कार्ड'}
                </span>
              </button>

              {onOpenWhatsAppBulletin && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileSheetOpen(false);
                    onOpenWhatsAppBulletin();
                  }}
                  className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/35 hover:brightness-95 text-left flex flex-col gap-1 transition-all motion-reduce:transition-none"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                  <span className="text-xs font-bold text-foreground">
                    {isEn ? 'WhatsApp Daily' : 'व्हाट्सऐप बुलेटिन'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  toggleSoundscapePlay();
                }}
                className="p-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/35 hover:brightness-95 text-left flex flex-col gap-1 transition-all motion-reduce:transition-none"
              >
                <Music2 className="h-4 w-4 text-rose-600 dark:text-rose-300" />
                <span className="text-xs font-bold text-foreground">
                  {isEn ? 'Soundscapes' : 'वैदिक नाद'}:{' '}
                  {isSoundscapePlaying ? (isEn ? 'On' : 'चालू') : isEn ? 'Off' : 'बंद'}
                </span>
              </button>
            </div>

            {/* Family Profile Switcher */}
            {savedProfiles.length > 1 && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-sheet-family-select" className="text-xs font-bold text-muted-foreground">
                  {isEn ? 'Active Family Chart' : 'सक्रिय परिवार कुंडली'}
                </label>
                <select
                  id="profile-sheet-family-select"
                  value={activeProfileId}
                  onChange={(e) => {
                    triggerHaptic('light');
                    selectFamilyProfile(e.target.value);
                    showToast(
                      isEn ? 'Switched active family Kundali' : 'सक्रिय परिवार कुंडली बदली गई',
                      { tone: 'success' }
                    );
                  }}
                  className="h-10 px-3 rounded-xl border border-input bg-card text-xs font-semibold text-foreground"
                >
                  {savedProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.relationHi})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* मोबाइल पर ऊपर की पट्टी में जगह नहीं, इसलिए रिफ्रेश यहाँ */}
            <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-1 text-sm font-medium">
              <span>{isEn ? 'Refresh the site' : 'साइट रिफ्रेश करें'}</span>
              <RefreshAppButton />
            </div>
            {/* Mode Switcher inside Menu: "सरल | एडवांस" */}
            <div className="flex items-center justify-between p-3 rounded-2xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-foreground">
                  {isEn ? 'App Mode' : 'ऐप मोड'}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {displayAppMode === 'simple'
                    ? isEn
                      ? 'Simple 1-Page View'
                      : 'सरल १-पेज मोड'
                    : isEn
                      ? 'Full Advanced Workspace'
                      : 'एडवांस संपूर्ण वर्कस्पेस'}
                </span>
              </div>
              <div className="flex items-center rounded-full p-0.5 bg-background border border-border shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectSimpleMode();
                    setProfileSheetOpen(false);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-bold transition-colors min-h-[32px]',
                    displayAppMode === 'simple'
                      ? 'bg-theme-700 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isEn ? 'Simple' : 'सरल'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAppMode('advanced');
                    setProfileSheetOpen(false);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-bold transition-colors min-h-[32px]',
                    displayAppMode === 'advanced'
                      ? 'bg-theme-700 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isEn ? 'Advanced' : 'एडवांस'}
                </button>
              </div>
            </div>

            <Separator />

            {/* Appearance Controls */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold flex items-center gap-2">
                  {isDarkMode ? <Moon className="h-4 w-4 text-amber-400" /> : <Sun className="h-4 w-4 text-orange-500" />}
                  {isDarkMode
                    ? isEn
                      ? 'Nakshatra Deep (Dark)'
                      : 'नक्षत्र दीप (डार्क)'
                    : isEn
                      ? 'Surya Utsav (Light)'
                      : 'सूर्य उत्सव (लाइट)'}
                </span>
                <Switch checked={isDarkMode} onCheckedChange={onToggleTheme} aria-label="Toggle dark mode" />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold flex items-center gap-2">
                  <Languages className="h-4 w-4 text-indigo-500" />
                  {isEn ? 'Language' : 'भाषा'}: {langBadge}
                </span>
                <Button size="xs" variant="outline" onClick={onCycleLanguage}>
                  {isEn ? 'Switch' : 'बदलें'}
                </Button>
              </div>

              {/* Vibrant Accent Palette Picker */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold flex items-center gap-1.5 text-muted-foreground">
                  <Palette className="h-3.5 w-3.5" />
                  {isEn ? 'Theme' : 'थीम'}
                </span>
                <AutoThemeOption />
                <div className="grid grid-cols-4 gap-1.5">
                  {ACCENT_PALETTES.map((pal) => {
                    const active = !autoTheme && accentPalette === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          triggerHaptic('light');
                          setAccentPalette(pal.id);
                        }}
                        className={cn(
                          'py-2 px-1 rounded-xl border flex flex-col items-center gap-1 transition-all',
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-amber-500/15 shadow-xs'
                            : 'border-border hover:border-orange-300'
                        )}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                          style={{ backgroundColor: isDarkMode ? pal.swatchDark : pal.swatchLight }}
                        />
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {(isEn ? pal.labelEn : pal.labelHi).split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Text Scale */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-muted-foreground">
                  {isEn ? 'Text Size' : 'अक्षर आकार'}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['100', '112.5', '125'] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => setTextScale(scale)}
                      className={cn(
                        'py-2 rounded-xl text-xs font-bold transition-all',
                        textScale === scale
                          ? 'bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-sm'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      )}
                    >
                      {scale === '100' ? 'A−' : scale === '112.5' ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Separator />

            {/* Accessibility & Reading Switches */}
            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'Expert Depth Mode' : 'विशेषज्ञ मोड'}</span>
                <Switch checked={uiMode === 'expert'} onCheckedChange={toggleUiMode} aria-label={isEn ? 'Toggle Expert Depth Mode' : 'विशेषज्ञ मोड बदलें'} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'High Contrast' : 'उच्च कंट्रास्ट'}</span>
                <Switch checked={highContrast} onCheckedChange={toggleHighContrast} aria-label={isEn ? 'Toggle High Contrast' : 'उच्च कंट्रास्ट बदलें'} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'Calm Focus Width' : 'एकाग्र पठन चौड़ाई'}</span>
                <Switch checked={zenReading} onCheckedChange={toggleZenReading} aria-label={isEn ? 'Toggle Calm Focus Width' : 'एकाग्र पठन चौड़ाई बदलें'} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'Reduced Motion' : 'कम एनीमेशन'}</span>
                <Switch checked={reducedMotion} onCheckedChange={toggleReducedMotion} aria-label={isEn ? 'Toggle Reduced Motion' : 'कम एनीमेशन बदलें'} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'Devanagari Numerals (१२३)' : 'देवनागरी अंक (१२३)'}</span>
                <Switch checked={numeralStyle === 'devanagari'} onCheckedChange={toggleNumeralStyle} aria-label={isEn ? 'Toggle Devanagari Numerals' : 'देवनागरी अंक बदलें'} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">{isEn ? 'Simple + Lal Kitab Style' : 'सरल + लाल किताब शैली'}</span>
                <Switch checked={narrationStyle === 'layman'} onCheckedChange={toggleNarrationStyle} aria-label={isEn ? 'Toggle Simple + Lal Kitab Style' : 'सरल + लाल किताब शैली बदलें'} />
              </div>
            </div>

            <Separator />

            {/* Tools & Links */}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onOpenGlossary();
                }}
                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-muted flex items-center gap-2.5 transition-colors"
              >
                <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>{isEn ? 'Vedic Astrology Glossary' : 'वैदिक ज्योतिष शब्दकोश'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onOpenCloudSettings();
                }}
                className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-muted flex items-center gap-2.5 transition-colors"
              >
                <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isEn ? 'Local Database & Backup' : 'स्थानीय डेटाबेस व बैकअप'}</span>
              </button>

              {onOpenUpgrades && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileSheetOpen(false);
                    onOpenUpgrades();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-muted flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span>{isEn ? '1,000 Upgrades Explorer' : '१,००० लागू सुधार'}</span>
                  </span>
                  <kbd className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-muted">Alt+U</kbd>
                </button>
              )}

              {onOpenShortcuts && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileSheetOpen(false);
                    onOpenShortcuts();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold hover:bg-muted flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Keyboard className="h-4 w-4 text-sky-500" />
                    <span>{isEn ? 'Keyboard Shortcuts' : 'कीबोर्ड शॉर्टकट'}</span>
                  </span>
                  <kbd className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-muted">?</kbd>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={handleExportCompanion} className="w-full">
                  <Download className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Export' : 'निर्यात'}</span>
                </Button>
                <label className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:bg-muted cursor-pointer transition-colors">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Import' : 'आयात'}</span>
                  <input aria-label="Input in App Shell Header" type="file" accept="application/json" onChange={handleImportCompanion} className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/50 dark:focus-visible:ring-dark-primary/50" />
                </label>
              </div>

              <Button
                variant="default"
                className="w-full mt-2"
                onClick={() => {
                  setProfileSheetOpen(false);
                  onSelectTab('settings');
                }}
              >
                <Settings className="h-4 w-4" />
                <span>{isEn ? 'All Settings & Preferences' : 'पूर्ण सेटिंग्स खोलें'}</span>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Mobile Floating Frosted-Glass Island Dock with Spring-Gliding Active Pill */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] pt-1 pointer-events-none print:hidden">
        <nav
          aria-label="Mobile Bottom Navigation"
          className="pointer-events-auto mx-auto max-w-lg rounded-2xl border border-orange-200/80 dark:border-indigo-500/35 bg-white dark:bg-[#0E122B] backdrop-blur-2xl px-1 py-1.5 grid grid-cols-6 gap-0.5 items-center shadow-[0_12px_36px_-6px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_40px_-6px_rgba(0,0,0,0.75)]"
        >
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = WORKSPACE_NAV_ITEMS.find((n) => n.id === id)!;
            const active = isTabActive(activeTab, id);
            const Icon = item.Icon;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(id);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center justify-center min-h-[46px] py-1 px-0.5 rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60',
                  active
                    ? 'text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="astropi-mobile-dock-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }
                    }
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-0 rounded-xl bg-gradient-to-r shadow-md',
                      item.activeGradient,
                      item.glowClass
                    )}
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px]" />
                <span className="relative z-10 text-[9px] sm:text-[10px] font-bold leading-none mt-1 truncate max-w-full">
                  {isEn
                    ? item.id === 'observatory'
                      ? '3D Sky'
                      : item.en
                    : item.id === 'observatory'
                      ? 'वेधशाला'
                      : item.hi}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setMobileMoreOpen(true);
            }}
            aria-current={mobileIsMoreActive ? 'page' : undefined}
            aria-expanded={mobileMoreOpen}
            className={cn(
              'relative flex flex-col items-center justify-center min-h-[46px] py-1 px-0.5 rounded-xl transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60',
              mobileIsMoreActive
                ? 'text-white'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {mobileIsMoreActive && (
              <motion.span
                layoutId="astropi-mobile-dock-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }
                }
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 shadow-md shadow-purple-500/30"
              />
            )}
            <LayoutGrid className="relative z-10 h-5 w-5" />
            <span className="relative z-10 text-[10px] font-bold leading-none mt-1">
              {isEn ? 'Explore' : 'अन्य'}
            </span>
          </button>
        </nav>
      </div>

      {/* Mobile Explore Bottom Sheet (Radix Sheet) */}
      <Sheet open={mobileMoreOpen} onOpenChange={setMobileMoreOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto overscroll-contain">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-orange-500" />
              <span>{isEn ? 'Explore All Workspaces' : 'सभी अनुभाग व उपकरण'}</span>
            </SheetTitle>
            <SheetDescription>
              {isEn
                ? 'Jump to 3D Sky Observatory, Mind Psychology, Oracles, or Settings.'
                : '३D खगोल, मन-व्यवहार, भविष्य विद्या या सेटिंग्स तुरंत खोलें।'}
            </SheetDescription>
          </SheetHeader>

          <div className="grid grid-cols-2 gap-2.5 mt-4">
            {WORKSPACE_NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_IDS.includes(i.id)).map((item) => {
              const Icon = item.Icon;
              const active = isTabActive(activeTab, item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMobileMoreOpen(false);
                    onSelectTab(item.id);
                  }}
                  className={cn(
                    'p-3.5 rounded-2xl border text-left flex flex-col gap-1.5 transition-all active:scale-[0.98]',
                    active
                      ? `bg-gradient-to-br ${item.activeGradient} text-white border-transparent shadow-md`
                      : 'border-border bg-card hover:border-orange-300'
                  )}
                >
                  <span
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center',
                      active ? 'bg-white/20 text-white' : `${item.iconBg} ${item.iconText}`
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="font-bold text-sm">{isEn ? item.en : item.hi}</div>
                  <div className={cn('text-[11px] leading-snug', active ? 'text-white/85' : 'text-muted-foreground')}>
                    {isEn ? item.descEn : item.descHi}
                  </div>
                </button>
              );
            })}
          </div>

          <Separator className="my-4" />

          <div className="grid grid-cols-3 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMobileMoreOpen(false);
                onToggleTheme();
              }}
              className="flex-col h-14 gap-1 text-[11px]"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
              <span>{isDarkMode ? (isEn ? 'Light' : 'लाइट') : isEn ? 'Dark' : 'डार्क'}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMobileMoreOpen(false);
                onCycleLanguage();
              }}
              className="flex-col h-14 gap-1 text-[11px]"
            >
              <Languages className="h-4 w-4 text-indigo-500" />
              <span>{langBadge}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setMobileMoreOpen(false);
                onOpenShareStudio();
              }}
              className="flex-col h-14 gap-1 text-[11px]"
            >
              <Share2 className="h-4 w-4 text-rose-500" />
              <span>{isEn ? 'Share' : 'शेयर'}</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};
