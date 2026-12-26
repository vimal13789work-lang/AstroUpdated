import React from 'react';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import type { DockItem } from '../app/Dock';

/** काली पट्टी, बीच का टैब ऊपर उठा हुआ सोने का गोला */
export function GoldTabs<T extends string>({ items, current, onTab, label }: { items: DockItem<T>[]; current: T | null; onTab: (id: T) => void; label: string }) {
  const middle = Math.floor(items.length / 2);
  return (
    <nav aria-label={label} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className="grid rounded-t-2xl border-t border-line bg-black px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-text">
      {items.map((t, i) => {
        const on = t.id === current;
        const raised = i === middle;
        return (
          <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => { triggerHaptic('light'); onTab(t.id); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn('flex min-h-[64px] flex-col items-center justify-end gap-1 rounded-xl pb-1.5 text-[0.875rem] leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun', on ? 'font-bold text-sun' : 'font-medium text-dim')}>
            <span className={cn('flex items-center justify-center', raised ? '-mt-6 h-[58px] w-[58px] rounded-full border-2 border-[#D9B96C] shadow-[0_0_18px_rgba(217,185,108,0.35)]' : 'h-7', raised && (on ? 'gold-metal text-sun-fg' : 'bg-[#1D1724] text-sun'))}>
              <svg viewBox="0 0 24 24" className={raised ? 'h-8 w-8' : 'h-7 w-7'} fill={on && !raised ? 'currentColor' : 'none'} fillOpacity={0.28} stroke="currentColor" strokeWidth={on ? 2.1 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
            </span>
            {t.label}
          </button>
        );
      })}
    </nav>
  );
}
