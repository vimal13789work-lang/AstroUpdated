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

const RELOAD_KEY = 'astropi_chunk_reload_at';
/** नया वर्शन चढ़ने पर पुराने खुले पेज की फ़ाइल सर्वर पर नहीं रहती; टूटने के बजाय पेज एक बार ताज़ा हो (एक मिनट में दोबारा नहीं) */
export function reloadOnMissingFile() {
  window.addEventListener('vite:preloadError', (event) => {
    try {
      if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < 60_000) return;
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
      return;
    }
    event.preventDefault();
    window.location.reload();
  });
}
