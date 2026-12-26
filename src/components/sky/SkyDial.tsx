/** 3D राशि चक्र: पीछे का 360° चार्ट स्थिर रहता है; ग्रह चुनने पर सिर्फ़ उसकी दृष्टि चमकती है। उँगली से घुमाने पर ही घूमता है */
import React, { useMemo, useRef, useState } from 'react';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { DIAL, dialPoint, placeNames, seatPlanets } from '../../lib/skyDial';
import type { PlanetKey } from '../../lib/vedicKundali';
import { useSay } from '../app/kit';
import { PLANET_SIZE } from './planetLook';
import { BallPaint } from './SkyBalls';

export interface DialPlanet { key: PlanetKey; lon: number; rashi: number; name: string }
const path = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const arc = (from: number, to: number, r: number, front: number) => Array.from({ length: 11 }, (_, k) => dialPoint(from + ((to - from) * k) / 10, r, front));

export const SkyDial: React.FC<{ planets: DialPlanet[]; selected: PlanetKey; onSelect: (k: PlanetKey) => void; looks: number[] }> = ({ planets, selected, onSelect, looks }) => {
  const { isEn, say, num } = useSay();
  const me = planets.find((p) => p.key === selected)!;
  const seats = useMemo(() => seatPlanets(planets), [planets]);
  const [front, setFront] = useState(180); // मेष 0° सबसे ऊपर
  const now = useRef(front);
  const turn = (v: number) => { now.current = v; setFront(v); };

  const drag = useRef<{ x: number; front: number; moved: boolean } | null>(null);
  const box = useRef<SVGSVGElement>(null);

  const balls = planets.map((p) => {
    const [x, y] = dialPoint(p.lon, seats[p.key], front);
    return { ...p, x, y: y - 6, floor: y, r: PLANET_SIZE[p.key] };
  }).sort((a, b) => a.y - b.y);
  const names = placeNames([
    { id: 'me', x: DIAL.cx, y: DIAL.cy, r: 15, w: 34 },
    ...[...balls].sort((a, b) => Number(b.key === selected) - Number(a.key === selected)).map((b) => ({ id: b.key, x: b.x, y: b.y, r: b.key === selected ? b.r + 6 : b.r, w: b.name.length * (isEn ? 8 : 8.5) + 6 })),
  ], RASHI_NAMES_HI.map((_, i): [number, number, number, number] => {
    const [x, y] = dialPoint(i * 30 + 15, (DIAL.outer + DIAL.inner) / 2, front);
    return [x - 25, y - 10, x + 25, y + 10];
  }));
  const from = balls.find((b) => b.key === selected)!;

  return (
    <svg
      ref={box}
      data-sky-dial={Math.round(((front % 360) + 360) % 360)}
      data-no-swipe
      viewBox="0 0 390 342"
      className="mx-auto block w-full max-w-[520px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      role="group"
      aria-label={say('राशि चक्र, उँगली से घुमाएँ', 'Zodiac wheel, drag to turn')}
      onPointerDown={(e) => { drag.current = { x: e.clientX, front: now.current, moved: false }; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (!d.moved && Math.abs(dx) < 6) return;
        if (!d.moved) { d.moved = true; box.current?.setPointerCapture(e.pointerId); }
        turn(d.front - (dx / (box.current?.clientWidth || 390)) * 150);
      }}
      onPointerUp={() => { window.setTimeout(() => { drag.current = null; }, 0); }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <defs>
        <BallPaint id="dial" />
        <radialGradient id="dial-earth" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#C4ECFF" /><stop offset="0.5" stopColor="#3C9BE0" /><stop offset="1" stopColor="#0D3F78" /></radialGradient>
      </defs>
      <ellipse cx={DIAL.cx} cy={DIAL.cy + 13} rx={DIAL.outer} ry={DIAL.outer * DIAL.tilt} fill="color-mix(in srgb, var(--app-ink-soft) 55%, #000)" />
      {RASHI_NAMES_HI.map((hi, i) => {
        const [a, b] = [i * 30, i * 30 + 30];
        const lit = looks.includes(i);
        const home = i === me.rashi;
        const [x, y] = dialPoint(a + 15, (DIAL.outer + DIAL.inner) / 2, front);
        return (
          <g key={hi} data-rashi={i} data-lit={lit || undefined}>
            <path d={path([...arc(a, b, DIAL.inner, front), [DIAL.cx, DIAL.cy]])} fill={i % 2 ? 'color-mix(in srgb, var(--app-ink) 88%, #fff)' : 'color-mix(in srgb, var(--app-ink) 82%, #fff)'} />
            <path d={path([...arc(a, b, DIAL.outer, front), ...arc(b, a, DIAL.inner, front)])} fill={lit ? 'var(--app-sun)' : home ? '#FFFFFF' : 'color-mix(in srgb, var(--app-ink-soft) 86%, #fff)'} stroke="var(--app-ink)" strokeWidth="1.5" />
            <text x={x} y={y + 5.5} textAnchor="middle" fontSize={isEn ? 12 : 17} fontWeight="700" fill={lit ? 'var(--app-sun-fg)' : home ? '#0B1130' : '#FFFFFF'}>{isEn ? RASHI_NAMES_EN[i].split(' ')[0] : hi}</text>
          </g>
        );
      })}
      <g data-degrees stroke="#FFFFFF">
        {Array.from({ length: 72 }, (_, i) => {
          const [a, b] = [dialPoint(i * 5, DIAL.outer, front), dialPoint(i * 5, DIAL.outer + (i % 6 ? (i % 2 ? 3 : 5) : 7), front)];
          return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={i % 6 ? 0.8 : 1.6} opacity={i % 6 ? 0.55 : 1} />;
        })}
      </g>
      <g fontSize="12" fontWeight="600" fill="#FFFFFF" textAnchor="middle">
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = dialPoint(i * 30, DIAL.outer + 17, front); return <text key={i} x={x} y={y + 4}>{num(`${i * 30}°`)}</text>; })}
      </g>
      {balls.map((b) => { const [x, y] = dialPoint(b.lon, DIAL.inner, front); return <line key={b.key} data-at={b.key} x1={b.x} y1={b.floor} x2={x} y2={y} stroke="#FFFFFF" strokeWidth={b.key === selected ? 2 : 1} opacity={b.key === selected ? 1 : 0.35} />; })}
      {looks.map((r) => <path key={r} d={path([[from.x, from.floor], ...arc(r * 30 + 3, r * 30 + 27, DIAL.inner, front)])} fill="var(--app-sun)" opacity="0.32" />)}
      <circle cx={DIAL.cx} cy={DIAL.cy} r="15" fill="url(#dial-earth)" />
      {balls.map((b) => (
        <g key={b.key} data-ball={b.key} onClick={() => { if (!drag.current?.moved) onSelect(b.key); }}>
          <ellipse cx={b.x} cy={b.floor + b.r * 0.55} rx={b.r * 0.9} ry={b.r * 0.35} fill="#000" opacity="0.4" />
          <circle cx={b.x} cy={b.y} r="23" fill="transparent" />
          {b.key === selected && <circle cx={b.x} cy={b.y} r={b.r + 5} fill="none" stroke="#FFFFFF" strokeWidth="3" />}
          <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#dial-${b.key})`} />
        </g>
      ))}
      <g fontSize={isEn ? 13 : 15} fontWeight="700" fill="#FFFFFF" stroke="var(--app-ink)" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke" textAnchor="middle" pointerEvents="none">
        <text x={names.me[0]} y={names.me[1]}>{say('आप', 'You')}</text>
        {balls.map((b) => <text key={b.key} x={names[b.key][0]} y={names[b.key][1]}>{b.name}</text>)}
      </g>
    </svg>
  );
};
