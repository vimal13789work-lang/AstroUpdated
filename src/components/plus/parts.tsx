import React from 'react';
import { cn } from '../../lib/utils';
import { BackButton, BigButton, useSay } from '../app/kit';

export const AddBirth: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { say } = useSay();
  return <BigButton look="sun" onClick={onClick}>{say('जन्म विवरण जोड़ें', 'Add birth details')}</BigButton>;
};

/** नए पन्नों का सिरा और नीचे की जगह */
export const PlusPage: React.FC<{ title: string; hint?: string; onClose: () => void; gold: boolean; children: React.ReactNode; className?: string }> = ({ title, hint, onClose, gold, children, className }) => (
  <div className="mx-auto min-h-full w-full max-w-[640px] bg-page text-text">
    <header className={cn('flex items-start gap-1 px-4 pb-4 pt-[calc(0.6rem+env(safe-area-inset-top))]', gold ? 'gold-sky text-text' : 'bg-ink text-white')}>
      <BackButton onClick={onClose} className="-ml-2" />
      <div className="min-w-0 pt-1.5">
        <h1 className={cn('text-[1.625rem] font-bold leading-tight', gold ? 'text-text' : 'text-white')}>{title}</h1>
        {hint && <p className="mt-1 text-base leading-snug">{hint}</p>}
      </div>
    </header>
    <div className={cn('flex flex-col gap-4 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4', className)}>{children}</div>
  </div>
);
