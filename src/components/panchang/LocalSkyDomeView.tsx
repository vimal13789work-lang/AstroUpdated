import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateLocalSkyDome,
  getCompassDirectionLabel,
  type SkyDomeBody,
} from '../../lib/skyDomeAstronomy';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { WorkspaceTabId } from '../../types/navigation';

interface LocalSkyDomeViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onNavigate?: (tab: WorkspaceTabId) => void;
}

const PLANET_COLORS: Record<string, string> = {
  sun: '#f59e0b',
  moon: '#e2e8f0',
  mars: '#ef4444',
  mercury: '#10b981',
  jupiter: '#facc15',
  venus: '#f472b6',
  saturn: '#818cf8',
  rahu: '#a855f7',
  ketu: '#94a3b8',
};

function projectAltAzToSvg(
  altitudeDeg: number,
  azimuthDeg: number,
  cx: number,
  cy: number,
  horizonRadius: number
): { x: number; y: number } {
  // Zenith = center (alt=90 -> r=0), Horizon = edge (alt=0 -> r=horizonRadius)
  // Below horizon shown softly outside ring up to r = horizonRadius * 1.18
  const clampedAlt = Math.max(-25, Math.min(90, altitudeDeg));
  const r =
    clampedAlt >= 0
      ? ((90 - clampedAlt) / 90) * horizonRadius
      : horizonRadius + (Math.abs(clampedAlt) / 25) * 20;
  // Standard sky map: North up (0 deg), East left (90 deg -> looking up) OR East right (compass convention).
  // Use intuitive compass top-down: N=top, E=right, S=bottom, W=left
  const angleRad = ((azimuthDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

export const LocalSkyDomeView: React.FC<LocalSkyDomeViewProps> = ({
  panchang,
  selectedDate,
  nowMinutes,
  languageMode,
  onNavigate,
}) => {
  const isEn = languageMode === 'en';
  const [scrubMinutes, setScrubMinutes] = useState<number>(nowMinutes);
  const [showBelowHorizon, setShowBelowHorizon] = useState<boolean>(true);
  const [selectedPlanet, setSelectedPlanet] = useState<string>('moon');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const domeCardRef = useRef<HTMLDivElement | null>(null);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      try {
        if (domeCardRef.current && document.fullscreenEnabled && !document.fullscreenElement) {
          await domeCardRef.current.requestFullscreen?.();
        }
      } catch {
        // Fallback
      }
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen]);

  const snapshot = useMemo(
    () => calculateLocalSkyDome(selectedDate, scrubMinutes, panchang.city),
    [selectedDate, scrubMinutes, panchang.city]
  );

  const cx = 200;
  const cy = 200;
  const horizonR = 152;

  const activeBody: SkyDomeBody | undefined = useMemo(
    () =>
      snapshot.bodies.find((b) => b.key === selectedPlanet) ??
      snapshot.bodies[0],
    [snapshot.bodies, selectedPlanet]
  );

  const visibleBodies = useMemo(
    () =>
      showBelowHorizon
        ? snapshot.bodies
        : snapshot.bodies.filter((b) => b.isAboveHorizon),
    [snapshot.bodies, showBelowHorizon]
  );

  const aboveCount = snapshot.bodies.filter((b) => b.isAboveHorizon).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Time Scrubber */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {pickLang(
                languageMode,
                'स्थानीय अक्षांश-देशांतर खगोल गुंबद (उन्नतांश व दिगंश)',
                'Local Horizon Altitude-Azimuth & Nakshatra Sky Projection',
                'Local Horizon Sky & Nakshatra Dome'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(
                languageMode,
                'स्थानीय क्षितिज व नक्षत्र आकाश दर्शक',
                'Local Horizon Sky & Nakshatra Dome',
                'Local Horizon Sky Dome'
              )}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {panchang.city.nameHi} ({panchang.city.lat.toFixed(2)}°N,{' '}
              {panchang.city.lon.toFixed(2)}°E) ·{' '}
              {isEn ? 'LST' : 'स्थानीय नाक्षत्र समय'}{' '}
              <span className="font-mono tabular-nums font-bold">
                {snapshot.localSiderealTimeFormatted}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setScrubMinutes(Math.round(panchang.sunriseMinutes))}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-indigo-500/10 transition-colors"
            >
              {isEn ? 'Sunrise' : 'सूर्योदय'}
            </button>
            <button
              type="button"
              onClick={() => setScrubMinutes(Math.round(panchang.sunsetMinutes))}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-indigo-500/10 transition-colors"
            >
              {isEn ? 'Sunset' : 'सूर्यास्त'}
            </button>
            <button
              type="button"
              onClick={() => setScrubMinutes(1260)}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-indigo-500/10 transition-colors"
            >
              {isEn ? 'Night 9 PM' : 'रात्रि ०९:००'}
            </button>
            <button
              type="button"
              onClick={() => setScrubMinutes(nowMinutes)}
              className="min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
            >
              {isEn ? 'Now' : 'अभी'}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('observatory')}
                className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-cyan-500/50 dark:border-cyan-400/50 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-200 font-bold hover:bg-cyan-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  3d_rotation
                </span>
                <span>{isEn ? '3D Vedshala View →' : '३D वेधशाला दृश्य →'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Time Scrubber */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <span className="font-mono text-xs tabular-nums font-bold text-indigo-700 dark:text-indigo-300 w-24 shrink-0">
            {formatTimeShortHi(scrubMinutes)}
          </span>
          <input
            type="range"
            min={0}
            max={1439}
            step={5}
            value={scrubMinutes}
            onChange={(e) => setScrubMinutes(Number(e.target.value))}
            aria-label={isEn ? 'Time of day sky scrubber' : 'आकाश समय स्लाइडर'}
            className="flex-1 min-w-[140px] h-6 sm:h-auto accent-indigo-600 cursor-pointer"
          />
          <label className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[32px] text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 cursor-pointer">
            <input aria-label="Toggle option in Local Sky Dome View"
              type="checkbox"
              checked={showBelowHorizon}
              onChange={(e) => setShowBelowHorizon(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            <span>{isEn ? 'Show Below Horizon' : 'क्षितिज के नीचे'}</span>
          </label>
        </div>
      </section>

      {/* Main Dome + Telemetry */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 6 Cols: Interactive Polar Zenith Sky Dome */}
        <div
          ref={domeCardRef}
          className={`${
            isFullscreen
              ? 'fixed inset-0 z-[100] w-screen h-[100dvh] bg-slate-950 text-slate-100 p-6 flex flex-col items-center justify-between shadow-2xl overflow-y-auto'
              : 'lg:col-span-6 rounded-2xl border border-slate-800/80 bg-slate-950 text-slate-100 p-5 flex flex-col items-center gap-3'
          } transition-all duration-150 motion-reduce:transition-none overscroll-contain`}
        >
          <div className="w-full flex items-center justify-between text-xs text-slate-300 gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                {isEn ? 'Rising Lagna (East):' : 'उदीयमान लग्न (पूर्व):'}{' '}
                <strong className="text-amber-300">{snapshot.risingLagnaRashiHi}</strong>
              </span>
              <span>
                {isEn ? 'Zenith Nakshatra:' : 'शिरोबिंदु नक्षत्र:'}{' '}
                <strong className="text-sky-300">{snapshot.culminatingNakshatraHi}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={
                isFullscreen
                  ? isEn
                    ? 'Exit Fullscreen'
                    : 'फुलस्क्रीन बंद करें'
                  : isEn
                    ? 'Fullscreen Sky Dome'
                    : 'पूर्णस्क्रीन आकाश गुंबद'
              }
              className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                isFullscreen
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md'
                  : 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/30'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
              <span>{isFullscreen ? (isEn ? 'Exit' : 'बंद') : (isEn ? 'Fullscreen' : 'पूर्णस्क्रीन')}</span>
            </button>
          </div>

          <svg
            viewBox="0 0 400 400"
            className={`${
              isFullscreen
                ? 'w-auto h-[74dvh] max-w-[90vw] aspect-square my-auto'
                : 'w-full max-w-[390px]'
            } select-none transition-all duration-150 motion-reduce:transition-none`}
            role="img"
            aria-label={isEn ? 'Local horizon zenith sky dome' : 'स्थानीय क्षितिज व नक्षत्र आकाश गुंबद'}
          >
            <defs>
              <radialGradient id="skyDomeGrad" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={snapshot.isDaylightSun ? '#1e3a8a' : '#0f172a'}
                />
                <stop
                  offset="75%"
                  stopColor={snapshot.isDaylightSun ? '#1e293b' : '#020617'}
                />
                <stop offset="100%" stopColor="#020617" />
              </radialGradient>
            </defs>

            {/* Horizon Sky Circle */}
            <circle
              cx={cx}
              cy={cy}
              r={horizonR}
              fill="url(#skyDomeGrad)"
              stroke="#475569"
              strokeWidth="1.5"
            />
            {/* 30 deg & 60 deg Altitude Rings */}
            <circle
              cx={cx}
              cy={cy}
              r={(horizonR * 2) / 3}
              fill="none"
              stroke="#334155"
              strokeWidth="0.8"
              strokeDasharray="3 4"
            />
            <circle
              cx={cx}
              cy={cy}
              r={horizonR / 3}
              fill="none"
              stroke="#334155"
              strokeWidth="0.8"
              strokeDasharray="3 4"
            />
            {/* Crosshair N-S and E-W */}
            <line
              x1={cx}
              y1={cy - horizonR}
              x2={cx}
              y2={cy + horizonR}
              stroke="#334155"
              strokeWidth="0.8"
            />
            <line
              x1={cx - horizonR}
              y1={cy}
              x2={cx + horizonR}
              y2={cy}
              stroke="#334155"
              strokeWidth="0.8"
            />

            {/* Cardinal Labels */}
            <text x={cx} y={cy - horizonR - 10} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="bold">
              {isEn ? 'N (उत्तर)' : 'उत्तर N'}
            </text>
            <text x={cx + horizonR + 18} y={cy + 4} textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="bold">
              {isEn ? 'E (पूर्व)' : 'पूर्व E'}
            </text>
            <text x={cx} y={cy + horizonR + 18} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="bold">
              {isEn ? 'S (दक्षिण)' : 'दक्षिण S'}
            </text>
            <text x={cx - horizonR - 18} y={cy + 4} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="bold">
              {isEn ? 'W (पश्चिम)' : 'पश्चिम W'}
            </text>

            {/* Ecliptic Above-Horizon Points */}
            {snapshot.eclipticAboveHorizonArc.map((pt, idx) => {
              const pos = projectAltAzToSvg(pt.altitudeDeg, pt.azimuthDeg, cx, cy, horizonR);
              return (
                <circle
                  key={`ec-${idx}`}
                  cx={pos.x}
                  cy={pos.y}
                  r="1.4"
                  fill="#f59e0b"
                  opacity="0.4"
                />
              );
            })}

            {/* Above-Horizon Nakshatras */}
            {snapshot.nakshatras
              .filter((n) => n.isAboveHorizon)
              .map((n) => {
                const pos = projectAltAzToSvg(n.altitudeDeg, n.azimuthDeg, cx, cy, horizonR);
                return (
                  <g key={`nak-${n.index}`}>
                    <circle cx={pos.x} cy={pos.y} r="2" fill="#38bdf8" opacity="0.7" />
                    <text
                      x={pos.x}
                      y={pos.y - 5}
                      textAnchor="middle"
                      fill="#7dd3fc"
                      fontSize="7.5"
                      opacity="0.85"
                    >
                      {n.nameHi}
                    </text>
                  </g>
                );
              })}

            {/* Planets */}
            {visibleBodies.map((body) => {
              const pos = projectAltAzToSvg(
                body.altitudeDeg,
                body.azimuthDeg,
                cx,
                cy,
                horizonR
              );
              const color = PLANET_COLORS[body.key] ?? '#ffffff';
              const isSelected = selectedPlanet === body.key;
              return (
                <g
                  key={body.key}
                  role="button"
                  tabIndex={0}
                  aria-label={`${body.nameHi} ${body.rashiNameHi}`}
                  onClick={() => setSelectedPlanet(body.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPlanet(body.key);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle cx={pos.x} cy={pos.y} r="18" fill="transparent" />
                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="12"
                      fill="none"
                      stroke={color}
                      strokeWidth="1.2"
                      opacity="0.7"
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={body.key === 'sun' || body.key === 'moon' ? 6.5 : 5}
                    fill={color}
                    opacity={body.isAboveHorizon ? 1 : 0.4}
                    stroke="#020617"
                    strokeWidth="1"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 14}
                    textAnchor="middle"
                    fill={body.isAboveHorizon ? '#f8fafc' : '#94a3b8'}
                    fontSize="9.5"
                    fontWeight="bold"
                  >
                    {body.symbol} {body.nameHi}
                  </text>
                </g>
              );
            })}

            {/* Zenith Cross */}
            <circle cx={cx} cy={cy} r="2.2" fill="#94a3b8" />
          </svg>

          <div className="w-full flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums pt-1">
            <span>
              {aboveCount}/9 {isEn ? 'Bodies Above Horizon' : 'ग्रह क्षितिज से ऊपर'}
            </span>
            <span>
              {isEn ? 'Rising Nakshatra:' : 'लग्न नक्षत्र:'} {snapshot.risingNakshatraHi}
            </span>
          </div>
        </div>

        {/* Right 6 Cols: Selected Body + Live Altitude/Azimuth Telemetry Table */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {activeBody && (
            <article className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {activeBody.symbol} {activeBody.nameHi} · {activeBody.rashiNameHi}
                </div>
                <span
                  className={`text-xs font-bold ${
                    activeBody.isAboveHorizon
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-500'
                  }`}
                >
                  {activeBody.isAboveHorizon
                    ? isEn
                      ? 'Visible Above Horizon'
                      : 'क्षितिज से ऊपर दृश्यमान'
                    : isEn
                      ? 'Below Horizon'
                      : 'क्षितिज से नीचे'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                    {isEn ? 'Altitude' : 'उन्नतांश (Alt)'}
                  </span>
                  <strong>{activeBody.altitudeDeg.toFixed(1)}°</strong>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                    {isEn ? 'Azimuth' : 'दिगंश (Az)'}
                  </span>
                  <strong>
                    {activeBody.azimuthDeg.toFixed(1)}° (
                    {getCompassDirectionLabel(activeBody.azimuthDeg, isEn)})
                  </strong>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                    {isEn ? 'Nakshatra' : 'नक्षत्र'}
                  </span>
                  <strong className="font-sans">{activeBody.nakshatraNameHi}</strong>
                </div>
              </div>
              <div className="mt-1 pt-2 border-t border-indigo-500/20 text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong className="text-indigo-700 dark:text-indigo-300">
                  {isEn ? 'Plain Sky Meaning: ' : 'आम भाषा में अर्थ: '}
                </strong>
                {activeBody.isAboveHorizon
                  ? isEn
                    ? `${activeBody.nameHi} is currently above your horizon toward ${getCompassDirectionLabel(activeBody.azimuthDeg, true)} (${activeBody.altitudeDeg.toFixed(0)}° high) — its energy acts openly in outer work, conversations, and visible events.`
                    : `${activeBody.nameHi} अभी आपके स्थानीय क्षितिज से ऊपर ${getCompassDirectionLabel(activeBody.azimuthDeg, false)} दिशा में (${activeBody.altitudeDeg.toFixed(0)}° ऊँचाई) उदित हैं — इनका प्रभाव प्रत्यक्ष कार्य, निर्णय व संवाद में स्पष्ट दिखता है।`
                  : isEn
                    ? `${activeBody.nameHi} is currently below the horizon toward ${getCompassDirectionLabel(activeBody.azimuthDeg, true)} — its themes work quietly beneath the surface through planning, rest, and inner reflection.`
                    : `${activeBody.nameHi} अभी क्षितिज के नीचे ${getCompassDirectionLabel(activeBody.azimuthDeg, false)} ओर हैं — इनका प्रभाव पर्दे के पीछे योजना, विश्राम व आंतरिक चिंतन के रूप में काम करता है।`}
              </div>
            </article>
          )}

          <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
            <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Instantaneous Horizontal Coordinates' : 'तत्काल स्थानीय आकाश ग्रह तालिका'}
            </div>
            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Local Sky Dome View data table" className="w-full text-xs">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-left text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-2 px-3">{isEn ? 'Body' : 'ग्रह'}</th>
                    <th scope="col" className="py-2 px-3">{isEn ? 'Rashi / Nakshatra' : 'राशि / नक्षत्र'}</th>
                    <th scope="col" className="py-2 px-3 text-right">{isEn ? 'Alt' : 'उन्नतांश'}</th>
                    <th scope="col" className="py-2 px-3 text-right">{isEn ? 'Azimuth' : 'दिशा'}</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.bodies.map((b) => (
                    <tr
                      key={b.key}
                      tabIndex={0}
                      onClick={() => setSelectedPlanet(b.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPlanet(b.key);
                        }
                      }}
                      className={`border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
                        selectedPlanet === b.key
                          ? 'bg-indigo-500/10'
                          : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                      }`}
                    >
                      <td className="py-2 px-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                        {b.symbol} {b.nameHi}
                        {b.isRetrograde ? ' (व)' : ''}
                      </td>
                      <td className="py-2 px-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {b.rashiNameHi} · {b.nakshatraNameHi}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono tabular-nums font-bold ${
                          b.isAboveHorizon
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {b.altitudeDeg > 0 ? `+${b.altitudeDeg.toFixed(1)}°` : `${b.altitudeDeg.toFixed(1)}°`}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {Math.round(b.azimuthDeg)}° {getCompassDirectionLabel(b.azimuthDeg, isEn)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
