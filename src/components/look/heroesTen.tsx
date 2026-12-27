/** पहले पन्ने के दस और रूप: लहर, घड़ी, अख़बार, मेट्रो, गड्डी, अक्षर, स्कोर, कमल, मौसम, प्लेयर। गिनती DayHero से, यहाँ सिर्फ़ दिखाना। */
import React, { useEffect, useMemo, useState } from 'react';
import { MoonStar, SkipBack, SkipForward, Sun } from 'lucide-react';
import { clock, clockWord, dayAnswer, isMainTime, lengthWord, nowAnswer, type DayTime, type Span } from '../../lib/simpleDay';
import { calculateVedicPanchang, type PanchangData } from '../../lib/vedicPanchang';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import { SHORT_DAY } from '../simple/SimpleToday';
import type { Inner } from './DayHero';
import { Moon } from './heroes';
import { LOOK_RING } from './parts';

type State = 'go' | 'stop' | 'plain';
type Day = Inner['day'];
const FILL: Record<State, string> = { go: 'var(--color-go-lit)', stop: 'var(--color-stop-lit)', plain: 'var(--app-line)' };
const INK: Record<State, string> = { go: 'text-go-lit', stop: 'text-stop-lit', plain: 'text-text' };
/** उस मिनट का हाल */
const stateAt = (day: Day, m: number): State => nowAnswer(day, m).state;
const over = (a: Span, b: Span) => Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
/** पूरे हिस्से का हाल: आधे से ज़्यादा रोक हो तो रोक */
const stateOf = (day: Day, s: Span): State => {
  const [bad, good] = [day.bad, day.good].map((list) => list.reduce((n, x) => n + over(x, s), 0) / Math.max(1, s.end - s.start));
  return bad >= 0.5 ? 'stop' : good >= 0.3 ? 'go' : 'plain';
};
const kindOf = (t: DayTime): State => (t.kind === 'avoid' ? 'stop' : t.kind === 'good' && t.clean.length > 0 ? 'go' : 'plain');
const sum = (list: readonly Span[]) => list.reduce((n, s) => n + s.end - s.start, 0);
const at = (r: number, deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [r * Math.sin(a), -r * Math.cos(a)]; };
const xy = (r: number, deg: number) => at(r, deg).map((v) => v.toFixed(2)).join(' ');
const arc = (r: number, a: number, b: number) => `M${xy(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${xy(r, Math.max(a + 0.5, b))}`;

function useWords() {
  const { isEn, say, num } = useSay();
  return {
    isEn, say, num,
    range: (s: Span) => num(`${clock(s.start)} ${say('से', 'to')} ${clock(s.end)}`),
    name: (t: DayTime) => (isEn ? t.en : t.hi),
    long: (n: number) => num(lengthWord(n, isEn)),
    word: (s: State) => (s === 'go' ? say('अच्छा', 'Good') : s === 'stop' ? say('टालें', 'Avoid') : say('सामान्य', 'Neutral')),
  };
}
/** अभी चल रहा कोई नाम वाला मुहूर्त */
const running = (times: DayTime[], m: number) => times.filter(isMainTime).find((t) => t.start <= m && t.end > m) ?? null;

/* ---------------- लहर ---------------- */
export const Wave: React.FC<Inner> = ({ head, when, day, minute, panchang, times, good, onTime }) => {
  const { isEn, say, num, name, word } = useWords();
  const [from, to] = [Math.floor((panchang.sunriseMinutes - 45) / 15) * 15, Math.ceil(Math.max(panchang.sunsetMinutes + 90, ...day.bad.concat(day.good).filter((s) => s.start < panchang.sunsetMinutes).map((s) => s.end + 30)) / 15) * 15];
  const home = Math.min(to, Math.max(from, minute ?? good?.start ?? from));
  const [touched, setTouched] = useState<{ key: string; m: number } | null>(null);
  const key = panchang.dateStrHi;
  const picked = touched?.key === key ? touched.m : null;
  const m = picked ?? home;
  const X = (v: number) => ((v - from) / (to - from)) * 360;
  // आसपास के एक घंटे का औसत, बीच का वज़न ज़्यादा: सीढ़ी की जगह बहती लहर
  const level = useMemo(() => {
    const raw = (v: number) => { const s = stateAt(day, v); return s === 'go' ? 1 : s === 'stop' ? -1 : 0; };
    return (v: number) => { let n = 0; let w = 0; for (let k = -30; k <= 30; k += 5) { const q = 1 + Math.cos((k / 35) * Math.PI); n += raw(v + k) * q; w += q; } return n / w; };
  }, [day]);
  const Y = (v: number) => 92 - level(v) * 58;
  const line = useMemo(() => { let d = ''; for (let v = from; v <= to; v += 5) d += `${d ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(v).toFixed(1)}`; return d; }, [level, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = stateAt(day, m);
  const now = running(times, m);
  const hours: number[] = [];
  for (let h = Math.ceil(from / 180) * 180; h <= to; h += 180) hours.push(h);
  return (
    <div data-hero="wave" className="text-text">
      <div className="px-4">
        {picked === null
          ? <><p className={cn('text-[clamp(2.75rem,14vw,3.75rem)] font-bold leading-[1.1]', head.color)}>{head.word}</p><p className="text-lg leading-snug">{num(head.text)}</p></>
          : <><p className={cn('text-[clamp(2.75rem,14vw,3.75rem)] font-bold leading-[1.1]', INK[st])}>{word(st)}</p><p className="text-lg leading-snug">{num(clockWord(m, isEn))}{now ? `, ${name(now)}` : ''}</p></>}
      </div>
      <p aria-hidden="true" className="mt-1 flex gap-4 px-4 text-[0.9375rem] font-semibold"><span className="text-go-lit">↑ {say('अच्छा', 'good')}</span><span className="text-stop-lit">↓ {say('टालें', 'avoid')}</span></p>
      <div data-no-swipe className="relative -mt-1">
        <svg viewBox="0 0 360 184" className="block w-full" aria-hidden="true">
          <defs><clipPath id="wv-up"><rect width="360" height="92" /></clipPath><clipPath id="wv-dn"><rect y="92" width="360" height="92" /></clipPath></defs>
          <path d={`${line}L360 92L0 92Z`} fill="var(--color-go-lit)" fillOpacity="0.85" clipPath="url(#wv-up)" />
          <path d={`${line}L360 92L0 92Z`} fill="var(--color-stop-lit)" fillOpacity="0.85" clipPath="url(#wv-dn)" />
          <path d="M0 92H360" stroke="var(--app-text)" strokeOpacity="0.35" />
          <path d={line} fill="none" stroke="var(--app-text)" strokeWidth="2" strokeLinejoin="round" />
          {(picked !== null || minute === null || (minute >= from && minute <= to)) && <><path d={`M${X(m)} 14V170`} stroke="var(--app-text)" strokeWidth="1.5" /><circle cx={X(m)} cy={Y(m)} r="9" fill="var(--app-solid)" stroke="var(--app-card)" strokeWidth="3" /></>}
          {hours.map((h) => <text key={h} x={Math.min(344, Math.max(16, X(h)))} y="182" textAnchor="middle" fontSize="13" fill="var(--app-dim)">{num(clock(h))}</text>)}
        </svg>
        <input type="range" min={from} max={to} step={5} value={m} aria-label={say('दिन का समय चुनें', 'Choose a time of day')} aria-valuetext={num(`${clockWord(m, isEn)}, ${word(st)}`)} onChange={(e) => setTouched({ key, m: Number(e.target.value) })} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
      </div>
      <div className="mt-1 flex min-h-[44px] items-center justify-between gap-3 px-4 text-base">
        {picked === null ? <><span className="text-dim">{say('लहर पर उंगली फिराएँ', 'Slide along the wave')}</span><button type="button" onClick={onTime} className={cn('min-h-[44px] font-semibold text-sun', LOOK_RING)}>{good ? num(say(`अच्छा समय ${clock(good.start)}`, `Good at ${clock(good.start)}`)) : when}</button></> : <><span className="text-dim">{now ? num(`${clock(now.start)} ${say('से', 'to')} ${clock(now.end)}`) : say('कोई खास मुहूर्त नहीं', 'No named muhurat')}</span><button type="button" onClick={() => setTouched(null)} className={cn('min-h-[44px] rounded-full bg-solid px-4 font-semibold text-solid-fg', LOOK_RING)}>{minute === null ? say('वापस', 'Back') : say('अभी पर लौटें', 'Back to now')}</button></>}
      </div>
    </div>
  );
};

/* ---------------- घड़ी ---------------- */
export const Watch: React.FC<Inner> = ({ head, day, minute, good, hora, moon, panchang, date, limb, onTime, onSky }) => {
  const { say, num, range } = useWords();
  const base = minute ?? panchang.sunriseMinutes;
  const m = minute ?? good?.start ?? panchang.sunriseMinutes;
  // घेरे पर अगले 12 घंटे; एक चक्कर = 12 घंटे
  const bands = (list: readonly Span[], color: string) => list.map((s) => ({ start: Math.max(s.start, base), end: Math.min(s.end, base + 719) })).filter((s) => s.end > s.start).map((s) => <path key={s.start} d={arc(137, s.start / 2, s.end / 2)} stroke={color} strokeWidth="13" />);
  const hand = (deg: number, len: number, w: number) => <path d={`M${xy(-16, deg)}L${xy(len, deg)}`} stroke="var(--app-text)" strokeWidth={w} strokeLinecap="round" />;
  const left = hora ? (hora.end - base) / Math.max(1, hora.end - hora.start) : 0;
  return (
    <div data-hero="watch" className="px-3 text-center text-text">
      <button type="button" onClick={onTime} aria-label={`${head.word}, ${head.text}`} className={cn('mx-auto block w-full max-w-[336px] rounded-full', LOOK_RING)}>
        <svg viewBox="-160 -160 320 320" className="block w-full" fill="none" aria-hidden="true">
          <circle r="157" fill="var(--app-tint)" /><circle r="157" stroke="var(--app-line)" strokeWidth="2" /><circle r="148" fill="var(--app-page)" stroke="var(--app-line)" />
          <circle r="137" stroke="var(--app-card)" strokeWidth="13" />{bands(day.bad, FILL.stop)}{bands(day.good, FILL.go)}
          {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${xy(127, i * 6)}L${xy(i % 5 ? 122 : 113, i * 6)}`} stroke="var(--app-text)" strokeOpacity={i % 5 ? 0.45 : 1} strokeWidth={i % 5 ? 1 : 3} />)}
          {[12, 2, 4, 8, 10].map((h) => { const [x, y] = at(97, h * 30); return <text key={h} x={x} y={y + 8} textAnchor="middle" fontSize="23" fontWeight="600" fill="var(--app-text)">{num(h)}</text>; })}
          <g transform="translate(-60 4)"><circle r="29" fill="var(--app-card)" stroke="var(--app-line)" /></g>
          <g transform="translate(60 4)"><circle r="29" fill="var(--app-card)" stroke="var(--app-line)" /><circle r="25" stroke="var(--app-tint)" strokeWidth="4" />{hora && <path d={arc(25, 0, Math.min(359, Math.max(4, left * 360)))} stroke="var(--app-sun)" strokeWidth="4" />}<text y="5" textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--app-text)">{hora ? hora.name : '–'}</text></g>
          <g transform="translate(0 68)"><rect x="-32" y="-15" width="64" height="30" rx="5" fill="var(--app-text)" /><text y="6.500" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--app-page)">{num(`${date.getDate()}/${date.getMonth() + 1}`)}</text></g>
          <foreignObject x="-82" y="-18" width="44" height="44"><Moon angle={panchang.moonPhaseAngle} className="h-full w-full text-text" /></foreignObject>
          {hand((m % 720) / 2, 70, 8)}{hand((m % 60) * 6, 110, 5)}
          <circle r="8" fill="var(--app-sun)" stroke="var(--app-page)" strokeWidth="2" />
        </svg>
      </button>
      <p className={cn('mt-1 text-[clamp(2.25rem,11vw,3rem)] font-semibold leading-[1.15]', head.color)}>{head.word}</p>
      <p className="text-lg leading-snug">{num(head.text)}</p>
      <div className="mt-2 grid grid-cols-3 divide-x divide-line text-[0.9375rem] leading-snug">
        <button type="button" onClick={onSky} className={cn('min-h-[52px] px-1', LOOK_RING)}><span className="block text-dim">{say('बायाँ डायल, चाँद', 'Left dial, Moon')}</span><strong className="text-base font-semibold">{num(`${moon}% ${say('उजला', 'lit')}`)}</strong></button>
        <button type="button" onClick={onTime} className={cn('min-h-[52px] px-1', LOOK_RING)}><span className="block text-dim">{say('हरी पट्टी', 'Green band')}</span><strong className="text-base font-semibold text-go-lit">{good ? range(good) : say('अब नहीं', 'None left')}</strong></button>
        <div className="min-h-[52px] px-1"><span className="block text-dim">{hora ? say('दायाँ डायल, होरा', 'Right dial, hora') : say('तिथि', 'Tithi')}</span><strong className="text-base font-semibold">{hora ? num(say(`${clock(hora.end)} तक`, `until ${clock(hora.end)}`)) : limb('tithi')?.nameHi}</strong></div>
      </div>
    </div>
  );
};

/* ---------------- अख़बार ---------------- */
export const News: React.FC<Inner> = ({ head, minute, when, good, rahu, limb, till, moon, panchang, results, onTime, onSky }) => {
  const { say, num, range } = useWords();
  const story = head.state === 'stop' ? say('अभी नया काम रोकें', 'Hold off on new work') : head.state === 'go' ? say('नया काम शुरू करने का समय', 'Time to start something new') : head.state === 'day' ? (good ? say(`सबसे अच्छा समय ${clock(good.start)} से`, `Best time from ${clock(good.start)}`) : say('साफ़ अच्छा समय नहीं', 'No clear good time')) : say('सामान्य समय, कोई रोक नहीं', 'A normal hour, nothing to avoid');
  return (
    <article data-hero="news" className="look-serif px-3 text-text">
      <p className="flex justify-between border-b border-text pb-1 text-[0.9375rem]"><span>{when}</span><span>{say('नक्षत्र', 'Nakshatra')} {limb('nakshatra')?.nameHi}</span></p>
      <h2 data-part="none" className="pt-2 text-[clamp(2.125rem,10.6vw,3rem)] font-bold leading-[1.22]">{num(story)}</h2>
      <p className="border-b border-line pb-2.5 text-lg leading-snug">{num(head.text)}</p>
      <div className="grid grid-cols-[1.15fr_1fr] divide-x divide-line pt-2.5">
        <button type="button" onClick={onTime} className={cn('pr-3 text-left', LOOK_RING)}>
          <span className="text-[0.9375rem] font-semibold text-go-lit">{say('अच्छा समय', 'Good time')}</span>
          <strong className="block text-[2.25rem] font-bold leading-none">{good ? num(clock(good.start)) : '–'}</strong>
          <span className="block pt-1 text-base leading-snug">{good ? num(say(`${clock(good.end)} तक नया काम, सौदा या यात्रा शुरू करें।`, `Until ${clock(good.end)}, start new work, a deal or a trip.`)) : say('आज अब साफ़ अच्छा समय नहीं बचा।', 'No clear good time is left today.')}</span>
          <span className="mt-2 block border-t border-line pt-2 text-base leading-snug"><b className="font-semibold text-stop-lit">{say('राहुकाल', 'Rahu Kaal')}</b> {rahu ? range(rahu) : '–'}{rahu && minute !== null && rahu.end <= minute ? say(', बीत चुका।', ', already over.') : say('। तब नया काम न करें।', '. Start nothing new then.')}</span>
        </button>
        <button type="button" onClick={onSky} className={cn('pl-3 text-left', LOOK_RING)}>
          <span className="block bg-text p-2.5 text-page"><Moon angle={panchang.moonPhaseAngle} className="mx-auto h-[88px] w-[88px]" /></span>
          <span className="block pt-1 text-[0.9375rem] leading-snug">{num(say(`आज का चाँद, ${moon}% उजला। ${limb('tithi')?.nameHi}, ${till(limb('tithi')?.endTimeMinutes)}।`, `The Moon, ${moon}% lit. ${limb('tithi')?.nameHi}, ${till(limb('tithi')?.endTimeMinutes)}.`))}</span>
        </button>
      </div>
      {results.length > 0 && <div className={cn('mt-3 grid divide-x divide-line border-t-[3px] border-double border-text pt-2', results.length > 1 && 'grid-cols-2')}>{results.map((r, i) => <section key={r.id} className={cn(i ? 'pl-3' : 'pr-3')}><h3 data-part="none" className={cn('text-lg font-bold leading-snug', r.good ? 'text-go-lit' : 'text-stop-lit')}>{r.good ? say('आपके लिए अच्छा', 'Good for you') : say('यहाँ संभलकर', 'Take care')}</h3>{r.lines.map((l) => <p key={l} className="text-base leading-snug">{l}</p>)}</section>)}</div>}
    </article>
  );
};

/* ---------------- मेट्रो ---------------- */
export const Metro: React.FC<Inner> = ({ head, day, minute, times, panchang, onTime, when }) => {
  const { say, num, name, long } = useWords();
  const stops = [
    { id: 'rise', at: panchang.sunriseMinutes, label: say('सूर्योदय', 'Sunrise'), kind: 'plain' as State },
    ...times.filter(isMainTime).map((t) => ({ id: t.id, at: t.start, label: name(t), kind: kindOf(t) })),
    { id: 'set', at: panchang.sunsetMinutes, label: say('सूर्यास्त', 'Sunset'), kind: 'plain' as State },
  ].sort((a, b) => a.at - b.at);
  const [per, H, top] = [3, 74, 20];
  const rows = Math.ceil(stops.length / per);
  const pos = (i: number): [number, number] => { const r = Math.floor(i / per); const c = i % per; return [60 + (r % 2 ? per - 1 - c : c) * 120, top + r * H]; };
  const link = (i: number) => { const [a, b] = [pos(i), pos(i + 1)]; return a[1] === b[1] ? `M${a[0]} ${a[1]}H${b[0]}` : `M${a[0]} ${a[1]}h${a[0] > 180 ? 22 : -22}a18 18 0 0 ${a[0] > 180 ? 1 : 0} ${a[0] > 180 ? 18 : -18} 18V${b[1] - 18}a18 18 0 0 ${a[0] > 180 ? 1 : 0} ${a[0] > 180 ? -18 : 18} 18H${b[0]}`; };
  const next = minute === null ? 0 : stops.findIndex((s) => s.at > minute);
  const here = minute === null || next === 0 ? null : (() => { if (next < 0) return pos(stops.length - 1); const [a, b] = [stops[next - 1], stops[next]]; const f = (minute - a.at) / Math.max(1, b.at - a.at); const [p, q] = [pos(next - 1), pos(next)]; return (p[1] === q[1] ? [p[0] + (q[0] - p[0]) * f, p[1]] : f < 0.5 ? p : q) as [number, number]; })();
  const ahead = next >= 0 && minute !== null ? stops[next] : null;
  return (
    <div data-hero="metro" className="text-text">
      <div className="mx-3 overflow-hidden rounded-lg bg-solid text-solid-fg">
        <div className="flex items-end justify-between gap-3 px-3.5 pb-2.5 pt-2"><div className="min-w-0"><p className="text-[0.9375rem]">{minute === null ? when : say('आप यहाँ हैं', 'You are here')}</p><p className="text-[clamp(2.25rem,11.5vw,3.125rem)] font-bold leading-[1.1]">{head.word}</p><p className="text-base leading-snug">{num(head.text)}</p></div></div>
        {ahead && <p className="flex items-center justify-between gap-3 bg-text px-3.5 py-2 text-page"><span className="min-w-0 truncate text-lg font-semibold">{say('अगला', 'Next')}: {ahead.label}</span><span className="shrink-0 text-base">{long(ahead.at - minute!)} {say('बाद', 'away')}</span></p>}
      </div>
      <button type="button" onClick={onTime} aria-label={say('दिन के सारे मुहूर्त खोलें', 'Open every muhurat of the day')} className={cn('mt-3 block w-full px-1', LOOK_RING)}>
        <svg viewBox={`0 0 360 ${top + (rows - 1) * H + 50}`} className="block w-full" fill="none" aria-hidden="true">
          {stops.slice(0, -1).map((s, i) => <path key={s.id} d={link(i)} stroke={FILL[stateOf(day, { start: s.at, end: stops[i + 1].at })]} strokeWidth="9" strokeLinejoin="round" opacity={minute !== null && next >= 0 && i < next - 1 ? 0.4 : 1} />)}
          {stops.map((s, i) => { const [x, y] = pos(i); const gone = minute !== null && s.at <= minute; return <g key={s.id}><circle cx={x} cy={y} r="8.500" fill="var(--app-page)" stroke="var(--app-text)" strokeWidth="3.500" />{s.kind === 'stop' && <path d={`M${x - 3.200} ${y - 3.200}l6.400 6.400M${x + 3.200} ${y - 3.200}l-6.400 6.400`} stroke="var(--app-text)" strokeWidth="2" />}<text x={x} y={y + 25} textAnchor="middle" fontSize="14.500" fontWeight="600" fill={gone ? 'var(--app-dim)' : 'var(--app-text)'}>{s.label}</text><text x={x} y={y + 41} textAnchor="middle" fontSize="14" fill={gone ? 'var(--app-dim)' : 'var(--app-text)'}>{num(clock(s.at))}</text></g>; })}
          {here && <g transform={`translate(${here[0]} ${here[1]})`}><rect x="-17" y="-11" width="34" height="22" rx="6" fill="var(--app-solid)" stroke="var(--app-page)" strokeWidth="2.500" /><path d="M-10 -4h8v6h-8zM2 -4h8v6h-8z" fill="var(--app-solid-fg)" /></g>}
        </svg>
      </button>
    </div>
  );
};

/* ---------------- गड्डी ---------------- */
export const Deck: React.FC<Inner> = ({ head, when, good, rahu, hora, horas, limb, till, moon, panchang, part, onTime, onSky }) => {
  const { say, num, range, long } = useWords();
  const [open, setOpen] = useState('now');
  const big = 'text-[clamp(2.25rem,11.5vw,3.125rem)] font-extrabold leading-[1.12]';
  const link = (text: string, go: () => void) => <button type="button" onClick={go} className={cn('mt-3 min-h-[44px] rounded-full bg-current/10 px-4 text-base font-semibold underline decoration-current/40 underline-offset-4', LOOK_RING)}>{text}</button>;
  const next = hora ? horas[horas.findIndex((h) => h.start === hora.start) + 1] : undefined;
  const cards: { id: string; n: number; title: string; small: string; body: React.ReactNode }[] = [
    { id: 'moon', n: 2, title: say('चाँद और तिथि', 'Moon and tithi'), small: num(`${moon}%`), body: <div className="flex items-center gap-4"><Moon angle={panchang.moonPhaseAngle} className="h-24 w-24 shrink-0" /><div className="min-w-0"><p className="text-2xl font-bold leading-snug">{limb('tithi')?.nameHi}</p><p className="text-lg leading-snug">{till(limb('tithi')?.endTimeMinutes)}</p>{link(say('आसमान में देखें', 'See it in the sky'), onSky)}</div></div> },
    { id: 'hora', n: 4, title: hora ? say('अभी की होरा', 'The hour now') : say('नक्षत्र', 'Nakshatra'), small: hora ? hora.name : limb('nakshatra')?.nameHi ?? '', body: hora ? <><p className={big}>{hora.name}</p><p className="text-lg leading-snug">{till(hora.end)}{next && num(say(`, फिर ${next.name}`, `, then ${next.name}`))}</p></> : <><p className={big}>{limb('nakshatra')?.nameHi}</p><p className="text-lg">{till(limb('nakshatra')?.endTimeMinutes)}</p></> },
    { id: 'rahu', n: 3, title: say('राहुकाल', 'Rahu Kaal'), small: rahu ? range(rahu) : '–', body: <><p className={big}>{rahu ? num(clock(rahu.start)) : '–'}</p><p className="text-lg leading-snug">{rahu ? num(say(`${part(rahu.start)}, ${clock(rahu.end)} तक नया काम न करें`, `${part(rahu.start)}, no new work until ${clock(rahu.end)}`)) : ''}</p></> },
    { id: 'good', n: 5, title: say('अच्छा समय', 'Good time'), small: good ? range(good) : say('अब नहीं', 'none left'), body: <><p className={big}>{good ? num(clock(good.start)) : '–'}</p><p className="text-lg leading-snug">{good ? num(say(`${part(good.start)}, ${clock(good.end)} तक। कुल ${long(good.end - good.start)}`, `${part(good.start)}, until ${clock(good.end)}. ${long(good.end - good.start)} in all`)) : say('आज अब साफ़ अच्छा समय नहीं', 'No clear good time left today')}</p>{link(say('सारे मुहूर्त देखें', 'See every muhurat'), onTime)}</> },
    { id: 'now', n: 1, title: when, small: head.word, body: <><p className={big}>{head.word}</p><p className="text-xl font-medium leading-snug">{num(head.text)}</p></> },
  ];
  return (
    <div data-hero="deck" className="px-3">
      {cards.map((c, i) => {
        const on = c.id === open;
        return (
          <section key={c.id} style={{ backgroundColor: `var(--story-${c.n})`, color: `var(--story-${c.n}-fg)`, zIndex: i }} className={cn('relative rounded-[20px] border-t border-white/30 px-4', i > 0 && '-mt-3.5', on ? 'pb-7' : 'pb-3.5')}>
            <button type="button" aria-expanded={on} onClick={() => { triggerHaptic('light'); setOpen(on ? 'now' : c.id); }} className={cn('flex min-h-[50px] w-full items-center justify-between gap-3 text-left', LOOK_RING)}><span className="truncate text-lg font-semibold">{c.title}</span>{!on && <span className="shrink-0 text-lg font-bold">{c.small}</span>}</button>
            {on && <div className="min-h-[104px]">{c.body}</div>}
          </section>
        );
      })}
    </div>
  );
};

/* ---------------- अक्षर ---------------- */
export const Type: React.FC<Inner> = ({ head, minute, when, good, rahu, limb, moon, till, onTime, onSky }) => {
  const { isEn, say, num, range } = useWords();
  const B: React.FC<{ children: React.ReactNode; tone?: string; go?: () => void }> = ({ children, tone = 'text-text', go }) => go ? <button type="button" onClick={go} className={cn('inline text-left font-extrabold underline decoration-2 underline-offset-[6px]', tone, LOOK_RING)}>{children}</button> : <strong className={cn('font-extrabold', tone)}>{children}</strong>;
  return (
    <div data-hero="type" className="flex flex-col gap-4 px-4 text-dim">
      <p className={cn('text-[clamp(3.5rem,19vw,5.25rem)] font-extrabold leading-[1.05] tracking-tight', head.color)}>{head.word}</p>
      <p className="text-[clamp(1.5rem,7vw,1.875rem)] font-medium leading-[1.42]">
        {minute === null ? <><B>{when}</B>{say('। ', '. ')}</> : <>{say('अभी', 'It is')} <B>{when}</B>{say('। ', '. ')}</>}{num(head.text)}{say('। ', '. ')}
        {good && minute !== null && <>{say('अच्छा समय', 'The good time is')} <B tone="text-go-lit" go={onTime}>{range(good)}</B>{say('। ', '. ')}</>}
        {!good && <>{say('आज अब कोई साफ़ अच्छा समय नहीं। ', 'No clear good time is left today. ')}</>}
        {rahu && <>{say('राहुकाल', 'Rahu Kaal is')} <B tone="text-stop-lit" go={onTime}>{range(rahu)}</B>{minute !== null && rahu.end <= minute ? say(', अब बीत चुका। ', ', now over. ') : say(', तब नया काम मत शुरू करना। ', ', so start nothing new then. ')}</>}
        {say('तिथि', 'The tithi is')} <B>{limb('tithi')?.nameHi}</B>, {till(limb('tithi')?.endTimeMinutes)}{say('। नक्षत्र ', '. The nakshatra is ')}<B>{limb('nakshatra')?.nameHi}</B>{say('। चाँद ', '. The Moon is ')}<B go={onSky}>{num(`${moon}%`)}</B> {isEn ? 'lit.' : 'उजला।'}
      </p>
    </div>
  );
};

/* ---------------- स्कोर ---------------- */
export const Score: React.FC<Inner> = ({ head, when, day, horas, night, minute, panchang, onTime }) => {
  const { say, num, long } = useWords();
  const light = (s: Span) => ({ start: Math.max(s.start, panchang.sunriseMinutes), end: Math.min(s.end, panchang.sunsetMinutes) });
  const [good, bad] = [day.good, day.bad].map((l) => sum(l.map(light).filter((s) => s.end > s.start)));
  const team = (k: string, v: number, st: State) => <div className={cn('min-w-0 flex-1 px-3 py-2', st === 'stop' && 'text-right')}><p className={cn('text-base font-semibold', INK[st])}>{k}</p><p className="whitespace-nowrap text-[clamp(1.375rem,6.6vw,1.75rem)] font-bold leading-tight">{long(v)}</p></div>;
  const ball = (s: Span, i: number) => {
    const st = stateAt(day, (s.start + s.end) / 2);
    const gone = minute !== null && s.end <= minute;
    const live = minute !== null && s.start <= minute && s.end > minute;
    return <i key={i} className={cn('flex h-[17px] w-[17px] items-center justify-center rounded-full', st === 'plain' && 'border-[1.5px] border-dim', gone && 'opacity-40', live && 'outline outline-2 outline-offset-1 outline-[var(--app-sun)]')} style={st === 'plain' ? undefined : { backgroundColor: FILL[st] }}>{st !== 'plain' && <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="var(--app-page)" strokeWidth="2.4" strokeLinecap="round"><path d={st === 'go' ? 'M2 6.500l2.700 2.700L10 3.200' : 'M2.500 2.500l7 7M9.500 2.500l-7 7'} /></svg>}</i>;
  };
  return (
    <div data-hero="score" className="px-3 text-text">
      <div className="overflow-hidden rounded-lg bg-sheet">
        <p className="flex justify-between bg-sun px-3 py-1 text-base font-semibold text-sun-fg"><span>{night ? say('रात की पारी', 'Night innings') : say('दिन की पारी', 'Day innings')}</span><span>{when}</span></p>
        <div className="px-3 pt-2"><p className={cn('text-[clamp(2.5rem,13vw,3.5rem)] font-extrabold leading-[1.08]', head.color)}>{head.word}</p><p className="text-lg leading-snug">{num(head.text)}</p></div>
        <div className="mt-2 flex divide-x divide-line border-y border-line">{team(say('अच्छा समय', 'Good time'), good, 'go')}{team(say('टालने का', 'To avoid'), bad, 'stop')}</div>
        <button type="button" onClick={onTime} aria-label={say('हर होरा का हाल, सारे मुहूर्त खोलें', 'Every hora, open all muhurats')} className={cn('grid w-full grid-cols-2 divide-x divide-line text-left', LOOK_RING)}>
          {[0, 1].map((c) => <span key={c} className="block divide-y divide-line">{horas.slice(c * 6, c * 6 + 6).map((h, i) => { const step = (h.end - h.start) / 6; return <span key={h.start} className={cn('block px-2 py-1.5', h.on && 'bg-tint')}><span className="flex items-baseline justify-between text-[0.9375rem] leading-tight"><b className={cn('font-semibold', h.on && 'text-sun')}>{num(c * 6 + i + 1)}. {h.name}</b><span className="text-dim">{num(clock(h.start))}</span></span><span aria-hidden="true" className="mt-1 flex justify-between">{Array.from({ length: 6 }, (_, k) => ball({ start: h.start + k * step, end: h.start + (k + 1) * step }, k))}</span></span>; })}</span>)}
        </button>
        <p className="border-t border-line px-3 py-1.5 text-[0.9375rem] text-dim">{say('एक ओवर = एक होरा, 6 गेंदें', 'One over = one hora, 6 balls')}</p>
      </div>
    </div>
  );
};

/* ---------------- कमल ---------------- */
const PETAL = 'M0 -56C27 -82 30 -124 0 -152C-30 -124 -27 -82 0 -56Z';
export const Lotus: React.FC<Inner> = ({ head, day, horas, hora, limb, till, night, onTime }) => {
  const { isEn, say, num } = useWords();
  return (
    <div data-hero="lotus" className="px-3 text-center text-text">
      <button type="button" onClick={onTime} aria-label={`${head.word}, ${head.text}`} className={cn('relative mx-auto block w-full max-w-[372px] rounded-[40px]', LOOK_RING)}>
        <svg viewBox="-172 -172 344 344" className="block w-full" fill="none" aria-hidden="true">
          {horas.slice(0, 12).map((h, i) => {
            const st = stateOf(day, h);
            const [tx, ty] = at(h.on ? 113 : 106, i * 30);
            const [cx, cy] = at(h.on ? 131 : 123, i * 30);
            return (
              <g key={h.start}>
                <path d={PETAL} transform={`rotate(${i * 30}) ${h.on ? 'scale(1.1)' : ''}`} fill={h.on ? 'var(--app-solid)' : st === 'plain' ? 'var(--app-tint)' : FILL[st]} fillOpacity={h.on || st === 'plain' ? 1 : 0.24} stroke={h.on ? 'var(--app-solid)' : st === 'plain' ? 'var(--app-line)' : FILL[st]} strokeWidth="2" />
                <text x={tx} y={ty + 2} textAnchor="middle" fontSize="14.500" fontWeight="600" fill={h.on ? 'var(--app-solid-fg)' : 'var(--app-text)'}>{isEn ? (h.name.length > 5 ? h.name.slice(0, 3) : h.name) : h.name === 'बृहस्पति' ? 'गुरु' : h.name}</text>
                <text x={(tx + cx) / 2} y={ty + 17} textAnchor="middle" fontSize="12.500" fill={h.on ? 'var(--app-solid-fg)' : 'var(--app-text)'}>{num(clock(h.start))}</text>
              </g>
            );
          })}
          <circle r="54" fill="var(--app-card)" stroke="var(--app-solid)" strokeWidth="2" /><circle r="49" stroke="var(--app-line)" strokeDasharray="1 5" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <strong className={cn('absolute inset-0 m-auto flex h-[26%] w-[27%] items-center justify-center font-bold leading-tight', head.word.length > 7 ? 'text-[1.25rem]' : 'text-[clamp(1.375rem,6.6vw,1.75rem)]', head.color)}>{head.word}</strong>
      </button>
      <p className="mt-1 text-xl font-semibold leading-snug">{num(head.text)}</p>
      <p className="flex flex-wrap justify-center gap-x-4 text-[0.9375rem] text-dim"><span><i aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full bg-go-lit" />{say('अच्छी होरा', 'good hora')}</span><span><i aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full bg-stop-lit" />{say('टालें', 'avoid')}</span><span><i aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full bg-solid" />{hora ? say('अभी', 'now') : night ? '' : say('दिन की 12 होरा', '12 day horas')}</span></p>
      <p className="mt-2 text-base leading-snug"><strong className="font-semibold">{limb('tithi')?.nameHi}</strong> {till(limb('tithi')?.endTimeMinutes)}, {say('नक्षत्र', 'nakshatra')} <strong className="font-semibold">{limb('nakshatra')?.nameHi}</strong></p>
    </div>
  );
};

/* ---------------- मौसम ---------------- */
export const Forecast: React.FC<Inner> = ({ head, when, day, minute, panchang, date, moon, onTime, onSky }) => {
  const { isEn, say, num, range, word } = useWords();
  const [rise, set] = [panchang.sunriseMinutes, panchang.sunsetMinutes];
  const m = minute ?? (rise + set) / 2;
  const [skyTop, skyLow] = m < rise - 40 || m > set + 50 ? ['#0B1230', '#26356E'] : m > set - 50 ? ['#2B2F6B', '#9A4326'] : m < rise + 50 ? ['#2C4F86', '#95533A'] : ['#155A94', '#2A6E9E'];
  const first = Math.floor((minute ?? rise) / 60);
  const hours = Array.from({ length: 14 }, (_, i) => first + i);
  // अगले पाँच दिन पहली तस्वीर के बाद गिने जाएँ, ताकि पन्ना रुके नहीं
  const [week, setWeek] = useState<{ key: string; days: PanchangData[] } | null>(null);
  const key = `${date.toDateString()} ${panchang.city.nameEn ?? panchang.city.nameHi}`;
  useEffect(() => {
    const id = window.setTimeout(() => setWeek({ key, days: [1, 2, 3, 4, 5].map((n) => calculateVedicPanchang(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12), panchang.city)) }), 60);
    return () => window.clearTimeout(id);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = week?.key === key ? week.days : null;
  return (
    <div data-hero="forecast" className="flex flex-col gap-2.5 px-3 text-text">
      <button type="button" onClick={onSky} className={cn('relative overflow-hidden rounded-[26px] px-4 pb-4 pt-3 text-left text-white', LOOK_RING)} style={{ backgroundImage: `linear-gradient(${skyTop}, ${skyLow})` }}>
        {m >= rise && m <= set ? <i aria-hidden="true" className="absolute right-5 top-5 h-20 w-20 rounded-full bg-[#FFD36B]" /> : <span aria-hidden="true" className="absolute right-5 top-5"><Moon angle={panchang.moonPhaseAngle} className="h-20 w-20 text-[#FFF6DE]" /></span>}
        <span className="block text-base">{when}</span>
        <strong className="block pt-5 text-[clamp(3rem,16vw,4.25rem)] font-semibold leading-[1.08]">{head.word}</strong>
        <span className="block text-lg leading-snug">{num(head.text)}</span>
        <span className="mt-1 block text-base">{num(`${say('उदय', 'Rise')} ${clock(rise)}, ${say('अस्त', 'Set')} ${clock(set)}, ${say('चाँद', 'Moon')} ${moon}%`)}</span>
      </button>
      <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3" role="list" aria-label={say('घंटे-घंटे का हाल', 'Hour by hour')}>
        {hours.map((h, i) => {
          const [a, b] = [h * 60, h * 60 + 60];
          const st = i === 0 && minute !== null ? stateAt(day, minute) : stateOf(day, { start: a, end: b });
          const sunny = a >= rise - 30 && a < set;
          return <button key={h} type="button" role="listitem" onClick={onTime} className={cn('flex w-[62px] shrink-0 flex-col items-center gap-1 rounded-[18px] py-2.5 text-[0.9375rem] leading-tight', i === 0 && minute !== null ? 'bg-tint' : 'bg-sheet', LOOK_RING)}><span className="text-dim">{i === 0 && minute !== null ? say('अभी', 'Now') : num(isEn ? `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}` : `${h % 12 || 12} ${say('बजे', '')}`)}</span>{sunny ? <Sun className="h-6 w-6 text-sun" strokeWidth={1.7} aria-hidden="true" /> : <MoonStar className="h-6 w-6" strokeWidth={1.7} aria-hidden="true" />}<b className={cn('font-semibold', st === 'plain' ? 'text-dim' : INK[st])}>{st === 'plain' ? '–' : word(st)}</b></button>;
        })}
      </div>
      <section className="rounded-[22px] bg-sheet px-3.5 py-2" aria-label={say('अगले 5 दिन', 'Next 5 days')}>
        <h2 data-part="none" className="pb-1 text-base font-semibold">{say('अगले 5 दिन, सबसे अच्छा समय', 'Next 5 days, best time')}</h2>
        {[0, 1, 2, 3, 4].map((i) => {
          const p = days?.[i];
          const d = p ? dayAnswer(p) : null;
          const x = (v: number) => (p ? Math.min(100, Math.max(0, ((v - p.sunriseMinutes) / (p.sunsetMinutes - p.sunriseMinutes)) * 100)) : 0);
          const on = new Date(date.getFullYear(), date.getMonth(), date.getDate() + i + 1);
          return <div key={i} className="grid min-h-[42px] grid-cols-[4rem_1fr_7.2rem] items-center gap-2.5 border-t border-line text-base"><span>{num(`${SHORT_DAY[on.getDay()][isEn ? 1 : 0]} ${on.getDate()}`)}</span><span aria-hidden="true" className="relative h-2 rounded-full bg-tint">{d && [...d.bad.map((s) => [s, FILL.stop] as const), ...d.good.map((s) => [s, FILL.go] as const)].filter(([s]) => x(s.end) > x(s.start)).map(([s, c]) => <i key={`${s.start}${c}`} className="absolute inset-y-0 rounded-full" style={{ left: `${x(s.start)}%`, width: `${x(s.end) - x(s.start)}%`, backgroundColor: c }} />)}</span><strong className={cn('whitespace-nowrap text-right font-semibold', d?.best && 'text-go-lit')}>{!d ? '…' : d.best ? range(d.best) : say('साफ़ नहीं', 'none clear')}</strong></div>;
        })}
      </section>
    </div>
  );
};

/* ---------------- प्लेयर ---------------- */
export const Player: React.FC<Inner> = ({ head, day, minute, times, horas, panchang, good, onTime }) => {
  const { isEn, say, num, name, long } = useWords();
  /** दिन के टुकड़े: नाम वाले मुहूर्त, और उनके बीच का सामान्य समय */
  const songs = useMemo(() => {
    const list = times.filter(isMainTime).sort((a, b) => a.start - b.start);
    const cuts = [...new Set([panchang.sunriseMinutes, panchang.sunsetMinutes, ...day.bad.concat(day.good).flatMap((s) => [s.start, s.end]), ...(minute === null ? [] : [Math.min(minute, panchang.sunriseMinutes)])])].map(Math.round).sort((a, b) => a - b);
    return cuts.slice(0, -1).map((start, i) => {
      const s = { start, end: cuts[i + 1] };
      const st = stateAt(day, (s.start + s.end) / 2);
      const t = list.filter((x) => kindOf(x) === st && over(x, s) > 0).sort((a, b) => over(b, s) - over(a, s))[0];
      return { ...s, st, title: st === 'plain' || !t ? '' : name(t) };
    }).filter((s) => s.end - s.start >= 3);
  }, [times, day, panchang, minute === null, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = minute === null ? songs.findIndex((s) => good && s.start <= good.start && s.end > good.start) : songs.findIndex((s) => s.start <= minute && s.end > minute);
  const start = live >= 0 ? live : minute !== null && minute >= panchang.sunsetMinutes ? songs.length - 1 : 0;
  const key = panchang.dateStrHi;
  const [pick, setPick] = useState<{ key: string; i: number } | null>(null);
  const i = pick?.key === key ? Math.min(pick.i, songs.length - 1) : start;
  const song = songs[i];
  const isLive = minute !== null && i === live;
  const done = song ? (isLive ? (minute! - song.start) / (song.end - song.start) : minute !== null && song.end <= minute ? 1 : 0) : 0;
  // अभी वाले हिस्से में अभी की होरा; बाकी में उस हिस्से की शुरुआत की
  const hora = song && (isLive ? horas.find((h) => h.on) : horas.find((h) => h.start <= song.start + 1 && h.end > song.start + 1));
  const [lo, hi] = [songs[0]?.start ?? 0, songs.at(-1)?.end ?? 1];
  const BARS = 48;
  const move = (n: number) => { triggerHaptic('light'); setPick({ key, i: Math.min(songs.length - 1, Math.max(0, i + n)) }); };
  const btn = (label: string, go: () => void, icon: React.ReactNode, off: boolean) => <button type="button" onClick={go} disabled={off} aria-label={label} className={cn('flex h-14 w-14 items-center justify-center rounded-full disabled:opacity-35', LOOK_RING)}>{icon}</button>;
  if (!song) return null;
  const tone = song.st === 'go' ? say('नया काम करें', 'Start new work') : song.st === 'stop' ? say('नया काम टालें', 'Avoid new work') : say('रोज़ के काम करें', 'Carry on as usual');
  return (
    <div data-hero="player" className="px-4 text-text">
      <button type="button" onClick={onTime} aria-label={say('दिन के सारे मुहूर्त खोलें', 'Open every muhurat of the day')} className={cn('flex h-[min(46vw,190px)] w-full items-center gap-[2px] overflow-hidden rounded-xl bg-sheet px-3', LOOK_RING)}>
        {Array.from({ length: BARS }, (_, k) => { const v = lo + ((k + 0.5) / BARS) * (hi - lo); const st = stateAt(day, v); const on = v >= song.start && v < song.end; const h = (st === 'plain' ? 30 : 58) + 24 * Math.abs(Math.sin(k * 1.7)) + 12 * Math.abs(Math.sin(k * 0.6)); return <i key={k} className="flex-1 rounded-full" style={{ height: `${h}%`, backgroundColor: st === 'plain' ? 'var(--app-dim)' : FILL[st], opacity: on ? 1 : 0.32 }} />; })}
      </button>
      <div aria-live="polite" className="mt-3">
        <p className="text-base text-dim">{isLive ? say('अभी चल रहा है', 'Playing now') : minute !== null && song.end <= minute ? say('बीत चुका', 'Already over') : minute === null ? say('उस दिन', 'That day') : say('आगे आएगा', 'Coming up')}{hora ? `, ${hora.name} ${say('होरा', 'hora')}` : ''}</p>
        <p className={cn('truncate text-[clamp(2.25rem,11vw,3rem)] font-bold leading-[1.15]', isLive ? head.color : INK[song.st])}>{song.title || (isLive ? head.word : say('सामान्य', 'Normal'))}</p>
        <p className="text-lg leading-snug">{tone}</p>
      </div>
      <div aria-hidden="true" className="relative mt-3 h-1.5 rounded-full bg-tint"><i className="absolute inset-y-0 left-0 rounded-full bg-sun" style={{ width: `${done * 100}%` }} /><i className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun" style={{ left: `${done * 100}%` }} /></div>
      <p className="mt-2 flex justify-between text-base"><span>{num(clock(song.start))}</span><span className="text-dim">{isLive ? `${long(song.end - minute!)} ${say('बाकी', 'left')}` : long(song.end - song.start)}</span><span>{num(clock(song.end))}</span></p>
      <div className="flex items-center justify-center gap-6">
        {btn(say('पिछला समय', 'Previous'), () => move(-1), <SkipBack className="h-7 w-7" fill="currentColor" aria-hidden="true" />, i === 0)}
        <button type="button" onClick={() => { triggerHaptic('light'); setPick(null); }} className={cn('min-h-[56px] min-w-[96px] rounded-full bg-solid px-5 text-lg font-bold text-solid-fg', LOOK_RING)}>{minute === null ? say('अच्छा', 'Best') : say('अभी', 'Now')}</button>
        {btn(say('अगला समय', 'Next'), () => move(1), <SkipForward className="h-7 w-7" fill="currentColor" aria-hidden="true" />, i === songs.length - 1)}
      </div>
    </div>
  );
};
