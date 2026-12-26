import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';

const EVENT = 'astropi-unfold';
/** किसी बंद हिस्से तक ले जाने से पहले उसे खोलें */
export const unfold = (id: string): void => {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
};

/** लंबे पन्ने का एक हिस्सा: फ़ोन पर नाम वाली पंक्ति, छूने पर खुलती है। बड़ी स्क्रीन पर हमेशा खुला। */
export const PhoneFold: React.FC<{ title: string; foldId?: string; open?: boolean; force?: boolean; children: React.ReactNode }> = ({ title, foldId, open: first = false, force = false, children }) => {
  const [open, setOpen] = useState(first);
  useEffect(() => {
    if (!foldId) return;
    const on = (e: Event) => (e as CustomEvent<string>).detail === foldId && setOpen(true);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [foldId]);
  const shown = open || force;
  return (
    <div data-fold={shown ? 'open' : 'closed'} className="min-w-0">
      <button type="button" aria-expanded={shown} onClick={() => { triggerHaptic('light'); setOpen(!open); }} className={cn('flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-line bg-sheet px-4 py-2 text-left text-lg font-bold leading-snug text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun md:hidden', shown && 'mb-2.5')}>
        {title}
        <ChevronDown className={cn('h-5 w-5 shrink-0 transition-transform motion-reduce:transition-none', shown && 'rotate-180')} aria-hidden="true" />
      </button>
      <div className={shown ? undefined : 'max-md:hidden'}>{children}</div>
    </div>
  );
};
