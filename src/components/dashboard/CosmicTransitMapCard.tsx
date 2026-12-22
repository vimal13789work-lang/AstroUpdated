import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { CityLocation } from '../../data/indianCities';
import { AppLanguageMode } from '../../lib/i18n';
import { AshtakavargaReport } from '../../lib/ashtakavarga';
import { KundaliData, PlanetKey } from '../../lib/vedicKundali';
import {
  buildCosmicTransitMapData,
  PlanetOrbitTrack,
  PlanetTransitPoint,
  TransitHouseAnchor,
  TransitWindowMode,
} from '../../lib/cosmicTransitMap';
import { WorkspaceTabId } from '../../types/navigation';

export interface CosmicTransitMapCardProps {
  selectedDate: Date;
  kundali: KundaliData;
  ashtakavargaReport?: AshtakavargaReport;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onShiftDate: (deltaDays: number) => void;
  onNavigate?: (tab: WorkspaceTabId) => void;
  onOpenShareStudio?: () => void;
  className?: string;
}

type MapChartMode = 'matrix' | 'mandala';
type PlanetFilterGroup = 'all' | 'inner' | 'outer';

const MATRIX_W = 920;
const MATRIX_H = 440;
const MATRIX_MARGIN = { top: 20, right: 24, bottom: 34, left: 108 };

const MANDALA_SIZE = 440;
const MANDALA_CX = MANDALA_SIZE / 2;
const MANDALA_CY = MANDALA_SIZE / 2;

function splitContinuousHouseSegments(
  points: PlanetTransitPoint[]
): PlanetTransitPoint[][] {
  if (points.length === 0) return [];
  const segments: PlanetTransitPoint[][] = [[points[0]]];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    // Split if planet wrapped across House 12 <-> House 1 boundary
    if (Math.abs(curr.houseProgress - prev.houseProgress) > 5.5) {
      segments.push([curr]);
    } else {
      segments[segments.length - 1].push(curr);
    }
  }
  return segments;
}

function diffWholeDays(from: Date, to: Date): number {
  const a = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
    12,
    0,
    0,
    0
  ).getTime();
  const b = new Date(
    to.getFullYear(),
    to.getMonth(),
    to.getDate(),
    12,
    0,
    0,
    0
  ).getTime();
  return Math.round((b - a) / 86400000);
}

/**
 * Converts house progress [1..13) into polar angle (radians) for d3.arc()
 * where 0 rad = 12 o'clock and positive angles run counter-clockwise (standard Jyotish chakra).
 */
function houseProgressToArcAngle(houseProgress: number): number {
  const normalizedHouses = houseProgress - 1; // 0..12
  return -(normalizedHouses / 12) * Math.PI * 2;
}

export const CosmicTransitMapCard: React.FC<CosmicTransitMapCardProps> = ({
  selectedDate,
  kundali,
  ashtakavargaReport,
  city,
  languageMode,
  onShiftDate,
  onNavigate,
  onOpenShareStudio,
  className = '',
}) => {
  const isEn = languageMode === 'en';

  const [chartMode, setChartMode] = useState<MapChartMode>('matrix');
  const [anchorMode, setAnchorMode] = useState<TransitHouseAnchor>('lagna');
  const [windowMode, setWindowMode] = useState<TransitWindowMode>('forward30');
  const [filterGroup, setFilterGroup] = useState<PlanetFilterGroup>('all');
  const [focusedPlanet, setFocusedPlanet] = useState<PlanetKey | null>(null);
  const [focusedHouse, setFocusedHouse] = useState<number | null>(null);
  const [showPersonalOverlay, setShowPersonalOverlay] = useState<boolean>(true);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const dateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const natalMoonIdx =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? -1;

  const mapData = useMemo(
    () =>
      buildCosmicTransitMapData({
        selectedDate,
        kundali,
        city,
        anchorMode,
        windowMode,
        dayCount: 30,
        ashtakavargaReport,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey, kundali.lagnaRashiIndex, natalMoonIdx, city.id, anchorMode, windowMode]
  );

  const [inspectedDayIndex, setInspectedDayIndex] = useState<number>(
    mapData.selectedDayIndex
  );

  useEffect(() => {
    setInspectedDayIndex(mapData.selectedDayIndex);
    setIsAnimating(false);
  }, [mapData.selectedDayIndex, dateKey, windowMode]);

  // 30-day playback timer with clean teardown
  useEffect(() => {
    if (!isAnimating) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const intervalMs = prefersReduced ? 650 : 320;
    const timer = window.setInterval(() => {
      setInspectedDayIndex((prev) => (prev + 1) % mapData.days.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isAnimating, mapData.days.length]);

  const svgMatrixRef = useRef<SVGSVGElement | null>(null);

  const visibleTracks = useMemo(() => {
    if (filterGroup === 'inner') {
      return mapData.tracks.filter(
        (t) => t.speedTier === 'fast' || t.speedTier === 'inner'
      );
    }
    if (filterGroup === 'outer') {
      return mapData.tracks.filter((t) => t.speedTier === 'outer');
    }
    return mapData.tracks;
  }, [mapData.tracks, filterGroup]);

  // D3 Scales & Path Generators for House Matrix View
  const matrixD3 = useMemo(() => {
    const xScale = d3
      .scaleLinear()
      .domain([0, mapData.days.length - 1])
      .range([MATRIX_MARGIN.left, MATRIX_W - MATRIX_MARGIN.right]);

    const yScale = d3
      .scaleLinear()
      .domain([1, 13])
      .range([MATRIX_MARGIN.top, MATRIX_H - MATRIX_MARGIN.bottom]);

    const lineGen = d3
      .line<PlanetTransitPoint>()
      .x((d) => xScale(d.dayIndex))
      .y((d) => yScale(d.houseProgress))
      .curve(d3.curveMonotoneX);

    const trackPaths = visibleTracks.map((track) => {
      const segments = splitContinuousHouseSegments(track.points);
      const pathStrings = segments
        .map((seg) => lineGen(seg) ?? '')
        .filter(Boolean);
      const ingressPoints = track.points.filter((p) => p.isIngress);
      return {
        track,
        pathStrings,
        ingressPoints,
      };
    });

    const xTicks = [0, 4, 9, 14, 19, 24, 29].filter(
      (idx) => idx < mapData.days.length
    );

    return { xScale, yScale, trackPaths, xTicks };
  }, [mapData.days.length, visibleTracks]);

  // D3 Scales & Arc Generators for Orbital Bhava Mandala View
  const mandalaD3 = useMemo(() => {
    const outerRadius = 194;
    const innerHubRadius = 46;

    const rTrackScale = d3
      .scaleLinear()
      .domain([0, mapData.tracks.length - 1])
      .range([innerHubRadius + 18, outerRadius - 28]);

    const sectorArcGen = d3
      .arc<{ houseNumber: number }>()
      .innerRadius(innerHubRadius)
      .outerRadius(outerRadius)
      .startAngle((d) => houseProgressToArcAngle(d.houseNumber + 1))
      .endAngle((d) => houseProgressToArcAngle(d.houseNumber));

    const outerRingLabelGen = d3
      .arc<{ houseNumber: number }>()
      .innerRadius(outerRadius - 14)
      .outerRadius(outerRadius - 14)
      .startAngle((d) => houseProgressToArcAngle(d.houseNumber + 1))
      .endAngle((d) => houseProgressToArcAngle(d.houseNumber));

    const trailLineGen = d3
      .lineRadial<PlanetTransitPoint>()
      .angle((d) => houseProgressToArcAngle(d.houseProgress))
      .curve(d3.curveLinear);

    const orbitalTracks = visibleTracks.map((track) => {
      const r = rTrackScale(track.orbitalOrder);
      const trailPath =
        trailLineGen.radius(r)(track.points) ?? '';
      const natalAngle = houseProgressToArcAngle(track.natalHouse + 0.5);
      const natalX = Math.sin(natalAngle) * r;
      const natalY = -Math.cos(natalAngle) * r;
      return {
        track,
        radius: r,
        trailPath,
        natalX,
        natalY,
      };
    });

    return {
      outerRadius,
      innerHubRadius,
      rTrackScale,
      sectorArcGen,
      outerRingLabelGen,
      orbitalTracks,
    };
  }, [mapData.tracks.length, visibleTracks]);

  const handleMatrixPointer = (
    e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>
  ) => {
    if (!svgMatrixRef.current) return;
    const [px] = d3.pointer(e, svgMatrixRef.current);
    const rawIdx = matrixD3.xScale.invert(px);
    const clamped = Math.max(
      0,
      Math.min(mapData.days.length - 1, Math.round(rawIdx))
    );
    setIsAnimating(false);
    setInspectedDayIndex(clamped);
  };

  const handleMatrixKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setIsAnimating(false);
      setInspectedDayIndex((prev) =>
        Math.min(mapData.days.length - 1, prev + 1)
      );
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setIsAnimating(false);
      setInspectedDayIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setIsAnimating(false);
      setInspectedDayIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setIsAnimating(false);
      setInspectedDayIndex(mapData.days.length - 1);
    }
  };

  const inspectedDay =
    mapData.days[inspectedDayIndex] ?? mapData.days[mapData.selectedDayIndex];
  const deltaDays = diffWholeDays(selectedDate, inspectedDay.date);

  const inspectedTrackRows = useMemo(() => {
    return visibleTracks.map((track) => ({
      track,
      point: track.points[inspectedDayIndex] ?? track.points[0],
    }));
  }, [visibleTracks, inspectedDayIndex]);

  const inspectedHousesMap = useMemo(() => {
    const grouped = new Map<number, PlanetOrbitTrack[]>();
    for (const row of inspectedTrackRows) {
      const h = row.point.house;
      const list = grouped.get(h) ?? [];
      list.push(row.track);
      grouped.set(h, list);
    }
    return grouped;
  }, [inspectedTrackRows]);

  const displayedIngresses = useMemo(() => {
    if (focusedPlanet) {
      return mapData.ingresses.filter((ev) => ev.planetKey === focusedPlanet);
    }
    const visibleSet = new Set(visibleTracks.map((t) => t.planetKey));
    return mapData.ingresses.filter((ev) => visibleSet.has(ev.planetKey));
  }, [mapData.ingresses, focusedPlanet, visibleTracks]);

  const highlightedTrack: PlanetOrbitTrack | null = useMemo(() => {
    if (!focusedPlanet) return null;
    return (
      mapData.tracks.find((t) => t.planetKey === focusedPlanet) ?? null
    );
  }, [mapData.tracks, focusedPlanet]);

  return (
    <article
      aria-label={isEn ? 'Cosmic Transit Map' : 'ब्रह्मांडीय गोचर मानचित्र'}
      className={`rounded-2xl border border-purple-300/80 dark:border-purple-800/70 bg-gradient-to-br from-purple-500/10 via-white to-sky-500/10 dark:from-purple-950/40 dark:via-dark-surface-container-low dark:to-sky-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col gap-3 ${className}`}
    >
      {/* Header Row */}
      <header className="flex flex-col gap-2 pb-2.5 border-b border-purple-200/70 dark:border-purple-800/60">
        <div className="flex items-start gap-2.5">
          <span
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 via-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-purple-500/25 shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">planet</span>
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-purple-900/80 dark:text-purple-200/90">
              <span className="font-semibold text-purple-700 dark:text-purple-300">
                {isEn ? 'Cosmic Transit Map' : 'ब्रह्मांडीय गोचर मानचित्र'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isEn ? mapData.rangeLabelEn : mapData.rangeLabelHi}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn ? mapData.anchorLabelEn : mapData.anchorLabelHi}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isEn
                  ? `${mapData.ingresses.length} Crossings`
                  : `${mapData.ingresses.length} भाव परिवर्तन`}
              </span>
            </div>

            <h2 className="font-headline text-base sm:text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn
                ? '30-Day Planetary Movement Through Vedic Houses'
                : '३०-दिवसीय नवग्रह भाव संचरण मानचित्र'}
            </h2>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Visualization View Toggle */}
          <div
            role="group"
            aria-label={isEn ? 'Map View Mode' : 'मानचित्र दृश्य'}
            className="inline-flex items-center p-0.5 rounded-lg border border-purple-200/80 dark:border-purple-800/70 bg-purple-100/60 dark:bg-purple-950/60 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setChartMode('matrix')}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-md transition-colors whitespace-nowrap ${
                chartMode === 'matrix'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-purple-800 dark:text-purple-200 hover:text-purple-950 dark:hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                ssid_chart
              </span>
              <span>{isEn ? 'House Lanes' : 'भाव समयरेखा'}</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('mandala')}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-md transition-colors whitespace-nowrap ${
                chartMode === 'mandala'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-purple-800 dark:text-purple-200 hover:text-purple-950 dark:hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                donut_large
              </span>
              <span>{isEn ? 'Bhava Mandala' : 'भाव चक्र'}</span>
            </button>
          </div>

          {/* House Anchor Toggle: Lagna vs Moon */}
          <div
            role="group"
            aria-label={isEn ? 'Reference House Frame' : 'आधार भाव चक्र'}
            className="inline-flex items-center p-0.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-100/60 dark:bg-indigo-950/60 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setAnchorMode('lagna')}
              className={`min-h-[30px] px-2.5 rounded-md transition-colors whitespace-nowrap ${
                anchorMode === 'lagna'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-indigo-800 dark:text-indigo-200 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Lagna H1' : 'जन्म लग्न'}
            </button>
            <button
              type="button"
              onClick={() => setAnchorMode('moon')}
              className={`min-h-[30px] px-2.5 rounded-md transition-colors whitespace-nowrap ${
                anchorMode === 'moon'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-indigo-800 dark:text-indigo-200 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Moon Gochar' : 'चन्द्र लग्न'}
            </button>
          </div>

          {/* Window Mode Toggle */}
          <div
            role="group"
            aria-label={isEn ? '30-Day Range' : '३०-दिवसीय अवधि'}
            className="inline-flex items-center p-0.5 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-100/60 dark:bg-sky-950/60 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setWindowMode('forward30')}
              className={`min-h-[30px] px-2.5 rounded-md transition-colors whitespace-nowrap ${
                windowMode === 'forward30'
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-sky-800 dark:text-sky-200 hover:text-sky-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Next 30d' : 'आगामी ३० दिन'}
            </button>
            <button
              type="button"
              onClick={() => setWindowMode('centered30')}
              className={`min-h-[30px] px-2.5 rounded-md transition-colors whitespace-nowrap ${
                windowMode === 'centered30'
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-sky-800 dark:text-sky-200 hover:text-sky-950 dark:hover:text-white'
              }`}
            >
              {isEn ? '±15d' : '±१५ दिन'}
            </button>
          </div>

          <button
            type="button"
            aria-pressed={showPersonalOverlay}
            onClick={() => setShowPersonalOverlay((v) => !v)}
            className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
              showPersonalOverlay
                ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-white/80 dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              layers
            </span>
            <span>{isEn ? 'Bindus' : 'अष्टकवर्ग व योग'}</span>
          </button>

          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              className="min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-purple-300 dark:border-purple-700 bg-white/80 dark:bg-dark-surface-container text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
              <span>{isEn ? 'Share' : 'शेयर कार्ड'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Planet Speed Filter + Planet Focus Bar */}
      <div className="flex flex-col gap-2">
        <div
          role="group"
          aria-label={isEn ? 'Planet Velocity Filter' : 'ग्रह गति फ़िल्टर'}
          className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg border border-purple-200/70 dark:border-purple-800/60 bg-white/75 dark:bg-dark-surface-container/70 self-start text-[11px] font-semibold"
        >
          {(
            [
              { id: 'all', en: 'All 9 Planets', hi: 'सभी ९ ग्रह' },
              { id: 'inner', en: 'Fast (Moon–Mars)', hi: 'तीव्र (चन्द्र–मंगल)' },
              { id: 'outer', en: 'Slow (Jupiter–Ketu)', hi: 'मंद (गुरु–केतु)' },
            ] as { id: PlanetFilterGroup; en: string; hi: string }[]
          ).map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => {
                setFilterGroup(grp.id);
                setFocusedPlanet(null);
              }}
              className={`min-h-[28px] px-2.5 rounded-md transition-colors whitespace-nowrap ${
                filterGroup === grp.id
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {isEn ? grp.en : grp.hi}
            </button>
          ))}
        </div>

        {/* Clickable Planet Selector Strip */}
        <div
          role="group"
          aria-label={isEn ? 'Isolate Planet Track' : 'ग्रह पथ चुनें'}
          className="flex flex-wrap items-center gap-1"
        >
          {visibleTracks.map((track) => {
            const isSelected = focusedPlanet === track.planetKey;
            const currentPt = track.points[inspectedDayIndex] ?? track.points[0];
            return (
              <button
                key={track.planetKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setFocusedPlanet((prev) =>
                    prev === track.planetKey ? null : track.planetKey
                  )
                }
                className={`min-h-[28px] inline-flex items-center gap-1 px-2 rounded-lg border text-[11px] font-semibold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'border-purple-500 bg-purple-500/15 text-light-on-surface dark:text-dark-on-surface shadow-2xs'
                    : 'border-purple-200/70 dark:border-purple-800/60 bg-white/75 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface hover:border-purple-400'
                } motion-reduce:transition-none`}
              >
                <span
                  className="text-xs font-bold leading-none"
                  style={{ color: track.color }}
                  aria-hidden="true"
                >
                  {track.symbol}
                </span>
                <span>{isEn ? track.nameEn : track.nameHi}</span>
                <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  H{currentPt.house}
                </span>
              </button>
            );
          })}
          {focusedPlanet && (
            <button
              type="button"
              onClick={() => setFocusedPlanet(null)}
              className="min-h-[28px] px-2 rounded-lg text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:underline"
            >
              {isEn ? 'Show All' : 'सभी दिखाएँ'}
            </button>
          )}
        </div>
      </div>

      {/* Main Visualization Canvas + Inspected Day Inspector */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-3.5 items-start">
        {/* D3 Chart Area */}
        <div className="2xl:col-span-8 flex flex-col gap-2 min-w-0">
          {chartMode === 'matrix' && (
            <div className="sm:hidden flex items-center justify-end gap-1 text-[10px] font-medium text-purple-700 dark:text-purple-300">
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">swipe</span>
              <span>{isEn ? 'Swipe matrix horizontally' : 'मैट्रिक्स दाएँ-बाएँ खिसकाएँ'}</span>
            </div>
          )}
          {chartMode === 'matrix' ? (
            <div className="rounded-xl border border-purple-200/80 dark:border-purple-800/70 bg-white/80 dark:bg-dark-surface-container/70 p-2 overflow-x-auto overscroll-x-contain">
              <svg
                ref={svgMatrixRef}
                tabIndex={0}
                viewBox={`0 0 ${MATRIX_W} ${MATRIX_H}`}
                className="w-full min-w-[640px] h-auto select-none cursor-crosshair text-light-on-surface dark:text-dark-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                role="img"
                aria-label={
                  isEn
                    ? 'D3 chart plotting planetary progression across Vedic houses 1 through 12 over 30 days. Use Left and Right arrow keys to inspect individual days.'
                    : '३० दिनों में १ से १२ भावों में ग्रहों के संचरण का D3 मानचित्र। दिन बदलने के लिए बाएँ और दाएँ तीर कुंजी दबाएँ।'
                }
                onPointerMove={handleMatrixPointer}
                onClick={handleMatrixPointer}
                onKeyDown={handleMatrixKeyDown}
              >
                {/* Alternating House Bands (H1..H12) */}
                {mapData.houses.map((house) => {
                  const yTop = matrixD3.yScale(house.houseNumber);
                  const yBot = matrixD3.yScale(house.houseNumber + 1);
                  const laneH = yBot - yTop;
                  const isHouseFocused = focusedHouse === house.houseNumber;
                  const occupiedByCount =
                    inspectedHousesMap.get(house.houseNumber)?.length ?? 0;

                  const bandFillClass = isHouseFocused
                    ? 'fill-indigo-500/14 dark:fill-indigo-400/18'
                    : showPersonalOverlay && house.savTier === 'strong'
                      ? 'fill-emerald-500/[0.06] dark:fill-emerald-400/[0.08]'
                      : showPersonalOverlay && house.savTier === 'effort'
                        ? 'fill-amber-500/[0.06] dark:fill-amber-400/[0.08]'
                        : house.houseNumber % 2 === 1
                          ? 'fill-slate-900/[0.025] dark:fill-white/[0.03]'
                          : 'fill-transparent';

                  return (
                    <g
                      key={house.houseNumber}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedHouse((prev) =>
                          prev === house.houseNumber ? null : house.houseNumber
                        );
                      }}
                    >
                      <rect
                        x={MATRIX_MARGIN.left}
                        y={yTop}
                        width={MATRIX_W - MATRIX_MARGIN.left - MATRIX_MARGIN.right}
                        height={laneH}
                        className={bandFillClass}
                      />
                      <line
                        x1={MATRIX_MARGIN.left}
                        x2={MATRIX_W - MATRIX_MARGIN.right}
                        y1={yTop}
                        y2={yTop}
                        className="stroke-slate-300/60 dark:stroke-slate-700/60"
                        strokeWidth={1}
                      />
                      {/* Y-Axis House + Sign + SAV Bindu Label */}
                      <text
                        x={MATRIX_MARGIN.left - 10}
                        y={yTop + laneH * 0.55}
                        textAnchor="end"
                        className={`text-[11px] font-mono tabular-nums ${
                          isHouseFocused || occupiedByCount > 0
                            ? 'fill-current font-bold'
                            : 'fill-slate-500 dark:fill-slate-400 font-medium'
                        }`}
                      >
                        H{house.houseNumber} ·{' '}
                        {isEn ? house.rashiShortEn : house.rashiNameHi}
                        {showPersonalOverlay ? ` (${house.savBindus})` : ''}
                      </text>
                    </g>
                  );
                })}

                {/* Bottom boundary of House 12 */}
                <line
                  x1={MATRIX_MARGIN.left}
                  x2={MATRIX_W - MATRIX_MARGIN.right}
                  y1={matrixD3.yScale(13)}
                  y2={matrixD3.yScale(13)}
                  className="stroke-slate-300/80 dark:stroke-slate-700/80"
                  strokeWidth={1}
                />

                {/* Vertical X-Axis Day Ticks */}
                {matrixD3.xTicks.map((dayIdx) => {
                  const x = matrixD3.xScale(dayIdx);
                  const d = mapData.days[dayIdx];
                  return (
                    <g key={dayIdx}>
                      <line
                        x1={x}
                        x2={x}
                        y1={MATRIX_MARGIN.top}
                        y2={matrixD3.yScale(13)}
                        className="stroke-slate-300/50 dark:stroke-slate-700/50"
                        strokeDasharray="2 3"
                        strokeWidth={1}
                      />
                      <text
                        x={x}
                        y={MATRIX_H - 12}
                        textAnchor="middle"
                        className="text-[11px] font-mono tabular-nums fill-slate-500 dark:fill-slate-400"
                      >
                        {isEn ? d.shortLabelEn : d.shortLabelHi}
                      </text>
                    </g>
                  );
                })}

                {/* Selected Base Date Vertical Reference */}
                {mapData.selectedDayIndex >= 0 && (
                  <line
                    x1={matrixD3.xScale(mapData.selectedDayIndex)}
                    x2={matrixD3.xScale(mapData.selectedDayIndex)}
                    y1={MATRIX_MARGIN.top}
                    y2={matrixD3.yScale(13)}
                    className="stroke-amber-500/70 dark:stroke-amber-400/70"
                    strokeDasharray="4 3"
                    strokeWidth={1.5}
                  />
                )}

                {/* D3 Planetary Trajectories across Houses */}
                {matrixD3.trackPaths.map(({ track, pathStrings, ingressPoints }) => {
                  const isDimmed =
                    focusedPlanet !== null && focusedPlanet !== track.planetKey;
                  const strokeOpacity = isDimmed ? 0.16 : 0.9;
                  const strokeWidth =
                    focusedPlanet === track.planetKey ? 3 : 2;

                  return (
                    <g key={track.planetKey}>
                      {pathStrings.map((dPath, idx) => (
                        <path
                          key={idx}
                          d={dPath}
                          fill="none"
                          stroke={track.color}
                          strokeWidth={strokeWidth}
                          strokeOpacity={strokeOpacity}
                          strokeLinecap="round"
                        />
                      ))}

                      {/* House Ingress Transition Markers */}
                      {!isDimmed &&
                        ingressPoints.map((pt) => (
                          <circle
                            key={`ing-${track.planetKey}-${pt.dayIndex}`}
                            cx={matrixD3.xScale(pt.dayIndex)}
                            cy={matrixD3.yScale(pt.houseProgress)}
                            r={3.2}
                            fill={track.color}
                            className="stroke-white dark:stroke-slate-900"
                            strokeWidth={1.2}
                          />
                        ))}
                    </g>
                  );
                })}

                {/* Natal Exact Conjunction (Yuti) Trigger Diamonds */}
                {showPersonalOverlay &&
                  mapData.natalTriggers
                    .filter((tr) =>
                      visibleTracks.some((t) => t.planetKey === tr.planetKey)
                    )
                    .map((tr) => {
                      const track = visibleTracks.find(
                        (t) => t.planetKey === tr.planetKey
                      );
                      const pt = track?.points[tr.dayIndex];
                      if (!track || !pt) return null;
                      const isDimmed =
                        focusedPlanet !== null &&
                        focusedPlanet !== tr.planetKey;
                      if (isDimmed) return null;
                      const tx = matrixD3.xScale(tr.dayIndex);
                      const ty = matrixD3.yScale(pt.houseProgress);
                      return (
                        <g
                          key={tr.id}
                          transform={`translate(${tx}, ${ty}) rotate(45)`}
                        >
                          <rect
                            x={-4.2}
                            y={-4.2}
                            width={8.4}
                            height={8.4}
                            fill="#f59e0b"
                            className="stroke-white dark:stroke-slate-900"
                            strokeWidth={1.3}
                          />
                        </g>
                      );
                    })}

                {/* Active Inspected Day Crosshair + Planetary Dots */}
                <line
                  x1={matrixD3.xScale(inspectedDayIndex)}
                  x2={matrixD3.xScale(inspectedDayIndex)}
                  y1={MATRIX_MARGIN.top - 4}
                  y2={matrixD3.yScale(13)}
                  className="stroke-indigo-600 dark:stroke-indigo-400"
                  strokeWidth={1.8}
                />

                {visibleTracks.map((track) => {
                  const pt =
                    track.points[inspectedDayIndex] ?? track.points[0];
                  const cx = matrixD3.xScale(pt.dayIndex);
                  const cy = matrixD3.yScale(pt.houseProgress);
                  const isDimmed =
                    focusedPlanet !== null && focusedPlanet !== track.planetKey;
                  if (isDimmed) return null;

                  return (
                    <g key={`dot-${track.planetKey}`}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={5.5}
                        fill={track.color}
                        className="stroke-white dark:stroke-slate-900"
                        strokeWidth={1.8}
                      />
                      <text
                        x={cx + 8}
                        y={cy + 3.5}
                        className="text-[11px] font-bold fill-current pointer-events-none"
                      >
                        {track.symbol}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            /* D3 Concentric Bhava Mandala + 30-Day Motion Trail Arcs */
            <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col items-center">
              <svg
                viewBox={`0 0 ${MANDALA_SIZE} ${MANDALA_SIZE}`}
                className="w-full max-w-[440px] h-auto select-none text-light-on-surface dark:text-dark-on-surface"
                role="img"
                aria-label={
                  isEn
                    ? 'D3 orbital Bhava Mandala showing 30-day planetary motion arcs across 12 Vedic houses'
                    : '१२ वैदिक भावों में ३०-दिवसीय ग्रह पथ दिखाने वाला D3 भाव चक्र'
                }
              >
                <g transform={`translate(${MANDALA_CX}, ${MANDALA_CY})`}>
                  {/* 12 House Sectors via d3.arc() */}
                  {mapData.houses.map((house) => {
                    const sectorPath =
                      mandalaD3.sectorArcGen({ houseNumber: house.houseNumber }) ??
                      '';
                    const [lx, ly] = mandalaD3.outerRingLabelGen.centroid({
                      houseNumber: house.houseNumber,
                    });
                    const isHouseFocused = focusedHouse === house.houseNumber;

                    return (
                      <g
                        key={house.houseNumber}
                        className="cursor-pointer"
                        onClick={() =>
                          setFocusedHouse((prev) =>
                            prev === house.houseNumber ? null : house.houseNumber
                          )
                        }
                      >
                        <path
                          d={sectorPath}
                          className={`stroke-slate-300/75 dark:stroke-slate-700/75 transition-colors ${
                            isHouseFocused
                              ? 'fill-indigo-500/14 dark:fill-indigo-400/18'
                              : house.houseNumber % 2 === 1
                                ? 'fill-slate-900/[0.025] dark:fill-white/[0.03]'
                                : 'fill-transparent'
                          }`}
                          strokeWidth={1}
                        />
                        <text
                          x={lx}
                          y={ly + 3}
                          textAnchor="middle"
                          className="text-[10px] font-mono font-bold tabular-nums fill-slate-600 dark:fill-slate-300"
                        >
                          H{house.houseNumber}
                        </text>
                      </g>
                    );
                  })}

                  {/* Concentric Orbital Guide Rings + 30-Day Swept Arcs */}
                  {mandalaD3.orbitalTracks.map(
                    ({ track, radius, trailPath, natalX, natalY }) => {
                      const pt =
                        track.points[inspectedDayIndex] ?? track.points[0];
                      const angle = houseProgressToArcAngle(pt.houseProgress);
                      const px = Math.sin(angle) * radius;
                      const py = -Math.cos(angle) * radius;
                      const isDimmed =
                        focusedPlanet !== null &&
                        focusedPlanet !== track.planetKey;

                      return (
                        <g
                          key={track.planetKey}
                          opacity={isDimmed ? 0.16 : 1}
                          className="cursor-pointer"
                          onClick={() =>
                            setFocusedPlanet((prev) =>
                              prev === track.planetKey ? null : track.planetKey
                            )
                          }
                        >
                          <circle
                            r={radius}
                            fill="none"
                            className="stroke-slate-300/40 dark:stroke-slate-700/40"
                            strokeWidth={0.8}
                          />

                          {/* 30-day orbital motion trail */}
                          {trailPath && (
                            <path
                              d={trailPath}
                              fill="none"
                              stroke={track.color}
                              strokeWidth={
                                focusedPlanet === track.planetKey ? 3.5 : 2.2
                              }
                              strokeOpacity={0.75}
                              strokeLinecap="round"
                            />
                          )}

                          {/* Natal House Anchor Marker */}
                          <circle
                            cx={natalX}
                            cy={natalY}
                            r={2.8}
                            fill="none"
                            stroke={track.color}
                            strokeWidth={1.3}
                            strokeOpacity={0.65}
                          />

                          {/* Live Inspected Day Planet Position */}
                          <circle
                            cx={px}
                            cy={py}
                            r={8.5}
                            fill={track.color}
                            className="stroke-white dark:stroke-slate-900"
                            strokeWidth={1.8}
                          />
                          <text
                            x={px}
                            y={py + 3.5}
                            textAnchor="middle"
                            className="text-[10px] font-bold fill-white pointer-events-none"
                          >
                            {track.symbol}
                          </text>
                        </g>
                      );
                    }
                  )}

                  {/* Center Anchor Hub */}
                  <circle
                    r={mandalaD3.innerHubRadius - 4}
                    className="fill-light-surface-container-lowest dark:fill-dark-surface-container stroke-light-outline-variant dark:stroke-dark-outline-variant"
                    strokeWidth={1}
                  />
                  <text
                    y={-4}
                    textAnchor="middle"
                    className="text-[11px] font-bold fill-current"
                  >
                    {isEn ? inspectedDay.shortLabelEn : inspectedDay.shortLabelHi}
                  </text>
                  <text
                    y={12}
                    textAnchor="middle"
                    className="text-[10px] font-mono tabular-nums fill-slate-500 dark:fill-slate-400"
                  >
                    {anchorMode === 'lagna'
                      ? isEn
                        ? 'Lagna H1'
                        : 'लग्न H1'
                      : isEn
                        ? 'Moon H1'
                        : 'चन्द्र H1'}
                  </text>
                </g>
              </svg>
            </div>
          )}

          {/* 30-Day Interactive Time Scrubber & Playback Bar */}
          <div className="rounded-xl border border-purple-200/80 dark:border-purple-800/70 bg-white/75 dark:bg-dark-surface-container/70 p-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAnimating((v) => !v)}
                className="min-h-[32px] inline-flex items-center gap-1 px-3 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-[11px] font-bold transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {isAnimating ? 'pause' : 'play_arrow'}
                </span>
                <span>
                  {isAnimating
                    ? isEn
                      ? 'Pause'
                      : 'रोकें'
                    : isEn
                      ? 'Animate 30d'
                      : '३०-दिन चलाएँ'}
                </span>
              </button>

              <span className="text-[11px] font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                {isEn ? inspectedDay.shortLabelEn : inspectedDay.shortLabelHi} ·{' '}
                {isEn
                  ? `Day ${inspectedDayIndex + 1}/30`
                  : `दिन ${inspectedDayIndex + 1}/३०`}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-1 min-w-[160px]">
              <label htmlFor="cosmic-transit-day-slider" className="sr-only">
                {isEn ? 'Scrub 30-day transit date' : '३०-दिवसीय गोचर तिथि चुनें'}
              </label>
              <input
                id="cosmic-transit-day-slider"
                type="range"
                min={0}
                max={mapData.days.length - 1}
                value={inspectedDayIndex}
                onChange={(e) => {
                  setIsAnimating(false);
                  setInspectedDayIndex(Number(e.target.value));
                }}
                className="w-full accent-purple-600 dark:accent-purple-400 cursor-pointer"
              />

              {deltaDays !== 0 && (
                <button
                  type="button"
                  onClick={() => onShiftDate(deltaDays)}
                  className="min-h-[30px] px-2.5 rounded-lg border border-purple-300 dark:border-purple-700 bg-white dark:bg-dark-surface-container text-[11px] font-semibold text-purple-700 dark:text-purple-300 hover:underline whitespace-nowrap shrink-0"
                >
                  {isEn ? 'Set Date' : 'इस तिथि पर जाएँ'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Day Planetary House Table & Focused Details */}
        <aside className="2xl:col-span-4 grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-1 gap-2.5 min-w-0">
          {/* Selected House Focus Banner if user clicked a house */}
          {focusedHouse !== null && (
            <div className="rounded-xl border border-indigo-300/70 dark:border-indigo-700/70 bg-indigo-50/70 dark:bg-indigo-950/35 p-3.5 flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  {isEn
                    ? mapData.houses[focusedHouse - 1]?.themeTitleEn
                    : mapData.houses[focusedHouse - 1]?.themeTitleHi}
                </span>
                <button
                  type="button"
                  onClick={() => setFocusedHouse(null)}
                  className="min-h-[40px] px-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                >
                  {isEn ? 'Clear' : 'हटाएँ'}
                </button>
              </div>
              <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90">
                {isEn
                  ? `${mapData.houses[focusedHouse - 1]?.rashiNameEn} · ${mapData.houses[focusedHouse - 1]?.domainEn}`
                  : `${mapData.houses[focusedHouse - 1]?.rashiNameHi} राशि · ${mapData.houses[focusedHouse - 1]?.domainHi}`}
              </p>
            </div>
          )}

          {/* Selected Planet Summary if isolated */}
          {highlightedTrack && (
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 p-3.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
                  <span style={{ color: highlightedTrack.color }}>
                    {highlightedTrack.symbol}
                  </span>
                  <span>
                    {isEn ? highlightedTrack.nameEn : highlightedTrack.nameHi}
                  </span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                  {highlightedTrack.angularTravelDeg >= 0 ? '+' : ''}
                  {highlightedTrack.angularTravelDeg}° / 30d
                </span>
              </div>
              <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `H${highlightedTrack.startHouse} → H${highlightedTrack.endHouse} · ${highlightedTrack.ingressCount} house boundary crossing(s) · Natal H${highlightedTrack.natalHouse}`
                  : `भाव ${highlightedTrack.startHouse} → भाव ${highlightedTrack.endHouse} · ${highlightedTrack.ingressCount} भाव परिवर्तन · जन्म भाव ${highlightedTrack.natalHouse}`}
              </p>
            </div>
          )}

          {/* Inspected Day 9-Planet House Position Ledger */}
          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/75 dark:bg-dark-surface-container/70 p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-indigo-200/60 dark:border-indigo-800/60">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                {isEn
                  ? `House Positions · ${inspectedDay.shortLabelEn}`
                  : `भाव स्थिति · ${inspectedDay.shortLabelHi}`}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? '30d Δ°' : '३०-दिन गति'}
              </span>
            </div>

            <div className="divide-y divide-indigo-100/70 dark:divide-indigo-900/50">
              {inspectedTrackRows.map(({ track, point }) => {
                const isPlanetActive = focusedPlanet === track.planetKey;
                const isInFocusedHouse =
                  focusedHouse !== null && point.house === focusedHouse;
                return (
                  <button
                    key={track.planetKey}
                    type="button"
                    onClick={() =>
                      setFocusedPlanet((prev) =>
                        prev === track.planetKey ? null : track.planetKey
                      )
                    }
                    className={`w-full py-1 px-2 rounded-md text-left flex items-center justify-between gap-2 transition-colors text-xs ${
                      isPlanetActive || isInFocusedHouse
                        ? 'bg-indigo-500/12 dark:bg-indigo-400/18'
                        : 'hover:bg-indigo-500/5 dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-sm font-bold shrink-0"
                        style={{ color: track.color }}
                        aria-hidden="true"
                      >
                        {track.symbol}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                          {isEn ? track.nameEn : track.nameHi}
                          {point.isRetrograde ? ' (R)' : ''}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          H{point.house} ·{' '}
                          {isEn ? point.rashiShortEn : point.rashiNameHi}{' '}
                          {point.degreeFormatted}
                          {showPersonalOverlay
                            ? ` · SAV ${point.savBindus}${
                                point.bavBindus !== null ? ` (BAV ${point.bavBindus}/8)` : ''
                              }`
                            : ''}
                        </div>
                        {showPersonalOverlay && point.natalTriggers.length > 0 && (
                          <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300 truncate">
                            {point.natalTriggers
                              .slice(0, 1)
                              .map((tr) =>
                                tr.type === 'yuti'
                                  ? isEn
                                    ? `Exact Yuti Natal ${tr.targetNameEn} (${tr.orbDeg}°)`
                                    : `जन्म ${tr.targetNameHi} से युति (${tr.orbDeg}°)`
                                  : isEn
                                    ? tr.targetNameEn
                                    : tr.targetNameHi
                              )
                              .join('')}
                          </div>
                        )}
                      </div>
                    </div>

                    <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {track.angularTravelDeg >= 0 ? '+' : ''}
                      {track.angularTravelDeg}°
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Natal Conjunctions (Yuti) in 30-Day Window */}
          {showPersonalOverlay && mapData.natalTriggers.length > 0 && (
            <div className="rounded-xl border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/45 dark:bg-amber-950/25 p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-900 dark:text-amber-200">
                  {isEn
                    ? 'Personal Natal Yuti Triggers (≤ 3.5°)'
                    : 'व्यक्तिगत जन्म-ग्रह युति संयोग (≤ ३.५°)'}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-amber-800 dark:text-amber-300">
                  {mapData.natalTriggers.length}
                </span>
              </div>
              <div className="flex flex-col gap-1 max-h-[120px] overflow-y-auto pr-1 overscroll-contain">
                {mapData.natalTriggers.slice(0, 8).map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      setIsAnimating(false);
                      setInspectedDayIndex(tr.dayIndex);
                      setFocusedPlanet(tr.planetKey);
                    }}
                    className="min-h-[40px] w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 text-xs hover:bg-amber-500/10 transition-colors"
                  >
                    <span className="truncate font-medium text-light-on-surface dark:text-dark-on-surface">
                      <span style={{ color: tr.color }} aria-hidden="true">
                        {tr.symbol}{' '}
                      </span>
                      {isEn
                        ? `${tr.planetNameEn} ☌ Natal ${tr.targetNameEn} (H${tr.house})`
                        : `${tr.planetNameHi} ☌ जन्म ${tr.targetNameHi} (भाव ${tr.house})`}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-amber-800 dark:text-amber-300 shrink-0">
                      {isEn ? tr.shortLabelEn : tr.shortLabelHi} · {tr.orbDeg}°
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* चुने हुए (या अगले) बदलाव का आम भाषा में मतलब */}
          <PlainMeaning
            reading={
              (
                displayedIngresses.find((ev) => ev.dayIndex === inspectedDayIndex) ??
                (showPersonalOverlay
                  ? mapData.natalTriggers.find((tr) => tr.dayIndex === inspectedDayIndex)
                  : undefined) ??
                displayedIngresses.find((ev) => ev.dayIndex >= inspectedDayIndex) ??
                displayedIngresses[0]
              )?.plain
            }
          />

          {/* Notable House Ingress Events in 30-Day Window */}
          <div className="rounded-xl border border-sky-200/80 dark:border-sky-800/70 bg-white/75 dark:bg-dark-surface-container/70 p-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-sky-900 dark:text-sky-200">
                {isEn
                  ? '30-Day House Crossings'
                  : '३०-दिवसीय प्रमुख भाव परिवर्तन'}
              </span>
              {onNavigate && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('observatory')}
                    className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
                  >
                    {isEn ? '3D Vedshala →' : '३D वेधशाला →'}
                  </button>
                  <span className="text-muted-foreground/60">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('transits')}
                    className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
                  >
                    {isEn ? 'Full Transits →' : 'पूर्ण गोचर →'}
                  </button>
                </div>
              )}
            </div>

            {displayedIngresses.length > 0 ? (
              <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto pr-1 overscroll-contain">
                {displayedIngresses.slice(0, 12).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setIsAnimating(false);
                      setInspectedDayIndex(ev.dayIndex);
                      setFocusedHouse(ev.toHouse);
                    }}
                    className={`w-full px-2 py-1 rounded-lg text-left flex items-center justify-between gap-2 text-xs border transition-colors ${
                      inspectedDayIndex === ev.dayIndex
                        ? 'border-sky-400/70 bg-sky-500/12 dark:bg-sky-400/15'
                        : 'border-transparent hover:bg-sky-500/8 dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate font-medium text-light-on-surface dark:text-dark-on-surface">
                      <span style={{ color: ev.color }} aria-hidden="true">
                        {ev.symbol}
                      </span>
                      <span className="truncate">
                        {isEn
                          ? `${ev.planetNameEn} H${ev.fromHouse} → H${ev.toHouse}`
                          : `${ev.planetNameHi} भाव ${ev.fromHouse} → ${ev.toHouse}`}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {isEn ? ev.shortLabelEn : ev.shortLabelHi}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'No house boundary crossings for this selection within the 30-day window.'
                  : 'चयनित ग्रह इस ३०-दिवसीय अवधि में अपनी वर्तमान भाव सीमा के भीतर ही संचरण कर रहे हैं।'}
              </p>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
};
