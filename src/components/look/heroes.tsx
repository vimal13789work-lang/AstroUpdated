/** पहले पन्ने के और रूप: टिकट, बोर्ड, मोज़ेक, बातचीत, झरोखा। गिनती DayHero से आती है, यहाँ सिर्फ़ दिखाना। */
import React from 'react';
import { ArrowRight, Sun } from 'lucide-react';
import { clock, isMainTime, type Span } from '../../lib/simpleDay';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import type { Inner } from './DayHero';
import { LOOK_RING } from './parts';

const useRange = () => { const { say, num } = useSay(); return (s: Span) => num(`${clock(s.start)} ${say('से', 'to')} ${clock(s.end)}`); };
const LIT = { go: { backgroundColor: 'var(--color-go-lit)', color: 'var(--app-page)' }, stop: { backgroundColor: 'var(--color-stop-lit)', color: 'var(--app-page)' } } as const;

/** चाँद अपनी असली कला में */
export const Moon: React.FC<{ angle: number; className?: string }> = ({ angle, className }) => {
  const bulge = 46 * Math.cos((angle * Math.PI) / 180);
  return <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true"><circle r="46" fill="currentColor" opacity="0.18" /><path transform={angle >= 180 ? 'scale(-1 1)' : undefined} d={`M0 -46A46 46 0 0 1 0 46A${Math.abs(bulge).toFixed(1)} 46 0 0 ${bulge > 0 ? 0 : 1} 0 -46Z`} fill="currentColor" /></svg>;
};

/* ---------------- टिकट ---------------- */
export const Ticket: React.FC<Inner> = ({ head, when, day, good, rahu, limb, till, minute, panchang, part, onTime }) => {
  const { say, num } = useSay();
  const range = useRange();
  const [from, to] = [panchang.sunriseMinutes, Math.max(panchang.sunsetMinutes, ...day.bad.concat(day.good).filter((s) => s.start < panchang.sunsetMinutes).map((s) => s.end))];
  const x = (m: number) => ((Math.min(to, Math.max(from, m)) - from) / (to - from)) * 100;
  const bar = (list: readonly Span[], color: string) => list.filter((s) => s.end > from && s.start < to).map((s) => <i key={s.start} className={cn('absolute inset-y-0', color)} style={{ left: `${x(s.start)}%`, width: `${x(s.end) - x(s.start)}%` }} />);
  const notch = (side: string) => <i aria-hidden="true" className={cn('absolute top-0 h-6 w-6 -translate-y-1/2 rounded-full bg-page', side)} />;
  return (
    <div data-hero="ticket" className="px-3 text-text">
      <div className="overflow-hidden rounded-2xl bg-sheet">
        <div className="flex items-center justify-between bg-solid px-4 py-2 text-solid-fg"><span className="text-base font-semibold">{say('नया काम शुरू करने का टिकट', 'Pass to start new work')}</span><span className="text-base">{when}</span></div>
        <div className="px-4 pb-4 pt-3">
          <p className={cn('text-[clamp(2.75rem,14vw,3.75rem)] font-extrabold leading-[1.1]', head.color)}>{head.word}</p>
          <p className="text-lg leading-snug">{num(head.text)}</p>
          <button type="button" onClick={onTime} className={cn('mt-3 flex w-full items-end gap-3 text-left', LOOK_RING)}>
            {good ? <><span><span className="block text-[0.9375rem] text-dim">{say('अच्छा समय', 'Good time')}</span><strong className="block text-[2.125rem] font-bold leading-none">{num(clock(good.start))}</strong></span><span aria-hidden="true" className="mb-2.5 flex flex-1 items-center"><i className="h-0.5 flex-1 bg-text" /><ArrowRight className="-ml-1.5 h-6 w-6" /></span><span className="text-right"><span className="block text-[0.9375rem] text-dim">{part(good.start)}</span><strong className="block text-[2.125rem] font-bold leading-none">{num(clock(good.end))}</strong></span></> : <strong className="text-xl font-semibold">{say('आज अब साफ़ अच्छा समय नहीं', 'No clear good time left today')}</strong>}
          </button>
          <div aria-hidden="true" className="relative mt-4 h-7 overflow-hidden rounded-sm bg-tint">{bar(day.bad, 'bg-stop-lit')}{bar(day.good, 'bg-go-lit')}{minute !== null && minute >= from && minute <= to && <i className="absolute inset-y-0 w-1 bg-text outline outline-2 outline-[var(--app-card)]" style={{ left: `${x(minute)}%` }} />}</div>
          <p className="mt-1 flex justify-between text-[0.9375rem] text-dim"><span>{num(`${say('उदय', 'Rise')} ${clock(panchang.sunriseMinutes)}`)}</span><span>{num(`${say('अस्त', 'Set')} ${clock(panchang.sunsetMinutes)}`)}</span></p>
        </div>
        <div className="relative border-t-2 border-dashed border-line">{notch('-left-3')}{notch('-right-3')}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 pb-4 pt-4">
            {[[say('राहुकाल', 'Rahu Kaal'), rahu ? range(rahu) : '–', say('नया काम न करें', 'no new work')], [say('चाँद उदय', 'Moonrise'), panchang.moonriseMinutes ? num(clock(panchang.moonriseMinutes)) : '–', num(`${Math.round(panchang.moonIllumination)}% ${say('उजला', 'lit')}`)], [say('तिथि', 'Tithi'), limb('tithi')?.nameHi, till(limb('tithi')?.endTimeMinutes)], [say('नक्षत्र', 'Nakshatra'), limb('nakshatra')?.nameHi, till(limb('nakshatra')?.endTimeMinutes)]].map(([k, v, n]) => <div key={k} className="min-w-0"><dt className="text-[0.9375rem] text-dim">{k}</dt><dd className="text-lg font-bold leading-snug">{v}</dd><dd className="text-[0.9375rem] leading-snug text-dim">{n}</dd></div>)}
          </dl>
        </div>
      </div>
    </div>
  );
};

/* ---------------- बोर्ड ---------------- */
export const Board: React.FC<Inner> = ({ head, minute, panchang, times, horas, onTime, when }) => {
  const { isEn, say, num } = useSay();
  const next = horas.find((h) => minute === null || h.start > minute);
  const rows = [
    ...times.filter(isMainTime).map((t) => ({ id: t.id, at: t.start, end: t.end, name: isEn ? t.en : t.hi, tone: t.kind === 'avoid' ? 'stop' : t.kind === 'good' && t.clean.length > 0 ? 'go' : 'plain' })),
    ...(next ? [{ id: 'hora', at: next.start, end: next.end, name: say(`${next.name} होरा`, `${next.name} hora`), tone: 'plain' }] : []),
    { id: 'set', at: panchang.sunsetMinutes, end: panchang.sunsetMinutes, name: say('सूर्यास्त', 'Sunset'), tone: 'plain' },
  ].filter((r) => minute === null || r.end >= minute).sort((a, b) => a.at - b.at).slice(0, 7);
  const state = (r: (typeof rows)[number]) => minute !== null && r.at <= minute && r.end > minute ? [say('अभी चालू', 'Now'), 'text-sun'] : r.tone === 'stop' ? [say('टालें', 'Avoid'), 'text-stop-lit'] : r.tone === 'go' ? [say('शुभ', 'Good'), 'text-go-lit'] : [say('सामान्य', 'Neutral'), 'text-dim'];
  const slat = 'bg-[linear-gradient(var(--app-card)_calc(50%-1px),var(--app-page)_calc(50%-1px),var(--app-page)_calc(50%+1px),var(--app-card)_calc(50%+1px))]';
  return (
    <button type="button" data-hero="board" onClick={onTime} aria-label={`${head.word}, ${head.text}`} className={cn('block w-full px-2 text-left text-text', LOOK_RING)}>
      <span className="flex items-end justify-between gap-3 px-1 pb-2 pt-1">
        <span className="min-w-0"><strong className={cn('block font-bold leading-[1.1]', head.word.length > 7 ? 'text-[clamp(2rem,10.5vw,2.75rem)]' : 'text-[clamp(2.5rem,13vw,3.5rem)]', head.color)}>{head.word}</strong><span className="block text-lg leading-snug">{num(head.text)}</span></span>
        <span className="flex shrink-0 gap-1">{minute === null ? <span className="text-base text-dim">{when}</span> : num(clock(minute)).split('').map((c, i) => c === ':' ? <b key={i} className="self-center text-2xl">:</b> : <b key={i} className={cn('flex h-12 w-8 items-center justify-center rounded text-[1.75rem] font-bold tabular-nums text-sun', slat)}>{c}</b>)}</span>
      </span>
      <span className="grid grid-cols-[4.2rem_1fr_auto] gap-x-3 border-y border-line px-2 py-1.5 text-[0.9375rem] text-dim"><span>{say('समय', 'Time')}</span><span>{say('मुहूर्त', 'Muhurat')}</span><span>{say('स्थिति', 'Status')}</span></span>
      <span className="mt-1 flex flex-col gap-1">
        {rows.map((r) => { const [word, color] = state(r); return <span key={r.id} className={cn('grid min-h-[46px] grid-cols-[4.2rem_1fr_auto] items-center gap-x-3 rounded px-2', slat)}><b className="text-[1.375rem] font-bold tabular-nums leading-none text-sun">{num(clock(r.at))}</b><span className="truncate text-lg font-semibold">{r.name}</span><span className={cn('text-base font-semibold', color)}>{word}</span></span>; })}
      </span>
    </button>
  );
};

/* ---------------- मोज़ेक ---------------- */
export const Mosaic: React.FC<Inner> = ({ head, when, good, rahu, hora, limb, till, moon, panchang, part, onTime, onSky }) => {
  const { say, num } = useSay();
  const time = (k: string, s: Span | null, style: React.CSSProperties) => (
    <button type="button" onClick={onTime} style={style} className={cn('col-span-2 flex flex-col justify-between rounded-[22px] p-3 text-left', LOOK_RING)}><span className="text-[0.9375rem] font-medium leading-tight">{k}</span><span><strong className="block text-[1.75rem] font-bold leading-none">{s ? num(clock(s.start)) : '–'}</strong><span className="text-[0.875rem]">{s ? part(s.start) : say('अब नहीं', 'none left')}</span></span></button>
  );
  return (
    <div data-hero="mosaic" className="grid auto-rows-[minmax(6.25rem,auto)] grid-cols-6 gap-2 px-3 text-text">
      <button type="button" onClick={onTime} className={cn('col-span-4 row-span-2 flex flex-col justify-between rounded-[26px] bg-solid p-4 text-left text-solid-fg', LOOK_RING)}><span className="text-base">{when}</span><span><strong className={cn('block font-extrabold leading-[1.08]', head.word.length > 7 ? 'text-[clamp(2rem,9.5vw,2.625rem)]' : 'text-[clamp(2.5rem,13.5vw,3.75rem)]')}>{head.word}</strong><span className="block pt-1 text-lg leading-snug">{num(head.text)}</span></span></button>
      {time(say('अच्छा समय', 'Good time'), good, LIT.go)}
      {time(say('राहुकाल', 'Rahu Kaal'), rahu, LIT.stop)}
      <button type="button" onClick={onSky} aria-label={num(say(`चाँद ${moon}% उजला`, `Moon ${moon}% lit`))} className={cn('col-span-2 flex flex-col items-center justify-center gap-1 rounded-[22px] bg-text p-2 text-page', LOOK_RING)}><Moon angle={panchang.moonPhaseAngle} className="h-14 w-14" /><span className="text-[0.9375rem] font-semibold">{num(`${moon}%`)}</span></button>
      <div className="col-span-4 flex flex-col justify-between rounded-[22px] bg-sheet p-3"><span className="text-[0.9375rem] text-dim">{say('तिथि', 'Tithi')}</span><span><strong className="block text-xl font-bold leading-snug">{limb('tithi')?.nameHi}</strong><span className="text-[0.9375rem] text-dim">{till(limb('tithi')?.endTimeMinutes)}</span></span></div>
      <div className="col-span-3 flex flex-col justify-between rounded-[22px] bg-tint p-3"><span className="text-[0.9375rem] text-dim">{say('नक्षत्र', 'Nakshatra')}</span><span><strong className="block text-lg font-bold leading-snug">{limb('nakshatra')?.nameHi}</strong><span className="text-[0.9375rem] text-dim">{till(limb('nakshatra')?.endTimeMinutes)}</span></span></div>
      <div className="col-span-3 flex flex-col justify-between rounded-[22px] bg-sheet p-3"><span className="text-[0.9375rem] text-dim">{hora ? say('अभी की होरा', 'The hour now') : say('योग', 'Yoga')}</span><span><strong className="block text-lg font-bold leading-snug">{hora ? hora.name : limb('yoga')?.nameHi}</strong><span className="text-[0.9375rem] text-dim">{till(hora ? hora.end : limb('yoga')?.endTimeMinutes)}</span></span></div>
    </div>
  );
};

/* ---------------- बातचीत ---------------- */
export const Chat: React.FC<Inner> = ({ head, when, good, rahu, limb, till, results, onTime, onSky }) => {
  const { say, num } = useSay();
  const range = useRange();
  const said = 'max-w-[88%] rounded-[18px] rounded-bl-[4px] bg-sheet px-3.5 py-2.5';
  const reply = (text: string, go: () => void) => <button type="button" onClick={go} className={cn('min-h-[44px] rounded-[18px] rounded-br-[4px] bg-solid px-4 text-base font-semibold text-solid-fg', LOOK_RING)}>{text}</button>;
  return (
    <div data-hero="chat" className="flex flex-col gap-2 px-3 text-text">
      <p className="mx-auto rounded-full bg-tint px-3 py-0.5 text-[0.875rem]">{when}</p>
      <div className="flex items-end gap-2"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-solid text-solid-fg"><Sun className="h-5 w-5" /></span><div className={said}><p className={cn('text-[clamp(2rem,10.5vw,2.75rem)] font-bold leading-[1.15]', head.color)}>{head.word}</p><p className="text-lg leading-snug">{num(head.text)}{say('।', '.')}</p></div></div>
      <div className="ml-11 flex flex-col items-start gap-2 text-[1.0625rem] leading-snug">
        <p className={said}>{good ? <>{say('अगला अच्छा समय', 'The next good time is')} <strong className="font-semibold text-go-lit">{range(good)}</strong> {say('है।', '')}</> : say('आज अब कोई साफ़ अच्छा समय नहीं बचा।', 'No clear good time is left today.')}{rahu && <> {say('राहुकाल', 'Rahu Kaal is')} <strong className="font-semibold text-stop-lit">{range(rahu)}</strong>{say(', तब नया काम न करें।', ', so start nothing new then.')}</>}</p>
        <p className={said}>{say('आज', 'Today is')} <strong className="font-semibold">{limb('tithi')?.nameHi}</strong> {num(till(limb('tithi')?.endTimeMinutes))}{say(', नक्षत्र ', ', nakshatra ')}<strong className="font-semibold">{limb('nakshatra')?.nameHi}</strong>{say('।', '.')}</p>
        {results.map((r) => <div key={r.id} className={said}><p className={cn('text-[0.9375rem] font-semibold', r.good ? 'text-go-lit' : 'text-stop-lit')}>{r.good ? say('आपके लिए अच्छा', 'Good for you') : say('इनमें संभलकर', 'Be careful with')}</p>{r.lines.map((l) => <p key={l}>{l}</p>)}</div>)}
      </div>
      <div className="flex flex-wrap justify-end gap-2">{reply(say('अच्छे समय दिखाओ', 'Show good times'), onTime)}{reply(say('चाँद कहाँ है?', 'Where is the Moon?'), onSky)}</div>
    </div>
  );
};

/* ---------------- झरोखा ---------------- */
const ARCH = 'M14 236V112C14 100 20 92 32 90C30 74 42 62 58 62C60 44 76 34 94 36C100 20 118 12 134 16C142 8 150 4 160 2C170 4 178 8 186 16C202 12 220 20 226 36C244 34 260 44 262 62C278 62 290 74 288 90C300 92 306 100 306 112V236Z';
/** आसमान का रंग समय से: भोर, दिन, साँझ, रात */
const skyOf = (m: number, rise: number, set: number): [string, string, string] =>
  m < rise - 40 || m > set + 50 ? ['#0E1638', '#2B3A78', '#0A1026'] : m < rise + 50 ? ['#7FA6D6', '#FFC59A', '#6B3A44'] : m > set - 50 ? ['#5B5FA8', '#FF9C63', '#4A2338'] : ['#58A6E0', '#D3ECFA', '#7A5148'];
export const Window: React.FC<Inner> = ({ head, when, good, rahu, minute, panchang, onTime, onSky }) => {
  const { say, num } = useSay();
  const range = useRange();
  const [rise, set] = [panchang.sunriseMinutes, panchang.sunsetMinutes];
  const m = minute ?? (rise + set) / 2;
  const up = m >= rise && m <= set;
  const span = up ? (m - rise) / (set - rise) : ((m < rise ? m + 1440 : m) - set) / (rise + 1440 - set);
  const a = Math.PI * (1 - span);
  const [x, y] = [160 + 116 * Math.cos(a), 196 - 124 * Math.sin(a)];
  const [top, low, land] = skyOf(m, rise, set);
  return (
    <div data-hero="window" className="px-3 text-center text-text">
      <button type="button" onClick={onSky} aria-label={up ? say('सूरज अभी यहाँ है। असली आसमान खोलें', 'The Sun is here now. Open the real sky') : say('रात है। असली आसमान खोलें', 'It is night. Open the real sky')} className={cn('mx-auto block w-full max-w-[380px]', LOOK_RING)}>
        <svg viewBox="0 0 320 244" className="block w-full" aria-hidden="true">
          <defs><linearGradient id="jh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient><clipPath id="jh-arch"><path d={ARCH} /></clipPath></defs>
          <g clipPath="url(#jh-arch)">
            <rect width="320" height="244" fill="url(#jh-sky)" />
            {!up && [[60, 90], [110, 58], [210, 54], [250, 96], [180, 92], [84, 130], [236, 138]].map(([p, q]) => <circle key={p} cx={p} cy={q} r="1.7" fill="#FFF6DE" />)}
            <path d="M44 196A116 124 0 0 1 276 196" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeDasharray="3 6" />
            {up ? <><circle cx={x} cy={y} r="22" fill="#FFF3C4" opacity="0.5" /><circle cx={x} cy={y} r="14" fill="#FFB81F" /></> : <circle cx={x} cy={y} r="12" fill="#FFF6DE" />}
            <path d="M0 244V206C40 196 66 200 92 204V190H100V182C100 172 114 166 114 158C114 166 128 172 128 182V190H136V206C180 196 240 192 320 206V244Z" fill={land} />
          </g>
          <path d={ARCH} fill="none" stroke="var(--app-solid)" strokeWidth="8" strokeLinejoin="round" />
          <path d="M6 240H314" stroke="var(--app-solid)" strokeWidth="8" strokeLinecap="round" />
        </svg>
      </button>
      <p className="-mt-0.5 flex justify-between px-2 text-[0.9375rem] text-dim"><span>{num(`${say('उदय', 'Rise')} ${clock(rise)}`)}</span><span>{when}</span><span>{num(`${say('अस्त', 'Set')} ${clock(set)}`)}</span></p>
      <p className={cn('look-serif text-[clamp(2.5rem,13vw,3.5rem)] leading-[1.25]', head.color)}>{head.word}</p>
      <p className="text-lg leading-snug">{num(head.text)}</p>
      <button type="button" onClick={onTime} className={cn('mt-3 grid w-full grid-cols-2 divide-x divide-line border-y border-line py-2', LOOK_RING)}>
        <span><span className="block text-[0.9375rem] text-dim">{say('अच्छा समय', 'Good time')}</span><strong className="text-xl font-semibold text-go-lit">{good ? range(good) : say('अब नहीं', 'None left')}</strong></span>
        <span><span className="block text-[0.9375rem] text-dim">{say('राहुकाल', 'Rahu Kaal')}</span><strong className="text-xl font-semibold text-stop-lit">{rahu ? range(rahu) : '–'}</strong></span>
      </button>
    </div>
  );
};
