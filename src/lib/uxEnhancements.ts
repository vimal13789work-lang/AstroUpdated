import { WorkspaceTabId } from '../types/navigation';

import { LOOKS } from '../themes';
import type { MyLookId } from '../themes/looks';

const LOOK_IDS = LOOKS.map((l) => l.id);
export const ACCENT_PALETTE_IDS = ['classic', 'rose', 'saffron', 'emerald', 'ocean', 'indigo', 'gold', ...LOOK_IDS] as const;
/** मूल सूची, या अपनी बनाई थीम (my-कोड) */
export type AccentPaletteId = (typeof ACCENT_PALETTE_IDS)[number] | MyLookId;
export type UiDensityId = 'compact' | 'comfortable' | 'spacious';
export type ReadingComfortId = 'standard' | 'relaxed' | 'dyslexia';

export interface AccentPaletteMeta {
  id: AccentPaletteId;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
  swatchLight: string;
  swatchDark: string;
}

/** swatchLight = मुख्य रंग, swatchDark = साथ का चमकीला रंग */
export const ACCENT_PALETTES: AccentPaletteMeta[] = [
  { id: 'classic', labelEn: 'Midnight and marigold', labelHi: 'नीला और हल्दी', descEn: 'The original look', descHi: 'मूल रंग', swatchLight: '#111A45', swatchDark: '#FFC93C' },
  { id: 'rose', labelEn: 'Gulal pink', labelHi: 'गुलाल', descEn: 'Pink and lilac', descHi: 'गुलाबी और बैंगनी', swatchLight: '#7A1F45', swatchDark: '#E9BFFF' },
  { id: 'saffron', labelEn: 'Kesar', labelHi: 'केसर', descEn: 'Saffron and yellow', descHi: 'केसरिया और पीला', swatchLight: '#6B2A0C', swatchDark: '#FFC46B' },
  { id: 'emerald', labelEn: 'Mehendi', labelHi: 'मेहंदी', descEn: 'Green and lime', descHi: 'हरा और धानी', swatchLight: '#0E4632', swatchDark: '#C8E27A' },
  { id: 'ocean', labelEn: 'Lagoon', labelHi: 'फ़िरोज़ी', descEn: 'Teal and peach', descHi: 'फ़िरोज़ी और आड़ू', swatchLight: '#0C4250', swatchDark: '#FFC2A1' },
  { id: 'indigo', labelEn: 'Jamun', labelHi: 'जामुनी', descEn: 'Purple and pink', descHi: 'जामुनी और गुलाबी', swatchLight: '#3A2470', swatchDark: '#FFBBD6' },
  { id: 'gold', labelEn: 'Golden night', labelHi: 'स्वर्ण रात', descEn: 'Black and gold, with its own look', descHi: 'काला और सुनहरा, अपने अलग रूप में', swatchLight: '#121212', swatchDark: '#E8D49A' },
  ...LOOKS.map((l): AccentPaletteMeta => ({ id: l.id, labelEn: l.en, labelHi: l.hi, descEn: l.noteEn, descHi: l.noteHi, swatchLight: l.colors.accent, swatchDark: l.colors.accent })),
];

export const UX_STORAGE_KEYS = {
  RECENT_VIEWS: 'astropi_recent_views_v1',
  PINNED_TOOLS: 'astropi_pinned_tools_v1',
  DAILY_SANKALP: 'astropi_daily_sankalp_v1',
  ORACLE_READINGS: 'astropi_oracle_readings_v1',
  RECENT_SCRIPTURES: 'astropi_recent_scriptures_v1',
  PAATH_STATS: 'astropi_paath_stats_v1',
  RECENT_CITIES: 'astropi_recent_cities_v1',
  COLLAPSED_WIDGETS: 'astropi_collapsed_widgets_v1',
  READER_THEME: 'astropi_bhakti_reader_theme_v1',
  HAPTICS: 'ui.hapticsEnabled',
} as const;

let sharedAudioContext: AudioContext | null = null;

/**
 * Returns a single shared AudioContext instance across the app so repeated chimes
 * never exhaust the browser's hardware AudioContext pool (typically 6 contexts).
 */
export function getSharedAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => undefined);
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function triggerHaptic(kind: 'light' | 'medium' | 'success' = 'light'): void {
  try {
    if (localStorage.getItem(UX_STORAGE_KEYS.HAPTICS) === 'false') return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (kind === 'light') navigator.vibrate(10);
    else if (kind === 'medium') navigator.vibrate(20);
    else navigator.vibrate([15, 40, 22]);
  } catch {
    // ignore unsupported environments
  }
}

export function playGentleBell(freq = 528, durationSec = 0.45): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // already disconnected
      }
    };
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.05);
  } catch {
    // ignore audio block
  }
}

export interface RecentViewItem {
  key: string;
  tab: WorkspaceTabId;
  subView?: string;
  labelEn: string;
  labelHi: string;
  icon: string;
  visitedAt: number;
}

export function loadRecentViews(): RecentViewItem[] {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.RECENT_VIEWS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentViewItem[]).slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function recordRecentView(item: Omit<RecentViewItem, 'visitedAt'>): RecentViewItem[] {
  const prev = loadRecentViews().filter((x) => x.key !== item.key);
  const next: RecentViewItem[] = [{ ...item, visitedAt: Date.now() }, ...prev].slice(0, 8);
  try {
    localStorage.setItem(UX_STORAGE_KEYS.RECENT_VIEWS, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearRecentViews(): void {
  try {
    localStorage.removeItem(UX_STORAGE_KEYS.RECENT_VIEWS);
  } catch {
    // ignore
  }
}

export type PinnedToolsMap = Record<string, string[]>;

export function loadPinnedTools(scope: string): string[] {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.PINNED_TOOLS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PinnedToolsMap;
    return Array.isArray(parsed?.[scope]) ? parsed[scope] : [];
  } catch {
    return [];
  }
}

export function togglePinnedTool(scope: string, toolId: string): string[] {
  let map: PinnedToolsMap = {};
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.PINNED_TOOLS);
    if (raw) map = JSON.parse(raw) as PinnedToolsMap;
  } catch {
    map = {};
  }
  const current = Array.isArray(map[scope]) ? map[scope] : [];
  const next = current.includes(toolId)
    ? current.filter((id) => id !== toolId)
    : [toolId, ...current].slice(0, 8);
  map[scope] = next;
  try {
    localStorage.setItem(UX_STORAGE_KEYS.PINNED_TOOLS, JSON.stringify(map));
  } catch {
    // ignore
  }
  return next;
}

export interface DailySankalpEntry {
  dateKey: string;
  text: string;
  completed: boolean;
  updatedAt: number;
}

export function loadAllSankalps(): Record<string, DailySankalpEntry> {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.DAILY_SANKALP);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DailySankalpEntry>;
  } catch {
    return {};
  }
}

export function loadDailySankalp(dateKey: string): DailySankalpEntry | null {
  const all = loadAllSankalps();
  return all[dateKey] ?? null;
}

export function saveDailySankalp(dateKey: string, text: string, completed = false): DailySankalpEntry {
  const all = loadAllSankalps();
  const entry: DailySankalpEntry = {
    dateKey,
    text: text.trim(),
    completed,
    updatedAt: Date.now(),
  };
  if (!entry.text) {
    delete all[dateKey];
  } else {
    all[dateKey] = entry;
  }
  const keys = Object.keys(all).sort().slice(-45);
  const trimmed: Record<string, DailySankalpEntry> = {};
  for (const k of keys) trimmed[k] = all[k];
  try {
    localStorage.setItem(UX_STORAGE_KEYS.DAILY_SANKALP, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
  return entry;
}

export interface SavedOracleReading {
  id: string;
  vidyaId: string;
  vidyaLabelEn: string;
  vidyaLabelHi: string;
  profileName: string;
  question: string;
  summary: string;
  dateKey: string;
  createdAt: number;
}

export function loadOracleReadings(): SavedOracleReading[] {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.ORACLE_READINGS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedOracleReading[]) : [];
  } catch {
    return [];
  }
}

export function saveOracleReading(
  reading: Omit<SavedOracleReading, 'id' | 'createdAt'>
): SavedOracleReading[] {
  const prev = loadOracleReadings();
  const item: SavedOracleReading = {
    ...reading,
    id: `oracle_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  };
  const next = [item, ...prev].slice(0, 50);
  try {
    localStorage.setItem(UX_STORAGE_KEYS.ORACLE_READINGS, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteOracleReading(id: string): SavedOracleReading[] {
  const next = loadOracleReadings().filter((r) => r.id !== id);
  try {
    localStorage.setItem(UX_STORAGE_KEYS.ORACLE_READINGS, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadRecentScriptureIds(): string[] {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.RECENT_SCRIPTURES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]).slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function recordRecentScripture(id: string): string[] {
  const next = [id, ...loadRecentScriptureIds().filter((x) => x !== id)].slice(0, 8);
  try {
    localStorage.setItem(UX_STORAGE_KEYS.RECENT_SCRIPTURES, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export interface PaathStats {
  totalCompleted: number;
  byEntryId: Record<string, number>;
  lastDateKey: string | null;
}

export function loadPaathStats(): PaathStats {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.PAATH_STATS);
    if (!raw) return { totalCompleted: 0, byEntryId: {}, lastDateKey: null };
    const parsed = JSON.parse(raw) as Partial<PaathStats>;
    return {
      totalCompleted: typeof parsed.totalCompleted === 'number' ? parsed.totalCompleted : 0,
      byEntryId: parsed.byEntryId && typeof parsed.byEntryId === 'object' ? parsed.byEntryId : {},
      lastDateKey: typeof parsed.lastDateKey === 'string' ? parsed.lastDateKey : null,
    };
  } catch {
    return { totalCompleted: 0, byEntryId: {}, lastDateKey: null };
  }
}

export function markPaathCompleted(entryId: string, dateKey: string): PaathStats {
  const stats = loadPaathStats();
  const next: PaathStats = {
    totalCompleted: stats.totalCompleted + 1,
    byEntryId: {
      ...stats.byEntryId,
      [entryId]: (stats.byEntryId[entryId] ?? 0) + 1,
    },
    lastDateKey: dateKey,
  };
  try {
    localStorage.setItem(UX_STORAGE_KEYS.PAATH_STATS, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadRecentCityIds(): string[] {
  try {
    const raw = localStorage.getItem(UX_STORAGE_KEYS.RECENT_CITIES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function recordRecentCity(cityId: string): string[] {
  if (!cityId || cityId === 'gps-custom') return loadRecentCityIds();
  const next = [cityId, ...loadRecentCityIds().filter((id) => id !== cityId)].slice(0, 6);
  try {
    localStorage.setItem(UX_STORAGE_KEYS.RECENT_CITIES, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export interface StorageCategoryBreakdown {
  id: string;
  labelEn: string;
  labelHi: string;
  bytes: number;
  keys: string[];
}

export function getLocalStorageBreakdown(): {
  totalBytes: number;
  categories: StorageCategoryBreakdown[];
} {
  const buckets: Record<string, StorageCategoryBreakdown> = {
    profiles: {
      id: 'profiles',
      labelEn: 'Birth Profiles & Kundali Vault',
      labelHi: 'जन्म प्रोफ़ाइल व कुंडली वॉल्ट',
      bytes: 0,
      keys: [],
    },
    journals: {
      id: 'journals',
      labelEn: 'Behaviour Logs, Journals & Readings',
      labelHi: 'व्यवहार लॉग, जर्नल व पठन इतिहास',
      bytes: 0,
      keys: [],
    },
    sadhana: {
      id: 'sadhana',
      labelEn: 'Bhakti, Mala, Paath & Sankalp',
      labelHi: 'भक्ति, माला, पाठ व संकल्प',
      bytes: 0,
      keys: [],
    },
    chat: {
      id: 'chat',
      labelEn: 'Acharya Chat & Pinned Insights',
      labelHi: 'आचार्य संवाद व सहेजे गए निष्कर्ष',
      bytes: 0,
      keys: [],
    },
    cache: {
      id: 'cache',
      labelEn: 'Offline Ephemeris & API Cache',
      labelHi: 'ऑफ़लाइन कैश व गणना संग्रह',
      bytes: 0,
      keys: [],
    },
    prefs: {
      id: 'prefs',
      labelEn: 'UI Preferences, Layout & Recents',
      labelHi: 'UI सेटिंग्स, लेआउट व हाल के दृश्य',
      bytes: 0,
      keys: [],
    },
  };

  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      const val = localStorage.getItem(k) ?? '';
      const bytes = (k.length + val.length) * 2;
      totalBytes += bytes;

      let target = 'prefs';
      if (k.includes('profile') || k.includes('partner') || k.includes('kundali')) {
        target = 'profiles';
      } else if (k.includes('behaviour') || k.includes('journal') || k.includes('oracle') || k.includes('swapna')) {
        target = 'journals';
      } else if (k.includes('bhakti') || k.includes('sadhana') || k.includes('mala') || k.includes('paath') || k.includes('sankalp')) {
        target = 'sadhana';
      } else if (k.includes('chat')) {
        target = 'chat';
      } else if (k.includes('cache') || k.includes('swiss') || k.includes('usage')) {
        target = 'cache';
      }

      buckets[target].bytes += bytes;
      buckets[target].keys.push(k);
    }
  } catch {
    // ignore
  }

  return {
    totalBytes,
    categories: Object.values(buckets).sort((a, b) => b.bytes - a.bytes),
  };
}

export function clearStorageKeys(keys: string[]): number {
  let removed = 0;
  try {
    for (const k of keys) {
      localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // ignore
  }
  return removed;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildPanchangIcsFile(
  date: Date,
  cityName: string,
  windows: Array<{ title: string; startMinutes: number; endMinutes: number; description: string }>
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const formatIcsTime = (mins: number) => {
    const wrapped = ((Math.round(mins) % 1440) + 1440) % 1440;
    const hh = pad(Math.floor(wrapped / 60));
    const mm = pad(wrapped % 60);
    return `${y}${m}${d}T${hh}${mm}00`;
  };
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI Surya Panchang//EN',
    'CALSCALE:GREGORIAN',
  ];
  windows.forEach((w, idx) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:astropi-${y}${m}${d}-${idx}@suryapanchang`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatIcsTime(w.startMinutes)}`,
      `DTEND:${formatIcsTime(Math.max(w.startMinutes + 15, w.endMinutes))}`,
      `SUMMARY:${w.title.replace(/[,;]/g, ' ')}`,
      `LOCATION:${cityName.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:${w.description.replace(/\n/g, '\\n').replace(/[,;]/g, ' ')}`,
      'END:VEVENT'
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function getPreferredScrollBehavior(): ScrollBehavior {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'auto';
  }
  return 'smooth';
}

