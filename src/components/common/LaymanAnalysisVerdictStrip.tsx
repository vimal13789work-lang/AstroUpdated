import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import type { LaymanVerdictBundle } from '../../lib/lalKitabDeepEngine';
import { formatDigits } from '../../lib/numeralUtils';
import { isHidden } from '../../data/unverifiedFeatures';
import { SmallResultPill } from './SmallResultPill';

interface LaymanAnalysisVerdictStripProps {
  bundle: LaymanVerdictBundle;
  compact?: boolean;
  showCopyButton?: boolean;
  onOpenLalKitabStudio?: () => void;
}

/**
 * Reusable Swarna Patra archival card rendering:
 * - General Life Narration (Layman Plain Words)
 * - Good / Beneficial Effects
 * - Bad / Watch-Outs
 * - Practical Layman Remedy
 * - Lal Kitab Analysis & Household Upaay
 * - Optional Precaution + Good-vs-WatchOut balance bar
 */
export const LaymanAnalysisVerdictStrip: React.FC<LaymanAnalysisVerdictStripProps> = ({
  bundle,
  compact = false,
  showCopyButton = true,
  onOpenLalKitabStudio,
}) => {
  const { languageMode, numeralStyle, narrationStyle } = useAppSettings();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [showDeepImpact, setShowDeepImpact] = useState(false);

  const dayToDayImpact = isEn
    ? bundle.dayToDayLifeImpactEn ||
      `${bundle.goodEn} In daily routine, this vibration directly steers morning focus, workplace communication, and financial choices. ${
        bundle.tone === 'good'
          ? 'Consistent timing multiplies positive outcomes.'
          : bundle.tone === 'caution'
            ? 'Pause before hasty commitments and review documents twice.'
            : 'Pacing effort with mindful breath keeps energy grounded.'
      }`
    : bundle.dayToDayLifeImpactHi ||
      `${bundle.goodHi} दैनिक दिनचर्या में यह ऊर्जा आपके सुबह के संकल्प, कार्यस्थल पर बातचीत और वित्तीय लेन-देन में सीधे प्रभाव डालती है। ${
        bundle.tone === 'good'
          ? 'सकारात्मक सोच और समय-पालन से परिणाम दोगुने होते हैं।'
          : bundle.tone === 'caution'
            ? 'निर्णय लेते समय जल्दबाज़ी न करें और हर दस्तावेज ध्यान से पढ़ें।'
            : 'दिनभर में नियमित छोटे विराम लेकर काम करने से ऊर्जा संतुलित रहती है।'
      }`;

  const deficiencyRisks = isEn
    ? bundle.deficiencyRisksEn ||
      `If this specific area is weak or afflicted: ${bundle.badEn} Unprovoked anxiety, money circulation bottlenecks, imposter syndrome, communication misunderstandings with peers/family, and restless sleep patterns can surface.`
    : bundle.deficiencyRisksHi ||
      `यदि यह क्षेत्र निर्बल या पीड़ित हो तो: ${bundle.badHi} अकारण मानसिक बेचैनी, कार्य में टालमटोल, धन का अनावश्यक अपव्यय, निर्णय में संशय और संबंधों में व्यर्थ तनाव उत्पन्न हो सकता है।`;

  const improvementPlan = isEn
    ? bundle.improvementPlanEn ||
      `1. Action Habit: ${bundle.laymanRemedyEn} ${bundle.lalKitabRemedyEn ? `2. Lal Kitab Household Key: ${bundle.lalKitabRemedyEn} 3.` : '2.'} Grounding Routine: Take two 5-minute conscious breath pauses daily and steer away from draining debates.`
    : bundle.improvementPlanHi ||
      `१. व्यावहारिक दिनचर्या: ${bundle.laymanRemedyHi} ${bundle.lalKitabRemedyHi ? `२. लाल किताब घरेलू युक्ति: ${bundle.lalKitabRemedyHi} ३.` : '२.'} आंतरिक संतुलन: दिन में दो बार ५ मिनट मौन प्राणायाम करें और वाणी में सत्य व सौम्यता रखें।`;

  const toneLabel =
    bundle.tone === 'good'
      ? isEn
        ? 'Supportive (Nek)'
        : 'शुभ / नेक प्रभाव'
      : bundle.tone === 'caution'
        ? isEn
          ? 'Needs Remedy & Care'
          : 'सावधानी व उपाय आवश्यक'
        : isEn
          ? 'Balanced / Mixed'
          : 'संतुलित / मिश्रित';

  const toneTextClass =
    bundle.tone === 'good'
      ? 'text-emerald-800 dark:text-emerald-300'
      : bundle.tone === 'caution'
        ? 'text-rose-800 dark:text-rose-300'
        : 'text-amber-800 dark:text-amber-300';

  const barFillClass =
    bundle.tone === 'good'
      ? 'bg-emerald-700 dark:bg-emerald-400'
      : bundle.tone === 'caution'
        ? 'bg-rose-700 dark:bg-rose-400'
        : 'bg-amber-600 dark:bg-amber-400';

  const handleCopy = async () => {
    const lines = [
      isEn ? bundle.titleEn : bundle.titleHi,
      '',
      `${isEn ? 'Life Narration' : 'सामान्य जीवन व्याख्या'}: ${isEn ? bundle.lifeStoryEn : bundle.lifeStoryHi}`,
      `${isEn ? 'Good / Benefit' : 'शुभ / अच्छा पक्ष'}: ${isEn ? bundle.goodEn : bundle.goodHi}`,
      `${isEn ? 'Watch-Out / Bad' : 'सावधानी / चुनौती'}: ${isEn ? bundle.badEn : bundle.badHi}`,
      `${isEn ? 'Simple Everyday Remedy' : 'सरल व्यावहारिक उपाय'}: ${isEn ? bundle.laymanRemedyEn : bundle.laymanRemedyHi}`,
      ...(bundle.lalKitabRemedyHi
        ? [
            `${isEn ? 'Lal Kitab Analysis' : 'लाल किताब विश्लेषण'}: ${isEn ? bundle.lalKitabAnalysisEn : bundle.lalKitabAnalysisHi}`,
            `${isEn ? 'Lal Kitab Remedy' : 'लाल किताब उपाय'}: ${isEn ? bundle.lalKitabRemedyEn : bundle.lalKitabRemedyHi}`,
          ]
        : []),
    ].filter((l) => !/: $/.test(l));
    if (bundle.precautionEn || bundle.precautionHi) {
      lines.push(
        `${isEn ? 'Precaution' : 'विशेष सावधानी'}: ${isEn ? bundle.precautionEn : bundle.precautionHi}`
      );
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast(
        isEn ? 'Layman & Lal Kitab guide copied' : 'सरल व्याख्या व लाल किताब उपाय कॉपी हुए',
        { tone: 'success' }
      );
    } catch {
      showToast(isEn ? 'Clipboard unavailable' : 'क्लिपबोर्ड उपलब्ध नहीं है', {
        tone: 'warning',
      });
    }
  };

  return (
    <article className="rounded-2xl border border-light-outline-variant/85 dark:border-dark-outline-variant/85 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
      {/* Header + Balance Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <div className="min-w-0 flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className={`font-bold ${toneTextClass}`}>
              {bundle.tone === 'good' ? '●' : bundle.tone === 'caution' ? '▲' : '◆'} {toneLabel}
            </span>
            {(bundle.subtitleEn || bundle.subtitleHi) && (
              <>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                  {isEn ? bundle.subtitleEn : bundle.subtitleHi}
                </span>
              </>
            )}
          </div>
          <h3 className="font-headline text-title-sm sm:text-title-md font-extrabold text-light-on-surface dark:text-dark-on-surface leading-snug">
            {isEn ? bundle.titleEn : bundle.titleHi}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {bundle.calculationFormula && (
          <SmallResultPill
            percentage={bundle.goodPct ?? 0}
            tone={bundle.tone}
            calculationReasonHi={bundle.calculationReasonHi}
            calculationReasonEn={bundle.calculationReasonEn}
            calculationFormula={bundle.calculationFormula}
            contextTitleHi={bundle.titleHi}
            contextTitleEn={bundle.titleEn}
          />
          )}

          {showCopyButton && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              title={isEn ? 'Copy Layman & Lal Kitab summary' : 'व्याख्या व उपाय कॉपी करें'}
              className="px-2.5 py-1.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container text-[11px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-on-surface dark:hover:text-dark-on-surface inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                content_copy
              </span>
              <span className="hidden sm:inline">{isEn ? 'Copy' : 'कॉपी'}</span>
            </button>
          )}
        </div>
      </div>

      {/* General Life Narration Paragraph */}
      <p className="text-xs sm:text-[13px] text-light-on-surface dark:text-dark-on-surface leading-relaxed">
        <span className="font-bold text-light-primary dark:text-dark-primary">
          {narrationStyle === 'layman'
            ? isEn
              ? 'In Simple Everyday Life: '
              : 'सामान्य जीवन में इसका अर्थ: '
            : isEn
              ? 'Life Synthesis: '
              : 'जीवन सार: '}
        </span>
        {isEn ? bundle.lifeStoryEn : bundle.lifeStoryHi}
      </p>

      {/* 4-Pillar Grid: Good · Bad/Watch-Out · Layman Everyday Remedy · Lal Kitab Analysis & Upaay */}
      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-4'} gap-3 text-xs`}>
        {(isEn ? bundle.goodEn : bundle.goodHi) && (
        <div className="rounded-xl border border-emerald-200/90 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/90 to-teal-50/70 dark:from-emerald-950/40 dark:to-teal-950/30 p-3 flex flex-col gap-1.5">
          <span className="font-bold text-emerald-700 dark:text-emerald-300">
            ● {isEn ? 'Good / What Helps You' : 'शुभ / अच्छा प्रभाव'}
          </span>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? bundle.goodEn : bundle.goodHi}
          </p>
        </div>
        )}

        {(isEn ? bundle.badEn : bundle.badHi) && (
        <div className="rounded-xl border border-rose-200/90 dark:border-rose-800/60 bg-gradient-to-br from-rose-50/90 to-pink-50/70 dark:from-rose-950/40 dark:to-pink-950/30 p-3 flex flex-col gap-1.5">
          <span className="font-bold text-rose-700 dark:text-rose-300">
            ▲ {isEn ? 'Bad / Watch-Out' : 'कमजोर / सावधानी पक्ष'}
          </span>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? bundle.badEn : bundle.badHi}
          </p>
        </div>
        )}

        {(isEn ? bundle.laymanRemedyEn : bundle.laymanRemedyHi) && (
        <div className="rounded-xl border border-indigo-200/90 dark:border-indigo-800/60 bg-gradient-to-br from-indigo-50/90 to-sky-50/70 dark:from-indigo-950/40 dark:to-sky-950/30 p-3 flex flex-col gap-1.5">
          <span className="font-bold text-indigo-700 dark:text-indigo-300">
            ✦ {isEn ? 'Simple Layman Remedy' : 'सरल व्यावहारिक उपाय'}
          </span>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? bundle.laymanRemedyEn : bundle.laymanRemedyHi}
          </p>
        </div>
        )}

        {bundle.lalKitabRemedyHi && (
        <div className="rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/95 to-orange-50/75 dark:from-amber-950/40 dark:to-orange-950/30 p-3 flex flex-col gap-1.5">
          <span className="font-bold text-amber-800 dark:text-amber-300">
            ❖ {isEn ? 'Lal Kitab Analysis & Upaay' : 'लाल किताब विश्लेषण व उपाय'}
          </span>
          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            {isEn ? bundle.lalKitabAnalysisEn : bundle.lalKitabAnalysisHi}
          </p>
          <p className="text-light-on-surface dark:text-dark-on-surface font-medium leading-relaxed">
            {isEn ? bundle.lalKitabRemedyEn : bundle.lalKitabRemedyHi}
          </p>
        </div>
        )}
      </div>

      {/* Deep Life Impact & Deficiency Diagnostics Toggle Button */}
      {!isHidden('daily-guide') && (
      <button
        type="button"
        onClick={() => setShowDeepImpact((prev: boolean) => !prev)}
        className="w-full flex items-center justify-between p-2.5 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:bg-light-surface-container-high/50 dark:hover:bg-dark-surface-container-high/50 text-left transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
            troubleshoot
          </span>
          <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Deep Diagnostics: Day-to-Day Life Impact · Deficiency Risks & Action Plan'
              : 'गहन निदान: दैनिक जीवन प्रभाव · निर्बल होने पर संकट व सुधार कार्ययोजना'}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-medium text-light-primary dark:text-dark-primary">
          <span>{showDeepImpact ? (isEn ? 'Hide' : 'संक्षेप करें') : (isEn ? 'View Analysis' : 'विस्तार देखें')}</span>
          <span
            className="material-symbols-outlined text-[18px] transition-transform duration-200 motion-reduce:transition-none"
            style={{ transform: showDeepImpact ? 'rotate(180deg)' : 'none' }}
            aria-hidden="true"
          >
            expand_more
          </span>
        </div>
      </button>
      )}

      {/* Deep Impact & Risk Diagnostics Panel */}
      {showDeepImpact && (
        <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 flex flex-col gap-3 text-xs animate-in fade-in duration-150">
          {/* Day-to-Day Impact */}
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2.5">
            <div className="flex items-center gap-1.5 font-bold text-light-primary dark:text-dark-primary">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">calendar_today</span>
              <span>{isEn ? 'Day-to-Day Life Impact (Daily Routine & Work)' : 'दैनिक जीवन में वास्तविक प्रभाव (दिनचर्या व कार्यक्षेत्र)'}</span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pl-5">
              {dayToDayImpact}
            </p>
          </div>

          {/* Deficiency Risks */}
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2.5">
            <div className="flex items-center gap-1.5 font-bold text-rose-800 dark:text-rose-300">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">warning</span>
              <span>{isEn ? 'Problems if this area is weak / afflicted (Deficiency Risks)' : 'यदि यह क्षेत्र निर्बल हो तो क्या संकट या परेशानियाँ आती हैं?'}</span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pl-5">
              {deficiencyRisks}
            </p>
          </div>

          {/* Actionable Improvement Plan */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">build_circle</span>
              <span>{isEn ? 'Action Plan: What should be done to improve this?' : 'सुधार व सशक्तिकरण हेतु क्या करें?'}</span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pl-5">
              {improvementPlan}
            </p>
          </div>
        </div>
      )}

      {/* Optional Precaution Footer + Studio Link */}
      {(bundle.precautionEn || bundle.precautionHi || onOpenLalKitabStudio) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px]">
          {(bundle.precautionEn || bundle.precautionHi) ? (
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lal Kitab Precaution:' : 'लाल किताब सावधानी:'}
              </strong>{' '}
              {isEn ? bundle.precautionEn : bundle.precautionHi}
            </p>
          ) : (
            <span />
          )}
          {onOpenLalKitabStudio && (
            <button
              type="button"
              onClick={onOpenLalKitabStudio}
              className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Open Full Lal Kitab Studio →' : 'संपूर्ण लाल किताब स्टूडियो खोलें →'}
            </button>
          )}
        </div>
      )}
    </article>
  );
};
