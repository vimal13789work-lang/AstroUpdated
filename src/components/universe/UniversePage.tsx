import React, { useMemo } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { INDIAN_CITIES, type CityLocation } from '../../data/indianCities';
import { cityAtLocal } from '../../lib/cityTime';
import type { Person } from '../../lib/skyMine';
import { MyUniverse } from './MyUniverse';

const person = (p: { name: string; birthDateStr: string; birthTimeStr: string; cityId: string }, id: string): Person | null => {
  const [y, m, d] = p.birthDateStr.split('-').map(Number);
  const [h, min] = p.birthTimeStr.split(':').map(Number);
  const city = INDIAN_CITIES.find((c) => c.id === p.cityId);
  if (!city || [y, m, d, h, min].some((n) => !Number.isFinite(n))) return null;
  const date = new Date(Date.UTC(2000, m - 1, d, h, min));
  date.setUTCFullYear(y);
  return { id, name: p.name, birthDateStr: p.birthDateStr, birthTimeStr: p.birthTimeStr, city, ms: date.getTime() - cityAtLocal(city, y, m, d, h * 60 + min).tzOffset * 3600000 };
};

/** दोनों मोड का एक ही पन्ना; जन्म का पल कुंडली से */
export const UniversePage: React.FC<{ city: CityLocation; moonRashi?: number | null; onAddBirth: () => void }> = ({ city, moonRashi, onAddBirth }) => {
  const { profile, kundali, savedProfiles, activeProfileId } = useUserProfile();
  const chartMoon = profile.isDefault ? null : kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? null;
  const birth = useMemo(() => (profile.isDefault ? null : person(profile, activeProfileId)), [profile, activeProfileId]);
  const people = useMemo(() => savedProfiles.flatMap((p) => (p.isDefault ? [] : person(p, p.id) ?? [])), [savedProfiles]);
  return <MyUniverse city={city} moonRashi={moonRashi ?? chartMoon} birth={birth} people={people} profileId={activeProfileId} onAddBirth={onAddBirth} />;
};
