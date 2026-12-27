import { appNow } from '../lib/cityTime';
import { useEffect, useState } from 'react';

/** हर 20 सेकंड में, और ऐप दोबारा सामने आते ही, सही समय */
export function useNow(): Date {
  const [now, setNow] = useState(() => appNow());
  useEffect(() => {
    const tick = () => setNow(appNow());
    const timer = window.setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}
