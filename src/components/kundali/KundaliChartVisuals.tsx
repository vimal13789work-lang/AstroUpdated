import React from 'react';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from '../../lib/vedicKundali';
import { RASHI_NAMES_HI } from '../../lib/vedicKundali';
import type { AshtakootaItem } from '../../lib/ashtakootaMilan';

export interface SimpleHouseCell {
  houseNumber: number; // 1..12
  rashiIndex: number; // 0..11
  rashiNumber: number; // 1..12
  rashiNameHi: string;
  planets: {
    key: PlanetKey;
    shortHi: string;
    nameHi: string;
    symbol: string;
    isRetrograde?: boolean;
    isCombust?: boolean;
    badge?: string;
  }[];
}

export const RASHI_SHORT_EN = [
  'Mesha',
  'Vrisha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrishchika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
];

export const PLANET_SHORT_EN: Record<PlanetKey, string> = {
  sun: 'Su',
  moon: 'Mo',
  mars: 'Ma',
  mercury: 'Me',
  jupiter: 'Ju',
  venus: 'Ve',
  saturn: 'Sa',
  rahu: 'Ra',
  ketu: 'Ke',
};

export const PLANET_NAME_EN: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

export const PLANET_GEM_COLORS: Record<PlanetKey, { light: string; dark: string }> = {
  sun: { light: '#DC2626', dark: '#F87171' }, // Ruby Coral / Surya Crimson
  moon: { light: '#0284C7', dark: '#38BDF8' }, // Pearl Azure / Chandra Blue
  mars: { light: '#E11D48', dark: '#FB7185' }, // Fiery Red / Mangal Coral
  mercury: { light: '#059669', dark: '#34D399' }, // Emerald Jade / Budha Green
  jupiter: { light: '#D97706', dark: '#FBBF24' }, // Royal Gold Topaz / Guru Amber
  venus: { light: '#D946EF', dark: '#F472B6' }, // Diamond Rose / Shukra Magenta
  saturn: { light: '#4F46E5', dark: '#818CF8' }, // Blue Sapphire / Shani Indigo
  rahu: { light: '#7C3AED', dark: '#A78BFA' }, // Ultraviolet / Rahu Amethyst
  ketu: { light: '#0D9488', dark: '#2DD4BF' }, // Turquoise / Ketu Peacock
};

// North Indian Diamond house centers (viewBox 0 0 360 360, inner box 14..346)
const NORTH_HOUSE_POSITIONS: Record<
  number,
  {
    rashiX: number;
    rashiY: number;
    textX: number;
    textY: number;
    polygon: string;
  }
> = {
  1: { rashiX: 180, rashiY: 146, textX: 180, textY: 96, polygon: '180,14 263,97 180,180 97,97' },
  2: { rashiX: 97, rashiY: 74, textX: 97, textY: 46, polygon: '14,14 180,14 97,97' },
  3: { rashiX: 70, rashiY: 97, textX: 44, textY: 97, polygon: '14,14 97,97 14,180' },
  4: { rashiX: 148, rashiY: 180, textX: 96, textY: 180, polygon: '97,97 180,180 97,263 14,180' },
  5: { rashiX: 70, rashiY: 263, textX: 44, textY: 263, polygon: '14,180 97,263 14,346' },
  6: { rashiX: 97, rashiY: 290, textX: 97, textY: 322, polygon: '14,346 97,263 180,346' },
  7: { rashiX: 180, rashiY: 214, textX: 180, textY: 266, polygon: '180,180 263,263 180,346 97,263' },
  8: { rashiX: 263, rashiY: 290, textX: 263, textY: 322, polygon: '180,346 263,263 346,346' },
  9: { rashiX: 290, rashiY: 263, textX: 316, textY: 263, polygon: '263,263 346,180 346,346' },
  10: { rashiX: 212, rashiY: 180, textX: 264, textY: 180, polygon: '180,180 263,97 346,180 263,263' },
  11: { rashiX: 290, rashiY: 97, textX: 316, textY: 97, polygon: '263,97 346,14 346,180' },
  12: { rashiX: 263, rashiY: 74, textX: 263, textY: 46, polygon: '180,14 346,14 263,97' },
};

export const NorthIndianChartSvg: React.FC<{
  houses: SimpleHouseCell[];
  centerLabel?: string;
  selectedHouse?: number | null;
  onSelectHouse?: (houseNumber: number) => void;
  useEnglish?: boolean;
  ariaLabel?: string;
}> = ({
  houses,
  centerLabel,
  selectedHouse = null,
  onSelectHouse,
  useEnglish = false,
  ariaLabel = 'North Indian Vedic Kundali Chart',
}) => {
  const byHouse = new Map<number, SimpleHouseCell>();
  for (const h of houses) {
    byHouse.set(h.houseNumber, h);
  }

  return (
    <svg
      viewBox="0 0 360 360"
      className="w-full max-w-[340px] mx-auto aspect-square select-none drop-shadow-sm"
      role="img"
      aria-label={ariaLabel}
    >
      <rect
        x="14"
        y="14"
        width="332"
        height="332"
        rx="8"
        className="fill-amber-50/40 dark:fill-[#0c0f20] stroke-amber-500/70 dark:stroke-amber-400/60"
        strokeWidth="1.8"
      />

      {/* Clickable house regions with Kendra (Gold) and Trikona (Emerald) Auspicious Fills */}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hNum) => {
        const pos = NORTH_HOUSE_POSITIONS[hNum];
        const isSelected = selectedHouse === hNum;
        const isKendra = hNum === 1 || hNum === 4 || hNum === 7 || hNum === 10;
        const isTrikona = hNum === 5 || hNum === 9;

        const defaultFill = isKendra
          ? 'fill-amber-500/[0.08] dark:fill-amber-400/[0.12]'
          : isTrikona
            ? 'fill-emerald-500/[0.08] dark:fill-emerald-400/[0.10]'
            : 'fill-transparent';

        return (
          <polygon
            key={hNum}
            points={pos.polygon}
            onClick={onSelectHouse ? () => onSelectHouse(hNum) : undefined}
            className={
              onSelectHouse
                ? `cursor-pointer transition-colors ${
                    isSelected
                      ? 'fill-light-primary/20 dark:fill-dark-primary/25'
                      : `${defaultFill} hover:fill-amber-500/20 dark:hover:fill-amber-400/20`
                  }`
                : defaultFill
            }
          />
        );
      })}

      {/* Outer diagonals & inner diamond */}
      <line x1="14" y1="14" x2="346" y2="346" className="stroke-amber-400/50 dark:stroke-amber-600/40" strokeWidth="1.3" />
      <line x1="346" y1="14" x2="14" y2="346" className="stroke-amber-400/50 dark:stroke-amber-600/40" strokeWidth="1.3" />
      <polygon
        points="180,14 346,180 180,346 14,180"
        fill="none"
        className="stroke-amber-500/80 dark:stroke-amber-400/70"
        strokeWidth="1.6"
      />

      {/* Rashi numbers & planet labels */}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hNum) => {
        const pos = NORTH_HOUSE_POSITIONS[hNum];
        const cell = byHouse.get(hNum);
        if (!cell) return null;

        // Group planets into rows of max 2
        const planetRows: (typeof cell.planets)[] = [];
        for (let i = 0; i < cell.planets.length; i += 2) {
          planetRows.push(cell.planets.slice(i, i + 2));
        }

        const startY =
          planetRows.length === 1
            ? pos.textY + 4
            : planetRows.length === 2
              ? pos.textY - 4
              : pos.textY - 11;

        return (
          <g key={`labels-${hNum}`} className="pointer-events-none">
            <text
              x={pos.rashiX}
              y={pos.rashiY}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-amber-900/70 dark:fill-amber-200/70 font-mono tabular-nums text-[10px] font-bold"
            >
              {cell.rashiNumber}
            </text>
            {hNum === 1 && (
              <text
                x={180}
                y={64}
                textAnchor="middle"
                className="fill-amber-600 dark:fill-amber-400 font-headline text-[9.5px] font-extrabold uppercase tracking-wider"
              >
                {useEnglish ? 'Asc' : 'लग्न'}
              </text>
            )}
            {planetRows.map((rowPlanets, idx) => (
              <text
                key={idx}
                x={pos.textX}
                y={startY + idx * 14}
                textAnchor="middle"
                className="font-mono tabular-nums text-[11px] font-bold"
              >
                {rowPlanets.map((p, pIdx) => {
                  const label = `${useEnglish ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.isRetrograde ? '*' : ''}${p.badge ?? ''}`;
                  const color = PLANET_GEM_COLORS[p.key]?.light ?? '#D97706';
                  return (
                    <tspan
                      key={p.key}
                      dx={pIdx > 0 ? 5 : 0}
                      fill={color}
                      className="font-bold"
                    >
                      {label}
                    </tspan>
                  );
                })}
              </text>
            ))}
          </g>
        );
      })}

      {centerLabel && (
        <g className="pointer-events-none">
          <rect
            x="146"
            y="168"
            width="68"
            height="24"
            rx="12"
            className="fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-outline-variant dark:stroke-dark-outline-variant"
            strokeWidth="1"
          />
          <text
            x="180"
            y="184"
            textAnchor="middle"
            className="fill-light-primary dark:fill-dark-primary font-mono tabular-nums text-[10px] font-semibold"
          >
            {centerLabel}
          </text>
        </g>
      )}
    </svg>
  );
};

// Fixed South Indian grid mapping: rashiIndex (0=Mesha..11=Meena) -> [col, row] in 4x4 grid
const SOUTH_SIGN_GRID: { rashiIndex: number; col: number; row: number }[] = [
  { rashiIndex: 11, col: 0, row: 0 }, // Meena
  { rashiIndex: 0, col: 1, row: 0 }, // Mesha
  { rashiIndex: 1, col: 2, row: 0 }, // Vrishabha
  { rashiIndex: 2, col: 3, row: 0 }, // Mithuna
  { rashiIndex: 3, col: 3, row: 1 }, // Karka
  { rashiIndex: 4, col: 3, row: 2 }, // Simha
  { rashiIndex: 5, col: 3, row: 3 }, // Kanya
  { rashiIndex: 6, col: 2, row: 3 }, // Tula
  { rashiIndex: 7, col: 1, row: 3 }, // Vrishchika
  { rashiIndex: 8, col: 0, row: 3 }, // Dhanu
  { rashiIndex: 9, col: 0, row: 2 }, // Makara
  { rashiIndex: 10, col: 0, row: 1 }, // Kumbha
];

export const SouthIndianChartSvg: React.FC<{
  houses: SimpleHouseCell[];
  lagnaRashiIndex: number;
  centerTitle: string;
  centerSubtitle?: string;
  selectedHouse?: number | null;
  onSelectHouse?: (houseNumber: number) => void;
  useEnglish?: boolean;
}> = ({
  houses,
  lagnaRashiIndex,
  centerTitle,
  centerSubtitle,
  selectedHouse = null,
  onSelectHouse,
  useEnglish = false,
}) => {
  const byRashi = new Map<number, SimpleHouseCell>();
  for (const h of houses) {
    byRashi.set(h.rashiIndex, h);
  }

  const size = 340;
  const pad = 10;
  const cellW = (size - pad * 2) / 4;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[340px] mx-auto aspect-square select-none"
      role="img"
      aria-label="South Indian Rashi Chart"
    >
      <rect
        x={pad}
        y={pad}
        width={size - pad * 2}
        height={size - pad * 2}
        rx="4"
        className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline dark:stroke-dark-outline"
        strokeWidth="1.5"
      />

      {SOUTH_SIGN_GRID.map(({ rashiIndex, col, row }) => {
        const x = pad + col * cellW;
        const y = pad + row * cellW;
        const cell = byRashi.get(rashiIndex);
        const isLagna = rashiIndex === lagnaRashiIndex;
        const isSelected = cell ? selectedHouse === cell.houseNumber : false;
        const signShort = useEnglish
          ? RASHI_SHORT_EN[rashiIndex].slice(0, 3)
          : RASHI_NAMES_HI[rashiIndex];

        const planetLabels = (cell?.planets ?? []).map((p) => {
          const base = useEnglish ? PLANET_SHORT_EN[p.key] : p.shortHi;
          return `${base}${p.isRetrograde ? '*' : ''}`;
        });

        return (
          <g
            key={rashiIndex}
            onClick={cell && onSelectHouse ? () => onSelectHouse(cell.houseNumber) : undefined}
            className={onSelectHouse ? 'cursor-pointer' : undefined}
          >
            <rect
              x={x}
              y={y}
              width={cellW}
              height={cellW}
              className={`stroke-amber-300/70 dark:stroke-amber-700/60 transition-colors ${
                isSelected
                  ? 'fill-amber-500/20 dark:fill-amber-400/25'
                  : isLagna
                    ? 'fill-amber-500/[0.12] dark:fill-amber-400/[0.15]'
                    : 'fill-white/80 dark:fill-[#12162a] hover:fill-amber-50 dark:hover:fill-[#1a2038]'
              }`}
              strokeWidth="1.2"
            />
            {isLagna && (
              <line
                x1={x}
                y1={y + 18}
                x2={x + 18}
                y2={y}
                className="stroke-amber-600 dark:stroke-amber-400"
                strokeWidth="2"
              />
            )}
            <text
              x={x + 6}
              y={y + 14}
              className="fill-amber-900/70 dark:fill-amber-200/70 font-body text-[9px] font-semibold"
            >
              {signShort}
            </text>
            {cell && (
              <text
                x={x + cellW - 6}
                y={y + 14}
                textAnchor="end"
                className="fill-amber-700 dark:fill-amber-300 font-mono tabular-nums text-[9px] font-bold"
              >
                {isLagna ? (useEnglish ? 'Asc' : 'ल') : `H${cell.houseNumber}`}
              </text>
            )}
            {cell && cell.planets.length > 0 && (
              <>
                <text
                  x={x + cellW / 2}
                  y={y + cellW / 2 + 2}
                  textAnchor="middle"
                  className="font-mono tabular-nums text-[11px] font-bold"
                >
                  {cell.planets.slice(0, 2).map((p, pIdx) => (
                    <tspan
                      key={p.key}
                      dx={pIdx > 0 ? 4 : 0}
                      fill={PLANET_GEM_COLORS[p.key]?.light ?? '#D97706'}
                      className="font-bold"
                    >
                      {`${useEnglish ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.isRetrograde ? '*' : ''}`}
                    </tspan>
                  ))}
                </text>
                {cell.planets.length > 2 && (
                  <text
                    x={x + cellW / 2}
                    y={y + cellW / 2 + 16}
                    textAnchor="middle"
                    className="font-mono tabular-nums text-[11px] font-bold"
                  >
                    {cell.planets.slice(2, 4).map((p, pIdx) => (
                      <tspan
                        key={p.key}
                        dx={pIdx > 0 ? 4 : 0}
                        fill={PLANET_GEM_COLORS[p.key]?.light ?? '#D97706'}
                        className="font-bold"
                      >
                        {`${useEnglish ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.isRetrograde ? '*' : ''}`}
                      </tspan>
                    ))}
                  </text>
                )}
                {cell.planets.length > 4 && (
                  <text
                    x={x + cellW / 2}
                    y={y + cellW / 2 + 28}
                    textAnchor="middle"
                    className="font-mono tabular-nums text-[10px] font-bold"
                  >
                    {cell.planets.slice(4).map((p, pIdx) => (
                      <tspan
                        key={p.key}
                        dx={pIdx > 0 ? 3 : 0}
                        fill={PLANET_GEM_COLORS[p.key]?.light ?? '#D97706'}
                        className="font-bold"
                      >
                        {`${useEnglish ? PLANET_SHORT_EN[p.key] : p.shortHi}${p.isRetrograde ? '*' : ''}`}
                      </tspan>
                    ))}
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}

      {/* Center 2x2 info box */}
      <rect
        x={pad + cellW}
        y={pad + cellW}
        width={cellW * 2}
        height={cellW * 2}
        className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline dark:stroke-dark-outline"
        strokeWidth="1.2"
      />
      <text
        x={size / 2}
        y={size / 2 - 4}
        textAnchor="middle"
        className="fill-light-primary dark:fill-dark-primary font-headline text-[15px] font-semibold"
      >
        {centerTitle}
      </text>
      {centerSubtitle && (
        <text
          x={size / 2}
          y={size / 2 + 15}
          textAnchor="middle"
          className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-mono tabular-nums text-[10px]"
        >
          {centerSubtitle}
        </text>
      )}
    </svg>
  );
};

export const SkyRashiChakraSvg: React.FC<{
  kundali: KundaliData;
  transitPlanets?: KundaliPlanetPosition[];
  useEnglish?: boolean;
}> = ({ kundali, transitPlanets, useEnglish = false }) => {
  const cx = 180;
  const cy = 180;
  const outerR = 160;
  const signR = 136;
  const natalR = 104;
  const transitR = 76;
  const innerR = 54;

  // Map sidereal longitude (0° Mesha at top -90°, clockwise)
  const lonToXY = (lonDeg: number, radius: number) => {
    const rad = ((lonDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  // Prevent overlapping planet markers by offsetting tightly bunched longitudes radially
  const sortedNatal = [...kundali.planets].sort((a, b) => a.siderealLon - b.siderealLon);
  const natalCoords = sortedNatal.map((p, idx) => {
    const prev = idx > 0 ? sortedNatal[idx - 1] : null;
    const isClose = prev ? Math.abs(p.siderealLon - prev.siderealLon) < 11 : false;
    const radius = isClose ? natalR - 14 : natalR;
    return { planet: p, ...lonToXY(p.siderealLon, radius) };
  });

  const lagnaPtOuter = lonToXY(kundali.lagnaLon, outerR);
  const lagnaPtInner = lonToXY(kundali.lagnaLon, innerR);

  return (
    <svg
      viewBox="0 0 360 360"
      className="w-full max-w-[350px] mx-auto aspect-square select-none"
      role="img"
      aria-label="360-degree Sidereal Rashi Chakra"
    >
      {/* Concentric rings */}
      <circle
        cx={cx}
        cy={cy}
        r={outerR}
        className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline-variant dark:stroke-dark-outline-variant"
        strokeWidth="1.25"
      />
      <circle
        cx={cx}
        cy={cy}
        r={signR - 12}
        fill="none"
        className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
        strokeWidth="1"
      />
      <circle
        cx={cx}
        cy={cy}
        r={innerR}
        className="fill-light-surface-container-lowest dark:fill-dark-surface-container-low stroke-light-outline dark:stroke-dark-outline"
        strokeWidth="1.25"
      />

      {/* 12 Zodiac spoke lines and sign labels */}
      {Array.from({ length: 12 }, (_, idx) => {
        const startLon = idx * 30;
        const midLon = idx * 30 + 15;
        const pOut = lonToXY(startLon, outerR);
        const pIn = lonToXY(startLon, innerR);
        const pLabel = lonToXY(midLon, outerR - 18);
        return (
          <g key={idx}>
            <line
              x1={pIn.x}
              y1={pIn.y}
              x2={pOut.x}
              y2={pOut.y}
              className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="0.9"
            />
            <text
              x={pLabel.x}
              y={pLabel.y}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9px] font-medium"
            >
              {useEnglish ? RASHI_SHORT_EN[idx].slice(0, 3) : RASHI_NAMES_HI[idx]}
            </text>
          </g>
        );
      })}

      {/* Lagna axis pointer */}
      <line
        x1={lagnaPtInner.x}
        y1={lagnaPtInner.y}
        x2={lagnaPtOuter.x}
        y2={lagnaPtOuter.y}
        className="stroke-light-primary dark:stroke-dark-primary"
        strokeWidth="2"
        strokeDasharray="4 3"
      />

      {/* Optional live Gochar ring */}
      {transitPlanets &&
        transitPlanets.map((tp) => {
          const pt = lonToXY(tp.siderealLon, transitR);
          return (
            <g key={`tr-${tp.key}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="3.5"
                className="fill-light-tertiary dark:fill-dark-tertiary opacity-80"
              />
            </g>
          );
        })}

      {/* Natal planets */}
      {natalCoords.map(({ planet, x, y }) => {
        const isPrimary = planet.key === 'sun' || planet.key === 'moon' || planet.key === 'jupiter';
        return (
          <g key={planet.key}>
            <circle
              cx={x}
              cy={y}
              r="11"
              className={
                isPrimary
                  ? 'fill-light-primary dark:fill-dark-primary'
                  : 'fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-secondary dark:stroke-dark-secondary'
              }
              strokeWidth={isPrimary ? '0' : '1.2'}
            />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className={`font-mono tabular-nums text-[10px] font-semibold ${
                isPrimary
                  ? 'fill-light-on-primary dark:fill-dark-on-primary'
                  : 'fill-light-on-surface dark:fill-dark-on-surface'
              }`}
            >
              {useEnglish ? PLANET_SHORT_EN[planet.key] : planet.shortHi}
            </text>
          </g>
        );
      })}

      {/* Center summary */}
      <text
        x={cx}
        y={cy - 10}
        textAnchor="middle"
        className="fill-light-primary dark:fill-dark-primary font-headline text-[14px] font-semibold"
      >
        {useEnglish ? RASHI_SHORT_EN[kundali.lagnaRashiIndex] : kundali.lagnaRashiNameHi}
      </text>
      <text
        x={cx}
        y={cy + 6}
        textAnchor="middle"
        className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9px] uppercase tracking-wider"
      >
        {useEnglish ? 'Lagna · Lahiri' : 'लग्न · लाहिड़ी'}
      </text>
      <text
        x={cx}
        y={cy + 21}
        textAnchor="middle"
        className="fill-light-secondary dark:fill-dark-secondary font-mono tabular-nums text-[10px] font-semibold"
      >
        {kundali.avakahada.lagnaDegreeFormatted}
      </text>
    </svg>
  );
};

export const ElementalDonutSvg: React.FC<{
  kundali: KundaliData;
  useEnglish?: boolean;
}> = ({ kundali, useEnglish = false }) => {
  // Rashi index % 4: 0=Agni, 1=Prithvi, 2=Vayu, 3=Jala
  const counts = [0, 0, 0, 0];
  for (const p of kundali.planets) {
    counts[p.rashiIndex % 4] += 1;
  }
  counts[kundali.lagnaRashiIndex % 4] += 1; // include Lagna (total = 10)
  const total = Math.max(1, counts.reduce((a, b) => a + b, 0));

  const segments = [
    {
      id: 'agni',
      label: useEnglish ? 'Agni (Fire)' : 'अग्नि तत्व',
      count: counts[0],
      pct: Math.round((counts[0] / total) * 100),
      strokeClass: 'stroke-light-primary dark:stroke-dark-primary',
      dotClass: 'bg-light-primary dark:bg-dark-primary',
    },
    {
      id: 'prithvi',
      label: useEnglish ? 'Prithvi (Earth)' : 'पृथ्वी तत्व',
      count: counts[1],
      pct: Math.round((counts[1] / total) * 100),
      strokeClass: 'stroke-light-secondary dark:stroke-dark-secondary',
      dotClass: 'bg-light-secondary dark:bg-dark-secondary',
    },
    {
      id: 'vayu',
      label: useEnglish ? 'Vayu (Air)' : 'वायु तत्व',
      count: counts[2],
      pct: Math.round((counts[2] / total) * 100),
      strokeClass: 'stroke-light-tertiary dark:stroke-dark-tertiary',
      dotClass: 'bg-light-tertiary dark:bg-dark-tertiary',
    },
    {
      id: 'jala',
      label: useEnglish ? 'Jala (Water)' : 'जल तत्व',
      count: counts[3],
      pct: Math.round((counts[3] / total) * 100),
      strokeClass: 'stroke-light-outline dark:stroke-dark-outline',
      dotClass: 'bg-light-outline dark:bg-dark-outline',
    },
  ];

  const dominant = [...segments].sort((a, b) => b.count - a.count)[0];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-gutter-md">
      <svg viewBox="0 0 120 120" className="w-[116px] h-[116px] shrink-0" role="img" aria-label="Elemental Balance Donut">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
          strokeWidth="12"
        />
        <g transform="rotate(-90 60 60)">
          {segments.map((seg) => {
            const len = (seg.count / total) * circumference;
            const offset = -cumulative;
            cumulative += len;
            if (len <= 0) return null;
            return (
              <circle
                key={seg.id}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                strokeWidth="12"
                strokeDasharray={`${Math.max(0, len - 2)} ${circumference}`}
                strokeDashoffset={offset}
                className={seg.strokeClass}
              />
            );
          })}
        </g>
        <text
          x="60"
          y="56"
          textAnchor="middle"
          className="fill-light-on-surface dark:fill-dark-on-surface font-mono tabular-nums text-[14px] font-semibold"
        >
          {dominant.pct}%
        </text>
        <text
          x="60"
          y="71"
          textAnchor="middle"
          className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9px]"
        >
          {dominant.label.split(' ')[0]}
        </text>
      </svg>

      <div className="grid grid-cols-2 gap-x-gutter-md gap-y-2 w-full">
        {segments.map((seg) => (
          <div key={seg.id} className="flex items-center justify-between gap-2 text-body-sm">
            <span className="inline-flex items-center gap-1.5 text-light-on-surface dark:text-dark-on-surface truncate">
              <span className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`} />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {seg.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AshtakootaRadarSvg: React.FC<{
  kootas: AshtakootaItem[];
  useEnglish?: boolean;
}> = ({ kootas, useEnglish = false }) => {
  const cx = 140;
  const cy = 140;
  const maxR = 96;

  const shortLabelsEn: Record<AshtakootaItem['id'], string> = {
    varna: 'Varna',
    vashya: 'Vashya',
    tara: 'Tara',
    yoni: 'Yoni',
    'graha-maitri': 'Maitri',
    gana: 'Gana',
    bhakoot: 'Bhakoot',
    nadi: 'Nadi',
  };

  const getPoint = (idx: number, ratio: number) => {
    const angle = (-90 + idx * 45) * (Math.PI / 180);
    return {
      x: cx + maxR * ratio * Math.cos(angle),
      y: cy + maxR * ratio * Math.sin(angle),
    };
  };

  const dataPolygon = kootas
    .map((k, idx) => {
      const ratio = k.maxPoints > 0 ? Math.max(0.12, k.obtained / k.maxPoints) : 0.12;
      const pt = getPoint(idx, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 280 280" className="w-full max-w-[270px] mx-auto aspect-square select-none" role="img" aria-label="8-Koota Compatibility Radar">
      {[0.25, 0.5, 0.75, 1].map((ring) => {
        const pts = Array.from({ length: 8 }, (_, idx) => {
          const p = getPoint(idx, ring);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        return (
          <polygon
            key={ring}
            points={pts}
            fill="none"
            className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
            strokeWidth={ring === 1 ? '1.2' : '0.8'}
          />
        );
      })}

      {kootas.map((k, idx) => {
        const edge = getPoint(idx, 1);
        const labelPt = getPoint(idx, 1.22);
        return (
          <g key={k.id}>
            <line
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="0.8"
            />
            <text
              x={labelPt.x}
              y={labelPt.y}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9.5px] font-medium"
            >
              {useEnglish ? shortLabelsEn[k.id] : k.nameHi}
            </text>
          </g>
        );
      })}

      <polygon
        points={dataPolygon}
        className="fill-light-primary/20 dark:fill-dark-primary/25 stroke-light-primary dark:stroke-dark-primary"
        strokeWidth="2"
      />

      {kootas.map((k, idx) => {
        const ratio = k.maxPoints > 0 ? Math.max(0.12, k.obtained / k.maxPoints) : 0.12;
        const pt = getPoint(idx, ratio);
        return (
          <circle
            key={`pt-${k.id}`}
            cx={pt.x}
            cy={pt.y}
            r="3.5"
            className="fill-light-primary dark:fill-dark-primary"
          />
        );
      })}
    </svg>
  );
};
