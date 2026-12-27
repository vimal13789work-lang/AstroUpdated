/** फ़ोन के दिशा सेंसर से नज़र। दोनों दृश्य (3D और आसमान) यही लेते हैं। */
import { viewFrom, type View } from './pointSky';

type IosEvent = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };

/** बटन दबाने पर ही बुलाएँ (iPhone अनुमति तभी पूछता है)। stop लौटता है; सेंसर न मिले तो onNone। */
export async function startPhoneView(onView: (v: View) => void, onNone: () => void, /** कंपास कमज़ोर लगे: एक ही बार */ onWeak?: () => void): Promise<() => void> {
  const source = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  try {
    if (!('DeviceOrientationEvent' in window) || (source?.requestPermission && (await source.requestPermission()) !== 'granted')) {
      onNone();
      return () => undefined;
    }
  } catch {
    onNone();
    return () => undefined;
  }
  let live = false;
  let frame = 0;
  let shift: number | null = null;
  let said = false;
  let last: { t: number; a: number; b: number } | null = null;
  const jumps: number[] = [];
  /** iPhone खुद गलती का अंदाज़ा देता है; Android में फ़ोन थमा हो और दिशा उछले तो कमज़ोर */
  const check = (e: IosEvent, alpha: number, beta: number) => {
    if (said || !onWeak) return;
    const t = performance.now();
    let weak = typeof e.webkitCompassAccuracy === 'number' && (e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25);
    if (last && t - last.t < 200 && Math.abs(beta) < 70 && Math.abs(beta - last.b) < 4 && Math.abs(((alpha - last.a + 540) % 360) - 180) > 25) jumps.push(t);
    while (jumps.length && t - jumps[0] > 6000) jumps.shift();
    if (jumps.length >= 3) weak = true;
    last = { t, a: alpha, b: beta };
    if (weak) { said = true; onWeak(); }
  };
  const on = (e: IosEvent) => {
    const { alpha: raw, beta, gamma } = e;
    if (raw === null || beta === null || gamma === null) return;
    let alpha = raw;
    if (typeof e.webkitCompassHeading === 'number') {
      // iPhone का alpha उत्तर से नहीं गिनता; फ़ोन जब ज़्यादा खड़ा न हो तब कम्पास से मिला लें
      if (shift === null || Math.abs(beta) < 50) shift = 360 - e.webkitCompassHeading - raw;
      alpha += shift;
    } else if (e.type === 'deviceorientation' && !e.absolute) return;
    live = true;
    check(e, raw, beta);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => onView(viewFrom(alpha, beta, gamma, window.screen.orientation?.angle ?? 0)));
  };
  const names = ['deviceorientationabsolute', 'deviceorientation'];
  names.forEach((n) => window.addEventListener(n, on as EventListener));
  const stop = () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    names.forEach((n) => window.removeEventListener(n, on as EventListener));
  };
  const timer = window.setTimeout(() => {
    if (live) return;
    stop();
    onNone();
  }, 2500);
  return stop;
}
