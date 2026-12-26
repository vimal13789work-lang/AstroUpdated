import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import type { AppRouteState } from '../../lib/appRouter';
import { FEATURES, inGroup, type FeatureGroup } from '../../lib/featureMap';
import { clock, clockWord, dayAnswer } from '../../lib/simpleDay';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import { Panel, Pills, TileGrid, useSay } from '../app/kit';
import { SHORT_DAY } from '../simple/SimpleToday';

const SHORT_MONTH = [['जन', 'Jan'], ['फ़र', 'Feb'], ['मार्च', 'Mar'], ['अप्रै', 'Apr'], ['मई', 'May'], ['जून', 'Jun'], ['जुल', 'Jul'], ['अग', 'Aug'], ['सित', 'Sep'], ['अक्टू', 'Oct'], ['नव', 'Nov'], ['दिस', 'Dec']] as const;
type View = 'day' | 'month' | 'sky';
const SHORT_NAME = (s: string) => s.replace(/ \(विष्टि करण\)| \(वर्ज्य\)/, '').replace(/ (काल|मुहूर्त)$/, '');
const EN_NAME: Record<string, string> = { 'rahu-kaal': 'Rahu Kaal', yamaganda: 'Yamaganda', gulika: 'Gulika', kulika: 'Kulika', kalavela: 'Kalavela', kantaka: 'Kantaka', ardhayama: 'Ardhaprahara', abhijit: 'Abhijit', vijay: 'Vijay', godhuli: 'Godhuli', brahma: 'Brahma', 'pratah-sandhya': 'Dawn Sandhya', 'sayahna-sandhya': 'Dusk Sandhya', nishita: 'Nishita' };
const enName = (id: string) => EN_NAME[id] ?? (id.startsWith('bhadra') ? 'Bhadra' : id.startsWith('durmuhurta') ? 'Durmuhurta' : id.startsWith('visha') ? 'Visha Ghati' : id);

export const useTiles = (...groups: FeatureGroup[]) => {
  const { isEn } = useSay();
  return inGroup(...groups).map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }));
};
export const goTo = (onGo: (p: Partial<AppRouteState>) => void) => (id: string) => onGo(FEATURES.find((f) => f.id === id)!.go);

export const ProPanchang: React.FC<{ panchang: PanchangData; date: Date; city: CityLocation; onDate: (d: Date) => void; onGo: (p: Partial<AppRouteState>) => void }> = ({ panchang, date, city, onDate, onGo }) => {
  const { isEn, say, num } = useSay();
  const [view, setView] = useState<View>('day');
  const [all, setAll] = useState(false);
  const tiles = useTiles(view);
  const day = useMemo(() => dayAnswer(panchang), [panchang]);

  const from = panchang.sunriseMinutes;
  const windows = [
    ...panchang.ashubhKaals.map((k) => ({ id: k.id, name: isEn ? enName(k.id) : SHORT_NAME(k.nameHi), s: k.startMinutes, e: k.endMinutes, good: false, soft: k.quality === 'samanya' })),
    ...panchang.shubhMuhurats.map((k) => ({ id: k.id, name: isEn ? enName(k.id) : SHORT_NAME(k.nameHi), s: k.startMinutes, e: k.endMinutes, good: true, soft: k.quality === 'samanya' })),
  ].sort((a, b) => a.s - b.s);
  const main = windows.filter((w) => /^(rahu-kaal|yamaganda|bhadra|abhijit|vijay|godhuli)/.test(w.id));
  const shown = all ? windows : main;
  const lo = Math.min(from, ...shown.map((w) => w.s));
  const hi = Math.max(panchang.sunsetMinutes, ...shown.map((w) => w.e));
  const lost = shown.some((w) => w.good && !w.soft && day.bad.some((b) => b.start < w.e && b.end > w.s));

  const week = Array.from({ length: 7 }, (_, i) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + i, 12));
  const fests = useMemo(() => (view === 'month' ? getUpcomingVedicFestivals(date, city, 45).slice(0, 6) : []), [view, date, city]);

  return (
    <div data-pro-panchang className="flex flex-col gap-3">
      <Pills<View> label={say('पंचांग', 'Panchang')} value={view} onChange={setView} items={[{ id: 'day', label: say('दिन', 'Day') }, { id: 'month', label: say('महीना', 'Month') }, { id: 'sky', label: say('आकाश', 'Sky') }]} />

      {view === 'day' && (
        <>
          <div role="group" aria-label={say('दिन चुनें', 'Choose a day')} className="flex gap-[5px]">
            {week.map((d, i) => (
              <button key={d.getTime()} type="button" aria-pressed={i === 0} onClick={() => onDate(d)} className={cn('h-[60px] min-w-0 flex-1 rounded-2xl text-[0.9375rem] leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solid', i === 0 ? 'bg-sun font-bold text-sun-fg' : 'bg-sheet font-medium text-text')}>
                {SHORT_DAY[d.getDay()][isEn ? 1 : 0]}<br /><strong className="text-lg">{num(d.getDate())}</strong>
              </button>
            ))}
          </div>
          <Panel title={say('दिन के समय', 'Times of the day')}>
            <ul>
              {shown.map((w) => (
                <li key={w.id} className="grid min-h-[38px] grid-cols-[minmax(0,5.2rem)_minmax(0,1fr)_auto] items-center gap-2.5">
                  <span className="text-[1.0625rem] font-semibold leading-tight">{w.name}</span>
                  <span aria-hidden="true" className="relative h-3.5 rounded-full bg-tint">
                    <span className={cn('absolute top-0 h-3.5 min-w-[10px] rounded-full', w.good ? 'border-[3px] border-go bg-white' : w.soft ? 'bg-sun' : 'bg-stop')} style={{ left: `${((w.s - lo) / (hi - lo)) * 100}%`, width: `${((w.e - w.s) / (hi - lo)) * 100}%` }} />
                  </span>
                  <span className="text-[0.9375rem]"><span className="sr-only">{w.good ? say('अच्छा', 'good') : w.soft ? say('सामान्य', 'neutral') : say('बचें', 'avoid')}, </span>{num(`${clock(w.s)} ${say('से', 'to')} ${clock(w.e)}`)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-base leading-snug">
              {lost
                ? say('हरे घेरे वाले समय अच्छे हैं। उनका जो हिस्सा लाल समय में पड़े, उसे छोड़ दें।', 'Green outlines are good times. Skip any part that falls inside a red one.')
                : say('हरे घेरे वाले समय अच्छे हैं, लाल वाले टालें।', 'Green outlines are good times. Avoid the red ones.')}
            </p>
            <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="min-h-[44px] text-base font-bold underline underline-offset-4">{all ? say('मुख्य समय दिखाएँ', 'Show main times') : num(say(`सारे ${windows.length} समय दिखाएँ`, `Show all ${windows.length} times`))}</button>
          </Panel>
          <Panel>
            <ul className="divide-y divide-border">
              {panchang.limbs.map((l) => (
                <li key={l.key} className="flex min-h-[44px] items-center gap-2 text-base">
                  <span className="w-[4.6rem] shrink-0">{isEn ? { tithi: 'Tithi', vara: 'Day', nakshatra: 'Nakshatra', yoga: 'Yoga', karana: 'Karana' }[l.key as string] : l.labelHi}</span>
                  <strong className="min-w-0 flex-1 text-lg font-bold leading-snug">{l.nameHi}{l.key === 'karana' && panchang.karanaSecondHi && panchang.karanaSecondHi !== l.nameHi ? say(`, फिर ${panchang.karanaSecondHi}`, `, then ${panchang.karanaSecondHi}`) : ''}</strong>
                  <span className="text-[0.9375rem]">{l.key !== 'vara' && l.endTimeMinutes ? num(say(`${clockWord(l.endTimeMinutes, false)} तक`, `until ${clockWord(l.endTimeMinutes, true)}`)) : ''}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}

      {view === 'month' && (
        <Panel title={say('आने वाले व्रत और त्योहार', 'Coming fasts and festivals')}>
          <ul className="divide-y divide-border">
            {fests.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => { onDate(e.date); setView('day'); }} className="flex min-h-[58px] w-full items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-tint text-lg font-bold leading-none">{num(e.dayNum)}<span className="text-xs font-medium leading-tight">{SHORT_MONTH[e.date.getMonth()][isEn ? 1 : 0]}</span></span>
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
