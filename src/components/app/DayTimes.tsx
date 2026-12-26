import React, { useMemo, useState } from 'react';
import { Ban, BellPlus, Check, ChevronRight, Minus } from 'lucide-react';
import { clock, clockWord, dayTimes, isMainTime, lengthWord, type DayTime, type Span } from '../../lib/simpleDay';
import { remind } from '../../lib/remind';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { BigButton, BottomSheet, useSay } from './kit';

/** सुबह 9:47 से 11:04; पहर बदले तो दोनों ओर लिखा जाए */
export function rangeWord(s: Span, isEn: boolean): string {
  if (isEn) return `${clock(s.start)}${clockWord(s.start, true).slice(-3) === clockWord(s.end, true).slice(-3) ? '' : clockWord(s.start, true).slice(-3)} to ${clockWord(s.end, true)}`;
  const [a, b] = [clockWord(s.start, false), clockWord(s.end, false)];
  return `${a} से ${a.split(' ')[0] === b.split(' ')[0] ? clock(s.end) : b}`;
}

const MARK = {
  avoid: { icon: Ban, box: 'bg-stop text-white', hi: 'टालें', en: 'Avoid' },
  good: { icon: Check, box: 'bg-go text-white', hi: 'अच्छा', en: 'Good' },
  puja: { icon: Check, box: 'bg-tint text-text', hi: 'पूजा', en: 'Puja' },
  neutral: { icon: Minus, box: 'bg-tint text-text', hi: 'सामान्य', en: 'Neutral' },
} as const;

/** पहले पन्ने का मुहूर्त: राहुकाल और अभिजित बड़े, बाकी एक पंक्ति में */
export const DayTimes: React.FC<{
  panchang: PanchangData;
  date: Date;
  /** आज का मिनट; किसी और दिन के लिए null */
  minute: number | null;
  title: string;
  aside?: React.ReactNode;
  onAll: () => void;
  /** प्रो में पर्ची में पूरी बात भी */
  full?: boolean;
}> = ({ panchang, date, minute, title, aside, onAll, full = false }) => {
  const { isEn, say, num } = useSay();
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
    if (t.clean.length === 0) return say(`${t.cutBy.hi} में है, न लें`, `Falls in ${t.cutBy.en}, skip it`);
    return num(say(`सिर्फ़ ${t.clean.map((c) => `${clock(c.start)} से ${clock(c.end)}`).join(', ')} लें`, `Use only ${t.clean.map((c) => `${clock(c.start)} to ${clock(c.end)}`).join(', ')}`));
  };
  const state = (t: DayTime): string => {
    if (over(t)) return say('बीत गया', 'Over');
    const c = cut(t);
    if (c) return c;
    if (running(t)) return num(say(`अभी चल रहा है`, `Running now`));
    if (minute !== null && t.start - minute <= 360) return num(say(`${lengthWord(t.start - minute, false)} बाद`, `In ${lengthWord(t.start - minute, true)}`));
    return t.kind === 'avoid' ? say('नया काम न करें', 'Do not start new work') : t.kind === 'good' ? say('शुभ काम करें', 'Good for new work') : say('सामान्य समय', 'A neutral time');
  };
  /** दबा हुआ शुभ समय हरा न दिखे */
  const kindOf = (t: DayTime) => (t.kind === 'good' && t.clean.length === 0 ? 'neutral' : t.kind);
  const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun';

  return (
    <section data-day-times className="overflow-hidden rounded-2xl border border-line bg-sheet text-text">
      {(title || aside) && <header className="flex min-h-[56px] items-center justify-between gap-3 px-4">
        <h2 className="text-xl font-bold leading-snug">{title}</h2>
        {aside}
      </header>}

      <div className="grid grid-cols-2 divide-x divide-line border-b border-line [header+&]:border-t">
        {top.map((t) => {
          const kind = kindOf(t);
          const Icon = MARK[kind].icon;
          return (
            <button key={t.id} type="button" data-time={t.id} onClick={() => setOpenId(t.id)} className={cn('flex min-w-0 flex-col items-start px-[min(1rem,3.4vw)] pb-3.5 pt-3 text-left', RING, running(t) && (kind === 'avoid' ? 'bg-stop-soft' : kind === 'good' ? 'bg-go-soft' : 'bg-tint'))}>
              <span className="flex items-center gap-2 text-base font-bold leading-tight">
                <span aria-hidden="true" className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md', MARK[kind].box)}><Icon className="h-4 w-4" strokeWidth={3} /></span>
                {name(t)}
              </span>
              <strong className={cn('mt-2 whitespace-nowrap text-[min(1.5rem,5.2vw)] md:text-2xl font-extrabold leading-tight', over(t) && 'text-dim')}>{num(`${clock(t.start)} ${say('से', 'to')} ${clock(t.end)}`)}</strong>
              <span className="mt-0.5 text-[0.9375rem] leading-snug text-dim">{isEn ? clockWord(t.start, true).slice(-2) : clockWord(t.start, false).split(' ')[0]}</span>
              <span className={cn('mt-1.5 text-[0.9375rem] font-bold leading-snug', over(t) || kind === 'neutral' || kind === 'puja' ? 'text-dim' : kind === 'avoid' ? 'text-stop-text' : 'text-go-text')}>{state(t)}</span>
            </button>
          );
        })}
      </div>

      <ul className="divide-y divide-line">
        {rest.map((t) => {
          const kind = kindOf(t);
          const Icon = MARK[kind].icon;
          const note = over(t) ? say('बीत गया', 'Over') : cut(t) ?? (running(t) ? say('अभी', 'Now') : MARK[kind][isEn ? 'en' : 'hi']);
          return (
            <li key={t.id}>
              <button type="button" data-time={t.id} onClick={() => setOpenId(t.id)} className={cn('flex min-h-[52px] w-full items-center gap-2.5 px-4 py-1.5 text-left', RING, running(t) && (kind === 'avoid' ? 'bg-stop-soft' : kind === 'good' ? 'bg-go-soft' : 'bg-tint'))}>
                <span aria-hidden="true" className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md', MARK[kind].box)}><Icon className="h-4 w-4" strokeWidth={3} /></span>
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                <span className="min-w-0">
                  <span className="block text-base font-bold leading-snug">{name(t)}</span>
                  <span className="block text-[0.9375rem] leading-snug text-dim">{note}</span>
                </span>
                <span className={cn('text-base font-semibold', over(t) && 'text-dim')}>{num(rangeWord(t, isEn))}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" data-all-times onClick={onAll} className={cn('flex min-h-[52px] w-full items-center justify-between gap-2 border-t border-line px-4 text-left text-base font-bold', RING)}>
        {say('अच्छा समय और बाकी सब देखें', 'See good times and the rest')}
        <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </button>

      <BottomSheet open={open !== null} onClose={() => setOpenId(null)} title={open ? name(open) : ''}>
        {open && (
          <>
            <p className="text-[1.625rem] font-extrabold leading-tight">{num(rangeWord(open, isEn))}</p>
            <p className="text-lg leading-snug">
              {cut(open) ? `${cut(open)}${say('।', '.')}` : open.kind === 'avoid' ? say('इस बीच कोई नया या शुभ काम शुरू न करें। चल रहा काम करते रहें।', 'Do not start anything new now. Work already going on can continue.') : open.kind === 'good' ? say('नया काम, सौदा या यात्रा शुरू करने के लिए अच्छा समय।', 'A good time to start new work, a deal or a trip.') : open.kind === 'puja' ? say('पूजा, ध्यान और पढ़ाई का समय।', 'A time for puja, meditation and study.') : say('न खास अच्छा, न मना। रोज़ के काम करते रहें।', 'Neither special nor forbidden. Carry on with daily work.')}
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
    </section>
  );
};
