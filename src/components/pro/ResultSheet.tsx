import React from 'react';
import type { RuleTone } from '../../lib/bookRules';
import { cn } from '../../lib/utils';
import { BottomSheet, useSay } from '../app/kit';

export interface ResultDetail {
  title: string;
  tone: RuleTone;
  result: string;
  why: string;
  source: string[];
}

/** प्रो का एक ही ढंग: पहले नतीजा, फिर वजह, फिर ग्रंथ */
export const ResultBlocks: React.FC<{ detail: Omit<ResultDetail, 'title'>; inset?: boolean }> = ({ detail, inset = false }) => {
  const { say } = useSay();
  const box = cn('rounded-2xl border border-line px-5 pb-[18px] pt-4 text-text', inset ? 'bg-tint' : 'bg-sheet');
  return (
    <>
      <section className={cn('rounded-2xl px-5 pb-5 pt-[18px]', detail.tone === 'good' ? 'border border-go/35 bg-go-soft text-go-text' : detail.tone === 'care' ? 'border border-stop/35 bg-stop-soft text-stop-text' : 'bg-sun text-sun-fg')}>
        <h2 className="text-lg font-bold">{say('नतीजा', 'Result')}</h2>
        <p className="mt-1 text-2xl font-bold leading-snug">{detail.result}</p>
      </section>
      <section className={box}>
        <h2 className="text-lg font-bold">{say('क्यों', 'Why')}</h2>
        <p className="mt-1 text-lg leading-snug">{detail.why}</p>
      </section>
      {detail.source.length > 0 && (
        <section className={box}>
          <h2 className="text-lg font-bold">{say('किस ग्रंथ में', 'Source')}</h2>
          {detail.source.map((s) => <p key={s} className="text-lg leading-relaxed">{s}</p>)}
        </section>
      )}
    </>
  );
};

export const ResultSheet: React.FC<{ detail: ResultDetail | null; onClose: () => void }> = ({ detail, onClose }) => (
  <BottomSheet open={detail !== null} onClose={onClose} title={detail?.title ?? ''}>
    {detail && <ResultBlocks detail={detail} inset />}
  </BottomSheet>
);
