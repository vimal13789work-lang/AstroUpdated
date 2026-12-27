/** My Universe के वे पन्ने जो माँगने पर ही खुलते हैं: आज रात, पास से, ग्रहण, दो आकाश, देखी सूची, टूर, क्विज़ */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_HI, RASHI_NAMES_EN } from '../../lib/jyotishCore';
import { dirWord, viewAt } from '../../lib/pointSky';
import { closeFacts, eclipseAt, moonPhase, nextEclipses, tonight, type Eclipse } from '../../lib/skyEvents';
import { cn } from '../../lib/utils';
import type { PlanetKey } from '../../lib/vedicKundali';
import { useSay } from '../app/kit';
import { drawSky, type Pick } from './draw';
import { bestScore, putScore } from '../../lib/skyStore';
import type { Level } from './Plus';
import { makeScene } from './scene';
import { NAK_SYMBOLS } from './symbols';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
const SHEET_RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
export interface Words { hour: (t: number) => string; day: (t: number, year?: boolean) => string }
const pName = (k: PlanetKey, isEn: boolean) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]);

/* ------------------------------ आज रात ------------------------------ */
export const Tonight: React.FC<{ ms: number; city: CityLocation; words: Words; onGo: (t: number, p: Pick) => void }> = ({ ms, city, words, onGo }) => {
  const { isEn, say, num } = useSay();
  const list = useMemo(() => tonight(ms, city), [ms, city]);
  const phase = useMemo(() => moonPhase(ms), [ms]);
  if (!list.length) return <p className="text-lg leading-snug">{say('आज रात कोई ग्रह साफ़ नहीं दिखेगा।', 'No planet is easy to see tonight.')}</p>;
  return (
    <>
      <ul data-tonight className="divide-y divide-line">
        {list.slice(0, 3).map((t) => (
          <li key={t.key}>
            <button type="button" onClick={() => onGo(t.best, { kind: 'planet', key: t.key })} className={cn('flex min-h-[60px] w-full items-center gap-3 py-2 text-left', SHEET_RING)}>
              <span className="min-w-0 flex-1">
                <strong className="block text-lg font-bold leading-snug">{pName(t.key, isEn)}</strong>
                <span className="block text-base leading-snug text-dim">{num(`${t.early && t.late ? say('पूरी रात', 'All night') : t.early ? say(`${words.hour(t.to)} तक`, `Until ${words.hour(t.to)}`) : t.late ? say(`${words.hour(t.from)} से उजाला होने तक`, `From ${words.hour(t.from)} till dawn`) : say(`${words.hour(t.from)} से ${words.hour(t.to)}`, `${words.hour(t.from)} to ${words.hour(t.to)}`)}, ${say(`सबसे ऊपर ${words.hour(t.best)}`, `highest at ${words.hour(t.best)}`)}, ${dirWord(t.az, isEn)}`)}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-base leading-snug text-dim">{num(say(`चाँद ${Math.round(phase.lit * 100)}% चमका है। अगली पूर्णिमा ${words.day(phase.full)}। बादल न हों तो बिना दूरबीन के दिखेंगे।`, `The Moon is ${Math.round(phase.lit * 100)}% lit. Next full moon: ${words.day(phase.full)}. No telescope needed if the sky is clear.`))}</p>
    </>
  );
};

/* ------------------------------ पास से ------------------------------ */
const LOOK: Partial<Record<PlanetKey, { base: string; bands: [number, number, string][] }>> = {
  jupiter: { base: '#D9B48A', bands: [[-0.78, 0.16, '#B98F68'], [-0.36, 0.2, '#9C6440'], [-0.06, 0.12, '#EAD3AE'], [0.16, 0.2, '#A66B45'], [0.5, 0.12, '#C49A72'], [0.76, 0.2, '#B08762']] },
  saturn: { base: '#DDC48E', bands: [[-0.6, 0.18, '#C9AE76'], [-0.2, 0.16, '#E9D6A6'], [0.2, 0.18, '#CDB27C'], [0.6, 0.2, '#BFA26B']] },
  venus: { base: '#F3E6BF', bands: [[-0.4, 0.3, '#E8D7A6'], [0.3, 0.3, '#EAD9AB']] },
  mars: { base: '#C8613C', bands: [[-0.96, 0.18, '#F4EDE6'], [-0.1, 0.24, '#8E3F28'], [0.35, 0.18, '#A84D30']] },
  mercury: { base: '#A79B8E', bands: [[-0.3, 0.2, '#8F8478'], [0.4, 0.22, '#8B8074']] },
  moon: { base: '#E4E5E8', bands: [] },
};
const MARIA: [number, number, number, number][] = [[-0.38, -0.36, 0.3, 0.25], [0.12, -0.42, 0.2, 0.17], [0.34, -0.14, 0.22, 0.17], [0.68, -0.26, 0.11, 0.15], [-0.62, 0.06, 0.2, 0.42], [-0.16, 0.36, 0.22, 0.17]];
const MOON_NAMES = { io: ['आयो', 'Io'], europa: ['यूरोपा', 'Europa'], ganymede: ['गैनिमीड', 'Ganymede'], callisto: ['कैलिस्टो', 'Callisto'] } as const;
export const CLOSE_KEYS: PlanetKey[] = ['moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

export const CloseUp: React.FC<{ planet: PlanetKey; ms: number; /** पट्टी के अंदर: किनारे से किनारे, बिना शब्द */ bare?: boolean }> = ({ planet, ms, bare = false }) => {
  const { isEn, say, num } = useSay();
  const id = useId().replace(/:/g, '');
  const n = useMemo(() => closeFacts(planet, ms), [planet, ms]);
  const look = LOOK[planet];
  if (!n || !look) return null;
  const R = planet === 'saturn' ? 46 : 78;
  const [cx, cy] = [180, planet === 'saturn' ? 78 : 92];
  const H = cy * 2;
  // चमका हिस्सा: आधा गोला और बीच की किनारी; भरा दिखे तो पूरा
  const edge = R * (1 - 2 * n.lit);
  const waxing = planet !== 'moon' || moonPhase(ms).waxing;
  const lit = n.lit > 0.985 ? null : `M0 ${-R}A${R} ${R} 0 0 0 0 ${R}A${Math.abs(edge)} ${R} 0 0 ${edge > 0 ? 0 : 1} 0 ${-R}Z`;
  const tilt = Math.sin((Math.abs(n.ring) * Math.PI) / 180);
  const ring = (front: boolean) => [[1.28, 1.5, '#8F7D59'], [1.54, 1.94, '#D9C594'], [2.03, 2.25, '#B7A476']].map(([a, b, c]) => {
    const m = ((a as number) + (b as number)) / 2;
    const rx = R * m;
    const ry = Math.max(0.8, rx * tilt);
    return <path key={String(a)} d={`M${-rx} 0A${rx} ${ry} 0 0 ${front ? 0 : 1} ${rx} 0`} fill="none" stroke={c as string} strokeWidth={Math.max(1.2, R * ((b as number) - (a as number)) * Math.max(0.25, tilt * 1.6))} />;
  });
  const far = n.far >= 1e7 ? num(say(`${(n.far / 1e7).toFixed(n.far > 1e8 ? 0 : 1)} करोड़ किमी`, `${(n.far / 1e6).toFixed(0)} million km`)) : num(say(`${(n.far / 1e5).toFixed(2)} लाख किमी`, `${Math.round(n.far / 1000)},000 km`));
  return (
    <div data-close={planet} className={cn('flex flex-col', !bare && 'gap-3')}>
      <svg viewBox={`0 0 360 ${H}`} className={cn('w-full bg-black', !bare && 'rounded-2xl')} role="img" aria-label={say(`${pName(planet, false)}, दूरबीन जैसा चित्र`, `${pName(planet, true)}, as through a telescope`)}>
        <defs>
          <clipPath id={`${id}c`}><circle r={R} /></clipPath>
          <radialGradient id={`${id}s`} cx="0.42" cy="0.4" r="0.62"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></radialGradient>
        </defs>
        <g transform={`translate(${cx} ${cy})`}>
          {planet === 'saturn' && ring(false)}
          <g clipPath={`url(#${id}c)`}>
            <circle r={R} fill={look.base} />
            {look.bands.map(([y, h, c]) => <ellipse key={y} cx="0" cy={y * R} rx={R * 1.1} ry={(h * R) / 2} fill={c} opacity="0.75" />)}
            {planet === 'jupiter' && <ellipse cx={R * 0.35} cy={R * 0.34} rx={R * 0.17} ry={R * 0.09} fill="#B5482F" />}
            {planet === 'moon' && MARIA.map(([x, y, a, b]) => <ellipse key={x} cx={x * R} cy={y * R} rx={a * R} ry={b * R} fill="#9A9DA6" opacity="0.6" />)}
            {lit && <path d={lit} transform={waxing ? undefined : 'scale(-1 1)'} fill="#04060C" opacity="0.93" />}
            <circle r={R} fill={`url(#${id}s)`} />
          </g>
          {planet === 'saturn' && ring(true)}
        </g>
      </svg>
      {n.moons.length > 0 && (
        <svg viewBox="0 0 360 74" className={cn('w-full bg-black', !bare && 'rounded-2xl')} role="img" aria-label={say('बृहस्पति के चार बड़े चाँद इस समय कहाँ हैं', 'Where Jupiter’s four big moons are now')}>
          <circle cx="180" cy="36" r="6.200" fill="#D9B48A" />
          {[...n.moons].sort((a, b) => a.x - b.x).map((m, i) => !m.hidden && (
            <g key={m.id}>
              <circle cx={180 + m.x * 6.2} cy={36 - m.y * 6.2} r="2.600" fill="#FFFFFF" />
              <text x={Math.max(26, Math.min(334, 180 + m.x * 6.2))} y={i % 2 ? 66 : 14} textAnchor="middle" fontSize="13" fontWeight="600" fill="#FFE6A8">{MOON_NAMES[m.id][isEn ? 1 : 0]}</text>
            </g>
          ))}
        </svg>
      )}
      {!bare && <p className="text-lg leading-snug">
        {say(`पृथ्वी से ${far} दूर।`, `${far} from Earth.`)}{' '}
        {planet === 'jupiter' && say('छोटी पट्टी में चारों बड़े चाँद अपनी इसी समय की जगह पर हैं।', 'The strip shows its four big moons where they are right now.')}
        {planet === 'saturn' && num(say(`छल्ले अभी ${Math.abs(n.ring).toFixed(0)}° झुके दिखते हैं।`, `The rings now look tilted by ${Math.abs(n.ring).toFixed(0)}°.`))}
        {planet !== 'jupiter' && planet !== 'saturn' && num(say(`इसका ${Math.round(n.lit * 100)}% हिस्सा चमका दिखता है।`, `${Math.round(n.lit * 100)}% of it looks lit.`))}
      </p>}
      <p className={bare ? 'px-3.5 pt-2 text-[0.8125rem] leading-snug text-[#AEB9DE]' : 'text-base leading-snug text-dim'}>{say('रंग और धारियाँ चित्र हैं; कला, झुकाव और चाँद की जगह असली गिनती से।', 'Colours and bands are drawn; phase, tilt and moon positions are calculated.')}</p>
    </div>
  );
};

/* ------------------------------ ग्रहण ------------------------------ */
const TYPE = { partial: ['आंशिक', 'Partial'], annular: ['वलयाकार', 'Annular'], total: ['पूर्ण', 'Total'] } as const;
export const EclipseShow: React.FC<{ ms: number; city: CityLocation; words: Words }> = ({ ms, city, words }) => {
  const { isEn, say, num } = useSay();
  const list = useMemo(() => nextEclipses(ms, city), [ms, city]);
  const [i, setI] = useState(0);
  const e = list[i] as Eclipse | undefined;
  const [part, setPart] = useState(0.5);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => setPart((p) => (p >= 1 ? 1 : Math.min(1, p + 0.006))), 60);
    return () => window.clearInterval(t);
  }, [run]);
  useEffect(() => { if (part >= 1) setRun(false); }, [part]);
  const id = useId().replace(/:/g, '');
  if (!e) return <p className="text-lg">{say('अगले 12 साल में आपके शहर से कोई ग्रहण नहीं दिखेगा।', 'No eclipse is visible from your city in the next 12 years.')}</p>;
  const t = e.start + (e.end - e.start) * part;
  const q = eclipseAt(e.kind, t, city);
  const k = e.kind === 'sun' ? 260 : 86;
  const [cx, cy] = [180, 110];
  const [mx, my] = [cx + q.x * k, cy - q.y * k];
  const cityName = (isEn ? city.nameEn ?? city.nameHi : city.nameHi).split(' (')[0];
  const all = e.upAt.start && e.upAt.end;
  return (
    <div data-eclipse className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        {list.map((x, j) => <button key={x.peak} type="button" aria-pressed={i === j} onClick={() => { setI(j); setPart(0.5); setRun(false); }} className={cn('min-h-[60px] rounded-xl border px-1.5 py-1.5 text-base leading-tight', SHEET_RING, i === j ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet text-text')}>{x.kind === 'sun' ? say('सूर्य ग्रहण', 'Solar') : say('चंद्र ग्रहण', 'Lunar')}<span className="block text-[0.9375rem] font-medium">{words.day(x.peak, true)}</span></button>)}
      </div>
      <svg viewBox="0 0 360 220" className="w-full rounded-2xl" role="img" aria-label={say('ग्रहण इस पल कैसा दिखेगा', 'How the eclipse looks at this moment')} style={{ background: e.kind === 'sun' ? '#1B4E93' : '#000' }}>
        <defs><clipPath id={`${id}m`}><circle cx={mx} cy={my} r={q.moon * k} /></clipPath></defs>
        {e.kind === 'sun' ? (
          <><circle cx={cx} cy={cy} r={q.sun * k} fill="#FFE07A" /><circle cx={mx} cy={my} r={q.moon * k} fill="#1B4E93" /><circle cx={mx} cy={my} r={q.moon * k} fill="none" stroke="#fff" strokeOpacity="0.35" strokeDasharray="3 5" /></>
        ) : (
          <>
            <circle cx={cx} cy={cy} r={q.umbra * k} fill="none" stroke="#C0563C" strokeOpacity="0.6" strokeDasharray="4 5" />
            <text x={cx} y={Math.min(214, cy + q.umbra * k + 17)} textAnchor="middle" fontSize="13" fill="#C98A78">{say('पृथ्वी की छाया', 'Earth’s shadow')}</text>
            <g clipPath={`url(#${id}m)`}><circle cx={mx} cy={my} r={q.moon * k} fill="#EEF0F6" /><circle cx={cx} cy={cy} r={q.penumbra * k} fill="#000" opacity="0.22" /><circle cx={cx} cy={cy} r={q.umbra * k} fill="#6A2414" opacity="0.93" /></g>
          </>
        )}
      </svg>
      <div className="flex items-center gap-3">
        <button type="button" data-eclipse-play onClick={() => { if (part >= 1) setPart(0); else if (!run && part === 0.5) setPart(0); setRun((v) => !v); }} aria-label={run ? say('रोकें', 'Pause') : say('चलाएँ', 'Play')} className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-solid text-solid-fg', SHEET_RING)}>{run ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}</button>
        <input type="range" min={0} max={1000} value={Math.round(part * 1000)} onChange={(ev) => { setRun(false); setPart(Number(ev.target.value) / 1000); }} aria-label={say('ग्रहण का समय', 'Time of the eclipse')} aria-valuetext={words.hour(t)} className="h-11 min-w-0 flex-1 accent-[var(--app-solid)]" />
        <span className="w-[92px] shrink-0 text-right text-base font-bold">{words.hour(t)}</span>
      </div>
      <p className="text-lg leading-snug">{num(say(`${TYPE[e.type][0]} ग्रहण, ${words.hour(e.start)} से ${words.hour(e.end)}। बीच में ${Math.round(e.cover * 100)}% ढका।`, `${TYPE[e.type][1]} eclipse, ${words.hour(e.start)} to ${words.hour(e.end)}. ${Math.round(e.cover * 100)}% covered at the peak.`))} {all ? say(`${cityName} से शुरू से अंत तक दिखेगा।`, `Fully visible from ${cityName}.`) : say(`${cityName} से कुछ हिस्सा दिखेगा।`, `Partly visible from ${cityName}.`)}</p>
      {e.kind === 'sun' && <p className="text-lg font-bold leading-snug text-text">{say('सूरज को बिना ग्रहण वाले चश्मे के कभी न देखें।', 'Never look at the Sun without eclipse glasses.')}</p>}
    </div>
  );
};

/* ------------------------------ जन्म और आज ------------------------------ */
const Dome: React.FC<{ ms: number; city: CityLocation; birthNak: number | null; title: string; when: string }> = ({ ms, city, birthNak, title, when }) => {
  const { isEn, num } = useSay();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    [c.width, c.height] = [640, 640];
    const draw = () => drawSky(c.getContext('2d')!, { lens: { view: viewAt(180, 90), w: 320, h: 320, fov: 206 }, dpr: 2, scene: makeScene(ms, city, birthNak, isEn, num), layers: { grid: false, naks: true, ground: true, light: false, names: true, red: false, mark: false, auto: false, me: false, house: false, panch: false, lines: false, stars: false, year: false, planets: true, rashi: true }, picked: null, looks: [], dome: true, black: true });
    draw();
  }, [ms, city, birthNak, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  return <figure className="min-w-0 rounded-2xl bg-black p-1.5 text-white"><figcaption className="px-1.5 pt-1 text-base font-bold leading-tight">{title}<span className="block text-[0.9375rem] font-medium text-[#CFD8F5]">{when}</span></figcaption><canvas ref={ref} role="img" aria-label={title} className="aspect-square w-full" /></figure>;
};
export const TwoSkies: React.FC<{ birth: { ms: number; city: CityLocation }; now: number; city: CityLocation; birthNak: number | null; words: Words; birthWhen: string }> = ({ birth, now, city, birthNak, words, birthWhen }) => {
  const { isEn, say, num } = useSay();
  const rows = useMemo(() => {
    const [a, b] = [makeScene(birth.ms, birth.city, null, isEn, num), makeScene(now, city, null, isEn, num)];
    return a.bodies.map((p) => ({ key: p.key, name: p.name, from: a.alts[p.key].rashi, to: b.alts[p.key].rashi }));
  }, [birth, now, city, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const r = (i: number) => (isEn ? RASHI_NAMES_EN[i].split(' ')[0] : RASHI_NAMES_HI[i]);
  return (
    <div data-two className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2.5 min-[430px]:grid-cols-2">
        <Dome ms={birth.ms} city={birth.city} birthNak={birthNak} title={say('जब आप जन्मे', 'When you were born')} when={birthWhen} />
        <Dome ms={now} city={city} birthNak={birthNak} title={say('अभी', 'Now')} when={`${words.day(now)}, ${words.hour(now)}`} />
      </div>
      <table className="w-full text-left text-base leading-snug">
        <thead><tr className="text-dim"><th className="py-1 font-medium">{say('ग्रह', 'Planet')}</th><th className="py-1 font-medium">{say('जन्म में', 'At birth')}</th><th className="py-1 font-medium">{say('अभी', 'Now')}</th></tr></thead>
        <tbody>{rows.map((x) => <tr key={x.key} className="border-t border-line"><th className="py-1.5 font-bold">{x.name}</th><td>{r(x.from)}</td><td className={x.from === x.to ? 'font-bold' : ''}>{r(x.to)}{x.from === x.to && <span className="font-medium text-dim"> {say('(वहीं)', '(same)')}</span>}</td></tr>)}</tbody>
      </table>
    </div>
  );
};

/* ------------------------------ मैंने देखा ------------------------------ */
export const SEEN_PLANETS: PlanetKey[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export const SeenList: React.FC<{ seen: string[]; onGo: (p: Pick) => void }> = ({ seen, onGo }) => {
  const { isEn, say, num } = useSay();
  const all = SEEN_PLANETS.length + 27;
  const chip = (id: string, label: string, p: Pick) => {
    const on = seen.includes(id);
    return <button key={id} type="button" onClick={() => onGo(p)} className={cn('inline-flex min-h-[44px] items-center gap-1 rounded-full border px-3 text-base', SHEET_RING, on ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet text-text')}>{on && <Check className="h-4 w-4" aria-hidden="true" />}{label}{on && <span className="sr-only">{say(', देखा', ', seen')}</span>}</button>;
  };
  return (
    <div data-seen-list className="flex flex-col gap-3">
      <p className="text-lg font-bold">{num(say(`${all} में से ${seen.length} देखे`, `${seen.length} of ${all} seen`))}</p>
      <div className="h-2.5 overflow-hidden rounded-full bg-tint" aria-hidden="true"><div className="h-full rounded-full bg-sun" style={{ width: `${(seen.length / all) * 100}%` }} /></div>
      <p className="text-base leading-snug text-dim">{say('नाम छूकर उसे आसमान में ढूँढें, फिर उसके कार्ड में "देखा" दबाएँ। राहु और केतु आँख से दिखते ही नहीं, इसलिए सूची में नहीं हैं।', 'Tap a name to find it in the sky, then tap "Seen" on its card. Rahu and Ketu cannot be seen, so they are not listed.')}</p>
      <div className="flex flex-wrap gap-2">{SEEN_PLANETS.map((k) => chip(k, pName(k, isEn), { kind: 'planet', key: k }))}</div>
      <div className="flex flex-wrap gap-2">{NAKSHATRA_NAMES_HI.map((h, i) => chip(`n${i}`, isEn ? NAKSHATRA_NAMES_EN[i] : h, { kind: 'nak', i }))}</div>
    </div>
  );
};

/* ------------------------------ टूर और क्विज़: आसमान के ऊपर पट्टी ------------------------------ */
const PANEL = 'absolute inset-x-3 bottom-3 z-20 mx-auto max-w-[480px] rounded-[20px] border border-white/[0.14] bg-[#0A1024]/[0.93] px-3.5 py-3 text-white shadow-[0_10px_36px_rgba(0,0,0,.55)] mb-[env(safe-area-inset-bottom)]';
export interface Stop { text: string; go: () => void }
export const Tour: React.FC<{ stops: Stop[]; onEnd: () => void; onSay: (t: string) => void }> = ({ stops, onEnd, onSay }) => {
  const { say, num } = useSay();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => { stops[i].go(); onSay(stops[i].text); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (hold || i === stops.length - 1) return;
    const t = window.setTimeout(() => setI((v) => v + 1), 8500);
    return () => window.clearTimeout(t);
  }, [i, hold, stops.length]);
  const last = i === stops.length - 1;
  return (
    <section data-tour className={PANEL} aria-label={say('एक मिनट का टूर', 'One-minute tour')}>
      <div className="flex gap-1" aria-hidden="true">{stops.map((_, j) => <span key={j} className={cn('h-1 flex-1 rounded-full', j <= i ? 'bg-[#FFC93C]' : 'bg-white/20')} />)}</div>
      <p aria-live="polite" className="mt-2.5 min-h-[2.75rem] text-base leading-snug">{num(stops[i].text)}</p>
      <div className="mt-1.5 flex items-center justify-between">
        <button type="button" onClick={onEnd} className={cn('min-h-[44px] rounded-full px-3 text-base text-[#CFD8F5]', RING)}>{last ? '' : say('छोड़ें', 'Skip')}</button>
        <div className="flex items-center gap-2">
          {!last && <button type="button" onClick={() => setHold((v) => !v)} aria-label={hold ? say('चलाएँ', 'Play') : say('रोकें', 'Pause')} className={cn('flex h-11 w-11 items-center justify-center rounded-full', RING)}>{hold ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}</button>}
          <button type="button" data-tour-next onClick={() => (last ? onEnd() : setI(i + 1))} className={cn('min-h-[44px] rounded-full bg-[#FFC93C] px-5 text-base font-bold text-[#141B4D]', RING)}>{last ? say('ठीक है', 'Done') : say('आगे', 'Next')}</button>
        </div>
      </div>
    </section>
  );
};

/** हर सवाल में एक सही और तीन गलत नाम; total = कुल कितनी चीज़ें */
export function makeQuiz(up: number[], n = 5, total = 27): { ask: number; options: number[] }[] {
  const mix = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const all = Array.from({ length: total }, (_, i) => i);
  const pool = up.length >= n ? up : all;
  return mix(pool).slice(0, n).map((ask) => ({ ask, options: mix([ask, ...mix(all.filter((i) => i !== ask)).slice(0, 3)]) }));
}
export const Quiz: React.FC<{ level: Level; bank: Pick[]; up: number[]; nameOf: (p: Pick) => string; onAsk: (p: Pick, shown: boolean) => void; onEnd: () => void }> = ({ level, bank, up, nameOf, onAsk, onEnd }) => {
  const { isEn, say, num } = useSay();
  const [round, setRound] = useState(() => makeQuiz(up, 5, bank.length));
  const [i, setI] = useState(0);
  const [got, setGot] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [fresh, setFresh] = useState(false);
  const q = round[i];
  useEffect(() => { if (q) onAsk(bank[q.ask], got !== null); else setFresh(putScore(level, score)); }, [q, got]); // eslint-disable-line react-hooks/exhaustive-deps
  const ask = { planet: say('घेरे वाला ग्रह कौन सा है?', 'Which planet is circled?'), rashi: say('पीली पट्टी कौन सी राशि है?', 'Which sign is yellow?'), nak: say('पीला नक्षत्र कौन सा है?', 'Which nakshatra is yellow?'), star: say('घेरे वाला तारा कौन सा है?', 'Which star is circled?') }[level];
  const extra = (p: Pick) => (p.kind === 'nak' ? say(`चिह्न ${NAK_SYMBOLS[p.i].hi}।`, `Symbol: ${NAK_SYMBOLS[p.i].en}.`) : '');
  return (
    <section data-quiz={level} className={PANEL} aria-label={ask}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-base font-bold leading-snug">{q ? num(`${ask} ${i + 1}/${round.length}`) : num(say(`${round.length} में से ${score} सही। ${fresh ? 'नया रिकॉर्ड!' : `सबसे अच्छा ${bestScore(level)}।`}`, `${score} of ${round.length} right. ${fresh ? 'A new best!' : `Best ${bestScore(level)}.`}`))}</p>
        <button type="button" onClick={onEnd} aria-label={say('बंद करें', 'Close')} className={cn('-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full', RING)}><X className="h-5 w-5" aria-hidden="true" /></button>
      </div>
      {q ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((n) => <button key={n} type="button" data-option={n} disabled={got !== null} onClick={() => { setGot(n); if (n === q.ask) setScore((v) => v + 1); }} className={cn('min-h-[44px] rounded-xl px-2 text-base font-semibold', RING, got === null ? 'bg-white/[0.12]' : n === q.ask ? 'bg-[#1E8E5A]' : n === got ? 'bg-[#B3323A]' : 'bg-white/[0.06] text-white/70')}>{nameOf(bank[n])}</button>)}
          </div>
          <div aria-live="polite">{got !== null && (
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-base leading-snug">{got === q.ask ? say('सही!', 'Right!') : isEn ? `It is ${nameOf(bank[q.ask])}.` : `यह ${nameOf(bank[q.ask])} है।`} {extra(bank[q.ask])}</p>
              <button type="button" data-quiz-next onClick={() => { setGot(null); setI(i + 1); }} className={cn('min-h-[44px] shrink-0 rounded-full bg-[#FFC93C] px-5 text-base font-bold text-[#141B4D]', RING)}>{say('आगे', 'Next')}</button>
            </div>
          )}</div>
        </>
      ) : (
        <button type="button" onClick={() => { setRound(makeQuiz(up, 5, bank.length)); setI(0); setScore(0); setFresh(false); }} className={cn('mt-1 min-h-[44px] w-full rounded-full bg-[#FFC93C] px-5 text-base font-bold text-[#141B4D]', RING)}>{say('फिर खेलें', 'Play again')}</button>
      )}
    </section>
  );
};
