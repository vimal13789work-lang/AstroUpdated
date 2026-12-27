import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';

const BOOK = 'border-l-4 border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950/40 dark:text-amber-100';
const APP = 'border-l-4 border-dashed border-sky-700 bg-sky-50 text-sky-950 dark:border-sky-400 dark:bg-sky-950/40 dark:text-sky-100';

/** लाल किताब का उपाय पीले में, ऐप की लिखी सलाह नीले में; रंग के साथ शब्द भी */
export const LkRemedy: React.FC<{ text?: string; book: (text: string) => boolean }> = ({ text, book }) => {
  const isEn = useAppSettings().languageMode === 'en';
  if (!text) return null;
  const real = book(text);
  return (
    <p data-lk-remedy={real ? 'book' : 'app'} className={`mt-auto rounded-r-lg px-2.5 py-2 text-[0.9375rem] leading-snug ${real ? BOOK : APP}`}>
      <strong className="block">{real ? (isEn ? 'Remedy from Lal Kitab' : 'लाल किताब का उपाय') : isEn ? 'Advice written by the app' : 'ऐप की लिखी सलाह'}</strong>
      {text}
    </p>
  );
};

export const LkColours: React.FC = () => {
  const isEn = useAppSettings().languageMode === 'en';
  return (
    <ul data-lk-colours className="flex flex-wrap gap-2 text-[0.9375rem]">
      <li className={`rounded-r-lg px-2.5 py-1.5 ${BOOK}`}>{isEn ? 'Yellow: from the book' : 'पीला: किताब से'}</li>
      <li className={`rounded-r-lg px-2.5 py-1.5 ${APP}`}>{isEn ? 'Blue, broken line: the app’s own advice' : 'नीला, टूटी रेखा: ऐप की अपनी सलाह'}</li>
    </ul>
  );
};
