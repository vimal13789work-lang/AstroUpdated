import { appNow } from '../lib/cityTime';
import { useCallback, useEffect, useState } from 'react';

const STORAGE_JAP_COUNT_KEY = 'surya_panchang_jap_count_v1';
const STORAGE_STREAK_KEY = 'surya_panchang_streak_v1';
const STORAGE_LAST_JAP_DATE_KEY = 'surya_panchang_last_jap_date_v1';

export function useJapCounter() {
  const [japCount, setJapCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_JAP_COUNT_KEY);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const [streak, setStreak] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STREAK_KEY);
      return raw ? parseInt(raw, 10) || 1 : 1;
    } catch {
      return 1;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_JAP_COUNT_KEY, String(japCount));
    } catch {
      // ignore
    }
  }, [japCount]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STREAK_KEY, String(streak));
    } catch {
      // ignore
    }
  }, [streak]);

  const incrementJap = useCallback((amount: number = 1) => {
    setJapCount((prev) => {
      const next = prev + amount;
      try {
        localStorage.setItem(STORAGE_JAP_COUNT_KEY, String(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    try {
      const todayStr = appNow().toDateString();
      const lastDate = localStorage.getItem(STORAGE_LAST_JAP_DATE_KEY);
      if (lastDate !== todayStr) {
        localStorage.setItem(STORAGE_LAST_JAP_DATE_KEY, todayStr);
        setStreak((s) => s + 1);
      }
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const resetJap = useCallback(() => {
    setJapCount(0);
    try {
      localStorage.setItem(STORAGE_JAP_COUNT_KEY, '0');
    } catch {
      // ignore storage quota errors
    }
  }, []);

  return {
    japCount,
    streak,
    incrementJap,
    resetJap,
  };
}
