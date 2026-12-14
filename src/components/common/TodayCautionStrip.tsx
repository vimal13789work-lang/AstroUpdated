import React from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { useTodayCautions } from '../../hooks/useTodayCautions';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface TodayCautionStripProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export const TodayCautionStrip: React.FC<TodayCautionStripProps> = ({ panchang, languageMode }) => {
  const cautions = useTodayCautions(panchang);
  const isEn = languageMode === 'en';

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-xl px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-3 overflow-x-auto no-scrollbar whitespace-nowrap shadow-2xs overscroll-x-contain"
    >
      <span className="font-bold flex items-center gap-1.5 shrink-0 text-amber-700 dark:text-amber-300">
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">warning</span>
        <span>{pickLang(languageMode, 'आज की सावधानी:', "Today's Caution:")}</span>
      </span>
      {cautions.length > 0 ? (
        cautions.map((c) => (
          <span key={c.key} className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0">
            <span className={`w-2 h-2 rounded-full ${c.variant === 'bad' ? 'bg-rose-600' : 'bg-amber-600'}`} aria-hidden="true" />
            <strong className="font-bold">{c.titleHi}</strong>
            <span className="text-amber-700/80 dark:text-amber-300/80 font-mono tabular-nums">({c.timeRangeHi})</span>
          </span>
        ))
      ) : (
        <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
          {isEn ? '✓ No special malefic hours today · All actions favorable' : '✓ आज कोई विशेष अशुभ काल नहीं · सभी कार्य शुभ'}
        </span>
      )}
    </div>
  );
};
