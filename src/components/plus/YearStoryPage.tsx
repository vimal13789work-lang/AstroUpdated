import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Share2, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { buildYearStory, storyYear, type YearCard } from '../../lib/yearStory';
import { cn } from '../../lib/utils';
import { BigButton, useSay } from '../app/kit';
import { cardWords, drawYearCard, loadCardFont } from './yearCardArt';
import { AddBirth } from './parts';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

const Card: React.FC<{ card: YearCard; year: number; hidden: boolean; onReady: (id: string, el: HTMLCanvasElement | null) => void }> = ({ card, year, hidden, onReady }) => {
  const { isEn, num } = useSay();
  const ref = useRef<HTMLCanvasElement>(null);
  const words = cardWords(card, year, isEn);
  useEffect(() => {
    let live = true;
    void loadCardFont().then(() => {
      if (live && ref.current) drawYearCard(ref.current, card, year, isEn, num);
    });
    onReady(card.id, ref.current);
    return () => {
      live = false;
    };
  }, [card, year, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={cn('absolute inset-0 flex items-center justify-center transition-opacity duration-300 motion-reduce:transition-none', hidden ? 'pointer-events-none opacity-0' : 'opacity-100')} aria-hidden={hidden}>
      <canvas ref={ref} data-year-card={card.id} role="img" aria-label={`${words.title}. ${words.lines.join(' ')}`} className="max-h-full max-w-full rounded-[22px]" style={{ aspectRatio: '9 / 16', height: '100%' }} />
    </div>
  );
};

/** छह कार्ड: दाएँ छुएँ तो अगला, बाएँ छुएँ तो पिछला */
export const YearStoryPage: React.FC<{ now: Date; city: CityLocation; onClose: () => void; onBirth: () => void }> = ({ now, city, onClose, onBirth }) => {
  const { isEn, say, num } = useSay();
  const { profile, kundali, dasha, birthCity } = useUserProfile();
  const year = storyYear(now);
  const story = useMemo(() => (profile.isDefault ? null : buildYearStory(kundali, dasha, birthCity, city, year)), [profile.isDefault, kundali, birthCity, city, year]); // eslint-disable-line react-hooks/exhaustive-deps
  const [at, setAt] = useState(0);
  const [note, setNote] = useState('');
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const touch = useRef<{ x: number; y: number } | null>(null);

  const cards = story?.cards ?? [];
  const step = (d: number) => {
    const to = Math.min(cards.length - 1, Math.max(0, at + d));
    if (to !== at) triggerHaptic('light');
    setAt(to);
    setNote('');
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const fileOf = (card: YearCard) =>
    new Promise<File>((yes, no) => {
      const el = canvases.current.get(card.id);
      if (!el) return no(new Error('no card'));
      el.toBlob((b) => (b ? yes(new File([b], `my-${year}-${cards.indexOf(card) + 1}.jpg`, { type: 'image/jpeg' })) : no(new Error('no image'))), 'image/jpeg', 0.92);
    });
  const share = async (list: YearCard[]) => {
    setNote('');
    try {
      const files = await Promise.all(list.map(fileOf));
      const data = { files, title: say(`मेरा ${year}`, `My ${year}`) };
      if (navigator.canShare?.(data)) return await navigator.share(data);
      for (const f of files) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      setNote(say('तस्वीर फ़ोन में सहेज दी।', 'Saved to your device.'));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(say('शेयर नहीं हुआ। दोबारा कोशिश करें।', 'Sharing failed. Please try again.'));
    }
  };

  if (!story)
    return (
      <div className="flex min-h-full flex-col justify-center gap-4 bg-[#0B0714] px-6 py-10 text-white">
        <h1 className="text-[2.25rem] font-extrabold leading-tight text-white">{num(say(`आपका ${year}, छह कार्ड में`, `Your ${year}, in six cards`))}</h1>
        <p className="text-lg leading-snug">{say('यह आपकी कुंडली से बनता है। जन्म की तारीख, समय और जगह डालें।', 'This is made from your chart. Add your birth date, time and place.')}</p>
        <AddBirth onClick={onBirth} />
        <button type="button" onClick={onClose} className={cn('min-h-[48px] text-lg underline underline-offset-4', RING)}>{say('अभी नहीं', 'Not now')}</button>
      </div>
    );

  return (
    <div data-year-story className="flex h-full flex-col bg-black text-white">
      <div className="flex items-center gap-2 px-3 pt-[calc(0.6rem+env(safe-area-inset-top))]">
        <div className="flex flex-1 gap-1" role="group" aria-label={say('कार्ड', 'Cards')}>
          {cards.map((x, i) => (
            <button key={x.id} type="button" aria-label={num(`${say('कार्ड', 'Card')} ${i + 1}: ${cardWords(x, year, isEn).title}`)} aria-current={i === at} onClick={() => setAt(i)} className={cn('flex h-11 flex-1 items-center rounded', RING)}>
              <span className={cn('h-1 w-full rounded-full', i <= at ? 'bg-white' : 'bg-white/30')} />
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label={say('बंद करें', 'Close')} className={cn('flex h-11 w-11 items-center justify-center rounded-full', RING)}><X className="h-6 w-6" aria-hidden="true" /></button>
      </div>
      <div
        className="relative mx-2 min-h-0 flex-1 touch-pan-y"
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const from = touch.current;
          touch.current = null;
          if (!from) return;
          const dx = e.changedTouches[0].clientX - from.x;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - from.y)) {
            e.preventDefault();
            step(dx < 0 ? 1 : -1);
          }
        }}
      >
        {cards.map((x, i) => <Card key={x.id} card={x} year={year} hidden={i !== at} onReady={(id, el) => { if (el) canvases.current.set(id, el); }} />)}
        <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label={say('पिछला कार्ड', 'Previous card')} className={cn('absolute inset-y-0 left-0 w-1/3 rounded-l-[22px]', RING)} />
        <button type="button" onClick={() => step(1)} disabled={at === cards.length - 1} aria-label={say('अगला कार्ड', 'Next card')} className={cn('absolute inset-y-0 right-0 w-2/3 rounded-r-[22px]', RING)} />
      </div>
      <div className="px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5">
        {note && <p role="status" className="pb-2 text-center text-base">{note}</p>}
        <div className="mx-auto grid max-w-[520px] grid-cols-2 gap-2.5">
          <BigButton look="sun" className="px-2 text-base" onClick={() => void share([cards[at]])}><Share2 className="h-5 w-5" aria-hidden="true" />{say('यह कार्ड भेजें', 'Share this card')}</BigButton>
          <BigButton look="ink" className="px-2 text-base" onClick={() => void share(cards)}>{num(say('सारे 6 भेजें', 'Share all 6'))}</BigButton>
        </div>
      </div>
    </div>
  );
};
