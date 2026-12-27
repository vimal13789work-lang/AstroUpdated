import React, { useState } from 'react';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { menuFor, type Look } from '../../themes';
import type { DockItem } from '../app/Dock';
import { BottomSheet, useSay } from '../app/kit';
import { LOOK_RING } from './parts';

/** मेन्यू का ग्रुप: एक ही सूची, थीम के हिसाब से नौ रूप */
export function LookTabs<T extends string>({ look, items, current, onTab, label }: { look: Look; items: DockItem<T>[]; current: T | null; onTab: (id: T) => void; label: string }) {
  const { say } = useSay();
  const [open, setOpen] = useState(false);
  const menu = menuFor(look, current);
  const go = (id: T) => { triggerHaptic('light'); setOpen(false); onTab(id); if (id === current) window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const icon = (t: DockItem<T>, on: boolean, size = 'h-[22px] w-[22px]') => <svg viewBox="0 0 24 24" className={size} fill="none" stroke="currentColor" strokeWidth={on ? 1.9 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>;
  const props = (t: DockItem<T>) => ({ type: 'button' as const, 'aria-current': t.id === current ? ('page' as const) : undefined, onClick: () => go(t.id) });
  const cols = { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` };
  const safe = 'env(safe-area-inset-bottom)';

  if (menu === 'cells')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid divide-x divide-line border-t border-line bg-ink">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('flex min-h-[60px] flex-col items-center justify-center gap-1 text-[0.8125rem] leading-tight', LOOK_RING, on ? 'bg-solid font-semibold text-solid-fg' : 'font-medium text-text')}>{icon(t, on)}{t.label}</button>; })}
      </nav>
    );
  if (menu === 'orbs') {
    const mid = Math.floor(items.length / 2);
    return (
      <nav aria-label={label} style={{ ...cols, marginBottom: `calc(0.5rem + ${safe})` }} className="mx-3 grid items-end rounded-[34px] border border-line bg-sheet px-1.5 py-1.5">
        {items.map((t, i) => {
          const on = t.id === current;
          const big = i === mid;
          return (
            <button key={t.id} {...props(t)} className={cn('flex flex-col items-center gap-0.5 rounded-full text-[0.75rem] leading-tight', LOOK_RING, on ? 'font-semibold text-text' : 'font-medium text-dim')}>
              <span className={cn('flex items-center justify-center rounded-full', big ? '-mt-7 h-[60px] w-[60px] border-4 border-page' : 'h-10 w-10', on ? 'bg-solid text-solid-fg' : 'bg-tint text-text')}>{icon(t, on, big ? 'h-7 w-7' : undefined)}</span>
              {t.label}
            </button>
          );
        })}
      </nav>
    );
  }
  if (menu === 'tabs')
    return (
      <nav aria-label={label} style={{ paddingTop: 'env(safe-area-inset-top)' }} className="flex justify-between border-b border-line bg-ink px-2">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('min-h-[46px] border-b-[3px] px-2 text-[min(1rem,4.1vw)] leading-tight', LOOK_RING, on ? 'border-sun font-semibold text-text' : 'border-transparent font-medium text-dim')}>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'side')
    return (
      <nav aria-label={label} className="flex flex-col gap-1">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('flex h-[min(6.25rem,15dvh)] w-9 items-center justify-center rounded-l-lg border border-r-0 text-[0.9375rem] leading-none [writing-mode:vertical-rl]', LOOK_RING, on ? 'border-solid bg-solid font-semibold text-solid-fg' : 'border-line bg-tint text-text')}>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'fab')
    return (
      <>
        <nav aria-label={label} className="pointer-events-none flex justify-start px-4" style={{ paddingBottom: `calc(1rem + ${safe})` }}>
          <button type="button" data-menu-open aria-haspopup="dialog" onClick={() => { triggerHaptic('light'); setOpen(true); }} className={cn('pointer-events-auto flex h-14 items-center gap-2 rounded-full bg-text pl-4 pr-5 text-base font-semibold text-page shadow-[0_4px_16px_rgba(0,0,0,0.25)]', LOOK_RING)}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
            {items.find((t) => t.id === current)?.label ?? say('मेन्यू', 'Menu')}
          </button>
        </nav>
        <BottomSheet open={open} onClose={() => setOpen(false)} title={say('कहाँ जाना है?', 'Where to?')}>
          <div className="flex flex-col gap-2">
            {items.map((t, i) => { const on = t.id === current; return <button key={t.id} {...props(t)} style={{ backgroundColor: `var(--story-${(i % 5) + 1})`, color: `var(--story-${(i % 5) + 1}-fg)` }} className={cn('flex min-h-[60px] items-center gap-3 rounded-2xl px-4 text-xl font-bold', LOOK_RING)}>{icon(t, on, 'h-7 w-7')}<span className="flex-1 text-left">{t.label}</span>{on && <span className="text-base font-medium">{say('यहीं हैं', 'Here')}</span>}</button>; })}
          </div>
        </BottomSheet>
      </>
    );
  if (menu === 'chips')
    return (
      <nav aria-label={label} style={{ paddingBottom: `calc(0.5rem + ${safe})` }} className="no-scrollbar flex justify-between gap-1 overflow-x-auto border-t border-line bg-ink px-2 pt-2">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('min-h-[44px] shrink-0 rounded-full border px-[min(0.8rem,3vw)] text-[min(0.9375rem,3.9vw)] leading-none', LOOK_RING, on ? 'border-solid bg-solid font-semibold text-solid-fg' : 'border-line bg-sheet font-medium text-text')}>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'arches')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid items-end gap-1 border-t-4 border-solid bg-page px-1.5 pt-1">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('flex flex-col items-center justify-center gap-0.5 rounded-t-[50%_1.75rem] px-0.5 pb-1.5 text-[0.8125rem] leading-tight', LOOK_RING, on ? '-mt-4 min-h-[72px] bg-solid pt-3 font-semibold text-solid-fg' : 'min-h-[58px] bg-tint pt-2 font-medium text-text')}>{icon(t, on)}{t.label}</button>; })}
      </nav>
    );
  if (menu === 'swell')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid bg-sheet px-1 pt-1.5">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[0.8125rem] leading-tight', LOOK_RING, on ? 'font-bold text-solid' : 'font-medium text-dim')}>{on && <svg viewBox="0 0 80 18" className="absolute -top-[21px] h-[18px] w-20 text-sheet" aria-hidden="true"><path d="M0 18C18 18 22 2 40 2S62 18 80 18Z" fill="currentColor" /></svg>}<span className={cn('relative', on && '-mt-2.5')}>{icon(t, on, on ? 'h-[27px] w-[27px]' : undefined)}</span>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'stops')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid border-t border-line bg-page">
        {items.map((t, i) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('relative flex min-h-[60px] flex-col items-center gap-1 pt-2 text-[0.8125rem] leading-tight', LOOK_RING, on ? 'font-bold text-text' : 'font-medium text-dim')}><i aria-hidden="true" className={cn('absolute top-[19px] h-1.5 bg-solid', i === 0 ? 'left-1/2 right-0' : i === items.length - 1 ? 'left-0 right-1/2' : 'inset-x-0')} /><span className={cn('relative flex items-center justify-center rounded-full border-[3px] border-solid', on ? 'h-7 w-7 bg-solid text-solid-fg' : 'mb-1.5 mt-1 h-[18px] w-[18px] bg-page')}>{on && icon(t, on, 'h-[17px] w-[17px]')}</span>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'grow')
    return (
      <nav aria-label={label} style={{ marginBottom: `calc(0.5rem + ${safe})` }} className="mx-3 flex items-center justify-between gap-1 rounded-[20px] border border-line bg-sheet p-1.5">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} aria-label={t.label} className={cn('flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] text-base font-bold leading-tight', LOOK_RING, on ? 'shrink-0 bg-solid px-[min(1rem,3.6vw)] text-solid-fg' : 'min-w-0 flex-1 text-text')}>{icon(t, on, 'h-6 w-6')}{on && t.label}</button>; })}
      </nav>
    );
  if (menu === 'words')
    return (
      <nav aria-label={label} style={{ paddingBottom: safe }} className="flex justify-between border-t-2 border-text bg-page px-2">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('min-h-[54px] px-1.5 text-[min(1.0625rem,4.4vw)] leading-tight', LOOK_RING, on ? 'font-extrabold text-sun underline decoration-[3px] underline-offset-[7px]' : 'font-medium text-text')}>{t.label}</button>; })}
      </nav>
    );
  if (menu === 'petals')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid border-t border-line bg-sheet px-1.5 pt-1.5">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('mb-1.5 flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[0.8125rem] leading-tight', LOOK_RING, on ? 'rounded-[26px_5px_26px_5px] bg-solid font-semibold text-solid-fg' : 'rounded-xl font-medium text-dim')}>{icon(t, on)}{t.label}</button>; })}
      </nav>
    );
  if (menu === 'dots')
    return (
      <nav aria-label={label} style={{ ...cols, paddingBottom: safe }} className="grid bg-page px-1 shadow-[0_-14px_18px_-6px_var(--app-page)]">
        {items.map((t) => { const on = t.id === current; return <button key={t.id} {...props(t)} className={cn('flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-lg text-[0.8125rem] leading-tight', LOOK_RING, on ? 'font-bold text-text' : 'font-medium text-dim')}>{icon(t, on, 'h-6 w-6')}{t.label}<i aria-hidden="true" className={cn('h-1 w-1 rounded-full', on ? 'bg-sun' : 'bg-transparent')} /></button>; })}
      </nav>
    );
  const float = menu === 'float';
  return (
    <nav aria-label={label} style={cols} className={cn('grid', float ? 'mx-3 mb-[calc(0.5rem+env(safe-area-inset-bottom))] rounded-[22px] border border-line bg-tint px-1 py-1' : 'border-t border-line bg-sheet px-1 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1')}>
      {items.map((t) => {
        const on = t.id === current;
        return (
          <button key={t.id} {...props(t)} className={cn('flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[0.8125rem] leading-tight', LOOK_RING, on ? cn('font-semibold', float ? 'text-sun' : 'text-text') : 'font-medium text-dim')}>
            <span className={cn('flex h-[30px] w-[46px] items-center justify-center rounded-lg', on && !float && 'bg-solid text-solid-fg')}>{icon(t, on)}</span>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}
