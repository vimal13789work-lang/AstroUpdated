/** पहले पन्ने का सबसे ऊपर वाला हिस्सा: वही गिनती, पाँच रूप। सरल और प्रो, दोनों में यही। */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { PLANET_NAMES_EN } from '../../lib/jyotishCore';
import { clock, clockWord, dayAnswer, dayTimes, nowAnswer, type Span } from '../../lib/simpleDay';
import type { PanchangData } from '../../lib/vedicPanchang';
import { cn } from '../../lib/utils';
import type { Look } from '../../themes';
import { useSay } from '../app/kit';
import { CELLS, type ResultRow } from './groups';
import { LOOK_RING, RingTile } from './parts';
import { Board, Chat, Mosaic, Ticket, Window } from './heroes';
import { Deck, Forecast, Lotus, Metro, News, Player, Score, Type, Watch, Wave } from './heroesTen';

export interface Head { state: string; color: string; word: string; text: string }
/** चक्र और तारों वाला पन्ना LookToday में है, बाकी सब यहाँ */
export const hasHero = (look: Look | null): boolean => look !== null && look.home !== 'wheel' && look.home !== 'stars';

/** अभी (या उस दिन) का सीधा जवाब */
export function useHead(panchang: PanchangData, minute: number | null): Head {
  const { isEn, say, num } = useSay();
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const part = (m: number) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]);
  if (minute === null)
    return day.best
      ? { state: 'day', color: 'text-go-lit', word: num(clock(day.best.start)), text: num(say(`${part(day.best.start)}, ${clock(day.best.end)} तक सबसे अच्छा समय`, `${part(day.best.start)}, best time until ${clock(day.best.end)}`)) }
      : { state: 'day', color: 'text-text', word: say('रुकिए', 'Wait'), text: say('इस दिन साफ़ अच्छा समय नहीं', 'No clear good time this day') };
  const now = nowAnswer(day, minute);
  const until = now.until === null ? '' : num(clockWord(now.until, isEn));
  if (now.state === 'stop') return { state: 'stop', color: 'text-stop-lit', word: say('रुकिए', 'Wait'), text: say(`नया काम ${until} के बाद`, `Start new work after ${until}`) };
  if (now.state === 'go') return { state: 'go', color: 'text-go-lit', word: say('शुरू करें', 'Go ahead'), text: say(`अच्छा समय ${until} तक`, `A good time until ${until}`) };
  return { state: 'plain', color: 'text-text', word: say('सामान्य', 'Normal'), text: until ? say(`${until} तक कोई रोक नहीं`, `Nothing to avoid until ${until}`) : say('आगे कोई रोक नहीं', 'Nothing to avoid') };
}

interface HeroProps {
  look: Look;
  panchang: PanchangData;
  date: Date;
  /** आज का मिनट; और किसी दिन के लिए null */
  minute: number | null;
  head: Head;
  /** "दोपहर 12:00" या तारीख */
  when: string;
  results: ResultRow[];
  onTime: () => void;
  onSky: () => void;
  /** कहानी में पहले पत्ते का सिरा और दिन की पट्टी */
  top?: React.ReactNode;
  days?: React.ReactNode;
}

const at = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; };
const arc = (r: number, a: number, b: number) => `M${at(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(r, Math.max(a + 0.5, b))}`;
const dial = (m: number) => Math.min(1439, Math.max(0, m)) / 4 + 180;

export const DayHero: React.FC<HeroProps> = (p) => {
  const { isEn, say, num } = useSay();
  const { panchang, minute, look } = p;
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const times = useMemo(() => dayTimes(panchang), [panchang]);
  const part = (m: number) => (isEn ? clockWord(m, true).slice(-2) : clockWord(m, false).split(' ')[0]);
  const good = (minute === null ? day.best : null) ?? day.good.find((s) => s.end > (minute ?? -1)) ?? null;
  const rahu = times.find((t) => t.id === 'rahu-kaal') ?? null;
  // सूर्यास्त के बाद रात की होरा
  const night = minute !== null && minute >= panchang.sunsetMinutes;
  const horas = (night ? panchang.nightHoras : panchang.dayHoras).map((h) => ({ name: isEn ? PLANET_NAMES_EN[h.planetKey as keyof typeof PLANET_NAMES_EN] ?? h.nameHi : h.nameHi.replace(/ होरा$/, ''), start: h.startMinutes, end: h.endMinutes, on: minute !== null && h.startMinutes <= minute && h.endMinutes > minute }));
  const hora = horas.find((h) => h.on) ?? null;
  const limb = (key: string) => panchang.limbs.find((l) => l.key === key);
  const till = (m?: number | null) => (m ? num(say(`${clockWord(m, false)} तक`, `until ${clockWord(m, true)}`)) : '');
  const moon = Math.round(panchang.moonIllumination);
  const props = { ...p, day, good, rahu, horas, hora, night, limb, till, moon, part, times };
  const Home = HOMES[look.home as keyof typeof HOMES];
  return <Home {...props} />;
};

export type Inner = HeroProps & {
  day: ReturnType<typeof dayAnswer>;
  good: Span | null;
  rahu: Span | null;
  horas: { name: string; start: number; end: number; on: boolean }[];
  hora: { name: string; start: number; end: number } | null;
  night: boolean;
  limb: (key: string) => PanchangData['limbs'][number] | undefined;
  till: (m?: number | null) => string;
  moon: number;
  part: (m: number) => string;
  times: ReturnType<typeof dayTimes>;
};

/* ---------------- डिब्बा: सटे खाने, 12 होरा ---------------- */
const Boxes: React.FC<Inner> = ({ head, when, good, rahu, horas, night, limb, till, onTime }) => {
  const { say, num } = useSay();
  const big = (k: string, s: Span | null, color: string) => (
    <button type="button" onClick={onTime} className={cn('col-span-2 px-3 py-2 text-left', LOOK_RING)}><span className="block text-[0.9375rem] text-dim">{k}</span><strong className={cn('block text-[2rem] font-semibold leading-tight', color)}>{s ? num(clock(s.start)) : '–'}</strong><span className="block text-[0.9375rem]">{s ? num(say(`${clock(s.end)} तक`, `until ${clock(s.end)}`)) : say('अब नहीं', 'none left')}</span></button>
  );
  return (
    <div data-hero="boxes" className={cn(CELLS, 'grid-cols-4 text-text')}>
      <div className="col-span-4 px-3 pb-3 pt-2.5"><div className="flex justify-between text-[0.9375rem] text-dim"><span>{when}</span><span>{night ? say('रात की होरा नीचे', 'Night hours below') : say('दिन की होरा नीचे', 'Day hours below')}</span></div><p className={cn('text-[clamp(2.5rem,13vw,3.5rem)] font-bold leading-tight', head.color)}>{head.word}</p><p className="text-lg leading-snug">{num(head.text)}</p></div>
      {big(say('अच्छा समय', 'Good time'), good, 'text-go-lit')}{big(say('राहुकाल', 'Rahu Kaal'), rahu, 'text-stop-lit')}
      {horas.map((h) => <div key={h.start} className={cn('min-w-0 px-2 py-1.5 leading-tight', h.on && 'bg-solid text-solid-fg')}><strong className="block truncate text-[min(0.9375rem,3.7vw)] font-semibold">{h.name}</strong><span className={cn('text-[0.875rem]', !h.on && 'text-dim')}>{num(clock(h.start))}</span></div>)}
      {(['tithi', 'nakshatra'] as const).map((k) => <div key={k} className="col-span-2 px-3 py-2"><span className="block text-[0.9375rem] text-dim">{k === 'tithi' ? say('तिथि', 'Tithi') : say('नक्षत्र', 'Nakshatra')}</span><strong className="block text-lg font-semibold leading-snug">{limb(k)?.nameHi}</strong><span className="text-[0.875rem] text-dim">{till(limb(k)?.endTimeMinutes)}</span></div>)}
    </div>
  );
};

/* ---------------- गोला ---------------- */
const Orb: React.FC<Inner> = ({ head, when, day, good, rahu, hora, moon, minute, part, onTime, onSky, panchang }) => {
  const { say, num } = useSay();
  const spans = (list: readonly Span[], color: string) => list.filter((s) => s.start < 1440 && s.end > 0).map((s) => <path key={s.start} d={arc(88, dial(s.start) + 2.5, dial(s.end) - 2.5)} stroke={color} />);
  return (
    <div data-hero="orb" className="px-3 text-text">
      <button type="button" onClick={onTime} aria-label={`${head.word}, ${head.text}`} className={cn('relative mx-auto mt-2 block aspect-square w-full max-w-[300px] rounded-full', LOOK_RING)}>
        <svg viewBox="-100 -100 200 200" className="block h-full w-full" fill="none" aria-hidden="true">
          <circle r="98" fill="var(--app-card)" /><circle r="88" stroke="var(--app-tint)" strokeWidth="13" />
          <g strokeWidth="13" strokeLinecap="round">{spans(day.bad, 'var(--color-stop-lit)')}{spans(day.good, 'var(--color-go-lit)')}</g>
          {minute !== null && <circle r="10" transform={`translate(${at(88, dial(minute))})`} fill="var(--app-text)" stroke="var(--app-card)" strokeWidth="3" />}
        </svg>
        <span className="absolute inset-[17%] flex flex-col items-center justify-center text-center"><strong className={cn('whitespace-nowrap font-semibold leading-tight', head.word.length > 7 ? 'text-[1.875rem]' : 'text-[2.625rem]', head.color)}>{head.word}</strong><span className="text-base leading-snug">{num(head.text)}</span><span className="mt-1 text-[0.875rem] text-dim">{when}</span></span>
      </button>
      <div className="mt-3 grid grid-cols-4 gap-1 [&>button]:border-0 [&>button]:bg-transparent [&>button]:px-0">
        <RingTile color="var(--color-go-lit)" span={good} big={good ? num(clock(good.start)) : '–'} name={say('अच्छा समय', 'Good time')} note={good ? part(good.start) : say('अब नहीं', 'None left')} onClick={onTime} />
        <RingTile color="var(--color-stop-lit)" span={rahu} big={rahu ? num(clock(rahu.start)) : '–'} name={say('राहुकाल', 'Rahu Kaal')} note={rahu ? part(rahu.start) : ''} onClick={onTime} />
        <RingTile color="var(--app-sun)" span={hora} big={hora ? num(clock(hora.end)) : '–'} name={say('होरा', 'Hora')} note={hora ? hora.name : say('उस दिन', 'that day')} onClick={onTime} />
        <RingTile color="var(--app-sun)" part={moon / 100} big={num(`${moon}%`)} name={say('चाँद', 'Moon')} note={panchang.moonPhaseAngle < 180 ? say('बढ़ता', 'waxing') : say('घटता', 'waning')} onClick={onSky} />
      </div>
    </div>
  );
};

/* ---------------- समय रेखा ---------------- */
const Line: React.FC<Inner> = ({ head, when, day, horas, night, minute, panchang, times, onTime }) => {
  const { isEn, say, num } = useSay();
  const from = horas[0]?.start ?? panchang.sunriseMinutes;
  const to = Math.max(horas.at(-1)?.end ?? panchang.sunsetMinutes, ...(night ? [] : day.good.concat(day.bad).filter((s) => s.start < panchang.sunsetMinutes + 30).map((s) => s.end)));
  const k = 620 / (to - from);
  const y = (m: number) => (m - from) * k;
  const names = (s: Span, bad: boolean) => {
    const list = bad
      ? panchang.ashubhKaals.filter((x) => x.quality !== 'samanya' && x.startMinutes < s.end && x.endMinutes > s.start).map((x) => (isEn ? times.find((t) => t.start === x.startMinutes)?.en ?? '' : x.nameHi.replace(/ \(.*\)/, '').replace(/ काल$/, '')))
      : times.filter((t) => t.kind === 'good' && t.start < s.end && t.end > s.start).map((t) => (isEn ? t.en : t.hi));
    return [...new Set(list.filter(Boolean))].slice(0, 3).join(', ');
  };
  const spans = [...day.bad.map((s) => ({ ...s, bad: true })), ...day.good.map((s) => ({ ...s, bad: false }))].filter((s) => s.end > from && s.start < to);
  return (
    <div data-hero="line" className="px-3 text-text">
      <p className="flex items-baseline justify-between gap-3 pb-2 pt-1"><span className="min-w-0 text-lg leading-snug"><strong className={cn('font-semibold', head.color)}>{head.word}.</strong> {num(head.text)}</span><span className="shrink-0 text-[0.9375rem] text-dim">{when}</span></p>
      <div className="relative" style={{ height: 640 }}>
        <span aria-hidden="true" className="absolute left-[86px] top-1.5 w-0.5 bg-line" style={{ height: 620 }} />
        {horas.map((h) => <div key={h.start} className="absolute left-0 w-20 leading-tight" style={{ top: y(h.start) }}><span className="block text-[0.8125rem] text-dim">{num(clock(h.start))}</span><span className={cn('block text-[0.875rem]', h.on && 'font-semibold text-sun')}>{h.name}</span><i aria-hidden="true" className={cn('absolute left-[82px] top-1 h-2.5 w-2.5 rounded-full border-2 bg-page', h.on ? 'border-sun' : 'border-line')} /></div>)}
        {spans.map((s) => { const [a, b] = [Math.max(from, s.start), Math.min(to, s.end)]; const h = Math.max(30, (b - a) * k - 3); const word = s.bad ? say('नया काम न करें', 'No new work') : say('नया काम करें', 'Start new work'); return (
          <button key={`${s.bad}${s.start}`} type="button" onClick={onTime} className={cn('absolute left-[104px] right-0 flex flex-col justify-start overflow-hidden rounded-r-md border-l-4 px-2.5 text-left leading-snug', LOOK_RING, s.bad ? 'border-stop-lit bg-[color-mix(in_srgb,var(--color-stop-lit)_16%,var(--app-page))]' : 'border-go-lit bg-[color-mix(in_srgb,var(--color-go-lit)_18%,var(--app-page))]')} style={{ top: y(a) + 6, height: h }}>
            {h < 48 ? <span className="flex h-full items-center text-[0.9375rem]"><strong className="font-semibold">{word}</strong>, {num(`${clock(s.start)} ${say('से', 'to')} ${clock(s.end)}`)}</span> : <span className="block py-1.5"><strong className="block font-semibold">{word}</strong><span className="block text-[0.9375rem]">{num(`${clock(s.start)} ${say('से', 'to')} ${clock(s.end)}`)}</span><span className="block text-[0.875rem] text-dim">{names(s, s.bad)}</span></span>}
          </button>
        ); })}
        {minute !== null && minute >= from && minute <= to && <div aria-hidden="true" className="pointer-events-none absolute left-[78px] right-0 h-0.5 bg-[linear-gradient(90deg,var(--app-text)_30px,color-mix(in_srgb,var(--app-text)_35%,transparent)_30px)]" style={{ top: y(minute) + 6 }}><span className="absolute -top-3 right-0 rounded bg-text px-2 py-0.5 text-[0.8125rem] font-semibold leading-tight text-page">{say('अभी', 'Now')} {num(clock(minute))}</span></div>}
      </div>
    </div>
  );
};

/* ---------------- पत्रा ---------------- */
const Leaf: React.FC<Inner> = ({ head, date, limb, till, moon, panchang, onTime }) => {
  const { isEn, say, num } = useSay();
  const word = (o: Intl.DateTimeFormatOptions) => date.toLocaleDateString(isEn ? 'en-IN' : 'hi-IN', o);
  const cell = 'border border-line px-2 py-1.5';
  return (
    <div data-hero="leaf" className="px-3 text-text">
      <div className="grid grid-cols-[34%_1fr] border-2 border-sun">
        <div className="bg-solid py-2 text-center text-solid-fg"><p className="text-base leading-tight">{word({ month: 'long' })}</p><p className="look-serif text-[clamp(3.5rem,18vw,4.75rem)] leading-[1.08]">{num(date.getDate())}</p><p className="text-lg leading-tight">{word({ weekday: 'long' })}</p></div>
        <div className="look-serif px-3 py-2"><p className="text-[1.375rem] leading-snug">{limb('tithi')?.nameHi}</p><p className="text-base text-dim">{till(limb('tithi')?.endTimeMinutes)}</p><p className="mt-1 text-lg leading-snug">{limb('nakshatra')?.nameHi} {say('नक्षत्र', 'nakshatra')}</p><p className="text-base text-dim">{till(limb('nakshatra')?.endTimeMinutes)}</p></div>
      </div>
      <button type="button" onClick={onTime} className={cn('block w-full border border-t-0 border-line bg-tint px-3 py-2 text-left text-lg leading-snug', LOOK_RING)}><strong className={cn('font-semibold', head.color)}>{head.word}{say('।', '.')}</strong> {num(head.text)}</button>
      <table className="mt-2.5 w-full table-fixed border-collapse text-center text-base"><thead><tr className="bg-tint">{[say('उदय', 'Rise'), say('अस्त', 'Set'), say('चाँद उदय', 'Moonrise'), say('कला', 'Moon')].map((x) => <th key={x} scope="col" className={cn(cell, 'text-[0.9375rem] font-semibold')}>{x}</th>)}</tr></thead><tbody><tr><td className={cell}>{num(clock(panchang.sunriseMinutes))}</td><td className={cell}>{num(clock(panchang.sunsetMinutes))}</td><td className={cell}>{panchang.moonriseMinutes ? num(clock(panchang.moonriseMinutes)) : '–'}</td><td className={cell}>{num(`${moon}%`)}</td></tr></tbody></table>
    </div>
  );
};

/* ---------------- कहानी ---------------- */
const Story: React.FC<Inner> = ({ head, when, day, good, hora, horas, limb, till, moon, panchang, minute, results, top, days, part, onTime }) => {
  const { say, num } = useSay();
  const root = useRef<HTMLDivElement>(null);
  const [here, setHere] = useState(0);
  const cards: { id: string; next: string; body: React.ReactNode }[] = [];
  const [from, to] = [panchang.sunriseMinutes, Math.max(panchang.sunsetMinutes, ...day.bad.concat(day.good).filter((s) => s.start < panchang.sunsetMinutes).map((s) => s.end))];
  const a = (m: number) => ((Math.min(to, Math.max(from, m)) - from) / (to - from)) * 180 - 90;
  const H = 'text-[clamp(2.75rem,15vw,4rem)] font-extrabold leading-[1.15]';
  cards.push({
    id: 'now', next: '',
    body: (
      <>
        <div><p className="text-lg font-semibold">{when}</p><p className={cn('font-extrabold leading-[1.12]', head.word.length > 7 ? 'text-[clamp(2.75rem,14vw,4rem)]' : 'text-[clamp(4rem,24vw,6.25rem)]')}>{head.word}</p><p className="max-w-[20rem] text-[1.625rem] font-semibold leading-snug">{num(head.text)}</p></div>
        <button type="button" onClick={onTime} aria-label={say('अच्छा समय देखें', 'See good times')} className={cn('w-full rounded-2xl', LOOK_RING)}>
          <svg viewBox="-180 -178 360 190" className="mx-auto block w-full max-w-[380px]" fill="none" aria-hidden="true"><path d={arc(150, -90, 90)} stroke="currentColor" strokeOpacity="0.2" strokeWidth="26" />{day.bad.filter((s) => s.end > from && s.start < to).map((s) => <path key={s.start} d={arc(150, a(s.start), a(s.end))} stroke="#8E1420" strokeWidth="26" />)}{day.good.filter((s) => s.end > from && s.start < to).map((s) => <path key={s.start} d={arc(150, a(s.start), a(s.end))} stroke="#0C5A3A" strokeWidth="26" />)}{minute !== null && minute >= from && minute <= to && <circle r="19" transform={`translate(${at(150, a(minute))})`} fill="#FFF8E8" stroke="currentColor" strokeWidth="4" />}<text y="-48" textAnchor="middle" fontSize="17" fill="currentColor">{good ? say('अच्छा समय', 'Good time') : say('अच्छा समय', 'Good time')}</text><text y="-10" textAnchor="middle" fontSize="36" fontWeight="700" fill="currentColor">{good ? num(clock(good.start)) : say('अब नहीं', 'none left')}</text></svg>
        </button>
      </>
    ),
  });
  for (const r of results) cards.push({ id: r.id, next: r.title, body: <div><p className="text-lg font-semibold">{say('आज का नतीजा', 'Your result today')}</p><p className={H}>{r.title}</p><div className="mt-3 flex flex-col gap-3 text-[1.625rem] font-medium leading-snug">{r.lines.map((l) => <p key={l}>{l}</p>)}</div></div> });
  const waning = panchang.moonPhaseAngle >= 180;
  const bulge = 118 * Math.cos((panchang.moonPhaseAngle * Math.PI) / 180);
  cards.push({
    id: 'tithi', next: say('तिथि और चाँद', 'Tithi and Moon'),
    body: (
      <>
        <svg viewBox="-125 -125 250 250" className="mx-auto block w-[min(62vw,250px)]" aria-hidden="true"><circle r="118" fill="#000" fillOpacity="0.28" /><g transform={waning ? 'scale(-1 1)' : undefined}><path d={`M0 -118A118 118 0 0 1 0 118A${Math.abs(bulge).toFixed(1)} 118 0 0 ${bulge > 0 ? 0 : 1} 0 -118Z`} fill="#FFF6DE" /></g></svg>
        <div><p className="text-lg font-semibold">{say('आज की तिथि', "Today's tithi")}</p><p className={H}>{limb('tithi')?.nameHi}</p><p className="text-2xl leading-snug">{till(limb('tithi')?.endTimeMinutes)}</p><p className="mt-2 text-lg leading-snug">{num(say(`चाँद ${moon}% उजला, नक्षत्र ${limb('nakshatra')?.nameHi}`, `Moon ${moon}% lit, nakshatra ${limb('nakshatra')?.nameHi}`))}</p></div>
      </>
    ),
  });
  if (hora) {
    const next = horas[horas.findIndex((h) => h.start === hora.start) + 1];
    cards.push({ id: 'hora', next: say('अभी की होरा', 'The hour now'), body: <div><p className="text-lg font-semibold">{say('अभी की होरा', 'The hour now')}</p><p className={H}>{hora.name}</p><p className="text-2xl leading-snug">{till(hora.end)}</p>{next && <p className="mt-3 text-xl leading-snug">{num(say(`फिर ${next.name}, ${part(next.start)} ${clock(next.start)} से`, `then ${next.name}, from ${clock(next.start)}`))}</p>}</div> });
  }
  const count = cards.length;
  useEffect(() => {
    const box = root.current;
    if (!box) return;
    // हर पत्ता अपनी जगह रुके, पर बाकी पन्ना खुला रहे
    const css = document.documentElement.style;
    css.scrollSnapType = 'y proximity';
    // ऊपर पट्टी टिकी हो तो पत्ता उसके नीचे रुके
    css.scrollPaddingTop = `${top ? 0 : Math.round(document.querySelector('header')?.getBoundingClientRect().height ?? 0)}px`;
    const watch = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) setHere(Number((e.target as HTMLElement).dataset.n)); }, { threshold: 0.55 });
    box.querySelectorAll('[data-n]').forEach((el) => watch.observe(el));
    return () => { watch.disconnect(); css.scrollSnapType = ''; css.scrollPaddingTop = ''; };
  }, [count, !top]);
  return (
    <div ref={root} data-hero="story" className="relative">
      {cards.map((c, i) => {
        const n = (i % 5) + 1;
        return (
          <section key={c.id} data-n={i} style={{ backgroundColor: `var(--story-${n})`, color: `var(--story-${n}-fg)` }} className={cn('flex snap-start flex-col px-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))]', top ? 'min-h-[100dvh]' : 'min-h-[86dvh]')}>
            <div aria-hidden="true" className="mb-3 flex gap-1">{cards.map((x, j) => <i key={x.id} className="h-1 flex-1 rounded-full bg-current" style={{ opacity: j <= i ? 1 : 0.28 }} />)}</div>
            {i === 0 && top}
            <div className="flex flex-1 flex-col justify-evenly gap-4">{c.body}</div>
            {i === 0 && days}
            {i < count - 1 && here === i && <p aria-hidden="true" className="mt-3 self-end text-right text-base font-semibold"><ChevronUp className="ml-auto h-6 w-6" />{cards[i + 1].next}</p>}
          </section>
        );
      })}
    </div>
  );
};

/** रूप का नाम और उसका कोड; नई थीम का नया पहला पन्ना यहीं जुड़ता है */
const HOMES: Record<Exclude<Look['home'], 'wheel' | 'stars'>, React.FC<Inner>> = { boxes: Boxes, orb: Orb, line: Line, leaf: Leaf, story: Story, ticket: Ticket, board: Board, mosaic: Mosaic, chat: Chat, window: Window, wave: Wave, watch: Watch, news: News, metro: Metro, deck: Deck, type: Type, score: Score, lotus: Lotus, forecast: Forecast, player: Player };
