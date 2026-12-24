import React, { useMemo, useState } from 'react';
import { AlertCircle, Ban, CheckCircle2, ChevronLeft, ChevronRight, Clock, Sparkles, XCircle } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { easyMuhuratMeaning } from '../../lib/easyMuhurat';
import { calculateVedicPanchang } from '../../lib/vedicPanchang';

type TimePillLevel = 'ati-shubh' | 'shubh' | 'samanya' | 'ashubh';

const TIME_PILL_STYLES: Record<
  TimePillLevel | 'rahu',
  { labelHi: string; icon: typeof Clock; className: string }
> = {
  rahu: {
    labelHi: 'राहु काल, अशुभ',
    icon: Ban,
    className: 'bg-rose-700 border-rose-700 text-white',
  },
  ashubh: {
    labelHi: 'अशुभ',
    icon: XCircle,
    className:
      'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200',
  },
  samanya: {
    labelHi: 'सावधानी',
    icon: AlertCircle,
    className:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200',
  },
  shubh: {
    labelHi: 'शुभ',
    icon: CheckCircle2,
    className:
      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200',
  },
  'ati-shubh': {
    labelHi: 'अति शुभ',
    icon: Sparkles,
    className: 'bg-emerald-800 border-emerald-800 text-white',
  },
};

// सारे समय दिन के ही हैं, इसलिए पिल में "प्रातः/अपराह्न" की ज़रूरत नहीं
const pillTime = (min: number): string => {
  const m = Math.round(min);
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
};

const pillName = (nameHi: string): string =>
  nameHi === 'राहुकाल' ? 'राहु काल' : nameHi.replace(/ \(विष्टि करण\)$/, '').replace(/ (काल|मुहूर्त)$/, '');

interface TimeRow {
  id: string;
  nameHi: string;
  level: TimePillLevel;
  startMinutes: number;
  endMinutes: number;
  meaningHi: string;
}

const isGood = (row: TimeRow) => row.level === 'shubh' || row.level === 'ati-shubh';
const styleOf = (row: TimeRow) => TIME_PILL_STYLES[row.id === 'rahu-kaal' ? 'rahu' : row.level];
const rangeOf = (row: TimeRow) => `${pillTime(row.startMinutes)}–${pillTime(row.endMinutes)}`;

// बीता हुआ समय: वही रंग, बहुत हल्का, अक्षर स्लेटी
const PASSED_BAD = 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/40 text-muted-foreground';
const PASSED_CAUTION = 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/40 text-muted-foreground';
const PASSED_GOOD =
  'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/40 text-muted-foreground';
const passedClass = (row: TimeRow) =>
  isGood(row) ? PASSED_GOOD : row.level === 'samanya' ? PASSED_CAUTION : PASSED_BAD;

/** समय के क्रम से जगह: बाद का समय (किसी भी तरफ़ का) पहले वाले से ऊपर कभी न दिखे */
function placeRows(rows: TimeRow[]): Array<{ row: TimeRow; col: 1 | 2; line: number }> {
  const last = { 1: 0, 2: 0 };
  return [...rows]
    .sort((a, b) => a.startMinutes - b.startMinutes)
    .map((row) => {
      const col = isGood(row) ? 2 : 1;
      const line = Math.max(last[col] + 1, last[col === 1 ? 2 : 1]);
      last[col] = line;
      return { row, col, line };
    });
}

/** उस दिन के सूर्योदय से सूर्यास्त तक के शुभ-अशुभ समय */
function dayRows(day: Date, city: CityLocation): TimeRow[] {
  const panchang = calculateVedicPanchang(day, city);
  const sunriseMin = panchang.sunriseMinutes || 360;
  const sunsetMin = panchang.sunsetMinutes || 1080;
  const list: TimeRow[] = [];

  // Ashubh kaals falling in daytime
  panchang.ashubhKaals.forEach((k) => {
    if (k.startMinutes < sunsetMin && k.endMinutes > sunriseMin) {
      const isSamanya = k.quality === 'samanya' || k.id === 'gulika';
      list.push({
        id: k.id,
        nameHi: k.nameHi,
        level: isSamanya ? 'samanya' : 'ashubh',
        startMinutes: Math.max(sunriseMin, k.startMinutes),
        endMinutes: Math.min(sunsetMin, k.endMinutes),
        meaningHi: easyMuhuratMeaning(k.id, k.quality),
      });
    }
  });

  // Shubh muhurats falling in daytime
  panchang.shubhMuhurats.forEach((m) => {
    if (m.id === 'brahma' || m.id === 'pratah-sandhya' || m.id === 'nishita') return;
    if (m.startMinutes < sunsetMin && m.endMinutes > sunriseMin) {
      list.push({
        id: m.id,
        nameHi: m.nameHi,
        level: m.quality === 'ati-shubh' ? 'ati-shubh' : 'shubh',
        startMinutes: Math.max(sunriseMin, m.startMinutes),
        endMinutes: Math.min(sunsetMin, m.endMinutes),
        meaningHi: easyMuhuratMeaning(m.id, m.quality),
      });
    }
  });

  list.sort((a, b) => a.startMinutes - b.startMinutes);
  return list;
}

const WEEKDAYS = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const MONTHS = ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];

/** आज का सही समय: बाएँ टालने वाले, दाएँ अच्छे समय, ऊपर से नीचे घड़ी के क्रम में; दबाने पर नीचे मतलब */
export const SimpleTimeCard: React.FC<{ city: CityLocation; today: Date; nowMinutes: number }> = ({
  city,
  today,
  nowMinutes: clockMinutes,
}) => {
  const [openId, setOpenId] = useState<string | null>(null);
  // आज से कितने दिन आगे (+) या पीछे (-); पेज खुलने पर हमेशा आज
  const [offset, setOffset] = useState(0);
  const day = useMemo(
    () => (offset === 0 ? today : new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12)),
    [today, offset],
  );
  const rows = useMemo(() => dayRows(day, city), [day, city]);
  // बीता दिन पूरा हल्का, आने वाला दिन पूरा गहरा
  const nowMinutes = offset === 0 ? clockMinutes : offset < 0 ? Infinity : -1;
  const running = rows.some((r) => nowMinutes >= r.startMinutes && nowMinutes < r.endMinutes);
  const next = running || offset !== 0
    ? undefined
    : [...rows].sort((a, b) => a.startMinutes - b.startMinutes).find((r) => r.startMinutes > nowMinutes);
  const open = rows.find((r) => r.id === openId) ?? null;

  return (
    <section data-simple-time className="bg-card border border-border rounded-xl p-3 sm:p-4 shadow-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-theme-600 dark:text-theme-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-foreground whitespace-nowrap">
            {offset === 0 ? 'आज का' : Math.abs(offset) === 1 ? 'कल का' : 'इस दिन का'} सही समय
          </h2>
        </div>
        <div className="flex items-center rounded-lg border border-border">
          <button
            type="button"
            aria-label="पिछला दिन"
            onClick={() => setOffset(offset - 1)}
            className="w-10 h-10 inline-flex items-center justify-center rounded-l-lg text-theme-700 dark:text-theme-300 hover:bg-muted"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            data-time-day
            disabled={offset === 0}
            title={offset === 0 ? undefined : 'आज पर लौटें'}
            onClick={() => setOffset(0)}
            className={`h-10 min-w-[5.25rem] px-1 text-sm font-bold whitespace-nowrap text-foreground ${
              offset === 0 ? '' : 'underline underline-offset-4 decoration-2 decoration-yellow-500 cursor-pointer'
            }`}
          >
            {WEEKDAYS[day.getDay()]}, {day.getDate()} {MONTHS[day.getMonth()]}
          </button>
          <button
            type="button"
            aria-label="अगला दिन"
            onClick={() => setOffset(offset + 1)}
            className="w-10 h-10 inline-flex items-center justify-center rounded-r-lg text-theme-700 dark:text-theme-300 hover:bg-muted"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 items-center">
        <h3 className="flex items-center gap-1 text-sm font-bold text-rose-700 dark:text-rose-300">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          इनसे बचें
        </h3>
        <h3 className="flex items-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          अच्छा समय
        </h3>
        {placeRows(rows).map(({ row, col, line }) => {
          const style = styleOf(row);
          const Icon = style.icon;
          const active = nowMinutes >= row.startMinutes && nowMinutes < row.endMinutes;
          const passed = nowMinutes >= row.endMinutes;
          const selected = row.id === openId;
          return (
            <div
              key={row.id}
              style={{ gridColumn: col, gridRow: line + 1 }}
              className={active ? 'rounded-lg bg-yellow-400 p-[5px]' : ''}
            >
              <button
                type="button"
                aria-pressed={selected}
                aria-controls="simple-time-meaning"
                onClick={() => setOpenId(selected ? null : row.id)}
                className="block w-full rounded-md bg-card text-left cursor-pointer"
              >
                <span
                  className={`flex flex-col justify-center min-h-[46px] rounded-md border px-2 py-1 leading-tight ${
                    passed ? passedClass(row) : style.className
                  } ${selected ? 'outline-2 outline-offset-1 outline-foreground' : ''}`}
                >
                  <span className="flex items-center gap-1 text-sm font-bold whitespace-nowrap">
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only">{style.labelHi}:</span>
                    {pillName(row.nameHi)}
                  </span>
                  <span className="flex items-center justify-between gap-1 text-[0.8125rem] font-semibold tabular-nums whitespace-nowrap">
                    {rangeOf(row)}
                    {active && (
                      <span className="rounded bg-yellow-400 px-0.5 -mr-1 text-xs font-extrabold text-black">अभी</span>
                    )}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <p
        id="simple-time-meaning"
        aria-live="polite"
        className="rounded-lg bg-muted/60 px-3 py-2 text-sm leading-relaxed text-foreground"
      >
        {open ? (
          <>
            <strong>
              {pillName(open.nameHi)} ({rangeOf(open)}):
            </strong>{' '}
            {open.meaningHi}
          </>
        ) : (
          <>
            {next && `अभी इनमें से कोई समय नहीं चल रहा, अगला ${pillName(next.nameHi)} ${pillTime(next.startMinutes)} पर है। `}
            किसी भी समय को दबाएँ, उसका मतलब यहाँ दिखेगा।
            {offset !== 0 && ' आज पर लौटने के लिए ऊपर तारीख दबाएँ।'}
          </>
        )}
      </p>
    </section>
  );
};
