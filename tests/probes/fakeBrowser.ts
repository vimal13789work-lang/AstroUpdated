/** PDF बनाने वाले इंजनों के लिए नकली पन्ना: जो भी लिखा जाए वह याद रहता है, ताकि टेस्ट उसे पढ़ सके */
export interface FakeCanvas { width: number; height: number; words: string[] }
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');

export function fakeBrowser(): { canvases: FakeCanvas[]; downloads: { name: string; blob: Blob }[]; restore: () => void } {
  const canvases: FakeCanvas[] = [];
  const downloads: { name: string; blob: Blob }[] = [];
  const makeCanvas = () => {
    const c = { width: 300, height: 150, words: [] as string[] };
    canvases.push(c);
    const bad: string[] = c.words;
    const state: Record<string, unknown> = {};
    const ctx = new Proxy(state, {
      get: (t, k: string) => {
        if (k in t) return t[k];
        if (k === 'canvas') return c;
        if (k === 'measureText') return (s: string) => ({ width: String(s).length * 8, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 });
        if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop: () => undefined });
        if (k === 'getImageData') return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
        return (...a: unknown[]) => {
          if (k === 'fillText' || k === 'strokeText') bad.push(String(a[0]));
          // जगह या नाप NaN हो तो असली कैनवास चुपचाप कुछ नहीं बनाता; यहाँ पकड़ा जाए
          if (a.some((x) => typeof x === 'number' && !Number.isFinite(x))) bad.push(`NaN in ${k}`);
        };
      },
      set: (t, k: string, v) => { t[k] = v; return true; },
    });
    return Object.assign(c, { getContext: () => ctx, toDataURL: () => `data:image/jpeg;base64,${JPEG}`, style: {} });
  };
  const g = globalThis as Record<string, unknown>;
  const before = { document: g.document, window: g.window };
  let last: Blob | null = null;
  const realUrl = URL.createObjectURL;
  URL.createObjectURL = (b: Blob) => { last = b; return 'blob:x'; };
  g.document = {
    fonts: { ready: Promise.resolve() },
    body: { appendChild: () => undefined, removeChild: () => undefined },
    createElement: (tag: string) => {
      if (tag === 'canvas') return makeCanvas();
      const link: Record<string, unknown> = { style: {} };
      link.click = () => { if (last) downloads.push({ name: String(link.download), blob: last }); };
      return link;
    },
  };
  g.window = { atob, setTimeout: (f: () => void) => setTimeout(f, 0), requestAnimationFrame: (f: (t: number) => void) => setTimeout(() => f(0), 0) };
  const raf = g.requestAnimationFrame;
  g.requestAnimationFrame = (f: (t: number) => void) => setTimeout(() => f(0), 0);
  return {
    canvases, downloads,
    restore: () => { g.document = before.document; g.window = before.window; g.requestAnimationFrame = raf; URL.createObjectURL = realUrl; },
  };
}
