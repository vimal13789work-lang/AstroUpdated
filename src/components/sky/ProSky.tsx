import React, { useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import type { CityLocation } from '../../data/indianCities';
import { SkyHome } from './SkyHome';

/** प्रो: फ़ोन और टैबलेट पर पहले आसान रूप; बड़ी स्क्रीन पर सीधे पूरी वेधशाला */
export const ProSky: React.FC<{ date: Date; city: CityLocation; children: React.ReactNode }> = ({ date, city, children }) => {
  const { profile, kundali } = useUserProfile();
  const [small] = useState(() => window.innerWidth < 768 || (window.innerWidth < 1100 && window.matchMedia('(pointer: coarse)').matches));
  if (!small) return <>{children}</>;
  const moon = profile.isDefault ? null : kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? null;
  return <div style={{ '--sky-dock': '84px' } as React.CSSProperties}><SkyHome date={date} city={city} moonRashi={moon}>{children}</SkyHome></div>;
};
