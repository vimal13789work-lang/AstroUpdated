/** मुहूर्त की सूची के और रूप। DayTimes हर समय की गिनती और शब्द देता है, यहाँ सिर्फ़ शक्ल। */
import React from 'react';
import { clock, type DayTime, type Span } from '../../lib/simpleDay';
import { cn } from '../../lib/utils';
import type { Form } from '../../themes/types';

export interface TimesCtx {
  by: DayTime[];
  minute: number | null;
  say: (hi: string, en: string) => string;
  num: (s: string | number) => string;
  name: (t: DayTime) => string;
  /** "2:05 से 2:47" */
  span: (t: DayTime) => string;
  /** "शुभ", "टालें", या दबे हुए समय की पूरी बात */
  word: (t: DayTime) => string;
  /** [अक्षर, भराव, css रंग] */
  tone: (t: DayTime) => string[];
  bad: (t: DayTime) => boolean;
  good: (t: DayTime) => boolean;
  over: (t: DayTime) => boolean;
  running: (t: DayTime) => boolean;
  tap: (t: DayTime) => { type: 'button'; 'data-time': string; onClick: () => void };
  /** "42 मिनट" */
  long: (s: Span) => string;
  ring: string;
}
type Of = React.FC<{ c: TimesCtx }>;
const at = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`; };
const OLD = 'opacity-55';

export const TIMES: Partial<Record<Form<'time'>, Of>> = {
  // बीच में समय की डोर; बाएँ अच्छा, दाएँ टालें
  lanes: ({ c }) => (
    <div className="relative before:absolute before:inset-y-3 before:left-1/2 before:w-0.5 before:-translate-x-1/2 before:bg-line">
      <p className="mb-1 flex justify-between text-[0.9375rem] font-semibold"><span className="text-go-lit">{c.say('अच्छा', 'Good')}</span><span className="text-stop-lit">{c.say('टालें या सामान्य', 'Avoid or neutral')}</span></p>
      {c.by.map((t) => { const l = !c.bad(t) && c.good(t); return <button key={t.id} {...c.tap(t)} className={cn('relative -mb-2 grid w-full grid-cols-2 text-left last:mb-0', c.ring, c.over(t) && OLD)}><i aria-hidden="true" className={cn('absolute left-1/2 top-5 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-page', c.tone(t)[1])} /><span className={cn('rounded-[18px] px-3 py-2', c.running(t) ? 'bg-tint' : 'bg-sheet', l ? 'mr-4 text-right' : 'col-start-2 ml-4')}><strong className="block text-base font-semibold leading-tight">{c.name(t)}</strong><span className="block whitespace-nowrap text-[min(0.9375rem,3.9vw)]">{c.span(t)}</span><span className={cn('block text-[0.875rem] leading-tight', c.tone(t)[0])}>{c.word(t)}</span></span></button>; })}
    </div>
  ),
  dials: ({ c }) => (
    <div className="grid grid-cols-3 gap-x-1 gap-y-3 md:grid-cols-5">
      {c.by.map((t) => { const [a, b] = [t.start / 2, Math.max(t.start / 2 + 6, Math.min(t.end, t.start + 700) / 2)]; return <button key={t.id} {...c.tap(t)} className={cn('flex flex-col items-center rounded-2xl text-center leading-tight', c.ring, c.over(t) && OLD)}><svg viewBox="-50 -50 100 100" className="h-[84px] w-[84px]" aria-hidden="true"><circle r="47" fill="var(--app-card)" stroke={c.running(t) ? 'var(--app-sun)' : 'var(--app-line)'} strokeWidth={c.running(t) ? 4 : 2} /><path d={`M0 0L${at(38, a)}A38 38 0 ${b - a > 180 ? 1 : 0} 1 ${at(38, b)}Z`} fill={c.tone(t)[2]} />{[0, 90, 180, 270].map((d) => <path key={d} d={`M${at(44, d)}L${at(39, d)}`} stroke="var(--app-text)" strokeWidth="2.500" />)}<path d={`M0 0L${at(24, a)}`} stroke="var(--app-text)" strokeWidth="4.500" strokeLinecap="round" /><path d={`M0 0L${at(36, (t.start % 60) * 6)}`} stroke="var(--app-text)" strokeWidth="2.500" strokeLinecap="round" /><circle r="4" fill="var(--app-text)" /></svg><strong className="mt-1 text-[0.9375rem] font-semibold">{c.name(t)}</strong><span className="whitespace-nowrap text-[min(0.875rem,3.6vw)]">{c.span(t)}</span><span className={cn('text-[0.8125rem]', c.tone(t)[0])}>{c.word(t)}</span></button>; })}
    </div>
  ),
  brief: ({ c }) => <div className="look-serif">{c.by.map((t) => <button key={t.id} {...c.tap(t)} className={cn('block w-full py-2 text-left', c.ring, c.over(t) && OLD, c.running(t) && 'bg-tint px-2')}><span className="flex items-baseline gap-2 text-lg leading-tight"><strong className="shrink-0 font-bold">{c.name(t)}</strong><i aria-hidden="true" className="min-w-3 flex-1 border-b-2 border-dotted border-line" /><span className="shrink-0">{c.span(t)}</span></span><span className={cn('text-[0.9375rem] leading-tight', c.tone(t)[0])}>{c.word(t)}</span></button>)}</div>,
  stops: ({ c }) => (
    <div>
      {c.by.map((t, i) => <button key={t.id} {...c.tap(t)} className={cn('relative flex min-h-[58px] w-full items-start gap-3 text-left', c.ring)}><span aria-hidden="true" className="relative w-7 shrink-0 self-stretch">{i < c.by.length - 1 && <i className="absolute left-[9px] top-3 h-full w-2.5" style={{ backgroundColor: c.tone(t)[2], opacity: c.over(t) ? 0.45 : 1 }} />}<i className={cn('absolute left-0 top-0.5 h-7 w-7 rounded-full border-[5px] border-text', c.running(t) ? 'bg-sun' : 'bg-page')} /></span><span className={cn('min-w-0 flex-1 pb-2', c.over(t) && 'text-dim')}><strong className="block text-lg font-bold leading-tight">{c.name(t)}</strong><span className={cn('block text-[0.9375rem] leading-snug', c.tone(t)[0])}>{c.running(t) ? c.say('आप यहाँ हैं, ', 'You are here, ') : ''}{c.over(t) ? c.say('बीत गया', 'over') : c.word(t)}</span></span><strong className={cn('shrink-0 whitespace-nowrap text-base font-semibold', c.over(t) && 'text-dim')}>{c.span(t)}</strong></button>)}
    </div>
  ),
  deck: ({ c }) => <div className="-mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1">{[...c.by].sort((a, b) => Number(c.over(a)) - Number(c.over(b)) || a.start - b.start).map((t) => { const n = c.bad(t) ? 3 : c.good(t) ? 5 : 2; return <button key={t.id} {...c.tap(t)} style={{ backgroundColor: `var(--story-${n})`, color: `var(--story-${n}-fg)` }} className={cn('flex min-h-[156px] w-[44%] max-w-[190px] shrink-0 snap-start flex-col justify-between rounded-[20px] p-3.5 text-left', c.ring, c.over(t) && 'opacity-60')}><span className="flex items-start justify-between gap-2 text-base font-semibold leading-tight"><span>{c.name(t)}</span><span className="shrink-0">{c.over(t) ? c.say('बीता', 'over') : c.running(t) ? c.say('अभी', 'now') : ''}</span></span><span><strong className="block text-[2rem] font-extrabold leading-none">{c.num(clock(t.start))}</strong><span className="block pt-1 text-base">{c.num(c.say(`${clock(t.end)} तक`, `until ${clock(t.end)}`))}</span><span className="block text-[0.9375rem] font-semibold leading-tight">{c.word(t)}</span></span></button>; })}</div>,
  words: ({ c }) => <div className="divide-y divide-line border-y border-line">{c.by.map((t) => <button key={t.id} {...c.tap(t)} className={cn('flex w-full items-baseline gap-3 py-2.5 text-left', c.ring, c.over(t) && 'opacity-50')}><strong className={cn('w-[5.4rem] shrink-0 text-[2rem] font-extrabold leading-none tracking-tight', c.tone(t)[0] === 'text-dim' ? 'text-text' : c.tone(t)[0])}>{c.num(clock(t.start))}</strong><span className="min-w-0 flex-1"><strong className="block text-xl font-bold leading-tight">{c.name(t)}</strong><span className="block text-base leading-snug text-dim">{c.num(c.say(`${clock(t.end)} तक`, `until ${clock(t.end)}`))}, {c.word(t)}</span></span></button>)}</div>,
  // हर गेंद 15 मिनट
  overs: ({ c }) => <div className="divide-y divide-line overflow-hidden rounded-lg bg-sheet">{c.by.map((t) => { const balls = Math.max(1, Math.round((t.end - t.start) / 15)); return <button key={t.id} {...c.tap(t)} className={cn('grid min-h-[56px] w-full grid-cols-[1fr_auto] items-center gap-x-3 px-3 py-1.5 text-left', c.ring, c.over(t) && OLD, c.running(t) && 'bg-tint')}><strong className="text-base font-bold leading-tight">{c.name(t)}</strong><span className="whitespace-nowrap text-right text-base font-semibold">{c.span(t)}</span><span className="flex flex-wrap items-center gap-1" aria-hidden="true">{Array.from({ length: Math.min(12, balls) }, (_, i) => <i key={i} className={cn('h-2.5 w-2.5 rounded-full', c.tone(t)[1])} />)}</span><span className={cn('text-right text-[0.9375rem] leading-tight', c.tone(t)[0])}>{c.word(t)}</span></button>; })}<p className="px-3 py-1.5 text-[0.9375rem] text-dim">{c.say('एक गेंद = 15 मिनट', 'One ball = 15 minutes')}</p></div>,
  petals: ({ c }) => <div className="grid grid-cols-2 gap-2 md:grid-cols-3">{c.by.map((t, i) => <button key={t.id} {...c.tap(t)} style={{ borderColor: c.tone(t)[2] }} className={cn('flex flex-col items-center border-2 bg-sheet px-3 py-3 text-center leading-tight', i % 2 ? 'rounded-[4px_34px_4px_34px]' : 'rounded-[34px_4px_34px_4px]', c.ring, c.over(t) && OLD, c.running(t) && 'bg-tint')}><strong className="text-base font-semibold">{c.name(t)}</strong><span className="whitespace-nowrap text-lg font-bold">{c.span(t)}</span><span className={cn('text-[0.9375rem]', c.tone(t)[0])}>{c.word(t)}</span></button>)}</div>,
  // खड़ी पट्टियाँ: जितनी ऊँची उतना लंबा समय
  hours: ({ c }) => { const top = Math.max(...c.by.map((t) => t.end - t.start)); return <div className="-mx-3 flex items-end gap-1.5 overflow-x-auto px-3 pb-1">{[...c.by].sort((a, b) => Number(c.over(a)) - Number(c.over(b)) || a.start - b.start).map((t) => <button key={t.id} {...c.tap(t)} className={cn('flex w-[84px] shrink-0 flex-col items-center gap-1 rounded-[20px] px-1 py-2.5 text-center leading-tight', c.running(t) ? 'bg-tint' : 'bg-sheet', c.ring, c.over(t) && OLD)}><strong className="text-lg font-semibold">{c.num(clock(t.start))}</strong><span aria-hidden="true" className="flex h-[64px] items-end"><i className="w-3 rounded-full" style={{ height: `${Math.max(16, ((t.end - t.start) / top) * 100)}%`, backgroundColor: c.tone(t)[2] }} /></span><span className="text-[0.9375rem] text-dim">{c.num(clock(t.end))}</span><strong className="flex min-h-[2.4em] items-center text-[0.9375rem] font-semibold">{c.name(t)}</strong><span className={cn('min-h-[2.4em] text-[0.8125rem]', c.tone(t)[0])}>{c.over(t) ? c.say('बीत गया', 'over') : c.word(t)}</span></button>)}</div>; },
  queue: ({ c }) => <div>{c.by.map((t, i) => <button key={t.id} {...c.tap(t)} className={cn('grid min-h-[58px] w-full grid-cols-[2.4rem_1fr_auto] items-center gap-3 rounded-lg px-2 text-left', c.ring, c.running(t) && 'bg-tint', c.over(t) && OLD)}><span aria-hidden="true" className={cn('flex h-9 items-end justify-center gap-[3px] pb-1.5', c.tone(t)[0])}>{[0, 1, 2, 3].map((k) => <i key={k} className="w-1 rounded-full bg-current" style={{ height: `${[45, 80, 60, 95, 35][(i + k * 2) % 5]}%` }} />)}</span><span className="min-w-0"><strong className="block truncate text-lg font-semibold leading-tight">{c.name(t)}</strong><span className={cn('block text-[0.9375rem] leading-tight', c.tone(t)[0])}>{c.running(t) ? c.say('चल रहा है', 'playing') : c.over(t) ? c.say('बीत गया', 'over') : c.word(t)}</span></span><span className="text-right leading-tight"><span className="block whitespace-nowrap text-base">{c.span(t)}</span><span className="block text-[0.875rem] text-dim">{c.long(t)}</span></span></button>)}</div>,
};
