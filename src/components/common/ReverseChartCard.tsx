import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { formatDigits } from '../../lib/numeralUtils';
import { buildReverseChart, hasReverseInput, loadBirthYear, type GuessLevel } from '../../lib/reverseChart';
import { PlainMeaning } from './PlainMeaning';

const LEVEL: Record<GuessLevel, { hi: string; en: string; cls: string }> = {
  strong: { hi: 'मज़बूत', en: 'Strong', cls: 'text-emerald-800 dark:text-emerald-300' },
  medium: { hi: 'बीच का', en: 'Medium', cls: 'text-amber-800 dark:text-amber-300' },
  weak: { hi: 'कमज़ोर', en: 'Weak', cls: 'text-rose-800 dark:text-rose-300' },
};

/** जन्म विवरण न हो और फ़ोटो हो: फ़ोटो से ग्रहों का अंदाज़ा। बाकी समय कुछ नहीं दिखाता। */
export const ReverseChartCard: React.FC = () => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { profile, activeProfileId } = useUserProfile();
  const scans = useBodyScans();
  const isEn = languageMode === 'en';
  const year = loadBirthYear(activeProfileId);
  const report = useMemo(() => buildReverseChart(scans, year), [scans, year]);
  const fmt = (v: string) => formatDigits(v, numeralStyle);
  if (!profile.isDefault || !hasReverseInput(scans, year)) return null;

  return (
    <section
      data-reverse-chart={report.planets.length}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3 text-light-on-surface dark:text-dark-on-surface"
    >
      <h3 className="font-headline text-lg font-bold">
        {isEn ? 'What your photos suggest about your planets' : 'आपकी फ़ोटो से ग्रहों का अंदाज़ा'}
      </h3>
      <p role="note" className="rounded-md border border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
        {isEn ? report.disclaimerEn : report.disclaimerHi}
      </p>
      <PlainMeaning reading={report.plain} />
      <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {report.planets.map((p) => (
          <details key={p.key} data-planet={p.key}>
            <summary className="min-h-[44px] flex items-center justify-between gap-3 cursor-pointer text-sm font-semibold">
              <span>{isEn ? p.nameEn : p.nameHi}</span>
              <span className={`text-xs ${LEVEL[p.level].cls}`}>{isEn ? LEVEL[p.level].en : LEVEL[p.level].hi}</span>
            </summary>
            <div className="pb-3 flex flex-col gap-1.5">
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Taken from: ' : 'किससे निकाला: '}
                {fmt(isEn ? p.technicalEn : p.technicalHi)}
              </p>
              <PlainMeaning reading={p.plain} />
            </div>
          </details>
        ))}
      </div>
      {report.unknownHi.length > 0 && (
        <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isEn ? `No sign found for: ${report.unknownEn.join(', ')}.` : `इनके बारे में कोई निशान नहीं मिला: ${report.unknownHi.join(', ')}।`}
        </p>
      )}
    </section>
  );
};

/** असली जन्म विवरण न हो तो साफ़ बताएँ कि कुंडली वाले नतीजे नमूने के हैं। */
export const SampleChartNotice: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { profile } = useUserProfile();
  if (!profile.isDefault) return null;
  return (
    <p role="note" data-sample-chart className="rounded-md border border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
      {languageMode === 'en'
        ? 'Your birth details are not added. The kundali results here belong to a sample chart, not to you.'
        : 'आपका जन्म विवरण नहीं डाला गया है। यहाँ कुंडली वाले नतीजे नमूने की कुंडली के हैं, आपके नहीं।'}
    </p>
  );
};
