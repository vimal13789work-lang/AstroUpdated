import { Why } from '../common/Why';
import { festivalWhy } from '../../lib/why';
import React, { useMemo } from 'react';
import { CalendarDays, Clock } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { clockWord } from '../../lib/simpleDay';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import { useSay } from '../app/kit';
import { MONTH_NAME, SHORT_DAY } from '../simple/SimpleToday';
import { useLook } from '../look/parts';
import { GoldHeading, ThaliArt } from './art';

/** अगला व्रत या त्योहार बड़ा, तिथि कब लगेगी और उतरेगी, फिर आने वाले चार */
export const FestivalBlock: React.FC<{ date: Date; city: CityLocation }> = ({ date, city }) => {
  const { isEn, say, num } = useSay();
  const look = useLook();
  const key = date.toDateString();
  const list = useMemo(() => getUpcomingVedicFestivals(date, city, 30).slice(0, 5), [key, city]); // eslint-disable-line react-hooks/exhaustive-deps
  if (list.length === 0) return null;
  const [first, ...rest] = list;
  /** epoch ms से शहर के दिन और घड़ी का समय */
  const at = (ms: number) => {
    const local = new Date(ms + city.tzOffset * 3600000);
    const days = Math.round((Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);
    const word = days === 0 ? say('आज', 'Today') : days === 1 ? say('कल', 'Tomorrow') : `${local.getUTCDate()} ${MONTH_NAME[local.getUTCMonth()][isEn ? 1 : 0]}`;
    return num(`${word}, ${clockWord(local.getUTCHours() * 60 + local.getUTCMinutes(), isEn)}`);
  };
  const when = (n: number) => (n === 0 ? say('आज', 'Today') : n === 1 ? say('कल', 'Tomorrow') : num(say(`${n} दिन बाद`, `In ${n} days`)));
  const why = list.map((e) => ({ e, w: festivalWhy(e.id, e.titleHi) })).find((x) => x.w);
  const whyBlock = why && <Why of={why.w!} chart={num(say(`${why.e.titleHi}: ${why.e.dateStrHi}`, `${why.e.titleHi}: ${why.e.dayNum} ${MONTH_NAME[why.e.date.getMonth()][1]}`))} />;
  if (look)
    return (
      <section data-gold-festivals className="flex flex-col gap-2 text-text">
        <GoldHeading>{say('व्रत और त्योहार', 'Fasts and festivals')}</GoldHeading>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-sheet">
          {list.map((e, i) => (
            <li key={e.id} className="flex items-center gap-3 px-3 py-2">
              <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg text-lg font-semibold leading-none ${i === 0 ? 'bg-solid text-solid-fg' : 'bg-tint'}`}>{num(e.dayNum)}<span className="mt-0.5 text-[0.75rem] font-medium">{SHORT_DAY[e.date.getDay()][isEn ? 1 : 0]}</span></span>
              <span className="min-w-0 flex-1"><span className="block text-base font-semibold leading-snug">{e.titleHi}</span>{i === 0 && e.tithiSpan && <span className="block text-[0.875rem] leading-snug text-dim">{say('तिथि', 'Tithi')}: {at(e.tithiSpan.start)} {say('से', 'to')} {at(e.tithiSpan.end)}{say(' तक', '')}</span>}</span>
              <span className="shrink-0 text-[0.9375rem] text-dim">{when(e.daysAhead)}</span>
            </li>
          ))}
        </ul>
        {whyBlock}
      </section>
    );
  return (
    <section data-gold-festivals className="flex flex-col gap-4">
      <GoldHeading>{say('व्रत और त्योहार', 'Fasts and festivals')}</GoldHeading>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-sheet px-4 pb-4 pt-4 text-text">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-xl font-semibold leading-snug">{first.titleHi}</h3>
          <span className="gold-metal shrink-0 rounded-full px-3 py-1 text-[0.9375rem] font-bold leading-snug text-sun-fg">{when(first.daysAhead)}</span>
        </div>
        {first.tithiSpan && (
          <dl className="mt-3 grid grid-cols-2 gap-2.5">
            {([[say('तिथि शुरू', 'Tithi starts'), first.tithiSpan.start], [say('तिथि समाप्त', 'Tithi ends'), first.tithiSpan.end]] as const).map(([k, ms]) => (
              <div key={k} className="rounded-xl border border-line bg-black/35 px-3 py-2.5">
                <dt className="text-[0.9375rem] font-semibold text-sun">{k}</dt>
                <dd className="text-base leading-snug">{at(ms)}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-2 flex items-end justify-between gap-2">
          <p className="pb-1 text-base leading-snug text-dim">{first.tithiFullHi}</p>
          <ThaliArt className="-mb-6 -mr-6 h-[104px] w-[128px] shrink-0" />
        </div>
      </div>
      {rest.length > 0 && (
        <ul className="divide-y divide-line">
          {rest.map((e) => (
            <li key={e.id} className="flex min-h-[72px] items-center gap-4 py-2.5 text-text">
              <ThaliArt className="h-11 w-[54px] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold leading-snug">{e.titleHi}</p>
                <p className="flex flex-wrap items-center gap-x-4 text-[0.9375rem] text-dim">
                  <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" />{num(`${SHORT_DAY[e.date.getDay()][isEn ? 1 : 0]}, ${e.dayNum} ${MONTH_NAME[e.date.getMonth()][isEn ? 1 : 0]}`)}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{when(e.daysAhead)}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {whyBlock}
    </section>
  );
};
