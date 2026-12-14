import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  PanchangData,
  QualityLevel,
  TimeWindow,
  formatTimeShortHi,
  inspectMomentOfDay,
  resolveActiveHora,
} from '../lib/vedicPanchang';
import { AppLanguageMode } from '../lib/i18n';

interface SolarMuhuratDialCardProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
}

const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function format24h(minutes: number): string {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function windowToArc(
  startMinutes: number,
  endMinutes: number,
  minDuration = 18
): { dashArray: string; dashOffset: number } {
  const startNorm = ((startMinutes % 1440) + 1440) % 1440;
  const rawDur = endMinutes - startMinutes;
  const duration = Math.max(minDuration, Math.min(1440, rawDur > 0 ? rawDur : rawDur + 1440));
  const arcLen = (duration / 1440) * CIRCUMFERENCE;
  const startOffset = (startNorm / 1440) * CIRCUMFERENCE;
  return {
    dashArray: `${arcLen.toFixed(1)} ${(CIRCUMFERENCE - arcLen).toFixed(1)}`,
    dashOffset: -(startOffset - CIRCUMFERENCE * 0.25),
  };
}

function timeWindowToArc(win: TimeWindow | undefined): { dashArray: string; dashOffset: number } | null {
  if (!win) return null;
  return windowToArc(win.startMinutes, win.endMinutes, 18);
}

function qualityToneClass(quality: QualityLevel): string {
  if (quality === 'ati-shubh' || quality === 'shubh') {
    return 'text-emerald-600 dark:text-emerald-400 font-semibold';
  }
  if (quality === 'ashubh') {
    return 'text-rose-600 dark:text-rose-400 font-semibold';
  }
  return 'text-amber-600 dark:text-amber-400 font-semibold';
}

export const SolarMuhuratDialCard: React.FC<SolarMuhuratDialCardProps> = ({
  panchang,
  nowMinutes,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const inspectedMinutes = scrubMinutes ?? nowMinutes;
  const isScrubbing = scrubMinutes !== null;

  const abhijit = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'abhijit'),
    [panchang.shubhMuhurats]
  );
  const brahma = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'brahma'),
    [panchang.shubhMuhurats]
  );
  const godhuli = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'godhuli'),
    [panchang.shubhMuhurats]
  );
  const rahu = useMemo(
    () => panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal'),
    [panchang.ashubhKaals]
  );

  const daylightArc = useMemo(
    () => windowToArc(panchang.sunriseMinutes, panchang.sunsetMinutes, 60),
    [panchang.sunriseMinutes, panchang.sunsetMinutes]
  );
  const brahmaArc = useMemo(() => timeWindowToArc(brahma), [brahma]);
  const rahuArc = useMemo(() => timeWindowToArc(rahu), [rahu]);
  const abhijitArc = useMemo(() => timeWindowToArc(abhijit), [abhijit]);
  const godhuliArc = useMemo(() => timeWindowToArc(godhuli), [godhuli]);

  const moment = useMemo(
    () => inspectMomentOfDay(panchang, inspectedMinutes),
    [panchang, inspectedMinutes]
  );
  const activeHoraState = useMemo(
    () => resolveActiveHora(panchang, inspectedMinutes),
    [panchang, inspectedMinutes]
  );

  const needleAngle = ((inspectedMinutes % 1440) / 1440) * 360;

  const isInWindow = (win: TimeWindow | undefined): boolean => {
    if (!win) return false;
    return inspectedMinutes >= win.startMinutes && inspectedMinutes <= win.endMinutes;
  };
  const inBrahma = isInWindow(brahma);
  const inAbhijit = isInWindow(abhijit);
  const inRahu = isInWindow(rahu);

  const updateMinutesFromPointer = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // 0° at top (12 o'clock = 00:00), clockwise
    const angleDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
    const mins = Math.round((angleDeg / 360) * 1440) % 1440;
    setScrubMinutes(mins);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateMinutesFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    updateMinutesFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsDragging(false);
    }
  };

  const handleDialKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 60 : 15;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setScrubMinutes((prev) => (((prev ?? nowMinutes) + step) % 1440 + 1440) % 1440);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setScrubMinutes((prev) => (((prev ?? nowMinutes) - step) % 1440 + 1440) % 1440);
    } else if (e.key === 'Home' || e.key === '0' || e.key === 'Escape') {
      e.preventDefault();
      setScrubMinutes(null);
    }
  };

  const jumpToWindow = (win: TimeWindow | undefined) => {
    if (!win) return;
    const mid = Math.round((win.startMinutes + win.endMinutes) / 2) % 1440;
    setScrubMinutes(mid);
  };

  const qualityLabelEn =
    moment.overallQuality === 'ati-shubh'
      ? 'Highly Auspicious'
      : moment.overallQuality === 'shubh'
        ? 'Auspicious Window'
        : moment.overallQuality === 'ashubh'
          ? 'Caution Window'
          : 'Neutral Flow';

  return (
    <article className="md:col-span-4 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/[0.04] via-light-surface-container-lowest to-orange-500/[0.03] dark:from-amber-950/20 dark:via-dark-surface-container-low dark:to-orange-950/20 p-5 flex flex-col justify-between gap-3.5 shadow-sm">
      <header className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              wb_sunny
            </span>
          </span>
          <div>
            <h2 className="font-title text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Solar Muhurat Dial' : 'सूर्य मुहूर्त चक्र'}
            </h2>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? '24h Interactive Muhurat Scrubber' : '२४-घंटे का इंटरैक्टिव मुहूर्त स्क्रबर'}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="font-mono text-sm font-bold tabular-nums px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
            {format24h(inspectedMinutes)}
          </span>
          {isScrubbing && (
            <button
              type="button"
              onClick={() => setScrubMinutes(null)}
              className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap mt-1"
            >
              {isEn ? 'Live Time' : 'वर्तमान समय'}
            </button>
          )}
        </div>
      </header>

      {/* Interactive Pointer-Scrubbable + Keyboard-Accessible Circular SVG Dial */}
      <div className="flex items-center justify-center py-1">
        <svg
          ref={svgRef}
          viewBox="0 0 200 200"
          tabIndex={0}
          className="w-48 h-48 select-none touch-none cursor-grab active:cursor-grabbing drop-shadow rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          role="slider"
          aria-label={
            isEn
              ? '24-hour Solar Muhurat scrubber (use Left and Right arrow keys to step time)'
              : '२४-घंटे सूर्य मुहूर्त चक्र समय चयन (बाएँ-दाएँ तीर से समय बदलें)'
          }
          aria-valuemin={0}
          aria-valuemax={1439}
          aria-valuenow={Math.round(inspectedMinutes)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => setIsDragging(false)}
          onKeyDown={handleDialKeyDown}
        >
          <defs>
            <radialGradient id="sunDialGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r={RADIUS} fill="url(#sunDialGlow)" />

          {/* Outer Night Base Track */}
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-slate-300/40 dark:text-slate-800"
          />
          {/* Daylight Arc (Sunrise to Sunset) */}
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke="#f59e0b"
            strokeOpacity="0.3"
            strokeWidth="10"
            strokeDasharray={daylightArc.dashArray}
            strokeDashoffset={daylightArc.dashOffset}
          />
          {/* Brahma Muhurat Arc */}
          {brahmaArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="#a855f7"
              strokeWidth="11"
              strokeDasharray={brahmaArc.dashArray}
              strokeDashoffset={brahmaArc.dashOffset}
            />
          )}
          {/* Rahu Kaal Arc */}
          {rahuArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="12"
              strokeDasharray={rahuArc.dashArray}
              strokeDashoffset={rahuArc.dashOffset}
            />
          )}
          {/* Abhijit Muhurat Arc */}
          {abhijitArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="#10b981"
              strokeWidth="12"
              strokeDasharray={abhijitArc.dashArray}
              strokeDashoffset={abhijitArc.dashOffset}
            />
          )}
          {/* Godhuli Arc */}
          {godhuliArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="#f97316"
              strokeWidth="11"
              strokeDasharray={godhuliArc.dashArray}
              strokeDashoffset={godhuliArc.dashOffset}
            />
          )}
          {/* Inner Hairline Ring */}
          <circle
            cx="100"
            cy="100"
            r="62"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-amber-500/25"
          />
          {/* Cardinal 00 / 06 / 12 / 18 ticks */}
          <text x="100" y="34" textAnchor="middle" className="fill-amber-700/70 dark:fill-amber-300/70 font-mono tabular-nums text-[8px] font-semibold">00</text>
          <text x="168" y="103" textAnchor="middle" className="fill-amber-700/70 dark:fill-amber-300/70 font-mono tabular-nums text-[8px] font-semibold">06</text>
          <text x="100" y="173" textAnchor="middle" className="fill-amber-700/70 dark:fill-amber-300/70 font-mono tabular-nums text-[8px] font-semibold">12</text>
          <text x="32" y="103" textAnchor="middle" className="fill-amber-700/70 dark:fill-amber-300/70 font-mono tabular-nums text-[8px] font-semibold">18</text>
          {/* Interactive Clock Needle + Handle */}
          <g transform={`rotate(${needleAngle.toFixed(1)} 100 100)`}>
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="24"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle
              cx="100"
              cy="20"
              r="6"
              fill="#d97706"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </g>
          <circle cx="100" cy="100" r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1" />
          {/* Center Readout */}
          <text
            x="100"
            y="94"
            textAnchor="middle"
            className="fill-current text-light-on-surface dark:text-dark-on-surface font-body text-[10px] font-semibold"
          >
            {moment.activeChoghadiya?.nameHi ?? activeHoraState.activeHora.nameHi}
          </text>
          <text
            x="100"
            y="112"
            textAnchor="middle"
            className={`fill-current ${qualityToneClass(moment.overallQuality)} font-body text-[10px] font-medium`}
          >
            {isEn ? qualityLabelEn : moment.overallLabelHi.slice(0, 18)}
          </text>
        </svg>
      </div>

      {/* Synchronized Range Scrubber */}
      <div className="flex flex-col gap-1">
        <input
          type="range"
          min={0}
          max={1439}
          value={Math.max(0, Math.min(1439, Math.round(inspectedMinutes)))}
          onChange={(e) => setScrubMinutes(Number(e.target.value))}
          aria-label={isEn ? 'Scrub 24-hour time' : '२४-घंटे का समय स्क्रब करें'}
          className="w-full accent-light-primary dark:accent-dark-primary"
        />
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>{formatTimeShortHi(panchang.sunriseMinutes)} ↑</span>
          <span>
            {isEn ? 'Hora: ' : ''}
            {activeHoraState.activeHora.nameHi}
          </span>
          <span>{formatTimeShortHi(panchang.sunsetMinutes)} ↓</span>
        </div>
      </div>

      {/* Quick Anchor Jump Controls + Live Moment Status */}
      <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100/70 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800">
          <button
            type="button"
            onClick={() => jumpToWindow(brahma)}
            aria-pressed={inBrahma}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap text-center border ${
              inBrahma
                ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                : 'text-purple-700 dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Brahma' : 'ब्रह्म मुहूर्त'}
          </button>
          <button
            type="button"
            onClick={() => jumpToWindow(abhijit)}
            aria-pressed={inAbhijit}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap text-center border ${
              inAbhijit
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Abhijit' : 'अभिजित'}
          </button>
          <button
            type="button"
            onClick={() => jumpToWindow(rahu)}
            aria-pressed={inRahu}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap text-center border ${
              inRahu
                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                : 'text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Rahu Kaal' : 'राहुकाल'}
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
          <span className={`font-semibold ${qualityToneClass(moment.overallQuality)}`}>
            {isEn ? qualityLabelEn : moment.overallLabelHi}:
          </span>{' '}
          {moment.summaryHi}
        </p>
      </div>
    </article>
  );
};
