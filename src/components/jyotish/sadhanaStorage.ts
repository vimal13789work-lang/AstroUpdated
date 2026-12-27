import { appNow } from '../../lib/cityTime';
export type SadhanaHabitId =
  | 'surya-arghya'
  | 'pranayama'
  | 'mantra-jap'
  | 'dhyana'
  | 'swadhyaya';

export interface SadhanaHabitMeta {
  id: SadhanaHabitId;
  labelHi: string;
  labelEn: string;
  targetHi: string;
  targetEn: string;
}

export const SADHANA_HABITS: SadhanaHabitMeta[] = [
  {
    id: 'surya-arghya',
    labelHi: 'सूर्य अर्घ्य व प्रातः स्मरण',
    labelEn: 'Surya Arghya & Dawn Prayer',
    targetHi: 'सूर्योदय काल',
    targetEn: 'At Sunrise',
  },
  {
    id: 'pranayama',
    labelHi: 'प्राणायाम व नाड़ी शोधन',
    labelEn: 'Pranayama & Breathwork',
    targetHi: '१०–१५ मिनट',
    targetEn: '10–15 min',
  },
  {
    id: 'mantra-jap',
    labelHi: 'दैनिक मंत्र जप',
    labelEn: 'Daily Mantra Japa',
    targetHi: '२१ या १०८ आवृत्ति',
    targetEn: '21 or 108 reps',
  },
  {
    id: 'dhyana',
    labelHi: 'मौन ध्यान (ध्यान साधना)',
    labelEn: 'Silent Meditation (Dhyana)',
    targetHi: '१० मिनट',
    targetEn: '10 min',
  },
  {
    id: 'swadhyaya',
    labelHi: 'स्वाध्याय व संध्या दीपदान',
    labelEn: 'Swadhyaya & Sandhya Deepdan',
    targetHi: 'संध्या काल',
    targetEn: 'Evening',
  },
];

export type SadhanaProgressMap = Record<string, SadhanaHabitId[]>;

export type VedicJournalCategory = 'dasha' | 'sadhana' | 'gratitude' | 'intuition';

export interface VedicJournalEntry {
  id: string;
  dateKey: string;
  createdAtIso: string;
  category: VedicJournalCategory;
  title: string;
  body: string;
  tithiHi: string;
  nakshatraHi: string;
  mahadashaHi: string;
  antardashaHi: string;
}

const SADHANA_STORAGE_KEY = 'astropi_sadhana_streak_v1';
const JOURNAL_STORAGE_KEY = 'astropi_vedic_journal_v1';

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSadhanaProgress(): SadhanaProgressMap {
  try {
    const raw = localStorage.getItem(SADHANA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as SadhanaProgressMap;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveSadhanaProgress(map: SadhanaProgressMap): SadhanaProgressMap {
  try {
    localStorage.setItem(SADHANA_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // ignore quota errors
  }
  return map;
}

export function toggleSadhanaHabit(
  current: SadhanaProgressMap,
  dateKey: string,
  habitId: SadhanaHabitId
): SadhanaProgressMap {
  const existing = current[dateKey] ?? [];
  const nextForDay = existing.includes(habitId)
    ? existing.filter((h) => h !== habitId)
    : [...existing, habitId];
  const next: SadhanaProgressMap = { ...current };
  if (nextForDay.length === 0) {
    delete next[dateKey];
  } else {
    next[dateKey] = nextForDay;
  }
  return saveSadhanaProgress(next);
}

export function toggleFullDaySadhana(
  current: SadhanaProgressMap,
  dateKey: string
): SadhanaProgressMap {
  const existing = current[dateKey] ?? [];
  const next: SadhanaProgressMap = { ...current };
  if (existing.length > 0) {
    delete next[dateKey];
  } else {
    next[dateKey] = SADHANA_HABITS.map((h) => h.id);
  }
  return saveSadhanaProgress(next);
}

export interface SadhanaStreakStats {
  last30Days: {
    dateKey: string;
    labelShort: string;
    completedCount: number;
    isComplete: boolean;
    isToday: boolean;
  }[];
  completedLast30: number;
  currentStreak: number;
  longestStreak: number;
}

export function computeSadhanaStreakStats(
  map: SadhanaProgressMap,
  referenceDate: Date = appNow()
): SadhanaStreakStats {
  const todayKey = toLocalDateKey(referenceDate);
  const last30Days: SadhanaStreakStats['last30Days'] = [];

  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - offset);
    const key = toLocalDateKey(d);
    const habits = map[key] ?? [];
    const labelShort = `${String(d.getDate()).padStart(2, '0')}/${String(
      d.getMonth() + 1
    ).padStart(2, '0')}`;
    last30Days.push({
      dateKey: key,
      labelShort,
      completedCount: habits.length,
      isComplete: habits.length > 0,
      isToday: key === todayKey,
    });
  }

  const completedLast30 = last30Days.filter((d) => d.isComplete).length;

  // Current uninterrupted streak counting backward from today (or yesterday if today not yet logged)
  let currentStreak = 0;
  const cursor = new Date(referenceDate);
  if ((map[todayKey] ?? []).length === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const key = toLocalDateKey(cursor);
    if ((map[key] ?? []).length > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Longest streak across all logged dates
  const completedKeys = Object.keys(map)
    .filter((k) => (map[k] ?? []).length > 0)
    .sort();
  let longestStreak = currentStreak;
  let running = 0;
  let prevTime: number | null = null;
  for (const key of completedKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const t = Date.UTC(y, m - 1, d);
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  return {
    last30Days,
    completedLast30,
    currentStreak,
    longestStreak,
  };
}

export function loadVedicJournal(): VedicJournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as VedicJournalEntry[];
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveVedicJournalEntry(
  entry: Omit<VedicJournalEntry, 'id' | 'createdAtIso'>
): VedicJournalEntry[] {
  const existing = loadVedicJournal();
  const nextItem: VedicJournalEntry = {
    ...entry,
    id: `vj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAtIso: new Date().toISOString(),
  };
  const updated = [nextItem, ...existing].slice(0, 160);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // ignore
  }
  return updated;
}

export function deleteVedicJournalEntry(id: string): VedicJournalEntry[] {
  const updated = loadVedicJournal().filter((e) => e.id !== id);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // ignore
  }
  return updated;
}
