import React from 'react';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import type { Look } from '../../themes';
import type { DockItem } from '../app/Dock';
import { LOOK_RING } from './parts';

/** block = पूरी पट्टी, चुना हुआ चिह्न भरे डिब्बे में; float = तैरती पट्टी */
export function LookTabs<T extends string>({ look, items, current, onTab, label }: { look: Look; items: DockItem<T>[]; current: T | null; onTab: (id: T) => void; label: string }) {
  const float = look.dock === 'float';
  return (
    <nav aria-label={label} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className={cn('grid', float ? 'mx-3 mb-[calc(0.5rem+env(safe-area-inset-bottom))] rounded-[22px] border border-line bg-tint px-1 py-1' : 'border-t border-line bg-sheet px-1 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1')}>
      {items.map((t) => {
        const on = t.id === current;
        return (
          <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => { triggerHaptic('light'); onTab(t.id); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn('flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[0.8125rem] leading-tight', LOOK_RING, on ? cn('font-semibold', float ? 'text-sun' : 'text-text') : 'font-medium text-dim')}>
            <span className={cn('flex h-[30px] w-[46px] items-center justify-center rounded-lg', on && !float && 'bg-solid text-solid-fg')}>
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={on ? 1.9 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
            </span>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}
