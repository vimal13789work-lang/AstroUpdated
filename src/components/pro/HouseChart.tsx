import React, { useSyncExternalStore } from 'react';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { cn } from '../../lib/utils';
import { Sign } from '../look/groups';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_SHORT_EN } from '../kundali/KundaliChartVisuals';
import { DEG_RATIO, LAGNA_LABEL, layoutPlanets, NORTH, wholeDegree } from '../../lib/chartLayout';
import { useSay } from '../app/kit';
import { useLook } from '../look/parts';

export interface ChartPlanet { key: PlanetKey; shortHi: string; retro: boolean; /** राशि में अंश, 0 से 30 */ degree: number }
/** houses[0] = पहला भाव */
export interface ChartHouse { rashiNumber: number; planets: ChartPlanet[] }

/* चक्र का रूप थीम से नहीं बदलता; जिसे जो पहचाना लगे वह चुने। शुरू में उत्तर भारतीय। */
type ChartStyle = 'north' | 'south' | 'round';
const STYLE_KEY = 'ui.chartStyle';
const heard = new Set<() => void>();
const readStyle = (): ChartStyle => {
  try {
    const v = localStorage.getItem(STYLE_KEY);
    return v === 'south' || v === 'round' ? v : 'north';
  } catch {
    return 'north';
  }
};
const useChartStyle = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f); }, readStyle, () => 'north' as ChartStyle);
export const ChartStylePick: React.FC = () => {
  const { say } = useSay();
  const now = useChartStyle();
  const pick = (v: ChartStyle) => { try { localStorage.setItem(STYLE_KEY, v); } catch { /* ignore */ } heard.forEach((f) => f()); };
  const art = { north: 'M3 3h18v18H3zM3 3l18 18M21 3L3 21M12 3l9 9-9 9-9-9z', south: 'M3 3h18v18H3zM7.500 7.500h9v9h-9zM12 3v4.500M12 16.500V21M3 12h4.500M16.500 12H21M7.500 3v4.500M16.500 3v4.500M7.500 16.500V21M16.500 16.500V21M3 7.500h4.500M16.500 7.500H21M3 16.500h4.500M16.500 16.500H21', round: 'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 3v5M12 16v5M3 12h5M16 12h5M5.600 5.600l3.500 3.500M14.900 14.900l3.500 3.500M18.400 5.600l-3.500 3.500M9.100 14.900l-3.500 3.500' };
  return (
    <div role="group" aria-label={say('चक्र का रूप', 'Chart style')} className="-my-1 flex justify-center gap-1">
      {([['north', say('उत्तर भारतीय', 'North Indian')], ['south', say('दक्षिण भारतीय', 'South Indian')], ['round', say('गोल चक्र', 'Round')]] as const).map(([id, label]) => (
        <button key={id} type="button" data-chart-style={id} aria-pressed={now === id} aria-label={label} onClick={() => pick(id)} className={cn('flex h-11 w-12 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', now === id ? 'text-text' : 'text-dim opacity-60')}>
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={now === id ? 1.9 : 1.2} aria-hidden="true"><path d={art[id]} /></svg>
        </button>
      ))}
    </div>
  );
};

interface ChartProps { houses: ChartHouse[]; active: number; onPick: (house: number) => void; label: string; lagnaDegree?: number }
export const HouseChart: React.FC<ChartProps> = (props) => {
  const style = useChartStyle();
  return style === 'south' ? <SouthChart {...props} /> : style === 'round' ? <RoundChart {...props} /> : <NorthChart {...props} />;
};

const useNames = () => {
  const { isEn, num } = useSay();
  const short = (p: ChartPlanet) => `${isEn ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.retro && p.key !== 'rahu' && p.key !== 'ketu' ? '*' : ''}`;
  const say = (h: ChartHouse, i: number) => `${isEn ? 'House' : 'भाव'} ${i + 1}, ${(isEn ? RASHI_NAMES_EN : RASHI_NAMES_HI)[h.rashiNumber - 1]}: ${h.planets.map((p) => `${short(p)} ${wholeDegree(p.degree)}`).join(', ') || (isEn ? 'empty' : 'खाली')}`;
  return { isEn, num, short, say, rashi: isEn ? RASHI_NAMES_EN : RASHI_NAMES_HI };
};

/** दक्षिण भारतीय: राशियाँ अपनी जगह स्थिर, लग्न का खाना घिरा हुआ */
const SOUTH = [12, 1, 2, 3, 11, 0, 0, 4, 10, 0, 0, 5, 9, 8, 7, 6];
const SouthChart: React.FC<ChartProps> = ({ houses, active, onPick, label, lagnaDegree }) => {
  const { isEn, num, short, say, rashi } = useNames();
  return (
    <div data-house-chart="south" role="group" aria-label={label} className="mx-auto grid w-full max-w-[380px] grid-cols-4 border-l border-t border-line bg-sheet text-text">
      {SOUTH.map((r, k) => {
        if (r === 0) return k === 5 ? <div key="mid" className="col-span-2 row-span-2 flex items-center justify-center border-b border-r border-line text-center text-base text-dim">{rashi[houses[active - 1].rashiNumber - 1]}<br />{isEn ? `House ${active}` : num(`भाव ${active}`)}</div> : null;
        const i = houses.findIndex((h) => h.rashiNumber === r);
        const on = active === i + 1;
        return (
          <button key={r} type="button" aria-pressed={on} aria-label={say(houses[i], i)} onClick={() => onPick(i + 1)} className={cn('relative flex aspect-square min-w-0 flex-col items-start overflow-hidden border-b border-r border-line px-1.5 py-1 text-left leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sun', on && 'bg-tint', i === 0 && 'shadow-[inset_0_0_0_2px_var(--app-sun)]')}>
            <span className="flex w-full justify-between gap-1 text-[0.6875rem] text-dim"><span className="truncate">{rashi[r - 1]}</span>{i === 0 && <span className="shrink-0">{isEn ? 'Asc' : 'लग्न'}{lagnaDegree !== undefined && ` ${num(wholeDegree(lagnaDegree))}`}</span>}</span>
            <span className={cn('flex flex-wrap gap-x-1.5 font-semibold leading-[1.25]', houses[i].planets.length > 3 ? 'text-[0.8125rem]' : 'text-[0.9375rem]')}>{houses[i].planets.map((p) => <span key={p.key} className="whitespace-nowrap">{short(p)} <span className="text-[0.8em] font-medium">{num(wholeDegree(p.degree))}</span></span>)}</span>
          </button>
        );
      })}
    </div>
  );
};

/** गोल चक्र: लग्न ऊपर, भाव घड़ी की दिशा में */
const RoundChart: React.FC<ChartProps> = ({ houses, active, onPick, label, lagnaDegree }) => {
  const { isEn, num, short, say, rashi } = useNames();
  const at = (r: number, d: number): [number, number] => [r * Math.sin((d * Math.PI) / 180), -r * Math.cos((d * Math.PI) / 180)];
  const p2 = (v: [number, number]) => v.map((n) => n.toFixed(2)).join(' ');
  return (
    <svg data-house-chart="round" viewBox="-101 -101 202 202" className="mx-auto block w-full max-w-[380px]" role="group" aria-label={label}>
      {houses.map((h, i) => {
        const a = i * 30;
        const on = active === i + 1;
        const list = h.planets;
        return (
          <g key={i} role="button" tabIndex={0} aria-pressed={on} aria-label={say(h, i)} onClick={() => onPick(i + 1)} onKeyDown={(e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); onPick(i + 1); }} className="cursor-pointer outline-none [&:focus-visible>path]:stroke-2">
            <path d={`M${p2(at(99, a - 15))}A99 99 0 0 1 ${p2(at(99, a + 15))}L${p2(at(30, a + 15))}A30 30 0 0 0 ${p2(at(30, a - 15))}Z`} fill={on ? 'color-mix(in srgb, var(--app-sun) 20%, var(--app-card))' : 'var(--app-card)'} stroke="var(--app-line)" />
            <svg x={at(89, a)[0] - 6.5} y={at(89, a)[1] - 6.5} width="13" height="13" color="var(--app-sun)"><Sign rashi={h.rashiNumber - 1} width={8} /></svg>
            {list.map((p, k) => {
              const row = Math.floor(k / 2);
              const side = list.length === 1 || (list.length % 2 === 1 && k === list.length - 1) ? 0 : k % 2 ? 1 : -1;
              const r = [71, 53, 39][Math.min(2, row)];
              const [x, y] = at(r, a + side * [7.6, 8.5, 9][Math.min(2, row)]);
              return <text key={p.key} x={x} y={y + 1} textAnchor="middle" fill="var(--app-text)" fontSize="8.2" fontWeight="600">{short(p)}<tspan x={x} dy="7" fontSize="5.6" fontWeight="500">{num(wholeDegree(p.degree))}</tspan></text>;
            })}
          </g>
        );
      })}
      <circle r="30" fill="var(--app-page)" stroke="var(--app-line)" />
      <text y="-3" textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--app-text)">{isEn ? `House ${active}` : num(`भाव ${active}`)}</text>
      <text y="8" textAnchor="middle" fontSize="7" fill="var(--app-dim)">{rashi[houses[active - 1].rashiNumber - 1]}</text>
      {lagnaDegree !== undefined && <text y="18" textAnchor="middle" fontSize="5.6" fill="var(--app-dim)">{isEn ? 'Asc' : 'लग्न'} {num(wholeDegree(lagnaDegree))}</text>}
    </svg>
  );
};

/** उत्तर भारतीय चक्र; हर भाव छूने लायक */
const NorthChart: React.FC<ChartProps> = ({ houses, active, onPick, label, lagnaDegree }) => {
  const { isEn, num } = useSay();
  const look = useLook() !== null;
  return (
    <svg data-house-chart="north" viewBox="-1 -1 102 102" className="mx-auto block w-full max-w-[360px]" role="group" aria-label={label}>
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
