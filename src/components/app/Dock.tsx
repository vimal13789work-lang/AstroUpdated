import React from 'react';
import { X } from 'lucide-react';
import { doneSwipeHint, useSwipeHint, useSwipeOn } from '../../lib/gesturePrefs';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useAppSettings } from '../../context/AppSettingsContext';
import { menuFor } from '../../themes';
import { LookTabs } from '../look/LookTabs';
import { GoldTabs } from '../gold/GoldDock';
import { useSay } from './kit';

export interface DockItem<T extends string> { id: T; label: string; icon: React.ReactNode }

/** नीचे के टैब, दोनों मोड में एक ही; खुले टैब को दोबारा छूने पर पन्ना ऊपर */
export function Dock<T extends string>({ items, current, onTab, onInk = false, className }: { items: DockItem<T>[]; current: T | null; onTab: (id: T) => void; onInk?: boolean; className?: string }) {
  const { say } = useSay();
  const hint = useSwipeHint();
  const swipe = useSwipeOn();
  const { goldLook, look } = useAppSettings();
  const menu = look ? menuFor(look, current) : null;
  return (
    <div data-dock={menu ?? ''} className={cn('fixed z-40 print:hidden', menu === 'tabs' ? 'inset-x-0 top-0' : menu === 'side' ? 'right-0 top-[max(5.5rem,14dvh)]' : menu === 'fab' ? 'pointer-events-none inset-x-0 bottom-0' : 'inset-x-0 bottom-0', menu === 'side' ? 'md:hidden' : className)}>
      {hint && swipe && current && menu !== 'tabs' && menu !== 'side' && (
        <div data-swipe-hint className={cn(goldLook ? 'mb-8' : 'mb-2', 'mx-auto hidden w-[calc(100%-2.5rem)] max-w-[420px] items-center gap-3 rounded-xl border border-white/20 bg-ink py-1 pl-4 pr-1 text-white shadow-lg [@media(pointer:coarse)]:flex')}>
          <svg viewBox="0 0 48 20" className="h-5 w-12 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4l-6 6 6 6M40 4l6 6-6 6M2 10h12M46 10H34" /><circle cx="24" cy="10" r="4" fill="currentColor" /></svg>
          <p className="min-w-0 flex-1 text-base leading-snug">{say('बाएँ या दाएँ स्वाइप करके टैब बदलें', 'Swipe left or right to change tabs')}</p>
          <button type="button" onClick={doneSwipeHint} aria-label={say('ठीक है', 'OK')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
      )}
      {look ? <LookTabs look={look} items={items} current={current} onTab={onTab} label={say('मुख्य मेन्यू', 'Main menu')} /> : goldLook ? <GoldTabs items={items} current={current} onTab={onTab} label={say('मुख्य मेन्यू', 'Main menu')} /> : <nav aria-label={say('मुख्य मेन्यू', 'Main menu')} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className={cn('grid px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]', onInk ? 'border-t border-white/20 bg-ink text-white' : 'border-t border-line bg-sheet text-text')}>
        {items.map((t) => {
          const on = t.id === current;
          return (
            <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => { triggerHaptic('light'); onTab(t.id); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn('relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-xl pt-1.5 text-[0.875rem] leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun', on ? 'font-bold' : cn('font-medium', onInk ? 'text-white/85' : 'text-dim'))}>
              {on && <span aria-hidden="true" className={cn('absolute inset-x-[22%] top-[-1px] h-[3px] rounded-b-sm', onInk ? 'bg-sun' : 'bg-solid')} />}
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={on ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
              {t.label}
            </button>
          );
        })}
      </nav>}
    </div>
  );
}
