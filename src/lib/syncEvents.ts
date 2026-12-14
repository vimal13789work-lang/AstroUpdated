// Lightweight sync events with NO Firebase dependency, so screens can signal
// "local data changed" without pulling the Firebase SDK into the first page load.
export const EVENT_CLOUD_HYDRATED = 'astropi-cloud-hydrated';
export const EVENT_LOCAL_MUTATED = 'astropi-local-mutated';

export function emitLocalMutation(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT_LOCAL_MUTATED));
}

export function emitCloudHydrated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT_CLOUD_HYDRATED));
}
