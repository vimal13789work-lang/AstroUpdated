/**
 * खुले पेज को नए वर्शन पर लाना।
 *
 * फ़ोन पर ऐप/टैब घंटों खुला रहता है और दोबारा लोड नहीं होता, इसलिए पुराने पॉपअप दिखते रहते थे।
 * अब पेज पर लौटते ही (और हर आधे घंटे में) नया वर्शन देखा जाता है। व्यक्ति ने अभी कुछ छुआ न हो तो
 * पेज खुद ताज़ा हो जाता है; वरना उसका लिखा न मिटे, इसलिए सिर्फ़ पट्टी दिखती है।
 */
export const APP_UPDATE_EVENT = 'astropi-update-ready';
const CHECK_EVERY_MS = 30 * 60 * 1000;
const MIN_GAP_MS = 60 * 1000;

let touched = false;
let ready = false;
let lastCheck = 0;

export const isUpdateReady = () => ready;

export function watchForUpdates(registration: ServiceWorkerRegistration | undefined) {
  if (!registration) return;
  lastCheck = Date.now();
  const check = () => {
    if (ready || document.visibilityState !== 'visible' || Date.now() - lastCheck < MIN_GAP_MS) return;
    lastCheck = Date.now();
    registration.update().catch(() => {});
  };
  document.addEventListener('visibilitychange', check);
  window.addEventListener('focus', check);
  window.setInterval(check, CHECK_EVERY_MS);
}

export function trackTouch() {
  const mark = () => {
    touched = true;
  };
  window.addEventListener('pointerdown', mark, { capture: true, passive: true });
  window.addEventListener('keydown', mark, { capture: true });
}

export function onNewVersionActive() {
  if (!touched) {
    window.location.reload();
    return;
  }
  ready = true;
  window.dispatchEvent(new Event(APP_UPDATE_EVENT));
}

export type RefreshResult = 'reloading' | 'offline';

/**
 * रिफ्रेश बटन: फ़ोन में रखा पुराना पेज हटाकर साइट को सीधे सर्वर से दोबारा खोलता है।
 * जन्म विवरण व सेटिंग्स (localStorage) और डाउनलोड किए ऑडियो/ephemeris को नहीं छूता।
 * इंटरनेट न हो तो कुछ नहीं हटाता, वरना ऑफ़लाइन ऐप खुलना बंद हो जाए।
 */
export async function refreshToLatest(): Promise<RefreshResult> {
  try {
    const res = await fetch(`/?fresh=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return 'offline';
  } catch {
    return 'offline';
  }
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    const keys = await window.caches.keys();
    await Promise.all(keys.filter((k) => k.includes('precache')).map((k) => window.caches.delete(k)));
  } catch {
    // कैश न भी हटे तो भी पेज दोबारा लोड होगा
  }
  window.location.reload();
  return 'reloading';
}
