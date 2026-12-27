import { useCallback, useState } from 'react';
import { useOnChartChange, useUserProfile } from '../context/UserProfileContext';

const KEY = 'astropi_simple_rashi_v1';

function saved(): number | null {
  try {
    const raw = localStorage.getItem(KEY);
    const n = raw === null ? NaN : Number(raw);
    return Number.isInteger(n) && n >= 0 && n < 12 ? n : null;
  } catch {
    return null;
  }
}

/** कुंडली हो तो उसकी चन्द्र राशि, नहीं तो खुद चुनी हुई राशि */
export function useMoonRashi(): [number | null, (rashi: number) => void] {
  const { profile, kundali } = useUserProfile();
  const [picked, setPicked] = useState<number | null>(saved);
  // कुंडली बदली तो उसी की चन्द्र राशि; पहले चुनी राशि आड़े न आए
  useOnChartChange(() => {
    setPicked(null);
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  });
  const pick = useCallback((i: number) => {
    setPicked(i);
    try {
      localStorage.setItem(KEY, String(i));
    } catch {
      // ignore
    }
  }, []);
  const chart = profile.isDefault ? null : kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? null;
  return [chart ?? picked, pick];
}
