import React, { useMemo, useState } from 'react';
import { ChevronRight, MessageCircleQuestion, UserRound } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { daySkyKundali } from '../../lib/daySky';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { clock, clockWord, dayAnswer, dayTimes, nowAnswer, vedicDayAt } from '../../lib/simpleDay';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { calculateVedicPanchang } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import type { Look } from '../../themes';
import { DayTimes } from '../app/DayTimes';
import { SkyCard } from '../app/SkyCard';
import { BigButton, useSay } from '../app/kit';
import { FestivalBlock } from '../gold/FestivalBlock';
import { DayCheckCard } from '../plus/DayCheckCard';
import { PlusShelf, YearBanner } from '../plus/PlusShelf';
import { ReturningCards, SHORT_DAY, dayLabel, useTodayLines } from '../simple/SimpleToday';
import { LOOK_RING, LookHeading, RingTile, Segments, ZodiacWheel, type DayRing } from './parts';

const STARS = Array.from({ length: 56 }, (_, i) => { const r = (k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1; return [r(1) * 390, r(2) * 215, 0.5 + r(3) * 1.1, 0.3 + r(4) * 0.6] as const; });

/** दिन भर की सीधी पट्टी, तारों वाले पन्ने के लिए */
const DayLine: React.FC<{ day: DayRing }> = ({ day }) => {
  const to = Math.max(day.set, ...day.bad.concat(day.good).filter((s) => s.start < day.set).map((s) => s.end));
  const x = (m: number) => Math.min(100, Math.max(0, ((m - day.rise) / (to - day.rise)) * 100));
  const bar = (list: DayRing['bad'], color: string) => list.filter((s) => s.end > day.rise && s.start < to).map((s) => <span key={s.start} className={cn('absolute top-[5px] h-1.5 rounded-sm', color)} style={{ left: `${x(s.start)}%`, width: `${x(s.end) - x(s.start)}%` }} />);
  return (
    <div aria-hidden="true" className="relative my-3 h-4">
      <span className="absolute inset-x-0 top-[5px] h-1.5 rounded-sm bg-white/15" />
      {bar(day.bad, 'bg-stop-lit')}{bar(day.good, 'bg-go-lit')}
      {day.now !== null && day.now >= day.rise && day.now <= to && <span className="absolute top-0 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-tint bg-text" style={{ left: `${x(day.now)}%` }} />}
    </div>
  );
};

/** src/themes की थीमों में सरल मोड का पहला पन्ना: ऊपर एक नज़र में जवाब, नीचे सब कुछ वही */
export const LookToday: React.FC<{ look: Look; now: Date; city: CityLocation; moonRashi: number | null; onCity: () => void; onSettings: () => void; onTime: () => void; onAsk: () => void; onSky: () => void; onOpenAdvanced: () => void }> = ({ look, now, city, moonRashi, onCity, onSettings, onTime, onAsk, onSky, onOpenAdvanced }) => {
  const { isEn, say, num } = useSay();
  const { profile } = useUserProfile();
  const dateKey = now.toDateString();
  const [choice, setChoice] = useState({ key: dateKey, offset: 0 });
  const offset = choice.key === dateKey ? choice.offset : 0;
  const date = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12), [dateKey, offset]); // eslint-disable-line react-hooks/exhaustive-deps
  const panchang = useMemo(() => calculateVedicPanchang(date, city), [date, city]);
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const minuteKey = Math.floor(now.getTime() / 60000);
  const live = useMemo(() => vedicDayAt(now, city), [minuteKey, city]); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = useMemo(() => nowAnswer(dayAnswer(live.panchang), live.minute), [live]);
  const moonAt = useMemo(() => daySkyKundali(date, city).planets.find((p) => p.key === 'moon')!.rashiIndex, [date, city]);
  const lines = useTodayLines(moonRashi, date, city);
  const civil = now.getHours() * 60 + now.getMinutes();
  const minute = offset === 0 ? civil : null;

  const part = (m: number) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]);
  const until = answer.until === null ? '' : num(clockWord(answer.until, isEn));
  const head =
    offset > 0
      ? day.best
        ? { state: 'day', color: 'text-go-lit', word: num(clock(day.best.start)), text: num(say(`${part(day.best.start)}, ${clock(day.best.end)} तक सबसे अच्छा समय`, `${part(day.best.start)}, best time until ${clock(day.best.end)}`)) }
        : { state: 'day', color: 'text-text', word: say('रुकिए', 'Wait'), text: say('इस दिन साफ़ अच्छा समय नहीं', 'No clear good time this day') }
      : answer.state === 'stop'
        ? { state: 'stop', color: 'text-stop-lit', word: say('रुकिए', 'Wait'), text: say(`नया काम ${until} के बाद`, `Start new work after ${until}`) }
        : answer.state === 'go'
          ? { state: 'go', color: 'text-go-lit', word: say('शुरू करें', 'Go ahead'), text: say(`अच्छा समय ${until} तक`, `A good time until ${until}`) }
          : { state: 'plain', color: 'text-text', word: say('सामान्य', 'Normal'), text: until ? say(`${until} तक कोई रोक नहीं`, `Nothing to avoid until ${until}`) : say('आगे कोई रोक नहीं', 'Nothing to avoid') };

  const good = (minute === null ? day.best : null) ?? day.good.find((s) => s.end > (minute ?? -1)) ?? null;
  const rahu = dayTimes(panchang).find((t) => t.id === 'rahu-kaal') ?? null;
  const ring: DayRing = { rise: panchang.sunriseMinutes, set: panchang.sunsetMinutes, bad: day.bad, good: day.good, now: minute };
  const rashi = (i: number) => (isEn ? RASHI_NAMES_EN[i] : RASHI_NAMES_HI[i]);
  const name = profile.isDefault ? '' : profile.name.trim().split(/\s+/)[0];
  const cityName = (isEn ? city.nameEn ?? city.nameHi : city.nameHi).split(' (')[0];
  const place = (
    <button type="button" onClick={onCity} className={cn('-my-1 flex min-h-[44px] max-w-full items-center rounded-lg text-left text-[0.9375rem] leading-snug text-dim underline decoration-line underline-offset-4', LOOK_RING)}><span className="truncate">{num(dayLabel(now, isEn))}, {cityName}</span></button>
  );
  const settings = <button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-sheet', LOOK_RING)}><UserRound className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" /></button>;
  const days = (
    <Segments
      label={say('दिन चुनें', 'Choose a day')}
      value={offset}
      onChange={(i) => { triggerHaptic('light'); setChoice({ key: dateKey, offset: i }); }}
      items={[0, 1, 2, 3, 4].map((i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); return { id: i, label: num(`${i === 0 ? say('आज', 'Today') : SHORT_DAY[d.getDay()][isEn ? 1 : 0]} ${d.getDate()}`) }; })}
    />
  );
  const when = offset === 0 ? num(clockWord(civil, isEn)) : num(dayLabel(date, isEn));
  const go = <BigButton onClick={onTime} className="min-h-[46px]">{say('अच्छा समय देखें', 'See good times')}</BigButton>;

  return (
    <div data-simple-today data-look-today={look.home} className="text-text">
      {look.home === 'stars' ? (
        <section data-now={head.state} className="relative px-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <svg viewBox="0 0 390 215" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-0 h-[215px] w-full" aria-hidden="true">
            <g fill="var(--app-sun)">{STARS.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} opacity={o} />)}{[[60, 62], [125, 36], [180, 80], [246, 50], [306, 92], [194, 142]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}</g>
            <path d="M60 62L125 36L180 80L246 50L306 92M180 80L194 142" fill="none" stroke="var(--app-sun)" strokeOpacity="0.45" />
          </svg>
          <div className="relative flex h-[72px] items-start justify-end">{settings}</div>
          <div className="relative pb-2">
            <p className="text-[0.9375rem] text-sun">{say(`चाँद ${rashi(moonAt)} राशि में`, `Moon in ${rashi(moonAt)}`)}</p>
            <h1 className="truncate text-[2rem] leading-[1.35]">{name ? say(`नमस्ते, ${name}`, `Hello, ${name}`) : say('नमस्ते', 'Hello')}</h1>
            {place}
          </div>
          <div className="relative flex flex-col gap-2.5">
            {days}
            <div className="rounded-2xl border border-line bg-tint p-3">
              <div className="flex items-baseline justify-between gap-3"><p className={cn('look-serif text-[1.75rem] leading-[1.35]', head.color)}>{head.word}</p><span className="shrink-0 text-[0.9375rem] text-dim">{when}</span></div>
              <p className="text-base leading-snug">{num(head.text)}</p>
              <DayLine day={ring} />
              {go}
            </div>
          </div>
        </section>
      ) : (
        <section data-now={head.state} className="px-3 pt-[calc(0.625rem+env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><h1 className="truncate text-xl font-semibold leading-snug">{name || say('आज', 'Today')}</h1>{place}</div>
            {settings}
          </div>
          <div className="mt-1">{days}</div>
          <ZodiacWheel className="mt-3 max-w-[340px]" fill={moonAt} mine={moonRashi} day={ring} label={say(`${head.word}, ${head.text}`, `${head.word}, ${head.text}`)}>
            <p className={cn('whitespace-nowrap font-semibold leading-tight', head.word.length > 7 ? 'text-[1.5rem]' : 'text-[2rem]', head.color)}>{head.word}</p>
            <p className="mt-0.5 max-w-[9.5rem] text-[0.9375rem] leading-snug">{num(head.text)}</p>
            <p className="mt-1 text-[0.875rem] leading-snug text-dim">{when}</p>
          </ZodiacWheel>
          <p className="pb-2.5 pt-2 text-center text-[0.9375rem] leading-snug text-dim">
            {offset === 0 ? say('चाँद आज', 'Moon today in') : say('चाँद उस दिन', 'Moon that day in')} <strong className="font-semibold text-sun">{rashi(moonAt)}</strong>{say(' में', '')}{moonRashi !== null && <>, {say('आपकी राशि', 'your sign')} <strong className="font-semibold text-text">{rashi(moonRashi)}</strong></>}
          </p>
          <div className="grid grid-cols-3 gap-2">
            <RingTile color="var(--color-go-lit)" span={good} big={good ? num(clock(good.start)) : '–'} name={say('अच्छा समय', 'Good time')} note={good ? part(good.start) : say('अब नहीं', 'None left')} onClick={onTime} />
            <RingTile color="var(--color-stop-lit)" span={rahu} big={rahu ? num(clock(rahu.start)) : '–'} name={say('राहुकाल', 'Rahu Kaal')} note={rahu ? (minute !== null && rahu.end <= minute ? say('बीत गया', 'over') : part(rahu.start)) : ''} onClick={onTime} />
            <RingTile color="var(--app-sun)" part={panchang.moonIllumination / 100} big={num(`${Math.round(panchang.moonIllumination)}%`)} name={say('चाँद', 'Moon')} note={panchang.moonPhaseAngle < 180 ? say('बढ़ता हुआ', 'waxing') : say('घटता हुआ', 'waning')} onClick={onSky} />
          </div>
          <div className="mt-2">{go}</div>
        </section>
      )}

      <div className="flex flex-col gap-2.5 px-3 pb-4 pt-3">
        <LookHeading hint={num(`${say('उदय', 'Rise')} ${clock(panchang.sunriseMinutes)}, ${say('अस्त', 'Set')} ${clock(panchang.sunsetMinutes)}`)}>{offset === 0 ? say('आज के मुहूर्त', 'Muhurat') : num(dayLabel(date, isEn))}</LookHeading>
        <DayTimes panchang={panchang} date={date} minute={minute} title="" onAll={onTime} />
        {lines && lines.good.length + lines.care.length > 0 && (
          <>
            <LookHeading>{offset === 0 ? say('आज का नतीजा', 'Your result today') : say('इस दिन का नतीजा', 'Your result this day')}</LookHeading>
            <div className="divide-y divide-line rounded-2xl border border-line bg-sheet">
              {([['good', lines.good, say('अच्छा', 'Good'), 'text-go-lit'], ['care', lines.care, say('संभलकर', 'Careful'), 'text-stop-lit']] as const).filter(([, l]) => l.length > 0).map(([id, list, title, color]) => (
                <div key={id} data-result={id} className="flex gap-3 px-3 py-2.5">
                  <h3 className={cn('w-[4.4rem] shrink-0 text-base font-semibold leading-snug', color)}>{title}</h3>
                  <div className="min-w-0 flex-1 text-base leading-snug">{list.map((l) => <p key={l.planet}>{isEn ? l.en : l.hi}</p>)}</div>
                </div>
              ))}
            </div>
          </>
        )}
        <button type="button" onClick={onAsk} className={cn('flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-sheet px-3 text-left text-base font-medium', LOOK_RING)}>
          <MessageCircleQuestion className="h-[22px] w-[22px] shrink-0 text-sun" strokeWidth={1.7} aria-hidden="true" /><span className="flex-1">{say('मन का सवाल पूछें', 'Ask what is on your mind')}</span><ChevronRight className="h-5 w-5 text-dim" aria-hidden="true" />
        </button>
        <SkyCard date={date} city={city} onOpen={onSky} />
        <DayCheckCard now={now} city={city} moonRashi={moonRashi} />
        <YearBanner now={now} />
        <PlusShelf ids={['work', 'family', 'alerts']} />
        <ReturningCards now={now} city={city} onOpenAdvanced={onOpenAdvanced} />
        <FestivalBlock date={date} city={city} />
        <p className="text-center text-[0.875rem] leading-snug text-dim">{say('यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है।', 'This is guidance based on traditional astrology.')}</p>
      </div>
    </div>
  );
};
