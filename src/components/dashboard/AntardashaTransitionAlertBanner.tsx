import { PlainMeaning } from '../common/PlainMeaning';
import React, { useState } from 'react';
import {
  ANTARDASHA_ALERT_LEAD_DAYS,
  AntardashaTransitionAlertInfo,
} from '../../lib/antardashaTransitionAlert';
import { AppLanguageMode } from '../../lib/i18n';

export interface AntardashaTransitionAlertBannerProps {
  alert: AntardashaTransitionAlertInfo;
  languageMode: AppLanguageMode;
  isPreview?: boolean;
  onDismiss: () => void;
  onOpenTimeline?: () => void;
  onOpenDeepPsychology?: () => void;
  className?: string;
}

export const AntardashaTransitionAlertBanner: React.FC<
  AntardashaTransitionAlertBannerProps
> = ({
  alert,
  languageMode,
  isPreview = false,
  onDismiss,
  onOpenTimeline,
  onOpenDeepPsychology,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [expanded, setExpanded] = useState(false);

  const isImminent = alert.urgencyLevel === 'imminent' && !isPreview;

  const containerToneClasses = isImminent
    ? 'border-amber-500/80 dark:border-amber-500/60 bg-amber-50/85 dark:bg-amber-950/30'
    : 'border-amber-300/90 dark:border-amber-700/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low';

  const effectiveBarPct = isPreview
    ? 43
    : Math.max(12, Math.min(100, alert.windowProgressPct));

  return (
    <section
      role="status"
      aria-live="polite"
      aria-label={isEn ? 'Antardasha Transition Alert' : 'अन्तर्दशा संधि अलर्ट'}
      className={`rounded-2xl border p-5 md:p-6 shadow-sm flex flex-col gap-4 transition-colors ${containerToneClasses} ${className}`}
    >
      {/* Top Unboxed Status & Metadata Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className={`font-bold inline-flex items-center gap-1 ${
                isImminent
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-light-primary dark:text-dark-primary'
              }`}
            >
              <span aria-hidden="true">▲</span>
              <span>
                {isPreview
                  ? isEn
                    ? 'Transition Alert (Preview)'
                    : 'संधि अलर्ट (पूर्वावलोकन)'
                  : isEn
                    ? 'Transition Alert'
                    : 'दशा संधि अलर्ट'}
              </span>
            </span>

            <span aria-hidden="true" className="text-light-outline dark:text-dark-outline">
              ·
            </span>

            <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isPreview
                ? isEn
                  ? `${alert.eventDateStrEn} (${alert.countdownLabelEn})`
                  : `${alert.eventDateStrHi} (${alert.countdownLabelHi})`
                : isEn
                  ? `${alert.countdownLabelEn} · ${alert.eventDateStrEn}`
                  : `${alert.countdownLabelHi} · ${alert.eventDateStrHi}`}
            </span>

            <span aria-hidden="true" className="text-light-outline dark:text-dark-outline">
              ·
            </span>

            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `${alert.currentAntarNameEn} ${alert.currentAntar.symbol} → ${alert.incomingAntarNameEn} ${alert.incomingAntar.symbol}`
                : `${alert.currentAntar.nameHi} ${alert.currentAntar.symbol} → ${alert.incomingAntar.nameHi} ${alert.incomingAntar.symbol}`}
            </span>

            {alert.isMahadashaShiftAlso && (
              <>
                <span aria-hidden="true" className="text-light-outline dark:text-dark-outline">
                  ·
                </span>
                <span className="font-semibold text-amber-800 dark:text-amber-300">
                  {isEn ? 'Mahadasha Shift Included' : 'महादशा संधि सहित'}
                </span>
              </>
            )}
          </div>

          <h2 className="font-headline text-xl md:text-2xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? `Incoming ${alert.incomingShortEn} Antardasha: ${alert.incomingArchetypeEn}`
              : `आगामी ${alert.incomingAntar.nameHi} अन्तर्दशा: ${alert.incomingArchetypeHi}`}
          </h2>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap"
          >
            <span>
              {expanded
                ? isEn
                  ? 'Hide Protocol'
                  : 'सारांश समेटें'
                : isEn
                  ? 'Grounding & Mantra'
                  : 'साधना व मंत्र'}
            </span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {expanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={isEn ? 'Dismiss transition alert' : 'अलर्ट बंद करें'}
            title={isEn ? 'Dismiss alert' : 'अलर्ट बंद करें'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      </div>

      {/* Psychological Summary + 7-Day Window Countdown Rail */}
      <div className="flex flex-col gap-3">
        <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed font-medium">
          {isEn ? alert.psychologicalShiftSummaryEn : alert.psychologicalShiftSummaryHi}
          {alert.natalHouseContextEn && (
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
              {' '}
              {isEn ? alert.natalHouseContextEn : alert.natalHouseContextHi}
            </span>
          )}
        </p>

        <PlainMeaning reading={alert.plain} />

        {/* 7-Day Countdown Progress Rail */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {isEn
                ? `${ANTARDASHA_ALERT_LEAD_DAYS}-Day Pre-Transition Window`
                : `${ANTARDASHA_ALERT_LEAD_DAYS}-दिवसीय पूर्व संधि चेतावनी अवधि`}
            </span>
            <span className="font-semibold text-amber-800 dark:text-amber-300">
              {isPreview
                ? isEn
                  ? `Triggers T-${ANTARDASHA_ALERT_LEAD_DAYS}d automatically`
                  : `संधि से ${ANTARDASHA_ALERT_LEAD_DAYS} दिन पूर्व स्वतः सक्रिय`
                : alert.daysUntil === 0
                  ? isEn
                    ? 'T-0 · Transition Day'
                    : '० दिन · संधि दिवस'
                  : isEn
                    ? `T-${alert.daysUntil}d → Transition`
                    : `${alert.daysUntil} दिन शेष`}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-amber-200/70 dark:bg-amber-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-600 dark:bg-amber-400 transition-all motion-reduce:transition-none"
              style={{ width: `${effectiveBarPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3 Hairline-Separated Incoming Psychological Shift Columns */}
      <div className="pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-xs">
        <div className="flex flex-col gap-1 pt-1 md:pt-0">
          <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Emotional & Sensory Shift (Manas)' : 'संवेदी व मानसिक बदलाव (मन)'}
          </span>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? alert.manasShiftEn : alert.manasShiftHi}
          </p>
        </div>

        <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-4">
          <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Decision & Cognitive Shift (Buddhi)' : 'निर्णय व विवेक शैली (बुद्धि)'}
          </span>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? alert.buddhiShiftEn : alert.buddhiShiftHi}
          </p>
        </div>

        <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-4">
          <span className="font-bold text-amber-800 dark:text-amber-300">
            {isEn ? 'Shadow Watchout & Grounding' : 'सावधानी व संतुलन अभ्यास'}
          </span>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? alert.watchoutSignalEn : alert.watchoutSignalHi}
          </p>
        </div>
      </div>

      {/* Expandable Deeper Preparation & Mantra */}
      {expanded && (
        <div className="pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="flex flex-col gap-1.5">
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Recommended Pre-Transition Habit' : 'संधि पूर्व दैनिक अभ्यास'}
            </span>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? alert.groundingHabitEn : alert.groundingHabitHi}
            </p>
            <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
              {isEn ? alert.tattvaLabelEn : alert.tattvaLabelHi} ·{' '}
              {isEn ? alert.pranayamaLabelEn : alert.pranayamaLabelHi}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Incoming Planet Peace Mantra & Guna' : 'शांति मंत्र एवं गुण संतुलन'}
            </span>
            <p className="font-semibold text-light-primary dark:text-dark-primary">
              {alert.peaceMantraHi}
            </p>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? `${alert.peaceMantraTranslit} · ${alert.gunaSummaryEn}` : alert.gunaSummaryHi}
            </p>
          </div>
        </div>
      )}

      {/* Footer Navigation Strip */}
      <footer className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isEn
            ? `Active ${alert.currentMaha.nameHi} Mahadasha · Preparing for ${alert.incomingShortEn} Bhukti`
            : `सक्रिय ${alert.currentMaha.nameHi} महादशा · ${alert.incomingAntar.nameHi} भुक्ति आगमन तैयारी`}
        </span>

        <div className="flex flex-wrap items-center gap-3">
          {onOpenTimeline && (
            <button
              type="button"
              onClick={onOpenTimeline}
              className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'View Dasha Timeline' : 'दशा समयरेखा देखें'}
            </button>
          )}
          {onOpenDeepPsychology && (
            <button
              type="button"
              onClick={onOpenDeepPsychology}
              className="font-semibold text-amber-800 dark:text-amber-300 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Deep Dasha Psychology →' : 'गहन दशा मनोविज्ञान →'}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
};
