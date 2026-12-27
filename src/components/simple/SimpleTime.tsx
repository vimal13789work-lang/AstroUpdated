import React, { useMemo, useRef, useState } from 'react';
import { useSwipe } from '../../hooks/useSwipe';
import type { CityLocation } from '../../data/indianCities';
import { remind } from '../../lib/remind';
import { clock, clockWord, dayAnswer, nextGood, type Span } from '../../lib/simpleDay';
import { calculateVedicPanchang } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { BackButton, BigButton, SunArc, useSay } from '../app/kit';
import { AvoidMark, TimeRow } from '../app/TimeRow';
import { SpanTimes, hasSpanTimes } from '../app/SpanTimes';
import { useLook } from '../look/parts';
import { SHORT_DAY } from './SimpleToday';

export const SimpleTime: React.FC<{ now: Date; city: CityLocation; onBack: () => void; onAll: () => void }> = ({ now, city, onBack, onAll }) => {
  const { isEn, say, num } = useSay();
  const look = useLook();
  const dateKey = now.toDateString();
  // पन्ना उसी दिन पर खुलता है जिस दिन अगला साफ़ अच्छा समय है
  const [offset, setOffset] = useState(() => Math.min(4, nextGood(now, city)?.offset ?? 0));
  const date = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12), [dateKey, offset]); // eslint-disable-line react-hooks/exhaustive-deps
  const panchang = useMemo(() => calculateVedicPanchang(date, city), [date, city]);
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const minute = offset === 0 ? now.getHours() * 60 + now.getMinutes() : -1;

  const coming = day.good.filter((s) => s.end > minute);
  const best = day.best && day.best.end > minute ? day.best : coming[0] ?? null;
  const rows = [...day.good.map((s) => ({ ...s, good: true })), ...day.bad.map((s) => ({ ...s, good: false }))]
    .filter((s) => s.end > Math.max(minute, panchang.sunriseMinutes) && s.start < 1440)
    .sort((a, b) => a.start - b.start);
  // बाएँ-दाएँ स्वाइप से दिन बदले; आज से पीछे खींचो तो वापस
  const root = useRef<HTMLDivElement>(null);
  const dayName = (i: number) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); return num(i === 0 ? say('आज', 'Today') : `${SHORT_DAY[d.getDay()][isEn ? 1 : 0]} ${d.getDate()}`); };
  useSwipe(root, {
    next: offset < 4 ? { label: dayName(offset + 1), go: () => setOffset(offset + 1) } : null,
    prev: offset > 0 ? { label: dayName(offset - 1), go: () => setOffset(offset - 1) } : { label: say('वापस', 'Back'), go: onBack },
  });
  const range = (s: Span) => num(isEn ? `${clock(s.start)} to ${clockWord(s.end, true)}` : `${clockWord(s.start, false)} से ${clock(s.end)}`);

  return (
    <div data-simple-time ref={root} className="min-h-[100dvh]">
      <section className="bg-ink px-5 pb-4 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
        <header className="mb-2 flex items-center">
          <BackButton onClick={onBack} />
          <h1 className="text-[1.375rem] font-bold">{say('अच्छा समय', 'Good time')}</h1>
        </header>
        <div role="group" aria-label={say('दिन', 'Day')} className="mb-2 flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
            const on = i === offset;
            return (
              <button key={i} type="button" aria-pressed={on} onClick={() => setOffset(i)} className={cn('h-14 flex-1 rounded-xl text-base font-bold leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', on ? 'bg-white text-ink' : 'border border-white/20 bg-white/10 text-white')}>
                {i === 0 ? say('आज', 'Today') : SHORT_DAY[d.getDay()][isEn ? 1 : 0]}<br />{num(d.getDate())}
              </button>
            );
          })}
        </div>
        <SunArc from={panchang.sunriseMinutes} to={panchang.sunsetMinutes} bad={day.bad} good={day.good} mark={best ? (best.start + best.end) / 2 : null} badColor="var(--app-bad-lit, #FF5C85)" className="max-w-[320px]" label={best ? `${say('सबसे अच्छा समय', 'Best time')} ${range(best)}` : say('आज साफ़ अच्छा समय नहीं', 'No clear good time')}>
          {best ? (
            <>
              <p className="text-lg font-semibold">{say('सबसे अच्छा', 'Best')}</p>
              <p className="text-[clamp(1.4rem,7vw,1.875rem)] font-extrabold leading-tight text-go-lit">{num(`${clock(best.start)} ${say('से', 'to')} ${clock(best.end)}`)}</p>
              <p className="text-lg font-semibold">{isEn ? clockWord(best.start, true).slice(-2) : clockWord(best.start, false).split(' ')[0]}</p>
            </>
          ) : (
            <p className="text-2xl font-bold leading-snug">{offset === 0 ? say('आज अब साफ़ अच्छा समय नहीं', 'No clear good time left today') : say('इस दिन साफ़ अच्छा समय नहीं', 'No clear good time this day')}</p>
          )}
        </SunArc>
      </section>

      <div className="flex flex-col gap-3 px-5 py-4">
        {hasSpanTimes(look) ? <SpanTimes look={look} date={date} minute={offset === 0 ? minute : null} items={rows.map((s) => ({ id: `${s.good}-${s.start}`, start: s.start, end: s.end, kind: s.good ? 'good' : 'avoid', name: s.good ? say('अच्छा', 'Good') : say('बचें', 'Avoid') }))} /> : <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-sheet text-text">
          {rows.map((s) => {
            const [from, to] = [s.start, s.end].map((m) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]));
            return (
              <li key={`${s.good}-${s.start}`}>
                <TimeRow look={s.good ? 'good' : 'avoid'} name={s.good ? say('अच्छा', 'Good') : say('बचें', 'Avoid')} word={s.good ? say('नया काम करें', 'Start new work') : say('नया काम न करें', 'No new work')} time={num(`${clock(s.start)} ${say('से', 'to')} ${clock(s.end)}`)} note={from === to ? from : `${from} ${say('से', 'to')} ${to}`} now={s.start <= minute && s.end > minute} mark={s.good ? undefined : <AvoidMark className="h-8 w-8 shrink-0" />} />
              </li>
            );
          })}
        </ul>}
        {best && (
          <BigButton look="sun" onClick={() => remind(date, best, say('अच्छा समय शुरू', 'Good time starts'))}>
            {num(say(`${clock(best.start)} की याद कैलेंडर में डालें`, `Add ${clock(best.start)} to my calendar`))}
          </BigButton>
        )}
        <BigButton look="soft" onClick={onAll}>{say('सारे मुहूर्त और होरा देखें', 'See all muhurats and horas')}</BigButton>
      </div>
    </div>
  );
};
