import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSwipe } from '../../hooks/useSwipe';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState, SettingsSubViewId } from '../../lib/appRouter';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { vedicDayAt } from '../../lib/simpleDay';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { CitySheet } from '../app/CitySheet';
import { Dock } from '../app/Dock';
import { BackButton, useSay } from '../app/kit';
import { SettingsHub } from '../app/SettingsHub';
import { ThemeScreen } from '../app/ThemeScreen';
import { KundaliAddModal } from '../kundali/KundaliAddModal';
import { WorkspaceLoadingFallback } from '../ui';
import { menuFor } from '../../themes';
import { LookToday } from '../look/LookToday';
import { GoldAsk } from '../gold/GoldAsk';
import { GoldToday } from '../gold/GoldToday';
import { SimpleAsk } from './SimpleAsk';
import { SimpleMe } from './SimpleMe';
import { SimpleTime } from './SimpleTime';
import { SimpleToday } from './SimpleToday';

const SettingsWorkspace = lazy(() => import('../settings/SettingsWorkspace').then((m) => ({ default: m.SettingsWorkspace })));

const LiveSky = lazy(() => import('../kundali/LiveOrreryTransitView').then((m) => ({ default: m.LiveOrreryTransitView })));

const UniversePage = lazy(() => import('../universe/UniversePage').then((m) => ({ default: m.UniversePage })));

const SkyHome = lazy(() => import('../sky/SkyHome').then((m) => ({ default: m.SkyHome })));

const STORAGE_SIMPLE_RASHI_KEY = 'astropi_simple_rashi_v1';
const SCREENS = ['today', 'universe', 'ask', 'me', 'time', 'sky', 'rashi', 'settings', 'theme', 'general', 'alerts', 'data-pwa'] as const;
type Screen = (typeof SCREENS)[number];

const readScreen = (): Screen => SCREENS.find((s) => s === window.location.hash.slice(1)) ?? 'today';

/** पते में #ask, #me... ताकि फ़ोन का बैक बटन एक पन्ना पीछे जाए, ऐप से बाहर नहीं */
function useScreen(): [Screen, (next: Screen) => void, () => void] {
  const [screen, setScreen] = useState<Screen>(readScreen);
  useEffect(() => {
    const sync = () => setScreen(readScreen());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  const go = useCallback((next: Screen) => {
    if (next === readScreen()) return;
    const base = window.location.pathname + window.location.search;
    window.history.pushState({ simple: true }, '', next === 'today' ? base : `${base}#${next}`);
    setScreen(next);
    window.scrollTo(0, 0);
  }, []);
  const back = useCallback(() => {
    if ((window.history.state as { simple?: boolean } | null)?.simple) window.history.back();
    else go('today');
  }, [go]);
  return [screen, go, back];
}

/** हर 20 सेकंड में, और ऐप दोबारा सामने आते ही, सही समय */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

function savedRashi(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_SIMPLE_RASHI_KEY);
    const n = raw === null ? NaN : Number(raw);
    return Number.isInteger(n) && n >= 0 && n < 12 ? n : null;
  } catch {
    return null;
  }
}

const SIGNS = '♈♉♊♋♌♍♎♏♐♑♒♓';

export const SimpleApp: React.FC<{
  city: CityLocation;
  onCity: (city: CityLocation) => void;
  /** प्रो मोड चालू करके वहीं का कोई पन्ना खोलना */
  onPro: (patch?: Partial<AppRouteState>, unverified?: boolean) => void;
}> = ({ city, onCity, onPro }) => {
  const { isEn, say } = useSay();
  const { languageMode, goldLook, look } = useAppSettings();
  const { profile, kundali } = useUserProfile();
  const now = useNow();
  const [screen, go, back] = useScreen();
  const [picked, setPicked] = useState<number | null>(savedRashi);
  const [skyDate, setSkyDate] = useState(() => new Date());
  const [citySheet, setCitySheet] = useState(false);
  const [birthForm, setBirthForm] = useState(false);

  // कुंडली बदली तो उसी की चन्द्र राशि; पहले चुनी राशि आड़े न आए
  useOnChartChange(() => {
    setPicked(null);
    try {
      localStorage.removeItem(STORAGE_SIMPLE_RASHI_KEY);
    } catch {
      // ignore
    }
  });
  const chartMoon = profile.isDefault ? null : kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? null;
  const moonRashi = chartMoon ?? picked;

  const pick = (i: number) => {
    triggerHaptic('light');
    setPicked(i);
    try {
      localStorage.setItem(STORAGE_SIMPLE_RASHI_KEY, String(i));
    } catch {
      // ignore
    }
    if (screen === 'rashi') back();
    window.scrollTo(0, 0);
  };

  const first = moonRashi === null && (screen === 'today' || screen === 'me');
  const openSetting = (view: SettingsSubViewId) => (view === 'homepage' ? onPro({ activeTab: 'settings', settingsSubView: view }) : go(view));
  const tabs = [
    { id: 'today' as const, label: say('आज', 'Today'), icon: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" /></> },
    { id: 'universe' as const, label: 'Universe', icon: <><circle cx="12" cy="12" r="4.200" /><path d="M4.500 16.500C1 14.500 1.500 11 7 8.200M19.500 7.500c3.500 2 3 5.500-2.500 8.300M19 3.500v2.500M17.750 4.750h2.500" /></> },
    { id: 'ask' as const, label: say('पूछें', 'Ask'), icon: <><path d="M20.500 11.500a8.300 8.300 0 0 1-12 7.400L3.500 20.500l1.600-4.700a8.300 8.300 0 1 1 15.400-4.300z" /><path d="M9.700 9.400a2.400 2.400 0 0 1 4.700.8c0 1.600-2.400 2-2.400 3.200M12 16h.01" /></> },
    { id: 'me' as const, label: say('मैं', 'Me'), icon: <><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6" /></> },
  ];
  const inTabs = !first && (screen === 'today' || screen === 'universe' || screen === 'ask' || screen === 'me');

  // टैब पर बाएँ-दाएँ स्वाइप = अगला-पिछला टैब; अंदर के पन्ने पर दाएँ स्वाइप = वापस
  const page = useRef<HTMLElement>(null);
  const at = tabs.findIndex((t) => t.id === screen);
  const side = (i: number) => (tabs[i] ? { label: tabs[i].label, go: () => go(tabs[i].id) } : null);
  useSwipe(page, first || screen === 'time' || screen === 'sky' || screen === 'universe' ? null : inTabs ? { next: side(at + 1), prev: side(at - 1) } : { prev: { label: say('वापस', 'Back'), go: back } });

  const openSky = () => {
    setSkyDate(new Date());
    go('sky');
  };
  let body: React.ReactNode;
  if (first || screen === 'rashi')
    body = (
      <div data-simple-start className="flex flex-col gap-5 px-5 pb-8 pt-[calc(1.75rem+env(safe-area-inset-top))] text-text">
        <header>
          {screen === 'rashi' && <BackButton onClick={back} />}
          <h1 className="text-[2.125rem] font-extrabold leading-tight">{say('आपकी राशि कौन सी है?', 'What is your rashi?')}</h1>
          <p className="mt-1.5 text-lg leading-snug">{say('एक बार चुनें, फिर रोज़ सीधा नतीजा मिलेगा।', 'Choose once, then get a clear result every day.')}</p>
        </header>
        <div className="grid grid-cols-3 gap-2.5">
          {RASHI_NAMES_HI.map((name, i) => (
            <button key={name} type="button" aria-pressed={i === moonRashi} onClick={() => pick(i)} className={cn('flex h-[92px] flex-col items-center justify-center rounded-xl border active:scale-95 transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', i === moonRashi ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-sheet text-text')}>
              <span aria-hidden="true" className="text-[1.875rem] leading-tight">{SIGNS[i]}{'\uFE0E'}</span>
              <span className="text-lg font-bold leading-tight">{isEn ? RASHI_NAMES_EN[i] : name}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setBirthForm(true)} className="min-h-[56px] rounded-xl bg-solid px-5 text-lg font-bold text-solid-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
          {say('राशि नहीं पता? जन्म तारीख डालें', 'Not sure? Add your birth date')}
        </button>
        <button type="button" onClick={() => setCitySheet(true)} className="min-h-[44px] text-center text-base">
          {say('शहर', 'City')}: <strong className="font-bold underline underline-offset-4">{isEn ? city.nameEn ?? city.nameHi : city.nameHi}</strong>
        </button>
      </div>
    );
  else if (screen === 'today' && look) body = <LookToday look={look} now={now} city={city} moonRashi={moonRashi} onCity={() => setCitySheet(true)} onSettings={() => go('settings')} onTime={() => go('time')} onAsk={() => go('ask')} onSky={openSky} onOpenAdvanced={() => onPro()} />;
  else if (screen === 'today' && goldLook) body = <GoldToday now={now} city={city} moonRashi={moonRashi} onCity={() => setCitySheet(true)} onSettings={() => go('settings')} onTime={() => go('time')} onAsk={() => go('ask')} onSky={openSky} />;
  else if (screen === 'today') body = <SimpleToday now={now} city={city} moonRashi={moonRashi} onCity={() => setCitySheet(true)} onSettings={() => go('settings')} onTime={() => go('time')} onAsk={() => go('ask')} onSky={openSky} onOpenAdvanced={() => onPro()} />;
  else if (screen === 'universe')
    body = (
      <Suspense fallback={<WorkspaceLoadingFallback />}>
        <UniversePage city={city} moonRashi={moonRashi} onAddBirth={() => setBirthForm(true)} />
      </Suspense>
    );
  else if (screen === 'sky')
    body = (
      <div data-simple-sky className="app-detail">
        <header className="flex items-center gap-1 bg-ink px-4 pb-2 pt-[calc(0.6rem+env(safe-area-inset-top))] text-white">
          <BackButton onClick={back} className="-ml-2" />
          <h1 className="text-[1.375rem] font-bold leading-snug text-white">{say('3D खगोल', '3D sky')}</h1>
        </header>
        <Suspense fallback={<WorkspaceLoadingFallback />}>
          <SkyHome date={skyDate} city={city} moonRashi={moonRashi}>
            <LiveSky panchang={vedicDayAt(skyDate, city).panchang} selectedDate={skyDate} onSelectDate={setSkyDate} />
          </SkyHome>
        </Suspense>
      </div>
    );
  else if (screen === 'time') body = <SimpleTime now={now} city={city} onBack={back} />;
  else if (screen === 'ask') body = goldLook || look ? <GoldAsk city={city} /> : <SimpleAsk city={city} />;
  else if (screen === 'me') body = <SimpleMe now={now} city={city} moonRashi={moonRashi} onRashi={() => go('rashi')} onBirth={() => setBirthForm(true)} onOpenPro={() => onPro({ activeTab: 'kundali' })} onDasha={() => onPro({ activeTab: 'kundali', kundaliSubView: 'dasha-now' })} />;
  else if (screen === 'settings') body = <SettingsHub mode="simple" onMode={(m) => m === 'pro' && onPro()} onBack={back} city={city} onCity={onCity} onOpen={openSetting} onOpenUnverified={() => onPro({ activeTab: 'settings', settingsSubView: 'general' }, true)} />;
  else if (screen === 'theme') body = <ThemeScreen onBack={back} onAddBirth={() => setBirthForm(true)} />;
  else
    body = (
      <div className="app-detail px-4 pb-8 pt-4">
        <BackButton onClick={back} className="mb-1 ml-0 text-text" />
        <Suspense fallback={<WorkspaceLoadingFallback />}>
          <SettingsWorkspace panchang={vedicDayAt(now, city).panchang} selectedDate={now} onSelectDate={() => undefined} selectedCity={city} onSelectCity={onCity} languageMode={languageMode} onOpenShareStudio={() => onPro()} initialSubTab={screen} />
        </Suspense>
      </div>
    );

  const menu = look ? menuFor(look, screen) : null;
  const plainPage = screen === 'settings' || screen === 'theme' || screen === 'general' || screen === 'alerts' || screen === 'data-pwa';
  return (
    <div className={cn('min-h-[100dvh]', plainPage ? 'bg-canvas' : 'bg-page')}>
      <main ref={page} className={cn('mx-auto w-full', screen === 'universe' ? 'max-w-none' : screen === 'sky' ? 'max-w-[1100px]' : 'max-w-[640px]', !plainPage && 'min-h-[100dvh] bg-page', inTabs && 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]', inTabs && menu === 'tabs' && 'pt-[calc(3.125rem+env(safe-area-inset-top))]', inTabs && menu === 'side' && 'pr-9 md:pr-0')}>{body}</main>
      {inTabs && <Dock items={tabs} current={screen as (typeof tabs)[number]['id']} onTab={go} className="mx-auto max-w-[640px]" />}
      <CitySheet open={citySheet} onClose={() => setCitySheet(false)} city={city} onPick={onCity} />
      <KundaliAddModal isOpen={birthForm} initialMode={profile.isDefault ? 'single' : 'edit'} languageMode={languageMode} onClose={() => setBirthForm(false)} onTimeUnknown={() => go('rashi')} hideMatchmaking />
    </div>
  );
};
export default SimpleApp;
