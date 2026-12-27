/** My Universe की फ़ोन पर रखी चीज़ें: सेटिंग, सहेजे पल, खेल के अंक, रोज़ का लक्ष्य और आसमान डायरी। कहीं नहीं जातीं। */
const read = <T,>(key: string, ok: (v: unknown) => v is T, none: T): T => {
  try { const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null'); return ok(v) ? v : none; } catch { return none; }
};
const write = (key: string, v: unknown): boolean => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };

export interface Prefs {
  /** 0 शहर, 1 कस्बा, 2 गाँव */
  dark: 0 | 1 | 2;
  twinkle: boolean; big: boolean; hand: boolean; saver: boolean; autoRed: boolean;
  /** दिशा का सुधार, अंश */
  yaw: number;
}
export const PREFS: Prefs = { dark: 2, twinkle: true, big: false, hand: false, saver: false, autoRed: false, yaw: 0 };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function loadPrefs(): Prefs {
  const v = read('astropi_universe_prefs_v1', isObj, {});
  const out = { ...PREFS };
  for (const k of ['twinkle', 'big', 'hand', 'saver', 'autoRed'] as const) if (typeof v[k] === 'boolean') out[k] = v[k];
  if (v.dark === 0 || v.dark === 1 || v.dark === 2) out.dark = v.dark;
  if (typeof v.yaw === 'number' && Number.isFinite(v.yaw)) out.yaw = v.yaw % 360;
  return out;
}
export const savePrefs = (p: Prefs) => write('astropi_universe_prefs_v1', p);

export interface Moment { id: string; name: string; ms: number }
const MOMENTS = 'astropi_universe_moments_v1';
const isMoments = (v: unknown): v is Moment[] => Array.isArray(v) && v.every((m) => isObj(m) && typeof m.id === 'string' && typeof m.name === 'string' && Number.isFinite(m.ms));
export const loadMoments = (): Moment[] => read(MOMENTS, isMoments, []);
export function addMoment(name: string, ms: number): Moment[] {
  const list = [{ id: `${Date.now()}`, name: name.trim().slice(0, 40), ms }, ...loadMoments()].slice(0, 60);
  write(MOMENTS, list);
  return list;
}
export function dropMoment(id: string): Moment[] {
  const list = loadMoments().filter((m) => m.id !== id);
  write(MOMENTS, list);
  return list;
}

const isScores = (v: unknown): v is Record<string, number> => isObj(v) && Object.values(v).every((n) => typeof n === 'number');
const BEST = 'astropi_universe_best_v1';
export const bestScore = (game: string): number => read(BEST, isScores, {})[game] ?? 0;
/** नया सबसे अच्छा हो तो true */
export function putScore(game: string, n: number): boolean {
  const all = read(BEST, isScores, {});
  if (n <= (all[game] ?? 0)) return false;
  write(BEST, { ...all, [game]: n });
  return true;
}

const GOALS = 'astropi_universe_goals_v1';
const isDays = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
export const goalDays = (): string[] => read(GOALS, isDays, []);
export function doneGoal(day: string): string[] {
  const list = [...new Set([...goalDays(), day])].sort().slice(-400);
  write(GOALS, list);
  return list;
}
/** हर दिन वही लक्ष्य, हर बार खोलने पर नया नहीं */
export function goalOf<T>(day: number, list: readonly T[]): T | null {
  return list.length ? list[(((day * 7) % list.length) + list.length) % list.length] : null;
}

/* ---- डायरी: तस्वीरें बड़ी होती हैं, इसलिए IndexedDB ---- */
export interface Entry { id: number; ms: number; place: string; note: string; photo: Blob | null }
const open = () => new Promise<IDBDatabase>((yes, no) => {
  const r = indexedDB.open('astropi-sky-diary', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id' }); };
  r.onsuccess = () => yes(r.result);
  r.onerror = () => no(r.error);
});
async function run<T>(mode: IDBTransactionMode, make: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((yes, no) => {
      const tx = db.transaction('entries', mode);
      const r = make(tx.objectStore('entries'));
      tx.oncomplete = () => yes(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally { db.close(); }
}
export const diaryAll = async (): Promise<Entry[]> => ((await run('readonly', (s) => s.getAll())) as Entry[]).sort((a, b) => b.id - a.id);
export const diaryAdd = (e: Omit<Entry, 'id'>) => run('readwrite', (s) => s.put({ ...e, id: Date.now() }));
export const diaryDrop = (id: number) => run('readwrite', (s) => s.delete(id));
