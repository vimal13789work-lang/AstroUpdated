export type CustomVratRecurrence = 'once' | 'monthly' | 'yearly';

export interface CustomVratReminder {
  id: string;
  title: string;
  dateStr: string; // YYYY-MM-DD
  deityOrCategory: string;
  notes: string;
  recurrence: CustomVratRecurrence;
  reminderHoursBefore: number;
  createdAt: string;
}

export const STORAGE_CUSTOM_VRATS_KEY = 'surya_panchang_custom_vrats_v1';

export function loadCustomVrats(): CustomVratReminder[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_VRATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomVratReminder =>
          item &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.dateStr === 'string'
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function saveCustomVrats(items: CustomVratReminder[]): void {
  try {
    localStorage.setItem(
      STORAGE_CUSTOM_VRATS_KEY,
      JSON.stringify(items.slice(0, 50))
    );
  } catch {
    // Ignore storage quota errors
  }
}
