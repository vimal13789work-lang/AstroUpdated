/**
 * Standardized Vedic Time Formatting Utility (Step 2)
 * Converts minutes from midnight into clean Hindi time ranges with natural kala-shabda:
 * सुबह (4-12), दोपहर (12-16), शाम (16-19), रात (19-4).
 */

export function minutesToTimeHi(totalMinutes: number): { timeStr: string; period: string } {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const minutes = normalized % 60;

  let period = 'रात';
  if (hours24 >= 4 && hours24 < 12) {
    period = 'सुबह';
  } else if (hours24 >= 12 && hours24 < 16) {
    period = 'दोपहर';
  } else if (hours24 >= 16 && hours24 < 19) {
    period = 'शाम';
  } else {
    period = 'रात';
  }

  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minStr = String(minutes).padStart(2, '0');
  const timeStr = `${hours12}:${minStr}`;

  return { timeStr, period };
}

export function formatTimeHi(totalMinutes: number): string {
  const { timeStr, period } = minutesToTimeHi(totalMinutes);
  return `${period} ${timeStr}`;
}

export function formatTimeRangeHi(startMinutes: number, endMinutes: number): string {
  const start = minutesToTimeHi(startMinutes);
  const end = minutesToTimeHi(endMinutes);

  // If both are in the same period, don't repeat period
  if (start.period === end.period) {
    return `${start.period} ${start.timeStr} – ${end.timeStr}`;
  }
  return `${start.period} ${start.timeStr} – ${end.period} ${end.timeStr}`;
}
