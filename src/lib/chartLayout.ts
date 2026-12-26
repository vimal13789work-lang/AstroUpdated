/**
 * कुंडली चक्र के हर भाव में ग्रह और उनका अंश कहाँ और कितना बड़ा लिखा जाए।
 * स्क्रीन, प्रिंट और PDF के सारे चक्र यहीं से जगह लेते हैं। नाप: पूरा चक्र 100 x 100।
 * नियम: सबसे बड़ा आकार चुनो जिसमें हर ग्रह अपने भाव के अंदर रहे और राशि के अंक से न टकराए।
 */
export type Point = readonly [number, number];
interface Box { x: number; y: number; w: number; h: number }
export interface Region {
  poly: readonly Point[];
  /** ग्रहों का बीच यहाँ के पास */
  at: Point;
  /** जहाँ राशि का अंक या "लग्न" लिखा है */
  keep: readonly Box[];
}
export interface Spot {
  /** नाम और अंश, दोनों मिलाकर बीच का बिंदु */
  x: number;
  y: number;
  /** नाम का आकार; अंश इसका DEG_RATIO */
  size: number;
  width: number;
}

/** अंश नाम से छोटा, ताकि नाम पहले पढ़ा जाए */
export const DEG_RATIO = 0.7;
const SIZES = [6.4, 6, 5.6, 5.2, 4.8, 4.4, 4, 3.6, 3.2, 2.9, 2.6];
const LINE = 1.16;
const GAP = 1.6;
const PAD = 1;

const [A, B, C, D, E] = [0, 25, 50, 75, 100];
const number = (x: number, y: number): Box => ({ x: x - 3, y: y - 2.6, w: 6, h: 5.2 });
/** उत्तर भारतीय चक्र के 12 भाव; राशि का अंक कहाँ लिखना है (num) */
export const NORTH: readonly (Region & { num: Point })[] = (
  [
    { poly: [[C, A], [D, B], [C, C], [B, B]], at: [50, 25], num: [50, 43.5] },
    { poly: [[A, A], [C, A], [B, B]], at: [25, 8.5], num: [25, 20] },
    { poly: [[A, A], [B, B], [A, C]], at: [9, 25], num: [20, 25] },
    { poly: [[A, C], [B, B], [C, C], [B, D]], at: [23, 50], num: [38, 50] },
    { poly: [[A, C], [B, D], [A, E]], at: [9, 75], num: [20, 75] },
    { poly: [[A, E], [B, D], [C, E]], at: [25, 91.5], num: [25, 80] },
    { poly: [[C, E], [B, D], [C, C], [D, D]], at: [50, 75], num: [50, 56.5] },
    { poly: [[C, E], [D, D], [E, E]], at: [75, 91.5], num: [75, 80] },
    { poly: [[E, E], [D, D], [E, C]], at: [91, 75], num: [80, 75] },
    { poly: [[E, C], [D, D], [C, C], [D, B]], at: [77, 50], num: [62, 50] },
    { poly: [[E, C], [D, B], [E, A]], at: [91, 25], num: [80, 25] },
    { poly: [[E, A], [D, B], [C, A]], at: [75, 8.5], num: [75, 20] },
  ] as { poly: Point[]; at: Point; num: Point }[]
).map((h, i) => ({ ...h, keep: [number(h.num[0], h.num[1]), ...(i === 0 ? [{ x: 38, y: 7.5, w: 24, h: 6 }] : [])] }));
/** पहले भाव में "लग्न 14°" की जगह */
export const LAGNA_LABEL: Point = [50, 10.5];

/** दक्षिण भारतीय चक्र का एक खाना, अपने ऊपरी-बाएँ कोने से; ऊपर राशि का नाम रहता है */
export const SOUTH_CELL: Region = { poly: [[A, A], [B, A], [B, B], [A, B]], at: [12.5, 14.8], keep: [{ x: 0, y: 0, w: 25, h: 5.6 }] };

/** इस ऊँचाई पर भाव बाएँ से दाएँ कहाँ तक है */
function across(poly: readonly Point[], y: number): [number, number] | null {
  const xs: number[] = [];
  poly.forEach(([x1, y1], i) => {
    const [x2, y2] = poly[(i + 1) % poly.length];
    if (y1 === y2) {
      if (y === y1) xs.push(x1, x2);
    } else if (y >= Math.min(y1, y2) && y <= Math.max(y1, y2)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  });
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
}

/** नाम की चौड़ाई em में, थोड़ी ज़्यादा ही: मात्रा और * जैसे निशान कम जगह लेते हैं */
export function labelEm(label: string): number {
  let w = 0;
  for (const ch of label) w += /[\u0900-\u0903\u093C\u0941-\u0948\u094D]/.test(ch) ? 0 : ch === 'ा' || ch === 'ी' || ch === 'ो' ? 0.32 : /[*ⁿᵗ()]/.test(ch) ? 0.4 : /[A-Z]/.test(ch) ? 0.72 : /[a-z]/.test(ch) ? 0.56 : 0.78;
  return w;
}
const itemWidth = (label: string, deg: string, size: number) => size * labelEm(label) + (deg ? size * DEG_RATIO * (deg.length - 1) * 0.6 + size * DEG_RATIO * 0.42 + 0.5 : 0);

export function layoutPlanets(region: Region, items: readonly { label: string; deg: string }[]): Spot[] {
  if (items.length === 0) return [];
  const attempt = (size: number, cols: number, shift: number, strict: boolean): Spot[] | null => {
    const rows = Math.ceil(items.length / cols);
    const h = size * LINE;
    const top = region.at[1] + shift - (rows * h) / 2;
    const out: Spot[] = [];
    for (let r = 0; r < rows; r++) {
      const list = items.slice(r * cols, r * cols + cols).map((x) => itemWidth(x.label, x.deg, size));
      const total = list.reduce((a, b) => a + b, 0) + GAP * (list.length - 1);
      const [y0, y1] = [top + r * h, top + (r + 1) * h];
      const [a, b] = [across(region.poly, y0 + 0.4), across(region.poly, y1 - 0.4)];
      if (strict && (!a || !b)) return null;
      const lo = Math.max(a?.[0] ?? 0, b?.[0] ?? 0) + PAD;
      const hi = Math.min(a?.[1] ?? 100, b?.[1] ?? 100) - PAD;
      if (strict && hi - lo < total) return null;
      let x = Math.min(hi - total, Math.max(lo, region.at[0] - total / 2));
      if (strict && region.keep.some((k) => x < k.x + k.w && x + total > k.x && y0 < k.y + k.h && y1 > k.y)) return null;
      for (const w of list) {
        out.push({ x: x + w / 2, y: (y0 + y1) / 2, size, width: w });
        x += w + GAP;
      }
    }
    return out;
  };
  for (const size of SIZES)
    for (const cols of [1, 2, 3])
      if (cols <= items.length)
        for (const shift of [0, -1.5, 1.5, -3, 3, -5, 5]) {
          const got = attempt(size, cols, shift, true);
          if (got) return got;
        }
  return attempt(2.2, 3, 0, false)!;
}

/** ग्रह का अंश, जैसा पंचांग में: पूरा हुआ अंश, यानी 14° 52' को 14° */
export const wholeDegree = (degreeInRashi: number): string => `${Math.min(29, Math.floor(((degreeInRashi % 30) + 30) % 30 + 1e-9))}°`;
