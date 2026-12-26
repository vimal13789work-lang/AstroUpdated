import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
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
      className={`rounded-2xl border border-emerald-300/80 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 dark:from-emerald-950/40 dark:via-dark-surface-container-low dark:to-teal-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col gap-3 ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/70 dark:border-emerald-800/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-500/25 shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">event_available</span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <span>{isEn ? '7-Day Muhurat Planner' : '७-दिवसीय मुहूर्त योजना'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {isEn ? city.nameEn : city.nameHi} · {kundali.avakahada.janmaRashiHi}
              </span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
              {isEn
                ? 'Best Upcoming Auspicious Windows'
                : 'आगामी ७ दिनों के सर्वश्रेष्ठ शुभ मुहूर्त'}
            </h2>
          </div>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('panchang')}
            className="px-2.5 py-1 rounded-lg border border-emerald-300/80 dark:border-emerald-700/70 bg-white/85 dark:bg-dark-surface-container text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
          >
            {isEn ? 'Full Lab →' : 'पूर्ण पंचांग →'}
          </button>
        )}
      </header>

      {/* Task Category Segmented Selector */}
      <div
        role="tablist"
        aria-label={isEn ? 'Activity Category' : 'कार्य श्रेणी'}
        className="flex flex-wrap items-center gap-1"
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-emerald-600 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-2xs'
                  : 'border-emerald-200/80 dark:border-emerald-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-emerald-400'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {spec.icon}
              </span>
              <span>{isEn ? spec.titleEn : spec.titleHi}</span>
            </button>
          );
        })}
      </div>

      {/* Top Ranked Windows Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt) => {
          const delta = diffDays(selectedDate, opt.date);
          const isExported = exportedId === opt.id;

          return (
            <div
              key={opt.id}
              className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white/85 dark:bg-dark-surface-container p-2.5 flex flex-col justify-between gap-2"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono tabular-nums font-semibold text-emerald-800/80 dark:text-emerald-300/80 block">
                      {isEn ? opt.dayLabelEn : opt.dayLabelHi}
                    </span>
                    <h3 className="font-title text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {isEn ? opt.windowNameEn : opt.windowNameHi}
                    </h3>
                  </div>

                  {!isHidden('own-scores') && (
                  <span className="font-mono tabular-nums text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 shrink-0">
                    {opt.score}%
                  </span>
                  )}
                </div>

                <div className="font-mono tabular-nums text-[11px] font-bold text-teal-700 dark:text-teal-300">
                  {opt.timeRangeFormatted}
                </div>

                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug line-clamp-2">
                  {opt.tithiNameHi} · {opt.nakshatraNameHi} ·{' '}
                  {(isEn ? opt.reasonsEn : opt.reasonsHi).slice(0, 2).join(' · ')}
                </p>
                <PlainMeaning reading={opt.plain} />
              </div>

              <div className="pt-1.5 border-t border-emerald-100 dark:border-emerald-900/50 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleExportIcs(opt)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    {isExported ? 'done' : 'event_available'}
                  </span>
                  <span>
                    {isExported
                      ? isEn
                        ? 'Saved'
                        : 'सेव हुआ'
                      : isEn
                        ? '.ics'
                        : 'कैलेंडर (.ics)'}
                  </span>
                </button>

                {delta !== 0 && (
                  <button
                    type="button"
                    onClick={() => onShiftDate(delta)}
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap"
                  >
                    {isEn ? 'Inspect →' : 'तिथि देखें →'}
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
