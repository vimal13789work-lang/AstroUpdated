import React from 'react';
import { UserPlus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';

/** जन्म विवरण न हो तो नाम की जगह यही; छूते ही जोड़ने का फ़ॉर्म */
export const NoUser: React.FC<{ onAdd: () => void; className?: string }> = ({ onAdd, className }) => {
  const { say } = useSay();
  return (
    <button type="button" data-no-user onClick={onAdd} className={cn('-my-0.5 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-lg text-left text-lg font-semibold leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun', className)}>
      <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="truncate">{say('यूज़र नहीं जोड़ा', 'No user added')}</span>
    </button>
  );
};
