/**
 * योगिनी दशा: जन्म नक्षत्र से चलने वाला 36 साल का चक्र, 8 योगिनियाँ (1 से 8 साल)।
 * विंशोत्तरी से अलग हिसाब है, इसलिए दोनों एक ही बात कहें तो भरोसा बढ़ता है।
 */
import type { PlanetKey } from './vedicKundali';

export interface Yogini { hi: string; en: string; lord: PlanetKey; years: number; /** परंपरा में इसका स्वभाव */ nature: 1 | -1 }

export const YOGINIS: Yogini[] = [
  { hi: 'मंगला', en: 'Mangala', lord: 'moon', years: 1, nature: 1 },
  { hi: 'पिंगला', en: 'Pingala', lord: 'sun', years: 2, nature: -1 },
  { hi: 'धान्या', en: 'Dhanya', lord: 'jupiter', years: 3, nature: 1 },
  { hi: 'भ्रामरी', en: 'Bhramari', lord: 'mars', years: 4, nature: -1 },
  { hi: 'भद्रिका', en: 'Bhadrika', lord: 'mercury', years: 5, nature: 1 },
  { hi: 'उल्का', en: 'Ulka', lord: 'saturn', years: 6, nature: -1 },
  { hi: 'सिद्धा', en: 'Siddha', lord: 'venus', years: 7, nature: 1 },
  { hi: 'संकटा', en: 'Sankata', lord: 'rahu', years: 8, nature: -1 },
];
const YEAR = 365.2425 * 86_400_000;

/** किसी दिन की मुख्य और अन्तर योगिनी। नक्षत्र क्रम (अश्विनी = 1) में 3 जोड़कर 8 से भाग: शेष 1 = मंगला */
export function yoginiAt(moonLon: number, birthMs: number, atMs: number): { main: Yogini; sub: Yogini } {
  const pos = (((moonLon % 360) + 360) % 360) / (360 / 27);
  let i = (Math.floor(pos) + 3) % 8;
  let left = (atMs - birthMs) / YEAR + (pos % 1) * YOGINIS[i].years;
  left = ((left % 36) + 36) % 36;
  while (left >= YOGINIS[i].years) {
    left -= YOGINIS[i].years;
    i = (i + 1) % 8;
  }
  const main = YOGINIS[i];
  let j = i;
  for (let n = 0; n < 8; n++) {
    const len = (main.years * YOGINIS[j].years) / 36;
    if (left < len || n === 7) break;
    left -= len;
    j = (j + 1) % 8;
  }
  return { main, sub: YOGINIS[j] };
}
