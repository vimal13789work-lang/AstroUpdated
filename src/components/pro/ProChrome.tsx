import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState } from '../../lib/appRouter';
import { featureOf, inGroup, type Feature } from '../../lib/featureMap';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import type { WorkspaceTabId } from '../../types/navigation';
import { BackButton, BottomSheet, TileGrid, useSay } from '../app/kit';
import { dayLabel } from '../simple/SimpleToday';
import { FeatureSearch } from './ProTools';
import { goTo } from './ProPanchang';

type Go = (patch: Partial<AppRouteState>) => void;

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
const ICON_BTN = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', RING);

export const dockTabOf = (tab: WorkspaceTabId): WorkspaceTabId | null =>
  tab === 'transits' ? 'panchang' : tab === 'pooja' ? 'sadhana' : tab === 'observatory' || tab === 'mann' || tab === 'jyotish' ? 'bhavishya' : tab === 'settings' ? null : tab;

export const DOCK: { id: WorkspaceTabId; hi: string; en: string; icon: React.ReactNode }[] = [
  { id: 'home', hi: 'आज', en: 'Today', icon: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2M12 19.5v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></> },
  { id: 'panchang', hi: 'पंचांग', en: 'Panchang', icon: <><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10h17M8 2.500v4M16 2.500v4" /></> },
  { id: 'kundali', hi: 'कुंडली', en: 'Kundali', icon: <path d="M3.500 3.500h17v17h-17zM12 3.500L20.500 12 12 20.500 3.500 12z" /> },
  { id: 'bhavishya', hi: 'विद्याएँ', en: 'Vidyas', icon: <><rect x="3.500" y="3.500" width="7" height="7" rx="2" /><rect x="13.500" y="3.500" width="7" height="7" rx="2" /><rect x="3.500" y="13.500" width="7" height="7" rx="2" /><circle cx="17" cy="17" r="3.500" /></> },
  { id: 'sadhana', hi: 'साधना', en: 'Sadhana', icon: <path d="M12 3c3 4 5 6.500 5 10a5 5 0 0 1-10 0c0-3.500 2-6 5-10zM5 20.500h14" /> },
];

/** फ़ोन पर नीचे के पाँच टैब; बड़ी स्क्रीन पर बाईं पट्टी काम करती है */
export const ProDock: React.FC<{ active: WorkspaceTabId; onTab: (tab: WorkspaceTabId) => void; onInk: boolean }> = ({ active, onTab, onInk }) => {
  const { say } = useSay();
  const current = dockTabOf(active);
  return (
    <nav aria-label={say('मुख्य मेन्यू', 'Main menu')} className={cn('fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 px-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1.5 md:hidden print:hidden', onInk ? 'bg-ink text-white' : 'border-t border-border bg-sheet text-text')}>
      {DOCK.map((t) => {
        const on = t.id === current;
        return (
          <button key={t.id} type="button" aria-current={on ? 'page' : undefined} onClick={() => { triggerHaptic('light'); onTab(t.id); }} className={cn('flex min-h-[54px] flex-col items-center gap-0.5 rounded-2xl text-[0.875rem] leading-tight', RING, on ? 'font-bold' : 'font-medium')}>
            <span className={cn('flex h-8 w-14 items-center justify-center rounded-full', on && 'bg-sun text-sun-fg')}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
            </span>
            {say(t.hi, t.en)}
          </button>
        );
      })}
    </nav>
  );
};

export interface ProHeaderProps {
  route: AppRouteState;
  date: Date;
  isToday: boolean;
  city: CityLocation;
  onBack: () => void;
  onGo: Go;
  onShiftDate: (days: number) => void;
  onOpenDateCity: () => void;
  onOpenSettings: () => void;
  /** पहले पन्नों पर हेडर के अंदर की पट्टी */
  children?: React.ReactNode;
}

/** कौन से टैब में तारीख का मतलब है */
const DATED = new Set<WorkspaceTabId>(['home', 'panchang', 'transits', 'kundali', 'observatory', 'mann', 'jyotish', 'bhavishya']);

export const ProHeader: React.FC<ProHeaderProps> = ({ route, date, isToday, city, onBack, onGo, onShiftDate, onOpenDateCity, onOpenSettings, children }) => {
  const { isEn, say, num } = useSay();
  const { profile } = useUserProfile();
  const [sheet, setSheet] = useState<'search' | 'pages' | null>(null);
  const close = () => setSheet(null);
  const go: Go = (patch) => { close(); onGo(patch); };

  const feature = useMemo(() => (route.hub ? null : featureOf(route)), [route]);
  const siblings: Feature[] = feature && feature.group !== 'app' ? inGroup(feature.group) : [];
  const name = profile.isDefault ? '' : profile.name.trim();
  const title = !route.hub
    ? feature ? (isEn ? feature.en : feature.hi) : say('पन्ना', 'Page')
    : { home: say('आज', 'Today'), panchang: say('पंचांग', 'Panchang'), kundali: name ? say(`${name} की कुंडली`, `${name}'s chart`) : say('कुंडली', 'Kundali'), bhavishya: say('विद्याएँ', 'Vidyas'), sadhana: say('साधना', 'Sadhana') }[route.activeTab as string] ?? '';
  const dated = DATED.has(route.activeTab) && !(route.hub && route.activeTab === 'bhavishya');

  return (
    <header className="sticky top-0 z-30 bg-ink text-white print:hidden md:static">
      <div className="mx-auto flex w-full max-w-[1100px] items-center gap-1.5 px-4 pb-2 pt-[calc(0.6rem+env(safe-area-inset-top))] md:px-6">
        {!route.hub && <BackButton onClick={onBack} className="ml-[-0.6rem]" />}
        <div className="min-w-0 flex-1">
          {siblings.length > 1 ? (
            <button type="button" data-pages onClick={() => setSheet('pages')} aria-haspopup="dialog" className={cn('flex min-h-[44px] max-w-full items-center gap-1 rounded-xl text-left', RING)}>
              <h1 className="truncate py-1 text-[1.375rem] font-bold leading-normal text-white">{title}</h1>
              <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{say('और पन्ने', 'More pages')}</span>
            </button>
          ) : (
            <h1 className={cn('truncate py-1 font-bold leading-normal text-white', route.hub ? 'text-[1.625rem]' : 'text-[1.375rem]')}>{title}</h1>
          )}
        </div>
        <button type="button" data-search onClick={() => setSheet('search')} aria-label={say('कोई भी पन्ना खोजें', 'Find any page')} className={cn(ICON_BTN, 'bg-ink-soft')}><Search className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" data-open-settings onClick={onOpenSettings} aria-label={say('सेटिंग', 'Settings')} className={cn(ICON_BTN, 'bg-sun text-xl font-bold text-sun-fg')}>
          {name ? Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(name))[0]?.segment.toUpperCase() : '☰'}
        </button>
      </div>
      {dated && (
        <div className="mx-auto flex w-full max-w-[1100px] items-center gap-1 px-4 pb-2.5 md:px-6">
          <button type="button" onClick={() => onShiftDate(-1)} aria-label={say('पिछला दिन', 'Previous day')} className={cn(ICON_BTN, '-ml-2.5')}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></button>
          <button type="button" onClick={onOpenDateCity} className={cn('min-h-[44px] min-w-0 truncate rounded-xl px-1 text-base font-semibold underline decoration-white/50 underline-offset-4', RING)}>
            {num(dayLabel(date, isEn))}, {isEn ? city.nameEn ?? city.nameHi : city.nameHi.split(' (')[0]}
          </button>
          <button type="button" onClick={() => onShiftDate(1)} aria-label={say('अगला दिन', 'Next day')} className={ICON_BTN}><ChevronRight className="h-6 w-6" aria-hidden="true" /></button>
          {!isToday && <button type="button" data-today onClick={() => onShiftDate(0)} className={cn('ml-auto min-h-[44px] shrink-0 rounded-full bg-sun px-4 text-base font-bold text-sun-fg', RING)}>{say('आज', 'Today')}</button>}
        </div>
      )}
      {children && <div className="mx-auto w-full max-w-[640px] px-5 pb-5">{children}</div>}

      <BottomSheet open={sheet === 'pages'} onClose={close} title={say('और पन्ने', 'More pages')}>
        <TileGrid items={siblings.map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }))} onPick={goTo(go)} color="bg-tint text-text" />
      </BottomSheet>
      <BottomSheet open={sheet === 'search'} onClose={close} title={say('क्या खोलना है?', 'What do you want to open?')}>
        <div className="flex min-h-[45dvh] flex-col gap-3 rounded-3xl bg-tint p-3">
          <FeatureSearch autoFocus onGo={go} />
        </div>
      </BottomSheet>
    </header>
  );
};
