import { isHidden } from '../../data/unverifiedFeatures';
import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { formatDigits } from '../../lib/numeralUtils';
import type { PlainTone } from '../../lib/plainReading';
import { recordShastraCalibrationFeedback } from '../../lib/shastraCalibration';
import { useCombinedVerdict } from './useCombinedVerdict';
import { ReverseChartCard } from './ReverseChartCard';
import { PlainMeaning } from './PlainMeaning';

const TONE_WORD: Record<PlainTone, readonly [string, string]> = {
  good: ['अच्छा', 'Good'], mixed: ['मिला-जुला', 'Mixed'], care: ['सावधानी', 'Careful'],
};

const DOT: Record<PlainTone, string> = {
  good: 'bg-emerald-600 dark:bg-emerald-400',
  mixed: 'bg-amber-500 dark:bg-amber-400',
  care: 'bg-rose-600 dark:bg-rose-400',
};

/** सब इंजनों का मिला-जुला नतीजा: ऊपर आसान मतलब, खोलने पर टेक्निकल आधार। */
export const CombinedVerdictCard: React.FC<{ force?: boolean }> = ({ force }) => {
  const { profile } = useUserProfile();
  if (!profile.isDefault) return isHidden('all-shastra') && !force ? null : <VerdictBody />;
  return isHidden('reverse-chart') ? null : <ReverseChartCard />;
};

const VerdictBody: React.FC = () => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { selectedDate, activeProfileId } = useUserProfile();
  const bodyScans = useBodyScans();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const verdict = useCombinedVerdict();
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, boolean>>({});

  const submitFeedback = (systemId: string, domain: string, matchedReality: boolean) => {
    recordShastraCalibrationFeedback({
      systemId,
      domain,
      matchedReality,
      profileId: activeProfileId,
    });
    setFeedbackGiven((prev) => ({ ...prev, [systemId]: matchedReality }));
  };

  return (
    <section
      aria-label={isEn ? 'Combined result' : 'सब मिलाकर नतीजा'}
      className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 flex flex-col gap-3"
    >
      <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
        {isEn ? 'All results combined' : 'सब मिलाकर नतीजा'}
        <span className="ml-2 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {fmt(selectedDate.toLocaleDateString(isEn ? 'en-IN' : 'hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }))}
        </span>
      </h2>
      <PlainMeaning reading={verdict.plain} />
      {verdict.conflictNarrative?.hasConflict && (
        <div className="rounded-lg border border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
          <strong className="font-semibold">
            {isEn ? 'Why Systems Differ: ' : 'शास्त्रों में अंतर क्यों है: '}
          </strong>
          {fmt(isEn ? verdict.conflictNarrative.summaryEn : verdict.conflictNarrative.summaryHi)}
        </div>
      )}
      <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {verdict.areas.map((a) => {
          const areaFb = feedbackGiven[a.id];
          return (
            <details key={a.id} className="py-1 group">
              <summary className="min-h-[44px] flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT[a.tone]}`} aria-hidden="true" />
                <span className="flex-1">{isEn ? a.titleEn : a.titleHi}</span>
                <span>{TONE_WORD[a.tone][isEn ? 1 : 0]}</span>
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant group-open:hidden">
                  {isEn ? 'Open' : 'खोलें'}
                </span>
              </summary>
              <div className="pb-3 flex flex-col gap-2">
                <PlainMeaning reading={a.plain} />
                {a.conflictNarrative?.hasConflict && (
                  <p className="rounded border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                    <strong>{isEn ? 'Why scores split: ' : 'संकेतों में अंतर: '}</strong>
                    {fmt(isEn ? a.conflictNarrative.summaryEn : a.conflictNarrative.summaryHi)}
                  </p>
                )}
                <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Technical basis (Parashari)' : 'टेक्निकल आधार (पाराशरी)'}
                </h3>
                <ul className="flex flex-col gap-1.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {a.evidence.filter((e) => !e.opinion).map((e) => (
                    <li key={e.id} className="flex items-start gap-2">
                      <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${DOT[e.tone]}`} aria-hidden="true" />
                      <span>
                        <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? e.labelEn : e.labelHi}: </strong>
                        {fmt(isEn ? e.technicalEn : e.technicalHi)}
                      </span>
                    </li>
                  ))}
                </ul>
                <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Other methods (separate opinion, not added to the result)' : 'दूसरी पद्धतियाँ (अलग राय, नतीजे में नहीं जुड़तीं)'}
                </h3>
                <ul className="flex flex-col gap-1.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {a.evidence.filter((e) => e.opinion).map((e) => (
                    <li key={e.id} className="flex items-start gap-2">
                      <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${DOT[e.tone]}`} aria-hidden="true" />
                      <span>
                        <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? e.labelEn : e.labelHi}: </strong>
                        {fmt(isEn ? e.technicalEn : e.technicalHi)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Did this match real life?' : 'क्या यह वास्तविक जीवन से मेल खाता है?'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => submitFeedback(a.id, a.id, true)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        areaFb === true
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-600/15'
                      }`}
                    >
                      {isEn ? 'Matched Reality ✓' : 'सटीक रहा ✓'}
                    </button>
                    <button
                      type="button"
                      onClick={() => submitFeedback(a.id, a.id, false)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        areaFb === false
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-rose-600/40 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 hover:bg-rose-600/15'
                      }`}
                    >
                      {isEn ? 'Missed ✕' : 'अंतर रहा ✕'}
                    </button>
                  </div>
                </div>
              </div>
            </details>
          );
        })}
        <details className="py-1 group">
          <summary className="min-h-[44px] flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT[verdict.body.plain.tone]}`} aria-hidden="true" />
            <span className="flex-1">{isEn ? 'Body and chart' : 'शरीर और कुंडली का मेल'}</span>
            <span className="tabular-nums">
              {verdict.body.matchPct === null ? (isEn ? 'Guess' : 'अनुमान') : fmt(`${verdict.body.matchPct}%`)}
            </span>
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant group-open:hidden">
              {isEn ? 'Open' : 'खोलें'}
            </span>
          </summary>
          <div className="pb-3 flex flex-col gap-2">
            <PlainMeaning reading={verdict.body.plain} />
            <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Technical basis' : 'टेक्निकल आधार'}
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {verdict.body.groups.map((g) => (
                <li key={g.id}>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? g.traits[0].partEn : g.traits[0].partHi}: </strong>
                  {fmt(isEn ? g.traits[0].technicalEn : g.traits[0].technicalHi)}
                </li>
              ))}
            </ul>
          </div>
        </details>
      </div>
      {!bodyScans.palm && !bodyScans.thumb && !bodyScans.face && (
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {Object.values(bodyScans.partial ?? {}).some(Boolean)
            ? isEn
              ? 'The photos given are not complete yet, so the body result is from the kundali. Add the missing photos where you save the kundali.'
              : 'दी हुई फ़ोटो अभी पूरी नहीं हुईं, इसलिए शरीर वाला नतीजा कुंडली से बना है। कुंडली वाले पॉपअप में देखें कि कौन सी फ़ोटो बाकी है।'
            : isEn
            ? 'No palm, thumb or face photo has been given; the body result is from the kundali. Add photos where you save the kundali and they will show here as a separate opinion.'
            : 'हथेली, अंगूठे या चेहरे की फ़ोटो नहीं दी गई है, इसलिए शरीर वाला नतीजा कुंडली से बना है। कुंडली सेव करने वाले पॉपअप में फ़ोटो जोड़ेंगे तो वह यहाँ अलग राय के रूप में दिखेगी।'}
        </p>
      )}
    </section>
  );
};
