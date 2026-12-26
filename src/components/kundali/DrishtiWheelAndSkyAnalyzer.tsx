import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  calculatePlanetaryAspects,
  RASHI_NAMES_HI,
  type KundaliPlanetPosition,
  type PlanetKey,
  type PlanetaryAspectLink,
} from '../../lib/vedicKundali';
import { calculateKundaliGrahaPowerReport } from '../../lib/grahaPowerAndDominance';

type ObservatoryTab = 'drishti' | 'sky360' | 'yuddha';
type AspectFilterMode = 'all' | 'special' | 'benefic' | 'mutual';

function lonToXY(cx: number, cy: number, lonDeg: number, radius: number) {
  const rad = ((lonDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildSectorPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startLon: number,
  endLon: number
): string {
  const p1 = lonToXY(cx, cy, startLon, outerR);
  const p2 = lonToXY(cx, cy, endLon, outerR);
  const p3 = lonToXY(cx, cy, endLon, innerR);
  const p4 = lonToXY(cx, cy, startLon, innerR);
  return [
    `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
    `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    `L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
    `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function computeSpreadCoords(
  planets: KundaliPlanetPosition[],
  cx: number,
  cy: number,
  baseRadius: number,
  step = 18
) {
  const sorted = [...planets].sort((a, b) => a.siderealLon - b.siderealLon);
  const coords: Record<
    PlanetKey,
    { x: number; y: number; r: number; planet: KundaliPlanetPosition }
  > = {} as Record<
    PlanetKey,
    { x: number; y: number; r: number; planet: KundaliPlanetPosition }
  >;

  let tier = 0;
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i];
    const prev = i > 0 ? sorted[i - 1] : null;
    if (prev && Math.abs(p.siderealLon - prev.siderealLon) < 13) {
      tier = (tier + 1) % 3;
    } else {
      tier = 0;
    }
    const r = baseRadius - tier * step;
    const pt = lonToXY(cx, cy, p.siderealLon, r);
    coords[p.key] = { ...pt, r, planet: p };
  }
  return coords;
}

export const DrishtiWheelAndSkyAnalyzer: React.FC<{ only?: 'yuddha' }> = ({ only }) => {
  const { kundali, transitKundali } = useUserProfile();

  const hidePower = isHidden('graha-power') && only !== 'yuddha';
  const [activeTab, setActiveTab] = useState<ObservatoryTab>(only ?? 'drishti');

  // Drishti Wheel states
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetKey | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetKey | null>(null);
  const [aspectFilter, setAspectFilter] = useState<AspectFilterMode>('all');

  // 360° Sky states
  const [showTransitOverlay, setShowTransitOverlay] = useState<boolean>(true);
  const [selectedSkyPlanet, setSelectedSkyPlanet] = useState<PlanetKey>('sun');

  const aspectsReport = useMemo(() => calculatePlanetaryAspects(kundali), [kundali]);
  const powerReport = useMemo(() => calculateKundaliGrahaPowerReport(kundali), [kundali]);

  const activeFocusPlanet = hoveredPlanet ?? selectedPlanet;

  // Compute wheel geometry
  const cx = 210;
  const cy = 210;
  const outerR = 192;
  const signInnerR = 158;
  const planetRingR = 128;
  const transitRingR = 84;

  const natalCoords = useMemo(
    () => computeSpreadCoords(kundali.planets, cx, cy, planetRingR, 17),
    [kundali.planets]
  );

  const transitCoords = useMemo(
    () => computeSpreadCoords(transitKundali.planets, cx, cy, transitRingR, 14),
    [transitKundali.planets]
  );

  const filteredAspects = useMemo(() => {
    return aspectsReport.aspects.filter((asp) => {
      if (aspectFilter === 'special' && !asp.isSpecialVedicAspect) return false;
      if (aspectFilter === 'benefic' && asp.nature !== 'benefic') return false;
      if (aspectFilter === 'mutual' && !asp.isMutual) return false;
      return true;
    });
  }, [aspectsReport.aspects, aspectFilter]);

  const focusedAspects = useMemo(() => {
    if (!activeFocusPlanet) return filteredAspects;
    return filteredAspects.filter(
      (a) => a.from.key === activeFocusPlanet || a.to.key === activeFocusPlanet
    );
  }, [filteredAspects, activeFocusPlanet]);

  const activePlanetProfile = activeFocusPlanet
    ? aspectsReport.profiles[activeFocusPlanet]
    : null;

  // Highlighted Rashi indices that receive the focused planet's Drishti
  const highlightedRashiIndices = useMemo(() => {
    if (!activePlanetProfile) return new Set<number>();
    const set = new Set<number>();
    for (const hNum of activePlanetProfile.aspectedHouseNumbers) {
      const rashiIdx = (kundali.lagnaRashiIndex + (hNum - 1)) % 12;
      set.add(rashiIdx);
    }
    return set;
  }, [activePlanetProfile, kundali.lagnaRashiIndex]);

  // Sorted 360° ephemeris list
  const sortedPlanets360 = useMemo(
    () => [...kundali.planets].sort((a, b) => a.siderealLon - b.siderealLon),
    [kundali.planets]
  );

  const inspectedSkyPlanet =
    kundali.planets.find((p) => p.key === selectedSkyPlanet) ?? kundali.planets[0];
  const inspectedTransitCounterpart =
    transitKundali.planets.find((p) => p.key === selectedSkyPlanet) ?? transitKundali.planets[0];

  const getChordStrokeClass = (asp: PlanetaryAspectLink) => {
    if (asp.nature === 'benefic') return 'stroke-light-tertiary dark:stroke-dark-tertiary';
    if (asp.nature === 'conjunction') return 'stroke-light-secondary dark:stroke-dark-secondary';
    return 'stroke-light-primary dark:stroke-dark-primary';
  };

  const lagnaOuterPt = lonToXY(cx, cy, kundali.lagnaLon, outerR);
  const lagnaInnerPt = lonToXY(cx, cy, kundali.lagnaLon, 44);

  return (
    <section
      aria-label="दृष्टि चक्र, ३६०° आकाश एवं ग्रह युद्ध विश्लेषक"
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* Header & 3-Mode Observatory Switcher */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
            पाराशरी ग्रह दृष्टि · निरयण क्रांतिवृत्त · ग्रह युद्ध विश्लेषण
          </span>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            दृष्टि चक्र, ३६०° आकाश एवं ग्रह युद्ध विश्लेषक
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            कुल <span className="font-mono tabular-nums">{aspectsReport.totalCount}</span> दृष्टि संबंध ·{' '}
            <span className="font-mono tabular-nums">{aspectsReport.specialCount}</span> विशेष वैदिक दृष्टि ·{' '}
            ग्रह युद्ध: <span className="font-mono tabular-nums">{powerReport.grahaYuddhaCount}</span>
            {!hidePower && <> · समग्र ग्रह बल <span className="font-mono tabular-nums">{powerReport.overallChartPower}/100</span></>}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="वेधशाला दृश्य चुनें"
          className="flex items-center gap-1.5 flex-wrap pb-0.5 min-w-0"
        >
          {(
            [
              { id: 'drishti', labelHi: 'दृष्टि चक्र (SVG)', icon: 'hub' },
              { id: 'sky360', labelHi: '३६०° आकाश', icon: 'public' },
              { id: 'yuddha', labelHi: 'ग्रह युद्ध व बल', icon: 'bolt' },
            ] as const
          ).filter((tab) => (only ? tab.id === only : tab.id !== 'yuddha' || !hidePower)).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-gutter-md py-2 rounded text-label-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{tab.labelHi}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================================================================== */}
      {/* TAB 1: INTERACTIVE SVG DRISHTI WHEEL (दृष्टि चक्र)                   */}
      {/* ==================================================================== */}
      {activeTab === 'drishti' && (
        <div className="flex flex-col gap-gutter-md">
          {/* Filter + Quick Planet Focus Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="दृष्टि फ़िल्टर">
              {(
                [
                  { id: 'all', label: `सभी (${aspectsReport.totalCount})` },
                  { id: 'special', label: `विशेष दृष्टि (${aspectsReport.specialCount})` },
                  { id: 'benefic', label: `सौम्य (${aspectsReport.beneficCount})` },
                  { id: 'mutual', label: `परस्पर (${aspectsReport.mutualCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAspectFilter(f.id)}
                  className={`px-gutter-sm py-1.5 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                    aspectFilter === f.id
                      ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-medium'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 flex-wrap pb-0.5" role="group" aria-label="ग्रह चुनें">
              <button
                type="button"
                onClick={() => setSelectedPlanet(null)}
                className={`px-2.5 py-1 rounded text-label-sm whitespace-nowrap shrink-0 ${
                  selectedPlanet === null
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                सभी ग्रह
              </button>
              {kundali.planets.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() =>
                    setSelectedPlanet((prev) => (prev === p.key ? null : p.key))
                  }
                  className={`px-2 py-1 rounded text-label-sm whitespace-nowrap shrink-0 ${
                    selectedPlanet === p.key
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  } transition-colors`}
                >
                  {p.shortHi}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Left 6 Cols: Interactive SVG Wheel */}
            <div className="lg:col-span-6 flex flex-col items-center gap-gutter-sm">
              <svg
                viewBox="0 0 420 420"
                className="w-full max-w-[400px] aspect-square select-none"
                role="img"
                aria-label="संवादात्मक पाराशरी दृष्टि चक्र"
              >
                {/* Outer zodiac circle */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={outerR}
                  className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline dark:stroke-dark-outline"
                  strokeWidth="1.25"
                />

                {/* 12 Rashi Sectors (highlight aspected rashis when a planet is focused) */}
                {Array.from({ length: 12 }, (_, rashiIdx) => {
                  const startLon = rashiIdx * 30;
                  const endLon = startLon + 30;
                  const midLon = startLon + 15;
                  const isAspected = highlightedRashiIndices.has(rashiIdx);
                  const houseNum = ((rashiIdx - kundali.lagnaRashiIndex + 12) % 12) + 1;
                  const labelPt = lonToXY(cx, cy, midLon, (outerR + signInnerR) / 2);
                  const spokeOut = lonToXY(cx, cy, startLon, outerR);
                  const spokeIn = lonToXY(cx, cy, startLon, signInnerR);

                  return (
                    <g key={rashiIdx}>
                      {isAspected && (
                        <path
                          d={buildSectorPath(cx, cy, signInnerR, outerR, startLon, endLon)}
                          className="fill-light-secondary/20 dark:fill-dark-secondary/22 transition-opacity"
                        />
                      )}
                      <line
                        x1={spokeIn.x}
                        y1={spokeIn.y}
                        x2={spokeOut.x}
                        y2={spokeOut.y}
                        className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                        strokeWidth="1"
                      />
                      <text
                        x={labelPt.x}
                        y={labelPt.y - 4}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className={`font-body text-[9.5px] font-medium ${
                          isAspected
                            ? 'fill-light-primary dark:fill-dark-primary font-semibold'
                            : 'fill-light-on-surface-variant dark:fill-dark-on-surface-variant'
                        }`}
                      >
                        {RASHI_NAMES_HI[rashiIdx]}
                      </text>
                      <text
                        x={labelPt.x}
                        y={labelPt.y + 8}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="fill-light-on-surface-variant/80 dark:fill-dark-on-surface-variant/80 font-mono tabular-nums text-[8px]"
                      >
                        भा.{houseNum}
                      </text>
                    </g>
                  );
                })}

                {/* Inner zodiac divider ring */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={signInnerR}
                  className="fill-light-surface-container-lowest dark:fill-dark-surface-container-low stroke-light-outline-variant dark:stroke-dark-outline-variant"
                  strokeWidth="1"
                />

                {/* Lagna axis indicator */}
                <line
                  x1={lagnaInnerPt.x}
                  y1={lagnaInnerPt.y}
                  x2={lagnaOuterPt.x}
                  y2={lagnaOuterPt.y}
                  className="stroke-light-primary/60 dark:stroke-dark-primary/60"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Curved Vedic Drishti Chords */}
                <g>
                  {filteredAspects.map((asp) => {
                    const p1 = natalCoords[asp.from.key];
                    const p2 = natalCoords[asp.to.key];
                    if (!p1 || !p2) return null;

                    const isConnected =
                      !activeFocusPlanet ||
                      asp.from.key === activeFocusPlanet ||
                      asp.to.key === activeFocusPlanet;

                    // Pull quadratic control point gently toward center for crisp non-cluttered chords
                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;
                    const ctrlX = midX * 0.42 + cx * 0.58;
                    const ctrlY = midY * 0.42 + cy * 0.58;

                    const strokeWidth = isConnected
                      ? activeFocusPlanet
                        ? asp.strengthPct >= 80
                          ? 2.4
                          : 1.9
                        : asp.strengthPct >= 80
                          ? 1.7
                          : 1.2
                      : 0.9;

                    return (
                      <path
                        key={asp.id}
                        d={`M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`}
                        fill="none"
                        className={`${getChordStrokeClass(asp)} transition-opacity duration-150`}
                        strokeWidth={strokeWidth}
                        strokeDasharray={asp.isSpecialVedicAspect ? '5 3' : undefined}
                        opacity={isConnected ? (activeFocusPlanet ? 0.95 : 0.62) : 0.1}
                      >
                        <title>
                          {`${asp.from.nameHi} → ${asp.to.nameHi} (${asp.aspectTypeHi}, अंतर ${asp.orbDeg}°)`}
                        </title>
                      </path>
                    );
                  })}
                </g>

                {/* Center medallion */}
                <circle
                  cx={cx}
                  cy={cy}
                  r="34"
                  className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline-variant dark:stroke-dark-outline-variant"
                  strokeWidth="1"
                />
                <text
                  x={cx}
                  y={cy - 5}
                  textAnchor="middle"
                  className="fill-light-primary dark:fill-dark-primary font-headline text-[12px] font-semibold"
                >
                  {activeFocusPlanet
                    ? aspectsReport.profiles[activeFocusPlanet].planet.nameHi
                    : 'दृष्टि चक्र'}
                </text>
                <text
                  x={cx}
                  y={cy + 11}
                  textAnchor="middle"
                  className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-mono tabular-nums text-[9.5px]"
                >
                  {activeFocusPlanet
                    ? `${focusedAspects.length} संबंध`
                    : `${filteredAspects.length} दृष्टियाँ`}
                </text>

                {/* Interactive Planet Nodes */}
                {kundali.planets.map((p) => {
                  const pt = natalCoords[p.key];
                  const isFocused = activeFocusPlanet === p.key;
                  const isLinked =
                    !activeFocusPlanet ||
                    isFocused ||
                    focusedAspects.some(
                      (a) => a.from.key === p.key || a.to.key === p.key
                    );

                  return (
                    <g
                      key={p.key}
                      role="button"
                      tabIndex={0}
                      aria-label={`${p.nameHi} — भाव ${p.house} (${p.rashiNameHi})`}
                      onMouseEnter={() => setHoveredPlanet(p.key)}
                      onMouseLeave={() => setHoveredPlanet(null)}
                      onFocus={() => setHoveredPlanet(p.key)}
                      onBlur={() => setHoveredPlanet(null)}
                      onClick={() =>
                        setSelectedPlanet((prev) => (prev === p.key ? null : p.key))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPlanet((prev) => (prev === p.key ? null : p.key));
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
                      opacity={isLinked ? 1 : 0.35}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused ? 16 : 13.5}
                        className={
                          isFocused
                            ? 'fill-light-primary dark:fill-dark-primary stroke-light-secondary dark:stroke-dark-secondary'
                            : 'fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-outline dark:stroke-dark-outline'
                        }
                        strokeWidth={isFocused ? 2 : 1.2}
                      />
                      <text
                        x={pt.x}
                        y={pt.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className={`font-body text-[10px] font-semibold pointer-events-none ${
                          isFocused
                            ? 'fill-light-on-primary dark:fill-dark-on-primary'
                            : 'fill-light-on-surface dark:fill-dark-on-surface'
                        }`}
                      >
                        {p.shortHi}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Wheel Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="text-light-tertiary dark:text-dark-tertiary">― सौम्य दृष्टि</span>
                <span className="text-light-secondary dark:text-dark-secondary">― युति संबंध</span>
                <span className="text-light-primary dark:text-dark-primary">― तीव्र / कर्म दृष्टि</span>
                <span>┄ विशेष वैदिक दृष्टि (मंगल/गुरु/शनि/राहु-केतु)</span>
              </div>
            </div>

            {/* Right 6 Cols: Live Focused Drishti Details */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-sm">
              {activePlanetProfile ? (
                <div className="p-gutter-md rounded border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-light-primary dark:text-dark-primary">
                      {activePlanetProfile.planet.symbol} {activePlanetProfile.planet.nameHi} · भाव{' '}
                      {activePlanetProfile.planet.house} ({activePlanetProfile.planet.rashiNameHi})
                    </span>
                    {selectedPlanet && (
                      <button
                        type="button"
                        onClick={() => setSelectedPlanet(null)}
                        className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline whitespace-nowrap shrink-0"
                      >
                        सभी देखें
                      </button>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    नियम: {activePlanetProfile.aspectRulesHi}
                  </p>
                  <p className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
                    पूर्ण दृष्टि प्राप्त भाव: भाव {activePlanetProfile.aspectedHouseNumbers.join(', भाव ')}
                  </p>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  चक्र पर किसी भी ग्रह पर माउस ले जाएँ या टैप करें — उसकी सभी वैदिक दृष्टियाँ और दृष्टि-प्राप्त भाव तुरंत प्रकाशित हो जाएँगे।
                </p>
              )}

              {focusedAspects.length === 0 ? (
                <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  इस फ़िल्टर के अंतर्गत कोई दृष्टि संबंध सक्रिय नहीं है। कृपया “सभी” फ़िल्टर चुनें।
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm max-h-[380px] overflow-y-auto pr-1 overscroll-contain">
                  {focusedAspects.slice(0, 12).map((asp) => (
                    <article
                      key={asp.id}
                      className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {asp.from.symbol} {asp.from.nameHi} → {asp.to.symbol} {asp.to.nameHi}
                        </span>
                        <span className="font-mono text-label-sm tabular-nums text-light-secondary dark:text-dark-secondary shrink-0">
                          अंतर {asp.orbDeg}°
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 text-label-sm">
                        <span
                          className={
                            asp.nature === 'benefic'
                              ? 'text-light-tertiary dark:text-dark-tertiary font-medium'
                              : asp.nature === 'conjunction'
                                ? 'text-light-secondary dark:text-dark-secondary font-medium'
                                : 'text-light-primary dark:text-dark-primary font-medium'
                          }
                        >
                          {asp.aspectTypeHi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {asp.natureLabelHi}
                        </span>
                        {asp.isSpecialVedicAspect && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-light-secondary dark:text-dark-secondary">
                              विशेष दृष्टि
                            </span>
                          </>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {asp.explanationHi}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: 360° SIDEREAL SKY OBSERVATORY (३६०° निरयण आकाश)                */}
      {/* ==================================================================== */}
      {activeTab === 'sky360' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left 6 Cols: Precision 360° Sky SVG */}
          <div className="lg:col-span-6 flex flex-col items-center gap-gutter-sm">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                निरयण क्रांतिवृत्त (लाहिड़ी {kundali.ayanamsaFormatted}) · २७ नक्षत्र चिह्न
              </span>
              <button
                type="button"
                onClick={() => setShowTransitOverlay((v) => !v)}
                className={`px-gutter-sm py-1 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                  showTransitOverlay
                    ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {showTransitOverlay ? 'गोचर आवरण: चालू' : 'गोचर आवरण: बंद'}
              </button>
            </div>

            <svg
              viewBox="0 0 420 420"
              className="w-full max-w-[400px] aspect-square select-none"
              role="img"
              aria-label="३६० डिग्री निरयण आकाश वेधशाला चक्र"
            >
              {/* Outer ring */}
              <circle
                cx={cx}
                cy={cy}
                r={outerR}
                className="fill-light-surface-container-low dark:fill-dark-surface-container stroke-light-outline dark:stroke-dark-outline"
                strokeWidth="1.25"
              />
              {/* 27 Nakshatra fine ticks */}
              {Array.from({ length: 27 }, (_, i) => {
                const deg = (i * 360) / 27;
                const p1 = lonToXY(cx, cy, deg, outerR);
                const p2 = lonToXY(cx, cy, deg, outerR - 6);
                return (
                  <line
                    key={`nak-${i}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                    strokeWidth="0.9"
                  />
                );
              })}

              {/* 12 Rashi boundaries & degree anchors */}
              {Array.from({ length: 12 }, (_, idx) => {
                const startLon = idx * 30;
                const midLon = startLon + 15;
                const pOut = lonToXY(cx, cy, startLon, outerR);
                const pIn = lonToXY(cx, cy, startLon, 56);
                const pLbl = lonToXY(cx, cy, midLon, outerR - 20);
                return (
                  <g key={`sky-rashi-${idx}`}>
                    <line
                      x1={pIn.x}
                      y1={pIn.y}
                      x2={pOut.x}
                      y2={pOut.y}
                      className="stroke-light-outline-variant/75 dark:stroke-dark-outline-variant/75"
                      strokeWidth="0.9"
                    />
                    <text
                      x={pLbl.x}
                      y={pLbl.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9.5px] font-medium"
                    >
                      {RASHI_NAMES_HI[idx]}
                    </text>
                  </g>
                );
              })}

              {/* Guide rings */}
              <circle
                cx={cx}
                cy={cy}
                r={signInnerR}
                fill="none"
                className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
                strokeWidth="1"
              />
              <circle
                cx={cx}
                cy={cy}
                r={transitRingR + 12}
                fill="none"
                className="stroke-light-outline-variant/60 dark:stroke-dark-outline-variant/60"
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />
              <circle
                cx={cx}
                cy={cy}
                r="52"
                className="fill-light-surface-container-lowest dark:fill-dark-surface-container-low stroke-light-outline dark:stroke-dark-outline"
                strokeWidth="1.2"
              />

              {/* Lagna radial pointer */}
              <line
                x1={lagnaInnerPt.x}
                y1={lagnaInnerPt.y}
                x2={lagnaOuterPt.x}
                y2={lagnaOuterPt.y}
                className="stroke-light-primary dark:stroke-dark-primary"
                strokeWidth="2"
                strokeDasharray="4 3"
              />

              {/* Optional Live Transit Planets (Inner Ring) */}
              {showTransitOverlay &&
                transitKundali.planets.map((tp) => {
                  const pt = transitCoords[tp.key];
                  const isSelected = tp.key === selectedSkyPlanet;
                  return (
                    <g
                      key={`sky-tr-${tp.key}`}
                      onClick={() => setSelectedSkyPlanet(tp.key)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 9.5 : 7.5}
                        className="fill-light-tertiary/20 dark:fill-dark-tertiary/25 stroke-light-tertiary dark:stroke-dark-tertiary"
                        strokeWidth={isSelected ? 1.8 : 1.1}
                      />
                      <text
                        x={pt.x}
                        y={pt.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="fill-light-tertiary dark:fill-dark-tertiary font-mono tabular-nums text-[8px] font-semibold pointer-events-none"
                      >
                        {tp.shortHi}
                      </text>
                    </g>
                  );
                })}

              {/* Natal Planets (Outer Ring) */}
              {kundali.planets.map((p) => {
                const pt = natalCoords[p.key];
                const isSelected = p.key === selectedSkyPlanet;
                return (
                  <g
                    key={`sky-nat-${p.key}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedSkyPlanet(p.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSkyPlanet(p.key);
                      }
                    }}
                    className="cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 15.5 : 12.5}
                      className={
                        isSelected
                          ? 'fill-light-primary dark:fill-dark-primary stroke-light-secondary dark:stroke-dark-secondary'
                          : 'fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-secondary dark:stroke-dark-secondary'
                      }
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    <text
                      x={pt.x}
                      y={pt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`font-body text-[9.5px] font-semibold pointer-events-none ${
                        isSelected
                          ? 'fill-light-on-primary dark:fill-dark-on-primary'
                          : 'fill-light-on-surface dark:fill-dark-on-surface'
                      }`}
                    >
                      {p.shortHi}
                    </text>
                  </g>
                );
              })}

              {/* Center readout */}
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                className="fill-light-primary dark:fill-dark-primary font-headline text-[13px] font-semibold"
              >
                {inspectedSkyPlanet.symbol} {inspectedSkyPlanet.nameHi}
              </text>
              <text
                x={cx}
                y={cy + 6}
                textAnchor="middle"
                className="fill-light-on-surface dark:fill-dark-on-surface font-mono tabular-nums text-[10.5px] font-semibold"
              >
                {inspectedSkyPlanet.siderealLon.toFixed(1)}°
              </text>
              <text
                x={cx}
                y={cy + 21}
                textAnchor="middle"
                className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body text-[9px]"
              >
                {inspectedSkyPlanet.rashiNameHi} · भा.{inspectedSkyPlanet.house}
              </text>
            </svg>
          </div>

          {/* Right 6 Cols: Selected Sky Planet Telemetry + 360° Ephemeris Table */}
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-light-primary dark:text-dark-primary">
                  {inspectedSkyPlanet.symbol} {inspectedSkyPlanet.nameHi} — ३६०° क्रांतिवृत्त विवरण
                </h3>
                <span className="font-mono text-title-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {inspectedSkyPlanet.siderealLon.toFixed(2)}°
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                जन्म स्थिति: {inspectedSkyPlanet.rashiNameHi} ({inspectedSkyPlanet.degreeFormatted}) · भाव{' '}
                {inspectedSkyPlanet.house} · {inspectedSkyPlanet.nakshatraNameHi} नक्षत्र (चरण{' '}
                {inspectedSkyPlanet.nakshatraPada}) · {inspectedSkyPlanet.dignityLabelHi}
                {inspectedSkyPlanet.isRetrograde ? ' · वक्री' : ''}
                {inspectedSkyPlanet.isCombust ? ' · अस्त' : ''}
              </p>
              {showTransitOverlay && (
                <p className="font-body text-label-sm text-light-tertiary dark:text-dark-tertiary">
                  आज का गोचर: {inspectedTransitCounterpart.rashiNameHi} (
                  <span className="font-mono tabular-nums">
                    {inspectedTransitCounterpart.siderealLon.toFixed(1)}°
                  </span>
                  ) · {inspectedTransitCounterpart.nakshatraNameHi} नक्षत्र
                </p>
              )}
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Drishti Wheel And Sky Analyzer data table" className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-1.5 pr-2 font-medium">ग्रह</th>
                    <th scope="col" className="py-1.5 px-2 font-medium">३६०° अंश</th>
                    <th scope="col" className="py-1.5 px-2 font-medium">राशि / भाव</th>
                    <th scope="col" className="py-1.5 pl-2 font-medium">नक्षत्र</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-sm">
                  {sortedPlanets360.map((p) => {
                    const isSelected = p.key === selectedSkyPlanet;
                    return (
                      <tr
                        key={p.key}
                        onClick={() => setSelectedSkyPlanet(p.key)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-light-primary/10 dark:bg-dark-primary/14 font-medium'
                            : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                        }`}
                      >
                        <td className="py-2 pr-2 whitespace-nowrap text-light-on-surface dark:text-dark-on-surface">
                          {p.symbol} {p.nameHi}
                          {p.isRetrograde ? ' (व)' : ''}
                        </td>
                        <td className="py-2 px-2 font-mono text-mono-sm tabular-nums whitespace-nowrap text-light-secondary dark:text-dark-secondary">
                          {p.siderealLon.toFixed(2)}°
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {p.rashiNameHi} · भा.{p.house}
                        </td>
                        <td className="py-2 pl-2 whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {p.nakshatraNameHi} ({p.nakshatraPada})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: GRAHA YUDDHA & CONJUNCTION STRENGTH ANALYZER (ग्रह युद्ध व बल) */}
      {/* ==================================================================== */}
      {activeTab === 'yuddha' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Summary KPI Ribbon */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-0.5">
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                समग्र ग्रह–नक्षत्र बल
              </span>
              <span className="font-mono text-headline-sm tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                {powerReport.overallChartPower}/100
              </span>
            </div>
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-0.5">
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                सर्वाधिक प्रबल ग्रह
              </span>
              <span className="font-title text-title-md text-light-tertiary dark:text-dark-tertiary">
                {powerReport.strongestPlanet.planet.symbol} {powerReport.strongestPlanet.planet.nameHi} (
                <span className="font-mono tabular-nums">{powerReport.strongestPlanet.effectivePower}</span>)
              </span>
            </div>
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-0.5">
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ग्रह युद्ध (≤ १.५° संघर्ष)
              </span>
              <span
                className={`font-mono text-headline-sm tabular-nums font-semibold ${
                  powerReport.grahaYuddhaCount > 0
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-tertiary dark:text-dark-tertiary'
                }`}
              >
                {powerReport.grahaYuddhaCount === 0
                  ? '० (मुक्त)'
                  : `${powerReport.grahaYuddhaCount} सक्रिय`}
              </span>
            </div>
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-0.5">
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                बहु-ग्रह युति भाव
              </span>
              <span className="font-mono text-headline-sm tabular-nums font-semibold text-light-secondary dark:text-dark-secondary">
                {powerReport.multiPlanetHouses.length} भाव
              </span>
            </div>
          </div>

          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {powerReport.overallVerdictHi}
          </p>
          <PlainMeaning reading={powerReport.plain} />

          {/* Multi-Planet House Conjunction & Graha Yuddha Cards */}
          {powerReport.multiPlanetHouses.length === 0 ? (
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-tertiary dark:text-dark-tertiary">
              सभी नवग्रह पृथक-पृथक भावों में विराजमान हैं — कुंडली में कोई प्रत्यक्ष ग्रह युद्ध या युति क्षरण नहीं बन रहा है।
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                भाव-वार ग्रह युद्ध एवं युति प्रभुत्व विश्लेषण
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                {powerReport.multiPlanetHouses.map((mh) => (
                  <article
                    key={mh.houseNumber}
                    className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-gutter-xs">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        भाव {mh.houseNumber} ({mh.rashiNameHi}) ·{' '}
                        {mh.occupants.map((o) => o.planet.nameHi).join(' + ')}
                      </span>
                      <span
                        className={`font-body text-label-sm font-medium ${
                          mh.netHarmony === 'tense'
                            ? 'text-light-error dark:text-dark-error'
                            : mh.netHarmony === 'harmonious'
                              ? 'text-light-tertiary dark:text-dark-tertiary'
                              : 'text-light-secondary dark:text-dark-secondary'
                        }`}
                      >
                        {mh.netHarmonyLabelHi}
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {mh.summaryHi}
                    </p>
                    <PlainMeaning reading={mh.plain} />

                    {/* Pairwise Interactions (Graha Yuddha, Combustion, Enemy/Friend) */}
                    <div className="flex flex-col gap-2">
                      {mh.pairInteractions.map((pair, idx) => (
                        <div
                          key={idx}
                          className="p-gutter-sm rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                              {pair.dominant.symbol} {pair.dominant.nameHi} ↔ {pair.subordinate.symbol}{' '}
                              {pair.subordinate.nameHi}
                            </span>
                            <span
                              className={`font-mono text-label-sm tabular-nums font-semibold ${
                                pair.interactionType === 'graha-yuddha' ||
                                pair.interactionType === 'combustion-dilution'
                                  ? 'text-light-error dark:text-dark-error'
                                  : pair.interactionType === 'friendly-boost'
                                    ? 'text-light-tertiary dark:text-dark-tertiary'
                                    : 'text-light-secondary dark:text-dark-secondary'
                              }`}
                            >
                              अंतर {pair.degreeGap}° ·{' '}
                              {pair.dilutionPct < 0
                                ? `+${Math.abs(pair.dilutionPct)}% संवर्धन`
                                : pair.dilutionPct > 0
                                  ? `−${pair.dilutionPct}% क्षरण`
                                  : 'संतुलित'}
                            </span>
                          </div>
                          <span className="font-body text-label-sm text-light-primary dark:text-dark-primary">
                            {pair.interactionLabelHi} · {pair.panchadhaLabelHi}
                          </span>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                            {pair.explanationHi}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-body-sm">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <strong className="text-light-on-surface dark:text-dark-on-surface">
                          सावधानी:
                        </strong>{' '}
                        {mh.precautionHi}
                      </span>
                      <span className="text-light-tertiary dark:text-dark-tertiary">
                        <strong>सरल उपाय ({mh.homeRemedy.titleHi}):</strong> {mh.homeRemedy.stepHi}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* 9-Planet Effective Power & Avastha Table */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              नवग्रह अवस्था, नक्षत्र मैत्री एवं प्रभावी बल तालिका
            </h3>
            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Drishti Wheel And Sky Analyzer data table" className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-2 pr-3 font-medium">ग्रह</th>
                    <th scope="col" className="py-2 px-2 font-medium">बलादि अवस्था</th>
                    <th scope="col" className="py-2 px-2 font-medium">नक्षत्र मैत्री</th>
                    <th scope="col" className="py-2 px-2 font-medium text-right">दिग्बल</th>
                    <th scope="col" className="py-2 px-2 font-medium text-right">युति अंतर</th>
                    <th scope="col" className="py-2 pl-2 font-medium text-right">प्रभावी बल</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-sm">
                  {powerReport.planetProfiles.map((pr) => (
                    <tr
                      key={pr.planet.key}
                      className="hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container/60 transition-colors"
                    >
                      <td className="py-2 pr-3 font-title font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                        {pr.planet.symbol} {pr.planet.nameHi} · भा.{pr.planet.house}
                      </td>
                      <td className="py-2 px-2 text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                        {pr.baladiAvasthaHi}
                      </td>
                      <td className="py-2 px-2 text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                        {pr.nakshatraMaitriLabelHi}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {pr.digbalaScore}/12
                      </td>
                      <td
                        className={`py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap ${
                          pr.conjunctionDelta > 0
                            ? 'text-light-tertiary dark:text-dark-tertiary'
                            : pr.conjunctionDelta < 0
                              ? 'text-light-error dark:text-dark-error'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {pr.conjunctionDelta > 0
                          ? `+${pr.conjunctionDelta}`
                          : pr.conjunctionDelta === 0
                            ? '0'
                            : pr.conjunctionDelta}
                      </td>
                      <td className="py-2 pl-2 text-right whitespace-nowrap">
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            pr.strengthTier === 'very-strong' || pr.strengthTier === 'strong'
                              ? 'text-light-tertiary dark:text-dark-tertiary'
                              : pr.strengthTier === 'diluted'
                                ? 'text-light-error dark:text-dark-error'
                                : 'text-light-secondary dark:text-dark-secondary'
                          }`}
                        >
                          {pr.effectivePower}/100
                        </span>{' '}
                        <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          ({pr.strengthTierLabelHi})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
