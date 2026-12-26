/** स्वाइप से टैब बदलना: चालू या बंद, और पहली बार का संकेत */
import { useSyncExternalStore } from 'react';

const SWIPE_KEY = 'ui.swipeTabs';
const HINT_KEY = 'ui.swipeHintDone';
const EVENT = 'astropi-gesture-prefs';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EVENT));
};
const subscribe = (run: () => void) => {
  window.addEventListener(EVENT, run);
  return () => window.removeEventListener(EVENT, run);
};

export const swipeOn = (): boolean => read(SWIPE_KEY) !== 'false';
export const setSwipeOn = (on: boolean): void => write(SWIPE_KEY, String(on));
export const useSwipeOn = (): boolean => useSyncExternalStore(subscribe, swipeOn);

const hintLeft = (): boolean => read(HINT_KEY) !== 'true';
export const useSwipeHint = (): boolean => useSyncExternalStore(subscribe, hintLeft);
export const doneSwipeHint = (): void => {
  if (hintLeft()) write(HINT_KEY, 'true');
};
