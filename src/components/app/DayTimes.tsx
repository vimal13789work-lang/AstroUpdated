import React, { useMemo, useState } from 'react';
import { BellPlus, ChevronRight, Sunrise, Sunset } from 'lucide-react';
import { clock, clockWord, dayTimes, isMainTime, lengthWord, type DayTime, type Span } from '../../lib/simpleDay';
import { remind } from '../../lib/remind';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { useLook } from '../look/parts';
import { BigButton, BottomSheet, useSay } from './kit';
import { CELLS } from '../look/groups';
import { AvoidMark, TimeRow } from './TimeRow';
import { TIMES } from './dayTimesTen';

/** सुबह 9:47 से 11:04; पहर बदले तो दोनों ओर लिखा जाए */
export function rangeWord(s: Span, isEn: boolean): string {
  if (isEn) return `${clock(s.start)}${clockWord(s.start, true).slice(-3) === clockWord(s.end, true).slice(-3) ? '' : clockWord(s.start, true).slice(-3)} to ${clockWord(s.end, true)}`;
  const [a, b] = [clockWord(s.start, false), clockWord(s.end, false)];
  return `${a} से ${a.split(' ')[0] === b.split(' ')[0] ? clock(s.end) : b}`;
}

const WORD = {
  avoid: ['टालें', 'Avoid'],
  good: ['शुभ', 'Good'],
  puja: ['पूजा', 'Puja'],
  neutral: ['सामान्य', 'Neutral'],
} as const;

/** पहले पन्ने का मुहूर्त: राहुकाल और अभिजित सबसे ऊपर, हर समय एक रंगीन पंक्ति */
export const DayTimes: React.FC<{
  panchang: PanchangData;
  date: Date;
  /** आज का मिनट; किसी और दिन के लिए null */
  minute: number | null;
  title: string;
  aside?: React.ReactNode;
  onAll: () => void;
  /** पर्ची में पूरी बात भी */
  full?: boolean;
}> = ({ panchang, date, minute, title, aside, onAll, full = false }) => {
  const { isEn, say, num } = useSay();
  const look = useLook();
  const slim = look !== null;
  const [openId, setOpenId] = useState<string | null>(null);
  const times = useMemo(() => dayTimes(panchang), [panchang]);
  const main = times.filter(isMainTime);
  const top = ['rahu-kaal', 'abhijit'].flatMap((id) => main.find((t) => t.id === id) ?? []);
  const rest = main.filter((t) => !top.includes(t));
  const open = times.find((t) => t.id === openId) ?? null;

  const name = (t: DayTime) => (isEn ? t.en : t.hi);
  const over = (t: DayTime) => minute !== null && t.end <= minute;
  const running = (t: DayTime) => minute !== null && t.start <= minute && t.end > minute;
  /** शुभ समय किसी वर्जित समय में दबा हो तो साफ़ बताओ */
  const cut = (t: DayTime): string | null => {
    if (t.kind !== 'good' || !t.cutBy) return null;
    if (t.clean.length === 0) return say(`${t.cutBy.hi} में है, न लें`, `falls in ${t.cutBy.en}`);
    return num(say(`सिर्फ़ ${t.clean.map((c) => `${clock(c.start)} से ${clock(c.end)}`).join(', ')} लें`, `use only ${t.clean.map((c) => `${clock(c.start)} to ${clock(c.end)}`).join(', ')}`));
  };
  const state = (t: DayTime): string => {
    if (over(t)) return say('बीत गया', 'over');
    const c = cut(t);
    if (c) return c;
    if (running(t)) return num(say(`अभी चल रहा है`, `running now`));
    if (minute !== null && t.start - minute <= 120) return num(say(`${lengthWord(t.start - minute, false)} बाद`, `in ${lengthWord(t.start - minute, true)}`));
    return t.kind === 'avoid' ? say('नया काम न करें', 'no new work') : t.kind === 'good' ? say('नया काम करें', 'start new work') : say('रोज़ के काम करें', 'daily work');
  };
  /** दबा हुआ शुभ समय हरा न दिखे */
  const kindOf = (t: DayTime) => (t.kind === 'good' && t.clean.length === 0 ? 'neutral' : t.kind);
  const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun';
  /** घड़ी के अंक बड़े, पहर नीचे: सुबह, या सुबह से रात */
  const part = (t: DayTime) => {
    const [a, b] = [t.start, t.end].map((m) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]));
    return a === b ? a : `${a} ${say('से', 'to')} ${b}`;
  };

  const sheet = (
      <BottomSheet open={open !== null} onClose={() => setOpenId(null)} title={open ? name(open) : ''}>
        {open && (
          <>
            <p className="text-[1.625rem] font-extrabold leading-tight">{num(rangeWord(open, isEn))}</p>
            <p className="text-lg leading-snug">
              {cut(open) ? `${cut(open)!.charAt(0).toUpperCase()}${cut(open)!.slice(1)}${say('।', '.')}` : open.kind === 'avoid' ? say('इस बीच कोई नया या शुभ काम शुरू न करें। चल रहा काम करते रहें।', 'Do not start anything new now. Work already going on can continue.') : open.kind === 'good' ? say('नया काम, सौदा या यात्रा शुरू करने के लिए अच्छा समय।', 'A good time to start new work, a deal or a trip.') : open.kind === 'puja' ? say('पूजा, ध्यान और पढ़ाई का समय।', 'A time for puja, meditation and study.') : say('न खास अच्छा, न मना। रोज़ के काम करते रहें।', 'Neither special nor forbidden. Carry on with daily work.')}
            </p>
            {full && !isEn && <p className="border-t border-line pt-3 text-base leading-relaxed text-dim">{num(open.detailHi)}</p>}
            {(minute === null || open.start > minute) && (
              <BigButton onClick={() => { remind(date, open, say(open.kind === 'avoid' ? `${open.hi} शुरू, नया काम टालें` : `${open.hi} शुरू`, open.kind === 'avoid' ? `${open.en} starts, avoid new work` : `${open.en} starts`)); setOpenId(null); }}>
                <BellPlus className="h-5 w-5" aria-hidden="true" />{say('कैलेंडर में याद डालें', 'Add a calendar reminder')}
              </BigButton>
            )}
          </>
        )}
      </BottomSheet>
  );
  const listed = [...top, ...rest];
  if (look && look.time !== 'rows') {
    const tone = (t: DayTime) => { const k = kindOf(t); return k === 'avoid' ? ['text-stop-lit', 'bg-stop-lit', 'var(--color-stop-lit)'] : k === 'neutral' ? ['text-dim', 'bg-dim', 'var(--app-line)'] : ['text-go-lit', 'bg-go-lit', 'var(--color-go-lit)']; };
    const wordOf = (t: DayTime) => (t.kind === 'good' && kindOf(t) === 'neutral' ? say('न लें', 'Skip') : WORD[kindOf(t)][isEn ? 1 : 0]);
    const span = (t: DayTime) => num(`${clock(t.start)} ${say('से', 'to')} ${clock(t.end)}`);
    const by = [...listed].sort((a, b) => a.start - b.start);
    const [lo, hi] = [Math.min(panchang.sunriseMinutes, ...by.map((t) => t.start)), Math.max(panchang.sunsetMinutes, ...by.map((t) => t.end))];
    const x = (m: number) => ((m - lo) / (hi - lo)) * 100;
    const tap = (t: DayTime) => ({ type: 'button' as const, 'data-time': t.id, onClick: () => setOpenId(t.id) });
    const More = TIMES[look.time];
    return (
      <section data-day-times={look.time} className="flex flex-col gap-2 text-text">
        {(title || aside) && <header className="flex min-h-[44px] items-center justify-between gap-3"><h2 className="text-xl font-bold leading-snug">{title}</h2>{aside ?? <span className="text-[0.9375rem] text-dim">{num(`${say('उदय', 'Rise')} ${clock(panchang.sunriseMinutes)}, ${say('अस्त', 'Set')} ${clock(panchang.sunsetMinutes)}`)}</span>}</header>}
        {More && <More c={{ by, minute, say, num, name, span, word: (t) => (cut(t) ? state(t) : wordOf(t)), tone, bad: (t) => kindOf(t) === 'avoid', good: (t) => kindOf(t) === 'good' || kindOf(t) === 'puja', over, running, tap, long: (s) => num(lengthWord(s.end - s.start, isEn)), ring: RING }} />}
        {look.time === 'grid' && <div className={cn(CELLS, 'grid-cols-2 min-[360px]:grid-cols-3')}>{by.map((t) => <button key={t.id} {...tap(t)} className={cn('min-w-0 px-2.5 py-2 text-left leading-snug', RING, over(t) && 'opacity-55', running(t) && 'bg-tint')}><strong className={cn('block font-semibold', tone(t)[0])}>{name(t)}</strong><span className="block whitespace-nowrap text-[min(0.9375rem,3.7vw)]">{span(t)}</span><span className="block text-[0.8125rem] text-dim">{cut(t) ? state(t) : wordOf(t)}</span></button>)}</div>}
        {look.time === 'rings' && <div className="grid grid-cols-3 gap-y-3">{by.map((t) => <button key={t.id} {...tap(t)} className={cn('flex flex-col items-center rounded-2xl text-center leading-tight', RING, over(t) && 'opacity-55')}><span style={{ borderColor: tone(t)[2] }} className="flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full border-4"><strong className="text-[1.0625rem] font-semibold">{num(clock(t.start))}</strong><span className="text-[0.875rem] text-dim">{num(clock(t.end))}</span></span><span className="mt-1 text-[0.9375rem] font-medium">{name(t)}</span><span className={cn('text-[0.8125rem]', tone(t)[0])}>{cut(t) ? state(t) : wordOf(t)}</span></button>)}</div>}
        {look.time === 'gantt' && <div className="relative divide-y divide-line border-y border-line">{by.map((t) => <button key={t.id} {...tap(t)} className={cn('grid min-h-[48px] w-full grid-cols-[4.4rem_1fr_7.4rem] items-center gap-2.5 text-left', RING, over(t) && 'opacity-55')}><span className="text-[0.9375rem] leading-tight">{name(t)}</span><span aria-hidden="true" className="relative h-3 bg-sheet"><i className={cn('absolute inset-y-0 min-w-[6px] rounded-sm', tone(t)[1])} style={{ left: `${x(t.start)}%`, width: `${x(t.end) - x(t.start)}%` }} />{minute !== null && minute >= lo && minute <= hi && <i className="absolute -inset-y-1 w-0.5 bg-text" style={{ left: `${x(minute)}%` }} />}</span><span className="text-right leading-tight"><span className="block text-[0.9375rem]">{span(t)}</span><span className={cn('block text-[0.8125rem]', tone(t)[0])}>{cut(t) ? state(t) : wordOf(t)}</span></span></button>)}</div>}
        {look.time === 'table' && <table className="w-full border-collapse bg-sheet text-left text-base"><thead><tr className="bg-tint">{[say('मुहूर्त', 'Muhurat'), say('समय', 'Time'), say('फल', 'Result')].map((h) => <th key={h} scope="col" className="border border-line px-2 py-1.5 text-[0.9375rem] font-semibold">{h}</th>)}</tr></thead><tbody>{by.map((t) => <tr key={t.id} onClick={() => setOpenId(t.id)} className={cn('cursor-pointer', running(t) && 'bg-tint', over(t) && 'text-dim')}><th scope="row" className="border border-line p-0 font-semibold"><button {...tap(t)} className={cn('min-h-[44px] w-full px-2 text-left', RING)}>{name(t)}</button></th><td className="whitespace-nowrap border border-line px-2">{span(t)}</td><td className={cn('border border-line px-2 leading-tight', tone(t)[0])}>{cut(t) ? state(t) : wordOf(t)}</td></tr>)}</tbody></table>}
        {look.time === 'stubs' && <div className="flex flex-col gap-2">{by.map((t) => <button key={t.id} {...tap(t)} className={cn('flex min-h-[62px] overflow-hidden rounded-xl bg-sheet text-left', RING, over(t) && 'opacity-55')}><span className={cn('w-1.5 shrink-0', tone(t)[1])} /><span className="min-w-0 flex-1 px-3 py-2"><strong className="block text-lg font-semibold leading-snug">{name(t)}</strong><span className="block text-[0.9375rem] leading-snug text-dim">{state(t)}</span></span><span className="flex w-[8.6rem] shrink-0 flex-col justify-center border-l-2 border-dashed border-line px-3"><strong className="whitespace-nowrap text-base font-bold">{span(t)}</strong><span className={cn('text-[0.9375rem] font-semibold', tone(t)[0])}>{wordOf(t)}</span></span></button>)}</div>}
        {look.time === 'board' && <div className="flex flex-col gap-1">{by.map((t) => <button key={t.id} {...tap(t)} className={cn('grid min-h-[50px] grid-cols-[1fr_auto_4.2rem] items-center gap-3 rounded bg-sheet px-2.5 text-left', RING, over(t) && 'opacity-55')}><span className="min-w-0"><strong className="block truncate text-lg font-semibold leading-tight">{name(t)}</strong>{cut(t) && <span className="block text-[0.875rem] leading-tight text-dim">{state(t)}</span>}</span><span className="whitespace-nowrap text-base font-bold tabular-nums text-sun">{span(t)}</span><span className={cn('text-right text-base font-semibold', tone(t)[0])}>{over(t) ? say('बीत गया', 'over') : wordOf(t)}</span></button>)}</div>}
        {look.time === 'cards' && <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{by.map((t) => <button key={t.id} {...tap(t)} className={cn('flex min-w-0 flex-col rounded-2xl border border-line bg-sheet px-3 py-2.5 text-left', RING, over(t) && 'opacity-55', running(t) && 'bg-tint')}><span className="flex items-center gap-1.5 text-base font-semibold leading-snug"><i aria-hidden="true" className={cn('h-2.5 w-2.5 shrink-0 rounded-full', tone(t)[1])} />{name(t)}</span><strong className="text-[1.625rem] font-bold leading-tight">{num(clock(t.start))}</strong><span className="text-[0.9375rem] leading-snug text-dim">{num(say(`${clock(t.end)} तक`, `until ${clock(t.end)}`))}</span><span className={cn('text-[0.9375rem] font-medium leading-snug', tone(t)[0])}>{cut(t) ? state(t) : wordOf(t)}</span></button>)}</div>}
        <button type="button" data-all-times onClick={onAll} className={cn('flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-base font-semibold text-sun', RING)}>{say('अच्छा समय और बाकी सब देखें', 'See good times and the rest')}<ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" /></button>
        {sheet}
      </section>
    );
  }

  return (
    <section data-day-times className="overflow-hidden rounded-2xl border border-line bg-sheet text-text">
      {(title || aside) && <header className="flex min-h-[56px] items-center justify-between gap-3 border-b border-line px-4">
        <h2 className="text-xl font-bold leading-snug">{title}</h2>
        {aside}
      </header>}
      {slim ? title && <p className="border-b border-line px-3 py-1.5 text-[0.9375rem] text-dim">{num(`${say('सूर्योदय', 'Sunrise')} ${clock(panchang.sunriseMinutes)}, ${say('सूर्यास्त', 'Sunset')} ${clock(panchang.sunsetMinutes)}`)}</p> : <div className="grid grid-cols-[45%_1fr] border-b border-line bg-tint text-base font-semibold leading-snug">
        <span className="flex min-h-[46px] items-center gap-1.5 border-r border-line pl-3 pr-1"><Sunrise className="h-5 w-5 shrink-0" aria-hidden="true" />{num(`${say('उदय', 'Rise')} ${clock(panchang.sunriseMinutes)}`)}</span>
        <span className="flex min-h-[46px] items-center gap-2 px-2.5"><Sunset className="h-5 w-5 shrink-0" aria-hidden="true" />{num(`${say('सूर्यास्त', 'Sunset')} ${clock(panchang.sunsetMinutes)}`)}</span>
      </div>}

      <ul className="divide-y divide-line">
        {[...top, ...rest].map((t) => {
          const kind = kindOf(t);
          const look = kind === 'avoid' ? 'avoid' : kind === 'neutral' ? 'neutral' : 'good';
          return (
            <li key={t.id}>
              <button type="button" data-time={t.id} onClick={() => setOpenId(t.id)} className={cn('block w-full', RING)}>
                <TimeRow
                  look={look}
                  name={name(t)}
                  word={t.kind === 'good' && kind === 'neutral' ? say('न लें', 'Skip') : WORD[kind][isEn ? 1 : 0]}
                  time={num(`${clock(t.start)} ${say('से', 'to')} ${clock(t.end)}`)}
                  note={num(`${part(t)}, ${state(t)}`)}
                  now={running(t)}
                  past={over(t)}
                  mark={look === 'avoid' ? <AvoidMark rahu={t.id === 'rahu-kaal'} className="h-7 w-7 shrink-0" /> : undefined}
                />
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" data-all-times onClick={onAll} className={cn('flex min-h-[52px] w-full items-center justify-between gap-2 border-t border-line px-4 text-left text-base font-bold', RING)}>
        {say('अच्छा समय और बाकी सब देखें', 'See good times and the rest')}
        <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </button>

      {sheet}
    </section>
  );
};
