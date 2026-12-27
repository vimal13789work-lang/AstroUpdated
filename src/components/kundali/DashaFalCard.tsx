import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { DashaLine, DashaState } from '../../lib/dashaFal';
import { readDasha } from '../../lib/timeReading';
import { Why } from '../common/Why';
import { BOOK_NAME } from '../../lib/grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';

const STATE: Record<DashaState, readonly [string, string, string]> = {
  good: ['अच्छी जगह', 'Well placed', 'text-emerald-800 dark:text-emerald-300'],
  mixed: ['मिला-जुला', 'Mixed', 'text-amber-800 dark:text-amber-300'],
  weak: ['कमज़ोर', 'Weak', 'text-rose-800 dark:text-rose-300'],
};

/** चल रही महादशा और अन्तर्दशा का फल, ग्रंथों से */
export const DashaFalCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { kundali, dasha } = useUserProfile();
  const isEn = languageMode === 'en';
  const l = isEn ? 1 : 0;
  const { maha, antar, mahaFal: fal, relation: rel, antarFal: sub } = useMemo(() => readDasha(kundali, dasha), [kundali, dasha]);
  const name = (p: PlanetKey) => (isEn ? PLANET_NAMES_EN[p] : PLANET_NAMES_HI[p]);
  const soft = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
  const Item = ({ line, refs }: { line: DashaLine; refs: { pd: string; bp: string } }) => (
    <div>
      <p>{isEn ? line.en : line.hi}</p>
      <p className={`text-label-sm ${soft}`}>
        {[
          ...line.books.map((b) => `${BOOK_NAME[b][l]} ${b === 'PD' ? refs.pd : refs.bp}`),
          ...Object.entries(line.also ?? {}).map(([b, v]) => `${BOOK_NAME[b as keyof typeof BOOK_NAME][l]} ${v}`),
        ].join('; ')}
      </p>
    </div>
  );
  return (
    <section data-dasha-fal className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface">
      <h2 className="font-headline text-headline-md">{isEn ? `${name(maha)} main period` : `${name(maha)} की महादशा क्या देती है`}</h2>
      <div className="flex items-baseline justify-between gap-2">
        <strong>{isEn ? `${name(maha)} in house ${fal.house}` : `${name(maha)}, भाव ${fal.house} में`}</strong>
        <span className={`font-bold whitespace-nowrap ${STATE[fal.state][2]}`}>{STATE[fal.state][l]}</span>
      </div>
      {fal.lines.map((x) => <Item key={x.line.hi} line={x.line} refs={x.ref} />)}
      {fal.ketuDisputed && (
        <p className={soft}>
          {isEn
            ? 'Parashara gives a good result for Ketu in this house; three other texts call the period hard. Take it lightly.'
            : 'इस भाव के केतु को पाराशर अच्छा कहते हैं, बाकी तीन ग्रंथ कठिन। इसलिए इसे हल्का मानें।'}
        </p>
      )}
      {fal.houses.map((h) => (
        <div key={h.house} className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2 flex flex-col gap-1">
          <strong>{isEn ? `As lord of house ${h.house}` : `भाव ${h.house} का स्वामी होने से`}</strong>
          {h.lines.map((x) => <Item key={x.line.hi} line={x.line} refs={x.ref} />)}
        </div>
      ))}
      {fal.disputed.length > 0 && (
        <p className={soft}>
          {isEn
            ? `The texts disagree about the lord of house ${fal.disputed.join(' and ')}, so that good result is not shown.`
            : `भाव ${fal.disputed.join(' और ')} के स्वामी पर ग्रंथों का मत अलग है, इसलिए उसका अच्छा फल नहीं दिखाया।`}
        </p>
      )}
      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
        <strong>{isEn ? `${name(antar)} sub-period now` : `अभी ${name(antar)} की अन्तर्दशा`}</strong>
          {sub ? (
            <>
              <p>{isEn ? sub.en : sub.hi}</p>
              <p className={`text-label-sm ${soft}`}>{(['sv', 'jp', 'hs', 'pd'] as const).filter((b) => sub[b]).map((b) => `${BOOK_NAME[b.toUpperCase() as 'SV' | 'JP' | 'HS' | 'PD'][l]} ${sub[b]}`).join('; ')}</p>
            </>
          ) : (
            <p className={soft}>{isEn ? 'No result here that two texts agree on.' : 'इस जोड़ी पर दो ग्रंथों में मेल नहीं मिला, इसलिए फल नहीं दिखाया।'}</p>
          )}
          {rel && (
            <>
              <p>
                {isEn
                  ? `${name(antar)} is ${rel.count} places from ${name(maha)}: ${rel.good ? 'the two work together.' : 'some strain; go slowly.'}`
                  : `${name(antar)}, ${name(maha)} से गिनने पर ${rel.count} नंबर पर है: ${rel.good ? 'दोनों का तालमेल अच्छा है।' : 'थोड़ा तनाव रहता है, धीरज रखें।'}`}
              </p>
              <p className={`text-label-sm ${soft}`}>{`${BOOK_NAME.PD[l]} 20.29`}</p>
            </>
          )}
      </div>
      <Why of="dasha" chart={isEn ? `${name(maha)} is in house ${fal.house} and counts as ${STATE[fal.state][1].toLowerCase()}. The sub-period of ${name(antar)} is running.` : `${name(maha)} भाव ${fal.house} में है और ${STATE[fal.state][0]} गिना गया। अभी ${name(antar)} की अन्तर्दशा चल रही है।`} />
    </section>
  );
};
