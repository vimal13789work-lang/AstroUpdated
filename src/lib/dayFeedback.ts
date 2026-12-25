/**
 * "क्या यह सही निकला?" के जवाब। यह सिर्फ़ रिकॉर्ड है: इससे शास्त्र का नियम या नतीजा नहीं बदलता,
 * ताकि ऐप वही कहे जो ग्रंथ कहते हैं, वह नहीं जो सुनना अच्छा लगे।
 */
import { addOwned, ownedBy, readActiveProfileId } from './scanOwner';

export type DayAnswer = 'yes' | 'better' | 'worse';
export type Tone = 1 | 0 | -1;

/** दिन के हिस्से, जिनका जवाब अलग से भी दिया जा सकता है */
export const FEEDBACK_AREAS = ['career', 'wealth', 'relationships', 'health'] as const;
export type FeedbackArea = (typeof FEEDBACK_AREAS)[number];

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
  /** हर हिस्से के लिए ऐप ने क्या कहा था, और असल में कैसा रहा */
  areas?: Partial<Record<FeedbackArea, { told: Tone; real: Tone }>>;
}

const KEY = 'astropi_day_feedback_v1';
export const DAY_FEEDBACK_EVENT = 'astropi-day-feedback';
const KEEP = 180;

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

/** उसी दिन के जवाब में किसी हिस्से का जवाब जोड़ें */
export function saveAreaAnswer(profileId: string, date: string, area: FeedbackArea, told: Tone, real: Tone): void {
  const day = loadDayFeedback(profileId).find((f) => f.date === date);
  if (day) saveDayFeedback({ ...day, areas: { ...day.areas, [area]: { told, real } } });
}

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

export function feedbackSummary(list: DayFeedback[]): { total: number; right: number } {
  return { total: list.length, right: list.filter((f) => f.answer === 'yes').length };
}
