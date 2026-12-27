import { readGochar } from '../../lib/timeReading';
import React, { lazy, Suspense, useMemo, useState } from 'react';
import { NoUser } from '../hub/NoUser';
import { Check, ChevronRight, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { isHidden } from '../../data/unverifiedFeatures';
import { useUserProfile } from '../../context/UserProfileContext';
import { daySkyKundali } from '../../lib/daySky';
import { clock, clockWord, dayAnswer, nowAnswer, vedicDayAt } from '../../lib/simpleDay';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import { calculateVedicPanchang, type PanchangData } from '../../lib/vedicPanchang';
import { DayTimes } from '../app/DayTimes';
import { SunArc, useSay } from '../app/kit';
import { cn } from '../../lib/utils';
import { DayCheckCard } from '../plus/DayCheckCard';
import { PlusShelf, YearBanner } from '../plus/PlusShelf';

const AllShastraSlot = lazy(() => import('./AllShastraSlot'));
const SimpleNumberCard = lazy(() => import('./SimpleNumberCard').then((m) => ({ default: m.SimpleNumberCard })));

export const SHORT_DAY = [['रवि', 'Sun'], ['सोम', 'Mon'], ['मंगल', 'Tue'], ['बुध', 'Wed'], ['गुरु', 'Thu'], ['शुक्र', 'Fri'], ['शनि', 'Sat']] as const;
export const MONTH_NAME = [['जनवरी', 'January'], ['फ़रवरी', 'February'], ['मार्च', 'March'], ['अप्रैल', 'April'], ['मई', 'May'], ['जून', 'June'], ['जुलाई', 'July'], ['अगस्त', 'August'], ['सितंबर', 'September'], ['अक्टूबर', 'October'], ['नवंबर', 'November'], ['दिसंबर', 'December']] as const;
export const dayLabel = (d: Date, isEn: boolean): string => `${SHORT_DAY[d.getDay()][isEn ? 1 : 0]}, ${d.getDate()} ${MONTH_NAME[d.getMonth()][isEn ? 1 : 0]}`;

/** आज का फल सिर्फ़ किताब से (बृहत्संहिता 57): चन्द्र पहले, फिर जल्दी चलने वाले ग्रह; हर तरफ़ दो बातें */
const ORDER = ['moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
export function useTodayLines(moonRashi: number | null, date: Date, city: CityLocation) {
  const dayKey = date.toDateString();
  return useMemo(() => {
    if (moonRashi === null) return null;
    const rows = readGochar(moonRashi, daySkyKundali(date, city)).map((r) => r.fal).sort((a, b) => ORDER.indexOf(a.planet) - ORDER.indexOf(b.planet));
    return { good: rows.filter((r) => r.tone === 'good').slice(0, 2), care: rows.filter((r) => r.tone === 'care').slice(0, 2) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moonRashi, dayKey, city]);
}

export const ReturningCards: React.FC<{ now: Date; city: CityLocation; onOpenAdvanced: () => void }> = ({ now, city, onOpenAdvanced }) => (
  <>
    {!isHidden('all-shastra') && <Suspense fallback={null}><AllShastraSlot city={city} date={now} onOpenAdvanced={onOpenAdvanced} /></Suspense>}
    {!isHidden('day-number-color') && <Suspense fallback={null}><SimpleNumberCard today={now} /></Suspense>}
  </>
);

export const SimpleToday: React.FC<{
  now: Date;
  city: CityLocation;
  moonRashi: number | null;
  onCity: () => void;
  onSettings: () => void;
  onTime: () => void;
  onAsk: () => void;
  onOpenAdvanced: () => void;
  onBirth: () => void;
  more: (panchang: PanchangData, date: Date) => React.ReactNode;
}> = ({ now, city, moonRashi, onCity, onSettings, onTime, onAsk, onOpenAdvanced, onBirth, more }) => {
  const { isEn, say, num } = useSay();
  const { profile } = useUserProfile();
  const minuteKey = Math.floor(now.getTime() / 60000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { panchang, minute } = useMemo(() => vedicDayAt(now, city), [minuteKey, city]);
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const answer = nowAnswer(day, minute);
  const lines = useTodayLines(moonRashi, now, city);
  const dateKey = now.toDateString();
  const fast = useMemo(() => getUpcomingVedicFestivals(now, city, 8)[0], [dateKey, city]); // eslint-disable-line react-hooks/exhaustive-deps

  const night = minute >= panchang.sunsetMinutes;
  const [from, to] = night ? [panchang.sunsetMinutes, panchang.nextSunriseMinutes] : [panchang.sunriseMinutes, panchang.sunsetMinutes];
  const until = answer.until === null ? '' : num(clockWord(answer.until, isEn));
  const hero = {
    stop: { color: 'text-stop-lit', word: say('रुकिए', 'Wait'), text: say(`नया काम ${until} के बाद`, `Start new work after ${until}`) },
    go: { color: 'text-go-lit', word: say('शुरू करें', 'Go ahead'), text: say(`अच्छा समय ${until} तक`, `A good time until ${until}`) },
    plain: { color: 'text-white', word: say('सामान्य', 'Normal'), text: until ? say(`${until} तक कोई रोक नहीं`, `Nothing to avoid until ${until}`) : say('आगे कोई रोक नहीं', 'Nothing to avoid') },
  }[answer.state];
  // राहुकाल और अभिजित कैलेंडर वाले दिन के; शाम ढलते ही कल के
  const civil = now.getHours() * 60 + now.getMinutes();
  const [choice, setChoice] = useState<{ key: string; tomorrow: boolean } | null>(null);
  const tomorrow = choice?.key === dateKey ? choice.tomorrow : minute < 1440 && civil > panchang.sunsetMinutes + 20;
  const timesDate = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + (tomorrow ? 1 : 0), 12), [dateKey, tomorrow]); // eslint-disable-line react-hooks/exhaustive-deps
  const timesDay = useMemo(() => calculateVedicPanchang(timesDate, city), [timesDate, city]);
  const name = profile.isDefault ? '' : profile.name.trim().split(/\s+/)[0];

  return (
    <div data-simple-today>
      <section data-now={answer.state} className="bg-ink px-5 pb-3.5 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onCity} className="min-h-[44px] rounded-xl text-left leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
            <span className="block text-lg font-bold">{num(dayLabel(now, isEn))}</span>
            <span className="block text-base underline decoration-white/60 underline-offset-4">{isEn ? city.nameEn ?? city.nameHi : city.nameHi}, {num(clockWord(minute, isEn))}</span>
          </button>
          <button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sun text-xl font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white">
            {name ? Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(name))[0]?.segment.toUpperCase() : '☰'}
          </button>
        </div>

        {!name && <NoUser onAdd={onBirth} />}
        <SunArc from={from} to={to} bad={day.bad} good={day.good} mark={minute} night={night} badColor="var(--app-bad-lit, #FF5C85)" className="max-w-[290px]" label={`${hero.word}. ${hero.text}`}>
          <h1 className={cn('text-[clamp(1.9rem,10vw,2.625rem)] font-extrabold leading-[1.2]', hero.color)}>{hero.word}</h1>
          <p className="text-[clamp(14px,4vw,1rem)] font-semibold leading-snug">{hero.text}</p>
        </SunArc>
        <div className="mx-auto flex max-w-[330px] justify-between text-[0.9375rem] text-white/90">
          <span>{night ? say('सूर्यास्त', 'Sunset') : say('सूर्योदय', 'Sunrise')} {num(clock(from))}</span>
          <span>{night ? say('सूर्योदय', 'Sunrise') : say('सूर्यास्त', 'Sunset')} {num(clock(to))}</span>
        </div>
      </section>

      <div className="flex flex-col gap-4 px-4 pb-4 pt-4">
        <DayTimes
          panchang={timesDay}
          date={timesDate}
          minute={tomorrow ? null : civil}
          title={say('मुहूर्त', 'Muhurat')}
          onAll={onTime}
          aside={
            <div role="group" aria-label={say('दिन', 'Day')} className="flex gap-1 rounded-xl border border-line bg-tint p-0.5">
              {[false, true].map((t) => {
                const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (t ? 1 : 0));
                return (
                  <button key={String(t)} type="button" aria-pressed={t === tomorrow} onClick={() => setChoice({ key: dateKey, tomorrow: t })} className={cn('min-h-[44px] whitespace-nowrap rounded-[10px] px-[min(0.75rem,2.6vw)] text-[0.9375rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', t === tomorrow ? 'bg-solid font-bold text-solid-fg' : 'font-medium text-dim')}>
                    {num(`${t ? say('कल', 'Tomorrow') : say('आज', 'Today')} ${d.getDate()}`)}
                  </button>
                );
              })}
            </div>
          }
        />
        {lines && (
          <>
            <h2 className="text-xl font-bold leading-snug text-text">{name ? say(`${name}, आज का नतीजा`, `${name}, your result today`) : say('आज का नतीजा', 'Your result today')}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {lines.good.length > 0 && (
                <div className={cn('rounded-xl border border-go/35 bg-go-soft px-4 py-3.5 text-go-text', lines.care.length === 0 && 'col-span-2')}>
                  <h3 className="flex items-center gap-1.5 text-base font-bold"><Check className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" />{say('अच्छा रहेगा', 'Good')}</h3>
                  {lines.good.map((l) => <p key={l.planet} className="mt-1.5 text-[1.0625rem] font-semibold leading-snug">{isEn ? l.en : l.hi}</p>)}
                </div>
              )}
              {lines.care.length > 0 && (
                <div className={cn('rounded-xl border border-stop/35 bg-stop-soft px-4 py-3.5 text-stop-text', lines.good.length === 0 && 'col-span-2')}>
                  <h3 className="flex items-center gap-1.5 text-base font-bold"><X className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" />{say('संभलकर', 'Careful')}</h3>
                  {lines.care.map((l) => <p key={l.planet} className="mt-1.5 text-[1.0625rem] font-semibold leading-snug">{isEn ? l.en : l.hi}</p>)}
                </div>
              )}
            </div>
          </>
        )}

        {more(panchang, now)}
        <DayCheckCard now={now} city={city} moonRashi={moonRashi} />
        <YearBanner now={now} />
        <PlusShelf ids={['work', 'family', 'alerts']} />
        {/* किताब मिलते ही ये अपने आप लौट आते हैं */}
        <ReturningCards now={now} city={city} onOpenAdvanced={onOpenAdvanced} />

        <button type="button" onClick={onAsk} className="flex min-h-[56px] items-center justify-between rounded-xl bg-sun px-4 text-left text-lg font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solid">
          {say('मन में सवाल है? अभी पूछें', 'Have a question? Ask now')}
          <ChevronRight className="h-6 w-6 shrink-0" strokeWidth={3} aria-hidden="true" />
        </button>

        {fast && fast.daysAhead <= 7 && (
          <div className="flex items-center gap-3 px-1 text-text">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-solid text-lg font-bold leading-none text-solid-fg">{num(fast.dayNum)}</span>
            <p className="text-base leading-snug">
              <strong className="font-bold">{fast.titleHi}</strong><br />
              {fast.daysAhead === 0 ? say('आज', 'Today') : fast.daysAhead === 1 ? say('कल', 'Tomorrow') : num(say(`${fast.daysAhead} दिन बाद`, `In ${fast.daysAhead} days`))}
              {fast.daysAhead === 0 && fast.titleHi.includes('चतुर्थी') && panchang.moonriseMinutes ? num(say(`, चाँद ${clockWord(panchang.moonriseMinutes, false)} पर`, `, moonrise ${clockWord(panchang.moonriseMinutes, true)}`)) : ''}
            </p>
          </div>
        )}
        <p className="text-center text-[0.9375rem] leading-snug text-dim">{say('यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है।', 'This is guidance based on traditional astrology.')}</p>
      </div>
    </div>
  );
};
