import React, { useState } from 'react';
import { SHALAKA_CELLS, shalakaVerse, type ShalakaVerse } from '../../lib/ramShalaka';

/** राम शलाका का चक्र: एक कोष्ठक छुएँ, हर नवें अक्षर से चौपाई बनती है */
export const RamShalakaBoard: React.FC<{ isEn: boolean; onPick?: (cell: number, verse: ShalakaVerse) => void }> = ({ isEn, onPick }) => {
  const [cell, setCell] = useState<number | null>(null);
  const v = cell === null ? null : shalakaVerse(cell);
  const soft = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
  const pick = (i: number) => { setCell(i); onPick?.(i, shalakaVerse(i)); };
  return (
    <div data-shalaka className="flex flex-col gap-3 text-body-sm text-light-on-surface dark:text-dark-on-surface">
      {v ? (
        <div aria-live="polite" className="flex flex-col gap-1">
          <p className={`font-headline text-headline-md ${v.answer === 'good' ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}`}>
            {isEn ? v.en : v.hi}
          </p>
          <blockquote className="font-headline text-headline-md">{v.text}</blockquote>
          <p>{isEn ? v.meaningEn : v.meaningHi}</p>
          <p className={`text-label-sm ${soft}`}>{isEn ? `${v.placeEn}. Source: Ramcharitmanas, Gita Press` : `${v.placeHi}। स्रोत: श्रीरामचरितमानस, गीता प्रेस`}</p>
          <button type="button" onClick={() => setCell(null)}
            className="self-start min-h-11 px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary">
            {isEn ? 'Ask another question' : 'दूसरा सवाल पूछें'}
          </button>
        </div>
      ) : (
        <p className={soft}>{isEn ? 'Think of Shri Ram, hold your question in mind, and touch any one square.' : 'श्री राम का ध्यान करें, सवाल मन में रखें और कोई एक कोष्ठक छुएँ।'}</p>
      )}
      <div className="overflow-x-auto overscroll-x-contain" tabIndex={0} role="group" aria-label={isEn ? 'Ram Shalaka grid, 15 by 15' : 'राम शलाका का चक्र, 15 गुणा 15'}>
        <div className="grid grid-cols-[repeat(15,minmax(34px,1fr))] gap-px w-max min-w-full max-w-3xl">
          {SHALAKA_CELLS.map((a, i) => (
            <button key={i} type="button" disabled={cell !== null} onClick={() => pick(i)} aria-pressed={cell === i} aria-label={a === 'ा' ? 'आ की मात्रा' : undefined}
              className={`h-9 flex items-center justify-center font-headline font-semibold border border-light-outline-variant/60 dark:border-dark-outline-variant/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                cell === i ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : cell !== null && i % 9 === cell % 9 ? 'bg-amber-500/25' : cell === null ? 'cursor-pointer' : ''}`}>
              {/* अकेली मात्रा के आगे खाली जगह, ताकि बिंदी वाला गोला न दिखे */}
              {a === 'ा' ? '\u00a0ा' : a}
            </button>
          ))}
        </div>
      </div>
      {v && <p className={soft}>{isEn ? 'The marked letters, every ninth from your square, spell the verse.' : 'रंगे हुए अक्षर, आपके कोष्ठक से हर नवाँ, मिलकर यह चौपाई बनाते हैं।'}</p>}
    </div>
  );
};
