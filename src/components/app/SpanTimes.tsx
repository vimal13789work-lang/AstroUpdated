/** कोई भी समय-सूची थीम के अपने रूप में: "अच्छा समय" और पंचांग के पन्ने यही लगाते हैं */
import React, { useState } from 'react';
import { BellPlus } from 'lucide-react';
import { remind } from '../../lib/remind';
import { clock, lengthWord, type DayTime, type Span } from '../../lib/simpleDay';
import type { Look } from '../../themes';
import { rangeWord } from './DayTimes';
import { TIMES } from './dayTimesTen';
import { BigButton, BottomSheet, useSay } from './kit';

export interface TimeItem extends Span { id: string; name: string; kind: 'good' | 'avoid' | 'neutral'; /** आम सलाह की जगह, जैसे "सिर्फ़ 5:32 से 5:44 लें" */ note?: string }
/** शुभ समय का साफ़ हिस्सा ही शुभ: दबा हो तो सलाह भी वैसी */
export const cutAdvice = (t: DayTime | undefined, say: (hi: string, en: string) => string): Pick<TimeItem, 'kind' | 'note'> | null => {
  if (t?.kind !== 'good' || !t.cutBy) return null;
  if (t.clean.length === 0) return { kind: 'neutral', note: say(`${t.cutBy.hi} में है, न लें`, `falls in ${t.cutBy.en}`) };
  return { kind: 'good', note: say(`सिर्फ़ ${t.clean.map((c) => `${clock(c.start)} से ${clock(c.end)}`).join(', ')} लें`, `use only ${t.clean.map((c) => `${clock(c.start)} to ${clock(c.end)}`).join(', ')}`) };
};
/** जिन थीमों का मुहूर्त का रूप नया है, उन्हीं में */
export const hasSpanTimes = (look: Look | null): look is Look => look !== null && TIMES[look.time] !== undefined;

export const SpanTimes: React.FC<{ look: Look; items: TimeItem[]; date: Date; minute: number | null }> = ({ look, items, date, minute }) => {
  const { isEn, say, num } = useSay();
  const [openId, setOpenId] = useState<string | null>(null);
  const Form = TIMES[look.time];
  if (!Form) return null;
  const by = items.map((x): DayTime => ({ id: x.id, hi: x.name, en: x.name, start: x.start, end: x.end, kind: x.kind, clean: x.kind === 'good' ? [x] : [], cutBy: null, detailHi: '' }));
  const open = by.find((t) => t.id === openId) ?? null;
  const word = (t: DayTime) => num(items.find((x) => x.id === t.id)?.note ?? (t.kind === 'good' ? say('नया काम करें', 'Start new work') : t.kind === 'avoid' ? say('नया काम न करें', 'No new work') : say('सामान्य', 'Neutral')));
  return (
    <div data-span-times={look.time} className="text-text">
      <Form c={{
        by, minute, say, num, word,
        name: (t) => t.hi,
        span: (t) => num(`${clock(t.start)} ${say('से', 'to')} ${clock(t.end)}`),
        tone: (t) => (t.kind === 'avoid' ? ['text-stop-lit', 'bg-stop-lit', 'var(--color-stop-lit)'] : t.kind === 'good' ? ['text-go-lit', 'bg-go-lit', 'var(--color-go-lit)'] : ['text-dim', 'bg-dim', 'var(--app-line)']),
        bad: (t) => t.kind === 'avoid', good: (t) => t.kind === 'good',
        over: (t) => minute !== null && t.end <= minute, running: (t) => minute !== null && t.start <= minute && t.end > minute,
        tap: (t) => ({ type: 'button', 'data-time': t.id, onClick: () => setOpenId(t.id) }),
        long: (s) => num(lengthWord(s.end - s.start, isEn)),
        ring: 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun',
      }} />
      <BottomSheet open={open !== null} onClose={() => setOpenId(null)} title={open?.hi ?? ''}>
        {open && (
          <>
            <p className="text-[1.625rem] font-extrabold leading-tight">{num(rangeWord(open, isEn))}</p>
            <p className="text-lg leading-snug">{word(open)}{say('। कुल ', '. ')}{num(lengthWord(open.end - open.start, isEn))}</p>
            {(minute === null || open.start > minute) && <BigButton onClick={() => { remind(date, open, `${open.hi}: ${word(open)}`); setOpenId(null); }}><BellPlus className="h-5 w-5" aria-hidden="true" />{say('कैलेंडर में याद डालें', 'Add a calendar reminder')}</BigButton>}
          </>
        )}
      </BottomSheet>
    </div>
  );
};
