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
    return 'text-light-tertiary dark:text-dark-tertiary';
  }
  if (quality === 'ashubh') {
    return 'text-light-error dark:text-dark-error';
  }
  return 'text-light-secondary dark:text-dark-secondary';
}

export const SolarMuhuratDialCard: React.FC<SolarMuhuratDialCardProps> = ({
  panchang,
  nowMinutes,
}) => {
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

  const jumpToWindow = (win: TimeWindow | undefined) => {
    if (!win) return;
    const mid = Math.round((win.startMinutes + win.endMinutes) / 2) % 1440;
    setScrubMinutes(mid);
  };

  return (
    <article className="md:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-3.5">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            सूर्य मुहूर्त चक्र
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            २४-घंटे का इंटरैक्टिव मुहूर्त स्क्रबर
          </p>
        </div>
        <div className="flex flex-col items-end">
          <span className="font-mono text-sm font-semibold tabular-nums text-light-primary dark:text-dark-primary">
            {format24h(inspectedMinutes)}
          </span>
          {isScrubbing && (
            <button
              type="button"
              onClick={() => setScrubMinutes(null)}
              className="text-[11px] font-medium text-light-secondary dark:text-dark-secondary hover:underline whitespace-nowrap"
            >
              वर्तमान समय
            </button>
          )}
        </div>
      </header>

      {/* Interactive Pointer-Scrubbable Circular SVG Dial */}
      <div className="flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 200 200"
          className="w-44 h-44 select-none touch-none cursor-grab active:cursor-grabbing"
          role="slider"
          aria-label="२४-घंटे सूर्य मुहूर्त चक्र समय चयन"
          aria-valuemin={0}
          aria-valuemax={1439}
          aria-valuenow={Math.round(inspectedMinutes)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => setIsDragging(false)}
        >
          {/* Outer Night Base Track */}
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            className="text-light-surface-container-high dark:text-dark-surface-container-high"
          />
          {/* Daylight Arc (Sunrise to Sunset) */}
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeDasharray={daylightArc.dashArray}
            strokeDashoffset={daylightArc.dashOffset}
            className="text-light-secondary/25 dark:text-dark-secondary/20"
          />
          {/* Brahma Muhurat Arc */}
          {brahmaArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="11"
              strokeDasharray={brahmaArc.dashArray}
              strokeDashoffset={brahmaArc.dashOffset}
              className="text-light-tertiary dark:text-dark-tertiary"
            />
          )}
          {/* Rahu Kaal Arc */}
          {rahuArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="11"
              strokeDasharray={rahuArc.dashArray}
              strokeDashoffset={rahuArc.dashOffset}
              className="text-light-error dark:text-dark-error"
            />
          )}
          {/* Abhijit Muhurat Arc */}
          {abhijitArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="11"
              strokeDasharray={abhijitArc.dashArray}
              strokeDashoffset={abhijitArc.dashOffset}
              className="text-light-secondary dark:text-dark-secondary"
            />
          )}
          {/* Godhuli Arc */}
          {godhuliArc && (
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="11"
              strokeDasharray={godhuliArc.dashArray}
              strokeDashoffset={godhuliArc.dashOffset}
              className="text-light-tertiary/75 dark:text-dark-tertiary/75"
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
            className="text-light-outline-variant dark:text-dark-outline-variant"
          />
          {/* Cardinal 00 / 06 / 12 / 18 ticks */}
          <text x="100" y="34" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono text-[8px]">00</text>
          <text x="168" y="103" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono text-[8px]">06</text>
          <text x="100" y="173" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono text-[8px]">12</text>
          <text x="32" y="103" textAnchor="middle" className="fill-current text-light-outline dark:text-dark-outline font-mono text-[8px]">18</text>
          {/* Interactive Clock Needle + Handle */}
          <g transform={`rotate(${needleAngle.toFixed(1)} 100 100)`}>
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="24"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="text-light-primary dark:text-dark-primary"
            />
            <circle
              cx="100"
              cy="20"
              r="5.5"
              fill="currentColor"
              className="text-light-primary dark:text-dark-primary"
            />
          </g>
          <circle cx="100" cy="100" r="4" fill="currentColor" className="text-light-primary dark:text-dark-primary" />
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
            {moment.overallLabelHi.slice(0, 18)}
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
          aria-label="२४-घंटे का समय स्क्रब करें"
          className="w-full accent-light-primary dark:accent-dark-primary"
        />
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>{formatTimeShortHi(panchang.sunriseMinutes)} ↑</span>
          <span>{activeHoraState.activeHora.nameHi}</span>
          <span>{formatTimeShortHi(panchang.sunsetMinutes)} ↓</span>
        </div>
      </div>

      {/* Quick Anchor Jump Controls + Live Moment Status */}
      <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
          <button
            type="button"
            onClick={() => jumpToWindow(brahma)}
            className="py-1.5 rounded-md text-[11px] font-medium text-light-tertiary dark:text-dark-tertiary hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap"
          >
            ब्रह्म मुहूर्त
          </button>
          <button
            type="button"
            onClick={() => jumpToWindow(abhijit)}
            className="py-1.5 rounded-md text-[11px] font-medium text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap"
          >
            अभिजित
          </button>
          <button
            type="button"
            onClick={() => jumpToWindow(rahu)}
            className="py-1.5 rounded-md text-[11px] font-medium text-light-error dark:text-dark-error hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap"
          >
            राहुकाल
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
          <span className={`font-semibold ${qualityToneClass(moment.overallQuality)}`}>
            {moment.overallLabelHi}:
          </span>{' '}
          {moment.summaryHi}
        </p>
      </div>
    </article>
  );
};
