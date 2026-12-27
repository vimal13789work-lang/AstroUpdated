/** पहले एक वैकल्पिक इंजन डाउनलोड होता था; जिनके फ़ोन में वह पड़ा है, वहाँ से मिटा दें */
const KEYS = ['astropi_swisseph_pack_meta_v1', 'astropi_astro_engine_tier_v1'];
export async function forgetOldEnginePack(): Promise<void> {
  try {
    if (!KEYS.some((k) => localStorage.getItem(k) !== null)) return;
    if (typeof caches !== 'undefined') await caches.delete('astropi-swisseph-pack-v1');
    if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('astropi_swisseph_offline_v1');
    KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // अगली बार फिर कोशिश
  }
}
