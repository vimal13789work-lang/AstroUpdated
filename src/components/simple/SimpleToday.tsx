import React, { lazy, Suspense, useMemo } from 'react';
import { Check, ChevronRight, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { isHidden } from '../../data/unverifiedFeatures';
import { useUserProfile } from '../../context/UserProfileContext';
import { gocharFrom } from '../../lib/bookRules';
import { daySkyKundali } from '../../lib/daySky';
import { clock, clockWord, dayAnswer, nowAnswer, vedicDayAt } from '../../lib/simpleDay';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import { SunArc, useSay } from '../app/kit';
import { cn } from '../../lib/utils';

const AllShastraSlot = lazy(() => import('./AllShastraSlot'));
const SimpleNumberCard = lazy(() => import('./SimpleNumberCard').then((m) => ({ default: m.SimpleNumberCard })));

export const SHORT_DAY = [['रवि', 'Sun'], ['सोम', 'Mon'], ['मंगल', 'Tue'], ['बुध', 'Wed'], ['गुरु', 'Thu'], ['शुक्र', 'Fri'], ['शनि', 'Sat']] as const;
const MONTH = [['जनवरी', 'January'], ['फ़रवरी', 'February'], ['मार्च', 'March'], ['अप्रैल', 'April'], ['मई', 'May'], ['जून', 'June'], ['जुलाई', 'July'], ['अगस्त', 'August'], ['सितंबर', 'September'], ['अक्टूबर', 'October'], ['नवंबर', 'November'], ['दिसंबर', 'December']] as const;
export const dayLabel = (d: Date, isEn: boolean): string => `${SHORT_DAY[d.getDay()][isEn ? 1 : 0]}, ${d.getDate()} ${MONTH[d.getMonth()][isEn ? 1 : 0]}`;

/** आज का फल सिर्फ़ किताब से (बृहत्संहिता 57): चन्द्र पहले, फिर जल्दी चलने वाले ग्रह; हर तरफ़ दो बातें */
const ORDER = ['moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
export function useTodayLines(moonRashi: number | null, date: Date, city: CityLocation) {
  const dayKey = date.toDateString();
  return useMemo(() => {
    if (moonRashi === null) return null;
    const rows = gocharFrom(moonRashi, daySkyKundali(date, city)).map((r) => r.fal).sort((a, b) => ORDER.indexOf(a.planet) - ORDER.indexOf(b.planet));
    return { good: rows.filter((r) => r.tone === 'good').slice(0, 2), care: rows.filter((r) => r.tone === 'care').slice(0, 2) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moonRashi, dayKey, city]);
}

export const SimpleToday: React.FC<{
  now: Date;
  city: CityLocation;
  moonRashi: number | null;
  onCity: () => void;
  onSettings: () => void;
  onTime: () => void;
  onAsk: () => void;
  onOpenAdvanced: () => void;
}> = ({ now, city, moonRashi, onCity, onSettings, onTime, onAsk, onOpenAdvanced }) => {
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
    stop: { bg: 'bg-stop', deep: '#6E0A2B', word: say('रुकिए', 'Wait'), text: say(`नया काम ${until} के बाद`, `Start new work after ${until}`) },
    go: { bg: 'bg-go', deep: '#063D27', word: say('शुरू करें', 'Go ahead'), text: say(`अच्छा समय ${until} तक`, `A good time until ${until}`) },
    plain: { bg: 'bg-ink', deep: '#00000088', word: say('सामान्य', 'Normal'), text: until ? say(`${until} तक कोई रोक नहीं`, `Nothing to avoid until ${until}`) : say('आगे कोई रोक नहीं', 'Nothing to avoid') },
  }[answer.state];
  const name = profile.isDefault ? '' : profile.name.trim().split(/\s+/)[0];

  return (
    <div data-simple-today>
      <section data-now={answer.state} className={cn('rounded-b-[32px] px-5 pb-5 pt-[calc(1rem+env(safe-area-inset-top))] text-white', hero.bg)}>
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onCity} className="min-h-[44px] rounded-xl text-left leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
            <span className="block text-lg font-bold">{num(dayLabel(now, isEn))}</span>
            <span className="block text-base underline decoration-white/60 underline-offset-4">{isEn ? city.nameEn ?? city.nameHi : city.nameHi}, {num(clockWord(minute, isEn))}</span>
          </button>
          <button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sun text-xl font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white">
            {name ? Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(name))[0]?.segment.toUpperCase() : '☰'}
          </button>
        </div>

        <SunArc from={from} to={to} bad={day.bad} good={day.good} mark={minute} night={night} badColor={hero.deep} label={`${hero.word}. ${hero.text}`}>
          <h1 className="text-[clamp(2.25rem,13vw,3.5rem)] font-extrabold leading-[1.15] text-white" style={{ fontStretch: '110%' }}>{hero.word}</h1>
          <p className="text-[clamp(15px,4.6vw,1.125rem)] font-semibold leading-snug">{hero.text}</p>
        </SunArc>
        <div className="mx-auto flex max-w-[400px] justify-between text-[0.9375rem] font-semibold">
          <span>{night ? say('सूर्यास्त', 'Sunset') : say('सूर्योदय', 'Sunrise')} {num(clock(from))}</span>
          <span>{night ? say('सूर्योदय', 'Sunrise') : say('सूर्यास्त', 'Sunset')} {num(clock(to))}</span>
        </div>
        <button type="button" onClick={onTime} className="mt-3 min-h-[52px] w-full rounded-full bg-white px-5 text-lg font-bold text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
          {say('अच्छा समय कब है?', 'When is a good time?')}
        </button>
      </section>

      <div className="flex flex-col gap-3.5 px-5 pb-4 pt-[18px]">
        {lines && (
          <>
            <h2 className="text-[1.375rem] font-bold leading-snug text-text">{name ? say(`${name}, आज का नतीजा`, `${name}, your result today`) : say('आज का नतीजा', 'Your result today')}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {lines.good.length > 0 && (
                <div className={cn('rounded-[20px] bg-go-soft px-4 py-3.5 text-go-text', lines.care.length === 0 && 'col-span-2')}>
                  <h3 className="flex items-center gap-1.5 text-base font-bold"><Check className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" />{say('अच्छा रहेगा', 'Good')}</h3>
                  {lines.good.map((l) => <p key={l.planet} className="mt-1.5 text-lg font-semibold leading-snug">{isEn ? l.en : l.hi}</p>)}
                </div>
              )}
              {lines.care.length > 0 && (
                <div className={cn('rounded-[20px] bg-stop-soft px-4 py-3.5 text-stop-text', lines.good.length === 0 && 'col-span-2')}>
                  <h3 className="flex items-center gap-1.5 text-base font-bold"><X className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" />{say('संभलकर', 'Careful')}</h3>
                  {lines.care.map((l) => <p key={l.planet} className="mt-1.5 text-lg font-semibold leading-snug">{isEn ? l.en : l.hi}</p>)}
                </div>
              )}
            </div>
          </>
        )}

        {/* किताब मिलते ही ये अपने आप लौट आते हैं */}
        {!isHidden('all-shastra') && <Suspense fallback={null}><AllShastraSlot city={city} date={now} onOpenAdvanced={onOpenAdvanced} /></Suspense>}
        {!isHidden('day-number-color') && <Suspense fallback={null}><SimpleNumberCard today={now} /></Suspense>}

        <button type="button" onClick={onAsk} className="flex min-h-[60px] items-center justify-between rounded-[20px] bg-sun px-4 text-left text-xl font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solid">
          {say('मन में सवाल है? अभी पूछें', 'Have a question? Ask now')}
          <ChevronRight className="h-6 w-6 shrink-0" strokeWidth={3} aria-hidden="true" />
        </button>

        {fast && fast.daysAhead <= 7 && (
          <div className="flex items-center gap-3 px-1 text-text">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full bg-solid text-lg font-bold leading-none text-solid-fg">{num(fast.dayNum)}</span>
            <p className="text-base leading-snug">
              <strong className="font-bold">{fast.titleHi}</strong><br />
              {fast.daysAhead === 0 ? say('आज', 'Today') : fast.daysAhead === 1 ? say('कल', 'Tomorrow') : num(say(`${fast.daysAhead} दिन बाद`, `In ${fast.daysAhead} days`))}
              {fast.daysAhead === 0 && fast.titleHi.includes('चतुर्थी') && panchang.moonriseMinutes ? num(say(`, चाँद ${clockWord(panchang.moonriseMinutes, false)} पर`, `, moonrise ${clockWord(panchang.moonriseMinutes, true)}`)) : ''}
            </p>
          </div>
        )}
        <p className="text-center text-[0.9375rem] leading-snug text-text">{say('यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है।', 'This is guidance based on traditional astrology.')}</p>
      </div>
    </div>
  );
};
