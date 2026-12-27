import { appNow } from '../../lib/cityTime';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { CityLocation } from '../../data/indianCities';
import { useSwipe } from '../../hooks/useSwipe';
import { closePlus, onPlus, readPlus } from '../../lib/plus';
import { loadAlerts, refreshAlerts } from '../../lib/pushAlerts';
import { KundaliAddModal } from '../kundali/KundaliAddModal';
import { WorkspaceLoadingFallback } from '../ui';
import { useSay } from '../app/kit';

const YearStoryPage = lazy(() => import('./YearStoryPage').then((m) => ({ default: m.YearStoryPage })));
const WorkPage = lazy(() => import('./WorkPage').then((m) => ({ default: m.WorkPage })));
const FamilyPage = lazy(() => import('./FamilyPage').then((m) => ({ default: m.FamilyPage })));
const MatchPage = lazy(() => import('./MatchPage').then((m) => ({ default: m.MatchPage })));
const ReferencesPage = lazy(() => import('./ReferencesPage').then((m) => ({ default: m.ReferencesPage })));
const AlertsPage = lazy(() => import('./AlertsPage').then((m) => ({ default: m.AlertsPage })));

/** दोनों मोड के ऊपर खुलने वाले पन्ने (src/lib/plus.ts) */
export const PlusHost: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { say } = useSay();
  const { languageMode } = useAppSettings();
  const { profile } = useUserProfile();
  const [id, setId] = useState(readPlus);
  const [round, setRound] = useState(0);
  const [form, setForm] = useState<'mine' | 'other' | null>(null);
  const [now, setNow] = useState(() => appNow());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => onPlus(() => {
    const next = readPlus();
    setId(next);
    setNow(appNow());
    if (/^#[mr]=/.test(window.location.hash)) setRound((n) => n + 1); // खुले ऐप में नया लिंक
  }), []);

  // सूचनाओं की आगे की सूची: ऐप शांत हो तब, ताकि पहला पन्ना न अटके
  useEffect(() => {
    if (!loadAlerts().on) return;
    const t = window.setTimeout(() => void refreshAlerts(city, languageMode === 'en'), 6000);
    return () => window.clearTimeout(t);
  }, [city, languageMode]);

  useEffect(() => {
    if (!id) return;
    const from = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    box.current?.focus({ preventScroll: true });
    box.current?.scrollTo(0, 0);
    const root = document.getElementById('root');
    const others = root ? [...root.querySelectorAll<HTMLElement>('[data-under-plus]')] : [];
    others.forEach((el) => { el.inert = true; });
    const timer = window.setInterval(() => setNow(appNow()), 20_000);
    return () => {
      window.clearInterval(timer);
      document.body.style.overflow = overflow;
      others.forEach((el) => { el.inert = false; });
      from?.focus?.({ preventScroll: true });
    };
  }, [id]);

  // साल की कहानी में बाएँ-दाएँ का अपना मतलब है
  useSwipe(box, id && id !== 'year' ? { prev: { label: say('वापस', 'Back'), go: closePlus } } : null);

  const props = { now, city, onClose: closePlus };
  const mine = () => setForm('mine');
  return (
    <>
      <div
        ref={box}
        hidden={!id}
        role="dialog"
        aria-modal="true"
        aria-label={say('पन्ना', 'Page')}
        tabIndex={-1}
        data-plus={id ?? ''}
        className={id ? 'fixed inset-0 z-[45] overflow-y-auto overscroll-contain bg-page outline-none' : undefined}
        onKeyDown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented) closePlus(); }}
      >
        <Suspense fallback={<WorkspaceLoadingFallback />}>
          {id === 'year' && <YearStoryPage {...props} onBirth={mine} />}
          {id === 'work' && <WorkPage {...props} onBirth={mine} />}
          {id === 'family' && <FamilyPage {...props} onBirth={() => setForm(profile.isDefault ? 'mine' : 'other')} />}
          {id === 'match' && <MatchPage key={round} city={city} onClose={closePlus} onBirth={mine} />}
          {id === 'alerts' && <AlertsPage {...props} />}
          {id === 'refs' && <ReferencesPage onClose={closePlus} />}
        </Suspense>
      </div>
      {form && <KundaliAddModal isOpen initialMode={form === 'other' || profile.isDefault ? 'single' : 'edit'} languageMode={languageMode} onClose={() => setForm(null)} hideMatchmaking />}
    </>
  );
};
