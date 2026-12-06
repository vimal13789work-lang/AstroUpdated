import React, { useMemo, useState } from 'react';
import { CityLocation } from '../../data/indianCities';
import { AppLanguageMode } from '../../lib/i18n';
import { KundaliData } from '../../lib/vedicKundali';
import {
  downloadMuhuratIcs,
  MUHURAT_CATEGORY_SPECS,
  MuhuratDecisionCategory,
  planBestUpcomingMuhurats,
  PlannedMuhuratOption,
} from '../../lib/muhuratPlanner';
import { WorkspaceTabId } from '../../types/navigation';

export interface MuhuratDecisionPlannerCardProps {
  selectedDate: Date;
  city: CityLocation;
  kundali: KundaliData;
  languageMode: AppLanguageMode;
  onShiftDate: (deltaDays: number) => void;
  onNavigate?: (tab: WorkspaceTabId) => void;
  className?: string;
}

function diffDays(from: Date, to: Date): number {
  const a = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
    12,
    0,
    0,
    0
  ).getTime();
  const b = new Date(
    to.getFullYear(),
    to.getMonth(),
    to.getDate(),
    12,
    0,
    0,
    0
  ).getTime();
  return Math.round((b - a) / 86400000);
}

export const MuhuratDecisionPlannerCard: React.FC<
  MuhuratDecisionPlannerCardProps
> = ({
  selectedDate,
  city,
  kundali,
  languageMode,
  onShiftDate,
  onNavigate,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [category, setCategory] = useState<MuhuratDecisionCategory>('vyapar');
  const [exportedId, setExportedId] = useState<string | null>(null);

  const dateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const natalMoonIdx =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? -1;

  const options = useMemo(
    () =>
      planBestUpcomingMuhurats({
        startDate: selectedDate,
        city,
        kundali,
        category,
        daysAhead: 7,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey, city.id, natalMoonIdx, category]
  );

  const handleExportIcs = (opt: PlannedMuhuratOption) => {
    downloadMuhuratIcs(opt, category, isEn);
    setExportedId(opt.id);
    window.setTimeout(() => {
      setExportedId((prev) => (prev === opt.id ? null : prev));
    }, 2400);
  };

  return (
    <article
      aria-label={
        isEn
          ? 'Muhurat Decision Planner & Calendar Export'
          : 'शुभ मुहूर्त निर्णय योजना व कैलेंडर एक्सपोर्ट'
      }
      className={`rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 md:p-6 shadow-sm flex flex-col gap-4 ${className}`}
    >
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-light-outline-variant/80 dark:border-dark-outline-variant/80">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? '7-Day Muhurat Planner' : '७-दिवसीय मुहूर्त निर्णय योजना'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isEn ? city.nameEn : city.nameHi} ·{' '}
              {kundali.avakahada.janmaRashiHi}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isEn
                ? 'Chandrabala + Tarabala + Panchak'
                : 'चन्द्रबल + ताराबल + पंचक जाँच'}
            </span>
          </div>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? 'Best Upcoming Auspicious Windows'
              : 'आगामी ७ दिनों के सर्वश्रेष्ठ शुभ मुहूर्त'}
          </h2>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('panchang')}
            className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/8 transition-colors self-start lg:self-auto whitespace-nowrap"
          >
            {isEn ? 'Full Muhurat Lab →' : 'पूर्ण मुहूर्त पंचांग →'}
          </button>
        )}
      </header>

      {/* Task Category Segmented Selector */}
      <div
        role="tablist"
        aria-label={isEn ? 'Activity Category' : 'कार्य श्रेणी'}
        className="flex flex-wrap items-center gap-1.5"
      >
        {MUHURAT_CATEGORY_SPECS.map((spec) => {
          const active = category === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(spec.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {spec.icon}
              </span>
              <span>{isEn ? spec.titleEn : spec.titleHi}</span>
            </button>
          );
        })}
      </div>

      {/* Top Ranked Windows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {options.map((opt) => {
          const delta = diffDays(selectedDate, opt.date);
          const isExported = exportedId === opt.id;

          return (
            <div
              key={opt.id}
              className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                      {isEn ? opt.dayLabelEn : opt.dayLabelHi}
                    </span>
                    <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {isEn ? opt.windowNameEn : opt.windowNameHi}
                    </h3>
                  </div>

                  <span className="font-mono tabular-nums text-sm font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                    {opt.score}%
                  </span>
                </div>

                <div className="font-mono tabular-nums text-xs font-bold text-light-primary dark:text-dark-primary">
                  {opt.timeRangeFormatted}
                </div>

                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {opt.tithiNameHi} · {opt.nakshatraNameHi} ·{' '}
                  {(isEn ? opt.reasonsEn : opt.reasonsHi).slice(0, 3).join(' · ')}
                </p>
              </div>

              <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleExportIcs(opt)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {isExported ? 'done' : 'event_available'}
                  </span>
                  <span>
                    {isExported
                      ? isEn
                        ? 'Saved .ics'
                        : '.ics डाउनलोड हुआ'
                      : isEn
                        ? 'Add to Calendar (.ics)'
                        : 'कैलेंडर (.ics)'}
                  </span>
                </button>

                {delta !== 0 && (
                  <button
                    type="button"
                    onClick={() => onShiftDate(delta)}
                    className="min-h-[40px] px-2.5 text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
                  >
                    {isEn ? 'Inspect Day →' : 'तिथि देखें →'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
};
