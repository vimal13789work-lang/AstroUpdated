import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { gocharToday, type RuleTone } from '../../lib/bookRules';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';

const WORD: Record<RuleTone, readonly [string, string, string]> = {
  good: ['अच्छा', 'Good', 'text-emerald-800 dark:text-emerald-300'],
  mixed: ['मिला-जुला', 'Mixed', 'text-amber-800 dark:text-amber-300'],
  care: ['सावधानी', 'Careful', 'text-rose-800 dark:text-rose-300'],
};
const HALF = {
  now: ['असर अभी', 'active now'],
  later: ['असर राशि के दूसरे आधे में', 'stronger in the second half of the sign'],
  passed: ['मुख्य असर बीत चुका', 'main effect has passed'],
} as const;

/** चुनी हुई तारीख के सात गोचर और उनका फल, जन्म चन्द्र से (बृहत्संहिता) */
export const GocharFalCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { kundali, transitKundali } = useUserProfile();
  const isEn = languageMode === 'en';
  const rows = useMemo(() => gocharToday(kundali, transitKundali), [kundali, transitKundali]);
  return (
    <section data-gochar-fal className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
      <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
        {isEn ? 'What each planet’s transit brings' : 'हर ग्रह का गोचर क्या देता है'}
      </h2>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isEn
          ? 'Counted from your birth Moon. A transit gives only as much as your running dasha allows.'
          : 'गिनती आपके जन्म के चन्द्र से। गोचर उतना ही देता है जितना आपकी चल रही दशा दे।'}
      </p>
      <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {rows.map(({ fal, half }) => (
          <li key={fal.planet} className="py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-baseline justify-between gap-2">
              <strong>
                {isEn ? `${PLANET_NAMES_EN[fal.planet]}, house ${fal.house}` : `${PLANET_NAMES_HI[fal.planet]}, भाव ${fal.house}`}
              </strong>
              <span className={`font-bold whitespace-nowrap ${WORD[fal.tone][2]}`}>{WORD[fal.tone][isEn ? 1 : 0]}</span>
            </div>
            <p>{isEn ? fal.en : fal.hi}</p>
            <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {half ? `${HALF[half][isEn ? 1 : 0]} · ` : ''}
              {isEn ? `verse 57.${fal.verse}` : `श्लोक 57.${fal.verse}`}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isEn ? 'Source: Brihat Samhita, part 2, ch. 57' : 'स्रोत: बृहत्संहिता, भाग 2, अध्याय 57'}
      </p>
    </section>
  );
};
