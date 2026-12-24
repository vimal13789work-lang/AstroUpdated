import React, { useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { easyTarotLine, shuffledTarotDeck } from '../../lib/ramalAndOraclesEngine';
import { TarotArt } from './TarotArt';

const CARDS_IN_ROW = 7;

const SLOTS = [
  { hi: 'आज का हाल', en: 'Your day', tone: 'text-emerald-700 dark:text-emerald-300' },
  { hi: 'किससे संभलें', en: 'Be careful', tone: 'text-rose-700 dark:text-rose-300' },
  { hi: 'क्या करें', en: 'What to do', tone: 'text-amber-800 dark:text-amber-300' },
] as const;

/** आज का टैरो: बंद पत्तों की एक रो, कोई भी तीन चुनें; हर पत्ते का नतीजा नीचे एक रो में */
export const SimpleTarotCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';
  const [deck, setDeck] = useState(() => shuffledTarotDeck().slice(0, CARDS_IN_ROW));
  const [picked, setPicked] = useState<number[]>([]);
  const done = picked.length === SLOTS.length;

  const restart = () => {
    setDeck(shuffledTarotDeck().slice(0, CARDS_IN_ROW));
    setPicked([]);
  };

  return (
    <section data-simple-tarot className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 min-h-[36px]">
        <h2 className="text-base font-bold text-foreground">{isEn ? 'Tarot for today' : 'आज का टैरो'}</h2>
        {picked.length > 0 ? (
          <button
            type="button"
            onClick={restart}
            className="min-h-[36px] px-2 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {isEn ? 'Start again' : 'फिर से'}
          </button>
        ) : (
          <span className="text-xs text-foreground/75">{isEn ? 'Pick any 3 cards' : 'कोई भी 3 पत्ते चुनें'}</span>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
        {deck.map((card, i) => {
          const order = picked.indexOf(i);
          const open = order >= 0;
          return (
            <button
              key={card.id}
              type="button"
              disabled={open || done}
              onClick={() => setPicked((p) => (p.length < SLOTS.length && !p.includes(i) ? [...p, i] : p))}
              aria-label={open ? (isEn ? card.nameEn : card.nameHi) : isEn ? `Card ${i + 1}` : `पत्ता ${i + 1}`}
              className={`h-16 sm:h-24 rounded-lg border-2 flex items-center justify-center overflow-hidden transition-colors ${
                open
                  ? 'border-yellow-400'
                  : `border-amber-300 bg-amber-800 text-amber-200 ${done ? 'opacity-40' : 'hover:bg-amber-700'}`
              }`}
            >
              {open ? (
                <TarotArt symbolKey={card.symbolKey} className="w-full h-full" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {picked.length > 0 && (
        <ul className="flex flex-col divide-y divide-border border-t border-border" aria-live="polite">
          {picked.map((deckIdx, slot) => (
            <li key={deckIdx} className="py-2 last:pb-0 flex items-center gap-3 text-[13px] leading-snug">
              <TarotArt symbolKey={deck[deckIdx].symbolKey} className="w-14 h-[84px] shrink-0 rounded-md border border-border" />
              <div className="min-w-0">
                <p className={`font-bold ${SLOTS[slot].tone}`}>
                  {isEn ? SLOTS[slot].en : SLOTS[slot].hi}
                  <span className="font-semibold text-foreground/75"> · {isEn ? deck[deckIdx].nameEn : deck[deckIdx].nameHi.replace(/\s*\(.*\)$/, '')}</span>
                </p>
                <p className="mt-0.5 text-sm text-foreground">{easyTarotLine(deck[deckIdx], slot as 0 | 1 | 2, isEn)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
