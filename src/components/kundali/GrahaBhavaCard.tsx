import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { RuleTone } from '../../lib/bookRules';
import { BOOK_NAME, grahaBhavaFal, type Share, yutiFal } from '../../lib/grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';

const WORD: Record<RuleTone, readonly [string, string, string]> = {
  good: ['अच्छा', 'Good', 'text-emerald-800 dark:text-emerald-300'],
  mixed: ['मिला-जुला', 'Mixed', 'text-amber-800 dark:text-amber-300'],
  care: ['सावधानी', 'Careful', 'text-rose-800 dark:text-rose-300'],
};
const SHARE: Record<NonNullable<Share>, readonly [string, string]> = {
  full: ['असर पूरा', 'full effect'],
  'three-quarter': ['असर तीन-चौथाई', 'three-quarter effect'],
  half: ['असर आधा', 'half effect'],
  quarter: ['असर चौथाई', 'quarter effect'],
  little: ['असर बहुत कम', 'very little effect'],
  none: ['असर नहीं के बराबर', 'almost no effect'],
};

/** नौ ग्रह अपने भाव में क्या देते हैं; हर फल कम से कम दो ग्रंथों से */
export const GrahaBhavaCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { kundali } = useUserProfile();
  const isEn = languageMode === 'en';
  const l = isEn ? 1 : 0;
  const rows = useMemo(() => grahaBhavaFal(kundali), [kundali]);
  const pairs = useMemo(() => yutiFal(kundali), [kundali]);
  const soft = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
  return (
    <section data-graha-bhava className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
      <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
        {isEn ? 'What each planet gives in its house' : 'हर ग्रह अपने भाव में क्या देता है'}
      </h2>
      <p className={`text-body-sm ${soft}`}>
        {isEn ? 'Shown only when the main point is found in at least two old texts.' : 'यहाँ वही फल है जिसकी मुख्य बात कम से कम दो पुराने ग्रंथों में मिलती है।'}
      </p>
      <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {rows.map((r) => (
          <li key={r.planet} className="py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-baseline justify-between gap-2">
              <strong>{isEn ? `${PLANET_NAMES_EN[r.planet]}, house ${r.house}` : `${PLANET_NAMES_HI[r.planet]}, भाव ${r.house}`}</strong>
              {r.row && <span className={`font-bold whitespace-nowrap ${WORD[r.tone][2]}`}>{WORD[r.tone][l]}</span>}
            </div>
            {r.row ? (
              <>
                <p>{isEn ? r.en : r.hi}</p>
                <p className={`text-label-sm ${soft}`}>
                  {r.share ? `${SHARE[r.share][l]} · ` : ''}
                  {r.row.books.map((b) => BOOK_NAME[b][l] + (b === 'PD' ? ` 8.${r.row!.verse}` : b === 'SV' ? ` 30.${r.row!.svVerse}` : '')).join(', ')}
                </p>
              </>
            ) : (
              <p className={soft}>{isEn ? 'The texts disagree here, so no result is shown.' : 'यहाँ ग्रंथों के मत अलग हैं, इसलिए फल नहीं दिखाया।'}</p>
            )}
          </li>
        ))}
      </ul>
      {pairs.length > 0 && (
        <>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Planets sitting together' : 'साथ बैठे ग्रह'}
          </h3>
          <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
            {pairs.map((y) => (
              <li key={y.pair.join('-')} className="py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface">
                <div className="flex items-baseline justify-between gap-2">
                  <strong>{y.pair.map((p) => (isEn ? PLANET_NAMES_EN[p] : PLANET_NAMES_HI[p])).join(isEn ? ' and ' : ' और ')}</strong>
                  <span className={`font-bold whitespace-nowrap ${WORD[y.tone][2]}`}>{WORD[y.tone][l]}</span>
                </div>
                <p>{isEn ? y.en : y.hi}</p>
                <p className={`text-label-sm ${soft}`}>{`${BOOK_NAME.BJ[l]} 14.${y.bj}, ${BOOK_NAME.PD[l]} 18.${y.pd}`}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
