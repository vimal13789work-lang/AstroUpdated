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
      className={`rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 bg-gradient-to-br from-slate-50/90 via-white to-indigo-50/60 dark:from-dark-surface-container-low dark:via-dark-surface-container-low dark:to-indigo-950/30 p-5 md:p-6 shadow-sm flex flex-col gap-5 ${className}`}
    >
      {/* Clean Header Row with Unboxed Metadata */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100/90 dark:border-indigo-900/60">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-800/80 dark:text-indigo-300/90">
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
              {isEn ? 'Cosmic Alignment' : 'ब्रह्मांडीय संरेखण'}
            </span>
            <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {isEn ? alignment.dateFormattedEn : alignment.dateFormattedHi}
            </span>
            <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
              ·
            </span>
            <span>
              {isEn ? 'Live Transit Signals' : 'सजीव गोचर संकेत'}
            </span>
          </div>

          <h2 className="font-headline text-xl md:text-2xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? "Actionable Guidance for Today's Sky"
              : 'वर्तमान गोचर आधारित त्वरित कार्य-दिशा'}
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-white dark:bg-dark-surface-container text-xs font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copied ? 'done' : 'content_copy'}
            </span>
            <span>{copied ? (isEn ? 'Copied' : 'कॉपी हुआ') : (isEn ? 'Copy Signals' : 'सार कॉपी करें')}</span>
          </button>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('panchang')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
            >
              <span>{isEn ? 'Full Panchang' : 'संपूर्ण पंचांग'}</span>
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          )}
        </div>
      </header>

      {/* 4 Mini-Widgets Bento Grid: Focus (Moon) · Mindful Action (Tithi) · Cadence (Nakshatra) · Window (Hora) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Widget 1: Today's Focus (Based on Moon Sign) */}
        <article className="rounded-xl border border-sky-200/90 dark:border-sky-800/70 bg-white/95 dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3 transition-colors hover:border-sky-300 dark:hover:border-sky-700">
          <div className="flex flex-col gap-2">
            {/* Unboxed Metadata Line */}
            <div className="flex items-center justify-between gap-2 text-xs text-sky-800 dark:text-sky-300">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {moonFocus.elementIcon}
                </span>
                <span>{isEn ? "Today's Focus" : 'आज का मुख्य केंद्र'}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {moonFocus.symbol} {isEn ? moonFocus.rashiNameEn.split(' ')[0] : moonFocus.rashiNameHi} · {moonFocus.degreesFormatted}
              </span>
            </div>

            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-snug text-balance">
              {isEn ? moonFocus.headlineEn : moonFocus.headlineHi}
            </h3>

            <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? moonFocus.actionableTipEn : moonFocus.actionableTipHi}
            </p>

            {/* Personal Natal Resonance Metadata (Unboxed) */}
            {moonFocus.chandrabalaHouse !== undefined && (
              <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-sky-100 dark:border-sky-900/50 flex items-center justify-between gap-2">
                <span>
                  {isEn
                    ? `Natal Moon House ${moonFocus.chandrabalaHouse}`
                    : `जन्म राशि से भाव ${moonFocus.chandrabalaHouse}`}
                </span>
                <span
                  className={`font-semibold ${
                    moonFocus.isChandrabalaFavorable
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {moonFocus.isChandrabalaFavorable
                    ? (isEn ? 'Chandrabala Strong' : 'चन्द्रबल अनुकूल')
                    : (isEn ? 'Gentle Pacing' : 'संयमित गति')}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-sky-100 dark:border-sky-900/50">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{isEn ? moonFocus.elementEn : moonFocus.elementHi}</span>
              <span>{moonFocus.progressPct}%</span>
            </div>
            <div className="w-full h-1 rounded-full bg-sky-100 dark:bg-sky-950 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500"
                style={{ width: `${Math.max(5, Math.min(100, moonFocus.progressPct))}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowMicroPractice((prev) => !prev)}
              aria-expanded={showMicroPractice}
              className="mt-1 inline-flex items-center justify-between text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline text-left"
            >
              <span>{isEn ? '1-Min Lunar Reset' : '१-मिनट चन्द्र अभ्यास'}</span>
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {showMicroPractice ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showMicroPractice && (
              <div className="p-2.5 rounded-lg bg-sky-50/90 dark:bg-sky-950/40 text-[11px] leading-relaxed text-sky-950 dark:text-sky-100 font-medium">
                <p>{isEn ? moonFocus.microPracticeEn : moonFocus.microPracticeHi}</p>
                <p className="mt-1.5 text-rose-800 dark:text-rose-300">
                  <strong>{isEn ? 'Watch:' : 'सावधानी:'}</strong>{' '}
                  {isEn ? moonFocus.pitfallToAvoidEn : moonFocus.pitfallToAvoidHi}
                </p>
              </div>
            )}
          </div>
        </article>

        {/* Widget 2: Mindful Action (Based on Current Tithi) */}
        <article className="rounded-xl border border-amber-200/90 dark:border-amber-800/70 bg-white/95 dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3 transition-colors hover:border-amber-300 dark:hover:border-amber-700">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  self_improvement
                </span>
                <span>{isEn ? 'Mindful Action' : 'सजग कर्म (तिथि)'}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {isEn ? tithiAction.nameEn : tithiAction.nameHi}
              </span>
            </div>

            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-snug text-balance">
              {isEn ? tithiAction.headlineEn : tithiAction.headlineHi}
            </h3>

            <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? tithiAction.mindfulActionEn : tithiAction.mindfulActionHi}
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-amber-100 dark:border-amber-900/50">
            <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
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
              className="mt-1 inline-flex items-center justify-between text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline text-left"
            >
              <span>{isEn ? 'Tithi Do & Avoid List' : 'तिथि शुभ व वर्ज्य सूची'}</span>
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {showTithiList ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {showTithiList && (
              <div className="p-2.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 text-[11px] leading-relaxed text-amber-950 dark:text-amber-100 flex flex-col gap-1.5">
                <div>
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Best For:' : 'करने योग्य:'}
                  </strong>{' '}
                  {(isEn ? tithiAction.recommendedActivitiesEn : tithiAction.recommendedActivitiesHi).join(' · ')}
                </div>
                <div>
                  <strong className="text-rose-800 dark:text-rose-300">
                    {isEn ? 'Pause / Avoid:' : 'टालें:'}
                  </strong>{' '}
                  {(isEn ? tithiAction.activitiesToAvoidEn : tithiAction.activitiesToAvoidHi).join(' · ')}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Widget 3: Flow & Work Cadence (Based on Active Nakshatra) */}
        <article className="rounded-xl border border-emerald-200/90 dark:border-emerald-800/70 bg-white/95 dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3 transition-colors hover:border-emerald-300 dark:hover:border-emerald-700">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-300">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{isEn ? 'Work Cadence' : 'नक्षत्र कार्य-प्रवाह'}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {nakshatraRhythm.nameHi} · P{nakshatraRhythm.pada}
              </span>
            </div>

            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-snug text-balance">
              {isEn ? nakshatraRhythm.natureEn : nakshatraRhythm.natureHi}
            </h3>

            <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? nakshatraRhythm.workCadenceEn : nakshatraRhythm.workCadenceHi}
            </p>
          </div>

          <div className="pt-2 border-t border-emerald-100 dark:border-emerald-900/50 flex flex-col gap-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <div className="flex items-center justify-between">
              <span>{isEn ? 'Nakshatra Lord' : 'नक्षत्र स्वामी'}: {nakshatraRhythm.lordHi}</span>
              <span>{nakshatraRhythm.deityHi}</span>
            </div>
            <span className="font-medium text-emerald-800 dark:text-emerald-300">
              {isEn ? nakshatraRhythm.flowStateEn : nakshatraRhythm.flowStateHi}
            </span>
          </div>
        </article>

        {/* Widget 4: Right-Now Window (Based on Active Planetary Hora) */}
        <article className="rounded-xl border border-purple-200/90 dark:border-purple-800/70 bg-white/95 dark:bg-dark-surface-container p-4 flex flex-col justify-between gap-3 transition-colors hover:border-purple-300 dark:hover:border-purple-700">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-purple-800 dark:text-purple-300">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  schedule
                </span>
                <span>{isEn ? 'Right Now Window' : 'तात्कालिक होरा समय'}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {liveHora.minutesRemaining}m {isEn ? 'left' : 'शेष'}
              </span>
            </div>

            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-snug text-balance">
              {isEn ? liveHora.horaLordEn : liveHora.horaLordHi}
            </h3>

            <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? liveHora.idealActionEn : liveHora.idealActionHi}
            </p>
          </div>

          <div className="pt-2 border-t border-purple-100 dark:border-purple-900/50 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{liveHora.timeRangeFormatted}</span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('panchang')}
                className="font-sans font-semibold text-purple-700 dark:text-purple-300 hover:underline whitespace-nowrap"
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
