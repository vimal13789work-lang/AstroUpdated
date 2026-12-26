/** "क्या यह सही निकला?": सिर्फ़ गिनती। इससे कोई नतीजा या नियम नहीं बदलता। */
export type CheckAnswer = 'yes' | 'part' | 'no';
export interface DayCheck { who: string; date: string; answer: CheckAnswer }
const KEY = 'astropi_day_check_v1';
const KEEP = 400;
export const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function loadChecks(who: string): DayCheck[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x?.who === who && /^\d{4}-\d\d-\d\d$/.test(x.date)) : [];
  } catch {
    return [];
  }
}
export function saveCheck(entry: DayCheck): void {
  try {
    const all: DayCheck[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    const rest = (Array.isArray(all) ? all : []).filter((x) => !(x.who === entry.who && x.date === entry.date));
    localStorage.setItem(KEY, JSON.stringify([...rest, entry].slice(-KEEP)));
  } catch {
    // जगह न हो तो जवाब सहेजे बिना भी ऐप चले
  }
}
/** पिछले 30 दिन की गिनती */
export function checkCount(list: readonly DayCheck[], today: Date): { total: number; yes: number; part: number } {
  const from = keyOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29));
  const near = list.filter((x) => x.date >= from && x.date <= keyOf(today));
  return { total: near.length, yes: near.filter((x) => x.answer === 'yes').length, part: near.filter((x) => x.answer === 'part').length };
}
/** शाम 6 बजे से आज का सवाल; सुबह 11 तक कल का, अगर कल जवाब नहीं दिया और पहले कभी दिया है */
export function askAbout(now: Date, list: readonly DayCheck[]): Date | null {
  const h = now.getHours();
  if (h >= 18) return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
  return h < 11 && list.length > 0 && !list.some((x) => x.date === keyOf(y)) ? y : null;
}
