import React from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3AntardashaPercentageBarsProps {
  mahadashaName: string;
  antardashas: { planetNameHi: string; planetNameEn: string; percentage: number; yearsLeft: string }[];
  languageMode: AppLanguageMode;
}

export const D3AntardashaPercentageBars: React.FC<D3AntardashaPercentageBarsProps> = ({
  mahadashaName,
  antardashas,
  languageMode,
}) => {
  const isEn = languageMode === 'en';

  const defaultAntars = antardashas.length
    ? antardashas
    : [
        { planetNameHi: 'सूर्य (Sun)', planetNameEn: 'Sun', percentage: 25, yearsLeft: '1.2 Years' },
        { planetNameHi: 'चन्द्र (Moon)', planetNameEn: 'Moon', percentage: 40, yearsLeft: '2.1 Years' },
        { planetNameHi: 'मंगल (Mars)', planetNameEn: 'Mars', percentage: 15, yearsLeft: '0.8 Years' },
        { planetNameHi: 'राहु (Rahu)', planetNameEn: 'Rahu', percentage: 20, yearsLeft: '1.0 Years' },
      ];

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, `${mahadashaName} महादशा के अंतर्गत अंतर्दशा प्रतिशत बार`, `Antardasha Percentage Breakdown (${mahadashaName})`)}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'प्रत्येक अंतर्दशा का शेष समयावधि प्रतिशत व काल', 'Remaining time percentage for each planetary influence')}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {defaultAntars.map((ant, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? ant.planetNameEn : ant.planetNameHi}
              </span>
              <span className="font-mono text-amber-600 dark:text-amber-400">
                {ant.percentage}% ({ant.yearsLeft})
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                style={{ width: `${ant.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
