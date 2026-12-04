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
  detailHi: string;
  detailEn: string;
  targetTimeHi: string;
  targetTimeEn: string;
}

export const SADHANA_HABITS: SadhanaHabitMeta[] = [
  {
    id: 'surya-arghya',
    labelHi: 'सूर्य अर्घ्य',
    labelEn: 'Surya Arghya',
    detailHi: 'तांबे के पात्र से प्रातः जल अर्पण व प्राणायाम',
    detailEn: 'Morning copper-vessel water offering at sunrise',
    targetTimeHi: 'सूर्योदय',
    targetTimeEn: 'Sunrise',
  },
  {
    id: 'pranayama',
    labelHi: 'प्राणायाम (१० मिनट)',
    labelEn: 'Pranayama (10 min)',
    detailHi: 'नाड़ी शोधन अथवा भ्रामरी से श्वास संतुलन',
    detailEn: 'Nadi Shodhana or Bhramari breath regulation',
    targetTimeHi: 'प्रातः',
    targetTimeEn: 'Morning',
  },
  {
    id: 'mantra-jap',
    labelHi: 'मंत्र जप (११ / १०८)',
    labelEn: 'Mantra Japa (11 / 108)',
    detailHi: 'दैनिक वार अथवा नक्षत्र मंत्र का शांत स्मरण',
    detailEn: 'Quiet recitation of daily Vara or Nakshatra mantra',
    targetTimeHi: 'प्रातः / संध्या',
    targetTimeEn: 'Morning / Dusk',
  },
  {
    id: 'dhyana',
    labelHi: 'मौन ध्यान',
    labelEn: 'Stillness Dhyana',
    detailHi: 'दस मिनट साक्षी भाव में स्थिर एकाग्रता',
    detailEn: '10 minutes of witness-awareness meditation',
    targetTimeHi: 'ब्रह्म / संध्या',
    targetTimeEn: 'Brahma / Dusk',
  },
  {
    id: 'swadhyaya',
    labelHi: 'स्वाध्याय व आत्म-चिंतन',
    labelEn: 'Swadhyaya & Reflection',
    detailHi: 'तिथि, नक्षत्र या दशा अनुभव का संक्षिप्त लेखन',
    detailEn: 'Brief reflection on Tithi, Nakshatra, or Dasha theme',
    targetTimeHi: 'रात्रि पूर्व',
    targetTimeEn: 'Evening',
  },
];

export type SadhanaCompletionMap = Record<string, SadhanaHabitId[]>;

export type VedicJournalCategory = 'dasha' | 'sadhana' | 'gratitude' | 'intuition';

export interface VedicJournalEntry {
  id: string;
  createdAt: string;
  dateKey: string;
  category: VedicJournalCategory;
  title: string;
  content: string;
  tithiHi: string;
  nakshatraHi: string;
  pakshaHi: string;
  mahadashaHi: string;
  antardashaHi: string;
}

const SADHANA_STORAGE_KEY = 'astropi_sadhana_streak_v1';
const JOURNAL_STORAGE_KEY = 'astropi_vedic_journal_v1';

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSadhanaCompletions(): SadhanaCompletionMap {
  try {
    const raw = localStorage.getItem(SADHANA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: SadhanaCompletionMap = {};
    const validIds = new Set<string>(SADHANA_HABITS.map((h) => h.id));
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(val)) {
        clean[key] = Array.from(
          new Set(val.filter((item): item is SadhanaHabitId => typeof item === 'string' && validIds.has(item)))
        );
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveSadhanaCompletions(map: SadhanaCompletionMap): void {
  try {
    localStorage.setItem(SADHANA_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function toggleSadhanaHabitForDate(
  current: SadhanaCompletionMap,
  dateKey: string,
  habitId: SadhanaHabitId
): SadhanaCompletionMap {
  const existing = current[dateKey] ?? [];
  const nextList = existing.includes(habitId)
    ? existing.filter((id) => id !== habitId)
    : [...existing, habitId];
  const updated: SadhanaCompletionMap = { ...current, [dateKey]: nextList };
  if (nextList.length === 0) {
    delete updated[dateKey];
  }
  saveSadhanaCompletions(updated);
  return updated;
}

export function setSadhanaHabitDoneForDate(
  current: SadhanaCompletionMap,
  dateKey: string,
  habitId: SadhanaHabitId
): SadhanaCompletionMap {
  const existing = current[dateKey] ?? [];
  if (existing.includes(habitId)) return current;
  const updated: SadhanaCompletionMap = {
    ...current,
    [dateKey]: [...existing, habitId],
  };
  saveSadhanaCompletions(updated);
  return updated;
}

export function markAllSadhanaForDate(
  current: SadhanaCompletionMap,
  dateKey: string
): SadhanaCompletionMap {
  const updated: SadhanaCompletionMap = {
    ...current,
    [dateKey]: SADHANA_HABITS.map((h) => h.id),
  };
  saveSadhanaCompletions(updated);
  return updated;
}

export interface SadhanaDaySummary {
  dateKey: string;
  dayNumber: number;
  labelShort: string;
  completedIds: SadhanaHabitId[];
  count: number;
  isToday: boolean;
}

export interface SadhanaStreakMetrics {
  days30: SadhanaDaySummary[];
  activeDaysIn30: number;
  currentStreak: number;
  bestStreak: number;
  completionPct30: number;
}

export function computeSadhanaMetrics(
  map: SadhanaCompletionMap,
  referenceDate: Date
): SadhanaStreakMetrics {
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const todayKey = formatLocalDateKey(ref);

  const days30: SadhanaDaySummary[] = [];
  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(ref);
    d.setDate(ref.getDate() - offset);
    const key = formatLocalDateKey(d);
    const completedIds = map[key] ?? [];
    days30.push({
      dateKey: key,
      dayNumber: d.getDate(),
      labelShort: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      completedIds,
      count: completedIds.length,
      isToday: key === todayKey,
    });
  }

  const activeDaysIn30 = days30.filter((d) => d.count > 0).length;

  // Compute current streak ending on referenceDate (or yesterday if today not yet logged)
  let currentStreak = 0;
  let cursor = new Date(ref);
  if ((map[formatLocalDateKey(cursor)]?.length ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const k = formatLocalDateKey(cursor);
    if ((map[k]?.length ?? 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Compute best streak across all stored dates
  const activeKeys = Object.keys(map)
    .filter((k) => (map[k]?.length ?? 0) > 0)
    .sort();
  let bestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;
  for (const key of activeKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const t = Date.UTC(y, m - 1, d);
    if (prevTime !== null && t - prevTime === 86400000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevTime = t;
  }

  return {
    days30,
    activeDaysIn30,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    completionPct30: Math.round((activeDaysIn30 / 30) * 100),
  };
}

export function loadVedicJournalEntries(): VedicJournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is VedicJournalEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as VedicJournalEntry).id === 'string' &&
        typeof (item as VedicJournalEntry).content === 'string'
    );
  } catch {
    return [];
  }
}

export function addVedicJournalEntry(
  input: Omit<VedicJournalEntry, 'id' | 'createdAt'>
): VedicJournalEntry[] {
  const existing = loadVedicJournalEntries();
  const entry: VedicJournalEntry = {
    ...input,
    id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [entry, ...existing].slice(0, 200);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function deleteVedicJournalEntry(id: string): VedicJournalEntry[] {
  const existing = loadVedicJournalEntries();
  const updated = existing.filter((e) => e.id !== id);
  try {
    localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
