import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { dealTarot } from '../../lib/easyTarotDeck';
import { TarotArt } from './TarotArt';

const CARDS_IN_ROW = 7;
const SHUFFLE_MS = 1700;

const SLOTS = [
  { hi: 'आज का हाल', en: 'Your day', tone: 'text-emerald-700 dark:text-emerald-300' },
  { hi: 'किससे संभलें', en: 'Be careful', tone: 'text-rose-700 dark:text-rose-300' },
  { hi: 'क्या करें', en: 'What to do', tone: 'text-amber-800 dark:text-amber-300' },
] as const;

/** फेंटने का एनिमेशन: पत्ते बीच में जुटकर आगे-पीछे, ऊपर-नीचे होते हैं */
const SHUFFLE_CSS = `
@keyframes tarot-mix {
  0%, 100% { transform: translate(-50%, -50%) rotate(var(--r)); z-index: 1; }
  25% { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(calc(var(--r) * -1)); z-index: 6; }
  50% { transform: translate(-50%, -50%) rotate(0deg); z-index: 3; }
  75% { transform: translate(calc(-50% - var(--x)), calc(-50% - var(--y))) rotate(var(--r)); z-index: 0; }
}
.tarot-mix { animation: tarot-mix .56s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .tarot-mix { animation: none; } }
`;
const MIX = [
  { x: 92, y: 6, r: 9 }, { x: -78, y: -9, r: -12 }, { x: 58, y: -10, r: 15 }, { x: -104, y: 8, r: -7 },
  { x: 36, y: 10, r: 4 }, { x: -48, y: 9, r: 13 }, { x: 116, y: -5, r: -10 },
];

const CARD_BACK = 'border-2 border-amber-300 bg-amber-800 text-amber-200 rounded-lg flex items-center justify-center';

/** आज का टैरो: 78 पत्तों में से फेंटे हुए सात बंद पत्ते, कोई भी तीन चुनें; हर पत्ते का नतीजा नीचे एक रो में */
export const SimpleTarotCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';
  const lang = isEn ? 1 : 0;
  const [deck, setDeck] = useState(() => dealTarot(CARDS_IN_ROW));
  const [picked, setPicked] = useState<number[]>([]);
  const [shuffling, setShuffling] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const done = picked.length === SLOTS.length;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const shuffle = () => {
    setPicked([]);
    setDeck(dealTarot(CARDS_IN_ROW));
    setShuffling(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShuffling(false), SHUFFLE_MS);
  };

  return (
    <section data-simple-tarot className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2.5">
      <style>{SHUFFLE_CSS}</style>
      <div className="flex items-center justify-between gap-2 min-h-[36px]">
        <h2 className="text-base font-bold text-foreground">{isEn ? 'Tarot for today' : 'आज का टैरो'}</h2>
        {picked.length > 0 ? (
          <button
            type="button"
            onClick={shuffle}
            className="min-h-[36px] px-2 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {isEn ? 'Shuffle again' : 'फिर से फेंटें'}
          </button>
        ) : (
          <span role="status" className="text-xs text-foreground/75">
            {shuffling ? (isEn ? 'Shuffling all 78 cards…' : '78 पत्ते फेंटे जा रहे हैं…') : isEn ? 'Pick any 3 cards' : 'कोई भी 3 पत्ते चुनें'}
          </span>
        )}
      </div>

      {shuffling ? (
        <div data-shuffling className="relative h-16 sm:h-24 rounded-lg bg-amber-500/15 overflow-hidden" aria-hidden="true">
          {MIX.map((m, i) => (
            <span
              key={i}
              className={`tarot-mix absolute left-1/2 top-1/2 w-9 h-14 sm:w-14 sm:h-[84px] ${CARD_BACK}`}
              style={
                {
                  '--x': `${m.x}px`,
                  '--y': `${m.y}px`,
                  '--r': `${m.r}deg`,
                  transform: `translate(-50%, -50%) rotate(${m.r}deg)`,
                  animationDelay: `${i * -0.08}s`,
                } as React.CSSProperties
              }
            >
              <Sparkles className="w-4 h-4" />
            </span>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {deck.map((card, i) => {
            const open = picked.includes(i);
            return (
              <button
                key={card.id}
                type="button"
                disabled={open || done}
                onClick={() => setPicked((p) => (p.length < SLOTS.length && !p.includes(i) ? [...p, i] : p))}
                aria-label={open ? card.name[lang] : isEn ? `Card ${i + 1}` : `पत्ता ${i + 1}`}
                className={`h-16 sm:h-24 overflow-hidden transition-colors ${
                  open ? 'rounded-lg border-2 border-yellow-400' : `${CARD_BACK} ${done ? 'opacity-40' : 'hover:bg-amber-700'}`
                }`}
              >
                {open ? <TarotArt art={card.art} className="w-full h-full" /> : <Sparkles className="w-4 h-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {picked.length > 0 && (
        <ul className="flex flex-col divide-y divide-border border-t border-border" aria-live="polite">
          {picked.map((deckIdx, slot) => {
            const card = deck[deckIdx];
            return (
              <li key={card.id} className="py-2 last:pb-0 flex items-center gap-3 text-[13px] leading-snug">
                <TarotArt art={card.art} className="w-14 h-[84px] shrink-0 rounded-md border border-border" />
                <div className="min-w-0">
                  <p className={`font-bold ${SLOTS[slot].tone}`}>
                    {isEn ? SLOTS[slot].en : SLOTS[slot].hi}
                    <span className="font-semibold text-foreground/75"> · {card.name[lang]}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-foreground">{card.lines[slot][lang]}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
