import React, { useState } from 'react';
import { AlertCircle, Ban, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';

type TimePillLevel = 'ati-shubh' | 'shubh' | 'samanya' | 'ashubh';

const TIME_PILL_STYLES: Record<
  TimePillLevel | 'rahu',
  { labelHi: string; icon: typeof Clock; className: string; bar: string; mark: string }
> = {
  rahu: {
    labelHi: 'राहु काल, अशुभ',
    icon: Ban,
    className: 'bg-rose-700 border-rose-700 text-white',
    bar: 'bg-rose-700',
    mark: 'text-rose-700 dark:text-rose-300',
  },
  ashubh: {
    labelHi: 'अशुभ',
    icon: XCircle,
    className:
      'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200',
    bar: 'bg-rose-400',
    mark: 'text-rose-700 dark:text-rose-300',
  },
  samanya: {
    labelHi: 'सावधानी',
    icon: AlertCircle,
    className:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200',
    bar: 'bg-orange-500',
    mark: 'text-amber-700 dark:text-amber-300',
  },
  shubh: {
    labelHi: 'शुभ',
    icon: CheckCircle2,
    className:
      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200',
    bar: 'bg-emerald-400',
    mark: 'text-emerald-700 dark:text-emerald-300',
  },
  'ati-shubh': {
    labelHi: 'अति शुभ',
    icon: Sparkles,
    className: 'bg-emerald-800 border-emerald-800 text-white',
    bar: 'bg-emerald-700',
    mark: 'text-emerald-700 dark:text-emerald-300',
  },
};

// सारे समय दिन के ही हैं, इसलिए पिल में "प्रातः/अपराह्न" की ज़रूरत नहीं
const pillTime = (min: number): string => {
  const m = Math.round(min);
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
};

const pillName = (nameHi: string): string =>
  nameHi === 'राहुकाल' ? 'राहु काल' : nameHi.replace(/ (काल|मुहूर्त)$/, '');

export interface TimeRow {
  id: string;
  nameHi: string;
  level: TimePillLevel;
  startMinutes: number;
  endMinutes: number;
  guidanceHi: string;
}

type TimeView = 'pills' | 'timeline' | 'list';
const VIEW_KEY = 'astropi_simple_time_view_v1';
const VIEWS: Array<{ id: TimeView; labelHi: string }> = [
  { id: 'pills', labelHi: 'छोटा' },
  { id: 'timeline', labelHi: 'टाइमलाइन' },
  { id: 'list', labelHi: 'सूची' },
];

const loadView = (): TimeView => {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    if (VIEWS.some((x) => x.id === v)) return v as TimeView;
  } catch {
    // ignore
  }
  return 'pills';
};

const styleOf = (row: TimeRow) => TIME_PILL_STYLES[row.id === 'rahu-kaal' ? 'rahu' : row.level];
const rangeOf = (row: TimeRow) => `${pillTime(row.startMinutes)}–${pillTime(row.endMinutes)}`;

interface SimpleTimeCardProps {
  rows: TimeRow[];
  nowMinutes: number;
  sunriseMin: number;
  sunsetMin: number;
}

/** आज का सही समय: एक ही जानकारी तीन तरह से (छोटी गोलियाँ, टाइमलाइन, सूची); चुना हुआ व्यू याद रहता है */
export const SimpleTimeCard: React.FC<SimpleTimeCardProps> = ({ rows, nowMinutes, sunriseMin, sunsetMin }) => {
  const [view, setView] = useState<TimeView>(loadView);
  const pick = (v: TimeView) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      // ignore
    }
  };
  const isActive = (r: TimeRow) => nowMinutes >= r.startMinutes && nowMinutes < r.endMinutes;
  const isPassed = (r: TimeRow) => nowMinutes >= r.endMinutes;

  return (
    <section data-simple-time className="bg-card border border-border rounded-xl p-3 sm:p-4 shadow-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-theme-600 dark:text-theme-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-foreground">आज का सही समय</h2>
        </div>
        <div role="group" aria-label="देखने का तरीका" className="flex rounded-lg border border-border bg-muted/60 p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => pick(v.id)}
              className={`min-h-[36px] px-2.5 rounded-md text-xs font-bold transition-colors ${
                view === v.id ? 'bg-theme-700 text-white' : 'text-foreground/80 hover:text-foreground'
              }`}
            >
              {v.labelHi}
            </button>
          ))}
        </div>
      </div>

      {view === 'pills' && <PillsView rows={rows} isActive={isActive} isPassed={isPassed} />}
      {view === 'timeline' && (
        <TimelineView
          rows={rows}
          isActive={isActive}
          isPassed={isPassed}
          nowMinutes={nowMinutes}
          from={Math.floor(sunriseMin / 60) * 60}
          to={Math.ceil(sunsetMin / 60) * 60}
        />
      )}
      {view === 'list' && <ListView rows={rows} isActive={isActive} isPassed={isPassed} />}
    </section>
  );
};

interface ViewProps {
  rows: TimeRow[];
  isActive: (r: TimeRow) => boolean;
  isPassed: (r: TimeRow) => boolean;
}

/** पतली पिल्स: निशान + नाम + समय। लाल = अशुभ, पीला = सावधानी, हरा = शुभ, गहरा हरा = अति शुभ */
const PillsView: React.FC<ViewProps> = ({ rows, isActive, isPassed }) => (
  <ul className="flex flex-wrap items-center gap-1.5" aria-label="आज के शुभ-अशुभ समय">
    {rows.map((row) => {
      const style = styleOf(row);
      const Icon = style.icon;
      const active = isActive(row);
      return (
        <li
          key={row.id}
          title={`${style.labelHi}: ${row.guidanceHi}`}
          className={active ? 'inline-flex items-center gap-1.5 rounded-md bg-yellow-400 p-1.5' : 'inline-flex'}
        >
          <span className="inline-flex rounded-full bg-card">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs leading-tight whitespace-nowrap ${style.className} ${
                isPassed(row) ? 'opacity-[0.72]' : ''
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{style.labelHi}:</span>
              <span className="font-bold">{pillName(row.nameHi)}</span>
              <span className="font-semibold tabular-nums">{rangeOf(row)}</span>
            </span>
          </span>
          {active && <span className="pr-1 text-xs font-extrabold text-black">अभी</span>}
        </li>
      );
    })}
  </ul>
);

const LEGEND: Array<keyof typeof TIME_PILL_STYLES> = ['ati-shubh', 'shubh', 'samanya', 'ashubh', 'rahu'];

/** टाइमलाइन: हर समय की अपनी लाइन, सबके लिए एक ही घड़ी; खड़ी लकीर = अभी */
const TimelineView: React.FC<ViewProps & { nowMinutes: number; from: number; to: number }> = ({
  rows,
  isActive,
  isPassed,
  nowMinutes,
  from,
  to,
}) => {
  const pct = (m: number) => ((m - from) / (to - from)) * 100;
  const hours: number[] = [];
  for (let m = from; m <= to; m += 120) hours.push(m);
  const showNow = nowMinutes >= from && nowMinutes <= to;
  const NAME_COL = 'w-[6.25rem] shrink-0';

  return (
    <div data-time-timeline>
      <div className="flex">
        <span className={NAME_COL} />
        <div className="relative flex-1 h-5 mr-3 text-xs font-semibold tabular-nums text-muted-foreground" aria-hidden="true">
          {hours.map((m) =>
            showNow && Math.abs(pct(m) - pct(nowMinutes)) < 11 ? null : (
              <span key={m} className="absolute -translate-x-1/2" style={{ left: `${pct(m)}%` }}>
                {Math.floor(m / 60) % 12 || 12}
              </span>
            ),
          )}
          {showNow && (
            <span
              className="absolute -translate-x-1/2 rounded bg-yellow-400 px-1 font-extrabold text-black"
              style={{ left: `${Math.min(95, Math.max(5, pct(nowMinutes)))}%` }}
            >
              अभी
            </span>
          )}
        </div>
      </div>
      <div className="relative">
        {/* घंटों की हल्की लकीरें, सब लाइनों के पीछे */}
        <div className="absolute inset-y-0 right-3 left-[6.25rem]" aria-hidden="true">
          {hours.map((m) => (
            <span key={m} className="absolute inset-y-0 w-px bg-border" style={{ left: `${pct(m)}%` }} />
          ))}
        </div>
        <ul className="relative" aria-label="आज के शुभ-अशुभ समय">
          {rows.map((row) => {
            const style = styleOf(row);
            const Icon = style.icon;
            const active = isActive(row);
            const left = pct(row.startMinutes);
            const right = pct(row.endMinutes);
            const textAfter = right < 55;
            return (
              <li
                key={row.id}
                title={`${style.labelHi}: ${row.guidanceHi}`}
                className={`flex items-center h-7 rounded-md ${active ? 'bg-yellow-400 text-black' : 'text-foreground'} ${
                  isPassed(row) ? 'opacity-[0.72]' : ''
                }`}
              >
                <span className={`${NAME_COL} inline-flex items-center gap-1 pl-1 text-xs font-bold whitespace-nowrap`}>
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? '' : style.mark}`} aria-hidden="true" />
                  <span className="sr-only">{style.labelHi}:</span>
                  {pillName(row.nameHi)}
                </span>
                <span className="relative flex-1 h-full mr-3">
                  <span
                    className={`absolute top-1.5 bottom-1.5 rounded ${style.bar} ${active ? 'ring-1 ring-black/60' : ''}`}
                    style={{ left: `${left}%`, width: `max(6px, ${right - left}%)` }}
                  />
                  {/* लकीर समय के अक्षरों के पीछे रहे, इसलिए हर लाइन में अलग */}
                  {showNow && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 w-0.5 -translate-x-1/2 ${active ? 'bg-black' : 'bg-foreground'}`}
                      style={{ left: `${pct(nowMinutes)}%` }}
                    />
                  )}
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 px-1 rounded text-xs font-semibold tabular-nums whitespace-nowrap ${
                      active ? 'bg-yellow-400' : 'bg-card'
                    }`}
                    style={textAfter ? { left: `calc(${right}% + 5px)` } : { right: `calc(${100 - left}% + 3px)` }}
                  >
                    {rangeOf(row)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-foreground" aria-hidden="true">
        {LEGEND.map((k) => (
          <li key={k} className="inline-flex items-center gap-1">
            <span className={`w-3 h-3 rounded-sm ${TIME_PILL_STYLES[k].bar}`} />
            {k === 'rahu' ? 'राहु काल' : TIME_PILL_STYLES[k].labelHi}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** सूची: समय, नाम और उस समय क्या करना है */
const ListView: React.FC<ViewProps> = ({ rows, isActive, isPassed }) => (
  <ul data-time-list className="divide-y divide-border/70" aria-label="आज के शुभ-अशुभ समय">
    {rows.map((row) => {
      const style = styleOf(row);
      const Icon = style.icon;
      const active = isActive(row);
      return (
        <li
          key={row.id}
          className={`flex items-center gap-2 px-1.5 py-1.5 ${active ? 'rounded-md bg-yellow-400 text-black' : 'text-foreground'} ${
            isPassed(row) ? 'opacity-[0.72]' : ''
          }`}
        >
          <span className="w-[5.25rem] shrink-0 text-[0.8125rem] font-bold tabular-nums whitespace-nowrap">{rangeOf(row)}</span>
          <Icon className={`w-4 h-4 shrink-0 ${active ? '' : style.mark}`} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-sm leading-snug">
            <span className="sr-only">{style.labelHi}: </span>
            <strong>{pillName(row.nameHi)}:</strong> {row.guidanceHi}
          </span>
          {active && <span className="shrink-0 text-xs font-extrabold">अभी</span>}
        </li>
      );
    })}
  </ul>
);
