import React, { useMemo, useState } from 'react';
import { BellPlus, ChevronRight, Sunrise, Sunset } from 'lucide-react';
import { clock, clockWord, dayTimes, isMainTime, lengthWord, type DayTime, type Span } from '../../lib/simpleDay';
import { remind } from '../../lib/remind';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { useLook } from '../look/parts';
import { BigButton, BottomSheet, useSay } from './kit';
import { AvoidMark, TimeRow } from './TimeRow';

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
  /** प्रो में पर्ची में पूरी बात भी */
  full?: boolean;
}> = ({ panchang, date, minute, title, aside, onAll, full = false }) => {
  const { isEn, say, num } = useSay();
  const slim = useLook() !== null;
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
    </section>
  );
};
