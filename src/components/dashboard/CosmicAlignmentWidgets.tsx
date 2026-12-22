import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { PanchangData, ChandraGocharData } from '../../lib/vedicPanchang';
import { KundaliData } from '../../lib/vedicKundali';
import { AppLanguageMode } from '../../lib/i18n';
import { WorkspaceTabId } from '../../types/navigation';
import {
  buildCosmicAlignmentSummary,
  CosmicAlignmentSummary,
} from '../../lib/cosmicAlignment';

export interface CosmicAlignmentWidgetsProps {
  panchang: PanchangData;
  chandraGochar: ChandraGocharData;
  nowMinutes: number;
  kundali?: KundaliData;
  languageMode: AppLanguageMode;
  onNavigate?: (tab: WorkspaceTabId) => void;
  className?: string;
}

export const CosmicAlignmentWidgets: React.FC<CosmicAlignmentWidgetsProps> = ({
  panchang,
  chandraGochar,
  nowMinutes,
  kundali,
  languageMode,
  onNavigate,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [showMicroPractice, setShowMicroPractice] = useState(false);
  const [showTithiList, setShowTithiList] = useState(false);
  const [copied, setCopied] = useState(false);

  const alignment: CosmicAlignmentSummary = useMemo(
    () => buildCosmicAlignmentSummary(panchang, chandraGochar, nowMinutes, kundali),
    [panchang, chandraGochar, nowMinutes, kundali]
  );

  const { moonFocus, tithiAction, nakshatraRhythm, liveHora } = alignment;

  const handleCopySummary = async () => {
    const text = isEn
      ? `Cosmic Alignment · ${alignment.dateFormattedEn}\n• Today's Focus (${moonFocus.rashiNameEn} Moon): ${moonFocus.actionableTipEn}\n• Mindful Action (${tithiAction.nameEn} · ${tithiAction.tithiGroupEn}): ${tithiAction.mindfulActionEn}\n• Work Cadence (${nakshatraRhythm.nameHi}): ${nakshatraRhythm.workCadenceEn}\n• Active Hora (${liveHora.horaLordEn}): ${liveHora.idealActionEn}`
      : `दैनिक ब्रह्मांडीय संरेखण · ${alignment.dateFormattedHi}\n• आज का मुख्य केंद्र (${moonFocus.rashiNameHi} चन्द्र): ${moonFocus.actionableTipHi}\n• सजग कर्म (${tithiAction.nameHi} · ${tithiAction.tithiGroupHi}): ${tithiAction.mindfulActionHi}\n• नक्षत्र कार्य-प्रवाह (${nakshatraRhythm.nameHi}): ${nakshatraRhythm.workCadenceHi}\n• वर्तमान होरा (${liveHora.horaLordHi}): ${liveHora.idealActionHi}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <section
      aria-label={isEn ? 'Cosmic Alignment Mini-Widgets' : 'दैनिक ब्रह्मांडीय संरेखण मार्गदर्शिका'}
      className={`rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/70 dark:from-indigo-950/35 dark:via-dark-surface-container-low dark:to-sky-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col gap-3 ${className}`}
    >
      {/* Compact Header Row */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-indigo-200/60 dark:border-indigo-900/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-indigo-500/25 shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-indigo-800/85 dark:text-indigo-300">
              <span>{isEn ? 'Cosmic Alignment' : 'ब्रह्मांडीय संरेखण'}</span>
              <span aria-hidden="true" className="text-indigo-400">·</span>
              <span className="font-mono tabular-nums">
                {isEn ? alignment.dateFormattedEn : alignment.dateFormattedHi}
              </span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
              {isEn
                ? "Actionable Guidance for Today's Sky"
                : 'वर्तमान गोचर आधारित त्वरित कार्य-दिशा'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-white/90 dark:bg-dark-surface-container text-[11px] font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {copied ? 'done' : 'content_copy'}
            </span>
            <span>{copied ? (isEn ? 'Copied' : 'कॉपी हुआ') : (isEn ? 'Copy' : 'कॉपी')}</span>
          </button>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
            >
              <span>{isEn ? 'Full Panchang' : 'पंचांग'}</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          )}
        </div>
      </header>

      <PlainMeaning reading={alignment.plain} />

      {/* 4 Colorful Compact Mini-Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {/* Widget 1: Today's Focus (Sky/Blue) */}
        <article className="rounded-xl border border-sky-300/80 dark:border-sky-800/70 bg-gradient-to-br from-sky-500/12 via-white/90 to-cyan-500/10 dark:from-sky-950/55 dark:via-dark-surface-container dark:to-cyan-950/40 p-3 flex flex-col justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-sky-800 dark:text-sky-300">
              <span className="font-bold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-sky-600 dark:text-sky-400" aria-hidden="true">
                  {moonFocus.elementIcon}
                </span>
                <span>{isEn ? "Today's Focus" : 'मुख्य केंद्र'}</span>
              </span>
              <span className="font-mono tabular-nums font-bold shrink-0">
                {moonFocus.symbol} {isEn ? moonFocus.rashiNameEn.split(' ')[0] : moonFocus.rashiNameHi}
              </span>
            </div>

            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {isEn ? moonFocus.headlineEn : moonFocus.headlineHi}
            </h3>

            <p className="text-[11px] text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
              {isEn ? moonFocus.actionableTipEn : moonFocus.actionableTipHi}
            </p>

            {moonFocus.chandrabalaHouse !== undefined && (
              <div className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-sky-200/70 dark:border-sky-800/60 flex items-center justify-between gap-1">
                <span>
                  {isEn ? `Moon H${moonFocus.chandrabalaHouse}` : `चन्द्र भाव ${moonFocus.chandrabalaHouse}`}
                </span>
                <span
                  className={
                    moonFocus.isChandrabalaFavorable
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }
                >
                  {moonFocus.isChandrabalaFavorable
                    ? (isEn ? 'Strong' : 'चन्द्रबल अनुकूल')
                    : (isEn ? 'Gentle' : 'संयमित गति')}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 pt-1.5 border-t border-sky-200/70 dark:border-sky-800/60">
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-sky-900/80 dark:text-sky-200/80">
              <span>{moonFocus.degreesFormatted} · {isEn ? moonFocus.elementEn : moonFocus.elementHi}</span>
              <span>{moonFocus.progressPct}%</span>
            </div>
            <div className="w-full h-1 rounded-full bg-sky-200/70 dark:bg-sky-950 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-500"
                style={{ width: `${Math.max(5, Math.min(100, moonFocus.progressPct))}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowMicroPractice((prev) => !prev)}
              aria-expanded={showMicroPractice}
              className="inline-flex items-center justify-between text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:underline text-left"
            >
              <span>{isEn ? '1-Min Lunar Reset' : '१-मिनट चन्द्र अभ्यास'}</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {showMicroPractice ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showMicroPractice && (
              <div className="p-2 rounded-lg bg-sky-100/70 dark:bg-sky-950/60 text-[11px] leading-snug text-sky-950 dark:text-sky-100 font-medium">
                <p>{isEn ? moonFocus.microPracticeEn : moonFocus.microPracticeHi}</p>
                <p className="mt-1 text-rose-800 dark:text-rose-300">
                  <strong>{isEn ? 'Watch:' : 'सावधानी:'}</strong>{' '}
                  {isEn ? moonFocus.pitfallToAvoidEn : moonFocus.pitfallToAvoidHi}
                </p>
              </div>
            )}
          </div>
        </article>

        {/* Widget 2: Mindful Action (Amber/Gold) */}
        <article className="rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-gradient-to-br from-amber-500/14 via-white/90 to-orange-500/10 dark:from-amber-950/55 dark:via-dark-surface-container dark:to-orange-950/40 p-3 flex flex-col justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-amber-800 dark:text-amber-300">
              <span className="font-bold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                  self_improvement
                </span>
                <span>{isEn ? 'Mindful Action' : 'सजग कर्म'}</span>
              </span>
              <span className="font-mono tabular-nums font-bold shrink-0">
                {isEn ? tithiAction.nameEn : tithiAction.nameHi}
              </span>
            </div>

            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {isEn ? tithiAction.headlineEn : tithiAction.headlineHi}
            </h3>

            <p className="text-[11px] text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
              {isEn ? tithiAction.mindfulActionEn : tithiAction.mindfulActionHi}
            </p>
          </div>

          <div className="flex flex-col gap-1.5 pt-1.5 border-t border-amber-200/70 dark:border-amber-800/60">
            <div className="flex items-center justify-between text-[10px] text-amber-900/80 dark:text-amber-200/80 font-semibold">
              <span>{isEn ? tithiAction.tithiGroupEn.split(' ')[0] : tithiAction.tithiGroupHi}</span>
              {tithiAction.endTimeFormatted && (
                <span className="font-mono tabular-nums">
                  {isEn ? `Ends ${tithiAction.endTimeFormatted}` : `${tithiAction.endTimeFormatted} तक`}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowTithiList((prev) => !prev)}
              aria-expanded={showTithiList}
              className="inline-flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300 hover:underline text-left"
            >
              <span>{isEn ? 'Tithi Do & Avoid' : 'तिथि शुभ व वर्ज्य'}</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {showTithiList ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showTithiList && (
              <div className="p-2 rounded-lg bg-amber-100/70 dark:bg-amber-950/60 text-[11px] leading-snug text-amber-950 dark:text-amber-100 flex flex-col gap-1">
                <div>
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Best:' : 'शुभ:'}
                  </strong>{' '}
                  {(isEn ? tithiAction.recommendedActivitiesEn : tithiAction.recommendedActivitiesHi).join(' · ')}
                </div>
                <div>
                  <strong className="text-rose-800 dark:text-rose-300">
                    {isEn ? 'Avoid:' : 'टालें:'}
                  </strong>{' '}
                  {(isEn ? tithiAction.activitiesToAvoidEn : tithiAction.activitiesToAvoidHi).join(' · ')}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Widget 3: Work Cadence (Emerald/Teal) */}
        <article className="rounded-xl border border-emerald-300/80 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-500/12 via-white/90 to-teal-500/10 dark:from-emerald-950/55 dark:via-dark-surface-container dark:to-teal-950/40 p-3 flex flex-col justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-emerald-800 dark:text-emerald-300">
              <span className="font-bold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{isEn ? 'Work Cadence' : 'नक्षत्र प्रवाह'}</span>
              </span>
              <span className="font-mono tabular-nums font-bold shrink-0">
                {nakshatraRhythm.nameHi} · P{nakshatraRhythm.pada}
              </span>
            </div>

            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {isEn ? nakshatraRhythm.natureEn : nakshatraRhythm.natureHi}
            </h3>

            <p className="text-[11px] text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
              {isEn ? nakshatraRhythm.workCadenceEn : nakshatraRhythm.workCadenceHi}
            </p>
          </div>

          <div className="pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/60 flex flex-col gap-0.5 text-[10px] text-emerald-900/85 dark:text-emerald-200/85">
            <div className="flex items-center justify-between font-semibold">
              <span>{isEn ? 'Lord' : 'स्वामी'}: {nakshatraRhythm.lordHi}</span>
              <span>{nakshatraRhythm.deityHi}</span>
            </div>
            <span className="font-bold text-emerald-800 dark:text-emerald-300 truncate">
              {isEn ? nakshatraRhythm.flowStateEn : nakshatraRhythm.flowStateHi}
            </span>
          </div>
        </article>

        {/* Widget 4: Right-Now Window (Purple/Violet) */}
        <article className="rounded-xl border border-purple-300/80 dark:border-purple-800/70 bg-gradient-to-br from-purple-500/12 via-white/90 to-fuchsia-500/10 dark:from-purple-950/55 dark:via-dark-surface-container dark:to-fuchsia-950/40 p-3 flex flex-col justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-purple-800 dark:text-purple-300">
              <span className="font-bold flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[15px] text-purple-600 dark:text-purple-400" aria-hidden="true">
                  schedule
                </span>
                <span>{isEn ? 'Active Hora' : 'तात्कालिक होरा'}</span>
              </span>
              <span className="font-mono tabular-nums font-bold shrink-0">
                {liveHora.minutesRemaining}m {isEn ? 'left' : 'शेष'}
              </span>
            </div>

            <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {isEn ? liveHora.horaLordEn : liveHora.horaLordHi}
            </h3>

            <p className="text-[11px] text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
              {isEn ? liveHora.idealActionEn : liveHora.idealActionHi}
            </p>
          </div>

          <div className="pt-1.5 border-t border-purple-200/70 dark:border-purple-800/60 flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums text-purple-900/85 dark:text-purple-200/85">
            <span>{liveHora.timeRangeFormatted}</span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('panchang')}
                className="font-sans text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:underline whitespace-nowrap"
              >
                {isEn ? 'All Horas →' : 'सभी होरा →'}
              </button>
            )}
          </div>
        </article>
      </div>
    </section>
  );
};
