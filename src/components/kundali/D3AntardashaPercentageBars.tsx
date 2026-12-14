import React, { useMemo } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';

interface D3AntardashaPercentageBarsProps {
  mahadashaName?: string;
  antardashas?: { planetNameHi: string; planetNameEn: string; percentage: number; yearsLeft: string }[];
  languageMode: AppLanguageMode;
}

export const D3AntardashaPercentageBars: React.FC<D3AntardashaPercentageBarsProps> = ({
  mahadashaName: passedMahaName,
  antardashas: passedAntars,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { dasha } = useUserProfile();

  const activeMaha = dasha.activeMahadasha;
  const currentMahaName =
    passedMahaName ||
    (isEn
      ? activeMaha.planet.key.charAt(0).toUpperCase() + activeMaha.planet.key.slice(1)
      : activeMaha.planet.nameHi);

  const calculatedAntars = useMemo(() => {
    if (passedAntars && passedAntars.length > 0) return passedAntars;
    const now = new Date().getTime();
    const mahaDuration = Math.max(1, activeMaha.durationYears);

    return activeMaha.antardashas.map((ant) => {
      const startMs = new Date(ant.startDate).getTime();
      const endMs = new Date(ant.endDate).getTime();
      const totalSpan = Math.max(1, endMs - startMs);
      const isPast = now >= endMs;
      const isCurrent = now >= startMs && now < endMs;
      const antYears = (endMs - startMs) / (365.25 * 86400000);

      let pct = 0;
      if (isPast) pct = 100;
      else if (isCurrent) pct = Math.round(((now - startMs) / totalSpan) * 100);
      else pct = 0;

      const proportionOfMaha = Math.round((antYears / mahaDuration) * 100);
      const yearsLeft = isCurrent
        ? `${Math.max(0.1, (endMs - now) / (365.25 * 86400000)).toFixed(1)} ${isEn ? 'Years left' : 'वर्ष शेष'}`
        : `${antYears.toFixed(1)} ${isEn ? 'Years' : 'वर्ष'}`;

      const enName = ant.planet.key.charAt(0).toUpperCase() + ant.planet.key.slice(1);
      return {
        planetNameHi: `${ant.planet.nameHi} (${proportionOfMaha}% महादशा अंश)`,
        planetNameEn: `${enName} (${proportionOfMaha}% span)`,
        percentage: isCurrent ? pct : isPast ? 100 : proportionOfMaha,
        yearsLeft,
      };
    });
  }, [passedAntars, activeMaha, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, `${currentMahaName} महादशा के अंतर्गत अंतर्दशा प्रतिशत बार`, `Antardasha Percentage Breakdown (${currentMahaName})`)}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'प्रत्येक अंतर्दशा का शेष समयावधि प्रतिशत व काल', 'Remaining time percentage for each planetary influence')}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {calculatedAntars.map((ant, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? ant.planetNameEn : ant.planetNameHi}
              </span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {ant.percentage}% ({ant.yearsLeft})
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${ant.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
