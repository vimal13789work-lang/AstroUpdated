/**
 * "क्या यह सही निकला?" के जवाब, और उनसे 14 शास्त्रों का वज़न।
 *
 * हर जवाब से पता चलता है कि दिन असल में कैसा रहा। जिस शास्त्र ने उस दिन वैसा ही कहा था, उसका वज़न धीरे-धीरे बढ़ता है।
 * थोड़े जवाबों पर कुछ नहीं बदलता (LEARN_AFTER), और किसी का वज़न आधे से कम या पौने दो गुने से ज़्यादा नहीं होता।
 * सब कुछ इसी डिवाइस पर, हर व्यक्ति का अलग।
 */
import { addOwned, ownedBy, readActiveProfileId } from './scanOwner';

export type DayAnswer = 'yes' | 'better' | 'worse';
export type Tone = 1 | 0 | -1;

export interface DayFeedback {
  id: string;
  profileId: string;
  /** किस दिन के बारे में, YYYY-MM-DD */
  date: string;
  answer: DayAnswer;
  /** हमने क्या कहा था */
  told: Tone;
  /** उस दिन हर शास्त्र का अंक */
  scores: Record<string, number>;
}

const KEY = 'astropi_day_feedback_v1';
export const DAY_FEEDBACK_EVENT = 'astropi-day-feedback';
export const LEARN_AFTER = 7;
const KEEP = 180;
/** इतने काल्पनिक "औसत" दिन पहले से माने जाते हैं, ताकि दो-चार जवाब वज़न न हिला दें */
const PRIOR = 14;

export const toneOf = (score: number): Tone => (score >= 66 ? 1 : score >= 54 ? 0 : -1);

function readAll(): DayFeedback[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const loadDayFeedback = (profileId: string = readActiveProfileId()): DayFeedback[] => ownedBy(readAll(), profileId);

export function saveDayFeedback(entry: Omit<DayFeedback, 'id'>): void {
  const id = `${entry.profileId}:${entry.date}`;
  try {
    localStorage.setItem(KEY, JSON.stringify(addOwned(readAll(), { ...entry, id }, KEEP)));
    window.dispatchEvent(new Event(DAY_FEEDBACK_EVENT));
  } catch {
    // जगह न हो तो जवाब सहेजे बिना भी ऐप चलती रहे
  }
}

/** दिन असल में कैसा रहा */
export function actualTone(f: Pick<DayFeedback, 'answer' | 'told'>): Tone {
  if (f.answer === 'yes') return f.told;
  return f.answer === 'better' ? (f.told === -1 ? 0 : 1) : f.told === 1 ? 0 : -1;
}

/** हर शास्त्र का गुणक (1 = जैसा था) */
export function learnedMultipliers(list: DayFeedback[]): Record<string, number> {
  if (list.length < LEARN_AFTER) return {};
  const ids = [...new Set(list.flatMap((f) => Object.keys(f.scores)))];
  const hit: Record<string, { sum: number; n: number }> = {};
  for (const id of ids) hit[id] = { sum: 0, n: 0 };
  for (const f of list) {
    const real = actualTone(f);
    for (const id of ids) {
      const s = f.scores[id];
      if (!Number.isFinite(s)) continue;
      hit[id].sum += 1 - Math.abs(toneOf(s) - real) / 2;
      hit[id].n++;
    }
  }
  const total = ids.reduce((a, id) => a + hit[id].sum, 0);
  const count = ids.reduce((a, id) => a + hit[id].n, 0);
  const avg = count ? total / count : 0.5;
  const out: Record<string, number> = {};
  for (const id of ids) {
    const acc = (hit[id].sum + PRIOR * avg) / (hit[id].n + PRIOR);
    out[id] = Number(Math.max(0.5, Math.min(1.75, 1 + (acc - avg) * 3.5)).toFixed(3));
  }
  return out;
}

export function feedbackSummary(list: DayFeedback[]): { total: number; right: number; learning: boolean; left: number } {
  return {
    total: list.length,
    right: list.filter((f) => f.answer === 'yes').length,
    learning: list.length >= LEARN_AFTER,
    left: Math.max(0, LEARN_AFTER - list.length),
  };
}
