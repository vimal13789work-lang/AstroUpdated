import { appNow } from '../../lib/cityTime';
export type SadhanaHabitId =
  | 'surya-arghya'
  | 'pranayama'
  | 'mantra-jap'
  | 'dhyana'
  | 'swadhyaya';

export interface SadhanaDayRecord {
  dateKey: string;
  habits: SadhanaHabitId[];
  completed: boolean;
}

export type SadhanaStoreMap = Record<string, SadhanaDayRecord>;

export type JournalCategoryId = 'dasha' | 'sadhana' | 'gratitude' | 'intuition';

export interface VedicJournalEntry {
  id: string;
  createdAt: string;
  dateKey: string;
  category: JournalCategoryId;
  title: string;
  content: string;
  tithiHi: string;
  nakshatraHi: string;
  mahadashaHi: string;
  antardashaHi: string;
}

export interface SadhanaHabitMeta {
  id: SadhanaHabitId;
  labelHi: string;
  labelEn: string;
  subtitleHi: string;
  subtitleEn: string;
}

export const SADHANA_HABITS: SadhanaHabitMeta[] = [
  {
    id: 'surya-arghya',
    labelHi: 'सूर्य अर्घ्य',
    labelEn: 'Surya Arghya',
    subtitleHi: 'प्रातः तांबे के पात्र से जल अर्पण',
    subtitleEn: 'Morning solar water offering',
  },
  {
    id: 'pranayama',
    labelHi: 'प्राणायाम',
    labelEn: 'Pranayama',
    subtitleHi: 'नाड़ी शोधन / अनुलोम-विलोम अभ्यास',
    subtitleEn: 'Guided breath regulation',
  },
  {
    id: 'mantra-jap',
    labelHi: 'मंत्र जप (१०८)',
    labelEn: 'Mantra Japa (108)',
    subtitleHi: 'दैनिक वार या नक्षत्र मंत्र स्मरण',
    subtitleEn: 'Daily Vara or Nakshatra mantra',
  },
  {
    id: 'dhyana',
    labelHi: 'ध्यान साधना',
    labelEn: 'Dhyana (10 min)',
    subtitleHi: 'शांत चित्त एवं साक्षी भाव अभ्यास',
    subtitleEn: 'Quiet breath-anchored stillness',
  },
  {
    id: 'swadhyaya',
    labelHi: 'स्वाध्याय व सेवा',
    labelEn: 'Swadhyaya & Seva',
    subtitleHi: 'ज्योतिष / शास्त्र अध्ययन या सात्त्विक कर्म',
    subtitleEn: 'Vedic study or mindful service',
  },
];

export const JOURNAL_CATEGORIES: {
  id: JournalCategoryId;
  labelHi: string;
  labelEn: string;
}[] = [
  { id: 'dasha', labelHi: 'दशा अवलोकन', labelEn: 'Dasha Reflection' },
  { id: 'sadhana', labelHi: 'साधना अनुभव', labelEn: 'Sadhana Note' },
  { id: 'gratitude', labelHi: 'कृतज्ञता', labelEn: 'Gratitude' },
  { id: 'intuition', labelHi: 'स्वप्न व अंतर्दृष्टि', labelEn: 'Intuition' },
];

const SADHANA_STORAGE_KEY = 'astropi_sadhana_streak_v1';
const JOURNAL_STORAGE_KEY = 'astropi_vedic_journal_v1';

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSadhanaStore(): SadhanaStoreMap {
  try {
    const raw = localStorage.getItem(SADHANA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as SadhanaStoreMap;
  } catch {
    return {};
  }
}

export function saveSadhanaStore(store: SadhanaStoreMap): SadhanaStoreMap {
  try {
    localStorage.setItem(SADHANA_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
  return store;
}

export function toggleSadhanaHabit(
  store: SadhanaStoreMap,
  dateKey: string,
  habitId: SadhanaHabitId
): SadhanaStoreMap {
  const existing = store[dateKey] ?? { dateKey, habits: [], completed: false };
  const hasHabit = existing.habits.includes(habitId);
  const nextHabits = hasHabit
    ? existing.habits.filter((h) => h !== habitId)
    : [...existing.habits, habitId];
  const nextCompleted = nextHabits.length > 0;
  const nextStore: SadhanaStoreMap = {
    ...store,
    [dateKey]: {
      dateKey,
      habits: nextHabits,
      completed: nextCompleted,
    },
  };
  return saveSadhanaStore(nextStore);
}

export function toggleSadhanaDayComplete(
  store: SadhanaStoreMap,
  dateKey: string
): SadhanaStoreMap {
  const existing = store[dateKey];
  const isCurrentlyCompleted = Boolean(existing?.completed || (existing?.habits.length ?? 0) > 0);
  const nextStore: SadhanaStoreMap = {
    ...store,
    [dateKey]: isCurrentlyCompleted
      ? { dateKey, habits: [], completed: false }
      : {
          dateKey,
          habits:
            existing && existing.habits.length > 0
              ? existing.habits
              : ['mantra-jap', 'dhyana'],
          completed: true,
        },
  };
  return saveSadhanaStore(nextStore);
}

export interface SadhanaStreakStats {
  last30Days: {
    dateKey: string;
    dayNum: number;
    monthShort: string;
    completed: boolean;
    habitCount: number;
    isToday: boolean;
  }[];
  completedLast30: number;
  currentStreak: number;
  bestStreak: number;
}

export function computeSadhanaStats(
  store: SadhanaStoreMap,
  referenceDate: Date = appNow()
): SadhanaStreakStats {
  const todayKey = toLocalDateKey(referenceDate);
  const last30Days: SadhanaStreakStats['last30Days'] = [];

  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - offset);
    const key = toLocalDateKey(d);
    const rec = store[key];
    const habitCount = rec?.habits.length ?? 0;
    const completed = Boolean(rec?.completed || habitCount > 0);
    last30Days.push({
      dateKey: key,
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      completed,
      habitCount,
      isToday: key === todayKey,
    });
  }

  const completedLast30 = last30Days.filter((d) => d.completed).length;

  // Current streak (counting backward from today, or yesterday if today not yet locked)
  let currentStreak = 0;
  const startIdx = last30Days[29].completed ? 29 : 28;
  for (let i = startIdx; i >= 0; i--) {
    if (last30Days[i].completed) {
      currentStreak++;
    } else {
      break;
    }
  }

  let bestStreak = 0;
  let run = 0;
  for (const day of last30Days) {
    if (day.completed) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 0;
    }
  }

  return {
    last30Days,
    completedLast30,
    currentStreak,
    bestStreak,
  };
}

export function loadVedicJournal(): VedicJournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed as VedicJournalEntry[];
  } catch {
    return [];
  }
}

export function saveVedicJournalEntry(
  input: Omit<VedicJournalEntry, 'id' | 'createdAt'>
): VedicJournalEntry[] {
  const existing = loadVedicJournal();
  const next: VedicJournalEntry = {
    ...input,
    id: `vj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...existing].slice(0, 150);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function deleteVedicJournalEntry(id: string): VedicJournalEntry[] {
  const updated = loadVedicJournal().filter((e) => e.id !== id);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
