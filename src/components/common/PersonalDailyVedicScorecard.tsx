import React, { useMemo } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { KundaliData, KundaliPlanetPosition } from '../../lib/vedicKundali';
import { VimshottariResult } from '../../lib/vimshottariDasha';
import { AppLanguageMode } from '../../lib/i18n';
import { WorkspaceTabId } from '../../types/navigation';

interface PersonalDailyVedicScorecardProps {
  panchang: PanchangData;
  kundali: KundaliData;
  dasha: VimshottariResult;
  languageMode: AppLanguageMode;
  onNavigate?: (tab: WorkspaceTabId) => void;
  onOpenProfile?: () => void;
}

export const PersonalDailyVedicScorecard: React.FC<PersonalDailyVedicScorecardProps> = ({
  panchang,
  kundali,
  dasha,
  languageMode,
  onNavigate,
}) => {
  const isEn = languageMode === 'en';

  const scorecardData = useMemo(() => {
    const natalMoon = kundali.planets.find((p: KundaliPlanetPosition) => p.key === 'moon');
    const natalRashiIdx = natalMoon?.rashiIndex ?? 0;
    const todayMoonRashiIdx = Math.floor(panchang.moonLongitude / 30) % 12;
    const chandraHouseFromNatal = ((todayMoonRashiIdx - natalRashiIdx + 12) % 12) + 1;

    const isBeneficChandraHouse = [1, 3, 6, 7, 10, 11].includes(chandraHouseFromNatal);
    const isAshtamaOrKantaka = chandraHouseFromNatal === 8 || chandraHouseFromNatal === 4;

    let manobalScore = isBeneficChandraHouse ? 88 : isAshtamaOrKantaka ? 62 : 74;
    if (panchang.isShuklaPaksha) manobalScore += 4;
    manobalScore = Math.min(96, Math.max(50, manobalScore));

    const activeMahaLord = dasha.activeMahadasha.planet.key;
    const isLeadershipDasha = ['sun', 'mars', 'jupiter'].includes(activeMahaLord);
    let karmabalScore = isLeadershipDasha ? 86 : 78;
    if (chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11) karmabalScore += 8;
    karmabalScore = Math.min(95, Math.max(55, karmabalScore));

    let arthabalScore = [2, 5, 9, 11].includes(chandraHouseFromNatal) ? 88 : 72;
    if (activeMahaLord === 'mercury' || activeMahaLord === 'venus' || activeMahaLord === 'jupiter') {
      arthabalScore += 6;
    }
    arthabalScore = Math.min(96, Math.max(52, arthabalScore));

    let arogyaScore = 80;
    if (chandraHouseFromNatal === 6 || chandraHouseFromNatal === 8) {
      arogyaScore = 68;
    } else if (chandraHouseFromNatal === 1 || chandraHouseFromNatal === 3) {
      arogyaScore = 90;
    }
    arogyaScore = Math.min(94, Math.max(58, arogyaScore));

    const overallScore = Math.round(
      manobalScore * 0.3 + karmabalScore * 0.25 + arthabalScore * 0.25 + arogyaScore * 0.2
    );

    let headlineHi = '';
    if (chandraHouseFromNatal === 1) headlineHi = 'जन्मरूढ़ चन्द्र — नई ऊर्जा व आत्म-प्रतिष्ठा';
    else if (chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11) headlineHi = 'कर्म व लाभ भाव — उपलब्धियों का दिन';
    else if (isAshtamaOrKantaka) headlineHi = 'अष्टम/चतुर्थ चन्द्र — धैर्य व संयम';
    else headlineHi = 'संतुलित गोचर व स्थिर प्रगति';

    let headlineEn = '';
    if (chandraHouseFromNatal === 1) headlineEn = 'Moon in 1st House: Renewed Focus';
    else if (chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11) headlineEn = 'Moon in 10th/11th: Career & Gains';
    else if (isAshtamaOrKantaka) headlineEn = 'Lunar Transit: Practice Patience';
    else headlineEn = 'Balanced Daily Alignment';

    const pillars = [
      { id: 'manobal', labelHi: 'मनोबल', labelEn: 'Mental', score: manobalScore },
      { id: 'karmabal', labelHi: 'कर्मबल', labelEn: 'Career', score: karmabalScore },
      { id: 'arthabal', labelHi: 'अर्थबल', labelEn: 'Finance', score: arthabalScore },
      { id: 'arogyabal', labelHi: 'आरोग्य', labelEn: 'Vitality', score: arogyaScore },
    ];

    return {
      overallScore,
      headlineHi,
      headlineEn,
      natalRashiNameHi: kundali.avakahada.janmaRashiHi,
      pillars,
    };
  }, [panchang, kundali, dasha]);

  return (
    <article className="rounded-xl border border-amber-300/70 dark:border-amber-800/60 bg-gradient-to-r from-amber-50/80 via-white to-orange-50/50 dark:from-amber-950/30 dark:via-dark-surface-container-low dark:to-orange-950/20 px-4 py-3 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 relative overflow-hidden">
      {/* Left: Title & Headline */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
          <span className="material-symbols-outlined text-[18px]">vital_signs</span>
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-headline font-bold text-xs md:text-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Daily Vedic Scorecard' : 'वैदिक स्कोरकार्ड'}
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
              {scorecardData.natalRashiNameHi}
            </span>
            <span className="text-xs text-amber-900/80 dark:text-amber-200/80 font-medium truncate hidden sm:inline">
              · {isEn ? scorecardData.headlineEn : scorecardData.headlineHi}
            </span>
          </div>
        </div>
      </div>

      {/* Middle: 4 Pillars Score Badges */}
      <div className="grid grid-cols-4 gap-2 shrink-0">
        {scorecardData.pillars.map((p) => (
          <div key={p.id} className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-dark-surface-container border border-amber-200/60 dark:border-amber-800/50 text-center shadow-2xs">
            <div className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {isEn ? p.labelEn : p.labelHi}
            </div>
            <div className="font-mono text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              {p.score}%
            </div>
          </div>
        ))}
      </div>

      {/* Right: Overall Score & Link */}
      <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-amber-200/50">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase font-bold text-amber-900/70 dark:text-amber-300/70">
            {isEn ? 'Harmony' : 'संतुलन'}
          </span>
          <span className="font-mono text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-orange-600">
            {scorecardData.overallScore}%
          </span>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('kundali')}
            className="font-semibold text-light-primary dark:text-dark-primary hover:underline text-xs whitespace-nowrap"
          >
            {isEn ? 'Details →' : 'विवरण →'}
          </button>
        )}
      </div>
    </article>
  );
};
