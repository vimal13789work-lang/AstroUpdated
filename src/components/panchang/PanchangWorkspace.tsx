import React, { useEffect, useState } from 'react';
import {
  PanchangData,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import { MuhuratEventCategoryId } from '../../lib/vedicMuhuratCalendar';
import { UpcomingVedicEvent } from '../../lib/vedicFestivals';
import { PanchangSubViewId } from '../../lib/appRouter';
import { WorkspaceTabId } from '../../types/navigation';
import { AppLanguageMode, PANCHANG_SUB_I18N, pickLang } from '../../lib/i18n';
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

  const nakshatraLimb = panchang.limbs[2];
  const activeSubLabel = PANCHANG_SUB_I18N[subView][languageMode];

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
      {/* Panchang Sub-View Tabs Scrollbar */}
      <section className="sticky top-14 md:top-16 z-25 bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant shadow-2xs px-3 lg:px-5 py-2 -mx-4 lg:-mx-6 flex flex-col gap-1.5">
        <div
          className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 py-1"
          role="tablist"
          aria-label="Panchang Sub-Views"
        >
          {SUB_TABS.map((tab) => {
            const isSelected = subView === tab.id;
            const label = PANCHANG_SUB_I18N[tab.id][languageMode];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSubView(tab.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 font-bold scale-[1.02]'
                    : 'border border-emerald-200/70 dark:border-emerald-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <span className={`material-symbols-outlined text-[15px] ${isSelected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} aria-hidden="true">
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
        <DailyRashifalView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
          onOpenKundaliProfile={onOpenKundaliProfile}
          onOpenShareStudio={onOpenShareStudio}
        />
      )}

      {subView === 'muhurat' && (
        <MuhuratChoghadiyaView
          panchang={panchang}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          onOpenMuhuratCalendar={handleOpenMuhuratCalendar}
          nowMinutes={nowMinutes}
          languageMode={languageMode}
        />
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
