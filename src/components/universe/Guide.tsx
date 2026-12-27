/** समझाने और रास्ता दिखाने वाले पन्ने: परतों की सूची, नज़ारे, इस स्क्रीन की मदद, पहली बार का सवाल और तीन कदम का परिचय। */
import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Heart, HelpCircle, Star, Trash2, Volume2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import type { LayerId, Layers, Pick } from './draw';
import { crowd, info, LAYERS, POWERS, stripOrder, VIEWS, WHAT, WORDS, type LookPrefs, type OwnView, type Power, type StripId, type View, type WhatId, type Word } from './layers';
import { LAYER_ICON } from './LayerStrip';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
const BTN = cn('inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-sheet px-3 text-base font-bold text-text disabled:opacity-40', RING);
const Dot: React.FC<{ color: string }> = ({ color }) => <span aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 rounded-full border border-black/40" style={{ background: color }} />;
const Switch: React.FC<{ on: boolean; label: string; onClick: () => void; id: string }> = ({ on, label, onClick, id }) => <button type="button" role="switch" data-switch={id} aria-checked={on} aria-label={label} onClick={onClick} className={cn('flex h-11 w-14 shrink-0 items-center justify-center rounded-full', RING)}><span className={cn('flex h-7 w-12 items-center rounded-full border p-0.5', on ? 'justify-end border-solid bg-solid' : 'justify-start border-line bg-tint')}><span className={cn('h-5 w-5 rounded-full', on ? 'bg-solid-fg' : 'bg-dim')} /></span></button>;
export const realWord = (r: 'real' | 'calc' | 'aid', isEn: boolean) => ({ real: ['आसमान में सच में है', 'Really in the sky'], calc: ['गिनती से बना, आँख से नहीं दिखता', 'Worked out, not visible'], aid: ['पहचान की मदद', 'A drawing to help'] })[r][isEn ? 1 : 0];

/* ------------------------------ परतों की पूरी सूची ------------------------------ */
export const LayersSheet: React.FC<{ look: LookPrefs; layers: Layers; onToggle: (id: LayerId) => void; onSolo: (id: StripId) => void; onPower: (id: StripId, v: number) => void; onFav: (id: StripId) => void; onMove: (id: StripId, by: -1 | 1) => void }> = ({ look, layers, onToggle, onSolo, onPower, onFav, onMove }) => {
  const { isEn, say } = useSay();
  const [open, setOpen] = useState<StripId | null>(null);
  const order = stripOrder(look);
  return (
    <div data-layer-list>
      <p className="mb-1 text-base leading-snug text-dim">{say('नाम छूकर गाढ़ापन, क्रम और बाकी विकल्प खोलें।', 'Tap a name for strength, order and more.')}</p>
      <ul className="divide-y divide-line">
        {order.map((id) => {
          const l = info(id);
          const fav = look.favs.includes(id);
          const list = fav ? order.filter((q) => look.favs.includes(q)) : order.filter((q) => !look.favs.includes(q));
          return (
            <li key={id} data-row={id} className="py-1.5">
              <div className="flex items-start gap-2">
                <button type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)} className={cn('flex min-w-0 flex-1 items-start gap-3 py-1 text-left', RING)}>
                  <Dot color={l.color} />
                  <span className="min-w-0"><b className="flex items-center gap-1.5 text-lg leading-snug">{isEn ? l.en : l.hi}{fav && <Star className="h-4 w-4 fill-current" aria-label={say('पसंदीदा', 'Favourite')} />}</b><span className="block text-base leading-snug text-dim">{isEn ? l.textEn : l.textHi}</span></span>
                </button>
                <Switch id={id} on={layers[id]} label={isEn ? l.en : l.hi} onClick={() => onToggle(id)} />
              </div>
              {open === id && (
                <div className="mt-1 flex flex-col gap-2 pb-2 pl-7">
                  {id !== 'names' && id !== 'light' && id !== 'ground' && <div className="flex items-center gap-2"><span className="w-20 shrink-0 text-base">{say('गाढ़ापन', 'Strength')}</span><div className="grid flex-1 grid-cols-3 gap-1.5">{POWERS.map((v, i) => <button key={v} type="button" data-power={i} aria-pressed={(look.power[id] ?? 1) === v} onClick={() => onPower(id, v)} className={cn('min-h-[44px] rounded-xl border px-1 text-base', RING, (look.power[id] ?? 1) === v ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line')}>{[say('हल्का', 'Light'), say('मध्यम', 'Medium'), say('तेज़', 'Strong')][i]}</button>)}</div></div>}
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" data-only onClick={() => onSolo(id)} className={BTN}>{say('सिर्फ़ यही', 'Only this')}</button>
                    <button type="button" data-fav aria-pressed={fav} onClick={() => onFav(id)} className={BTN}><Heart className={cn('h-5 w-5', fav && 'fill-current')} aria-hidden="true" />{fav ? say('आगे से हटाएँ', 'Unpin') : say('सबसे आगे', 'Pin first')}</button>
                    <button type="button" data-move="up" disabled={list[0] === id} onClick={() => onMove(id, -1)} className={BTN}><ArrowUp className="h-5 w-5" aria-hidden="true" />{say('ऊपर', 'Up')}</button>
                    <button type="button" data-move="down" disabled={list.at(-1) === id} onClick={() => onMove(id, 1)} className={BTN}><ArrowDown className="h-5 w-5" aria-hidden="true" />{say('नीचे', 'Down')}</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {([['mark', say('बीच का निशान और तीर', 'Centre mark and pointer')], ['red', say('नाइट मोड: लाल स्क्रीन', 'Night mode: red screen')]] as ['mark' | 'red', string][]).map(([id, t]) => <li key={id} className="flex items-center gap-2 py-1.5"><span className="flex-1 pl-7 text-lg font-bold">{t}</span><Switch id={id} on={layers[id]} label={t} onClick={() => onToggle(id)} /></li>)}
      </ul>
    </div>
  );
};

/* ------------------------------ नज़ारे ------------------------------ */
export const ViewsSheet: React.FC<{ now: string | null; good: string; own: OwnView[]; mode: string; modes: { id: string; label: string; icon: React.ReactNode }[]; onMode: (id: string) => void; onView: (v: View | OwnView) => void; onSave: (name: string) => void; onDrop: (id: string) => void }> = ({ now, good, own, mode, modes, onMode, onView, onSave, onDrop }) => {
  const { isEn, say } = useSay();
  const [name, setName] = useState('');
  return (
    <div data-views className="flex flex-col gap-4">
      <section><h3 className="text-xl font-bold">{say('कैसे देखें', 'How to look')}</h3><div className="mt-1.5 grid grid-cols-3 gap-2">{modes.map((m) => <button key={m.id} type="button" data-mode={m.id} aria-pressed={mode === m.id} onClick={() => onMode(m.id)} className={cn('flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-xl border px-1 text-base leading-tight', RING, mode === m.id ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet')}>{m.icon}{m.label}</button>)}</div></section>
      <section><h3 className="text-xl font-bold">{say('क्या देखना है', 'What to see')}</h3>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {[...VIEWS].sort((a, b) => Number(b.id === good) - Number(a.id === good)).map((v) => <button key={v.id} type="button" data-view={v.id} aria-pressed={now === v.id} onClick={() => onView(v)} className={cn('min-h-[72px] rounded-xl border px-3 py-2 text-left', RING, now === v.id ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-sheet')}><b className="block text-lg leading-tight">{isEn ? v.en : v.hi}</b><span className={cn('block text-[0.9375rem] leading-snug', now !== v.id && 'text-dim')}>{isEn ? v.textEn : v.textHi}</span>{v.id === good && <span className="mt-1 inline-block rounded-full bg-sun px-2 text-[0.8125rem] font-bold text-sun-fg">{say('अभी के लिए अच्छा', 'Good right now')}</span>}</button>)}
        </div>
      </section>
      <section><h3 className="text-xl font-bold">{say('मेरे नज़ारे', 'My views')}</h3>
        {own.length > 0 && <ul className="mt-1 divide-y divide-line">{own.map((v) => <li key={v.id} className="flex items-center gap-1"><button type="button" data-own={v.id} aria-pressed={now === v.id} onClick={() => onView(v)} className={cn('min-h-[52px] min-w-0 flex-1 text-left text-lg font-bold', RING)}>{v.name}<span className="block text-base font-normal text-dim">{v.on.map((id) => (isEn ? info(id).en : info(id).hi)).join(', ')}</span></button><button type="button" onClick={() => onDrop(v.id)} aria-label={say(`${v.name} हटाएँ`, `Remove ${v.name}`)} className={cn('flex h-12 w-12 items-center justify-center rounded-full', RING)}><Trash2 className="h-5 w-5" aria-hidden="true" /></button></li>)}</ul>}
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onSave(name.trim().slice(0, 24)); setName(''); } }}><input data-view-name value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label={say('नज़ारे का नाम', 'Name of the view')} placeholder={say('अभी वाला, नाम देकर रखें', 'Name the current view')} className={cn('min-h-[48px] min-w-0 flex-1 rounded-xl border border-line bg-sheet px-3 text-lg', RING)} /><button type="submit" disabled={!name.trim()} className={BTN}>{say('सहेजें', 'Save')}</button></form>
      </section>
    </div>
  );
};

/* ------------------------------ इस स्क्रीन की मदद ------------------------------ */
export interface Item { pick: Pick; name: string; eye: string; seen: boolean }
export const HelpSheet: React.FC<{ here: string; layers: Layers; items: Item[]; canSpeak: boolean; mouse: boolean; onWhat: () => void; onSpeak: () => void; onGo: (p: Pick) => void; onIntro: () => void }> = ({ here, layers, items, canSpeak, mouse, onWhat, onSpeak, onGo, onIntro }) => {
  const { isEn, say, num } = useSay();
  const [word, setWord] = useState<Word | null>(null);
  const on = LAYERS.filter((l) => layers[l.id] && l.id !== 'names' && l.id !== 'ground');
  const moves: [string, string][] = [
    [mouse ? say('खींचें', 'Drag') : say('उँगली से खींचें', 'Drag'), say('आसमान घूमेगा', 'turns the sky')],
    [mouse ? say('स्क्रॉल', 'Scroll') : say('दो उँगली फैलाएँ', 'Pinch'), say('पास या दूर', 'zooms in or out')],
    [say('किसी चीज़ या रेखा को छुएँ', 'Tap a thing or a line'), say('उसका मतलब', 'tells you what it is')],
    [say('खाली जगह छुएँ', 'Tap empty sky'), say('बटन छिपें या दिखें', 'hides or shows the buttons')],
    [say('खाली जगह दो बार छुएँ', 'Double-tap empty sky'), say('ज़ूम पहले जैसा', 'resets the zoom')],
    [say('परत को देर तक दबाएँ', 'Hold a layer'), say('सिर्फ़ वही दिखे; फिर दबाएँ तो पहले जैसा', 'shows only that; hold again to go back')],
    [say('परत पट्टी नीचे खींचें', 'Pull the strip down'), say('पट्टी छिपे', 'hides it')],
    [say('नीचे के 5 बटनों पर दाएँ-बाएँ खिसकाएँ', 'Swipe the 5 buttons sideways'), say('अगला नज़ारा', 'goes to the next view')],
  ];
  return (
    <div data-help-sheet className="flex flex-col gap-5">
      <div><p className="text-lg font-semibold leading-snug">{num(here)}</p>
        <div className="mt-2 grid grid-cols-2 gap-2"><button type="button" data-what-start onClick={onWhat} className={BTN}><HelpCircle className="h-5 w-5" aria-hidden="true" />{say('यह क्या है?', 'What is this?')}</button>{canSpeak && <button type="button" data-speak-all onClick={onSpeak} className={BTN}><Volume2 className="h-5 w-5" aria-hidden="true" />{say('सब सुनाओ', 'Read it aloud')}</button>}</div></div>
      <section data-legend><h3 className="text-xl font-bold">{say('रंगों का मतलब', 'What the colours mean')}</h3>
        <ul className="mt-1 flex flex-col gap-2.5">{on.map((l) => <li key={l.id} className="flex items-start gap-3"><Dot color={l.color} /><div className="min-w-0"><b className="text-lg leading-snug">{isEn ? l.en : l.hi}</b> <span className="text-[0.9375rem] text-dim">{realWord(l.real, isEn)}</span><p className="text-base leading-snug">{isEn ? l.textEn : l.textHi}</p>{l.keys?.map(([c, hi, en]) => <p key={hi} className="mt-1 flex items-start gap-2 text-base leading-snug"><Dot color={c} />{isEn ? en : hi}</p>)}</div></li>)}</ul>
      </section>
      <section><h3 className="text-xl font-bold">{say('अभी स्क्रीन पर', 'On screen now')}</h3>
        {items.length ? <ul data-on-screen className="mt-1 divide-y divide-line">{items.map((q) => <li key={JSON.stringify(q.pick)}><button type="button" onClick={() => onGo(q.pick)} className={cn('flex min-h-[48px] w-full items-center gap-3 text-left', RING)}>{q.seen ? <Eye className="h-5 w-5 shrink-0" aria-hidden="true" /> : <EyeOff className="h-5 w-5 shrink-0 text-dim" aria-hidden="true" />}<b className="text-lg">{q.name}</b><span className="ml-auto text-right text-[0.9375rem] leading-tight text-dim">{q.eye}</span></button></li>)}</ul> : <p className="text-base text-dim">{say('यहाँ अभी कोई नाम वाली चीज़ नहीं। आसमान घुमाएँ या कोई परत चालू करें।', 'Nothing named here. Turn the sky or switch on a layer.')}</p>}
      </section>
      <section><h3 className="text-xl font-bold">{say('कैसे चलाएँ', 'How to use it')}</h3><dl className="mt-1 flex flex-col gap-1.5 text-base leading-snug">{moves.map(([a, b]) => <div key={a}><dt className="inline font-bold">{a}: </dt><dd className="inline">{b}</dd></div>)}</dl></section>
      <section><h3 className="text-xl font-bold">{say('कठिन शब्द', 'Hard words')}</h3><div className="mt-1.5 flex flex-wrap gap-2">{WORDS.map((q) => <button key={q.id} type="button" data-word={q.id} aria-pressed={word?.id === q.id} onClick={() => setWord(word?.id === q.id ? null : q)} className={cn('min-h-[44px] rounded-full border px-3.5 text-base', RING, word?.id === q.id ? 'border-solid bg-solid font-bold text-solid-fg' : 'border-line bg-sheet')}>{isEn ? q.en : q.hi}</button>)}</div>{word && <p data-word-text aria-live="polite" className="mt-2 text-lg leading-snug"><b>{isEn ? word.en : word.hi}:</b> {num(isEn ? word.textEn : word.textHi)}</p>}</section>
      <button type="button" data-intro onClick={onIntro} className={BTN}>{say('परिचय फिर से देखें', 'See the introduction again')}</button>
    </div>
  );
};

/* ------------------------------ एक चीज़ का मतलब ------------------------------ */
export type Card = { kind: 'what'; id: WhatId } | { kind: 'word'; word: Word } | { kind: 'pick'; title: string; text: string; pick: Pick };
const SKY = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
export const WhatCard: React.FC<{ card: Card; layers: Layers; onOff: (id: StripId) => void; onMore: (p: Pick) => void; onClose: () => void }> = ({ card, layers, onOff, onMore, onClose }) => {
  const { isEn, say, num } = useSay();
  const w = card.kind === 'what' ? WHAT[card.id] : null;
  const title = w ? (isEn ? w.en : w.hi) : card.kind === 'word' ? (isEn ? card.word.en : card.word.hi) : card.kind === 'pick' ? card.title : '';
  const text = w ? (isEn ? w.textEn : w.textHi) : card.kind === 'word' ? (isEn ? card.word.textEn : card.word.textHi) : card.kind === 'pick' ? card.text : '';
  const layer = w?.layer ?? null;
  const btn = cn('min-h-[44px] flex-1 rounded-full px-3 text-base font-bold', SKY);
  return (
    <section data-what={card.kind === 'what' ? card.id : card.kind} role="dialog" aria-label={title} className="absolute inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-[480px] rounded-[20px] border border-white/[0.18] bg-[#0A1024]/[0.97] p-3.5 text-white shadow-[0_10px_36px_rgba(0,0,0,.6)]">
      <h2 className="flex items-start gap-2 text-lg font-bold leading-snug text-[#FFC93C]">{layer && <Dot color={info(layer).color} />}{title}</h2>
      <p aria-live="polite" className="mt-0.5 text-base leading-snug">{num(text)}</p>
      {w && <p className="mt-1 text-[0.9375rem] text-[#CFD8F5]">{realWord(w.real, isEn)}</p>}
      <div className="mt-2.5 flex gap-2">
        {layer && layers[layer] && <button type="button" data-layer-off onClick={() => onOff(layer)} className={cn(btn, 'bg-white/[0.14]')}>{isEn ? `Turn off ${info(layer).en}` : `"${info(layer).hi}" बंद करें`}</button>}
        {card.kind === 'pick' && <button type="button" onClick={() => onMore(card.pick)} className={cn(btn, 'bg-white/[0.14]')}>{say('पूरी जानकारी', 'Full details')}</button>}
        <button type="button" data-what-close onClick={onClose} className={cn(btn, 'bg-[#FFC93C] text-[#141B4D]')}>{say('समझ गए', 'Got it')}</button>
      </div>
    </section>
  );
};

/* ------------------------------ पहली बार ------------------------------ */
export const FirstChoice: React.FC<{ onPick: (id: string) => void; onSkip: () => void }> = ({ onPick, onSkip }) => {
  const { say } = useSay();
  const list: [string, StripId, string, string][] = [
    ['simple', 'planets', say('ग्रह और तारे', 'Planets and stars'), say('अभी आसमान में क्या है', 'What is up there now')],
    ['naks', 'naks', say('नक्षत्र', 'Nakshatras'), say('27 नक्षत्र पहचानें', 'Learn the 27')],
    ['chart', 'me', say('मेरी कुंडली', 'My chart'), say('मेरे ग्रह आसमान में कहाँ', 'Where my planets are')],
    ['today', 'panch', say('आज का पंचांग', 'Today’s panchang'), say('तिथि, राहु काल, होरा', 'Tithi, Rahu Kaal, hora')],
  ];
  return (
    <div data-first role="dialog" aria-label={say('क्या देखना है?', 'What do you want to see?')} className="absolute inset-0 z-30 flex items-center justify-center bg-[#04060C]/70 p-4 text-white">
      <div className="w-full max-w-[420px]">
        <h2 className="text-center text-2xl font-bold leading-snug">{say('क्या देखना है?', 'What do you want to see?')}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">{list.map(([id, icon, t, sub]) => <button key={id} type="button" data-first-pick={id} onClick={() => onPick(id)} className={cn('flex min-h-[128px] flex-col items-start justify-between rounded-2xl border border-white/25 bg-[#0E1530] p-3.5 text-left [&>span:first-child>svg]:h-8 [&>span:first-child>svg]:w-8', SKY)}><span style={{ color: info(icon).color }} aria-hidden="true">{LAYER_ICON[icon]}</span><span><b className="block text-lg leading-tight">{t}</b><span className="block text-[0.9375rem] leading-snug text-[#CFD8F5]">{sub}</span></span></button>)}</div>
        <button type="button" data-first-skip onClick={onSkip} className={cn('mt-3 min-h-[46px] w-full rounded-full text-base font-semibold', SKY)}>{say('जैसा है वैसा ही रखें', 'Keep it as it is')}</button>
        <p className="text-center text-[0.9375rem] text-[#CFD8F5]">{say('इसे कभी भी "नज़ारे" से बदल सकते हैं।', 'You can change this any time in Views.')}</p>
      </div>
    </div>
  );
};
export const Coach: React.FC<{ step: 1 | 2 | 3; onNext: () => void; onEnd: () => void }> = ({ step, onNext, onEnd }) => {
  const { say, num } = useSay();
  const text = [
    [say('परतें: एक बार छुएँ', 'Layers: tap once'), say('नीचे हर नाम एक परत है। छूते ही चालू, फिर छूते ही बंद। जितनी चाहें उतनी साथ चलाएँ।', 'Each name below is a layer. Tap to turn it on, tap again for off. Use as many as you like.')],
    [say('सिर्फ़ एक देखनी हो? दबाकर रखें', 'Want just one? Hold it'), say('परत को देर तक दबाएँ तो बाकी सब हट जाएँगी। फिर दबाएँ तो सब वापस।', 'Hold a layer and the rest go away. Hold again to bring them back.')],
    [say('क्या देख रहे हैं, ऊपर लिखा है', 'The top line says what you see'), say('ऊपर की लाइन बताती है आप किधर और क्या देख रहे हैं। कुछ समझ न आए तो "?" दबाएँ।', 'The line on top says where and what you are looking at. Not sure of something? Press “?”.')],
  ][step - 1];
  return (
    <section data-coach-card={step} role="dialog" aria-label={text[0]} className="absolute inset-x-5 top-[36%] z-30 mx-auto max-w-[400px] rounded-2xl border border-[#FFC93C]/60 bg-[#0E1530] p-4 text-white shadow-[0_10px_36px_rgba(0,0,0,.6)]">
      <p className="text-[0.9375rem] text-[#CFD8F5]">{num(`${step}/3`)}</p>
      <h2 className="text-xl font-bold leading-snug">{text[0]}</h2><p aria-live="polite" className="mt-1 text-lg leading-snug">{text[1]}</p>
      <div className="mt-3 flex justify-between gap-2"><button type="button" onClick={onEnd} className={cn('min-h-[46px] rounded-full px-3 text-base', SKY)}>{step < 3 ? say('छोड़ें', 'Skip') : ''}</button><button type="button" data-coach-next onClick={onNext} className={cn('min-h-[46px] rounded-full bg-[#FFC93C] px-6 text-base font-bold text-[#141B4D]', SKY)}>{step < 3 ? say('आगे', 'Next') : say('शुरू करें', 'Start')}</button></div>
    </section>
  );
};
export const lightenOthers = (layers: Layers, power: Power, keep: StripId | null): Power => ({ ...power, ...Object.fromEntries(crowd(layers).filter((id) => id !== keep && id !== 'planets').map((id) => [id, POWERS[0]])), ...(keep ? { [keep]: 1 } : {}) });
