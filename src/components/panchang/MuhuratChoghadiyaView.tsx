import { PlainMeaning } from '../common/PlainMeaning';
import { PhoneFold } from '../common/PhoneFold';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ACTIVITY_FILTERS,
  ActivityCategory,
  HORA_PLANET_FILTERS,
  PanchangData,
  QualityLevel,
  TimeWindow,
  formatTimeShortHi,
  inspectMomentOfDay,
  resolveActiveHora,
} from '../../lib/vedicPanchang';
import { MuhuratEventCategoryId } from '../../lib/vedicMuhuratCalendar';
import {
  buildDayMuhuratsIcsContent,
  downloadIcsFile,
} from '../../lib/icsExporter';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { MonthlyMuhuratQuickSearchCard } from './MonthlyMuhuratQuickSearchCard';
import { DishaShoolTravelAdvisorCard } from './DishaShoolTravelAdvisorCard';
import { DayRibbonTimeline } from './DayRibbonTimeline';
import { isHidden } from '../../data/unverifiedFeatures';
import { InstantActionAdvisorCard } from './InstantActionAdvisorCard';
import { ShubhMuhuratQuickPlannerCard } from './ShubhMuhuratQuickPlannerCard';

interface MuhuratChoghadiyaViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onOpenMuhuratCalendar?: (category?: MuhuratEventCategoryId) => void;
  nowMinutes: number;
  languageMode: AppLanguageMode;
}

const DIAL_RADIUS = 88;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

const ACTIVITY_LABELS_EN: Record<ActivityCategory, string> = {
  all: 'All Muhurats',
  puja: 'Puja & Sadhana',
  vyapar: 'Business & Finance',
  yatra: 'Travel',
  vahan: 'Vehicle & Property',
  vidya: 'Study & Vidya',
  manglik: 'Ceremonies',
};

const HORA_PLANET_EN: Record<string, string> = {
  all: 'All Planets',
  jupiter: 'Jupiter (Guru)',
  venus: 'Venus (Shukra)',
  mercury: 'Mercury (Budha)',
  moon: 'Moon (Chandra)',
  sun: 'Sun (Surya)',
  mars: 'Mars (Mangal)',
  saturn: 'Saturn (Shani)',
};

function format24h(minutes: number): string {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function rangeToArc(
  startMinutes: number,
  endMinutes: number,
  minDuration = 20
): { dashArray: string; dashOffset: number } {
  const startNorm = ((startMinutes % 1440) + 1440) % 1440;
  const rawDur = endMinutes - startMinutes;
  const duration = Math.max(minDuration, Math.min(1440, rawDur > 0 ? rawDur : rawDur + 1440));
  const arcLen = (duration / 1440) * DIAL_CIRCUMFERENCE;
  const startOffset = (startNorm / 1440) * DIAL_CIRCUMFERENCE;
  return {
    dashArray: `${arcLen.toFixed(1)} ${(DIAL_CIRCUMFERENCE - arcLen).toFixed(1)}`,
    dashOffset: -(startOffset - DIAL_CIRCUMFERENCE * 0.25),
  };
}

function windowToArc(win: TimeWindow | undefined): { dashArray: string; dashOffset: number } | null {
  if (!win) return null;
  return rangeToArc(win.startMinutes, win.endMinutes, 20);
}

function qualityToneClass(quality: QualityLevel): string {
  if (quality === 'ati-shubh' || quality === 'shubh') {
    return 'text-light-tertiary dark:text-dark-tertiary';
  }
  if (quality === 'ashubh') {
    return 'text-light-error dark:text-dark-error';
  }
  return 'text-light-secondary dark:text-dark-secondary';
}

export const MuhuratChoghadiyaView: React.FC<MuhuratChoghadiyaViewProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
  onOpenMuhuratCalendar,
  nowMinutes,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const hasChog = panchang.dayChoghadiya.length > 0;
  const [activityFilter, setActivityFilter] = useState<ActivityCategory>('all');
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null);
  const [isDraggingDial, setIsDraggingDial] = useState(false);
  const dialSvgRef = useRef<SVGSVGElement | null>(null);
  const [chogPeriod, setChogPeriod] = useState<'day' | 'night'>(() =>
    nowMinutes >= panchang.sunriseMinutes && nowMinutes < panchang.sunsetMinutes ? 'day' : 'night'
  );
  const [horaPeriod, setHoraPeriod] = useState<'day' | 'night'>(() =>
    nowMinutes >= panchang.sunriseMinutes && nowMinutes < panchang.sunsetMinutes ? 'day' : 'night'
  );
  const [horaPlanet, setHoraPlanet] = useState<string>('all');

  const inspectedMinutes = scrubMinutes ?? nowMinutes;
  const isScrubbing = scrubMinutes !== null;

  const updateDialFromPointer = useCallback((clientX: number, clientY: number) => {
    const svg = dialSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angleDeg = ((Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90 + 360) % 360;
    const nextMins = Math.round((angleDeg / 360) * 1440) % 1440;
    setScrubMinutes(nextMins);
  }, []);

  const handleDialPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingDial(true);
    updateDialFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingDial) return;
    updateDialFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDraggingDial) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsDraggingDial(false);
    }
  };

  const handleDialKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 60 : 15;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setScrubMinutes(((Math.round(inspectedMinutes) + step) % 1440 + 1440) % 1440);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setScrubMinutes(((Math.round(inspectedMinutes) - step) % 1440 + 1440) % 1440);
    } else if (e.key === 'Home' || e.key === '0' || e.key === 'Escape') {
      e.preventDefault();
      setScrubMinutes(null);
    }
  };

  const jumpToWindow = (win: TimeWindow | undefined) => {
    if (!win) return;
    setScrubMinutes(Math.round((win.startMinutes + win.endMinutes) / 2) % 1440);
  };

  const isWindowActive = (win: TimeWindow | undefined) =>
    Boolean(win && inspectedMinutes >= win.startMinutes && inspectedMinutes < win.endMinutes);

  const moment = useMemo(
    () => inspectMomentOfDay(panchang, inspectedMinutes),
    [panchang, inspectedMinutes]
  );

  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, inspectedMinutes),
    [panchang, inspectedMinutes]
  );

  const brahma = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'brahma'),
    [panchang.shubhMuhurats]
  );
  const abhijit = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'abhijit'),
    [panchang.shubhMuhurats]
  );
  const godhuli = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'godhuli'),
    [panchang.shubhMuhurats]
  );
  const rahu = useMemo(
    () => panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal'),
    [panchang.ashubhKaals]
  );

  const daylightArc = useMemo(
    () => rangeToArc(panchang.sunriseMinutes, panchang.sunsetMinutes, 60),
    [panchang.sunriseMinutes, panchang.sunsetMinutes]
  );
  const brahmaArc = windowToArc(brahma);
  const abhijitArc = windowToArc(abhijit);
  const godhuliArc = windowToArc(godhuli);
  const rahuArc = windowToArc(rahu);
  const needleAngle = ((inspectedMinutes % 1440) / 1440) * 360;

  const choghadiyaList = useMemo(() => {
    const raw = chogPeriod === 'day' ? panchang.dayChoghadiya : panchang.nightChoghadiya;
    if (activityFilter === 'all') return raw;
    return raw.filter((slot) => slot.categories.includes(activityFilter));
  }, [chogPeriod, panchang.dayChoghadiya, panchang.nightChoghadiya, activityFilter]);

  const filteredShubh = useMemo(() => {
    if (activityFilter === 'all') return panchang.shubhMuhurats;
    return panchang.shubhMuhurats.filter((w) => w.categories.includes(activityFilter));
  }, [panchang.shubhMuhurats, activityFilter]);

  const filteredHoras = useMemo(() => {
    const base = horaPeriod === 'day' ? panchang.dayHoras : panchang.nightHoras;
    return base.filter((h) => {
      if (horaPlanet !== 'all' && h.planetKey !== horaPlanet) return false;
      if (activityFilter !== 'all' && !h.categories.includes(activityFilter)) return false;
      return true;
    });
  }, [horaPeriod, panchang.dayHoras, panchang.nightHoras, horaPlanet, activityFilter]);

  const handleExportTodayMuhuratsIcs = () => {
    const ics = buildDayMuhuratsIcsContent(
      panchang.date,
      panchang.city.nameHi,
      panchang.shubhMuhurats
    );
    const dateSlug = `${panchang.date.getFullYear()}-${String(panchang.date.getMonth() + 1).padStart(2, '0')}-${String(panchang.date.getDate()).padStart(2, '0')}`;
    downloadIcsFile(ics, `surya-panchang-muhurats-${dateSlug}.ics`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Activity Filter Bar */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(
                languageMode,
                'शुभ समय और ग्रह होरा · आपके शहर के सूर्योदय से',
                'Good times and planetary hours'
              )}
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, hasChog ? 'मुहूर्त व चौघड़िया चक्र' : 'आज के मुहूर्त और होरा', hasChog ? 'Muhurat & Choghadiya' : 'Muhurat & Hora')}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleExportTodayMuhuratsIcs}
            className="self-start lg:self-auto inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              event_available
            </span>
            <span>{pickLang(languageMode, 'आज के शुभ मुहूर्त (.ics)', "Export Today's Muhurats (.ics)")}</span>
          </button>
        </div>

        {/* Activity Filters */}
        <div
          className="flex items-center gap-1.5 flex-wrap pb-1"
          role="group"
          aria-label={isEn ? 'Filter by activity' : 'कार्य के अनुसार फ़िल्टर'}
        >
          {ACTIVITY_FILTERS.map((f) => {
            const active = activityFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActivityFilter(f.id)}
                className={`px-3 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                {isEn ? ACTIVITY_LABELS_EN[f.id] : f.labelHi}
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Weekday Tabs Bar (Inspired by Reference Screenshot) */}
      <div className="flex items-center justify-between gap-1 p-1 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-amber-500/30 flex-wrap text-xs">
        {(isEn
          ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
          : ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि']
        ).map((dayName, idx) => {
          const isSelected = panchang.weekdayIndex === idx;
          return (
            <button
              key={dayName}
              type="button"
              onClick={() => {
                const diff = idx - panchang.weekdayIndex;
                const nextDate = new Date(panchang.date);
                nextDate.setDate(nextDate.getDate() + diff);
                onSelectDate(nextDate);
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-amber-600 text-white font-bold shadow'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-high'
              }`}
            >
              {dayName}
            </button>
          );
        })}
      </div>

      {/* Active Choghadiya Status & Countdown Widget (Inspired by Reference Screenshot) */}
      {(() => {
        const activeChog = moment.activeChoghadiya;
        if (!activeChog) return null;
        const activeChogRemainingMinutes = activeChog ? Math.max(0, activeChog.endMinutes - inspectedMinutes) : 0;
        const countdownHrs = Math.floor(activeChogRemainingMinutes / 60);
        const countdownMins = Math.floor(activeChogRemainingMinutes % 60);
        const formattedCountdown = `${String(countdownHrs).padStart(2, '0')}:${String(countdownMins).padStart(2, '0')}:42`;
        return (
          <section className="rounded-2xl border border-amber-500/40 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <div className="p-4 sm:p-5 flex flex-col justify-between gap-2 border-b md:border-b-0 md:border-r border-amber-500/20 bg-light-surface-container/50 dark:bg-dark-surface-container/50">
              <div className="flex items-center justify-between">
                <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 font-bold text-lg sm:text-xl tracking-wide">
                  {activeChog ? `${format24h(activeChog.startMinutes)} – ${format24h(activeChog.endMinutes)}` : '—'}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">hourglass_top</span>
                  <span>{isEn ? 'Active Window' : 'सक्रिय काल'}</span>
                </span>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <span className="material-symbols-outlined text-xl" aria-hidden="true">timer</span>
                </div>
                <div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold tracking-wider text-light-on-surface dark:text-dark-on-surface">
                    {formattedCountdown}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'वर्तमान काल समाप्ति शेष', 'Remaining in current slot')}
                  </div>
                </div>
              </div>
            </div>

            <div className={`p-4 sm:p-5 flex flex-col justify-between gap-2 ${activeChog?.quality === 'ashubh' ? 'bg-red-950/20 dark:bg-red-950/40' : 'bg-emerald-950/20 dark:bg-emerald-950/40'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🪔</span>
                  <span className={`text-base sm:text-lg font-bold ${activeChog?.quality === 'ashubh' ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                    {activeChog ? `${activeChog.nameHi} - ${activeChog.qualityLabelHi}` : '—'}
                  </span>
                </div>
                <span className="material-symbols-outlined text-amber-500 text-[20px]" aria-hidden="true">
                  {activeChog?.quality === 'ashubh' ? 'block' : 'verified'}
                </span>
              </div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium flex items-center justify-between pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <span>{panchang.weekdayHi}, {panchang.dateStrHi}</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {isEn ? panchang.city.nameEn || panchang.city.nameHi : panchang.city.nameHi}
                </span>
              </div>
            </div>
          </section>
        );
      })()}

      {/* 24-Hour Muhurat Day Ribbon */}
      <PhoneFold title={pickLang(languageMode, 'दिन की पट्टी', 'Day at a glance')} open>
      <DayRibbonTimeline
        panchang={panchang}
        nowMinutes={nowMinutes}
        languageMode={languageMode}
        onSelectTime={(m) => setScrubMinutes(m)}
      />
      </PhoneFold>

      {/* Instant Action Advisor */}
      {!isHidden('instant-advisor') && <InstantActionAdvisorCard panchang={panchang} nowMinutes={inspectedMinutes} languageMode={languageMode} />}

      {/* Interactive 24-Hour Solar Muhurat Dial (5 cols) + Choghadiya Explorer (7 cols) */}
      <PhoneFold title={pickLang(languageMode, '24 घंटे का चक्र', '24-hour dial')}>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive 24-Hour Solar Muhurat Dial with Live Time Scrubber */}
        <article className={`${hasChog ? 'lg:col-span-5' : 'lg:col-span-12'} rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4`}>
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, '२४-घंटे का सूर्य मुहूर्त चक्र', '24-Hour Solar Muhurat Dial')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(
                  languageMode,
                  'किसी भी समय के शुभ-अशुभ काल जाँचने हेतु स्लाइडर घुमाएँ',
                  'Scrub time to inspect Shubh & Ashubh Kaals'
                )}
              </p>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-mono text-lg font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                {format24h(inspectedMinutes)}
              </span>
              {isScrubbing && (
                <button
                  type="button"
                  onClick={() => setScrubMinutes(null)}
                  className="text-[11px] font-medium text-light-secondary dark:text-dark-secondary hover:underline"
                >
                  {pickLang(languageMode, 'वर्तमान समय पर लौटें', 'Snap to Live')}
                </button>
              )}
            </div>
          </header>

          {/* Interactive Pointer-Scrubbable SVG 24-Hour Dial */}
          <div className="flex items-center justify-center py-1">
            <svg
              ref={dialSvgRef}
              viewBox="0 0 220 220"
              tabIndex={0}
              className="w-52 h-52 select-none touch-none cursor-grab active:cursor-grabbing rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              role="slider"
              aria-label={
                isEn
                  ? '24-Hour Solar Muhurat Dial — drag or use arrow keys to inspect times'
                  : '२४-घंटे का सूर्य मुहूर्त चक्र — समय चुनने हेतु घुमाएँ या तीर कुंजी दबाएँ'
              }
              aria-valuemin={0}
              aria-valuemax={1439}
              aria-valuenow={Math.round(inspectedMinutes)}
              onKeyDown={handleDialKeyDown}
              onPointerDown={handleDialPointerDown}
              onPointerMove={handleDialPointerMove}
              onPointerUp={handleDialPointerUp}
              onPointerCancel={() => setIsDraggingDial(false)}
            >
              <circle
                cx="110"
                cy="110"
                r={DIAL_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-light-surface-container-high dark:text-dark-surface-container-high"
              />
              <circle
                cx="110"
                cy="110"
                r={DIAL_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                strokeDasharray={daylightArc.dashArray}
                strokeDashoffset={daylightArc.dashOffset}
                className="text-light-secondary/25 dark:text-dark-secondary/20"
              />
              {brahmaArc && (
                <circle
                  cx="110"
                  cy="110"
                  r={DIAL_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeDasharray={brahmaArc.dashArray}
                  strokeDashoffset={brahmaArc.dashOffset}
                  className="text-light-tertiary dark:text-dark-tertiary"
                />
              )}
              {rahuArc && (
                <circle
                  cx="110"
                  cy="110"
                  r={DIAL_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeDasharray={rahuArc.dashArray}
                  strokeDashoffset={rahuArc.dashOffset}
                  className="text-light-error dark:text-dark-error"
                />
              )}
              {abhijitArc && (
                <circle
                  cx="110"
                  cy="110"
                  r={DIAL_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeDasharray={abhijitArc.dashArray}
                  strokeDashoffset={abhijitArc.dashOffset}
                  className="text-light-secondary dark:text-dark-secondary"
                />
              )}
              {godhuliArc && (
                <circle
                  cx="110"
                  cy="110"
                  r={DIAL_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeDasharray={godhuliArc.dashArray}
                  strokeDashoffset={godhuliArc.dashOffset}
                  className="text-light-tertiary/75 dark:text-dark-tertiary/75"
                />
              )}
              <circle
                cx="110"
                cy="110"
                r="68"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="text-light-outline-variant dark:text-dark-outline-variant"
              />
              <text x="110" y="34" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono tabular-nums text-[9px]">00</text>
              <text x="186" y="113" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono tabular-nums text-[9px]">06</text>
              <text x="110" y="191" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono tabular-nums text-[9px]">12</text>
              <text x="34" y="113" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono tabular-nums text-[9px]">18</text>

              <g transform={`rotate(${needleAngle.toFixed(1)} 110 110)`}>
                <line
                  x1="110"
                  y1="110"
                  x2="110"
                  y2="28"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="text-light-primary dark:text-dark-primary"
                />
                <circle
                  cx="110"
                  cy="22"
                  r="6"
                  fill="currentColor"
                  className="text-light-primary dark:text-dark-primary"
                />
              </g>
              <circle cx="110" cy="110" r="5" fill="currentColor" className="text-light-primary dark:text-dark-primary" />

              <text
                x="110"
                y="102"
                textAnchor="middle"
                className="fill-current text-light-on-surface dark:text-dark-on-surface font-body text-[11px] font-semibold"
              >
                {activeHoraState.activeHora.nameHi}
              </text>
              <text
                x="110"
                y="122"
                textAnchor="middle"
                className={`fill-current ${qualityToneClass(moment.overallQuality)} font-body text-[11px] font-medium`}
              >
                {moment.overallLabelHi.slice(0, 22)}
              </text>
            </svg>
          </div>

          {/* Time Scrubber */}
          <div className="flex flex-col gap-1.5">
            <input
              type="range"
              min={0}
              max={1439}
              value={Math.max(0, Math.min(1439, Math.round(inspectedMinutes)))}
              onChange={(e) => setScrubMinutes(Number(e.target.value))}
              aria-label="२४-घंटे का समय चुनें"
              className="w-full accent-light-primary dark:accent-dark-primary"
            />
            <div className="flex justify-between font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>00:00</span>
              <span>{format24h(panchang.sunriseMinutes)} ↑</span>
              <span>12:00</span>
              <span>{format24h(panchang.sunsetMinutes)} ↓</span>
              <span>23:59</span>
            </div>
          </div>

          {/* Inspected Moment Readout */}
          <div className="p-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-xs flex flex-col gap-1">
            <div className={`font-semibold ${qualityToneClass(moment.overallQuality)}`}>
              {moment.overallLabelHi}
              {moment.activeChoghadiya ? ` · ${moment.activeChoghadiya.nameHi}` : ''}
            </div>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {moment.summaryHi}
            </p>
            <PlainMeaning reading={moment.plain} />
          </div>

          {/* 4 Clickable Anchor Jump Controls (Snap Dial Immediately) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
            <button
              type="button"
              aria-pressed={isWindowActive(brahma)}
              onClick={() => jumpToWindow(brahma)}
              className={`p-2 rounded-lg border text-left flex flex-col gap-0.5 transition-colors ${
                isWindowActive(brahma)
                  ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary/12 dark:bg-dark-tertiary/15'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container hover:border-light-tertiary'
              }`}
            >
              <span className="font-medium text-light-tertiary dark:text-dark-tertiary whitespace-nowrap">
                {isEn ? 'Brahma' : 'ब्रह्म मुहूर्त'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {brahma ? `${format24h(brahma.startMinutes)}–${format24h(brahma.endMinutes)}` : '—'}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={isWindowActive(abhijit)}
              onClick={() => jumpToWindow(abhijit)}
              className={`p-2 rounded-lg border text-left flex flex-col gap-0.5 transition-colors ${
                isWindowActive(abhijit)
                  ? 'border-light-secondary dark:border-dark-secondary bg-light-secondary/12 dark:bg-dark-secondary/15'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container hover:border-light-secondary'
              }`}
            >
              <span className="font-medium text-light-secondary dark:text-dark-secondary whitespace-nowrap">
                {isEn ? 'Abhijit' : 'अभिजित'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {abhijit ? `${format24h(abhijit.startMinutes)}–${format24h(abhijit.endMinutes)}` : '—'}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={isWindowActive(rahu)}
              onClick={() => jumpToWindow(rahu)}
              className={`p-2 rounded-lg border text-left flex flex-col gap-0.5 transition-colors ${
                isWindowActive(rahu)
                  ? 'border-light-error dark:border-dark-error bg-light-error/12 dark:bg-dark-error/15'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container hover:border-light-error'
              }`}
            >
              <span className="font-medium text-light-error dark:text-dark-error whitespace-nowrap">
                {isEn ? 'Rahu Kaal' : 'राहुकाल'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {rahu ? `${format24h(rahu.startMinutes)}–${format24h(rahu.endMinutes)}` : '—'}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={isWindowActive(godhuli)}
              onClick={() => jumpToWindow(godhuli)}
              className={`p-2 rounded-lg border text-left flex flex-col gap-0.5 transition-colors ${
                isWindowActive(godhuli)
                  ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary/12 dark:bg-dark-tertiary/15'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container hover:border-light-tertiary'
              }`}
            >
              <span className="font-medium text-light-tertiary dark:text-dark-tertiary whitespace-nowrap">
                {isEn ? 'Godhuli' : 'गोधूलि वेला'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {godhuli ? `${format24h(godhuli.startMinutes)}–${format24h(godhuli.endMinutes)}` : '—'}
              </span>
            </button>
          </div>
        </article>

        {/* Day & Night Choghadiya Explorer */}
        {hasChog && (
        <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'चौघड़िया चक्र', 'Choghadiya Explorer')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {panchang.weekdayHi} ·{' '}
                {chogPeriod === 'day'
                  ? pickLang(languageMode, 'दिन के ८ भाग (सूर्योदय से सूर्यास्त)', 'Daytime 8-Part Windows')
                  : pickLang(languageMode, 'रात्रि के ८ भाग (सूर्यास्त से प्रातः)', 'Nighttime 8-Part Windows')}
              </p>
            </div>

            <div
              className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
              role="group"
              aria-label="Day or Night Choghadiya"
            >
              <button
                type="button"
                aria-pressed={chogPeriod === 'day'}
                onClick={() => setChogPeriod('day')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chogPeriod === 'day'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'दिन (Day)', 'Day (दिन)')}
              </button>
              <button
                type="button"
                aria-pressed={chogPeriod === 'night'}
                onClick={() => setChogPeriod('night')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  chogPeriod === 'night'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'रात्रि (Night)', 'Night (रात्रि)')}
              </button>
            </div>
          </header>

          {choghadiyaList.length === 0 ? (
            <div className="py-10 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                'इस कार्य श्रेणी के लिए चयनित अवधि में कोई विशेष चौघड़िया नहीं मिला — "सभी शुभ मुहूर्त" चुनें।',
                'No Choghadiya windows match this activity filter in the selected period.'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {choghadiyaList.map((slot) => {
                const isActive =
                  inspectedMinutes >= slot.startMinutes && inspectedMinutes < slot.endMinutes;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setScrubMinutes(Math.round((slot.startMinutes + slot.endMinutes) / 2) % 1440)}
                    className={`text-left p-3 rounded-lg border transition-colors flex items-start justify-between gap-2 ${
                      isActive
                        ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container'
                        : slot.quality === 'ati-shubh' || slot.quality === 'shubh'
                          ? 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/50 hover:border-light-tertiary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-outline'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className={`text-xs sm:text-sm font-semibold ${isActive ? 'text-light-primary dark:text-dark-primary' : qualityToneClass(slot.quality)}`}>
                        {slot.nameHi}
                        <span className="font-normal text-xs ml-1.5">
                          · {isActive ? pickLang(languageMode, 'सक्रिय', 'Active Now') : slot.qualityLabelHi}
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 line-clamp-2">
                        {slot.subtitleHi || slot.descriptionHi}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums font-medium text-light-on-surface dark:text-dark-on-surface shrink-0">
                      {formatTimeShortHi(slot.startMinutes)}–{formatTimeShortHi(slot.endMinutes)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <footer className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {pickLang(
                languageMode,
                'किसी भी चौघड़िया पर क्लिक करें — सूर्य चक्र तुरंत उस समय पर सेट होगा।',
                'Click any Choghadiya card to inspect that exact window on the Solar Dial.'
              )}
            </span>
            <span className="font-mono tabular-nums">
              {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)}
            </span>
          </footer>
        </article>
        )}
      </section>
      </PhoneFold>

      {/* Monthly Muhurat Quick Search (Feature #11) */}
      <PhoneFold title={pickLang(languageMode, 'पूरे महीने के मुहूर्त', 'Muhurats of the month')}>
      <MonthlyMuhuratQuickSearchCard
        selectedDate={selectedDate}
        city={panchang.city}
        onSelectDate={(d) => {
          onSelectDate(d);
          setScrubMinutes(null);
        }}
        onOpenFullMuhuratCalendar={onOpenMuhuratCalendar}
      />
      </PhoneFold>

      {/* Shubh Muhurats & Ashubh Kaals Side-by-Side Ledger */}
      <PhoneFold title={pickLang(languageMode, 'शुभ और अशुभ समय', 'Good and avoid times')}>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-base font-semibold text-light-tertiary dark:text-dark-tertiary">
                {pickLang(languageMode, 'प्रमुख शुभ मुहूर्त', 'Auspicious Muhurats')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'कार्य-सिद्धि व मंगल आरंभ वेला', 'High-Value Auspicious Windows')}
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {filteredShubh.length} {isEn ? 'slots' : 'मुहूर्त'}
            </span>
          </header>

          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {filteredShubh.map((w) => {
              const isNow = inspectedMinutes >= w.startMinutes && inspectedMinutes < w.endMinutes;
              return (
                <div key={w.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {w.nameHi}
                      {isNow && (
                        <span className="ml-2 text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                          · {pickLang(languageMode, 'अभी सक्रिय', 'Active Now')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {w.subtitleHi}
                    </p>
                  </div>
                  <span className="font-mono text-xs sm:text-sm tabular-nums font-medium text-light-tertiary dark:text-dark-tertiary whitespace-nowrap shrink-0">
                    {formatTimeShortHi(w.startMinutes)} – {formatTimeShortHi(w.endMinutes)}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-base font-semibold text-light-error dark:text-dark-error">
                {pickLang(languageMode, 'वर्ज्य एवं अशुभ काल', 'Inauspicious / Caution Periods')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'राहुकाल, यमगण्ड, गुलिक व दुर्मुहूर्त', 'Rahu Kaal, Yamaganda, Gulika & Durmuhurta')}
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {panchang.ashubhKaals.length} {isEn ? 'slots' : 'काल'}
            </span>
          </header>

          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {panchang.ashubhKaals.map((w) => {
              const isNow = inspectedMinutes >= w.startMinutes && inspectedMinutes < w.endMinutes;
              return (
                <div key={w.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {w.nameHi}
                      {isNow && (
                        <span className="ml-2 text-xs font-medium text-light-error dark:text-dark-error">
                          · {pickLang(languageMode, 'अभी सक्रिय', 'Active Now')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {w.subtitleHi}
                    </p>
                  </div>
                  <span className="font-mono text-xs sm:text-sm tabular-nums font-medium text-light-error dark:text-dark-error whitespace-nowrap shrink-0">
                    {formatTimeShortHi(w.startMinutes)} – {formatTimeShortHi(w.endMinutes)}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </section>
      </PhoneFold>

      {/* Constructive Psychological Framing & Reframe Banner */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
            psychology
          </span>
          <h2 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'मनोवैज्ञानिक एवं व्यावहारिक दृष्टिकोण (Constructive Framing)', 'Psychological Reframe & Guidance')}
          </h2>
        </div>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          {pickLang(
            languageMode,
            'राहुकाल या अशुभ काल का उद्देश्य भय पैदा करना नहीं, बल्कि उस समय उच्च-जोखिम वाले वित्तीय निर्णयों या नए समझौतों से बचकर अंतर्मुखता (Introspection), ध्यान, और प्रशासनिक कार्यों (Administrative planning) पर ध्यान केंद्रित करना है। समय के प्रति जागरूकता ही सर्वश्रेष्ठ सुरक्षा है।',
            'Astrological caution windows (such as Rahu Kaal) are designed not to induce fear, but to redirect high-stakes decision-making toward introspection, meditation, and administrative maintenance. Mindfulness is your highest shield.'
          )}
        </p>
      </section>

      {/* 24-Hour Graha Hora Schedule Table */}
      <PhoneFold title={pickLang(languageMode, 'ग्रह होरा', 'Planet hora')}>
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
        <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'ग्रह होरा सारिणी (२४ घंटे)', 'Graha Hora Schedule')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {panchang.weekdayHi} ·{' '}
                {pickLang(
                  languageMode,
                  `वर्तमान सक्रिय: ${activeHoraState.activeHora.nameHi} (${Math.round(activeHoraState.remainingMinutes)} मिनट शेष)`,
                  `Active Now: ${activeHoraState.activeHora.nameHi} (${Math.round(activeHoraState.remainingMinutes)}m remaining)`
                )}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <button
                type="button"
                aria-pressed={horaPeriod === 'day'}
                onClick={() => setHoraPeriod('day')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  horaPeriod === 'day'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {pickLang(languageMode, 'दिन की १२ होरा', 'Day 12 Horas')}
              </button>
              <button
                type="button"
                aria-pressed={horaPeriod === 'night'}
                onClick={() => setHoraPeriod('night')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  horaPeriod === 'night'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {pickLang(languageMode, 'रात्रि की १२ होरा', 'Night 12 Horas')}
              </button>
            </div>
          </div>

          {/* Planet Filter Strip */}
          <div className="flex items-center gap-1.5 flex-wrap pb-0.5">
            {HORA_PLANET_FILTERS.map((pf) => {
              const selected = horaPlanet === pf.key;
              return (
                <button
                  key={pf.key}
                  type="button"
                  onClick={() => setHoraPlanet(pf.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selected
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {pf.symbol ? `${pf.symbol} ` : ''}
                  {isEn ? HORA_PLANET_EN[pf.key] ?? pf.labelHi : pf.labelHi}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Planetary hour timings" className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="px-5 py-3 font-medium">
                  {pickLang(languageMode, 'होरा स्वामी', 'Hora Ruler')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  {pickLang(languageMode, 'समय अवधि', 'Time Window')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  {pickLang(languageMode, 'उपयुक्त कार्य व मार्गदर्शन', 'Recommended Activity')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium text-right">
                  {pickLang(languageMode, 'प्रभाव', 'Quality')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs sm:text-sm">
              {filteredHoras.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'इस फ़िल्टर में कोई होरा नहीं मिली।', 'No planetary hours match this filter.')}
                  </td>
                </tr>
              ) : (
                filteredHoras.map((h) => {
                  const isActive = activeHoraState.activeHora.id === h.id;
                  return (
                    <tr
                      key={h.id}
                      className={
                        isActive
                          ? 'bg-light-surface-container-low dark:bg-dark-surface-container'
                          : ''
                      }
                    >
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className={`font-semibold ${isActive ? 'text-light-primary dark:text-dark-primary' : 'text-light-on-surface dark:text-dark-on-surface'}`}>
                          {h.planetSymbol ? `${h.planetSymbol} ` : ''}
                          {h.nameHi}
                          {isActive && (
                            <span className="ml-1.5 text-xs font-medium text-light-primary dark:text-dark-primary">
                              · {pickLang(languageMode, 'सक्रिय', 'Active')}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          #{h.horaNumber} · {h.elementHi}
                        </div>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {formatTimeShortHi(h.startMinutes)} – {formatTimeShortHi(h.endMinutes)}
                      </td>
                      <td className="px-5 py-3 min-w-[240px]">
                        <div className="text-light-on-surface dark:text-dark-on-surface">
                          {h.suitableForHi.join(' · ')}
                        </div>
                        {h.avoidForHi && (
                          <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                            {pickLang(languageMode, 'बचें:', 'Avoid:')} {h.avoidForHi}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <span className={`text-xs font-semibold ${qualityToneClass(h.quality)}`}>
                          {h.qualityLabelHi}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      </PhoneFold>

      <PhoneFold title={pickLang(languageMode, 'यात्रा की दिशा', 'Travel direction')}>
      <DishaShoolTravelAdvisorCard panchang={panchang} languageMode={languageMode} />
      </PhoneFold>

      {/* 60-Day Goal-Based Shubh Muhurat Quick-Planner */}
      <PhoneFold title={pickLang(languageMode, 'काम का मुहूर्त खोजें', 'Find a time for your work')}>
      <ShubhMuhuratQuickPlannerCard
        selectedDate={selectedDate}
        city={panchang.city}
        languageMode={languageMode}
        onSelectDate={onSelectDate}
      />
      </PhoneFold>
    </div>
  );
};
