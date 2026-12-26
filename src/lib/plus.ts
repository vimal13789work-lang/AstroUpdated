/** ऐप के ऊपर खुलने वाले नए पन्ने। सरल और प्रो दोनों में वही; पता #plus-year जैसा, ताकि फ़ोन का बैक बटन चले। */
export const PLUS_IDS = ['year', 'work', 'point', 'family', 'match', 'alerts'] as const;
export type PlusId = (typeof PLUS_IDS)[number];
const EVENT = 'astropi-plus';

export function readPlus(hash = window.location.hash): PlusId | null {
  if (hash.startsWith('#m=') || hash.startsWith('#r=')) return 'match';
  return PLUS_IDS.find((id) => hash === `#plus-${id}`) ?? null;
}
export function openPlus(id: PlusId): void {
  if (readPlus() === id) return;
  window.history.pushState({ plus: true }, '', `${window.location.pathname}${window.location.search}#plus-${id}`);
  window.dispatchEvent(new Event(EVENT));
}
export function closePlus(): void {
  if ((window.history.state as { plus?: boolean } | null)?.plus) return window.history.back();
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.dispatchEvent(new Event(EVENT));
}
export function onPlus(run: () => void): () => void {
  for (const e of [EVENT, 'popstate', 'hashchange']) window.addEventListener(e, run);
  return () => {
    for (const e of [EVENT, 'popstate', 'hashchange']) window.removeEventListener(e, run);
  };
}
