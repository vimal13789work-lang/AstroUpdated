import React from 'react';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_SHORT_EN } from '../kundali/KundaliChartVisuals';
import { useSay } from '../app/kit';

export interface ChartPlanet { key: PlanetKey; shortHi: string; retro: boolean }
/** houses[0] = पहला भाव */
export interface ChartHouse { rashiNumber: number; planets: ChartPlanet[] }

const S = 100;
const [L, M, H] = [0, S / 2, S];
const Q = S / 4;
const SHAPE: { d: string; x: number; y: number; big: boolean }[] = [
  { d: `M${M} ${L}L${3 * Q} ${Q}L${M} ${M}L${Q} ${Q}Z`, x: M, y: Q, big: true },
  { d: `M${L} ${L}L${M} ${L}L${Q} ${Q}Z`, x: Q, y: 9.5, big: false },
  { d: `M${L} ${L}L${Q} ${Q}L${L} ${M}Z`, x: 9, y: Q, big: false },
  { d: `M${L} ${M}L${Q} ${Q}L${M} ${M}L${Q} ${3 * Q}Z`, x: Q, y: M, big: true },
  { d: `M${L} ${M}L${Q} ${3 * Q}L${L} ${H}Z`, x: 9, y: 3 * Q, big: false },
  { d: `M${L} ${H}L${Q} ${3 * Q}L${M} ${H}Z`, x: Q, y: 90, big: false },
  { d: `M${M} ${H}L${Q} ${3 * Q}L${M} ${M}L${3 * Q} ${3 * Q}Z`, x: M, y: 3 * Q, big: true },
  { d: `M${M} ${H}L${3 * Q} ${3 * Q}L${H} ${H}Z`, x: 3 * Q, y: 90, big: false },
  { d: `M${H} ${H}L${3 * Q} ${3 * Q}L${H} ${M}Z`, x: 91, y: 3 * Q, big: false },
  { d: `M${H} ${M}L${3 * Q} ${3 * Q}L${M} ${M}L${3 * Q} ${Q}Z`, x: 3 * Q, y: M, big: true },
  { d: `M${H} ${M}L${3 * Q} ${Q}L${H} ${L}Z`, x: 91, y: Q, big: false },
  { d: `M${H} ${L}L${3 * Q} ${Q}L${M} ${L}Z`, x: 3 * Q, y: 9.5, big: false },
];

/** उत्तर भारतीय चक्र; हर भाव छूने लायक */
export const HouseChart: React.FC<{ houses: ChartHouse[]; active: number; onPick: (house: number) => void; label: string }> = ({ houses, active, onPick, label }) => {
  const { isEn, num } = useSay();
  return (
    <svg data-house-chart viewBox="-1 -1 102 102" className="mx-auto block w-full max-w-[360px]" role="group" aria-label={label}>
      {SHAPE.map((shape, i) => {
        const house = houses[i];
        const names = house.planets.map((p) => `${isEn ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.retro && p.key !== 'rahu' && p.key !== 'ketu' ? '*' : ''}`);
        const per = shape.big ? 3 : i === 1 || i === 5 || i === 7 || i === 11 ? 3 : 1;
        const lines = Array.from({ length: Math.ceil(names.length / per) }, (_, r) => names.slice(r * per, r * per + per).join(' '));
        const size = lines.length > 2 || (lines[0]?.length ?? 0) > 8 ? 4.6 : shape.big ? 7 : 6;
        const step = size * 1.15;
        const top = shape.y - ((lines.length - 1) * step) / 2 - (lines.length ? 1 : -1.5);
        const on = active === i + 1;
        return (
          <g
            key={shape.d}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${isEn ? 'House' : 'भाव'} ${i + 1}: ${names.join(', ') || (isEn ? 'empty' : 'खाली')}`}
            onClick={() => onPick(i + 1)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onPick(i + 1);
            }}
            className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[1.8]"
          >
            <path d={shape.d} fill={on ? 'var(--app-sun)' : 'var(--app-card)'} stroke="var(--app-text)" strokeWidth="0.8" strokeLinejoin="round" />
            <g fill={on ? 'var(--app-sun-fg)' : 'var(--app-text)'} textAnchor="middle">
              {lines.map((t, r) => <text key={t} x={shape.x} y={top + r * step + size * 0.3} fontSize={size} fontWeight="700">{t}</text>)}
              <text x={shape.x} y={lines.length ? top + lines.length * step + 0.6 : shape.y + 1.4} fontSize="4">{num(house.rashiNumber)}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};
