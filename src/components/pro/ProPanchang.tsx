import { SpanTimes, cutAdvice, hasSpanTimes } from '../app/SpanTimes';
import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import type { AppRouteState } from '../../lib/appRouter';
import { openPlus } from '../../lib/plus';
import { FEATURES, inGroup, type FeatureGroup } from '../../lib/featureMap';
import { clock, clockWord, dayAnswer, dayTimes, isMainTime } from '../../lib/simpleDay';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { Panel, Pills, TileGrid, useSay } from '../app/kit';
import { Facts, type Fact } from '../look/groups';
import { useLook } from '../look/parts';
import { SHORT_DAY } from '../simple/SimpleToday';

export const SHORT_MONTH = [['जन', 'Jan'], ['फ़र', 'Feb'], ['मार्च', 'Mar'], ['अप्रै', 'Apr'], ['मई', 'May'], ['जून', 'Jun'], ['जुल', 'Jul'], ['अग', 'Aug'], ['सित', 'Sep'], ['अक्टू', 'Oct'], ['नव', 'Nov'], ['दिस', 'Dec']] as const;
type View = 'day' | 'month' | 'sky';
export const useTiles = (...groups: FeatureGroup[]) => {
  const { isEn } = useSay();
  return inGroup(...groups).map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }));
};
export const goTo = (onGo: (p: Partial<AppRouteState>) => void) => (id: string) => {
  const f = FEATURES.find((x) => x.id === id)!;
  if (f.plus) openPlus(f.plus);
  else onGo(f.go);
};

/** तिथि, वार, नक्षत्र, योग, करण: नाम और कब तक */
export const useLimbs = (panchang: PanchangData): Fact[] => {
  const { isEn, say, num } = useSay();
  return panchang.limbs.map((l) => ({
    k: isEn ? ({ tithi: 'Tithi', vara: 'Day', nakshatra: 'Nakshatra', yoga: 'Yoga', karana: 'Karana' }[l.key as string] ?? l.labelHi) : l.labelHi,
    v: l.nameHi,
    note: l.key !== 'vara' && l.endTimeMinutes ? `${num(say(`${clockWord(l.endTimeMinutes, false)} तक`, `until ${clockWord(l.endTimeMinutes, true)}`))}${l.key === 'karana' && panchang.karanaSecondHi && panchang.karanaSecondHi !== l.nameHi ? say(`, फिर ${panchang.karanaSecondHi}`, `, then ${panchang.karanaSecondHi}`) : ''}` : say('पूरा दिन', 'all day'),
    end: l.key === 'vara' ? null : l.endTimeMinutes,
  }));
};

export const ProPanchang: React.FC<{ panchang: PanchangData; date: Date; city: CityLocation; onDate: (d: Date) => void; onGo: (p: Partial<AppRouteState>) => void }> = ({ panchang, date, city, onDate, onGo }) => {
  const { isEn, say, num } = useSay();
  const [view, setView] = useState<View>('day');
  const [all, setAll] = useState(false);
  const look = useLook();
  const tiles = useTiles(view);
  const day = useMemo(() => dayAnswer(panchang), [panchang]);

  const from = panchang.sunriseMinutes;
  const windows = dayTimes(panchang).map((t) => ({ id: t.id, name: isEn ? t.en : t.hi, s: t.start, e: t.end, good: t.kind === 'good' || t.kind === 'puja', soft: t.kind === 'neutral', main: isMainTime(t) }));
  const main = windows.filter((w) => w.main);
  const shown = all ? windows : main;
  const lo = Math.min(from, ...shown.map((w) => w.s));
  const hi = Math.max(panchang.sunsetMinutes, ...shown.map((w) => w.e));
  const lost = shown.some((w) => w.good && !w.soft && day.bad.some((b) => b.start < w.e && b.end > w.s));

  const week = Array.from({ length: 7 }, (_, i) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + i, 12));
  const fests = useMemo(() => (view === 'month' ? getUpcomingVedicFestivals(date, city, 45).slice(0, 6) : []), [view, date, city]);

  const named = useMemo(() => dayTimes(panchang), [panchang]);
  const limbs = useLimbs(panchang);
  const facts = look && (
    <Facts
      look={look}
      from={panchang.sunriseMinutes}
      items={limbs}
    />
  );

  return (
    <div data-pro-panchang data-stack className="flex flex-col gap-3">
      <Pills<View> label={say('पंचांग', 'Panchang')} value={view} onChange={setView} items={[{ id: 'day', label: say('दिन', 'Day') }, { id: 'month', label: say('महीना', 'Month') }, { id: 'sky', label: say('आकाश', 'Sky') }]} />

      {view === 'day' && (
        <>
          <div role="group" aria-label={say('दिन चुनें', 'Choose a day')} className="flex gap-[5px]">
            {week.map((d, i) => (
              <button key={d.getTime()} type="button" aria-pressed={i === 0} onClick={() => onDate(d)} className={cn('h-[60px] min-w-0 flex-1 rounded-xl border text-[0.9375rem] leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solid', i === 0 ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet font-medium text-text')}>
                {SHORT_DAY[d.getDay()][isEn ? 1 : 0]}<br /><strong className="text-lg">{num(d.getDate())}</strong>
              </button>
            ))}
          </div>
          <Panel title={say('दिन के समय', 'Times of the day')}>
            {hasSpanTimes(look) ? <SpanTimes look={look} date={date} minute={null} items={shown.map((w) => ({ id: w.id, start: w.s, end: w.e, name: w.name, kind: w.good ? 'good' as const : w.soft ? 'neutral' as const : 'avoid' as const, ...(w.good ? cutAdvice(named.find((t) => t.id === w.id), say) : null) }))} /> : <ul>
              {shown.map((w) => (
                <li key={w.id} className="grid min-h-[38px] grid-cols-[minmax(0,5.2rem)_minmax(0,1fr)_auto] items-center gap-2.5">
                  <span className="text-[1.0625rem] font-semibold leading-tight">{w.name}</span>
                  <span aria-hidden="true" className="relative h-3 rounded-sm bg-tint">
                    <span className={cn('absolute top-0 h-3 min-w-[8px] rounded-sm', w.good ? 'bg-go' : w.soft ? 'bg-sun' : 'bg-stop')} style={{ left: `${((w.s - lo) / (hi - lo)) * 100}%`, width: `${((w.e - w.s) / (hi - lo)) * 100}%` }} />
                  </span>
                  <span className="text-[0.9375rem]"><span className="sr-only">{w.good ? say('अच्छा', 'good') : w.soft ? say('सामान्य', 'neutral') : say('बचें', 'avoid')}, </span>{num(`${clock(w.s)} ${say('से', 'to')} ${clock(w.e)}`)}</span>
                </li>
              ))}
            </ul>}
            <p className="mt-1.5 text-base leading-snug">
              {lost
                ? say('हरे समय अच्छे हैं। उनका जो हिस्सा लाल समय में पड़े, उसे छोड़ दें।', 'Green ones are good times. Skip any part that falls inside a red one.')
                : say('हरे समय अच्छे हैं, लाल वाले टालें।', 'Green ones are good times. Avoid the red ones.')}
            </p>
            <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="min-h-[44px] text-base font-bold underline underline-offset-4">{all ? say('मुख्य समय दिखाएँ', 'Show main times') : num(say(`सारे ${windows.length} समय दिखाएँ`, `Show all ${windows.length} times`))}</button>
          </Panel>
          {look && look.facts !== 'rows' ? facts : <Panel>
            <ul className="divide-y divide-line">
              {panchang.limbs.map((l) => (
                <li key={l.key} className="flex min-h-[44px] items-center gap-2 text-base">
                  <span className="w-[4.6rem] shrink-0">{isEn ? { tithi: 'Tithi', vara: 'Day', nakshatra: 'Nakshatra', yoga: 'Yoga', karana: 'Karana' }[l.key as string] : l.labelHi}</span>
                  <strong className="min-w-0 flex-1 text-lg font-bold leading-snug">{l.nameHi}{l.key === 'karana' && panchang.karanaSecondHi && panchang.karanaSecondHi !== l.nameHi ? say(`, फिर ${panchang.karanaSecondHi}`, `, then ${panchang.karanaSecondHi}`) : ''}</strong>
                  <span className="text-[0.9375rem]">{l.key !== 'vara' && l.endTimeMinutes ? num(say(`${clockWord(l.endTimeMinutes, false)} तक`, `until ${clockWord(l.endTimeMinutes, true)}`)) : ''}</span>
                </li>
              ))}
            </ul>
          </Panel>}
        </>
      )}

      {view === 'month' && (
        <Panel title={say('आने वाले व्रत और त्योहार', 'Coming fasts and festivals')}>
          <ul className="divide-y divide-line">
            {fests.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => { onDate(e.date); setView('day'); }} className="flex min-h-[58px] w-full items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-tint text-lg font-bold leading-none">{num(e.dayNum)}<span className="text-xs font-medium leading-tight">{SHORT_MONTH[e.date.getMonth()][isEn ? 1 : 0]}</span></span>
                  <span className="min-w-0 flex-1 text-lg font-semibold leading-snug">{e.titleHi}</span>
                  <span className="shrink-0 text-base">{num(e.relativeLabelHi)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <TileGrid items={tiles} onPick={goTo(onGo)} />
    </div>
  );
};
