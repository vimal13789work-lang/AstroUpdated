import React from 'react';
import { TONE_LABEL, type BookCell } from '../../lib/bookReport';

const TONE = { good: 'text-[#1B6B46]', mixed: 'text-[#B45309]', care: 'text-[#9F2B2B]' } as const;

/** प्रिंट पन्ने पर किताब वाले फल */
export const BookCells: React.FC<{ cells: BookCell[]; isEn: boolean; cols?: 1 | 2; empty?: string }> = ({ cells, isEn, cols = 1, empty }) => (
  <div className={`grid grid-cols-1 gap-2.5 ${cols === 2 ? 'sm:grid-cols-2' : ''}`}>
    {cells.length === 0 && <p className="text-xs text-[#4A4035]">{empty}</p>}
    {cells.map((c) => (
      <section key={c.key} className="rounded border border-[#D4C5B3] bg-white p-2.5 text-xs leading-relaxed text-[#1C1814]">
        <div className="flex items-baseline justify-between gap-2">
          <strong className="text-[#6E091C]">{c.title}</strong>
          {c.tone && <span className={`font-bold whitespace-nowrap ${TONE[c.tone]}`}>{TONE_LABEL[c.tone][isEn ? 1 : 0]}</span>}
        </div>
        <p>{c.text}</p>
        <p className="text-[11px] text-[#645B50]">{c.source}</p>
      </section>
    ))}
  </div>
);
