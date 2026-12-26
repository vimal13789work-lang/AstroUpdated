import React, { useMemo, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { INDIAN_CITIES, type CityLocation } from '../../data/indianCities';
import { BigButton, BottomSheet, useSay } from './kit';

/** शहर चुनना: फ़ोन की लोकेशन से, या नाम लिखकर */
export const CitySheet: React.FC<{ open: boolean; onClose: () => void; city: CityLocation; onPick: (city: CityLocation) => void }> = ({ open, onClose, city, onPick }) => {
  const { isEn, say } = useSay();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INDIAN_CITIES.slice(0, 20);
    return INDIAN_CITIES.filter((c) => `${c.nameHi} ${c.nameEn ?? ''} ${c.stateHi}`.toLowerCase().includes(q)).slice(0, 30);
  }, [query]);

  const choose = (c: CityLocation) => {
    onPick(c);
    setQuery('');
    onClose();
  };

  const locate = () => {
    const failed = say('लोकेशन नहीं मिली। नीचे से शहर चुनें।', 'Location was not found. Choose a city below.');
    setProblem('');
    if (!navigator.geolocation) return setProblem(failed);
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const far = (c: CityLocation) => (c.lat - coords.latitude) ** 2 + ((c.lon - coords.longitude) * Math.cos((coords.latitude * Math.PI) / 180)) ** 2;
        choose(INDIAN_CITIES.reduce((best, c) => (far(c) < far(best) ? c : best)));
      },
      () => {
        setBusy(false);
        setProblem(failed);
      },
      { timeout: 10000 },
    );
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={say('आपका शहर', 'Your city')}>
      <BigButton look="sun" onClick={locate} disabled={busy}>
        <LocateFixed className="h-5 w-5" aria-hidden="true" />
        {busy ? say('ढूँढ रहे हैं…', 'Finding…') : say('मेरी लोकेशन लें', 'Use my location')}
      </BigButton>
      {problem && <p role="alert" className="rounded-2xl bg-stop-soft px-4 py-2.5 text-base text-stop-text">{problem}</p>}
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={say('शहर का नाम लिखें', 'Type a city name')}
        placeholder={say('शहर का नाम लिखें', 'Type a city name')}
        className="h-[52px] w-full shrink-0 rounded-full bg-tint px-5 text-lg text-text placeholder:text-text/70 focus:outline-none focus:ring-4 focus:ring-sun"
      />
      <ul className="flex flex-col">
        {list.map((c) => (
          <li key={c.id}>
            <button type="button" aria-pressed={c.id === city.id} onClick={() => choose(c)} className={`flex w-full min-h-[48px] items-center justify-between gap-3 rounded-2xl px-4 text-left text-lg ${c.id === city.id ? 'bg-solid font-bold text-solid-fg' : 'text-text'}`}>
              <span>{isEn ? c.nameEn ?? c.nameHi : c.nameHi}</span>
              <span className="text-base">{c.stateHi}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="py-3 text-base text-text">{say('यह शहर सूची में नहीं है। पास का बड़ा शहर लिखें।', 'This city is not in the list. Try a larger city nearby.')}</li>}
      </ul>
    </BottomSheet>
  );
};
