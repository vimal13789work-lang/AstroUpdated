import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { AshtakootaMilanReport } from '../../lib/ashtakootaMilan';
import { formatDigits } from '../../lib/numeralUtils';
import { lostPoints } from '../../lib/why';

/** कुल अंक से पहले: किस गुण में कितने अंक कटे और क्यों */
export const LostPointsList: React.FC<{ report: AshtakootaMilanReport }> = ({ report }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const l = languageMode === 'en' ? 1 : 0;
  const num = (v: string | number) => formatDigits(v, numeralStyle);
  const lost = lostPoints(report);
  return (
    <div data-lost-points className="w-full text-left text-base leading-snug">
      <h3 className="text-lg font-bold">{lost.length ? ['अंक कहाँ कटे', 'Where points were lost'][l] : ['किसी गुण में अंक नहीं कटा', 'No points were lost'][l]}</h3>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {lost.map((x) => (
          <li key={x.id} className="grid grid-cols-[3.75rem_1fr] gap-2">
            <strong className="tabular-nums">{num(`-${x.lost}/${x.of}`)}</strong>
            <span><strong>{x.name[l]}:</strong> {x.reason[l]}{x.relieved && <span className="block">{['किताब के परिहार से इसका दोष नहीं माना जाता।', 'A cancellation in the book removes this fault.'][l]}</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
