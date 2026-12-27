import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState } from '../../lib/appRouter';
import { featureOf, inGroup, type Feature } from '../../lib/featureMap';
import { cn } from '../../lib/utils';
import type { WorkspaceTabId } from '../../types/navigation';
import { useSwipe } from '../../hooks/useSwipe';
import { Dock } from '../app/Dock';
import { BackButton, BottomSheet, TileGrid, useSay } from '../app/kit';
import { dayLabel } from '../simple/SimpleToday';
import { useLook } from '../look/parts';
import { FeatureSearch } from './ProTools';
import { goTo } from './ProPanchang';

type Go = (patch: Partial<AppRouteState>) => void;

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
const ICON_BTN = cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', RING);

/** पंचांग, साधना और बाकी पन्ने "विद्याएँ" के अंदर हैं */
export const dockTabOf = (tab: WorkspaceTabId): WorkspaceTabId | null =>
  tab === 'time' || tab === 'rashi' ? 'home' : tab === 'pooja' || tab === 'sadhana' || tab === 'panchang' || tab === 'transits' || tab === 'mann' || tab === 'jyotish' ? 'bhavishya' : tab === 'settings' ? null : tab;

export const DOCK: { id: WorkspaceTabId; hi: string; en: string; icon: React.ReactNode }[] = [
  { id: 'home', hi: 'आज', en: 'Today', icon: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2M12 19.5v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></> },
  { id: 'universe', hi: 'Universe', en: 'Universe', icon: <><circle cx="12" cy="12" r="4.200" /><path d="M4.500 16.500C1 14.500 1.500 11 7 8.200M19.500 7.500c3.500 2 3 5.500-2.500 8.300M19 3.500v2.500M17.750 4.750h2.500" /></> },
  { id: 'kundali', hi: 'कुंडली', en: 'Kundali', icon: <path d="M3.500 3.500h17v17h-17zM12 3.500L20.500 12 12 20.500 3.500 12z" /> },
  { id: 'ask', hi: 'पूछें', en: 'Ask', icon: <><path d="M20.500 11.500a8.300 8.300 0 0 1-12 7.400L3.500 20.500l1.600-4.700a8.300 8.300 0 1 1 15.400-4.300z" /><path d="M9.700 9.400a2.400 2.400 0 0 1 4.700.8c0 1.600-2.400 2-2.400 3.200M12 16h.01" /></> },
  { id: 'bhavishya', hi: 'विद्याएँ', en: 'Vidyas', icon: <><rect x="3.500" y="3.500" width="7" height="7" rx="2" /><rect x="13.500" y="3.500" width="7" height="7" rx="2" /><rect x="3.500" y="13.500" width="7" height="7" rx="2" /><circle cx="17" cy="17" r="3.500" /></> },
];

/** फ़ोन पर नीचे के पाँच टैब; बड़ी स्क्रीन पर बाईं पट्टी काम करती है */
export const ProDock: React.FC<{ active: WorkspaceTabId; onTab: (tab: WorkspaceTabId) => void; onInk: boolean }> = ({ active, onTab, onInk }) => {
  const { say } = useSay();
  return <Dock className="md:hidden" items={DOCK.map((t) => ({ id: t.id, label: say(t.hi, t.en), icon: t.icon }))} current={dockTabOf(active)} onTab={onTab} onInk={onInk} />;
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
}

/** कौन से टैब में तारीख का मतलब है */
const DATED = new Set<WorkspaceTabId>(['home', 'panchang', 'transits', 'kundali', 'mann', 'jyotish', 'bhavishya']);

export const ProHeader: React.FC<ProHeaderProps> = ({ route, date, isToday, city, onBack, onGo, onShiftDate, onOpenDateCity, onOpenSettings }) => {
  const { isEn, say, num } = useSay();
  const { profile } = useUserProfile();
  const look = useLook();
  // साधना का जप पन्ना गहरा रहता है, इसलिए वहाँ सिरा भी गहरा
  const dark = route.hub && route.activeTab === 'sadhana';
  const kind = look?.header ?? 'top';
  const plain = !dark && (kind === 'paper' || kind === 'story');
  const ink = plain ? 'text-text' : 'text-white';
  const [cells, center, bottom] = [kind === 'cells', kind === 'center', kind === 'bottom'];
  const [sheet, setSheet] = useState<'search' | 'pages' | null>(null);
  const close = () => setSheet(null);
  const go: Go = (patch) => { close(); onGo(patch); };

  const feature = useMemo(() => (route.hub ? null : featureOf(route)), [route]);
  const siblings: Feature[] = feature && feature.group !== 'app' ? inGroup(feature.group) : [];
  const name = profile.isDefault ? '' : profile.name.trim();
  const title = !route.hub
    ? feature ? (isEn ? feature.en : feature.hi) : say('पन्ना', 'Page')
    : { home: say('आज', 'Today'), panchang: say('पंचांग', 'Panchang'), kundali: name ? say(`${name} की कुंडली`, `${name}'s chart`) : say('कुंडली', 'Kundali'), ask: say('पूछें', 'Ask'), bhavishya: say('विद्याएँ', 'Vidyas'), sadhana: say('साधना', 'Sadhana'), universe: 'My Universe' }[route.activeTab as string] ?? '';
  /** "विद्याएँ" के अंदर खुलने वाले पहले पन्नों पर भी वापस का बटन */
  const inner = !route.hub || route.activeTab === 'panchang' || route.activeTab === 'sadhana';
  const dated = DATED.has(route.activeTab) && !(route.hub && route.activeTab === 'bhavishya');

  // तारीख की पट्टी पर स्वाइप = अगला-पिछला दिन
  const dateBar = useRef<HTMLElement>(null);
  const shifted = (n: number) => num(dayLabel(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n), isEn));
  useSwipe(dateBar, dated ? { next: { label: shifted(1), go: () => onShiftDate(1) }, prev: { label: shifted(-1), go: () => onShiftDate(-1) } } : null);

  return (
    <header ref={dateBar} data-header={kind} className={cn('z-30 print:hidden md:static', plain ? 'bg-page text-text' : 'bg-ink text-white', bottom ? 'max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:border-t max-md:border-line max-md:!bg-sheet max-md:pb-[env(safe-area-inset-bottom)] max-md:!text-text' : 'sticky top-0', kind === 'paper' && 'border-b-[3px] border-double border-sun', kind === 'line' && '!border-b-[5px] !border-sun')}>
      <div className={cn('mx-auto flex w-full max-w-[1100px] items-center md:px-6', cells ? 'gap-0 border-b border-line pl-3 pt-[env(safe-area-inset-top)] md:pl-6' : bottom ? 'gap-1.5 px-3 pt-1.5 md:pt-3' : 'gap-1.5 px-4 pb-2 pt-[calc(0.6rem+env(safe-area-inset-top))]')}>
        {inner && <BackButton onClick={onBack} className="ml-[-0.6rem]" />}
        {center && !inner && <span aria-hidden="true" className="w-[5.75rem] shrink-0" />}
        <div className={cn('min-w-0 flex-1', center && 'text-center')}>
          {siblings.length > 1 ? (
            <button type="button" data-pages onClick={() => setSheet('pages')} aria-haspopup="dialog" className={cn('flex min-h-[44px] max-w-full items-center gap-1 rounded-xl text-left', center && 'mx-auto', RING)}>
              <h1 className={cn('truncate py-1 text-[1.375rem] font-bold leading-normal', bottom ? 'text-inherit' : ink, plain && '!text-sun')}>{title}</h1>
              <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{say('और पन्ने', 'More pages')}</span>
            </button>
          ) : (
            <h1 className={cn('truncate py-1 font-bold leading-normal', bottom ? 'text-inherit' : ink, plain && '!text-sun', route.hub ? 'text-[1.625rem]' : 'text-[1.375rem]')}>{title}</h1>
          )}
        </div>
        <button type="button" data-search onClick={() => setSheet('search')} aria-label={say('कोई भी पन्ना खोजें', 'Find any page')} className={cn(ICON_BTN, cells ? '!h-auto min-h-[54px] !w-[54px] self-stretch !rounded-none border-l border-line' : plain ? 'border border-line bg-tint' : bottom ? 'bg-tint text-text' : 'border border-white/20 bg-ink-soft')}><Search className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" data-open-settings onClick={onOpenSettings} aria-label={say('सेटिंग', 'Settings')} className={cn(ICON_BTN, cells && '!h-auto min-h-[54px] !w-[54px] self-stretch !rounded-none', 'bg-sun text-xl font-bold text-sun-fg')}>
          {name ? Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(name))[0]?.segment.toUpperCase() : '☰'}
        </button>
      </div>
      {dated && (
        <div className={cn('mx-auto flex w-full max-w-[1100px] items-center md:px-6', cells ? 'gap-0 border-b border-line px-0' : bottom ? 'gap-1 px-3 pb-1 md:pb-3' : 'gap-1 px-4 pb-2.5', center && 'justify-center')}>
          <button type="button" onClick={() => onShiftDate(-1)} aria-label={say('पिछला दिन', 'Previous day')} className={cn(ICON_BTN, cells ? '!rounded-none border-r border-line' : '-ml-2.5')}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></button>
          <button type="button" onClick={onOpenDateCity} className={cn('min-h-[44px] min-w-0 truncate rounded-xl px-1 text-base font-semibold', cells ? 'flex-1' : 'underline decoration-current/50 underline-offset-4', RING)}>
            {num(dayLabel(date, isEn))}, {isEn ? city.nameEn ?? city.nameHi : city.nameHi.split(' (')[0]}
          </button>
          <button type="button" onClick={() => onShiftDate(1)} aria-label={say('अगला दिन', 'Next day')} className={cn(ICON_BTN, cells && '!rounded-none border-l border-line')}><ChevronRight className="h-6 w-6" aria-hidden="true" /></button>
          {!isToday && <button type="button" data-today onClick={() => onShiftDate(0)} className={cn('ml-auto min-h-[44px] shrink-0 rounded-xl bg-sun px-4 text-base font-bold text-sun-fg', cells && '!ml-0 !rounded-none', center && '!ml-1', RING)}>{say('आज', 'Today')}</button>}
        </div>
      )}

      <BottomSheet open={sheet === 'pages'} onClose={close} title={say('और पन्ने', 'More pages')}>
        <TileGrid items={siblings.map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }))} onPick={goTo(go)} color="border-line bg-tint text-text" />
      </BottomSheet>
      <BottomSheet open={sheet === 'search'} onClose={close} title={say('क्या खोलना है?', 'What do you want to open?')}>
        <div className="flex min-h-[45dvh] flex-col gap-3 rounded-2xl bg-tint p-3">
          <FeatureSearch autoFocus onGo={go} />
        </div>
      </BottomSheet>
    </header>
  );
};
