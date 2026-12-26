import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { downloadIcsFile } from '../../lib/icsExporter';
import { clock, clockWord, dayAnswer, nextGood, type Span } from '../../lib/simpleDay';
import { calculateVedicPanchang } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { BackButton, BigButton, SunArc, useSay } from '../app/kit';
import { SHORT_DAY } from './SimpleToday';

/** फ़ोन के कैलेंडर में याद: 10 मिनट पहले घंटी */
function remind(date: Date, span: Span, title: string): void {
  const at = (min: number) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, min);
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  };
  downloadIcsFile(
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AstroPI//Good time//EN', 'BEGIN:VEVENT', `UID:good-${at(span.start)}@astropi`, `DTSTAMP:${at(span.start)}`, `DTSTART:${at(span.start)}`, `DTEND:${at(span.end)}`, `SUMMARY:${title}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'),
    'achha-samay.ics',
  );
}

export const SimpleTime: React.FC<{ now: Date; city: CityLocation; onBack: () => void }> = ({ now, city, onBack }) => {
  const { isEn, say, num } = useSay();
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
  const range = (s: Span) => num(isEn ? `${clock(s.start)} to ${clockWord(s.end, true)}` : `${clockWord(s.start, false)} से ${clock(s.end)}`);

  return (
    <div data-simple-time>
      <section className={cn('rounded-b-[32px] px-5 pb-4 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white', best ? 'bg-go' : 'bg-stop')}>
        <header className="mb-2 flex items-center">
          <BackButton onClick={onBack} />
          <h1 className="text-[1.375rem] font-bold">{say('अच्छा समय', 'Good time')}</h1>
        </header>
        <div role="group" aria-label={say('दिन', 'Day')} className="mb-2 flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
            const on = i === offset;
            return (
              <button key={i} type="button" aria-pressed={on} onClick={() => setOffset(i)} className={cn('h-14 flex-1 rounded-[18px] text-base font-bold leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', on ? 'bg-white text-ink' : 'bg-black/25 text-white')}>
                {i === 0 ? say('आज', 'Today') : SHORT_DAY[d.getDay()][isEn ? 1 : 0]}<br />{num(d.getDate())}
              </button>
            );
          })}
        </div>
        <SunArc from={panchang.sunriseMinutes} to={panchang.sunsetMinutes} bad={day.bad} good={day.good} mark={best ? (best.start + best.end) / 2 : null} badColor={best ? '#063D27' : '#6E0A2B'} label={best ? `${say('सबसे अच्छा समय', 'Best time')} ${range(best)}` : say('आज साफ़ अच्छा समय नहीं', 'No clear good time')}>
          {best ? (
            <>
              <p className="text-lg font-semibold">{say('सबसे अच्छा', 'Best')}</p>
              <p className="text-[clamp(1.6rem,8.4vw,2.125rem)] font-extrabold leading-tight">{num(`${clock(best.start)} ${say('से', 'to')} ${clock(best.end)}`)}</p>
              <p className="text-lg font-semibold">{isEn ? clockWord(best.start, true).slice(-2) : clockWord(best.start, false).split(' ')[0]}</p>
            </>
          ) : (
            <p className="text-2xl font-bold leading-snug">{offset === 0 ? say('आज अब साफ़ अच्छा समय नहीं', 'No clear good time left today') : say('इस दिन साफ़ अच्छा समय नहीं', 'No clear good time this day')}</p>
          )}
        </SunArc>
      </section>

      <div className="flex flex-col gap-3 px-5 py-4">
        <ul className="flex flex-col gap-[5px]">
          {rows.map((s) => (
            <li key={`${s.good}-${s.start}`} className={cn('flex min-h-[48px] items-center justify-between gap-3 rounded-2xl px-4 text-lg font-semibold', s.good ? 'bg-go text-white' : 'bg-stop-soft text-stop-text')}>
              <span>{range(s)}</span>
              <span className="font-bold">{s.good ? say('अच्छा', 'Good') : say('बचें', 'Avoid')}</span>
            </li>
          ))}
        </ul>
        {best && (
          <BigButton look="sun" onClick={() => remind(date, best, say('अच्छा समय शुरू', 'Good time starts'))}>
            {num(say(`${clock(best.start)} की याद कैलेंडर में डालें`, `Add ${clock(best.start)} to my calendar`))}
          </BigButton>
        )}
      </div>
    </div>
  );
};
