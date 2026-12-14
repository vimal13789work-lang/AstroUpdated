import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { PanchangData, calculateVedicPanchang } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { formatDigits } from '../../lib/numeralUtils';
import { useAppSettings } from '../../context/AppSettingsContext';
import { triggerHaptic } from '../../lib/uxEnhancements';

interface WeeklyPanchangStripProps {
  selectedDate: Date;
  city: PanchangData['city'];
  languageMode: AppLanguageMode;
  onShiftDate: (deltaDays: number) => void;
  onSelectDate?: (date: Date) => void;
  onResetToday?: () => void;
}

const WEEKDAY_SHORT_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_SHORT_HI = ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Compact mathematically accurate inline Moon Phase SVG derived from sidereal phase angle (0..360 deg).
 */
const MiniMoonPhaseSvg: React.FC<{
  phaseAngle: number;
  active: boolean;
}> = ({ phaseAngle, active }) => {
  const norm = ((phaseAngle % 360) + 360) % 360;
  // Illumination fraction 0..1
  const illum = (1 - Math.cos((norm * Math.PI) / 180)) / 2;
  const waxing = norm <= 180;
  // Sweep terminator x-radius from 7 (new/full) to 0 (half)
  const rx = Math.abs(1 - 2 * illum) * 7;
  const litFill = active ? '#FEF08A' : '#F59E0B';
  const darkFill = active ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.25)';

  // Edge cases: Amavasya (<4% lit) or Purnima (>96% lit)
  if (illum <= 0.04) {
    return (
      <svg viewBox="0 0 18 18" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill={darkFill} stroke={litFill} strokeWidth="1" strokeOpacity="0.65" />
      </svg>
    );
  }
  if (illum >= 0.96) {
    return (
      <svg viewBox="0 0 18 18" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill={litFill} />
      </svg>
    );
  }

  // Outer semicircle (right side when waxing, left side when waning)
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = waxing ? (illum > 0.5 ? 1 : 0) : illum > 0.5 ? 0 : 1;
  const d = `M 9 2 A 7 7 0 0 ${outerSweep} 9 16 A ${rx.toFixed(2)} 7 0 0 ${innerSweep} 9 2 Z`;

  return (
    <svg viewBox="0 0 18 18" className="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="9" cy="9" r="7" fill={darkFill} />
      <path d={d} fill={litFill} />
    </svg>
  );
};

function getSpecialTithiTag(
  tithiNumber: number,
  isEn: boolean
): { label: string; tone: 'auspicious' | 'sacred' } | null {
  if (tithiNumber === 11 || tithiNumber === 26) {
    return { label: isEn ? 'Ekadashi' : 'एकादशी', tone: 'sacred' };
  }
  if (tithiNumber === 15) {
    return { label: isEn ? 'Purnima' : 'पूर्णिमा', tone: 'auspicious' };
  }
  if (tithiNumber === 30) {
    return { label: isEn ? 'Amavasya' : 'अमावस्या', tone: 'sacred' };
  }
  if (tithiNumber === 13 || tithiNumber === 28) {
    return { label: isEn ? 'Pradosh' : 'प्रदोष', tone: 'auspicious' };
  }
  if (tithiNumber === 4 || tithiNumber === 19) {
    return { label: isEn ? 'Chaturthi' : 'चतुर्थी', tone: 'auspicious' };
  }
  return null;
}

export const WeeklyPanchangStrip: React.FC<WeeklyPanchangStripProps> = ({
  selectedDate,
  city,
  languageMode,
  onShiftDate,
  onSelectDate,
  onResetToday,
}) => {
  const { numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  const today = useMemo(() => new Date(), []);

  const anchorKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;

  const weekCells = useMemo(() => {
    const base = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      12,
      0,
      0
    );
    return [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      const data = calculateVedicPanchang(d, city);
      const tithiLimb = data.limbs.find((l) => l.key === 'tithi');
      const shortTithi = (tithiLimb?.nameHi ?? '')
        .replace(/^शुक्ल\s+/, '')
        .replace(/^कृष्ण\s+/, '')
        .trim();
      return {
        offset,
        date: d,
        isSelected: offset === 0,
        isToday: isSameCalendarDay(d, today),
        weekdayIndex: d.getDay(),
        dayNum: d.getDate(),
        monthIdx: d.getMonth(),
        pakshaShortHi: data.isShuklaPaksha ? 'शु.' : 'कृ.',
        pakshaShortEn: data.isShuklaPaksha ? 'Shukla' : 'Krishna',
        shortTithi,
        tithiNumber: data.tithiNumber,
        moonPhaseAngle: data.moonPhaseAngle,
        illumination: Math.round(data.moonIllumination),
      };
    });
  }, [anchorKey, city, today, selectedDate]);

  const viewingToday = isSameCalendarDay(selectedDate, today);

  const handlePickDay = (offset: number, targetDate: Date) => {
    if (offset === 0) return;
    triggerHaptic('light');
    if (onSelectDate) {
      onSelectDate(new Date(targetDate));
    } else {
      onShiftDate(offset);
    }
  };

  return (
    <section
      aria-label={isEn ? '7-Day Interactive Panchang Strip' : '७-दिवसीय संवादात्मक पंचांग पट्टी'}
      className="rounded-2xl border border-amber-200/80 dark:border-amber-500/25 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 p-3 sm:p-3.5 shadow-sm flex flex-col gap-2.5"
    >
      {/* Strip Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <h2 className="font-headline text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {isEn ? '7-Day Lunar & Tithi Strip' : '७-दिवसीय तिथि व चन्द्र कला पट्टी'}
          </h2>
          <span className="hidden sm:inline text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
            · {isEn ? MONTH_SHORT_EN[selectedDate.getMonth()] : MONTH_SHORT_HI[selectedDate.getMonth()]}{' '}
            {formatDigits(selectedDate.getFullYear(), numeralStyle)}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!viewingToday && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                if (onResetToday) {
                  onResetToday();
                } else if (onSelectDate) {
                  onSelectDate(new Date());
                } else {
                  const diffDays = Math.round(
                    (new Date().setHours(12, 0, 0, 0) - new Date(selectedDate).setHours(12, 0, 0, 0)) /
                      86_400_000
                  );
                  if (diffDays !== 0) onShiftDate(diffDays);
                }
              }}
              className="px-2.5 h-7 rounded-lg text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 transition-colors whitespace-nowrap"
            >
              {isEn ? 'Today' : 'आज'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onShiftDate(-7);
            }}
            aria-label={isEn ? 'Previous week' : 'पिछला सप्ताह'}
            className="w-7 h-7 rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onShiftDate(7);
            }}
            aria-label={isEn ? 'Next week' : 'अगला सप्ताह'}
            className="w-7 h-7 rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Strip (touch-scroll on mobile, equal 7-column grid on sm+) */}
      <div className="flex sm:grid sm:grid-cols-7 gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-0.5 px-0.5 overscroll-x-contain">
        {weekCells.map((cell) => {
          const specialTag = getSpecialTithiTag(cell.tithiNumber, isEn);
          return (
            <button
              key={cell.offset}
              type="button"
              onClick={() => handlePickDay(cell.offset, cell.date)}
              aria-pressed={cell.isSelected}
              aria-current={cell.isSelected ? 'date' : undefined}
              className={`min-w-[92px] sm:min-w-0 flex-1 rounded-xl p-2 sm:p-2.5 text-left border transition-all motion-reduce:transition-none flex flex-col justify-between gap-1.5 ${
                cell.isSelected
                  ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 border-amber-400 text-white shadow-md shadow-orange-500/25'
                  : cell.isToday
                    ? 'bg-amber-50/85 dark:bg-amber-950/35 border-amber-400/80 dark:border-amber-500/50 text-light-on-surface dark:text-dark-on-surface hover:border-amber-500'
                    : 'bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface dark:text-dark-on-surface hover:border-amber-300 dark:hover:border-amber-500/40 hover:bg-amber-50/40 dark:hover:bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[11px] font-semibold ${
                    cell.isSelected
                      ? 'text-amber-100'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? WEEKDAY_SHORT_EN[cell.weekdayIndex] : WEEKDAY_SHORT_HI[cell.weekdayIndex]}
                </span>
                <MiniMoonPhaseSvg phaseAngle={cell.moonPhaseAngle} active={cell.isSelected} />
              </div>

              <div className="flex items-baseline justify-between gap-1">
                <span className="font-headline text-base sm:text-lg font-extrabold tabular-nums leading-none">
                  {formatDigits(cell.dayNum, numeralStyle)}
                </span>
                {cell.isToday && (
                  <span
                    className={`text-[10px] font-bold ${
                      cell.isSelected ? 'text-yellow-100' : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {isEn ? 'Today' : 'आज'}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex flex-col gap-0.5">
                <span
                  className={`text-[11px] font-semibold truncate ${
                    cell.isSelected
                      ? 'text-white'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {isEn
                    ? `${cell.pakshaShortEn.slice(0, 1)}·${cell.shortTithi || `T${cell.tithiNumber}`}`
                    : `${cell.pakshaShortHi} ${cell.shortTithi}`}
                </span>
                {specialTag ? (
                  <span
                    className={`text-[10px] font-bold truncate ${
                      cell.isSelected
                        ? 'text-yellow-100'
                        : specialTag.tone === 'sacred'
                          ? 'text-violet-700 dark:text-violet-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    ✦ {specialTag.label}
                  </span>
                ) : (
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      cell.isSelected
                        ? 'text-white/80'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {formatDigits(cell.illumination, numeralStyle)}% {isEn ? 'lit' : 'कला'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
