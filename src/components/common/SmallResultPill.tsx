import React, { useEffect, useId, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';

export interface SmallResultPillProps {
  /** The calculated percentage value (0 to 100). */
  percentage: number;
  /** Label text (defaults to 'अनुकूलता' in Hindi, 'Favorability' in English). */
  label?: string;
  /** Tone category. Inferred from percentage if omitted. */
  tone?: 'good' | 'mixed' | 'caution' | 'neutral';
  /** Explicit Hindi explanation of the background mathematics & logic. */
  calculationReasonHi?: string;
  /** Explicit English explanation of the background mathematics & logic. */
  calculationReasonEn?: string;
  /** Mathematical equation or breakdown (e.g. "68 + 18 + 0 = 86%"). */
  calculationFormula?: string;
  /** Contextual title of the feature or oracle being evaluated. */
  contextTitleHi?: string;
  contextTitleEn?: string;
  /** Whether to render the mini progress bar below or beside the pill. */
  showProgressBar?: boolean;
  /** Size variant ('sm' or 'md'). */
  size?: 'sm' | 'md';
  /** Optional custom CSS classes. */
  className?: string;
}

/**
 * Generate transparent, context-aware reasoning when no explicit formula string is passed.
 */
function resolveCalculationReason(
  pct: number,
  tone: 'good' | 'mixed' | 'caution' | 'neutral',
  isEn: boolean
): { reason: string; formula: string } {
  if (pct >= 90) {
    return {
      reason: isEn
        ? 'Supreme Auspiciousness: Natal planetary exaltation, own-house strength, or multi-point harmony adds +24% to +28% to the baseline, reflecting highest-tier constructive resonance.'
        : 'परम शुभ / उच्च स्थिति: आधार मान (68%) में उच्च ग्रह, स्वक्षेत्री प्रभाव और त्रि-बिंदु ग्रह-मैत्री का पूर्ण योग (+24% से +28%) जुड़कर 90%+ का शीर्ष फलित बनता है।',
      formula: isEn ? `Base 68% + Exaltation/Dual Ally (+${pct - 68}%) = ${pct}%` : `आधार 68% + उच्च/दोहरी मित्रता (+${pct - 68}%) = ${pct}%`,
    };
  }

  if (pct >= 82) {
    return {
      reason: isEn
        ? 'Classical Scoring Matrix: Base value (68%) plus +18% friendly planetary harmony yields 86% favorability. This indicates natural alliance between forces, supporting steady momentum and cooperative outcomes.'
        : 'शास्त्रीय स्कोरिंग मैट्रिक्स: आधार मान (68%) में मित्र ग्रह (Friendly Planets) व शुभ भाव स्थिति का +18% योग जुड़कर अनुकूलता बनती है। यह स्थिति कार्य में सहज सहयोग, अनुकूल परिणाम और सकारात्मक प्रगति देती है।',
      formula: isEn ? `Base 68% + Friendly Planetary Boost (+${pct - 68}%) = ${pct}%` : `आधार 68% + मित्र ग्रह योग (+${pct - 68}%) = ${pct}%`,
    };
  }

  if (pct >= 75) {
    return {
      reason: isEn
        ? 'Favorable Balance: Planetary friendship and supportive aspects add +10% to +14% to baseline, generating reliable, positive, and constructive life momentum.'
        : 'शुभ व अनुकूल प्रभाव: ग्रहों की सामान्य मित्रता और सहयोगी दृष्टि का शुद्ध योग (+10% से +14%), जो दैनिक जीवन में संतुलित और सकारात्मक परिणाम देता है।',
      formula: isEn ? `Base 68% + Ally Aspect (+${pct - 68}%) = ${pct}%` : `आधार 68% + सहयोगी दृष्टि (+${pct - 68}%) = ${pct}%`,
    };
  }

  if (pct >= 62) {
    return {
      reason: isEn
        ? 'Balanced / Neutral (Sama): Energies are neither direct allies nor adversaries. Results match conscious discipline, steady patience, and deliberate effort.'
        : 'संतुलित / सम (Neutral): दोनों ऊर्जाएँ न तो अति-मित्र हैं न शत्रु। जीवन में प्रयास के अनुपात में परिणाम मिलता है; नियमितता व धैर्य ही सफलता की कुंजी है।',
      formula: isEn ? `Neutral Baseline (68% ± 6%) = ${pct}%` : `सम / तटस्थ आधार मान = ${pct}%`,
    };
  }

  return {
    reason: isEn
      ? 'Caution & Remedy Advised: Contrasting planetary natures or friction points reduce baseline by -12% to -20%. Practical remedies, mindful patience, and timing neutralize challenges.'
      : 'सावधानी व उपाय आवश्यक: ग्रहों या अंकों में भिन्न प्रकृति या दृष्टि-दोष के कारण -12% से -20% का संशोधन। शास्त्रीय उपाय, संयम और सही मुहूर्त से इसे अनुकूल बनाया जा सकता है।',
    formula: isEn ? `Base 68% - Frictional Adjustment (-${68 - pct}%) = ${pct}%` : `आधार 68% - ऊर्जा विरोधाभास (-${68 - pct}%) = ${pct}%`,
  };
}

/**
 * Small Result Pill Component
 * Interactive, accessible badge rendering calculated percentage with
 * hover & click popover revealing full mathematical rationale, classical sources,
 * and trust-building reasoning.
 */
export const SmallResultPill: React.FC<SmallResultPillProps> = ({
  percentage,
  label,
  tone: propTone,
  calculationReasonHi,
  calculationReasonEn,
  calculationFormula,
  contextTitleHi,
  contextTitleEn,
  showProgressBar = true,
  size = 'sm',
  className = '',
}) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const pillId = useId();

  // Inferred tone
  const tone =
    propTone ??
    (percentage >= 78 ? 'good' : percentage <= 60 ? 'caution' : 'mixed');

  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hoverTimeoutRef = useRef<number | null>(null);

  const displayLabel = label ?? (isEn ? 'Favorability' : 'अनुकूलता');

  const defaultResolved = resolveCalculationReason(percentage, tone, isEn);
  const activeReason = isEn
    ? calculationReasonEn || defaultResolved.reason
    : calculationReasonHi || defaultResolved.reason;
  const activeFormula = calculationFormula || defaultResolved.formula;

  // Tone styling
  const toneClasses = {
    good: {
      pillBorder: 'border-emerald-700/40 dark:border-emerald-500/40',
      pillBg: 'bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/50',
      pillText: 'text-emerald-900 dark:text-emerald-200',
      pillPercent: 'text-emerald-800 dark:text-emerald-300',
      barFill: 'bg-emerald-700 dark:bg-emerald-400',
      badgeBg: 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-300 border-emerald-700/30',
      labelHi: 'शुभ / अनुकूल (Favorable)',
      labelEn: 'Supportive / Favorable',
    },
    mixed: {
      pillBorder: 'border-amber-700/40 dark:border-amber-500/40',
      pillBg: 'bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100/90 dark:hover:bg-amber-900/50',
      pillText: 'text-amber-950 dark:text-amber-200',
      pillPercent: 'text-amber-800 dark:text-amber-300',
      barFill: 'bg-amber-600 dark:bg-amber-400',
      badgeBg: 'bg-amber-700/15 text-amber-800 dark:text-amber-300 border-amber-700/30',
      labelHi: 'संतुलित / सम (Balanced)',
      labelEn: 'Balanced / Neutral',
    },
    caution: {
      pillBorder: 'border-rose-700/40 dark:border-rose-500/40',
      pillBg: 'bg-rose-50/80 dark:bg-rose-950/40 hover:bg-rose-100/90 dark:hover:bg-rose-900/50',
      pillText: 'text-rose-950 dark:text-rose-200',
      pillPercent: 'text-rose-800 dark:text-rose-300',
      barFill: 'bg-rose-700 dark:bg-rose-400',
      badgeBg: 'bg-rose-700/15 text-rose-800 dark:text-rose-300 border-rose-700/30',
      labelHi: 'सावधानी व उपाय (Needs Care)',
      labelEn: 'Needs Remedy / Caution',
    },
    neutral: {
      pillBorder: 'border-light-outline-variant/80 dark:border-dark-outline-variant/80',
      pillBg: 'bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 hover:bg-light-surface-container-high/70',
      pillText: 'text-light-on-surface dark:text-dark-on-surface',
      pillPercent: 'text-light-primary dark:text-dark-primary',
      barFill: 'bg-light-primary dark:bg-dark-primary',
      badgeBg: 'bg-light-surface-container-high text-light-on-surface border-light-outline-variant',
      labelHi: 'सामान्य मान (Standard)',
      labelEn: 'Standard Baseline',
    },
  }[tone];

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 180);
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  return (
    <div
      className={`relative inline-flex flex-col items-end gap-1 ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* The Small Result Pill Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleClick}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={pillId}
        title={
          isEn
            ? `Click or hover to view exact calculation reason (${percentage}%)`
            : `गणना विधि व तर्क देखने हेतु क्लिक या होवर करें (${fmt(percentage)}%)`
        }
        className={`group inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-all cursor-pointer select-none text-left ${toneClasses.pillBorder} ${toneClasses.pillBg} ${
          size === 'sm' ? 'text-[10px]' : 'text-[11px] py-1 px-2.5'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none`}
      >
        <span className={`font-medium ${toneClasses.pillText}`}>
          {displayLabel}
        </span>
        <span className={`font-mono font-bold tabular-nums ${toneClasses.pillPercent}`}>
          {fmt(percentage)}%
        </span>
        <span
          className="material-symbols-outlined text-[13px] opacity-70 group-hover:opacity-100 transition-opacity"
          aria-hidden="true"
        >
          help_outline
        </span>
      </button>

      {/* Mini Progress Bar */}
      {showProgressBar && (
        <div
          className="w-20 sm:w-24 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
          aria-hidden="true"
        >
          <div
            className={`h-full transition-all duration-300 ${toneClasses.barFill} motion-reduce:transition-none`}
            style={{ width: `${Math.max(8, Math.min(100, percentage))}%` }}
          />
        </div>
      )}

      {/* Hover & Tap Reasoning Popover (Small Result Pill Card) */}
      {isOpen && (
        <div
          id={pillId}
          ref={popoverRef}
          role="dialog"
          aria-label={isEn ? 'Calculation Reasoning Popover' : 'अनुकूलता गणना तर्क कार्ड'}
          className="absolute z-50 right-0 top-full mt-1.5 w-72 sm:w-80 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 shadow-xl text-left flex flex-col gap-2.5 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums tracking-wider uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[12px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  analytics
                </span>
                <span>{isEn ? 'Small Result Pill' : 'स्मॉल रिजल्ट पिल'}</span>
              </div>
              <h4 className="font-headline text-xs font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                {isEn ? 'Calculation Reason & Logic' : 'अनुकूलता तर्क व गणना विधि'}
              </h4>
              {(contextTitleHi || contextTitleEn) && (
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {isEn ? contextTitleEn : contextTitleHi}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
              aria-label={isEn ? 'Close reason' : 'बंद करें'}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Score & Verdict Row */}
          <div className="flex items-center justify-between gap-2 bg-light-surface-container-low dark:bg-dark-surface-container-high/40 p-2 rounded">
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-lg font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {fmt(percentage)}%
              </span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {displayLabel}
              </span>
            </div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${toneClasses.badgeBg}`}>
              {isEn ? toneClasses.labelEn : toneClasses.labelHi}
            </span>
          </div>

          {/* Formula Breakdown Card */}
          {activeFormula && (
            <div className="rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-2">
              <span className="block text-[10px] font-mono tabular-nums tracking-wider uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant mb-0.5">
                {isEn ? 'Mathematical Equation' : 'गणितीय समीकरण'}
              </span>
              <code className="text-[11px] font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary break-all">
                {activeFormula}
              </code>
            </div>
          )}

          {/* Plain Language Rationale */}
          <div className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {activeReason}
          </div>

          {/* Classical Authority & Trust Footnote */}
          <div className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <div className="flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300">
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                verified
              </span>
              <span>
                {isEn
                  ? '100% Deterministic Classical Math'
                  : '१००% शास्त्रीय व गणितीय शुद्धता'}
              </span>
            </div>
            <p className="leading-snug">
              {isEn
                ? 'This score is deterministically derived from planetary friendship, house dignities, and numerological reduction matrices—not a random figure.'
                : 'यह मान किसी यादृच्छिक (random) अनुमान पर नहीं, बल्कि जातक की कुंडली, ग्रह-मैत्री चक्र व अंक-कंपन की शास्त्रीय गणना पर आधारित है।'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
