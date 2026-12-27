import { appNow } from './cityTime';
import { emitLocalMutation } from './syncEvents';

export const STORAGE_ANUSHTHAN_PLANS_KEY = 'astropi_anushthan_plans_v1';

export interface AnushthanPlan {
  id: string;
  titleHi: string;
  mantraText: string;
  durationDays: number; // e.g., 9, 11, 21, 40, 48
  targetTotalCount: number; // e.g., 1100, 11000, 24000, 108000
  startDateStr: string; // YYYY-MM-DD
  sankalpNote: string;
  dailyLogs: Record<string, number>; // YYYY-MM-DD -> japa count
  createdAtIso: string;
}

export interface AnushthanMantraPreset {
  id: string;
  titleHi: string;
  titleEn: string;
  mantraText: string;
  recommendedTarget: number;
  recommendedDays: number;
}

export const ANUSHTHAN_MANTRA_PRESETS: AnushthanMantraPreset[] = [
  {
    id: 'gayatri',
    titleHi: 'गायत्री लघु पुरश्चरण',
    titleEn: 'Gayatri Laghu Anushthan',
    mantraText: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्।',
    recommendedTarget: 24000,
    recommendedDays: 40,
  },
  {
    id: 'shiva-panchakshari',
    titleHi: 'पंचाक्षर शिव साधना',
    titleEn: 'Om Namah Shivaya Mandala',
    mantraText: 'ॐ नमः शिवाय',
    recommendedTarget: 10800,
    recommendedDays: 40,
  },
  {
    id: 'mahamrityunjaya',
    titleHi: 'महामृत्युंजय आरोग्य अनुष्ठान',
    titleEn: 'Mahamrityunjaya Health Vow',
    mantraText: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय माऽमृतात्॥',
    recommendedTarget: 11000,
    recommendedDays: 21,
  },
  {
    id: 'vishnu-dvadash',
    titleHi: 'द्वादशाक्षर वासुदेव मंत्र',
    titleEn: 'Om Namo Bhagavate Vasudevaya',
    mantraText: 'ॐ नमो भगवते वासुदेवाय',
    recommendedTarget: 108000,
    recommendedDays: 40,
  },
  {
    id: 'navarna-devi',
    titleHi: 'नवार्ण शक्ति नवरात्रि अनुष्ठान',
    titleEn: 'Navarna Devi 9-Day Vow',
    mantraText: 'ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे',
    recommendedTarget: 11000,
    recommendedDays: 9,
  },
];

export interface AnushthanDayCell {
  dayNumber: number;
  dateStr: string;
  loggedCount: number;
  isToday: boolean;
  isFuture: boolean;
  metQuota: boolean;
}

export interface AnushthanMetrics {
  completedCount: number;
  remainingCount: number;
  percentComplete: number;
  completedMalas: number;
  targetMalas: number;
  baseDailyQuota: number;
  requiredDailyToday: number;
  requiredMalasToday: number;
  elapsedDays: number;
  remainingDays: number;
  todayLoggedCount: number;
  paceStatus: 'completed' | 'ahead' | 'on-track' | 'catch-up';
  streakDays: number;
  endDateStr: string;
  dayGrid: AnushthanDayCell[];
}

export function formatIsoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function addDaysLocal(dateStr: string, offset: number): string {
  const base = parseIsoDateLocal(dateStr);
  base.setDate(base.getDate() + offset);
  return formatIsoDateLocal(base);
}

function diffDaysLocal(startStr: string, endStr: string): number {
  const a = parseIsoDateLocal(startStr);
  const b = parseIsoDateLocal(endStr);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function computeAnushthanMetrics(
  plan: AnushthanPlan,
  referenceDate: Date = appNow()
): AnushthanMetrics {
  const todayStr = formatIsoDateLocal(referenceDate);
  const completedCount = Object.values(plan.dailyLogs).reduce((sum, n) => sum + Math.max(0, n), 0);
  const remainingCount = Math.max(0, plan.targetTotalCount - completedCount);
  const percentComplete = Math.min(
    100,
    Math.round((completedCount / Math.max(1, plan.targetTotalCount)) * 100)
  );
  const completedMalas = Math.floor(completedCount / 108);
  const targetMalas = Math.ceil(plan.targetTotalCount / 108);
  const baseDailyQuota = Math.ceil(plan.targetTotalCount / Math.max(1, plan.durationDays));

  const dayOffsetFromStart = diffDaysLocal(plan.startDateStr, todayStr);
  const elapsedDays = Math.max(0, Math.min(plan.durationDays, dayOffsetFromStart + 1));
  const remainingDays = Math.max(1, plan.durationDays - Math.max(0, dayOffsetFromStart));

  const requiredDailyToday =
    remainingCount === 0 ? 0 : Math.ceil(remainingCount / remainingDays);
  const requiredMalasToday = Math.ceil(requiredDailyToday / 108);
  const todayLoggedCount = plan.dailyLogs[todayStr] ?? 0;

  const expectedByToday = Math.min(plan.targetTotalCount, elapsedDays * baseDailyQuota);
  let paceStatus: AnushthanMetrics['paceStatus'] = 'on-track';
  if (remainingCount === 0) {
    paceStatus = 'completed';
  } else if (completedCount >= expectedByToday + baseDailyQuota * 0.5) {
    paceStatus = 'ahead';
  } else if (completedCount + baseDailyQuota < expectedByToday) {
    paceStatus = 'catch-up';
  }

  let streakDays = 0;
  const dayGrid: AnushthanDayCell[] = [];
  for (let i = 0; i < plan.durationDays; i++) {
    const dateStr = addDaysLocal(plan.startDateStr, i);
    const loggedCount = plan.dailyLogs[dateStr] ?? 0;
    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;
    const metQuota = loggedCount >= baseDailyQuota || (loggedCount > 0 && remainingCount === 0);
    if (!isFuture && loggedCount > 0) {
      streakDays++;
    } else if (!isFuture && !isToday && loggedCount === 0) {
      streakDays = 0;
    }
    dayGrid.push({
      dayNumber: i + 1,
      dateStr,
      loggedCount,
      isToday,
      isFuture,
      metQuota,
    });
  }

  return {
    completedCount,
    remainingCount,
    percentComplete,
    completedMalas,
    targetMalas,
    baseDailyQuota,
    requiredDailyToday,
    requiredMalasToday,
    elapsedDays,
    remainingDays,
    todayLoggedCount,
    paceStatus,
    streakDays,
    endDateStr: addDaysLocal(plan.startDateStr, Math.max(0, plan.durationDays - 1)),
    dayGrid,
  };
}

export function loadAnushthanPlans(): AnushthanPlan[] {
  try {
    const raw = localStorage.getItem(STORAGE_ANUSHTHAN_PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAnushthanPlans(plans: AnushthanPlan[]): void {
  try {
    localStorage.setItem(STORAGE_ANUSHTHAN_PLANS_KEY, JSON.stringify(plans));
    emitLocalMutation();
  } catch {
    // ignore storage quota errors
  }
}
