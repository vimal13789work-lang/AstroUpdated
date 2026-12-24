import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useBodyScans, useUserProfile } from '../../context/UserProfileContext';
import { formatDigits } from '../../lib/numeralUtils';
import type { PlainTone } from '../../lib/plainReading';
import { useCombinedVerdict } from './useCombinedVerdict';
import { ReverseChartCard } from './ReverseChartCard';
import { PlainMeaning } from './PlainMeaning';

const DOT: Record<PlainTone, string> = {
  good: 'bg-emerald-600 dark:bg-emerald-400',
  mixed: 'bg-amber-500 dark:bg-amber-400',
  care: 'bg-rose-600 dark:bg-rose-400',
};

/** सब इंजनों का मिला-जुला नतीजा: ऊपर आसान मतलब, खोलने पर टेक्निकल आधार। */
export const CombinedVerdictCard: React.FC = () => {
  const { profile } = useUserProfile();
  return profile.isDefault ? <ReverseChartCard /> : <VerdictBody />;
};

const VerdictBody: React.FC = () => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { selectedDate } = useUserProfile();
  const bodyScans = useBodyScans();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const verdict = useCombinedVerdict();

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
      <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {verdict.areas.map((a) => (
          <details key={a.id} className="py-1 group">
            <summary className="min-h-[44px] flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT[a.tone]}`} aria-hidden="true" />
              <span className="flex-1">{isEn ? a.titleEn : a.titleHi}</span>
              <span className="tabular-nums">{fmt(a.score)}/{fmt(100)}</span>
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant group-open:hidden">
                {isEn ? 'Open' : 'खोलें'}
              </span>
            </summary>
            <div className="pb-3 flex flex-col gap-2">
              <PlainMeaning reading={a.plain} />
              <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Technical basis' : 'टेक्निकल आधार'}
              </h3>
              <ul className="flex flex-col gap-1.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {a.evidence.map((e) => (
                  <li key={e.id} className="flex items-start gap-2">
                    <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${DOT[e.tone]}`} aria-hidden="true" />
                    <span>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? e.labelEn : e.labelHi}: </strong>
                      {fmt(isEn ? e.technicalEn : e.technicalHi)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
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
            ? 'No palm, thumb or face photo has been given; the body result is from the kundali. Add photos where you save the kundali and they will count here.'
            : 'हथेली, अंगूठे या चेहरे की फ़ोटो नहीं दी गई है, इसलिए शरीर वाला नतीजा कुंडली से बना है। कुंडली सेव करने वाले पॉपअप में फ़ोटो जोड़ेंगे तो वह भी यहाँ गिनी जाएगी।'}
        </p>
      )}
    </section>
  );
};
