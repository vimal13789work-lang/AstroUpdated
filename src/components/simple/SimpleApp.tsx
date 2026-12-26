import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState, SettingsSubViewId } from '../../lib/appRouter';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { vedicDayAt } from '../../lib/simpleDay';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { CitySheet } from '../app/CitySheet';
import { BackButton, useSay } from '../app/kit';
import { SettingsHub } from '../app/SettingsHub';
import { ThemeScreen } from '../app/ThemeScreen';
import { KundaliAddModal } from '../kundali/KundaliAddModal';
import { WorkspaceLoadingFallback } from '../ui';
import { SimpleAsk } from './SimpleAsk';
import { SimpleMe } from './SimpleMe';
import { SimpleTime } from './SimpleTime';
import { SimpleToday } from './SimpleToday';

const SettingsWorkspace = lazy(() => import('../settings/SettingsWorkspace').then((m) => ({ default: m.SettingsWorkspace })));

const STORAGE_SIMPLE_RASHI_KEY = 'astropi_simple_rashi_v1';
const SCREENS = ['today', 'ask', 'me', 'time', 'rashi', 'settings', 'theme', 'general', 'alerts', 'data-pwa'] as const;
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
  const { languageMode } = useAppSettings();
  const { profile, kundali } = useUserProfile();
  const now = useNow();
  const [screen, go, back] = useScreen();
  const [picked, setPicked] = useState<number | null>(savedRashi);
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
  const tabs = [['today', 'आज', 'Today'], ['ask', 'पूछें', 'Ask'], ['me', 'मैं', 'Me']] as const;
  const inTabs = !first && (screen === 'today' || screen === 'ask' || screen === 'me');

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
            <button key={name} type="button" aria-pressed={i === moonRashi} onClick={() => pick(i)} className={cn('flex h-[92px] flex-col items-center justify-center rounded-[22px] active:scale-95 transition-transform motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', i === moonRashi ? 'bg-sun text-sun-fg' : 'bg-tint text-text')}>
              <span aria-hidden="true" className="text-[1.875rem] leading-tight">{SIGNS[i]}{'\uFE0E'}</span>
              <span className="text-lg font-bold leading-tight">{isEn ? RASHI_NAMES_EN[i] : name}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setBirthForm(true)} className="min-h-[56px] rounded-full bg-solid px-5 text-lg font-bold text-solid-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
          {say('राशि नहीं पता? जन्म तारीख डालें', 'Not sure? Add your birth date')}
        </button>
        <button type="button" onClick={() => setCitySheet(true)} className="min-h-[44px] text-center text-base">
          {say('शहर', 'City')}: <strong className="font-bold underline underline-offset-4">{isEn ? city.nameEn ?? city.nameHi : city.nameHi}</strong>
        </button>
      </div>
    );
  else if (screen === 'today') body = <SimpleToday now={now} city={city} moonRashi={moonRashi} onCity={() => setCitySheet(true)} onSettings={() => go('settings')} onTime={() => go('time')} onAsk={() => go('ask')} onOpenAdvanced={() => onPro()} />;
  else if (screen === 'time') body = <SimpleTime now={now} city={city} onBack={back} />;
  else if (screen === 'ask') body = <SimpleAsk city={city} />;
  else if (screen === 'me') body = <SimpleMe now={now} city={city} moonRashi={moonRashi} onRashi={() => go('rashi')} onBirth={() => setBirthForm(true)} onOpenPro={() => onPro({ activeTab: 'kundali' })} />;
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

  const plainPage = screen === 'settings' || screen === 'theme' || screen === 'general' || screen === 'alerts' || screen === 'data-pwa';
  return (
    <div className={cn('min-h-[100dvh]', plainPage ? 'bg-canvas' : 'bg-page md:bg-canvas')}>
      <main className={cn('mx-auto w-full max-w-[640px]', !plainPage && 'min-h-[100dvh] bg-page', inTabs && 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]')}>{body}</main>
      {inTabs && (
        <nav aria-label={say('मुख्य मेन्यू', 'Main menu')} className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-[640px] grid-cols-3 gap-2 bg-page px-5 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2 print:hidden">
          {tabs.map(([id, hi, en]) => (
            <button key={id} type="button" aria-current={screen === id ? 'page' : undefined} onClick={() => { triggerHaptic('light'); go(id); }} className={cn('h-[52px] rounded-full text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', screen === id ? 'bg-solid font-bold text-solid-fg' : 'font-semibold text-text')}>
              {say(hi, en)}
            </button>
          ))}
        </nav>
      )}
      <CitySheet open={citySheet} onClose={() => setCitySheet(false)} city={city} onPick={onCity} />
      <KundaliAddModal isOpen={birthForm} initialMode={profile.isDefault ? 'single' : 'edit'} languageMode={languageMode} onClose={() => setBirthForm(false)} onTimeUnknown={() => go('rashi')} hideMatchmaking />
    </div>
  );
};
export default SimpleApp;
