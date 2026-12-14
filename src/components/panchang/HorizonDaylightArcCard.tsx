import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  PanchangData,
  TimeWindow,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';

interface HorizonDaylightArcCardProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
}

interface ArcWindowSpec {
  id: 'abhijit' | 'rahu-kaal' | 'yamaganda' | 'gulika';
  labelEn: string;
  labelHi: string;
  stroke: string;
  tone: 'auspicious' | 'caution' | 'neutral';
  window: TimeWindow;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatMinsCompact(mins: number, isEn: boolean): string {
  const safe = Math.max(1, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return isEn ? `${h}h ${m}m` : `${h} घं ${m} मि`;
  if (h > 0) return isEn ? `${h}h` : `${h} घंटे`;
  return isEn ? `${m}m` : `${m} मि`;
}

/**
 * Generates an SVG elliptical arc segment along the upper sunrise-to-sunset semi-circle
 * centered at (CX, CY) with radii (RX, RY) for fraction t in [0, 1].
 */
const CX = 180;
const CY = 128;
const RX = 144;
const RY = 104;

function pointOnHorizonArc(t: number): { x: number; y: number } {
  const clamped = clamp(t, 0, 1);
  // t=0 -> left horizon (PI), t=0.5 -> solar noon zenith (PI/2), t=1 -> right horizon (0)
  const theta = Math.PI * (1 - clamped);
  return {
    x: CX + RX * Math.cos(theta),
    y: CY - RY * Math.sin(theta),
  };
}

function arcPathSegment(tStart: number, tEnd: number): string {
  const a = clamp(tStart, 0, 1);
  const b = clamp(tEnd, 0, 1);
  if (b <= a) return '';
  const p1 = pointOnHorizonArc(a);
  const p2 = pointOnHorizonArc(b);
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${RX} ${RY} 0 0 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

export const HorizonDaylightArcCard: React.FC<HorizonDaylightArcCardProps> = ({
  panchang,
  nowMinutes,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [selectedId, setSelectedId] = useState<ArcWindowSpec['id']>('abhijit');

  const sunrise = panchang.sunriseMinutes;
  const sunset = panchang.sunsetMinutes;
  const daylightSpan = Math.max(60, sunset - sunrise);

  const windows = useMemo<ArcWindowSpec[]>(() => {
    const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
    const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
    const yama = panchang.ashubhKaals.find((w) => w.id === 'yamaganda');
    const gulika = panchang.ashubhKaals.find((w) => w.id === 'gulika');

    const list: ArcWindowSpec[] = [];
    if (abhijit) {
      list.push({
        id: 'abhijit',
        labelEn: 'Abhijit Muhurat',
        labelHi: 'अभिजित मुहूर्त',
        stroke: '#10b981',
        tone: 'auspicious',
        window: abhijit,
      });
    }
    if (rahu) {
      list.push({
        id: 'rahu-kaal',
        labelEn: 'Rahu Kaal',
        labelHi: 'राहुकाल',
        stroke: '#f43f5e',
        tone: 'caution',
        window: rahu,
      });
    }
    if (yama) {
      list.push({
        id: 'yamaganda',
        labelEn: 'Yamagandam',
        labelHi: 'यमगण्ड',
        stroke: '#f59e0b',
        tone: 'caution',
        window: yama,
      });
    }
    if (gulika) {
      list.push({
        id: 'gulika',
        labelEn: 'Gulika Kaal',
        labelHi: 'गुलिक काल',
        stroke: '#8b5cf6',
        tone: 'neutral',
        window: gulika,
      });
    }
    return list;
  }, [panchang.shubhMuhurats, panchang.ashubhKaals]);

  const activeSpec =
    windows.find((w) => w.id === selectedId) ?? windows[0] ?? null;

  const sunFraction = (nowMinutes - sunrise) / daylightSpan;
  const isDaytime = nowMinutes >= sunrise && nowMinutes <= sunset;
  const sunPt = pointOnHorizonArc(clamp(sunFraction, 0, 1));

  // Actionable single-sentence Daily Copilot Verdict
  const copilotVerdict = useMemo(() => {
    const abhijit = windows.find((w) => w.id === 'abhijit')?.window;
    const rahu = windows.find((w) => w.id === 'rahu-kaal')?.window;

    if (rahu && nowMinutes >= rahu.startMinutes && nowMinutes < rahu.endMinutes) {
      const left = rahu.endMinutes - nowMinutes;
      return {
        tone: 'caution' as const,
        text: isEn
          ? `Rahu Kaal active (${formatMinsCompact(left, true)} left) · Hold major new starts until ${formatTimeShortHi(rahu.endMinutes)}`
          : `राहुकाल सक्रिय (${formatMinsCompact(left, false)} शेष) · ${formatTimeShortHi(rahu.endMinutes)} के बाद ही नया शुभ आरंभ करें`,
      };
    }
    if (abhijit && nowMinutes >= abhijit.startMinutes && nowMinutes < abhijit.endMinutes) {
      const left = abhijit.endMinutes - nowMinutes;
      return {
        tone: 'auspicious' as const,
        text: isEn
          ? `Abhijit Muhurat is live (${formatMinsCompact(left, true)} left) · Prime window for key decisions & launches`
          : `अभिजित मुहूर्त सक्रिय (${formatMinsCompact(left, false)} शेष) · महत्वपूर्ण निर्णय व शुभ कार्य के लिए सर्वोत्तम समय`,
      };
    }
    if (abhijit && nowMinutes < abhijit.startMinutes) {
      const until = abhijit.startMinutes - nowMinutes;
      const rahuHint = rahu
        ? isEn
          ? ` · Rahu Kaal ${formatTimeShortHi(rahu.startMinutes)}–${formatTimeShortHi(rahu.endMinutes)}`
          : ` · राहुकाल ${formatTimeShortHi(rahu.startMinutes)}–${formatTimeShortHi(rahu.endMinutes)}`
        : '';
      return {
        tone: 'auspicious' as const,
        text: isEn
          ? `Abhijit Muhurat begins in ${formatMinsCompact(until, true)}${rahuHint}`
          : `अभिजित मुहूर्त ${formatMinsCompact(until, false)} में आरंभ होगा${rahuHint}`,
      };
    }
    if (rahu && nowMinutes < rahu.startMinutes) {
      const until = rahu.startMinutes - nowMinutes;
      return {
        tone: 'neutral' as const,
        text: isEn
          ? `Clear daytime window · Rahu Kaal caution begins in ${formatMinsCompact(until, true)} (${formatTimeShortHi(rahu.startMinutes)})`
          : `अनुकूल समय जारी · राहुकाल सावधानी ${formatMinsCompact(until, false)} में (${formatTimeShortHi(rahu.startMinutes)})`,
      };
    }
    return {
      tone: 'neutral' as const,
      text: isEn
        ? `Evening calm · Daylight ${formatMinsCompact(daylightSpan, true)} · Sunset at ${formatTimeShortHi(sunset)}`
        : `सायंकालीन शांति · दिनमान ${formatMinsCompact(daylightSpan, false)} · सूर्यास्त ${formatTimeShortHi(sunset)}`,
    };
  }, [windows, nowMinutes, isEn, daylightSpan, sunset]);

  const fullArcD = arcPathSegment(0, 1);
  const elapsedArcD = isDaytime ? arcPathSegment(0, sunFraction) : nowMinutes > sunset ? fullArcD : '';
  const fillPathD = `${fullArcD} L ${CX + RX} ${CY} L ${CX - RX} ${CY} Z`;

  return (
    <section
      aria-label={isEn ? 'Horizon Daylight Solar Arc & Muhurat Map' : 'सूर्य क्षितिज पथ एवं मुहूर्त मानचित्र'}
      className="rounded-2xl border border-amber-200/80 dark:border-amber-500/25 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm flex flex-col gap-3.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            {isEn ? 'Live Solar Path · Daylight Muhurat Overlay' : 'सूर्य क्षितिज पथ · दैनिक मुहूर्त मानचित्र'}
          </div>
          <h3 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface leading-tight">
            {isEn ? 'Horizon Daylight Arc' : 'सूर्योदय से सूर्यास्त क्षितिज चक्र'}
          </h3>
        </div>
        <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
          <span>
            {isEn ? 'Daylight:' : 'दिनमान:'} {formatMinsCompact(daylightSpan, isEn)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isEn ? 'Noon:' : 'मध्याह्न:'} {formatTimeShortHi(panchang.solarNoonMinutes)}
          </span>
        </div>
      </div>

      {/* Actionable Daily Copilot Verdict */}
      <div
        className={`rounded-xl px-3.5 py-2.5 border text-xs font-semibold flex items-center gap-2 ${
          copilotVerdict.tone === 'caution'
            ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
            : copilotVerdict.tone === 'auspicious'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/50 text-amber-900 dark:text-amber-200'
        }`}
      >
        {copilotVerdict.tone === 'caution' ? (
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : copilotVerdict.tone === 'auspicious' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="leading-snug tabular-nums">{copilotVerdict.text}</span>
      </div>

      {/* Semi-Circular Horizon Solar Arc SVG */}
      <div className="w-full flex flex-col items-center">
        <svg
          viewBox="0 0 360 156"
          className="w-full max-w-[520px] h-auto select-none"
          role="img"
          aria-label={
            isEn
              ? `Daylight solar arc from sunrise ${formatTimeShortHi(sunrise)} to sunset ${formatTimeShortHi(sunset)} with Abhijit Muhurat and Rahu Kaal segments`
              : `सूर्योदय ${formatTimeShortHi(sunrise)} से सूर्यास्त ${formatTimeShortHi(sunset)} तक सूर्य क्षितिज पथ एवं मुहूर्त खंड`
          }
        >
          <defs>
            <linearGradient id="horizonSkyFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="sunProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>

          {/* Subtle Sky Dome Fill */}
          <path d={fillPathD} fill="url(#horizonSkyFill)" />

          {/* Horizon Baseline */}
          <line
            x1="18"
            y1={CY}
            x2="342"
            y2={CY}
            stroke="currentColor"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            className="text-slate-300 dark:text-slate-700"
          />

          {/* Base Daylight Track */}
          <path
            d={fullArcD}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className="text-slate-200/80 dark:text-slate-800/90"
          />

          {/* Elapsed Solar Progress */}
          {elapsedArcD && (
            <path
              d={elapsedArcD}
              fill="none"
              stroke="url(#sunProgressGrad)"
              strokeOpacity="0.55"
              strokeWidth="8"
              strokeLinecap="round"
            />
          )}

          {/* Muhurat & Ashubh Kaal Overlay Arcs */}
          {windows.map((spec) => {
            const t1 = (spec.window.startMinutes - sunrise) / daylightSpan;
            const t2 = (spec.window.endMinutes - sunrise) / daylightSpan;
            const d = arcPathSegment(t1, t2);
            if (!d) return null;
            const isSelected = activeSpec?.id === spec.id;
            return (
              <path
                key={spec.id}
                d={d}
                fill="none"
                stroke={spec.stroke}
                strokeWidth={isSelected ? 12 : 8.5}
                strokeOpacity={isSelected ? 1 : 0.72}
                strokeLinecap="round"
                className="cursor-pointer transition-all motion-reduce:transition-none"
                onClick={() => setSelectedId(spec.id)}
              >
                <title>
                  {`${isEn ? spec.labelEn : spec.labelHi}: ${formatTimeShortHi(spec.window.startMinutes)} – ${formatTimeShortHi(spec.window.endMinutes)}`}
                </title>
              </path>
            );
          })}

          {/* Sunrise & Sunset Horizon Nodes */}
          <circle cx={CX - RX} cy={CY} r="4.5" fill="#f59e0b" />
          <circle cx={CX + RX} cy={CY} r="4.5" fill="#f43f5e" />

          {/* Solar Noon Zenith Marker */}
          <line
            x1={CX}
            y1={CY - RY - 6}
            x2={CX}
            y2={CY - RY + 6}
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-amber-500/70"
          />
          <text
            x={CX}
            y="14"
            textAnchor="middle"
            className="text-[10px] font-mono tabular-nums font-semibold fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {isEn ? `Noon ${formatTimeShortHi(panchang.solarNoonMinutes)}` : `मध्याह्न ${formatTimeShortHi(panchang.solarNoonMinutes)}`}
          </text>

          {/* Live Sun Orb Marker */}
          {isDaytime ? (
            <g>
              <circle
                cx={sunPt.x}
                cy={sunPt.y}
                r="13"
                fill="#f59e0b"
                fillOpacity="0.22"
              />
              <circle
                cx={sunPt.x}
                cy={sunPt.y}
                r="7.5"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          ) : (
            <g>
              <circle
                cx={nowMinutes < sunrise ? CX - RX : CX + RX}
                cy={CY + 10}
                r="6"
                fill="#6366f1"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Horizon Labels */}
          <text
            x={CX - RX}
            y="148"
            textAnchor="start"
            className="text-[10px] font-mono tabular-nums font-semibold fill-current text-amber-700 dark:text-amber-300"
          >
            ↑ {formatTimeShortHi(sunrise)}
          </text>
          <text
            x={CX}
            y="148"
            textAnchor="middle"
            className="text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {isDaytime
              ? `${isEn ? 'Now' : 'अभी'} ${formatTimeShortHi(nowMinutes)}`
              : isEn
                ? 'Night Horizon'
                : 'रात्रि क्षितिज'}
          </text>
          <text
            x={CX + RX}
            y="148"
            textAnchor="end"
            className="text-[10px] font-mono tabular-nums font-semibold fill-current text-rose-600 dark:text-rose-400"
          >
            {formatTimeShortHi(sunset)} ↓
          </text>
        </svg>
      </div>

      {/* Interactive Window Inspector Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {windows.map((spec) => {
          const isSelected = activeSpec?.id === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setSelectedId(spec.id)}
              aria-pressed={isSelected}
              className={`rounded-xl px-2.5 py-2 text-left border transition-all motion-reduce:transition-none flex flex-col gap-0.5 ${
                isSelected
                  ? 'bg-light-surface-container dark:bg-dark-surface-container border-amber-400 dark:border-amber-500/60 shadow-2xs'
                  : 'bg-light-surface-container-low/60 dark:bg-dark-surface-container/40 border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:border-amber-300 dark:hover:border-amber-500/40'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: spec.stroke }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                  {isEn ? spec.labelEn : spec.labelHi}
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatTimeShortHi(spec.window.startMinutes)}–{formatTimeShortHi(spec.window.endMinutes)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Window Guidance Footer */}
      {activeSpec && (
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs">
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {isEn ? activeSpec.labelEn : activeSpec.labelHi}:
            </strong>{' '}
            {activeSpec.window.descriptionHi}
          </p>
          <div className="hidden sm:flex items-center gap-2 shrink-0 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <Sunrise className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              {formatTimeShortHi(sunrise)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Sunset className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
              {formatTimeShortHi(sunset)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
