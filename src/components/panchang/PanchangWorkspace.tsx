import React, { useEffect, useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { MuhuratEventCategoryId } from '../../lib/vedicMuhuratCalendar';
import { UpcomingVedicEvent } from '../../lib/vedicFestivals';
import { PanchangSubViewId } from '../../lib/appRouter';
import { WorkspaceTabId } from '../../types/navigation';
import { AppLanguageMode, PANCHANG_SUB_I18N, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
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

  const activeSubLabel = PANCHANG_SUB_I18N[subView][languageMode];
  const isEn = languageMode === 'en';

  const handleResetToday = () => {
    onSelectDate(new Date());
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

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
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
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-emerald-500 flex items-center justify-center transition-colors"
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
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-emerald-500 flex items-center justify-center transition-colors"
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

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label="Panchang Sub-Views"
        >
          {activeCategoryTabs.map((tab) => {
            const isSelected = subView === tab.id;
            const label = PANCHANG_SUB_I18N[tab.id][languageMode];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSubView(tab.id)}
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
          })}
        </div>
      </section>



      {/* Active Sub-View Content */}
      {subView === 'summary' && (
        <div className="flex flex-col gap-5">
          <DailyTimingSuitePanel
            panchang={panchang}
            selectedDate={selectedDate}
            nowMinutes={nowMinutes}
          />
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
        <div className="flex flex-col gap-5">
          <DailyTimingSuitePanel
            panchang={panchang}
            selectedDate={selectedDate}
            nowMinutes={nowMinutes}
          />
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
