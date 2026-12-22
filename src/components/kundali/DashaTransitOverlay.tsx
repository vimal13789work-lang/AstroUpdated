import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import type {
  ActiveTransitPlanetOverlay,
  DashaTransitOverlayData,
  TransitHouseAspectRay,
} from '../../lib/dashaForecastRemedies';
import type { DashaPlanetKey } from '../../lib/vimshottariDasha';

interface DashaTransitOverlayProps {
  overlay: DashaTransitOverlayData;
  isEn: boolean;
}

type OverlayScope = 'dasha-lords' | 'dasha-hits' | 'all';

const CX = 190;
const CY = 190;
const R_OUTER = 174;
const R_MID = 136;
const R_TRANSIT = 112;
const R_INNER = 88;
const R_HUB = 44;

// House 1 centered at top (-90°), progressing counter-clockwise (traditional Jyotish sky wheel)
function houseCenterAngleRad(houseNum: number): number {
  const deg = -90 - (houseNum - 1) * 30;
  return (deg * Math.PI) / 180;
}

function polarToXY(r: number, angleRad: number): { x: number; y: number } {
  return {
    x: CX + r * Math.cos(angleRad),
    y: CY + r * Math.sin(angleRad),
  };
}

function sectorPath(houseNum: number, rInner: number, rOuter: number): string {
  const startDeg = -90 - (houseNum - 1) * 30 + 15;
  const endDeg = startDeg - 30;
  const a1 = (startDeg * Math.PI) / 180;
  const a2 = (endDeg * Math.PI) / 180;

  const p1 = polarToXY(rOuter, a1);
  const p2 = polarToXY(rOuter, a2);
  const p3 = polarToXY(rInner, a2);
  const p4 = polarToXY(rInner, a1);

  return [
    `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
    `A ${rOuter} ${rOuter} 0 0 0 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    `L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
    `A ${rInner} ${rInner} 0 0 1 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function getRoleAccent(role: ActiveTransitPlanetOverlay['role']): {
  strokeClass: string;
  fillClass: string;
  textClass: string;
  roleTagEn: string;
  roleTagHi: string;
} {
  switch (role) {
    case 'both':
      return {
        strokeClass: 'stroke-light-primary dark:stroke-dark-primary',
        fillClass: 'fill-light-primary dark:fill-dark-primary',
        textClass: 'text-light-primary dark:text-dark-primary',
        roleTagEn: 'MD + AD Lord',
        roleTagHi: 'महा + अन्तर्दशा स्वामी',
      };
    case 'mahadasha':
      return {
        strokeClass: 'stroke-light-primary dark:stroke-dark-primary',
        fillClass: 'fill-light-primary dark:fill-dark-primary',
        textClass: 'text-light-primary dark:text-dark-primary',
        roleTagEn: 'Mahadasha Lord',
        roleTagHi: 'महादशा स्वामी',
      };
    case 'antardasha':
      return {
        strokeClass: 'stroke-light-secondary dark:stroke-dark-secondary',
        fillClass: 'fill-light-secondary dark:fill-dark-secondary',
        textClass: 'text-light-secondary dark:text-dark-secondary',
        roleTagEn: 'Antardasha Lord',
        roleTagHi: 'अन्तर्दशा स्वामी',
      };
    case 'benefic':
      return {
        strokeClass: 'stroke-light-tertiary dark:stroke-dark-tertiary',
        fillClass: 'fill-light-tertiary dark:fill-dark-tertiary',
        textClass: 'text-light-tertiary dark:text-dark-tertiary',
        roleTagEn: 'Benefic Gochar',
        roleTagHi: 'शुभ गोचर',
      };
    default:
      return {
        strokeClass: 'stroke-light-error dark:stroke-dark-error',
        fillClass: 'fill-light-error dark:fill-dark-error',
        textClass: 'text-light-error dark:text-dark-error',
        roleTagEn: 'Intense Gochar',
        roleTagHi: 'तीव्र गोचर',
      };
  }
}

export const DashaTransitOverlay: React.FC<DashaTransitOverlayProps> = ({
  overlay,
  isEn,
}) => {
  const [scope, setScope] = useState<OverlayScope>('dasha-lords');
  const [focusedPlanetKey, setFocusedPlanetKey] = useState<DashaPlanetKey | null>(null);
  const [focusedHouseNum, setFocusedHouseNum] = useState<number | null>(null);

  // Determine which aspect rays are drawn on the inner chord wheel
  const visibleRays: TransitHouseAspectRay[] = useMemo(() => {
    if (focusedPlanetKey) {
      return overlay.aspectRays.filter((r) => r.fromPlanetKey === focusedPlanetKey);
    }
    if (focusedHouseNum !== null) {
      return overlay.aspectRays.filter(
        (r) => r.fromHouse === focusedHouseNum || r.toHouse === focusedHouseNum
      );
    }
    if (scope === 'dasha-lords') {
      return overlay.aspectRays.filter((r) => r.isFromDashaLord);
    }
    if (scope === 'dasha-hits') {
      return overlay.dashaHitRays;
    }
    return overlay.aspectRays;
  }, [overlay, scope, focusedPlanetKey, focusedHouseNum]);

  // Determine which transit planets list rows are shown in the side inspector
  const visiblePlanets: ActiveTransitPlanetOverlay[] = useMemo(() => {
    if (focusedPlanetKey) {
      return overlay.planets.filter((p) => p.key === focusedPlanetKey);
    }
    if (focusedHouseNum !== null) {
      return overlay.planets.filter(
        (p) =>
          p.transitHouseFromLagna === focusedHouseNum ||
          p.aspectedHouses.includes(focusedHouseNum)
      );
    }
    if (scope === 'dasha-lords') {
      return overlay.planets.filter(
        (p) =>
          p.role === 'both' ||
          p.role === 'mahadasha' ||
          p.role === 'antardasha' ||
          p.occupiesMahaHouse ||
          p.occupiesAntarHouse ||
          p.aspectsMahaHouse ||
          p.aspectsAntarHouse
      );
    }
    if (scope === 'dasha-hits') {
      return overlay.planets.filter(
        (p) =>
          p.occupiesMahaHouse ||
          p.occupiesAntarHouse ||
          p.aspectsMahaHouse ||
          p.aspectsAntarHouse
      );
    }
    return overlay.planets;
  }, [overlay.planets, scope, focusedPlanetKey, focusedHouseNum]);

  // Precompute spread coordinates for every transiting planet inside its house sector
  const planetCoords = useMemo(() => {
    const map = new Map<DashaPlanetKey, { x: number; y: number; angle: number }>();
    for (const h of overlay.houses) {
      const count = h.transitPlanets.length;
      if (count === 0) continue;
      const baseAngle = houseCenterAngleRad(h.houseNum);
      const spreadStep = count === 1 ? 0 : Math.min(0.18, 0.38 / count);
      h.transitPlanets.forEach((tp, idx) => {
        const offsetAngle = (idx - (count - 1) / 2) * spreadStep;
        const angle = baseAngle + offsetAngle;
        const r = count > 2 && idx % 2 === 1 ? R_TRANSIT - 11 : R_TRANSIT;
        const pos = polarToXY(r, angle);
        map.set(tp.key, { x: pos.x, y: pos.y, angle });
      });
    }
    return map;
  }, [overlay.houses]);

  const activeAspectedHouseSet = useMemo(() => {
    const s = new Set<number>();
    visibleRays.forEach((r) => s.add(r.toHouse));
    return s;
  }, [visibleRays]);

  const handleSelectScope = (next: OverlayScope) => {
    setScope(next);
    setFocusedPlanetKey(null);
    setFocusedHouseNum(null);
  };

  const handleTogglePlanet = (key: DashaPlanetKey) => {
    setFocusedHouseNum(null);
    setFocusedPlanetKey((prev) => (prev === key ? null : key));
  };

  const handleToggleHouse = (houseNum: number) => {
    setFocusedPlanetKey(null);
    setFocusedHouseNum((prev) => (prev === houseNum ? null : houseNum));
  };

  return (
    <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
      {/* Section Header & Scope Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-label-xs text-light-secondary dark:text-dark-secondary">
            <span>
              {isEn
                ? 'Live Gochar Transit & Parashari House-Aspect Overlay'
                : 'वर्तमान गोचर एवं पाराशरी भाव-दृष्टि चक्र'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? overlay.dateLabelEn : overlay.dateLabelHi}
            </span>
          </div>
          <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? overlay.headlineEn : overlay.headlineHi}
          </p>
          <PlainMeaning reading={overlay.plain} />
        </div>

        {/* Interactive Overlay Scope Filter */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(focusedPlanetKey || focusedHouseNum !== null) && (
            <button
              type="button"
              onClick={() => {
                setFocusedPlanetKey(null);
                setFocusedHouseNum(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                close
              </span>
              <span>{isEn ? 'Clear Focus' : 'चयन हटाएँ'}</span>
            </button>
          )}
          <div
            role="group"
            aria-label={isEn ? 'Transit overlay filter' : 'गोचर दृष्टि फ़िल्टर'}
            className="inline-flex items-center gap-1 p-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
          >
            {(
              [
                { id: 'dasha-lords', en: 'Dasha Lords', hi: 'दशा स्वामी' },
                {
                  id: 'dasha-hits',
                  en: `Dasha Hits (${overlay.dashaHitRays.length})`,
                  hi: `दशा प्रभाव (${overlay.dashaHitRays.length})`,
                },
                { id: 'all', en: 'All 9 Transits', hi: 'सभी ९ ग्रह' },
              ] as const
            ).map((opt) => {
              const active =
                scope === opt.id && !focusedPlanetKey && focusedHouseNum === null;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectScope(opt.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded text-label-xs font-medium font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? opt.en : opt.hi}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 12-Col Asymmetric Overlay: Interactive 12-House Transit Wheel (5) + Live Planet/Aspect Inspector (7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 5 Cols: Precision 12-House Dual-Ring Transit & Aspect SVG */}
        <div className="lg:col-span-5 flex flex-col items-center gap-2.5">
          <svg
            viewBox="0 0 380 380"
            role="img"
            aria-label={
              isEn
                ? `Sidereal 12-house transit and planetary aspect wheel for ${overlay.dateLabelEn}`
                : `${overlay.dateLabelHi} का १२-भाव गोचर एवं ग्रह दृष्टि चक्र`
            }
            className="w-full max-w-[350px] h-auto select-none"
          >
            {/* Outer & Inner Structural Rings */}
            <circle
              cx={CX}
              cy={CY}
              r={R_OUTER}
              className="fill-light-surface-container-low/45 dark:fill-dark-surface-container/35 stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="1"
            />
            <circle
              cx={CX}
              cy={CY}
              r={R_MID}
              className="fill-light-surface-container-lowest dark:fill-dark-surface-container-low stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="1"
            />
            <circle
              cx={CX}
              cy={CY}
              r={R_INNER}
              className="fill-none stroke-light-outline-variant/65 dark:stroke-dark-outline-variant/65"
              strokeWidth="0.75"
              strokeDasharray="2 3"
            />

            {/* 12 Interactive Bhava Sectors */}
            {overlay.houses.map((h) => {
              const isSelectedHouse = focusedHouseNum === h.houseNum;
              const isAspected = activeAspectedHouseSet.has(h.houseNum);
              const midAngle = houseCenterAngleRad(h.houseNum);
              const houseLabelPos = polarToXY(R_OUTER - 12, midAngle);
              const rashiLabelPos = polarToXY(R_OUTER - 26, midAngle);

              let fillClass = 'fill-transparent hover:fill-light-surface-container-high/40 dark:hover:fill-dark-surface-container-high/40';
              if (isSelectedHouse) {
                fillClass = 'fill-light-primary/18 dark:fill-dark-primary/22';
              } else if (h.isMahaNatalHouse && h.isAntarNatalHouse) {
                fillClass = 'fill-light-primary/14 dark:fill-dark-primary/18';
              } else if (h.isMahaNatalHouse) {
                fillClass = 'fill-light-primary/10 dark:fill-dark-primary/14';
              } else if (h.isAntarNatalHouse) {
                fillClass = 'fill-light-secondary/10 dark:fill-dark-secondary/15';
              } else if (isAspected) {
                fillClass = 'fill-light-tertiary/8 dark:fill-dark-tertiary/12';
              }

              return (
                <g
                  key={h.houseNum}
                  onClick={() => handleToggleHouse(h.houseNum)}
                  className="cursor-pointer transition-colors"
                >
                  <path
                    d={sectorPath(h.houseNum, R_MID, R_OUTER)}
                    className={`${fillClass} stroke-light-outline-variant/80 dark:stroke-dark-outline-variant/80`}
                    strokeWidth={isSelectedHouse ? 1.5 : 0.75}
                  />
                  <text
                    x={houseLabelPos.x}
                    y={houseLabelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`font-mono tabular-nums text-[9.5px] font-semibold ${
                      h.isMahaNatalHouse
                        ? 'fill-light-primary dark:fill-dark-primary'
                        : h.isAntarNatalHouse
                        ? 'fill-light-secondary dark:fill-dark-secondary'
                        : 'fill-light-on-surface dark:fill-dark-on-surface'
                    }`}
                  >
                    H{h.houseNum}
                    {h.isMahaNatalHouse && h.isAntarNatalHouse
                      ? '·MA'
                      : h.isMahaNatalHouse
                      ? '·M'
                      : h.isAntarNatalHouse
                      ? '·A'
                      : ''}
                  </text>
                  <text
                    x={rashiLabelPos.x}
                    y={rashiLabelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-body text-[8px] fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
                  >
                    {isEn ? h.rashiShortEn : h.rashiShortHi}
                  </text>
                </g>
              );
            })}

            {/* Inner Parashari House-Aspect Chords */}
            <g>
              {visibleRays.map((ray) => {
                const start = polarToXY(R_INNER, houseCenterAngleRad(ray.fromHouse));
                const end = polarToXY(R_INNER, houseCenterAngleRad(ray.toHouse));
                // Pull quadratic control point cleanly toward center for readable curved chords
                const ctrlX = CX + (start.x + end.x - 2 * CX) * 0.16;
                const ctrlY = CY + (start.y + end.y - 2 * CY) * 0.16;

                const isDashaHit = ray.hitsMahaNatalHouse || ray.hitsAntarNatalHouse;
                const strokeClass =
                  ray.fromPlanetKey === overlay.mahaPlanetKey
                    ? 'stroke-light-primary dark:stroke-dark-primary'
                    : ray.fromPlanetKey === overlay.antarPlanetKey
                    ? 'stroke-light-secondary dark:stroke-dark-secondary'
                    : ray.kind === 'benefic'
                    ? 'stroke-light-tertiary dark:stroke-dark-tertiary'
                    : 'stroke-light-error dark:stroke-dark-error';

                const opacity =
                  focusedPlanetKey || focusedHouseNum !== null
                    ? 0.9
                    : ray.isFromDashaLord || isDashaHit
                    ? 0.78
                    : 0.32;

                const strokeWidth =
                  focusedPlanetKey || isDashaHit || ray.isFromDashaLord ? 1.65 : 1.05;

                // Endpoint target dot on the aspected house boundary
                return (
                  <g key={ray.id} opacity={opacity}>
                    <path
                      d={`M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${ctrlX.toFixed(
                        1
                      )} ${ctrlY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
                      fill="none"
                      className={strokeClass}
                      strokeWidth={strokeWidth}
                      strokeDasharray={ray.isFromDashaLord ? undefined : '4 2.5'}
                    />
                    <circle
                      cx={end.x}
                      cy={end.y}
                      r={isDashaHit || focusedPlanetKey ? 2.8 : 2}
                      className={strokeClass.replaceAll('stroke-', 'fill-')}
                    />
                  </g>
                );
              })}
            </g>

            {/* Live Gochar Transiting Planet Nodes on the Middle Ring */}
            {overlay.planets.map((tp) => {
              const pos = planetCoords.get(tp.key);
              if (!pos) return null;
              const accent = getRoleAccent(tp.role);
              const isFocused = focusedPlanetKey === tp.key;
              const isDashaLord =
                tp.role === 'both' || tp.role === 'mahadasha' || tp.role === 'antardasha';
              const isDimmed =
                (focusedPlanetKey !== null && !isFocused) ||
                (focusedHouseNum !== null &&
                  tp.transitHouseFromLagna !== focusedHouseNum &&
                  !tp.aspectedHouses.includes(focusedHouseNum));

              return (
                <g
                  key={tp.key}
                  onClick={() => handleTogglePlanet(tp.key)}
                  className="cursor-pointer"
                  opacity={isDimmed ? 0.35 : 1}
                >
                  <title>
                    {isEn
                      ? `${tp.nameEn} in H${tp.transitHouseFromLagna} (${tp.rashiEn}) · Aspects H${tp.aspectedHouses.join(', H')}`
                      : `${tp.nameHi} भाव ${tp.transitHouseFromLagna} (${tp.rashiHi}) · दृष्टि भाव ${tp.aspectedHouses.join(', ')}`}
                  </title>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isFocused ? 13 : isDashaLord ? 11.5 : 9.5}
                    className={
                      isFocused || isDashaLord
                        ? `${accent.fillClass} stroke-light-surface dark:stroke-dark-surface`
                        : `fill-light-surface-container-lowest dark:fill-dark-surface-container-low ${accent.strokeClass}`
                    }
                    strokeWidth={isFocused ? 2 : 1.25}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`font-mono tabular-nums text-[11px] font-bold ${
                      isFocused || isDashaLord
                        ? 'fill-light-on-primary dark:fill-dark-on-primary'
                        : accent.fillClass
                    }`}
                  >
                    {tp.symbol}
                  </text>
                </g>
              );
            })}

            {/* Center Telemetry Hub */}
            <circle
              cx={CX}
              cy={CY}
              r={R_HUB}
              className="fill-light-surface-container-lowest dark:fill-dark-surface-container-low stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="1"
            />
            <text
              x={CX}
              y={CY - 12}
              textAnchor="middle"
              dominantBaseline="central"
              className="font-body text-[8px] uppercase tracking-wider fill-light-on-surface-variant dark:fill-dark-on-surface-variant"
            >
              {isEn ? 'Gochar' : 'गोचर'}
            </text>
            <text
              x={CX}
              y={CY + 1}
              textAnchor="middle"
              dominantBaseline="central"
              className="font-mono tabular-nums text-[10px] font-semibold fill-light-on-surface dark:fill-dark-on-surface"
            >
              {visibleRays.length} {isEn ? 'rays' : 'दृष्टि'}
            </text>
            <text
              x={CX}
              y={CY + 14}
              textAnchor="middle"
              dominantBaseline="central"
              className="font-mono tabular-nums text-[8.5px] fill-light-primary dark:fill-dark-primary"
            >
              {overlay.mahaNatalHouse ? `M:H${overlay.mahaNatalHouse}` : 'M:—'} ·{' '}
              {overlay.antarNatalHouse ? `A:H${overlay.antarNatalHouse}` : 'A:—'}
            </text>
          </svg>

          {/* Compact Non-Hue-Only Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-light-primary dark:border-dark-primary" />
              <span>{isEn ? 'Solid = Dasha Lord Drishti' : 'ठोस = दशा स्वामी दृष्टि'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-dashed border-light-tertiary dark:border-dark-tertiary" />
              <span>{isEn ? 'Dashed = Gochar Aspect' : 'खंडित = गोचर दृष्टि'}</span>
            </span>
            <span className="font-mono tabular-nums">
              {isEn ? '·M / ·A = Natal Dasha Houses' : '·M / ·A = जन्म दशा भाव'}
            </span>
          </div>
        </div>

        {/* Right 7 Cols: Interactive Planet Strip + Live House-Aspect Breakdown */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* Quick 9-Planet Focus Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {overlay.planets.map((tp) => {
              const selected = focusedPlanetKey === tp.key;
              const isDashaLord =
                tp.role === 'both' || tp.role === 'mahadasha' || tp.role === 'antardasha';
              return (
                <button
                  key={tp.key}
                  type="button"
                  onClick={() => handleTogglePlanet(tp.key)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                      : isDashaLord
                      ? 'border-light-secondary/60 dark:border-dark-secondary/60 bg-light-secondary/8 dark:bg-dark-secondary/14 text-light-on-surface dark:text-dark-on-surface hover:bg-light-secondary/16 dark:hover:bg-dark-secondary/22'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/35 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span aria-hidden="true">{tp.symbol}</span>
                  <span className="font-sans">{isEn ? tp.nameEn : tp.nameHi}</span>
                  <span className="opacity-80">H{tp.transitHouseFromLagna}</span>
                  {tp.isRetrograde && <span className="opacity-80">R</span>}
                </button>
              );
            })}
          </div>

          {/* Focused House Notice when clicking a wheel sector */}
          {focusedHouseNum !== null && (
            <div className="text-body-xs text-light-on-surface dark:text-dark-on-surface pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between gap-2">
              <span>
                {isEn
                  ? `Showing transits occupying or aspecting House ${focusedHouseNum} (${overlay.houses[focusedHouseNum - 1]?.rashiShortEn})`
                  : `भाव ${focusedHouseNum} (${overlay.houses[focusedHouseNum - 1]?.rashiShortHi}) में स्थित या दृष्टि डालने वाले गोचर ग्रह`}
              </span>
              <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                {visiblePlanets.length} {isEn ? 'active' : 'सक्रिय'}
              </span>
            </div>
          )}

          {/* Live Transits & House Aspects List */}
          {visiblePlanets.length === 0 ? (
            <p className="py-4 text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'No live transit aspects hit the selected filter today. Switch to "All 9 Transits" or click any house on the wheel.'
                : 'इस फ़िल्टर में आज कोई सीधा गोचर प्रभाव नहीं है। “सभी ९ ग्रह” चुनें या चक्र में किसी भाव पर क्लिक करें।'}
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {visiblePlanets.slice(0, 6).map((tp) => {
                const accent = getRoleAccent(tp.role);
                const hitsDasha =
                  tp.occupiesMahaHouse ||
                  tp.occupiesAntarHouse ||
                  tp.aspectsMahaHouse ||
                  tp.aspectsAntarHouse;

                return (
                  <div
                    key={tp.key}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                        <span
                          className={`font-mono tabular-nums text-title-sm font-bold ${accent.textClass}`}
                          aria-hidden="true"
                        >
                          {tp.symbol}
                        </span>
                        <span className="font-title text-label-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? tp.nameEn : tp.nameHi}
                          {tp.isRetrograde ? (isEn ? ' (R)' : ' (वक्री)') : ''}
                        </span>
                        <span className={`font-body text-label-xs ${accent.textClass}`}>
                          · {isEn ? accent.roleTagEn : accent.roleTagHi}
                        </span>
                      </div>

                      <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {isEn
                          ? `H${tp.transitHouseFromLagna} Lagna · H${tp.transitHouseFromMoon} Moon · ${tp.rashiEn} ${tp.degreeInRashi.toFixed(1)}°`
                          : `लग्न भाव ${tp.transitHouseFromLagna} · चन्द्र भाव ${tp.transitHouseFromMoon} · ${tp.rashiHi} ${tp.degreeInRashi.toFixed(1)}°`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-body-xs">
                      <span
                        className={
                          hitsDasha
                            ? 'font-medium text-light-on-surface dark:text-dark-on-surface'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }
                      >
                        {isEn ? tp.summaryEn : tp.summaryHi}
                      </span>

                      <span className="font-mono tabular-nums text-label-xs text-light-secondary dark:text-dark-secondary shrink-0">
                        {isEn ? 'Aspects → ' : 'दृष्टि → '}
                        {tp.aspectedHouses
                          .map((hNum, idx) => `H${hNum} (${tp.aspectOffsets[idx]})`)
                          .join(', ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
