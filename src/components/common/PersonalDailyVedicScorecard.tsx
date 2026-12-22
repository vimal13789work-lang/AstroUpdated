import { PlainMeaning } from './PlainMeaning';
import { plainDayScore } from '../../lib/plainReading';
import React, { useMemo, useState } from 'react';
import { Activity, ArrowRight, Briefcase, Coins, HeartPulse, Sparkles, X } from 'lucide-react';
import { PanchangData } from '../../lib/vedicPanchang';
import { KundaliData, KundaliPlanetPosition } from '../../lib/vedicKundali';
import { VimshottariResult } from '../../lib/vimshottariDasha';
import { AppLanguageMode } from '../../lib/i18n';
import { WorkspaceTabId } from '../../types/navigation';
import { Card } from '../ui';
import { cn } from '../../lib/utils';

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
    else if (chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11)
      headlineHi = 'कर्म व लाभ भाव — उपलब्धियों का दिन';
    else if (isAshtamaOrKantaka) headlineHi = 'अष्टम/चतुर्थ चन्द्र — धैर्य व संयम';
    else headlineHi = 'संतुलित गोचर व स्थिर प्रगति';

    let headlineEn = '';
    if (chandraHouseFromNatal === 1) headlineEn = 'Moon in 1st House: Renewed Focus';
    else if (chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11)
      headlineEn = 'Moon in 10th/11th: Career & Gains';
    else if (isAshtamaOrKantaka) headlineEn = 'Lunar Transit: Practice Patience';
    else headlineEn = 'Balanced Daily Alignment';

    const plain = plainDayScore({
      overall: overallScore,
      parts: [
        { id: 'manobal', score: manobalScore },
        { id: 'karmabal', score: karmabalScore },
        { id: 'arthabal', score: arthabalScore },
        { id: 'arogyabal', score: arogyaScore },
      ],
    });

    const pillars = [
      {
        id: 'manobal',
        labelHi: 'मनोबल',
        labelEn: 'Mental',
        score: manobalScore,
        Icon: Sparkles,
        barGradient: 'from-violet-500 to-indigo-500',
        tileAccent: 'border-indigo-200/90 dark:border-indigo-500/30 bg-indigo-50/75 dark:bg-indigo-950/35',
        iconColor: 'text-indigo-600 dark:text-indigo-300',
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
        Icon: Briefcase,
        barGradient: 'from-sky-500 to-cyan-500',
        tileAccent: 'border-sky-200/90 dark:border-sky-500/30 bg-sky-50/75 dark:bg-sky-950/35',
        iconColor: 'text-sky-600 dark:text-sky-300',
        reasonHi: `${activeMahaLordHi} महादशा${chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11 ? ' एवं दशम/एकादश चन्द्र' : ''} कार्यक्षेत्र में ठोस पहल व अनुशासन देती है।`,
        reasonEn: `${activeMahaLordEn} Mahadasha${chandraHouseFromNatal === 10 || chandraHouseFromNatal === 11 ? ' plus 10th/11th Moon' : ''} strengthens workplace focus and follow-through.`,
      },
      {
        id: 'arthabal',
        labelHi: 'अर्थबल',
        labelEn: 'Finance',
        score: arthabalScore,
        Icon: Coins,
        barGradient: 'from-emerald-500 to-teal-500',
        tileAccent: 'border-emerald-200/90 dark:border-emerald-500/30 bg-emerald-50/75 dark:bg-emerald-950/35',
        iconColor: 'text-emerald-600 dark:text-emerald-300',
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
        Icon: HeartPulse,
        barGradient: 'from-rose-500 to-orange-500',
        tileAccent: 'border-rose-200/90 dark:border-rose-500/30 bg-rose-50/75 dark:bg-rose-950/35',
        iconColor: 'text-rose-600 dark:text-rose-300',
        reasonHi:
          chandraHouseFromNatal === 6 || chandraHouseFromNatal === 8
            ? `चन्द्र गोचर (${chandraHouseFromNatal}वाँ भाव) के कारण पर्याप्त जल, हल्का भोजन और विश्राम प्राथमिकता रखें।`
            : `शारीरिक स्फूर्ति अनुकूल है — प्राणायाम व नियमित दिनचर्या से ऊर्जा स्थिर रहेगी।`,
        reasonEn:
          chandraHouseFromNatal === 6 || chandraHouseFromNatal === 8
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
      plain,
    };
  }, [panchang, kundali, dasha]);

  const activePillar = scorecardData.pillars.find((p) => p.id === selectedPillarId) ?? null;

  return (
    <Card tone="saffron" className="w-full h-full p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start sm:items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
            <Activity className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-headline font-bold text-sm text-foreground whitespace-nowrap">
                {isEn ? 'Daily Vedic Scorecard' : 'वैदिक स्कोरकार्ड'}
              </h3>
              <span className="text-xs font-bold text-orange-700 dark:text-amber-300 whitespace-nowrap">
                · {scorecardData.natalRashiNameHi}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium truncate">
              {isEn ? scorecardData.headlineEn : scorecardData.headlineHi}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="font-mono text-xl font-extrabold tabular-nums leading-none text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300">
              {scorecardData.overallScore}%
            </div>
            <div className="text-[10px] font-semibold text-muted-foreground mt-0.5">
              {isEn ? 'Harmony' : 'संतुलन'}
            </div>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('kundali')}
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline text-xs whitespace-nowrap"
            >
              <span>{isEn ? 'Details' : 'विवरण'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {scorecardData.pillars.map((p) => {
          const isSelected = selectedPillarId === p.id;
          const Icon = p.Icon;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedPillarId((prev) => (prev === p.id ? null : p.id))}
              title={isEn ? 'Tap for Jyotish insight' : 'ज्योतिषीय कारण देखने हेतु टैप करें'}
              className={cn(
                'min-h-[66px] px-2.5 py-2 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 hover:-translate-y-0.5',
                p.tileAccent,
                isSelected && 'ring-2 ring-orange-500 dark:ring-amber-400 shadow-sm'
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <Icon className={cn('h-3.5 w-3.5 shrink-0', p.iconColor)} />
                <span className="font-mono text-xs font-extrabold tabular-nums text-foreground">
                  {p.score}%
                </span>
              </div>
              <div className="text-[11px] font-bold text-foreground truncate">
                {isEn ? p.labelEn : p.labelHi}
              </div>
              <div className="w-full h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                <div
                  className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-300', p.barGradient)}
                  style={{ width: `${p.score}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <PlainMeaning reading={scorecardData.plain} />

      {activePillar && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-orange-300/70 dark:border-amber-500/35 bg-card px-3 py-2.5 text-xs text-foreground leading-relaxed astropi-fade-in">
          <div className="min-w-0">
            <span className="font-bold text-orange-700 dark:text-amber-300">
              {isEn ? activePillar.labelEn : activePillar.labelHi}:{' '}
            </span>
            <span>{isEn ? activePillar.reasonEn : activePillar.reasonHi}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPillarId(null)}
            aria-label={isEn ? 'Dismiss detail' : 'विवरण बंद करें'}
            className="shrink-0 text-muted-foreground hover:text-foreground p-0.5 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </Card>
  );
};
