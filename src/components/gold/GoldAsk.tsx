import React, { useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import { Segments, useLook } from '../look/parts';
import { SimplePrashnaCard } from '../simple/SimplePrashnaCard';
import { GoldTarot } from './GoldTarot';

/** ऊपर दो विकल्प: सवाल या टैरो */
export const GoldAsk: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { say } = useSay();
  const look = useLook();
  const [view, setView] = useState<'ask' | 'tarot'>('ask');
  const items = [
    { id: 'ask' as const, label: say('सवाल', 'Question'), icon: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.600 2.600 0 0 1 5.100.8c0 1.700-2.600 2.100-2.600 3.500M12 16.800h.01" /></> },
    { id: 'tarot' as const, label: say('टैरो', 'Tarot'), icon: <><rect x="7.500" y="3.500" width="9" height="17" rx="1.800" /><path d="M5 6v12M19 6v12M12 9l.9 2 2.100.2-1.600 1.400.5 2.100L12 13.600l-1.900 1.100.5-2.100L9 11.200l2.100-.2z" /></> },
  ];
  if (look)
    return (
      <div data-simple-ask className="flex flex-col gap-3 px-3 pb-4 pt-[calc(0.75rem+env(safe-area-inset-top))] text-text">
        <Segments attr="data-ask-view" label={say('क्या देखना है', 'What to see')} value={view} onChange={(v) => { triggerHaptic('light'); setView(v); }} items={items.map((x) => ({ id: x.id, label: x.label }))} />
        {view === 'ask' ? <SimplePrashnaCard city={city} /> : <GoldTarot />}
      </div>
    );
  return (
    <div data-simple-ask className="flex flex-col gap-5 px-4 pb-6 pt-[calc(1.25rem+env(safe-area-inset-top))] text-text">
      <div role="group" aria-label={say('क्या देखना है', 'What to see')} className="mx-auto flex gap-1 rounded-full border border-[#B79B57] bg-black p-1.5">
        {items.map((x) => (
          <button key={x.id} type="button" aria-pressed={view === x.id} data-ask-view={x.id} onClick={() => { triggerHaptic('light'); setView(x.id); }} className={cn('inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', view === x.id ? 'gold-metal font-bold text-sun-fg' : 'font-medium text-text')}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{x.icon}</svg>
            {x.label}
          </button>
        ))}
      </div>
      {view === 'ask' ? <SimplePrashnaCard city={city} /> : <GoldTarot />}
    </div>
  );
};
