import React, { useEffect, useMemo, useState } from 'react';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { MuhuratEventCategoryId } from '../../lib/vedicMuhuratCalendar';
import { UpcomingVedicEvent, getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import { PanchangSubViewId } from '../../lib/appRouter';
import { WorkspaceTabId } from '../../types/navigation';
import { AppLanguageMode, PANCHANG_SUB_I18N, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import {
  buildPanchangIcsFile,
  downloadTextFile,
  loadPinnedTools,
  togglePinnedTool,
  triggerHaptic,
} from '../../lib/uxEnhancements';
import { DailyRashifalView } from './DailyRashifalView';
import { MuhuratChoghadiyaView } from './MuhuratChoghadiyaView';
import { FullPanchangTableView } from './FullPanchangTableView';
import { CalendarFestivalsView } from './CalendarFestivalsView';
import { MuhuratCalendarView } from './MuhuratCalendarView';
import { PersonalMuhuratFinderView } from './PersonalMuhuratFinderView';
import { PanchapakshiSchedulerView } from './PanchapakshiSchedulerView';
import { PanchangComparisonView } from './PanchangComparisonView';
import { VratParanaCalculatorView } from './VratParanaCalculatorView';
import { LocalSkyDomeView } from './LocalSkyDomeView';
import { GrahanVakriTrackerView } from './GrahanVakriTrackerView';
import { TransitsDashboardSection } from '../kundali/TransitsDashboardSection';
import { DailyTimingSuitePanel } from './DailyTimingSuitePanel';


interface PanchangWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onShiftDate: (deltaDays: number) => void;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  subView?: PanchangSubViewId;
  onChangeSubView?: (subView: PanchangSubViewId) => void;
  onShareFestival?: (event: UpcomingVedicEvent) => void;
  onOpenKundaliProfile?: () => void;
  onOpenShareStudio?: () => void;
  onNavigate?: (tab: WorkspaceTabId) => void;
}

const SUB_TABS: { id: PanchangSubViewId; icon: string }[] = [
  { id: 'summary', icon: 'auto_awesome' },
  { id: 'muhurat', icon: 'schedule' },
  { id: 'table', icon: 'table_rows' },
  { id: 'calendar', icon: 'calendar_month' },
  { id: 'muhurat-calendar', icon: 'celebration' },
  { id: 'personal-muhurat', icon: 'group_add' },
  { id: 'panchapakshi', icon: 'flutter_dash' },
  { id: 'compare-dates', icon: 'compare_arrows' },
  { id: 'vrat-parana', icon: 'hourglass_bottom' },
  { id: 'sky-dome', icon: 'nights_stay' },
  { id: 'grahan-vakri', icon: 'contrast' },
  { id: 'gochar', icon: 'timeline' },
];

export const PanchangWorkspace: React.FC<PanchangWorkspaceProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
  onShiftDate,
  nowMinutes,
  languageMode,
  subView: controlledSubView,
  onChangeSubView,
  onShareFestival,
  onOpenKundaliProfile,
  onOpenShareStudio,
  onNavigate,
}) => {
  const { isPageFullscreen } = useAppSettings();
  const { showToast } = useToast();
  const [internalSubView, setInternalSubView] = useState<PanchangSubViewId>(
    controlledSubView ?? 'summary'
  );
  const subView = controlledSubView ?? internalSubView;

  useEffect(() => {
    if (controlledSubView) {
      setInternalSubView(controlledSubView);
    }
  }, [controlledSubView]);

  const setSubView = (next: PanchangSubViewId) => {
    setInternalSubView(next);
    onChangeSubView?.(next);
  };

  const [muhuratCategory, setMuhuratCategory] = useState<MuhuratEventCategoryId | undefined>(
    undefined
  );
  const [subSearch, setSubSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedTools('panchang'));
  const [timingSuiteCollapsed, setTimingSuiteCollapsed] = useState<boolean>(false);

  const PANCHANG_CATEGORIES = useMemo(
    () => [
      {
        id: 'daily' as const,
        labelHi: 'दैनिक व मुहूर्त',
        labelEn: 'Today & Muhurat',
        icon: 'auto_awesome',
        tabs: ['summary', 'muhurat', 'table', 'panchapakshi'] as PanchangSubViewId[],
      },
      {
        id: 'calendars' as const,
        labelHi: 'पर्व, व्रत व मिलान',
        labelEn: 'Calendars & Match',
        icon: 'calendar_month',
        tabs: [
          'calendar',
          'muhurat-calendar',
          'personal-muhurat',
          'vrat-parana',
          'compare-dates',
        ] as PanchangSubViewId[],
      },
      {
        id: 'sky' as const,
        labelHi: 'आकाश, ग्रहण व गोचर',
        labelEn: 'Sky & Transits',
        icon: 'nights_stay',
        tabs: ['sky-dome', 'grahan-vakri', 'gochar'] as PanchangSubViewId[],
      },
    ],
    []
  );

  const [activeCategoryId, setActiveCategoryId] = useState<'daily' | 'calendars' | 'sky'>(() => {
    if (
      ['calendar', 'muhurat-calendar', 'personal-muhurat', 'vrat-parana', 'compare-dates'].includes(
        controlledSubView ?? 'summary'
      )
    ) {
      return 'calendars';
    }
    if (['sky-dome', 'grahan-vakri', 'gochar'].includes(controlledSubView ?? 'summary')) {
      return 'sky';
    }
    return 'daily';
  });

  useEffect(() => {
    const found = PANCHANG_CATEGORIES.find((cat) => cat.tabs.includes(subView));
    if (found) {
      setActiveCategoryId(found.id);
    }
  }, [subView, PANCHANG_CATEGORIES]);

  const tabMetaMap = useMemo(() => new Map(SUB_TABS.map((t) => [t.id, t])), []);
  const activeCategoryTabs = useMemo(() => {
    const cat = PANCHANG_CATEGORIES.find((c) => c.id === activeCategoryId) ?? PANCHANG_CATEGORIES[0];
    return cat.tabs
      .map((id) => tabMetaMap.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [PANCHANG_CATEGORIES, activeCategoryId, tabMetaMap]);

  const displayedTabs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return activeCategoryTabs;
    return SUB_TABS.filter((tab) => {
      const i18n = PANCHANG_SUB_I18N[tab.id];
      return (
        tab.id.toLowerCase().includes(q) ||
        i18n.en.toLowerCase().includes(q) ||
        i18n.hi.toLowerCase().includes(q) ||
        i18n.hinglish.toLowerCase().includes(q)
      );
    });
  }, [activeCategoryTabs, subSearch]);

  const activeSubLabel = PANCHANG_SUB_I18N[subView][languageMode];
  const isEn = languageMode === 'en';
  const isCurrentPinned = pinnedIds.includes(subView);

  const daylightMins = Math.max(0, Math.round(panchang.sunsetMinutes - panchang.sunriseMinutes));
  const daylightH = Math.floor(daylightMins / 60);
  const daylightM = daylightMins % 60;
  const abhijitWindow = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuWindow = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const inRahuNow =
    Boolean(rahuWindow) &&
    nowMinutes >= rahuWindow!.startMinutes &&
    nowMinutes < rahuWindow!.endMinutes;
  const inAbhijitNow =
    Boolean(abhijitWindow) &&
    nowMinutes >= abhijitWindow!.startMinutes &&
    nowMinutes < abhijitWindow!.endMinutes;

  const handleTogglePin = (id: PanchangSubViewId) => {
    const next = togglePinnedTool('panchang', id);
    setPinnedIds(next);
    triggerHaptic('light');
    showToast(
      next.includes(id)
        ? isEn
          ? 'Pinned to Panchang quick bar'
          : 'पंचांग त्वरित पट्टी में पिन किया गया'
        : isEn
          ? 'Removed from pinned views'
          : 'पिन सूची से हटाया गया',
      'info'
    );
  };

  const handleResetToday = () => {
    onSelectDate(new Date());
    triggerHaptic('light');
  };

  const handleJumpNextEkadashi = () => {
    const upcoming = getUpcomingVedicFestivals(selectedDate, panchang.city, 45);
    const ekadashi = upcoming.find(
      (ev) =>
        ev.titleHi.includes('एकादशी') ||
        ev.id.toLowerCase().includes('ekadashi')
    );
    if (ekadashi) {
      onSelectDate(new Date(ekadashi.date));
      triggerHaptic('success');
      showToast(
        isEn
          ? `Jumped to ${ekadashi.titleHi} (${ekadashi.date.toLocaleDateString()})`
          : `${ekadashi.titleHi} (${ekadashi.date.toLocaleDateString()}) पर पहुँचे`,
        'success'
      );
    } else {
      showToast(
        isEn ? 'No Ekadashi found in next 45 days' : 'अगले ४५ दिनों में एकादशी नहीं मिली',
        'info'
      );
    }
  };

  const handleCopyFullPanchang = async () => {
    const tithi = panchang.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '';
    const nak = panchang.limbs.find((l) => l.key === 'nakshatra')?.nameHi ?? '';
    const yoga = panchang.limbs.find((l) => l.key === 'yoga')?.nameHi ?? '';
    const karana = panchang.limbs.find((l) => l.key === 'karana')?.nameHi ?? '';
    const summary = [
      `AstroPI Panchang — ${isEn ? panchang.city.nameEn : panchang.city.nameHi} (${selectedDate.toLocaleDateString()})`,
      `Tithi: ${tithi} (${panchang.pakshaHi})`,
      `Nakshatra: ${nak} · Chandra Rashi: ${panchang.chandraRashiHi}`,
      `Yoga: ${yoga} · Karana: ${karana}`,
      `Sunrise: ${formatTimeShortHi(panchang.sunriseMinutes)} · Sunset: ${formatTimeShortHi(panchang.sunsetMinutes)} (${daylightH}h ${daylightM}m)`,
      abhijitWindow
        ? `Abhijit Muhurat: ${formatTimeShortHi(abhijitWindow.startMinutes)} – ${formatTimeShortHi(abhijitWindow.endMinutes)}`
        : '',
      rahuWindow
        ? `Rahu Kaal: ${formatTimeShortHi(rahuWindow.startMinutes)} – ${formatTimeShortHi(rahuWindow.endMinutes)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      triggerHaptic('success');
      showToast(isEn ? 'Daily Panchang copied!' : 'दैनिक पंचांग कॉपी हो गया!', 'success');
    } catch {
      showToast(isEn ? 'Copy failed' : 'कॉपी विफल रहा', 'error');
    }
  };

  const handleExportMuhuratsIcs = () => {
    const cityLabel = panchang.city.nameEn || panchang.city.nameHi;
    const windows = [
      ...(abhijitWindow
        ? [
            {
              title: `Abhijit Muhurat (${cityLabel})`,
              startMinutes: abhijitWindow.startMinutes,
              endMinutes: abhijitWindow.endMinutes,
              description: `Auspicious midday Muhurat window · ${panchang.pakshaHi}`,
            },
          ]
        : []),
      ...(rahuWindow
        ? [
            {
              title: `Rahu Kaal Caution (${cityLabel})`,
              startMinutes: rahuWindow.startMinutes,
              endMinutes: rahuWindow.endMinutes,
              description: 'Avoid initiating major new ventures during Rahu Kaal.',
            },
          ]
        : []),
      {
        title: `Sunrise Sandhya (${cityLabel})`,
        startMinutes: Math.max(0, panchang.sunriseMinutes - 24),
        endMinutes: panchang.sunriseMinutes + 24,
        description: `Local sunrise at ${formatTimeShortHi(panchang.sunriseMinutes)}`,
      },
    ];
    const ics = buildPanchangIcsFile(selectedDate, cityLabel, windows);
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    downloadTextFile(`astropi-panchang-${y}-${m}-${d}.ics`, ics, 'text/calendar;charset=utf-8');
    triggerHaptic('success');
    showToast(
      isEn ? 'Muhurat calendar (.ics) exported!' : 'मुहूर्त कैलेंडर (.ics) डाउनलोड हुआ!',
      'success'
    );
  };

  const handleOpenMuhuratCalendar = (cat?: MuhuratEventCategoryId) => {
    setMuhuratCategory(cat);
    setSubView('muhurat-calendar');
  };

  const handleInspectDateInTable = (date: Date) => {
    onSelectDate(date);
    setSubView('table');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Structured 3-Category Segmented Strip + Single-Row Scrollable Sub-View Tabs */}
      <section
        className={`md:sticky ${
          isPageFullscreen
            ? 'md:top-14 -mx-2.5 sm:-mx-4 lg:-mx-6 px-2.5 sm:px-4 lg:px-5'
            : 'md:top-16 -mx-4 lg:-mx-6 px-4 lg:px-5'
        } z-25 bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant shadow-2xs py-2.5 flex flex-col gap-2`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={pickLang(languageMode, 'पंचांग अनुभाग', 'Panchang Categories')}
            className="inline-flex max-w-full items-center p-1 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container gap-1 overflow-x-auto no-scrollbar"
          >
            {PANCHANG_CATEGORIES.map((cat) => {
              const selected = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategoryId(cat.id);
                    if (!cat.tabs.includes(subView)) {
                      setSubView(cat.tabs[0]);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span>{isEn ? cat.labelEn : cat.labelHi}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Cross-category instant search across all 12 Panchang views */}
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[14px] text-light-on-surface-variant absolute left-2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSubSearch('');
                }}
                placeholder={isEn ? 'Find view...' : 'विभाग खोजें...'}
                aria-label={isEn ? 'Search Panchang views' : 'पंचांग विभाग खोजें'}
                className="h-7 w-28 sm:w-36 pl-7 pr-6 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[11px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-emerald-600"
              />
              {subSearch && (
                <button
                  type="button"
                  onClick={() => setSubSearch('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-1.5 text-light-on-surface-variant hover:text-emerald-600"
                >
                  <span className="material-symbols-outlined text-[13px]">close</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleTogglePin(subView)}
              title={isCurrentPinned ? (isEn ? 'Unpin this view' : 'पिन हटाएँ') : (isEn ? 'Pin this view' : 'इस विभाग को पिन करें')}
              aria-pressed={isCurrentPinned}
              className={`h-7 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                isCurrentPinned
                  ? 'border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-emerald-600'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">push_pin</span>
              <span className="hidden md:inline">{isCurrentPinned ? (isEn ? 'Pinned' : 'पिन') : (isEn ? 'Pin' : 'पिन')}</span>
            </button>

            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hidden lg:inline">
              {activeSubLabel}
            </span>
            <div className="inline-flex items-center gap-1 shrink-0">
              {(() => {
                const idx = SUB_TABS.findIndex((t) => t.id === subView);
                const prevTab = idx > 0 ? SUB_TABS[idx - 1] : SUB_TABS[SUB_TABS.length - 1];
                const nextTab = idx >= 0 && idx < SUB_TABS.length - 1 ? SUB_TABS[idx + 1] : SUB_TABS[0];
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setSubView(prevTab.id)}
                      title={PANCHANG_SUB_I18N[prevTab.id][languageMode]}
                      aria-label={isEn ? 'Previous Panchang view' : 'पिछला पंचांग विभाग'}
                      className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-emerald-500 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
                      {idx + 1}/{SUB_TABS.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubView(nextTab.id)}
                      title={PANCHANG_SUB_I18N[nextTab.id][languageMode]}
                      aria-label={isEn ? 'Next Panchang view' : 'अगला पंचांग विभाग'}
                      className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-emerald-500 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Pinned Quick-Access Row */}
        {pinnedIds.length > 0 && !subSearch && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
            <span className="text-[10px] uppercase tracking-wide font-semibold text-light-on-surface-variant shrink-0 inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-emerald-600">push_pin</span>
              {isEn ? 'Pinned:' : 'पिन:'}
            </span>
            {pinnedIds.map((pid) => {
              const id = pid as PanchangSubViewId;
              const label = PANCHANG_SUB_I18N[id]?.[languageMode];
              if (!label) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubView(id)}
                  className={`px-2 py-0.5 rounded border whitespace-nowrap shrink-0 font-semibold ${
                    subView === id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-600'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label="Panchang Sub-Views"
        >
          {displayedTabs.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-light-on-surface-variant py-1">
              <span>{isEn ? `No views matched "${subSearch}".` : `"${subSearch}" से कोई विभाग नहीं मिला।`}</span>
              <button
                type="button"
                onClick={() => setSubSearch('')}
                className="text-emerald-600 font-semibold hover:underline"
              >
                {isEn ? 'Reset' : 'रीसेट'}
              </button>
            </div>
          ) : (
            displayedTabs.map((tab) => {
              const isSelected = subView === tab.id;
              const label = PANCHANG_SUB_I18N[tab.id][languageMode];
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSubView(tab.id);
                    if (subSearch) setSubSearch('');
                  }}
                  className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm font-bold'
                      : 'border border-emerald-200/70 dark:border-emerald-800/60 bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[15px] ${
                      isSelected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  <span>{label}</span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Live Solar, Muhurat Context Ribbon + Quick Date Stepper + Copy / ICS / Print Actions */}
      <section
        aria-label={isEn ? 'Solar context and quick date tools' : 'सूर्य समय व त्वरित तिथि उपकरण'}
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums">
          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Sun' : 'सूर्य'}: {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)} ({daylightH}h {daylightM}m)
          </span>
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {panchang.pakshaHi} · {panchang.chandraRashiHi}
          </span>
          <span
            className={`font-semibold ${
              inRahuNow
                ? 'text-rose-700 dark:text-rose-300'
                : inAbhijitNow
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-light-primary dark:text-dark-primary'
            }`}
          >
            {inRahuNow
              ? isEn
                ? 'Rahu Kaal Active'
                : 'राहुकाल सक्रिय'
              : inAbhijitNow
                ? isEn
                  ? 'Abhijit Muhurat Live'
                  : 'अभिजीत मुहूर्त सक्रिय'
                : abhijitWindow
                  ? `${isEn ? 'Abhijit' : 'अभिजीत'} ${formatTimeShortHi(abhijitWindow.startMinutes)}`
                  : `${isEn ? 'Noon' : 'मध्याह्न'} ${formatTimeShortHi(panchang.solarNoonMinutes)}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-0.5 text-[11px]">
            <button type="button" onClick={() => onShiftDate(-7)} className="px-1.5 py-0.5 rounded hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high font-mono">
              -7d
            </button>
            <button type="button" onClick={() => onShiftDate(-1)} className="px-1.5 py-0.5 rounded hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high font-mono">
              -1d
            </button>
            <button type="button" onClick={handleResetToday} className="px-2 py-0.5 rounded font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high">
              {isEn ? 'Today' : 'आज'}
            </button>
            <button type="button" onClick={() => onShiftDate(1)} className="px-1.5 py-0.5 rounded hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high font-mono">
              +1d
            </button>
            <button type="button" onClick={() => onShiftDate(7)} className="px-1.5 py-0.5 rounded hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high font-mono">
              +7d
            </button>
          </div>

          <button
            type="button"
            onClick={handleJumpNextEkadashi}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-600 text-[11px] font-semibold whitespace-nowrap"
          >
            {isEn ? 'Next Ekadashi' : 'अगली एकादशी'}
          </button>
          <button
            type="button"
            onClick={handleCopyFullPanchang}
            title={isEn ? 'Copy full daily Panchang' : 'संपूर्ण दैनिक पंचांग कॉपी करें'}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-600 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[14px]">content_copy</span>
            <span className="hidden sm:inline">{isEn ? 'Copy' : 'कॉपी'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportMuhuratsIcs}
            title={isEn ? 'Export Muhurat & Rahu Kaal .ics calendar' : 'मुहूर्त व राहुकाल .ics कैलेंडर डाउनलोड करें'}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-600 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[14px]">event_available</span>
            <span>.ICS</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title={isEn ? 'Print Panchang sheet' : 'पंचांग पृष्ठ प्रिंट करें'}
            className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-emerald-600 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[14px]">print</span>
          </button>
          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:bg-emerald-700"
            >
              <span className="material-symbols-outlined text-[14px]">share</span>
              <span className="hidden sm:inline">{isEn ? 'Share' : 'शेयर'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Active Sub-View Content */}
      {subView === 'summary' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setTimingSuiteCollapsed((v) => !v)}
              aria-expanded={!timingSuiteCollapsed}
              className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-700 dark:hover:text-emerald-300"
            >
              <span className="material-symbols-outlined text-[16px]">
                {timingSuiteCollapsed ? 'unfold_more' : 'unfold_less'}
              </span>
              <span>
                {timingSuiteCollapsed
                  ? isEn
                    ? 'Show Daily Timing & Hora Suite'
                    : 'दैनिक समय एवं होरा पैनल खोलें'
                  : isEn
                    ? 'Hide Daily Timing Suite'
                    : 'दैनिक समय पैनल संक्षिप्त करें'}
              </span>
            </button>
            {!timingSuiteCollapsed && (
              <DailyTimingSuitePanel
                panchang={panchang}
                selectedDate={selectedDate}
                nowMinutes={nowMinutes}
              />
            )}
          </div>
          <DailyRashifalView
            panchang={panchang}
            selectedDate={selectedDate}
            languageMode={languageMode}
            onOpenKundaliProfile={onOpenKundaliProfile}
            onOpenShareStudio={onOpenShareStudio}
          />
        </div>
      )}

      {subView === 'muhurat' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setTimingSuiteCollapsed((v) => !v)}
              aria-expanded={!timingSuiteCollapsed}
              className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-emerald-700 dark:hover:text-emerald-300"
            >
              <span className="material-symbols-outlined text-[16px]">
                {timingSuiteCollapsed ? 'unfold_more' : 'unfold_less'}
              </span>
              <span>
                {timingSuiteCollapsed
                  ? isEn
                    ? 'Show Live Hora & Choghadiya Summary'
                    : 'वर्तमान होरा व चौघड़िया सारांश खोलें'
                  : isEn
                    ? 'Hide Top Summary'
                    : 'शीर्ष सारांश संक्षिप्त करें'}
              </span>
            </button>
            {!timingSuiteCollapsed && (
              <DailyTimingSuitePanel
                panchang={panchang}
                selectedDate={selectedDate}
                nowMinutes={nowMinutes}
              />
            )}
          </div>
          <MuhuratChoghadiyaView
            panchang={panchang}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
            onOpenMuhuratCalendar={handleOpenMuhuratCalendar}
            nowMinutes={nowMinutes}
            languageMode={languageMode}
          />
        </div>
      )}

      {subView === 'table' && (
        <FullPanchangTableView
          panchang={panchang}
          selectedDate={selectedDate}
          onShiftDate={onShiftDate}
          onResetToday={handleResetToday}
          onOpenMuhuratCalendar={handleOpenMuhuratCalendar}
          languageMode={languageMode}
          onOpenShareStudio={onOpenShareStudio}
        />
      )}

      {subView === 'calendar' && (
        <CalendarFestivalsView
          panchang={panchang}
          selectedDate={selectedDate}
          onSelectDate={handleInspectDateInTable}
          languageMode={languageMode}
          onShareFestival={onShareFestival}
        />
      )}

      {subView === 'muhurat-calendar' && (
        <MuhuratCalendarView
          selectedDate={selectedDate}
          city={panchang.city}
          initialCategory={muhuratCategory}
          onInspectDate={handleInspectDateInTable}
          languageMode={languageMode}
        />
      )}

      {subView === 'personal-muhurat' && (
        <PersonalMuhuratFinderView
          selectedDate={selectedDate}
          city={panchang.city}
          languageMode={languageMode}
          onInspectDate={handleInspectDateInTable}
        />
      )}

      {subView === 'panchapakshi' && (
        <PanchapakshiSchedulerView
          panchang={panchang}
          nowMinutes={nowMinutes}
          languageMode={languageMode}
        />
      )}

      {subView === 'compare-dates' && (
        <PanchangComparisonView
          selectedDate={selectedDate}
          city={panchang.city}
          languageMode={languageMode}
          onInspectDate={handleInspectDateInTable}
        />
      )}

      {subView === 'vrat-parana' && (
        <VratParanaCalculatorView
          selectedDate={selectedDate}
          city={panchang.city}
          languageMode={languageMode}
          onInspectDate={handleInspectDateInTable}
        />
      )}

      {subView === 'sky-dome' && (
        <LocalSkyDomeView
          panchang={panchang}
          selectedDate={selectedDate}
          nowMinutes={nowMinutes}
          languageMode={languageMode}
        />
      )}

      {subView === 'grahan-vakri' && (
        <GrahanVakriTrackerView
          selectedDate={selectedDate}
          city={panchang.city}
          languageMode={languageMode}
          onInspectDate={handleInspectDateInTable}
        />
      )}

      {subView === 'gochar' && (
        <TransitsDashboardSection
          panchang={panchang}
          selectedDate={selectedDate}
          onShiftDate={onShiftDate}
        />
      )}
    </div>
  );
};
