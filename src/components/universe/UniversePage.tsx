import React, { useMemo } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { INDIAN_CITIES, type CityLocation } from '../../data/indianCities';
import { cityAtLocal } from '../../lib/cityTime';
import { MyUniverse, type BirthMoment } from './MyUniverse';

/** दोनों मोड का एक ही पन्ना; जन्म का पल कुंडली से */
export const UniversePage: React.FC<{ city: CityLocation; moonRashi?: number | null; onAddBirth: () => void }> = ({ city, moonRashi, onAddBirth }) => {
  const { profile, kundali } = useUserProfile();
  const chartMoon = profile.isDefault ? null : kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? null;
  const birth = useMemo<BirthMoment | null>(() => {
    if (profile.isDefault) return null;
    const [y, m, d] = profile.birthDateStr.split('-').map(Number);
    const [h, min] = profile.birthTimeStr.split(':').map(Number);
    const place = INDIAN_CITIES.find((c) => c.id === profile.cityId);
    if (!place || [y, m, d, h, min].some((n) => !Number.isFinite(n))) return null;
    const at = Date.UTC(2000, m - 1, d, h, min);
    const date = new Date(at);
    date.setUTCFullYear(y);
    return { ms: date.getTime() - cityAtLocal(place, y, m, d, h * 60 + min).tzOffset * 3600000, city: place, name: profile.name };
  }, [profile]);
  return <MyUniverse city={city} moonRashi={moonRashi ?? chartMoon} birth={birth} onAddBirth={onAddBirth} />;
};
