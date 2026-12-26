import type { TimeWindow } from './vedicPanchang';

/** मुहूर्त का सबसे लंबा टुकड़ा जो किसी वर्जित समय में नहीं; 24 मिनट से छोटा हो तो null */
export function cleanPart<T extends TimeWindow>(w: T, barred: readonly TimeWindow[]): T | null {
  let free: [number, number][] = [[w.startMinutes, w.endMinutes]];
  for (const b of barred)
    free = free.flatMap(([a, z]): [number, number][] =>
      b.startMinutes >= z || b.endMinutes <= a ? [[a, z]] : ([[a, b.startMinutes], [b.endMinutes, z]] as [number, number][]).filter(([x, y]) => y > x)
    );
  const best = free.sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
  return best && best[1] - best[0] >= 24 ? { ...w, startMinutes: best[0], endMinutes: best[1] } : null;
}
