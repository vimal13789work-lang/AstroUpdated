import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { WorkspaceLoadingFallback } from '../ui';
import { Pills, useSay } from './kit';

const SkyFinder = lazy(() => import('./SkyFinder').then((m) => ({ default: m.SkyFinder })));

/** 3D खगोल का एक ही पन्ना, दो दृश्य: उँगली से घूमता 3D, या फ़ोन उठाकर असली आसमान में ढूँढना */
export const SkyModes: React.FC<{ city: CityLocation; /** नीचे के टैब की ऊँचाई */ below?: number; children: React.ReactNode }> = ({ city, below = 0, children }) => {
  const { say } = useSay();
  const [view, setView] = useState<'3d' | 'find'>('3d');
  const [now, setNow] = useState(() => new Date());
  const box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(170);

  // ढूँढने वाला दृश्य बची हुई पूरी स्क्रीन ले, बिना पन्ना खिसकाए
  useLayoutEffect(() => {
    if (view !== 'find') return;
    window.scrollTo(0, 0);
    setNow(new Date());
    const fit = () => box.current && setTop(box.current.getBoundingClientRect().top + window.scrollY);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [view]);
  // इस दृश्य में चैट का गोला नीचे के बटन पर न चढ़े (index.css)
  useEffect(() => {
    if (view !== 'find') return;
    document.documentElement.dataset.skyFind = 'true';
    return () => { delete document.documentElement.dataset.skyFind; };
  }, [view]);
  useEffect(() => {
    if (view !== 'find') return;
    const t = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(t);
  }, [view]);

  return (
    <div data-sky-modes={view}>
      <div className="bg-ink px-4 pb-3 pt-1">
        <div className="mx-auto max-w-[640px]">
          <Pills onInk label={say('खगोल का दृश्य', 'Sky view')} value={view} onChange={setView} items={[{ id: '3d', label: say('3D में घुमाएँ', 'Turn in 3D') }, { id: 'find', label: say('आसमान में ढूँढें', 'Find in the sky') }]} />
        </div>
      </div>
      {view === '3d' ? children : (
        <div ref={box} className="min-h-[430px]" style={{ height: `calc(100dvh - ${Math.round(top)}px - ${below}px)` }}>
          <Suspense fallback={<WorkspaceLoadingFallback />}><SkyFinder now={now} city={city} /></Suspense>
        </div>
      )}
    </div>
  );
};
