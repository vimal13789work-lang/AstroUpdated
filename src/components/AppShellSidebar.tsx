import React from 'react';
import { PanelLeftClose, PanelLeftOpen, Settings, Sun } from 'lucide-react';
import type { AppRouteState } from '../lib/appRouter';
import { FEATURES } from '../lib/featureMap';
import { cn } from '../lib/utils';
import type { WorkspaceTabId } from '../types/navigation';
import { useSay } from './app/kit';
import { DOCK, dockTabOf } from './pro/ProChrome';

/** बड़ी स्क्रीन की बाईं पट्टी: वही पाँच टैब जो फ़ोन पर नीचे हैं */
export const AppShellSidebar: React.FC<{
  activeTab: WorkspaceTabId;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onGo: (patch: Partial<AppRouteState>) => void;
}> = ({ activeTab, collapsed, onToggleCollapsed, onGo }) => {
  const { isEn, say } = useSay();
  const current = dockTabOf(activeTab);
  const quick = ['v-3d', 'k-milan', 'p-calendar', 's-aarti'].flatMap((id) => FEATURES.find((f) => f.id === id) ?? []);
  const item = 'flex min-h-[52px] w-full items-center gap-3 rounded-full px-4 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
  const wide = collapsed ? 'hidden' : 'hidden lg:inline';
  return (
    <aside aria-label={say('मुख्य मेन्यू', 'Main menu')} className={cn('sticky top-0 z-30 hidden h-[100dvh] shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-sheet p-3 text-text md:flex print:hidden', collapsed ? 'w-[80px]' : 'md:w-[80px] lg:w-[248px]')}>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => onGo({ activeTab: 'home' })} aria-label="AstroPI" className="flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sun text-sun-fg"><Sun className="h-7 w-7" aria-hidden="true" /></span>
          <span className={cn('text-2xl font-extrabold', wide)}>AstroPI</span>
        </button>
        <button type="button" onClick={onToggleCollapsed} aria-label={collapsed ? say('पट्टी खोलें', 'Expand menu') : say('पट्टी समेटें', 'Collapse menu')} className={cn('h-11 w-11 items-center justify-center rounded-full', collapsed ? 'hidden' : 'hidden lg:inline-flex')}><PanelLeftClose className="h-5 w-5" aria-hidden="true" /></button>
      </div>
      {DOCK.map((t) => (
        <button key={t.id} type="button" title={say(t.hi, t.en)} aria-label={say(t.hi, t.en)} aria-current={t.id === current ? 'page' : undefined} onClick={() => onGo({ activeTab: t.id })} className={cn(item, t.id === current ? 'bg-solid font-bold text-solid-fg' : 'font-semibold hover:bg-tint')}>
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
          <span className={wide}>{say(t.hi, t.en)}</span>
        </button>
      ))}
      <div className={cn('mt-3 flex-col border-t border-border pt-3', collapsed ? 'hidden' : 'hidden lg:flex')}>
        {quick.map((f) => <button key={f.id} type="button" onClick={() => onGo(f.go)} className="min-h-[44px] rounded-full px-4 text-left text-base font-medium hover:bg-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{isEn ? f.en : f.hi}</button>)}
      </div>
      <div className="mt-auto flex flex-col gap-1">
        {collapsed && <button type="button" onClick={onToggleCollapsed} aria-label={say('पट्टी खोलें', 'Expand menu')} className="mx-auto hidden h-11 w-11 items-center justify-center rounded-full hover:bg-tint lg:inline-flex"><PanelLeftOpen className="h-5 w-5" aria-hidden="true" /></button>}
        <button type="button" onClick={() => onGo({ activeTab: 'settings' })} aria-label={say('सेटिंग', 'Settings')} aria-current={activeTab === 'settings' ? 'page' : undefined} className={cn(item, activeTab === 'settings' ? 'bg-solid font-bold text-solid-fg' : 'font-semibold hover:bg-tint')}>
          <Settings className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span className={wide}>{say('सेटिंग', 'Settings')}</span>
        </button>
      </div>
    </aside>
  );
};
