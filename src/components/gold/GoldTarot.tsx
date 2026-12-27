import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import back from '../../assets/gold/card-back.svg';
import { dealTarot } from '../../lib/easyTarotDeck';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import { TarotArt } from '../simple/TarotArt';
import { GoldHeading } from './art';

const COUNT = 21;
/** दो पत्तों के बीच का कोण */
const STEP = 8;
const SLOT = [
  { hi: 'आज का हाल', en: 'Your day', icon: <><circle cx="12" cy="12" r="4.500" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400" /></> },
  { hi: 'किससे संभलें', en: 'Be careful', icon: <><path d="M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6z" /><path d="M12 8.500v4M12 15.500h.01" /></> },
  { hi: 'क्या करें', en: 'What to do', icon: <><path d="M5 12.500l4.500 4.500L19 7.500" /></> },
] as const;

/** पंखे की तरह फैली गड्डी: बाएँ-दाएँ घुमाएँ, कोई भी तीन पत्ते छुएँ */
export const GoldTarot: React.FC = () => {
  const { isEn, say } = useSay();
  const lang = isEn ? 1 : 0;
  const [deck, setDeck] = useState(() => dealTarot(COUNT));
  const [picked, setPicked] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; v: number; id: number } | null>(null);
  const justDragged = useRef(false);
  const glide = useRef(0);
  const done = picked.length === SLOT.length;
  const limit = ((COUNT - 1) / 2) * STEP;
  const clamp = (v: number) => Math.min(limit, Math.max(-limit, v));

  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(glide.current);
    justDragged.current = false;
    drag.current = { x: e.clientX, from: turn, moved: false, last: e.clientX, v: 0, id: e.pointerId };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 7) return;
    if (!d.moved) {
      d.moved = true;
      setHeld(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.v = d.v * 0.6 + (e.clientX - d.last) * 0.4;
    d.last = e.clientX;
    setTurn(clamp(d.from + dx * 0.16));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    justDragged.current = true;
    setHeld(false);
    let v = d.v * 0.16;
    const run = () => {
      v *= 0.94;
      if (Math.abs(v) < 0.03) return;
      setTurn((t) => clamp(t + v));
      glide.current = requestAnimationFrame(run);
    };
    run();
  };
  const pick = (i: number) => {
    if (justDragged.current || done || picked.includes(i)) return;
    triggerHaptic(picked.length === 2 ? 'success' : 'medium');
    setPicked((p) => [...p, i]);
  };
  const again = () => {
    setPicked([]);
    setTurn(0);
    setDeck(dealTarot(COUNT));
  };

  return (
    <section data-gold-tarot className="flex flex-col gap-4 text-text">
      <GoldHeading as="h1">{say('आज का टैरो', 'Tarot for today')}</GoldHeading>
      <div className="grid grid-cols-3 gap-2.5">
        {SLOT.map((s, i) => {
          const card = picked[i] === undefined ? null : deck[picked[i]];
          const active = i === picked.length;
          return (
            <div key={s.hi} data-slot={card ? 'open' : active ? 'active' : 'empty'} className={cn('relative aspect-[2/3] overflow-hidden rounded-xl border', card ? 'border-[#D9B96C]' : active ? 'border-[#E8D49A] bg-black shadow-[0_0_18px_rgba(232,212,154,0.38)]' : 'border-dashed border-[#6E6040]')}>
              {card ? (
                <TarotArt art={card.art} className="gold-flip h-full w-full" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-1 text-center text-sun" style={active ? { color: '#E8D49A' } : undefined}>
                  <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{s.icon}</svg>
                  <span className={cn('text-base font-semibold leading-tight', !active && 'text-dim')}>{isEn ? s.en : s.hi}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {done && (
        <ul aria-live="polite" className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-sheet px-4">
          {picked.map((d, i) => (
            <li key={deck[d].id} className="py-3">
              <p className="text-[0.9375rem] font-semibold text-sun">{isEn ? SLOT[i].en : SLOT[i].hi}<span className="font-medium text-dim">: {deck[d].name[lang]}</span></p>
              <p className="mt-0.5 text-lg leading-snug">{deck[d].lines[i][lang]}</p>
            </li>
          ))}
        </ul>
      )}

      {done ? (
        <button type="button" onClick={again} className="gold-metal mx-auto inline-flex min-h-[52px] items-center gap-2 rounded-full px-7 text-lg font-bold text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white">
          <RotateCcw className="h-5 w-5" aria-hidden="true" />{say('फिर से फेंटें', 'Shuffle again')}
        </button>
      ) : (
        <>
          <p role="status" className="text-center text-lg text-dim">{say(`"${SLOT[picked.length].hi}" का पत्ता चुनें`, `Choose the "${SLOT[picked.length].en}" card`)}</p>
          <div data-fan data-no-swipe onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="relative -mx-4 h-[250px] touch-pan-y select-none overflow-hidden">
            {deck.map((card, i) => {
              // चुने हुए पत्ते की खाली जगह बाकी पत्ते भर लेते हैं
              const place = i - picked.filter((x) => x < i).length;
              const a = (place - (COUNT - picked.length - 1) / 2) * STEP + turn;
              const near = Math.abs(a) < 34;
              const gone = picked.includes(i);
              return (
                <button
                  key={card.id}
                  type="button"
                  data-card={i}
                  tabIndex={near && !gone ? 0 : -1}
                  aria-hidden={!near || gone}
                  aria-label={say(`पत्ता ${i + 1}`, `Card ${i + 1}`)}
                  onClick={() => pick(i)}
                  className={cn('absolute left-1/2 top-5 h-[190px] w-[120px] rounded-[11px] shadow-[-3px_2px_9px_rgba(0,0,0,0.6)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', gone && 'pointer-events-none')}
                  style={{
                    transform: `translateX(-50%) rotate(${a}deg) translateY(${gone ? -150 : 0}px)`,
                    transformOrigin: '50% 560px',
                    transition: held ? 'none' : 'transform 260ms cubic-bezier(0.16,1,0.3,1), opacity 220ms',
                    opacity: gone ? 0 : 1,
                    visibility: Math.abs(a) > 50 ? 'hidden' : 'visible',
                    background: `url("${back}") center / 100% 100% no-repeat`,
                  }}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
