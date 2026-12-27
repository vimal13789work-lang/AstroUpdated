import React from 'react';
import type { CityLocation } from '../../data/indianCities';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { cn } from '../../lib/utils';
import { BackButton, useSay } from '../app/kit';

const SIGNS = '♈♉♊♋♌♍♎♏♐♑♒♓';

/** ऐप पहली बार खुले तो यही पन्ना; बाद में राशि बदलने के लिए भी */
export const RashiPick: React.FC<{ value: number | null; city: CityLocation; onPick: (i: number) => void; onBirth: () => void; onCity: () => void; onBack?: () => void }> = ({ value, city, onPick, onBirth, onCity, onBack }) => {
  const { isEn, say } = useSay();
  return (
    <div data-simple-start className="flex flex-col gap-5 px-5 pb-8 pt-[calc(1.75rem+env(safe-area-inset-top))] text-text">
      <header>
        {onBack && <BackButton onClick={onBack} />}
        <h1 className="text-[2.125rem] font-extrabold leading-tight">{say('आपकी राशि कौन सी है?', 'What is your rashi?')}</h1>
        <p className="mt-1.5 text-lg leading-snug">{say('एक बार चुनें, फिर रोज़ सीधा नतीजा मिलेगा।', 'Choose once, then get a clear result every day.')}</p>
      </header>
      <div className="grid grid-cols-3 gap-2.5">
        {RASHI_NAMES_HI.map((name, i) => (
          <button key={name} type="button" aria-pressed={i === value} onClick={() => onPick(i)} className={cn('flex h-[92px] flex-col items-center justify-center rounded-xl border active:scale-95 transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', i === value ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-sheet text-text')}>
            <span aria-hidden="true" className="text-[1.875rem] leading-tight">{SIGNS[i]}{'\uFE0E'}</span>
            <span className="text-lg font-bold leading-tight">{isEn ? RASHI_NAMES_EN[i] : name}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onBirth} className="min-h-[56px] rounded-xl bg-solid px-5 text-lg font-bold text-solid-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
        {say('राशि नहीं पता? जन्म तारीख डालें', 'Not sure? Add your birth date')}
      </button>
      <button type="button" onClick={onCity} className="min-h-[44px] text-center text-base">
        {say('शहर', 'City')}: <strong className="font-bold underline underline-offset-4">{isEn ? city.nameEn ?? city.nameHi : city.nameHi}</strong>
      </button>
    </div>
  );
};
