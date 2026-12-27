import React, { useMemo, useState } from 'react';
import { ChevronRight, MessageCircleQuestion, UserRound } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { daySkyKundali } from '../../lib/daySky';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { clock, clockWord, dayAnswer, dayTimes, vedicDayAt } from '../../lib/simpleDay';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { calculateVedicPanchang, type PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import type { Look } from '../../themes';
import { DayTimes } from '../app/DayTimes';
import { BigButton, useSay } from '../app/kit';
import { FestivalBlock } from '../gold/FestivalBlock';
import { DayCheckCard } from '../plus/DayCheckCard';
import { PlusShelf, YearBanner } from '../plus/PlusShelf';
import { ReturningCards, SHORT_DAY, dayLabel, useTodayLines } from '../simple/SimpleToday';
import { NoUser } from '../hub/NoUser';
import { DayHero, hasHero, useHead } from './DayHero';
import { Results, type ResultRow } from './groups';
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

/** src/themes की थीमों में पहला पन्ना: ऊपर एक नज़र में जवाब, नीचे सब कुछ वही */
export const LookToday: React.FC<{ look: Look; now: Date; city: CityLocation; moonRashi: number | null; onCity: () => void; onSettings: () => void; onTime: () => void; onAsk: () => void; onSky: () => void; onOpenAdvanced: () => void; more: (panchang: PanchangData, date: Date) => React.ReactNode; onBirth: () => void }> = ({ look, now, city, moonRashi, onCity, onSettings, onTime, onAsk, onSky, onOpenAdvanced, more, onBirth }) => {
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
  const moonAt = useMemo(() => daySkyKundali(date, city).planets.find((p) => p.key === 'moon')!.rashiIndex, [date, city]);
  const lines = useTodayLines(moonRashi, date, city);
  const civil = now.getHours() * 60 + now.getMinutes();
  const minute = offset === 0 ? civil : null;

  const part = (m: number) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]);
  // आधी रात के बाद भी वही पंचांग-दिन गिना जाए
  const head = useHead(offset === 0 ? live.panchang : panchang, offset === 0 ? live.minute : null);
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

  const rows: ResultRow[] = lines ? ([['good', lines.good, say('अच्छा', 'Good'), true], ['care', lines.care, say('संभलकर', 'Careful'), false]] as const).filter(([, l]) => l.length > 0).map(([id, l, title, ok]) => ({ id, title, good: ok, lines: l.map((x) => (isEn ? x.en : x.hi)) })) : [];
  const hero = hasHero(look);
  const story = look.home === 'story';
  /** इन पन्नों पर नतीजे और मुहूर्त ऊपर ही आ चुके होते हैं */
  const told = { results: story || look.home === 'chat' || look.home === 'news', times: look.home === 'board' || look.home === 'metro' };
  const bar = (
    <div className={cn('flex items-center gap-3', look.header === 'cells' ? 'border-b border-line pl-3' : look.header === 'line' ? 'border-b-[5px] border-sun px-3 pb-1.5' : look.header === 'paper' ? 'border-b-[3px] border-double border-sun px-3 pb-2' : 'px-3 pb-2')}>
      {look.header === 'center' && <span className="w-11 shrink-0" />}
      <div className={cn('min-w-0 flex-1', look.header === 'center' && 'flex flex-col items-center')}><h1 className={cn('max-w-full truncate font-semibold leading-snug', look.header === 'paper' ? 'text-[1.625rem] text-sun' : look.header === 'center' ? 'text-[1.375rem]' : 'text-xl')}>{look.header === 'paper' ? say('सूर्य पंचांग', 'Surya Panchang') : look.header === 'center' ? (name ? say(`नमस्ते ${name}`, `Hello ${name}`) : say('नमस्ते', 'Hello')) : name || say('आज', 'Today')}</h1>{!name && <NoUser onAdd={onBirth} className="!text-base !min-h-[32px]" />}{place}</div>
      {look.header === 'cells' ? <button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className={cn('flex w-14 shrink-0 items-center justify-center self-stretch border-l border-line', LOOK_RING)}><UserRound className="h-6 w-6" strokeWidth={1.7} aria-hidden="true" /></button> : settings}
    </div>
  );
  const heroPart = hero && (
    <DayHero look={look} panchang={panchang} date={date} minute={minute} head={head} when={when} results={rows} onTime={onTime} onSky={onSky}
      top={<div className="mb-2 flex items-center gap-3 [--color-dim:currentColor] [--color-line:currentColor]"><div className="min-w-0 flex-1">{name ? <p className="truncate text-xl font-bold leading-snug">{say(`${name} का आज`, `${name}'s today`)}</p> : <NoUser onAdd={onBirth} />}{place}</div><button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/30', LOOK_RING)}><UserRound className="h-6 w-6" aria-hidden="true" /></button></div>}
      days={<div className="text-text">{days}</div>}
    />
  );

  return (
    <div data-simple-today data-look-today={look.home} className="text-text">
      {hero ? (
        <section data-now={head.state}>
          {!story && look.header !== 'bottom' && <div className="pt-[calc(0.625rem+env(safe-area-inset-top))]">{bar}</div>}
          {!story && <div className={cn(look.box === 'cell' ? '' : 'px-3 py-2')}>{days}</div>}
          {heroPart}
          {look.header === 'bottom' && <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[640px] border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] pt-2 md:static md:border-t-0 md:bg-transparent">{bar}</div>}
        </section>
      ) : look.home === 'stars' ? (
        <section data-now={head.state} className="relative px-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <svg viewBox="0 0 390 215" preserveAspectRatio="xMidYMin slice" className="pointer-events-none absolute inset-x-0 top-0 h-[215px] w-full" aria-hidden="true">
            <g fill="var(--app-sun)">{STARS.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} opacity={o} />)}{[[60, 62], [125, 36], [180, 80], [246, 50], [306, 92], [194, 142]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}</g>
            <path d="M60 62L125 36L180 80L246 50L306 92M180 80L194 142" fill="none" stroke="var(--app-sun)" strokeOpacity="0.45" />
          </svg>
          <div className="relative flex h-[72px] items-start justify-end">{settings}</div>
          <div className="relative pb-2">
            <p className="text-[0.9375rem] text-sun">{say(`चाँद ${rashi(moonAt)} राशि में`, `Moon in ${rashi(moonAt)}`)}</p>
            <h1 className="truncate text-[2rem] leading-[1.35]">{name ? say(`नमस्ते, ${name}`, `Hello, ${name}`) : say('नमस्ते', 'Hello')}</h1>
            {!name && <NoUser onAdd={onBirth} />}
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
            <div className="min-w-0">{name ? <h1 className="truncate text-xl font-semibold leading-snug">{name}</h1> : <NoUser onAdd={onBirth} />}{place}</div>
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

      <div data-stack className="flex flex-col gap-2.5 px-3 pb-4 pt-3">
        {told.times ? <BigButton look="soft" onClick={onTime}>{say('अच्छा समय और बाकी सब देखें', 'See good times and the rest')}</BigButton> : (
          <>
            <LookHeading hint={num(`${say('उदय', 'Rise')} ${clock(panchang.sunriseMinutes)}, ${say('अस्त', 'Set')} ${clock(panchang.sunsetMinutes)}`)}>{offset === 0 ? say('आज के मुहूर्त', 'Muhurat') : num(dayLabel(date, isEn))}</LookHeading>
            <DayTimes panchang={panchang} date={date} minute={minute} title="" onAll={onTime} />
          </>
        )}
        {rows.length > 0 && !told.results && (
          <>
            <LookHeading>{offset === 0 ? say('आज का नतीजा', 'Your result today') : say('इस दिन का नतीजा', 'Your result this day')}</LookHeading>
            <Results look={look} rows={rows} />
          </>
        )}
        {more(panchang, date)}
        <button type="button" onClick={onAsk} data-ask className={cn('flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-sheet px-3 text-left text-base font-medium', LOOK_RING)}>
          <MessageCircleQuestion className="h-[22px] w-[22px] shrink-0 text-sun" strokeWidth={1.7} aria-hidden="true" /><span className="flex-1">{say('मन का सवाल पूछें', 'Ask what is on your mind')}</span><ChevronRight className="h-5 w-5 text-dim" aria-hidden="true" />
        </button>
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
