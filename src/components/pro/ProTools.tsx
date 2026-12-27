import React, { useState } from 'react';
import { Camera, Search } from 'lucide-react';
import type { AppRouteState } from '../../lib/appRouter';
import { searchFeatures } from '../../lib/featureMap';
import type { CityLocation } from '../../data/indianCities';
import { SkyCard } from '../app/SkyCard';
import { TileGrid, useSay } from '../app/kit';
import { goTo, useTiles } from './ProPanchang';

/** खोज: पंचांग से साधना तक ऐप का कोई भी पन्ना */
export const FeatureSearch: React.FC<{ onGo: (p: Partial<AppRouteState>) => void; autoFocus?: boolean; children?: React.ReactNode }> = ({ onGo, autoFocus, children }) => {
  const { isEn, say } = useSay();
  const [query, setQuery] = useState('');
  const found = searchFeatures(query);
  const empty = query.trim() === '';
  return (
    <>
      <label className="flex h-[52px] shrink-0 items-center gap-2.5 rounded-xl border-2 border-line bg-sheet px-[18px] text-text focus-within:border-solid">
        <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
        <input type="search" autoFocus={autoFocus} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={say('कोई भी पन्ना खोजें', 'Find any page')} placeholder={say('कोई भी पन्ना खोजें', 'Find any page')} className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-text/75" />
      </label>
      {empty ? children : found.length > 0 ? (
        <TileGrid items={found.map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }))} onPick={goTo(onGo)} />
      ) : (
        <p role="status" className="px-1 text-lg leading-snug text-text">{say('कुछ नहीं मिला। छोटा शब्द लिखें, जैसे "मिलान" या "आरती"।', 'Nothing found. Try a shorter word, such as "match" or "aarti".')}</p>
      )}
    </>
  );
};

export const ProTools: React.FC<{ date: Date; city: CityLocation; onGo: (p: Partial<AppRouteState>) => void }> = ({ date, city, onGo }) => {
  const { say } = useSay();
  const go = goTo(onGo);
  const news = useTiles('new');
  const groups = [
    { title: say('कुंडली से', 'From your chart'), items: useTiles('from-chart'), color: 'border-line bg-sheet text-text' },
    { title: say('फ़ोटो से', 'From a photo'), items: useTiles('from-photo'), color: 'border-line bg-sheet text-text', photo: true },
    { title: say('सवाल पूछें', 'Ask a question'), items: useTiles('ask'), color: 'border-line bg-sheet text-text' },
    { title: say('देखें और सीखें', 'See and learn'), items: useTiles('explore').filter((t) => t.id !== 'v-3d' && t.id !== 'v-universe'), color: 'border-line bg-sheet text-text' },
  ];
  return (
    <div data-pro-tools data-stack className="flex flex-col gap-4">
      <FeatureSearch onGo={onGo}>
        <TileGrid items={[{ id: 'panchang', label: say('पंचांग', 'Panchang') }, ...news]} onPick={(id) => (id === 'panchang' ? onGo({ activeTab: 'panchang', hub: true }) : go(id))} />
        <SkyCard date={date} city={city} onOpen={() => onGo({ activeTab: 'observatory' })} />
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-1.5 flex items-center gap-2 text-lg font-bold text-text">{g.photo && <Camera className="h-5 w-5" aria-hidden="true" />}{g.title}</h2>
            <TileGrid items={g.items} onPick={go} color={g.color} />
          </section>
        ))}
      </FeatureSearch>
    </div>
  );
};
