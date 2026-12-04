import React, { useEffect, useState } from 'react';
import {
  PanchangData,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import { MuhuratEventCategoryId } from '../../lib/vedicMuhuratCalendar';
import { UpcomingVedicEvent } from '../../lib/vedicFestivals';
import { PanchangSubViewId } from '../../lib/appRouter';
import { AppLanguageMode, PANCHANG_SUB_I18N, pickLang } from '../../lib/i18n';
import { DailyRashifalView } from './DailyRashifalView';
import { MuhuratChoghadiyaView } from './MuhuratChoghadiyaView';
import { FullPanchangTableView } from './FullPanchangTableView';
import { CalendarFestivalsView } from './CalendarFestivalsView';
import { MuhuratCalendarView } from './MuhuratCalendarView';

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
}

const SUB_TABS: { id: PanchangSubViewId; icon: string }[] = [
  { id: 'summary', icon: 'auto_awesome' },
  { id: 'muhurat', icon: 'schedule' },
  { id: 'table', icon: 'table_rows' },
  { id: 'calendar', icon: 'calendar_month' },
  { id: 'muhurat-calendar', icon: 'celebration' },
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
      {/* Workspace Breadcrumb + Live Astronomical Telemetry + Sub-View Tabs */}
      <section className="flex flex-col gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{pickLang(languageMode, 'पंचांग', 'Panchang', 'Panchang')}</span>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              chevron_right
            </span>
            <span className="font-medium text-light-primary dark:text-dark-primary">
              {activeSubLabel}
            </span>
          </nav>

          <div className="font-mono text-[11px] sm:text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {subView === 'summary'
              ? `${pickLang(languageMode, 'चन्द्र:', 'Moon:')} ${panchang.chandraRashiHi} · ${nakshatraLimb.nameHi}`
              : `${pickLang(languageMode, 'सूर्योदय', 'Sunrise')} ${formatTimeShortHi(panchang.sunriseMinutes)} · ${pickLang(languageMode, 'सूर्यास्त', 'Sunset')} ${formatTimeShortHi(panchang.sunsetMinutes)}`}
          </div>
        </div>

        {/* Panchang Sub-View Tabs (Single-line underline tabs matching workspace design screens) */}
        <div
          className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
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
                className={`pb-2.5 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                  isSelected
                    ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                    : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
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
    </div>
  );
};
