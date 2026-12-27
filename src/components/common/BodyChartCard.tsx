import { isHidden } from '../../data/unverifiedFeatures';
import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { buildBodyChart, type BodyGroupId, type TraitMatch } from '../../lib/bodyChartEngine';
import { formatDigits } from '../../lib/numeralUtils';
import { ReverseChartCard } from './ReverseChartCard';
import { PlainMeaning } from './PlainMeaning';

const MATCH: Record<TraitMatch, { hi: string; en: string; cls: string }> = {
  yes: { hi: 'मेल खाता है', en: 'Matches', cls: 'text-emerald-800 dark:text-emerald-300' },
  partial: { hi: 'आधा मेल', en: 'Partly', cls: 'text-amber-800 dark:text-amber-300' },
  no: { hi: 'अलग है', en: 'Differs', cls: 'text-rose-800 dark:text-rose-300' },
};
const LEVEL = {
  none: { hi: 'कोई इशारा नहीं', en: 'No hint' },
  mild: { hi: 'हल्का इशारा', en: 'Light hint' },
  watch: { hi: 'ध्यान रखें', en: 'Take care' },
} as const;

const BOX =
  'rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3';
const INK = 'text-light-on-surface dark:text-dark-on-surface';
const DIM = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';

/** हाथ, अंगूठे या चेहरे का कुंडली से मेल: कारण (टेक्निकल) और आसान मतलब, दोनों। */
export const BodyChartCard: React.FC<{ group: BodyGroupId }> = ({ group }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { kundali, profile } = useUserProfile();
  const scans = useBodyScans();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const report = useMemo(() => buildBodyChart(kundali, scans), [kundali, scans]);
  const g = report.groups.find((x) => x.id === group);
  if (!g) return null;
  // जन्म विवरण न हो तो नमूने की कुंडली से मेल बताना ग़लत होगा; फ़ोटो से उल्टा अंदाज़ा दिखाएँ
  if (profile.isDefault) return isHidden('reverse-chart') ? null : <ReverseChartCard />;

  return (
    <>
      <section className={BOX} data-body-match={g.matchPct ?? 'none'}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className={`font-headline text-lg font-bold ${INK}`}>
            {isEn ? `${g.titleEn} and your chart` : `${{ palm: 'हाथ', thumb: 'अंगूठे', face: 'चेहरे' }[g.id]} और कुंडली का मेल`}
          </h3>
          <span className={`text-sm font-bold tabular-nums ${INK}`}>
            {g.matchPct === null
              ? isEn ? 'Guess from chart' : 'कुंडली से अनुमान'
              : isEn ? `${g.matchPct}% match` : fmt(`${g.matchPct}% मेल`)}
          </span>
        </div>
        <PlainMeaning reading={g.plain} />
        <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          {g.traits.map((t) => (
            <li key={t.id} className="py-2.5 flex flex-col gap-1 text-[13px] leading-relaxed">
              <div className="flex items-baseline justify-between gap-3">
                <strong className={INK}>{isEn ? t.partEn : t.partHi}</strong>
                {t.match && (
                  <span className={`text-xs font-semibold whitespace-nowrap ${MATCH[t.match].cls}`}>
                    {isEn ? MATCH[t.match].en : MATCH[t.match].hi}
                  </span>
                )}
              </div>
              <span className={INK}>
                {isEn ? 'Chart says: ' : 'कुंडली के हिसाब से: '}
                {isEn ? t.expectedEn : t.expectedHi}
                {t.actualHi && (isEn ? `. In the photo: ${t.actualEn}` : `। फ़ोटो में: ${t.actualHi}`)}
              </span>
              <span className={`text-xs ${DIM}`}>
                {isEn ? 'Why: ' : 'वजह: '}
                {fmt(isEn ? t.technicalEn : t.technicalHi)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {group === 'face' && (
        <section className={BOX}>
          <h3 className={`font-headline text-lg font-bold ${INK}`}>
            {isEn ? 'Hints about the body' : 'शरीर के बारे में संकेत'}
          </h3>
          <p className={`text-[13px] leading-relaxed ${DIM}`}>
            {isEn
              ? 'Traditional hints only, not a medical test. If something troubles you, see a doctor.'
              : 'ये सिर्फ़ शास्त्र के इशारे हैं, जाँच या पक्की बात नहीं। कोई तकलीफ़ हो तो डॉक्टर को दिखाएँ।'}
          </p>
          <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
            {report.signals.map((s) => (
              <details key={s.id} open={s.level !== 'none'} className="py-1">
                <summary className={`min-h-[44px] flex items-center justify-between gap-3 cursor-pointer text-sm font-semibold ${INK}`}>
                  <span>{isEn ? s.partEn : s.partHi}</span>
                  <span className={`text-xs font-medium ${DIM}`}>{isEn ? LEVEL[s.level].en : LEVEL[s.level].hi}</span>
                </summary>
                <div className="pb-3 flex flex-col gap-1.5">
                  <p className={`text-xs leading-relaxed ${DIM}`}>
                    {isEn ? 'Why: ' : 'वजह: '}
                    {fmt(isEn ? s.technicalEn : s.technicalHi)}
                  </p>
                  <PlainMeaning reading={s.plain} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
};
