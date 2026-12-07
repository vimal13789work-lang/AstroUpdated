import React, { useMemo, useState } from 'react';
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
  const [selectedPillarId, setSelectedPillarId] = useState<string | null>(null);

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
    const activeMahaLordHi = dasha.activeMahadasha.planet.nameHi;
    const activeMahaLordEn = activeMahaLord.charAt(0).toUpperCase() + activeMahaLord.slice(1);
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
      {
        id: 'manobal',
        labelHi: 'मनोबल',
        labelEn: 'Mental',
        score: manobalScore,
        reasonHi: isBeneficChandraHouse
          ? `जन्म राशि से ${chandraHouseFromNatal}वाँ चन्द्र${panchang.isShuklaPaksha ? ' व शुक्ल पक्ष' : ''} मानसिक स्पष्टता और आत्मविश्वास बढ़ा रहा है।`
          : isAshtamaOrKantaka
            ? `जन्म राशि से ${chandraHouseFromNatal}वाँ चन्द्र गोचर है — शांत निर्णय लें और अनावश्यक तनाव से बचें।`
            : `जन्म राशि से ${chandraHouseFromNatal}वाँ चन्द्र — दैनिक कार्यों में संतुलित और सहज मनोस्थिति।`,
        reasonEn: isBeneficChandraHouse
          ? `Moon transiting house ${chandraHouseFromNatal} from natal Moon supports emotional clarity and confidence.`
          : isAshtamaOrKantaka
            ? `Moon in house ${chandraHouseFromNatal} from natal Moon — pace decisions calmly and avoid overthinking.`
            : `Moon in house ${chandraHouseFromNatal} brings steady emotional balance through the day.`,
      },
      {
        id: 'karmabal',
        labelHi: 'कर्मबल',
        labelEn: 'Career',
        score: karmabalScore,
        reasonHi: `${activeMahaLordHi} महादशा${chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11 ? ' एवं दशम/एकादश चन्द्र' : ''} कार्यक्षेत्र में ठोस पहल व अनुशासन देती है।`,
        reasonEn: `${activeMahaLordEn} Mahadasha${chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11 ? ' plus 10th/11th Moon' : ''} strengthens workplace focus and follow-through.`,
      },
      {
        id: 'arthabal',
        labelHi: 'अर्थबल',
        labelEn: 'Finance',
        score: arthabalScore,
        reasonHi: [2, 5, 9, 11].includes(chandraHouseFromNatal)
          ? `चन्द्रमा का ${chandraHouseFromNatal}वाँ धन/लाभ भाव गोचर लेन-देन व वित्तीय योजनाओं के लिए अनुकूल है।`
          : `${activeMahaLordHi} दशा के अंतर्गत आज बड़े निवेश के बजाय नियमित बजट संतुलन बेहतर रहेगा।`,
        reasonEn: [2, 5, 9, 11].includes(chandraHouseFromNatal)
          ? `Moon in house ${chandraHouseFromNatal} favors financial planning, savings, and steady gains.`
          : `Under ${activeMahaLordEn} Mahadasha, steady budgeting works better than speculative risks today.`,
      },
      {
        id: 'arogyabal',
        labelHi: 'आरोग्य',
        labelEn: 'Vitality',
        score: arogyaScore,
        reasonHi: chandraHouseFromNatal === 6 || chandraHouseFromNatal === 8
          ? `चन्द्र गोचर (${chandraHouseFromNatal}वाँ भाव) के कारण पर्याप्त जल, हल्का भोजन और विश्राम प्राथमिकता रखें।`
          : `शारीरिक स्फूर्ति अनुकूल है — प्राणायाम व नियमित दिनचर्या से ऊर्जा स्थिर रहेगी।`,
        reasonEn: chandraHouseFromNatal === 6 || chandraHouseFromNatal === 8
          ? `With Moon in house ${chandraHouseFromNatal}, prioritize hydration, light meals, and proper rest.`
          : `Physical vitality stays supportive — breathwork and steady pacing maintain energy.`,
      },
    ];

    return {
      overallScore,
      headlineHi,
      headlineEn,
      natalRashiNameHi: kundali.avakahada.janmaRashiHi,
      pillars,
    };
  }, [panchang, kundali, dasha]);

  const activePillar = scorecardData.pillars.find((p) => p.id === selectedPillarId) ?? null;

  const getScoreBarClass = (score: number) => {
    if (score >= 82) return 'bg-emerald-500 dark:bg-emerald-400';
    if (score >= 70) return 'bg-amber-500 dark:bg-amber-400';
    return 'bg-rose-500 dark:bg-rose-400';
  };

  return (
    <article className="w-full h-full rounded-2xl border border-amber-300/70 dark:border-amber-800/60 bg-gradient-to-r from-amber-50/80 via-white to-orange-50/50 dark:from-amber-950/30 dark:via-dark-surface-container-low dark:to-orange-950/20 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between gap-2.5 relative overflow-hidden">
      {/* Top Row: Title, Headline, Overall Score & Link */}
      <div className="flex items-start sm:items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
            <span className="material-symbols-outlined text-[18px]">vital_signs</span>
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-headline font-bold text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                {isEn ? 'Daily Vedic Scorecard' : 'वैदिक स्कोरकार्ड'}
              </h3>
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
                · {scorecardData.natalRashiNameHi}
              </span>
            </div>
            <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80 font-medium truncate">
              · {isEn ? scorecardData.headlineEn : scorecardData.headlineHi}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-amber-900/70 dark:text-amber-300/70">
              {isEn ? 'Harmony' : 'संतुलन'}
            </span>
            <span className="font-mono text-base font-black tabular-nums text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-300 dark:to-orange-300">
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
      </div>

      {/* Bottom Row: Interactive 4 Pillars with Color-Coded Progress Bars */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {scorecardData.pillars.map((p) => {
          const isSelected = selectedPillarId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedPillarId((prev) => (prev === p.id ? null : p.id))}
              title={isEn ? 'Tap for Jyotish insight' : 'ज्योतिषीय कारण देखने हेतु टैप करें'}
              className={`min-h-[48px] px-2.5 py-2 sm:px-2 sm:py-1.5 rounded-lg border text-center shadow-2xs transition-colors flex flex-col items-center justify-center gap-1 ${
                isSelected
                  ? 'bg-amber-100/90 dark:bg-amber-950/60 border-amber-500 dark:border-amber-500'
                  : 'bg-white/90 dark:bg-dark-surface-container border-amber-200/60 dark:border-amber-800/50 hover:border-amber-400 dark:hover:border-amber-600'
              }`}
            >
              <div className="text-[11px] sm:text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant truncate w-full">
                {isEn ? p.labelEn : p.labelHi}
              </div>
              <div className="font-mono text-xs font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {p.score}%
              </div>
              <div className="w-full h-1 rounded-full bg-amber-200/55 dark:bg-amber-950/70 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${getScoreBarClass(p.score)}`}
                  style={{ width: `${p.score}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {activePillar && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-amber-300/70 dark:border-amber-800/60 bg-white/85 dark:bg-dark-surface-container px-2.5 py-2 text-[11px] text-light-on-surface dark:text-dark-on-surface leading-relaxed">
          <div className="min-w-0">
            <span className="font-semibold text-amber-800 dark:text-amber-300">
              {isEn ? activePillar.labelEn : activePillar.labelHi}:{' '}
            </span>
            <span>{isEn ? activePillar.reasonEn : activePillar.reasonHi}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPillarId(null)}
            aria-label={isEn ? 'Dismiss detail' : 'विवरण बंद करें'}
            className="shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
          >
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        </div>
      )}
    </article>
  );
};
