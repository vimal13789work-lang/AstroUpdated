import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { evaluateTimeSensitivityBand } from '../../lib/planetNormalizer';
import type { KundaliData } from '../../lib/vedicKundali';

interface TimeSensitivityBannerProps {
  kundali: KundaliData;
  kpCusps?: { houseNumber: number; cuspDegree: number }[];
  onOpenRectification?: () => void;
  compact?: boolean;
}

export const TimeSensitivityBanner: React.FC<TimeSensitivityBannerProps> = ({
  kundali,
  kpCusps,
  onOpenRectification,
  compact = false,
}) => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';

  const band = useMemo(
    () => evaluateTimeSensitivityBand(kundali, kpCusps),
    [kundali, kpCusps]
  );

  if (!band.isSensitive) {
    return null;
  }

  return (
    <aside
      role="status"
      aria-label={isEn ? 'Birth time sensitivity alert' : 'जन्म-समय संवेदनशीलता चेतावनी'}
      className={`rounded-xl border border-amber-400/70 dark:border-amber-600/60 bg-amber-50/90 dark:bg-amber-950/35 ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span
          className="material-symbols-outlined text-[20px] text-amber-700 dark:text-amber-300 shrink-0 mt-0.5"
          aria-hidden="true"
        >
          schedule
        </span>
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-amber-950 dark:text-amber-100">
              {isEn
                ? `Birth-Time Boundary Alert · Confidence ${band.confidenceScore}% (${band.confidenceLevel.toUpperCase()})`
                : `जन्म-समय संधि चेतावनी · स्पष्टता ${band.confidenceScore}%`}
            </span>
            {band.flags.map((flag) => (
              <span
                key={flag.id}
                className="font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/60 text-amber-950 dark:text-amber-100"
              >
                {isEn ? flag.labelEn : flag.labelHi} (~{flag.approxTimeWindowMin}m)
              </span>
            ))}
          </div>
          <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
            {isEn ? band.summaryEn : band.summaryHi}
          </p>
        </div>
      </div>

      {onOpenRectification && (
        <button
          type="button"
          onClick={onOpenRectification}
          className="min-h-[44px] px-3.5 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-amber-950 text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            update
          </span>
          <span>
            {isEn ? 'Verify Birth Time (Rectify)' : 'जन्म-समय शुद्धि जाँचें'}
          </span>
        </button>
      )}
    </aside>
  );
};
