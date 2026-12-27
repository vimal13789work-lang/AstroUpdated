import React, { useEffect, useMemo, useState } from 'react';
import { BHAKTI_ENTRIES } from '../../data/bhaktiLibrary';
import { ESSENTIAL_MANTRA_SHLOKA_ENTRIES } from '../../data/bhaktiMantraLibrary';
import { useJapCounter } from '../../hooks/useJapCounter';
import type { AppRouteState } from '../../lib/appRouter';
import { FEATURES } from '../../lib/featureMap';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { BigButton, BottomSheet, Pills, TileGrid, useSay } from '../app/kit';
import { goTo, useTiles } from './ProPanchang';

type View = 'jap' | 'read' | 'sankalp';
const MANTRA_KEY = 'astropi_pro_mantra_v1';
const FREE = 'free';
/** छोटे, जपने लायक मंत्र: पहली पंक्ति छोटी हो */
const SHORT_MANTRAS = ESSENTIAL_MANTRA_SHLOKA_ENTRIES.map((e) => ({ id: e.id, text: (e.stanzas[0]?.lines[0] ?? '').replace(/[॥।]\s*$/, '').trim() })).filter((m) => m.text && m.text.length <= 34);

const loadMantra = (): string => {
  try {
    const id = localStorage.getItem(MANTRA_KEY);
    if (id === FREE || SHORT_MANTRAS.some((m) => m.id === id)) return id!;
  } catch {
    // ignore
  }
  return SHORT_MANTRAS[0]?.id ?? FREE;
};

export const ProSadhana: React.FC<{ onGo: (p: Partial<AppRouteState>) => void }> = ({ onGo }) => {
  const { say, num } = useSay();
  const [view, setView] = useState<View>('jap');
  const { japCount, incrementJap, resetJap } = useJapCounter();
  const [mantra, setMantra] = useState(loadMantra);
  const [choosing, setChoosing] = useState(false);
  const readTiles = useTiles('read');
  const resolveTiles = useTiles('resolve');
  const japaTiles = useTiles('japa');
  const inMala = japCount === 0 ? 0 : ((japCount - 1) % 108) + 1;
  const malas = Math.floor(japCount / 108);
  const counts = useMemo(() => BHAKTI_ENTRIES.reduce<Record<string, number>>((a, e) => ({ ...a, [e.category]: (a[e.category] ?? 0) + 1 }), {}), []);

  useEffect(() => {
    try {
      localStorage.setItem(MANTRA_KEY, mantra);
    } catch {
      // ignore
    }
  }, [mantra]);

  const bead = () => {
    incrementJap(1);
    triggerHaptic((japCount + 1) % 108 === 0 ? 'success' : 'light');
  };
  const text = SHORT_MANTRAS.find((m) => m.id === mantra)?.text ?? say('अपना मंत्र', 'Your own mantra');

  return (
    <div data-pro-sadhana className="flex flex-col gap-4 text-white">
      <Pills<View> onInk label={say('साधना', 'Sadhana')} value={view} onChange={setView} items={[{ id: 'jap', label: say('जप', 'Japa') }, { id: 'read', label: say('पाठ', 'Read') }, { id: 'sankalp', label: say('संकल्प', 'Sankalp') }]} />

      {view === 'jap' && (
        <>
          <p className="px-2 text-center text-[1.625rem] font-bold leading-snug">{text}</p>
          <button type="button" data-bead onClick={bead} aria-label={say(`अगला जप गिनें, अभी ${inMala}`, `Count the next one, now ${inMala}`)} className="relative mx-auto aspect-square w-full max-w-[330px] touch-manipulation select-none rounded-full active:scale-[0.985] transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
            <svg viewBox="0 0 320 320" aria-hidden="true" className="absolute inset-0 h-full w-full">
              {Array.from({ length: 54 }, (_, i) => {
                const a = -Math.PI / 2 + (2 * Math.PI * (i + 0.5)) / 54;
                const on = inMala >= i * 2 + 1;
                return <circle key={i} cx={160 + 142 * Math.cos(a)} cy={160 + 142 * Math.sin(a)} r={on ? 7.5 : 6} fill={on ? 'var(--app-sun)' : 'rgba(255,255,255,0.3)'} />;
              })}
              <circle cx="160" cy="18" r="11" fill="var(--app-bad-lit, #FF5C85)" />
            </svg>
            <span aria-live="polite" className="relative block text-[6.25rem] font-extrabold leading-none" style={{ fontStretch: '110%' }}>{num(inMala)}</span>
            <span className="relative block text-xl">{num(say('108 में से', 'of 108'))}</span>
            {malas > 0 && <span className="relative mt-1 block text-lg font-bold text-sun">{num(say(`${malas} माला पूरी`, `${malas} ${malas === 1 ? 'mala' : 'malas'} done`))}</span>}
          </button>
          <p className="text-center text-lg">{say('माला कहीं भी छुएँ, गिनती बढ़ेगी', 'Tap anywhere on the mala to count')}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <BigButton look="ink" onClick={() => setChoosing(true)}>{say('मंत्र बदलें', 'Change mantra')}</BigButton>
            <BigButton look="ink" onClick={resetJap}>{say('फिर से शुरू', 'Start again')}</BigButton>
          </div>
          <TileGrid cols={2} items={japaTiles} onPick={goTo(onGo)} color="border-white/20 bg-ink-soft text-white" />
        </>
      )}
      {view === 'read' && <TileGrid items={readTiles.map((t) => { const c = FEATURES.find((f) => f.id === t.id)!.go.bhaktiCategory; return { ...t, note: c && counts[c] ? num(counts[c]) : undefined }; })} onPick={goTo(onGo)} color="border-white/20 bg-ink-soft text-white" />}
      {view === 'sankalp' && <TileGrid cols={2} items={resolveTiles} onPick={goTo(onGo)} color="border-white/20 bg-ink-soft text-white" />}

      <BottomSheet open={choosing} onClose={() => setChoosing(false)} title={say('कौन सा मंत्र?', 'Which mantra?')}>
        {[...SHORT_MANTRAS, { id: FREE, text: say('अपना मंत्र', 'Your own mantra') }].map((m) => (
          <BigButton key={m.id} look={m.id === mantra ? 'solid' : 'soft'} aria-pressed={m.id === mantra} onClick={() => { setMantra(m.id); setChoosing(false); }} className="py-2 leading-snug">{m.text}</BigButton>
        ))}
      </BottomSheet>
    </div>
  );
};
