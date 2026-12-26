import type { PlanetKey } from './vedicKundali';

/** पाराशरी दृष्टि; राहु-केतु की दृष्टि पर ग्रंथ एकमत नहीं, इसलिए नहीं दिखाते */
const LOOKS: Partial<Record<PlanetKey, readonly number[]>> = { sun: [7], moon: [7], mercury: [7], venus: [7], mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10] };
export function drishtiSigns(key: PlanetKey, rashi: number): { house: number; rashi: number }[] {
  return (LOOKS[key] ?? []).map((house) => ({ house, rashi: (rashi + house - 1) % 12 }));
}
