/** फ़ोन के दिशा सेंसर से नज़र। दोनों दृश्य (3D और आसमान) यही लेते हैं। */
import { viewFrom, type View } from './pointSky';

type IosEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };

/** बटन दबाने पर ही बुलाएँ (iPhone अनुमति तभी पूछता है)। stop लौटता है; सेंसर न मिले तो onNone। */
export async function startPhoneView(onView: (v: View) => void, onNone: () => void): Promise<() => void> {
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
