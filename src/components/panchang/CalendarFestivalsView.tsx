import { Why } from '../common/Why';
import { festivalWhy } from '../../lib/why';
import { appNow } from '../../lib/cityTime';
import React, { useMemo, useState } from 'react';
import {
  HINDI_MONTHS_GREGORIAN,
  HINDI_WEEKDAYS_SHORT,
  MonthlyLunarPhaseCell,
  PanchangData,
  formatTimeShortHi,
  generateMonthlyLunarPhaseCalendar,
} from '../../lib/vedicPanchang';
import {
  FestivalCategory,
  UpcomingVedicEvent,
  getUpcomingVedicFestivals,
} from '../../lib/vedicFestivals';
import {
  CustomVratRecurrence,
  CustomVratReminder,
  loadCustomVrats,
  saveCustomVrats,
} from '../../lib/customVrats';
import {
  buildCustomVratsIcsContent,
  buildFestivalsIcsContent,
  downloadIcsFile,
} from '../../lib/icsExporter';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface CalendarFestivalsViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  languageMode: AppLanguageMode;
  onShareFestival?: (event: UpcomingVedicEvent) => void;
}

function formatDateInput(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

type LunarPhaseFilterId = 'all' | 'purnima' | 'amavasya' | 'ekadashi' | 'pradosh';

const LUNAR_PHASE_FILTERS: { id: LunarPhaseFilterId; labelHi: string }[] = [
  { id: 'all', labelHi: 'सभी' },
  { id: 'purnima', labelHi: 'पूर्णिमा' },
  { id: 'amavasya', labelHi: 'अमावस्या' },
  { id: 'ekadashi', labelHi: 'एकादशी' },
  { id: 'pradosh', labelHi: 'प्रदोष' },
];

const LunarPhaseMiniIcon: React.FC<{ phaseAngle: number; ritualCategory: MonthlyLunarPhaseCell['ritualCategory'] }> = ({
  phaseAngle,
  ritualCategory,
}) => {
  const norm = ((phaseAngle % 360) + 360) % 360;
  const isFull = ritualCategory === 'purnima' || (norm >= 172 && norm <= 188);
  const isNew = ritualCategory === 'amavasya' || norm < 8 || norm >= 352;
  const isWaxing = norm < 180;
  const illumFraction = (1 - Math.cos((norm * Math.PI) / 180)) / 2;

  return (
    <svg
      viewBox="0 0 16 16"
      className="w-3.5 h-3.5 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="8"
        cy="8"
        r="6.5"
        fill="currentColor"
        className={
          isFull
            ? 'text-light-secondary dark:text-dark-secondary'
            : 'text-light-surface-container-high dark:text-dark-surface-container-highest'
        }
        stroke="currentColor"
        strokeWidth="1"
      />
      {!isFull && !isNew && (
        <path
          d={
            isWaxing
              ? `M 8 1.5 A 6.5 6.5 0 0 1 8 14.5 A ${Math.max(0.2, Math.abs(1 - 2 * illumFraction) * 6.5).toFixed(2)} 6.5 0 0 ${illumFraction > 0.5 ? 1 : 0} 8 1.5 Z`
              : `M 8 1.5 A 6.5 6.5 0 0 0 8 14.5 A ${Math.max(0.2, Math.abs(1 - 2 * illumFraction) * 6.5).toFixed(2)} 6.5 0 0 ${illumFraction > 0.5 ? 0 : 1} 8 1.5 Z`
          }
          fill="currentColor"
          className="text-light-secondary dark:text-dark-secondary"
        />
      )}
      {isNew && (
        <circle
          cx="8"
          cy="8"
          r="6.5"
          fill="currentColor"
          className="text-light-on-surface/80 dark:text-dark-background"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
};

export const CalendarFestivalsView: React.FC<CalendarFestivalsViewProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
  languageMode,
  onShareFestival,
}) => {
  const isEn = languageMode === 'en';
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const [lunarPhaseFilter, setLunarPhaseFilter] = useState<LunarPhaseFilterId>('all');
  const [festivalFilter, setFestivalFilter] = useState<'all' | FestivalCategory>('all');
  const [lookaheadDays, setLookaheadDays] = useState<30 | 60>(60);

  // Custom Vrat Reminders state
  const [customVrats, setCustomVrats] = useState<CustomVratReminder[]>(() => loadCustomVrats());
  const [showVratForm, setShowVratForm] = useState(false);
  const [vratTitle, setVratTitle] = useState('');
  const [vratDate, setVratDate] = useState(() => formatDateInput(selectedDate));
  const [vratDeity, setVratDeity] = useState('');
  const [vratNotes, setVratNotes] = useState('');
  const [vratRecurrence, setVratRecurrence] = useState<CustomVratRecurrence>('monthly');

  const today = useMemo(() => appNow(), []);

  const lunarCalendar = useMemo(
    () => generateMonthlyLunarPhaseCalendar(viewYear, viewMonth, panchang.city, today),
    [viewYear, viewMonth, panchang.city, today]
  );

  const monthCells = lunarCalendar.cells;

  const phaseCounts = useMemo(() => {
    let totalCurrent = 0;
    let purnima = 0;
    let amavasya = 0;
    let ekadashi = 0;
    let pradosh = 0;
    for (const c of monthCells) {
      if (!c.isCurrentMonth) continue;
      totalCurrent += 1;
      if (c.ritualCategory === 'purnima') purnima += 1;
      else if (c.ritualCategory === 'amavasya') amavasya += 1;
      else if (c.ritualCategory === 'ekadashi') ekadashi += 1;
      else if (c.ritualCategory === 'pradosh') pradosh += 1;
    }
    return {
      all: totalCurrent,
      purnima,
      amavasya,
      ekadashi,
      pradosh,
    };
  }, [monthCells]);

  const matchingPhaseCells = useMemo(() => {
    if (lunarPhaseFilter === 'all') {
      return monthCells.filter(
        (c) =>
          c.isCurrentMonth &&
          (c.ritualCategory === 'purnima' ||
            c.ritualCategory === 'amavasya' ||
            c.ritualCategory === 'ekadashi' ||
            c.ritualCategory === 'pradosh')
      );
    }
    return monthCells.filter(
      (c) => c.isCurrentMonth && c.ritualCategory === lunarPhaseFilter
    );
  }, [monthCells, lunarPhaseFilter]);

  const upcomingEvents = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, panchang.city, lookaheadDays),
    [selectedDate, panchang.city, lookaheadDays]
  );

  const filteredEvents = useMemo(() => {
    if (festivalFilter === 'all') return upcomingEvents;
    return upcomingEvents.filter((ev) => ev.category === festivalFilter);
  }, [upcomingEvents, festivalFilter]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleAddCustomVrat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = vratTitle.trim();
    if (!cleanTitle || !vratDate) return;
    const item: CustomVratReminder = {
      id: `vrat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      dateStr: vratDate,
      deityOrCategory: vratDeity.trim() || (isEn ? 'Personal Vrat' : 'व्यक्तिगत व्रत'),
      notes: vratNotes.trim(),
      recurrence: vratRecurrence,
      reminderHoursBefore: 6,
      createdAt: new Date().toISOString(),
    };
    const next = [item, ...customVrats];
    setCustomVrats(next);
    saveCustomVrats(next);
    setVratTitle('');
    setVratDeity('');
    setVratNotes('');
    setShowVratForm(false);
  };

  const handleDeleteCustomVrat = (id: string) => {
    const next = customVrats.filter((v) => v.id !== id);
    setCustomVrats(next);
    saveCustomVrats(next);
  };

  const selectedKey = formatDateInput(selectedDate);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            {panchang.city.nameHi} · {panchang.purnimantaMonthHi} मास · {pickLang(languageMode, 'पूर्णिमा, अमावस्या, एकादशी व प्रमुख पर्व', 'Lunar Tithi Grid, Festivals & Vrat Reminders')}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'हिंदी पंचांग कैलेंडर, पर्व व व्रत', 'Lunar Calendar, Festivals & Vrats')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const ics = buildFestivalsIcsContent(filteredEvents, panchang.city.nameHi);
              downloadIcsFile(ics, `surya-panchang-festivals-${lookaheadDays}d.ics`);
            }}
            disabled={filteredEvents.length === 0}
            className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              event_available
            </span>
            <span>
              {pickLang(
                languageMode,
                `सभी पर्व निर्यात (.ics · ${filteredEvents.length})`,
                `Export Festivals (.ics · ${filteredEvents.length})`
              )}
            </span>
          </button>
        </div>
      </section>

      {/* Monthly Hindi Lunar Phase Calendar Grid + Filter Bar (Feature #12) */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {`${HINDI_MONTHS_GREGORIAN[viewMonth]} ${viewYear}`}
              {lunarCalendar.hinduMonthsSpanHi && (
                <span className="ml-2 font-body text-xs font-medium text-light-secondary dark:text-dark-secondary">
                  · {lunarCalendar.hinduMonthsSpanHi} मास
                </span>
              )}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              किसी भी तिथि पर क्लिक करें — उस दिन का पूर्ण पंचांग तुरंत खुलेगा।
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="पिछला माह"
              className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(today.getFullYear());
                setViewMonth(today.getMonth());
                onSelectDate(appNow());
              }}
              className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap transition-colors"
            >
              वर्तमान माह
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="अगला माह"
              className="px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
            >
              →
            </button>
          </div>
        </header>

        {/* Lunar Phase Filter Bar (सभी · पूर्णिमा · अमावस्या · एकादशी · प्रदोष) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70">
          <div
            className="flex items-center gap-1.5 flex-wrap pb-0.5 sm:pb-0"
            role="group"
            aria-label="चंद्र कला तिथि फ़िल्टर"
          >
            {LUNAR_PHASE_FILTERS.map((f) => {
              const active = lunarPhaseFilter === f.id;
              const count = phaseCounts[f.id];
              const activeClasses =
                f.id === 'purnima'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white shadow-sm shadow-amber-500/25'
                  : f.id === 'amavasya'
                  ? 'bg-gradient-to-r from-indigo-700 to-blue-800 text-white shadow-sm shadow-indigo-500/25'
                  : f.id === 'ekadashi'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-500/25'
                  : f.id === 'pradosh'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm shadow-purple-500/25'
                  : 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm shadow-orange-500/25';

              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLunarPhaseFilter(f.id)}
                  className={`px-3 min-h-[36px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? activeClasses
                      : 'border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-amber-500/50 hover:bg-amber-500/[0.04]'
                  } motion-reduce:transition-none`}
                >
                  {f.labelHi}{' '}
                  <span className="font-mono tabular-nums opacity-90">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap shrink-0">
            {lunarPhaseFilter === 'all' ? (
              <span>
                प्रमुख व्रत:{' '}
                <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {matchingPhaseCells.length}
                </strong>{' '}
                तिथियाँ
              </span>
            ) : (
              <span>
                चयनित फ़िल्टर:{' '}
                <strong className="text-light-primary dark:text-dark-primary">
                  {LUNAR_PHASE_FILTERS.find((x) => x.id === lunarPhaseFilter)?.labelHi}
                </strong>{' '}
                ·{' '}
                <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {matchingPhaseCells.length}
                </strong>{' '}
                तिथियाँ
              </span>
            )}
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant pb-1 border-b border-light-outline-variant dark:border-dark-outline-variant">
          {HINDI_WEEKDAYS_SHORT.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {monthCells.map((cell, idx) => {
            const cellKey = formatDateInput(cell.date);
            const isSelected = cellKey === selectedKey;
            const isFilterActive = lunarPhaseFilter !== 'all';
            const isFilterMatch =
              isFilterActive && cell.isCurrentMonth && cell.ritualCategory === lunarPhaseFilter;
            const isMajorRitual =
              cell.ritualCategory === 'purnima' ||
              cell.ritualCategory === 'amavasya' ||
              cell.ritualCategory === 'ekadashi' ||
              cell.ritualCategory === 'pradosh';

            return (
              <button
                key={`${cellKey}-${idx}`}
                type="button"
                onClick={() => onSelectDate(cell.date)}
                className={`min-h-[74px] sm:min-h-[90px] p-1.5 sm:p-2 rounded-lg border text-left flex flex-col justify-between transition-all ${
                  isFilterMatch
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/18 ring-1 ring-light-primary/40 dark:ring-dark-primary/40'
                    : isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : cell.isToday
                        ? 'border-light-secondary dark:border-dark-secondary bg-light-surface-container-low dark:bg-dark-surface-container'
                        : isMajorRitual && cell.isCurrentMonth && !isFilterActive
                          ? 'border-light-secondary/60 dark:border-dark-secondary/60 bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 hover:border-light-primary'
                          : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-outline'
                } ${
                  !cell.isCurrentMonth
                    ? 'opacity-35'
                    : isFilterActive && !isFilterMatch
                      ? 'opacity-35'
                      : ''
                } motion-reduce:transition-none`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`font-mono text-xs sm:text-sm font-semibold tabular-nums ${
                      isFilterMatch || isSelected
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
                      {cell.pakshaShortHi}
                    </span>
                    <LunarPhaseMiniIcon
                      phaseAngle={cell.moonPhaseAngle}
                      ritualCategory={cell.ritualCategory}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] sm:text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {cell.tithiShortHi}
                  </span>
                  {cell.ritualTagHi && (
                    <span
                      className={`text-[10px] font-bold truncate ${
                        cell.ritualCategory === 'purnima'
                          ? 'text-amber-600 dark:text-amber-400'
                          : cell.ritualCategory === 'amavasya'
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : cell.ritualCategory === 'ekadashi'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : cell.ritualCategory === 'pradosh'
                                ? 'text-purple-600 dark:text-purple-400'
                                : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      {cell.ritualTagHi}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Filtered Lunar Observances Summary Strip */}
        <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <h3 className="font-title font-semibold text-light-on-surface dark:text-dark-on-surface">
              {lunarPhaseFilter === 'all'
                ? `${HINDI_MONTHS_GREGORIAN[viewMonth]} के प्रमुख चंद्र पर्व (पूर्णिमा, अमावस्या, एकादशी व प्रदोष)`
                : `${HINDI_MONTHS_GREGORIAN[viewMonth]} में ${LUNAR_PHASE_FILTERS.find((x) => x.id === lunarPhaseFilter)?.labelHi} तिथियाँ (${matchingPhaseCells.length})`}
            </h3>
            {lunarPhaseFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setLunarPhaseFilter('all')}
                className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
              >
                सभी तिथियाँ दिखाएँ
              </button>
            )}
          </div>

          {matchingPhaseCells.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              इस माह में चयनित चंद्र कला की कोई तिथि नहीं पड़ती।
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {matchingPhaseCells.map((cell) => (
                <button
                  key={`summary-${formatDateInput(cell.date)}`}
                  type="button"
                  onClick={() => onSelectDate(cell.date)}
                  className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary text-left flex items-start justify-between gap-2.5 transition-colors"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <div className="mt-0.5">
                      <LunarPhaseMiniIcon
                        phaseAngle={cell.moonPhaseAngle}
                        ritualCategory={cell.ritualCategory}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {cell.ritualTagHi ?? cell.tithiFullHi} ·{' '}
                        <span className="font-mono tabular-nums">
                          {cell.dayNum} {HINDI_MONTHS_GREGORIAN[viewMonth]}
                        </span>
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {cell.weekdayHi} · {cell.nakshatraNameHi} · {cell.chandraRashiHi} चन्द्र
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-light-secondary dark:text-dark-secondary">
                        {cell.exactSyzygyMinutes !== null
                          ? `पूर्ण कला: ${formatTimeShortHi(cell.exactSyzygyMinutes)}`
                          : cell.tithiEndMinutes !== null
                            ? `तिथि समाप्ति: ${formatTimeShortHi(cell.tithiEndMinutes)}`
                            : `चन्द्र प्रकाश: ${cell.moonIllumination}%`}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0">
                    देखें →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Festivals & Vrats + Personal Custom Vrats */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Upcoming Vedic Festivals (8 cols) */}
        <article className="lg:col-span-8 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'आगामी प्रमुख पर्व, एकादशी व संक्रांति', 'Upcoming Vedic Festivals & Vrats')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(
                  languageMode,
                  `अगले ${lookaheadDays} दिनों की प्रामाणिक सूची (${filteredEvents.length} अवसर)`,
                  `Next ${lookaheadDays} days (${filteredEvents.length} observances)`
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', hi: 'सभी', en: 'All' },
                  { id: 'festival', hi: 'पर्व', en: 'Festivals' },
                  { id: 'vrata', hi: 'व्रत', en: 'Vrats' },
                  { id: 'sankranti', hi: 'संक्रांति', en: 'Sankranti' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFestivalFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    festivalFilter === cat.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {isEn ? cat.en : cat.hi}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setLookaheadDays((d) => (d === 30 ? 60 : 30))}
                className="px-2.5 py-1 rounded-md text-xs font-mono tabular-nums border border-light-outline-variant dark:border-dark-outline-variant text-light-secondary dark:text-dark-secondary"
              >
                {lookaheadDays}d
              </button>
            </div>
          </header>

          {filteredEvents.length === 0 ? (
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-6 text-center">
              {pickLang(languageMode, 'चयनित श्रेणी में इस अवधि के भीतर कोई पर्व नहीं मिला।', 'No observances found in this filter range.')}
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filteredEvents.map((ev) => (
                <div key={ev.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="font-semibold text-light-primary dark:text-dark-primary">
                        {ev.dateStrHi} ({ev.weekdayHi})
                      </span>
                      {' · '}
                      <span>{ev.relativeLabelHi}</span>
                      {' · '}
                      <span>{ev.categoryLabelHi}</span>
                    </div>
                    <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {ev.titleHi}
                    </h3>
                    <div className="text-xs text-light-secondary dark:text-dark-secondary">
                      {ev.tithiFullHi}{ev.deityHi && ` · ${pickLang(languageMode, 'आराध्य:', 'Deity:')} ${ev.deityHi}`}
                    </div>
                    {ev.descriptionHi && (
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {ev.descriptionHi}
                      </p>
                    )}
                    {festivalWhy(ev.id, ev.titleHi) && <Why of={festivalWhy(ev.id, ev.titleHi)!} />}
                  </div>

                  <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectDate(ev.date)}
                      className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
                    >
                      {pickLang(languageMode, 'पंचांग देखें', 'Inspect Day')}
                    </button>
                    {onShareFestival && (
                      <button
                        type="button"
                        onClick={() => onShareFestival(ev)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-primary dark:border-dark-primary text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          auto_awesome_mosaic
                        </span>
                        <span>शुभकामना कार्ड</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const ics = buildFestivalsIcsContent([ev], panchang.city.nameHi);
                        downloadIcsFile(ics, `festival-${ev.id}.ics`);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      + .ics
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* Personal Custom Vrat Reminders (4 cols) */}
        <article className="lg:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'व्यक्तिगत व्रत व संकल्प', 'Personal Vrat Reminders')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'स्थानीय संग्रह व .ics कैलेंडर सिंक', 'Saved locally with .ics export')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowVratForm((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {showVratForm
                ? pickLang(languageMode, 'बंद करें', 'Close')
                : pickLang(languageMode, '+ नया व्रत', '+ Add Vrat')}
            </button>
          </header>

          {showVratForm && (
            <form onSubmit={handleAddCustomVrat} className="flex flex-col gap-2.5 p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs">
              <input aria-label="Input in Calendar Festivals View"
                type="text"
                required
                value={vratTitle}
                onChange={(e) => setVratTitle(e.target.value)}
                placeholder={pickLang(languageMode, 'व्रत का नाम (जैसे: प्रदोष / संकष्टी)', 'Vrat title (e.g. Pradosh Fast)')}
                className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
              />
              <div className="grid grid-cols-2 gap-2">
                <input aria-label="Select date"
                  type="date"
                  required
                  value={vratDate}
                  onChange={(e) => setVratDate(e.target.value)}
                  className="min-h-[38px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
                />
                <select aria-label="Select option"
                  value={vratRecurrence}
                  onChange={(e) => setVratRecurrence(e.target.value as CustomVratRecurrence)}
                  className="min-h-[38px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="once">{pickLang(languageMode, 'एक बार', 'Once')}</option>
                  <option value="monthly">{pickLang(languageMode, 'मासिक', 'Monthly')}</option>
                  <option value="yearly">{pickLang(languageMode, 'वार्षिक', 'Yearly')}</option>
                </select>
              </div>
              <input aria-label="Input in Calendar Festivals View"
                type="text"
                value={vratDeity}
                onChange={(e) => setVratDeity(e.target.value)}
                placeholder={pickLang(languageMode, 'आराध्य देव (वैकल्पिक)', 'Deity / category (optional)')}
                className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
              />
              <input aria-label="Enter note"
                type="text"
                value={vratNotes}
                onChange={(e) => setVratNotes(e.target.value)}
                placeholder={pickLang(languageMode, 'संकल्प या टिप्पणी', 'Notes / Sankalp')}
                className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                {pickLang(languageMode, 'व्रत सहेजें', 'Save Vrat Reminder')}
              </button>
            </form>
          )}

          {customVrats.length === 0 ? (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {pickLang(
                languageMode,
                'अभी कोई व्यक्तिगत व्रत नहीं जोड़ा गया है। अपने पारिवारिक व्रत, एकादशी या पितृ तिथि जोड़कर .ics कैलेंडर रिमाइंडर बनाएँ।',
                'No custom Vrats saved yet. Add personal fasts or family dates and export them directly to your calendar.'
              )}
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {customVrats.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">{v.title}</div>
                    <div className="font-mono tabular-nums text-[11px] text-light-secondary dark:text-dark-secondary">
                      {v.dateStr} · {v.recurrence}
                    </div>
                    {v.notes && (
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {v.notes}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomVrat(v.id)}
                    aria-label="Delete vrat"
                    className="text-light-outline hover:text-light-error shrink-0 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const ics = buildCustomVratsIcsContent(customVrats, panchang.city.nameHi);
                  downloadIcsFile(ics, 'surya-panchang-custom-vrats.ics');
                }}
                className="w-full min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-primary dark:text-dark-primary hover:border-light-primary transition-colors"
              >
                {pickLang(languageMode, 'व्यक्तिगत व्रत निर्यात (.ics)', 'Export Custom Vrats (.ics)')}
              </button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
};
