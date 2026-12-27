import React from 'react';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_SHORT_EN } from '../kundali/KundaliChartVisuals';
import { DEG_RATIO, LAGNA_LABEL, layoutPlanets, NORTH, wholeDegree } from '../../lib/chartLayout';
import { useSay } from '../app/kit';
import { useLook } from '../look/parts';

export interface ChartPlanet { key: PlanetKey; shortHi: string; retro: boolean; /** राशि में अंश, 0 से 30 */ degree: number }
/** houses[0] = पहला भाव */
export interface ChartHouse { rashiNumber: number; planets: ChartPlanet[] }

/** उत्तर भारतीय चक्र; हर भाव छूने लायक */
export const HouseChart: React.FC<{ houses: ChartHouse[]; active: number; onPick: (house: number) => void; label: string; lagnaDegree?: number }> = ({ houses, active, onPick, label, lagnaDegree }) => {
  const { isEn, num } = useSay();
  const look = useLook() !== null;
  return (
    <svg data-house-chart viewBox="-1 -1 102 102" className="mx-auto block w-full max-w-[360px]" role="group" aria-label={label}>
      {NORTH.map((shape, i) => {
        const house = houses[i];
        const d = `M${shape.poly.map((p) => p.join(' ')).join('L')}Z`;
        const items = house.planets.map((p) => ({ label: `${isEn ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.retro && p.key !== 'rahu' && p.key !== 'ketu' ? '*' : ''}`, deg: wholeDegree(p.degree) }));
        const spots = layoutPlanets(shape, items);
        const on = active === i + 1;
        return (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${isEn ? 'House' : 'भाव'} ${i + 1}: ${items.map((x) => `${x.label} ${x.deg}`).join(', ') || (isEn ? 'empty' : 'खाली')}`}
            onClick={() => onPick(i + 1)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onPick(i + 1);
            }}
            className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[1.8]"
          >
            <path d={d} fill={on ? (look ? 'color-mix(in srgb, var(--app-sun) 18%, var(--app-card))' : 'var(--app-sun)') : 'var(--app-card)'} stroke={look ? 'var(--app-sun)' : 'var(--app-text)'} strokeWidth={look ? 0.55 : 0.8} strokeLinejoin="round" />
            <g fill={on && !look ? 'var(--app-sun-fg)' : 'var(--app-text)'} textAnchor="middle">
              {i === 0 && lagnaDegree !== undefined && (
                <text x={LAGNA_LABEL[0]} y={LAGNA_LABEL[1] + 1.3} fontSize="4.2" fontWeight="600">{isEn ? 'Asc' : 'लग्न'} {num(wholeDegree(lagnaDegree))}</text>
              )}
              {items.map((x, r) => (
                <text key={x.label} x={spots[r].x} y={spots[r].y + spots[r].size * 0.32} fontSize={spots[r].size} fontWeight="700">
                  {x.label}<tspan dx="0.5" fontSize={spots[r].size * DEG_RATIO} fontWeight="600">{num(x.deg)}</tspan>
                </text>
              ))}
              <text x={shape.num[0]} y={shape.num[1] + 1.4} fontSize="4" opacity="0.8">{num(house.rashiNumber)}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};
