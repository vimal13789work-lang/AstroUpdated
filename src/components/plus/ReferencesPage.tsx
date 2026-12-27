import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { AREAS, NO_BOOK, type AreaId, type BookId, type RefBook } from '../../data/referenceBooks';
import { UNVERIFIED_FEATURES } from '../../data/unverifiedFeatures';
import { AREA_IDS, areasOf, book, BOOK_IDS, booksOf, checkLabel, REF_RULES, rulesOf } from '../../lib/references';
import { cn } from '../../lib/utils';
import { BigButton, Panel, useSay } from '../app/kit';
import { PlusPage } from './parts';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
const BULLETS = 'list-disc pl-5 flex flex-col gap-3 text-base leading-snug marker:text-text';
/** सूची में छोटा नाम, इस पन्ने पर पूरा */
const fullName = (x: string) => x.replaceAll('बृ.पा.हो.शा.', 'बृहत् पाराशर होरा शास्त्र').replaceAll('BPHS', 'Brihat Parashara Hora Shastra').replaceAll('मु.चि.', 'मुहूर्त चिन्तामणि');
type View = 'feature' | 'book' | 'none';

const Fold: React.FC<{ id: string; title: string; note: string; open: boolean; onToggle: () => void; children: () => React.ReactNode }> = ({ id, title, note, open, onToggle, children }) => (
  <section data-ref={id} className="rounded-2xl border border-line bg-sheet text-text scroll-mt-3">
    <h2>
      <button type="button" aria-expanded={open} onClick={onToggle} className={cn('flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left', FOCUS)}>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold leading-snug">{title}</span>
          <span className="block text-base font-normal leading-snug">{note}</span>
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </button>
    </h2>
    {open && <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5">{children()}</div>}
  </section>
);

/** कौन सा फीचर किस किताब से, कितनी किताबों से मिलाया, और किताब का परिचय */
export const ReferencesPage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const [view, setView] = useState<View>('feature');
  const [open, setOpen] = useState<string | null>(null);
  const [jump, setJump] = useState<string | null>(null);
  const t = (hi: string, en: string) => (isEn ? en : hi);

  useEffect(() => {
    if (!jump) return;
    document.querySelector(`[data-ref="${jump}"]`)?.scrollIntoView({ block: 'start' });
    setJump(null);
  }, [jump]);

  const toggle = (id: string) => setOpen(open === id ? null : id);
  const go = (to: View, id: string) => { setView(to); setOpen(id); setJump(id); };
  const link = (key: string, label: string, onClick: () => void) => (
    <li key={key}><button type="button" onClick={onClick} className={cn('min-h-[44px] rounded-lg text-left font-semibold underline underline-offset-4', FOCUS)}>{label}</button></li>
  );
  const texts = BOOK_IDS.filter((b) => book(b).kind !== 'science').length;
  const kindWord = (b: RefBook) => ({ classic: say('पारंपरिक ग्रंथ', 'Traditional text'), modern: say('आधुनिक किताब', 'Modern book'), science: say('खगोल विज्ञान', 'Astronomy') })[b.kind];

  const area = (id: AreaId) => {
    const a: (typeof AREAS)[AreaId] & { ownHi?: string; ownEn?: string } = AREAS[id];
    const books = booksOf(id);
    return (
      <Fold key={id} id={id} title={t(a.hi, a.en)} open={open === id} onToggle={() => toggle(id)}
        note={books.map((b) => t(book(b).hi, book(b).en)).slice(0, 2).join(', ') + (books.length > 2 ? say(` और ${num(books.length - 2)}`, ` and ${books.length - 2} more`) : '')}>
        {() => (
          <>
            <ul className={BULLETS}>
              {rulesOf(id).map((r) => (
                <li key={r.ruleEn}>
                  <span className="font-semibold">{t(r.ruleHi, r.ruleEn)}</span>
                  <span className="mt-0.5 block">{fullName(t(r.source.hi, r.source.en))}</span>
                  <span className="mt-1 inline-block rounded-md bg-tint px-2 py-0.5 font-semibold">{num(checkLabel(r)[isEn ? 1 : 0])}</span>
                  {r.countHi && <span className="mt-1 block">{num(t(r.countHi, r.countEn ?? ''))}</span>}
                </li>
              ))}
              {a.ownHi && (
                <li>
                  <span className="font-semibold">{say('जो किताब से नहीं है', 'What is not from a book')}</span>
                  <span className="mt-0.5 block">{t(a.ownHi, a.ownEn ?? '')}</span>
                </li>
              )}
            </ul>
            <div>
              <h3 className="text-base font-bold">{say('किताब के बारे में पढ़ें', 'Read about the book')}</h3>
              <ul className="list-disc pl-5">{books.map((b) => link(b, t(book(b).hi, book(b).en), () => go('book', b)))}</ul>
            </div>
          </>
        )}
      </Fold>
    );
  };

  const bookCard = (id: BookId) => {
    const b = book(id);
    return (
      <Fold key={id} id={id} title={t(b.hi, b.en)} note={t(b.byHi, b.byEn)} open={open === id} onToggle={() => toggle(id)}>
        {() => (
          <>
            <p className="text-base leading-relaxed">{t(b.aboutHi, b.aboutEn)}</p>
            <ul className="list-disc pl-5 text-base leading-snug flex flex-col gap-1.5">
              <li>{kindWord(b)}</li>
              {b.seenHi && <li>{say('जो प्रति देखी', 'Copy used')}: {t(b.seenHi, b.seenEn ?? '')}</li>}
            </ul>
            <div>
              <h3 className="text-base font-bold">{say('ऐप में कहाँ', 'Where in the app')}</h3>
              <ul className="list-disc pl-5">{areasOf(id).map((x) => link(x, t(AREAS[x].hi, AREAS[x].en), () => go('feature', x)))}</ul>
            </div>
          </>
        )}
      </Fold>
    );
  };

  const tabs: [View, string][] = [['feature', say('फीचर से', 'By feature')], ['book', say('किताब से', 'By book')], ['none', say('जो बाकी है', 'Not checked')]];
  const hidden = UNVERIFIED_FEATURES.filter((x) => !x.approved).length;

  return (
    <PlusPage gold={goldLook} onClose={onClose} title={say('रेफरेंस डिटेल्स', 'References')}
      hint={num(say(`${REF_RULES.length} नियम, ${texts} किताबें`, `${REF_RULES.length} rules, ${texts} books`))}>
      <div role="group" aria-label={say('कैसे देखें', 'How to view')} className="grid grid-cols-3 gap-2">
        {tabs.map(([id, label]) => (
          <BigButton key={id} look={view === id ? 'solid' : 'soft'} aria-pressed={view === id} className="px-2 text-base" onClick={() => { setView(id); setOpen(null); }}>{label}</BigButton>
        ))}
      </div>
      {view === 'feature' && <div className="flex flex-col gap-2.5">{AREA_IDS.map(area)}</div>}
      {view === 'book' && <div className="flex flex-col gap-2.5">{BOOK_IDS.map(bookCard)}</div>}
      {view === 'none' && (
        <>
          <Panel title={say('इनका किताब से मिलान नहीं हुआ', 'These were not checked with a book')}>
            <ul className={cn(BULLETS, 'mt-2')}>
              {NO_BOOK.map((x) => (
                <li key={x.en}><span className="font-semibold">{t(x.hi, x.en)}</span><span className="mt-0.5 block">{t(x.whyHi, x.whyEn)}</span></li>
              ))}
              <li>
                <span className="font-semibold">{num(say(`${hidden} फीचर छिपे हुए हैं`, `${hidden} features are hidden`))}</span>
                <span className="mt-0.5 block">{say('इनका पक्का स्रोत नहीं मिला। सूची: सेटिंग में "अनवेरिफ़ाइड फीचर्स"।', 'No firm source was found. The list is in Settings, under “Unverified features”.')}</span>
              </li>
            </ul>
          </Panel>
          <Panel title={say('ऐप की अपनी बातें', 'The app’s own parts')}>
            <ul className={cn(BULLETS, 'mt-2')}>
              {AREA_IDS.map((id) => ({ id, a: AREAS[id] as { hi: string; en: string; ownHi?: string; ownEn?: string } })).filter(({ a }) => a.ownHi).map(({ id, a }) => (
                <li key={id}><span className="font-semibold">{t(a.hi, a.en)}</span><span className="mt-0.5 block">{t(a.ownHi!, a.ownEn!)}</span></li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </PlusPage>
  );
};
