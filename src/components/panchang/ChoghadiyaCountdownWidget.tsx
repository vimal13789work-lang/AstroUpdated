import React, { useEffect, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ChoghadiyaCountdownWidgetProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
}

export const ChoghadiyaCountdownWidget: React.FC<ChoghadiyaCountdownWidgetProps> = ({
  panchang,
  nowMinutes,
  languageMode,
}) => {
  const isEn = languageMode === 'en';

  const allChogs = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
  const currentChog = allChogs.find(
    (c) => nowMinutes >= c.startMinutes && nowMinutes < c.endMinutes
  ) ?? allChogs[0];

  const remainingMins = currentChog ? Math.max(0, currentChog.endMinutes - nowMinutes) : 0;
  const totalSpan = currentChog ? currentChog.endMinutes - currentChog.startMinutes : 90;
  const progressPct = currentChog ? Math.min(100, Math.max(0, ((nowMinutes - currentChog.startMinutes) / totalSpan) * 100)) : 50;

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">timer</span>
          </span>
          <div>
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'सक्रिय चौघड़िया लाइव टाइमर', 'Active Choghadiya Live Timer')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'वर्तमान चौघड़िया काल की समाप्ति का समय', 'Remaining time in current choghadiya period')}
            </p>
          </div>
        </div>
        <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          {remainingMins} min left
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-light-on-surface dark:text-dark-on-surface">{currentChog?.nameHi} ({currentChog?.qualityLabelHi})</span>
          <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">{Math.round(progressPct)}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
