import React, { useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useSay } from '../app/kit';
import { SimplePrashnaCard } from './SimplePrashnaCard';
import { SimpleTarotCard } from './SimpleTarotCard';

export const SimpleAsk: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { say } = useSay();
  const [tarot, setTarot] = useState(false);
  return (
    <div data-simple-ask className="flex flex-col gap-3.5 px-5 pb-4 pt-[calc(1.5rem+env(safe-area-inset-top))] text-text">
      <SimplePrashnaCard city={city} />
      {tarot ? (
        <SimpleTarotCard />
      ) : (
        <section className="flex items-center gap-4 rounded-[32px] bg-sun px-5 py-[18px] text-sun-fg">
          <svg width="76" height="112" viewBox="0 0 84 124" aria-hidden="true" className="shrink-0">
            <rect x="2" y="2" width="80" height="120" rx="12" fill="var(--app-ink)" />
            <rect x="9" y="9" width="66" height="106" rx="7" fill="none" stroke="var(--app-sun)" strokeWidth="2" />
            <circle cx="42" cy="62" r="14" fill="var(--app-sun)" />
            <path d="M42 36v-9M42 97v-9M20 62h-4M68 62h-4M26 44l-5-6M58 44l5-6M26 80l-5 6M58 80l5 6" stroke="var(--app-sun)" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div className="flex flex-col items-start gap-2.5">
            <h2 className="text-[1.375rem] font-bold leading-snug">{say('आज का टैरो', 'Tarot for today')}</h2>
            <button type="button" onClick={() => setTarot(true)} className="min-h-[48px] rounded-full bg-ink px-6 text-lg font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white">
              {say('कार्ड खोलें', 'Open cards')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
