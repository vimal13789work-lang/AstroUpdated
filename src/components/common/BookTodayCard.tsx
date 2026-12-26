import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { gocharFrom, type RuleTone } from '../../lib/bookRules';
import { antarFal } from '../../lib/dashaFal';
import { daySkyKundali } from '../../lib/daySky';
import { BOOK_NAME } from '../../lib/grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';

const WORD: Record<RuleTone, readonly [string, string, string]> = {
  good: ['अच्छा', 'Good', 'text-emerald-800 dark:text-emerald-300'],
  mixed: ['मिला-जुला', 'Mixed', 'text-amber-800 dark:text-amber-300'],
  care: ['सावधानी', 'Careful', 'text-rose-800 dark:text-rose-300'],
};

/**
 * आज का फल, सिर्फ़ किताब से: गोचर बृहत्संहिता (भाग 2, अध्याय 57), अन्तर्दशा वही जिस पर दो ग्रंथ एक मत हैं।
 * कोई प्रतिशत या जोड़ा हुआ अंक नहीं। moonRashi दें तो बिना जन्म विवरण के, सिर्फ़ राशि से गोचर दिखता है।
 */
export const BookTodayCard: React.FC<{ city: CityLocation; date: Date; moonRashi?: number }> = ({ city, date, moonRashi }) => {
  const { languageMode } = useAppSettings();
  const { kundali, dasha } = useUserProfile();
  const [all, setAll] = useState(false);
  const isEn = languageMode === 'en';
  const l = isEn ? 1 : 0;
  const byRashi = moonRashi !== undefined;
  const moon = moonRashi ?? kundali.planets.find((p) => p.key === 'moon')!.rashiIndex;
  const rows = useMemo(() => gocharFrom(moon, daySkyKundali(date, city)), [moon, date, city]);
  const maha = dasha.activeMahadasha.planet.key as PlanetKey;
  const antar = dasha.activeAntardasha.planet.key as PlanetKey;
  const sub = byRashi ? undefined : antarFal(maha, antar);
  const name = (p: PlanetKey) => (isEn ? PLANET_NAMES_EN[p] : PLANET_NAMES_HI[p]);
  // पहले चन्द्र (आज का), फिर शनि और गुरु (लंबा असर); बाकी खोलने पर
  const first = (['moon', 'saturn', 'jupiter'] as const).map((k) => rows.find((r) => r.fal.planet === k)!);
  const shown = all ? [first[0], ...rows.filter((r) => r.fal.planet !== 'moon')] : first;

  return (
    <section data-book-today className="rounded-xl border border-border bg-card text-card-foreground p-4 flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-bold">{isEn ? 'Today, from the books' : 'आज का फल, ग्रंथों से'}</h2>
        <p className="text-sm text-foreground/75">
          {isEn ? 'Counted from your Moon sign. No scores, only what the text says.' : 'गिनती आपकी चन्द्र राशि से। कोई अंक नहीं, सिर्फ़ वही जो ग्रंथ में है।'}
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {shown.map(({ fal }) => (
          <li key={fal.planet} className="py-2.5 flex flex-col gap-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-base">{isEn ? `${name(fal.planet)}, house ${fal.house}` : `${name(fal.planet)}, भाव ${fal.house}`}</strong>
              <span className={`text-sm font-bold whitespace-nowrap ${WORD[fal.tone][2]}`}>{WORD[fal.tone][l]}</span>
            </div>
            <p className="text-base leading-relaxed">{isEn ? fal.en : fal.hi}</p>
            <p className="text-xs text-foreground/70">{isEn ? `Brihat Samhita, part 2, 57.${fal.verse}` : `बृहत्संहिता, भाग 2, 57.${fal.verse}`}</p>
          </li>
        ))}
        {!byRashi && (
          <li className="py-2.5 flex flex-col gap-0.5">
            <strong className="text-base">{isEn ? `${name(antar)} sub-period in ${name(maha)}` : `${name(maha)} में ${name(antar)} की अन्तर्दशा`}</strong>
            <p className="text-base leading-relaxed">
              {sub ? (isEn ? sub.en : sub.hi) : isEn ? 'No two texts agree on this pair, so no result is shown.' : 'इस जोड़ी पर दो ग्रंथों में मेल नहीं मिला, इसलिए फल नहीं दिखाया।'}
            </p>
            {sub && (
              <p className="text-xs text-foreground/70">
                {(['sv', 'jp', 'hs', 'pd'] as const).filter((b) => sub[b]).map((b) => `${BOOK_NAME[b.toUpperCase() as 'SV' | 'JP' | 'HS' | 'PD'][l]} ${sub[b]}`).join('; ')}
              </p>
            )}
          </li>
        )}
      </ul>
      <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="self-start min-h-[44px] text-sm font-semibold underline underline-offset-4">
        {all ? (isEn ? 'Show less' : 'कम दिखाएँ') : isEn ? 'Show all seven planets' : 'सातों ग्रह दिखाएँ'}
      </button>
    </section>
  );
};
