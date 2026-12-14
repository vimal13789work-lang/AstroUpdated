import React, { useMemo } from 'react';
import { Calendar, Moon, Sparkles } from 'lucide-react';
import {
  PanchangData,
  calculateVedicPanchang,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { triggerHaptic } from '../../lib/uxEnhancements';

interface LunarPhasePakshaCardProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  onShiftDate?: (deltaDays: number) => void;
  onSelectDate?: (date: Date) => void;
}

interface SacredCountdown {
  id: 'ekadashi' | 'purnima' | 'amavasya';
  labelEn: string;
  labelHi: string;
  daysAway: number;
  targetDate: Date;
  accentCls: string;
}

function getMoonPhaseLabel(angle: number, isEn: boolean): string {
  const a = ((angle % 360) + 360) % 360;
  if (a < 12 || a >= 348) return isEn ? 'New Moon (Amavasya)' : 'अमावस्या (नवचन्द्र)';
  if (a < 78) return isEn ? 'Waxing Crescent' : 'शुक्ल बालचन्द्र';
  if (a < 102) return isEn ? 'First Quarter' : 'शुक्ल अर्धचन्द्र';
  if (a < 168) return isEn ? 'Waxing Gibbous' : 'शुक्ल वर्धमान चन्द्र';
  if (a < 192) return isEn ? 'Full Moon (Purnima)' : 'पूर्णिमा (पूर्ण चन्द्र)';
  if (a < 258) return isEn ? 'Waning Gibbous' : 'कृष्ण क्षीयमाण चन्द्र';
  if (a < 282) return isEn ? 'Last Quarter' : 'कृष्ण अर्धचन्द्र';
  return isEn ? 'Waning Crescent' : 'कृष्ण क्षीण चन्द्र';
}

/**
 * Generates an accurate SVG path for the lit lunar disc using the astronomical phase angle (0..360°).
 * 0° = New Moon, 90° = First Quarter (right half lit), 180° = Full Moon, 270° = Last Quarter (left half lit).
 */
function buildLitMoonPath(phaseAngleDeg: number, r: number): string {
  const rad = (((phaseAngleDeg % 360) + 360) % 360) * (Math.PI / 180);
  const cos = Math.cos(rad);
  const rx = Math.abs(cos) * r;
  const isWaxing = phaseAngleDeg >= 0 && phaseAngleDeg <= 180;

  if (phaseAngleDeg < 2 || phaseAngleDeg > 358) return '';
  if (phaseAngleDeg > 178 && phaseAngleDeg < 182) {
    return `M 0 ${-r} A ${r} ${r} 0 1 1 0 ${r} A ${r} ${r} 0 1 1 0 ${-r} Z`;
  }

  // Outer semicircle limb: right side for waxing, left side for waning
  const outerSweep = isWaxing ? 1 : 0;
  // Inner terminator ellipse sweep flips at 90° and 270°
  const innerSweep = isWaxing ? (cos >= 0 ? 0 : 1) : cos >= 0 ? 1 : 0;

  return `M 0 ${-r} A ${r} ${r} 0 0 ${outerSweep} 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
}

export const LunarPhasePakshaCard: React.FC<LunarPhasePakshaCardProps> = ({
  panchang,
  selectedDate,
  languageMode,
  onShiftDate,
  onSelectDate,
}) => {
  const isEn = languageMode === 'en';
  const dateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const pakshaDay = panchang.isShuklaPaksha
    ? Math.max(1, Math.min(15, panchang.tithiNumber))
    : Math.max(1, Math.min(15, panchang.tithiNumber - 15));
  const pakshaPct = Math.round((pakshaDay / 15) * 100);
  const illumination = Math.round(panchang.moonIllumination);
  const phaseLabel = getMoonPhaseLabel(panchang.moonPhaseAngle, isEn);
  const litPath = useMemo(() => buildLitMoonPath(panchang.moonPhaseAngle, 36), [panchang.moonPhaseAngle]);

  const countdowns: SacredCountdown[] = useMemo(() => {
    const base = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      12,
      0,
      0
    );
    let ekadashi: { offset: number; date: Date } | null = null;
    let purnima: { offset: number; date: Date } | null = null;
    let amavasya: { offset: number; date: Date } | null = null;

    for (let offset = 0; offset <= 31; offset += 1) {
      if (ekadashi && purnima && amavasya) break;
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const p = offset === 0 ? panchang : calculateVedicPanchang(d, panchang.city);
      const tithiNum = p.tithiNumber;
      if (!ekadashi && (tithiNum === 11 || tithiNum === 26)) {
        ekadashi = { offset, date: d };
      }
      if (!purnima && tithiNum === 15) {
        purnima = { offset, date: d };
      }
      if (!amavasya && tithiNum === 30) {
        amavasya = { offset, date: d };
      }
    }

    const items: SacredCountdown[] = [];
    if (ekadashi) {
      items.push({
        id: 'ekadashi',
        labelEn: 'Ekadashi',
        labelHi: 'एकादशी',
        daysAway: ekadashi.offset,
        targetDate: ekadashi.date,
        accentCls:
          'border-amber-300/80 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 hover:border-amber-500',
      });
    }
    if (purnima) {
      items.push({
        id: 'purnima',
        labelEn: 'Purnima',
        labelHi: 'पूर्णिमा',
        daysAway: purnima.offset,
        targetDate: purnima.date,
        accentCls:
          'border-sky-300/80 dark:border-sky-500/35 bg-sky-50/80 dark:bg-sky-950/35 text-sky-900 dark:text-sky-200 hover:border-sky-500',
      });
    }
    if (amavasya) {
      items.push({
        id: 'amavasya',
        labelEn: 'Amavasya',
        labelHi: 'अमावस्या',
        daysAway: amavasya.offset,
        targetDate: amavasya.date,
        accentCls:
          'border-indigo-300/80 dark:border-indigo-500/35 bg-indigo-50/80 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 hover:border-indigo-500',
      });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, panchang.city.id]);

  const handleJumpCountdown = (item: SacredCountdown) => {
    if (item.daysAway === 0) return;
    triggerHaptic('light');
    if (onSelectDate) {
      onSelectDate(item.targetDate);
    } else if (onShiftDate) {
      onShiftDate(item.daysAway);
    }
  };

  return (
    <section
      aria-label={isEn ? 'Live Lunar Phase & Sacred Tithi Countdown' : 'चन्द्र कला व आगामी व्रत-तिथि गणना'}
      className="rounded-3xl border border-indigo-200/80 dark:border-indigo-500/35 bg-gradient-to-br from-slate-900 via-[#131938] to-[#1D1538] text-white shadow-md overflow-hidden"
    >
      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Live Astronomical Moon Visual + Phase Summary */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
            <svg
              viewBox="-44 -44 88 88"
              className="h-20 w-20 drop-shadow-[0_0_16px_rgba(253,224,71,0.35)]"
              role="img"
              aria-label={`${phaseLabel}, ${illumination}% illuminated`}
            >
              <defs>
                <radialGradient id="astropiMoonGlow" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="65%" stopColor="#fde68a" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </radialGradient>
              </defs>
              {/* Dark unlit disc */}
              <circle cx="0" cy="0" r="36" fill="#1e293b" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />
              {/* Illuminated astronomical crescent/gibbous path */}
              {litPath && <path d={litPath} fill="url(#astropiMoonGlow)" />}
              {/* Subtle lunar surface craters */}
              <circle cx="-11" cy="-9" r="5" fill="rgba(15,23,42,0.12)" />
              <circle cx="12" cy="8" r="6.5" fill="rgba(15,23,42,0.10)" />
              <circle cx="-6" cy="14" r="3.5" fill="rgba(15,23,42,0.10)" />
            </svg>
          </div>

          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{panchang.pakshaHi}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-sky-200/90">
                {illumination}% {isEn ? 'Lit' : 'प्रकाशित'}
              </span>
            </div>

            <h2 className="font-headline text-base sm:text-lg font-bold text-white leading-tight truncate">
              {phaseLabel}
            </h2>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-300">
              <span>
                {isEn ? 'Moon Sign:' : 'चन्द्र राशि:'}{' '}
                <strong className="text-white">{panchang.chandraRashiHi}</strong>
              </span>
              <span className="font-mono tabular-nums">
                {isEn ? 'Rise:' : 'चन्द्रोदय:'}{' '}
                <strong className="text-amber-200">
                  {panchang.moonriseMinutes !== null ? formatTimeShortHi(panchang.moonriseMinutes) : '—'}
                </strong>
              </span>
              <span className="font-mono tabular-nums">
                {isEn ? 'Set:' : 'चन्द्रास्त:'}{' '}
                <strong className="text-sky-200">
                  {panchang.moonsetMinutes !== null ? formatTimeShortHi(panchang.moonsetMinutes) : '—'}
                </strong>
              </span>
            </div>

            {/* Paksha Day Progress Bar */}
            <div className="mt-1 flex items-center gap-2 max-w-xs">
              <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300"
                  style={{ width: `${pakshaPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
                {isEn ? `Day ${pakshaDay}/15` : `तिथि ${pakshaDay}/15`}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Upcoming Sacred Lunar Countdowns (Click to Jump!) */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>{isEn ? 'Upcoming Sacred Tithis (Tap to preview)' : 'आगामी पावन तिथियाँ (देखने हेतु टैप करें)'}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {countdowns.map((c) => {
              const dateBadge = c.targetDate.toLocaleDateString(isEn ? 'en-IN' : 'hi-IN', {
                day: 'numeric',
                month: 'short',
              });
              const isToday = c.daysAway === 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleJumpCountdown(c)}
                  disabled={isToday}
                  className="rounded-2xl border border-white/15 bg-white/8 hover:bg-white/15 disabled:opacity-90 disabled:cursor-default px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <div className="text-[11px] font-bold text-amber-200 truncate">
                    {isEn ? c.labelEn : c.labelHi}
                  </div>
                  <div className="font-mono tabular-nums text-sm font-extrabold text-white mt-0.5">
                    {isToday
                      ? isEn
                        ? 'Today!'
                        : 'आज!'
                      : isEn
                        ? `In ${c.daysAway}d`
                        : `${c.daysAway} दिन में`}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] text-slate-300 font-mono tabular-nums mt-0.5">
                    <Calendar className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                    <span>{dateBadge}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
