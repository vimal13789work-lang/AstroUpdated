import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { bhaveshFal, TOPICS, type FalShare } from '../../lib/bhavesh';
import type { RuleTone } from '../../lib/bookRules';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';

const WORD: Record<RuleTone, readonly [string, string, string]> = {
  good: ['अच्छा', 'Good', 'text-emerald-800 dark:text-emerald-300'],
  mixed: ['मिला-जुला', 'Mixed', 'text-amber-800 dark:text-amber-300'],
  care: ['सावधानी', 'Careful', 'text-rose-800 dark:text-rose-300'],
};
const SHARE: Record<FalShare, readonly [string, string]> = {
  full: ['असर पूरा', 'full effect'],
  half: ['असर आधा', 'half effect'],
  quarter: ['असर चौथाई', 'quarter effect'],
};
const AREA: readonly (readonly [string, string])[] = [
  ['शरीर, स्वभाव', 'Body, nature'], ['धन, परिवार', 'Money, family'], ['हिम्मत, भाई-बहन', 'Courage, siblings'], ['माता, घर', 'Mother, home'],
  ['संतान, विद्या', 'Children, learning'], ['रोग, विरोधी', 'Illness, rivals'], ['विवाह', 'Marriage'], ['आयु, रुकावट', 'Longevity, obstacles'],
  ['भाग्य, धर्म', 'Fortune, dharma'], ['काम, पद', 'Work, position'], ['लाभ', 'Gains'], ['खर्च, विदेश', 'Expenses, abroad'],
];

/** बारहों भावों के स्वामी कहाँ बैठे हैं और क्या देते हैं (पाराशर, अध्याय 24) */
export const BhaveshFalCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { kundali } = useUserProfile();
  const isEn = languageMode === 'en';
  const l = isEn ? 1 : 0;
  const rows = useMemo(() => bhaveshFal(kundali), [kundali]);
  return (
    <section data-bhavesh-fal className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
      <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
        {isEn ? 'Where each house’s lord sits' : 'हर भाव का स्वामी कहाँ बैठा है'}
      </h2>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isEn
          ? 'A house’s matters follow its lord. A strong lord gives the full result, a weak one only a part.'
          : 'भाव की बातें उसके स्वामी के साथ चलती हैं। बली स्वामी पूरा फल देता है, कमज़ोर थोड़ा ही।'}
      </p>
      <ul className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        {rows.map((r) => (
          <li key={r.lord} className="py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-baseline justify-between gap-2">
              <strong>{`${r.lord}. ${AREA[r.lord - 1][l]}`}</strong>
              {r.mansagari !== 'opposite' && <span className={`font-bold whitespace-nowrap ${WORD[r.tone][2]}`}>{WORD[r.tone][l]}</span>}
            </div>
            {r.mansagari === 'opposite' ? (
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Two texts say opposite things here, so no result is shown.' : 'यहाँ दो ग्रंथ उल्टी बात कहते हैं, इसलिए फल नहीं दिखाया।'}
              </p>
            ) : (
              <p>{isEn ? r.en : r.hi}</p>
            )}
            {r.cancelled.length > 0 && (
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Not counted, because this planet’s other house says the opposite: ${r.cancelled.map((t) => TOPICS[t][1]).join(', ')}.`
                  : `इसी ग्रह का दूसरा भाव उल्टा कहता है, इसलिए नहीं गिना: ${r.cancelled.map((t) => TOPICS[t][0]).join(', ')}।`}
              </p>
            )}
            <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Lord ${PLANET_NAMES_EN[r.planet]} in house ${r.house} · ${SHARE[r.share][1]} · Parashara 24.${r.verse}${r.mansagari === 'same' ? ', Manasagari' : ''}`
                : `स्वामी ${PLANET_NAMES_HI[r.planet]}, भाव ${r.house} में · ${SHARE[r.share][0]} · पाराशर 24.${r.verse}${r.mansagari === 'same' ? ', मानसागरी' : ''}`}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isEn
          ? 'Source: Brihat Parashara Hora Shastra, ch. 24. Where the main point is also in Manasagari, its name is given. Harsh lines are worded gently.'
          : 'स्रोत: बृहत् पाराशर होरा शास्त्र, अध्याय 24। जहाँ मुख्य बात मानसागरी में भी है, वहाँ उसका नाम लिखा है। कड़ी बातें नरम शब्दों में हैं।'}
      </p>
    </section>
  );
};
