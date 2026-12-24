import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import {
  LIFE_EVENT_RULES,
  MIN_EVENTS,
  loadLifeEvents,
  rateBirthTimes,
  saveLifeEvents,
  type BirthTimeResult,
  type LifeEvent,
  type LifeEventType,
} from '../../lib/birthTimeFromEvents';

interface Props {
  profileId: string;
  birthDateStr: string;
  birthTimeStr: string;
  city: CityLocation;
  isEn: boolean;
  /** ऊपर वाले स्लाइडर पर यह अंतर लगाकर देखना */
  onTry: (offsetMinutes: number) => void;
}

const clock = (time: string, offset: number) => {
  const [h, m] = time.split(':').map(Number);
  const t = ((h || 0) * 60 + (m || 0) + offset + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** बीती घटनाओं से जन्म समय की परख */
export const LifeEventsBirthTimeCard: React.FC<Props> = ({ profileId, birthDateStr, birthTimeStr, city, isEn, onTry }) => {
  const [events, setEvents] = useState<LifeEvent[]>(() => loadLifeEvents(profileId));
  const [type, setType] = useState<LifeEventType>('marriage');
  const [when, setWhen] = useState('');
  const [result, setResult] = useState<BirthTimeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const thisMonth = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const change = (list: LifeEvent[]) => {
    setEvents(list);
    saveLifeEvents(profileId, list);
    setResult(null);
  };
  const add = () => {
    if (!/^\d{4}-\d{2}$/.test(when) || when <= birthDateStr.slice(0, 7) || when > thisMonth) return;
    change([...events, { id: `${Date.now()}`, type, when }]);
    setWhen('');
  };
  const run = () => {
    setBusy(true);
    // पहले "देख रहे हैं" दिखे, फिर गणना
    window.setTimeout(() => {
      setResult(rateBirthTimes({ birthDateStr, birthTimeStr, city, events }));
      setBusy(false);
    }, 30);
  };
  const input = 'h-11 px-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface';
  const muted = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';

  return (
    <section data-life-events className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4 text-light-on-surface dark:text-dark-on-surface">
      <div>
        <h3 className="font-title text-base font-bold">{isEn ? 'Check the birth time with past events' : 'बीती घटनाओं से जन्म समय परखें'}</h3>
        <p className={`mt-1 text-sm ${muted}`}>
          {isEn
            ? `Add at least ${MIN_EVENTS} big events with month and year. The app tries every time from one hour before to one hour after.`
            : `कम से कम ${MIN_EVENTS} बड़ी घटनाएँ महीने और साल के साथ डालें। ऐप एक घंटा पहले से एक घंटा बाद तक का हर समय आज़माकर देखेगी।`}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs font-semibold">
          {isEn ? 'What happened' : 'क्या हुआ'}
          <select value={type} onChange={(e) => setType(e.target.value as LifeEventType)} className={input}>
            {(Object.keys(LIFE_EVENT_RULES) as LifeEventType[]).map((t) => (
              <option key={t} value={t}>{isEn ? LIFE_EVENT_RULES[t].en : LIFE_EVENT_RULES[t].hi}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold">
          {isEn ? 'Month and year' : 'महीना और साल'}
          <input type="month" value={when} min={birthDateStr.slice(0, 7)} max={thisMonth} placeholder="2017-11" onChange={(e) => setWhen(e.target.value)} className={input} />
        </label>
        <button type="button" onClick={add} disabled={!when} className="h-11 px-4 rounded-lg border border-indigo-500/50 text-sm font-bold text-indigo-800 dark:text-indigo-200 disabled:opacity-50">
          {isEn ? 'Add' : 'जोड़ें'}
        </button>
      </div>

      {events.length > 0 && (
        <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          {events.map((e) => (
            <li key={e.id} className="py-1 flex items-center justify-between gap-2 text-sm">
              <span>{isEn ? LIFE_EVENT_RULES[e.type].en : LIFE_EVENT_RULES[e.type].hi}</span>
              <span className="flex items-center gap-3 tabular-nums">
                {e.when.slice(5, 7)}/{e.when.slice(0, 4)}
                <button type="button" onClick={() => change(events.filter((x) => x.id !== e.id))} className={`min-h-[44px] px-2 text-xs font-semibold underline ${muted}`}>
                  {isEn ? 'Remove' : 'हटाएँ'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={run}
        disabled={events.length < MIN_EVENTS || busy}
        className="self-start min-h-[44px] px-4 rounded-xl bg-indigo-700 text-white text-sm font-bold disabled:opacity-50"
      >
        {busy
          ? isEn ? 'Checking…' : 'देख रहे हैं…'
          : events.length < MIN_EVENTS
            ? isEn ? `${MIN_EVENTS - events.length} more needed` : `${MIN_EVENTS - events.length} घटनाएँ और डालें`
            : isEn ? 'Check birth time' : 'जन्म समय परखें'}
      </button>

      {result && (
        <div className="flex flex-col gap-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-4">
          <p className="text-sm">
            {isEn ? 'Best match: ' : 'सबसे ज़्यादा मेल: '}
            <strong className="text-lg tabular-nums">
              {clock(birthTimeStr, result.best.from)}
              {result.best.to > result.best.from && ` ${isEn ? 'to' : 'से'} ${clock(birthTimeStr, result.best.to)}`}
            </strong>
          </p>
          <div className="flex items-end gap-px h-16" role="img" aria-label={isEn ? 'Match for each time' : 'हर समय का मेल'}>
            {result.curve.map((c) => (
              <span
                key={c.offsetMinutes}
                title={`${clock(birthTimeStr, c.offsetMinutes)} · ${c.score}%`}
                className={`flex-1 rounded-t-sm ${c.offsetMinutes === 0 ? 'bg-amber-600' : c.offsetMinutes >= result.best.from && c.offsetMinutes <= result.best.to ? 'bg-indigo-600' : 'bg-indigo-600/30'}`}
                style={{ height: `${Math.max(4, c.score)}%` }}
              />
            ))}
          </div>
          <p className={`text-xs ${muted}`}>
            {isEn ? 'Orange is the saved time, dark blue is the best match.' : 'नारंगी = अभी वाला समय, गहरा नीला = सबसे ज़्यादा मेल।'}
          </p>
          <p className="text-sm font-semibold">
            {result.trust === 'good'
              ? isEn ? `Good sign: only ${result.luckPct}% of random dates match this well.` : `अच्छा इशारा: बेतरतीब तारीख़ों में से सिर्फ़ ${result.luckPct}% इतना मेल देती हैं।`
              : result.trust === 'fair'
                ? isEn ? `A light hint: ${result.luckPct}% of random dates match this well. Add more events.` : `हल्का इशारा: बेतरतीब तारीख़ों में से ${result.luckPct}% भी इतना मेल दे देती हैं। और घटनाएँ जोड़ें।`
                : isEn ? `Do not change the time on this: ${result.luckPct}% of random dates match just as well.` : `इस पर समय न बदलें: बेतरतीब तारीख़ों में से ${result.luckPct}% भी इतना ही मेल दे देती हैं।`}
          </p>
          {result.trust !== 'weak' && result.best.center !== 0 && Math.abs(result.best.center) <= 30 && (
            <button type="button" onClick={() => onTry(result.best.center)} className="self-start min-h-[44px] px-4 rounded-lg border border-indigo-500/50 text-sm font-bold text-indigo-800 dark:text-indigo-200">
              {isEn ? `See the chart for ${clock(birthTimeStr, result.best.center)}` : `${clock(birthTimeStr, result.best.center)} की कुंडली देखें`}
            </button>
          )}
          <p className={`text-xs ${muted}`}>
            {isEn ? 'This is a hint, not proof. Trust a hospital record first.' : 'यह इशारा है, सबूत नहीं। अस्पताल का लिखा समय हो तो वही मानें।'}
          </p>
        </div>
      )}
    </section>
  );
};
