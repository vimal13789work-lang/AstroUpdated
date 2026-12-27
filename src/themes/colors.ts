/**
 * रंगों की सूची, थीम से अलग। नया रंग जोड़ने के लिए COLORS में एक पंक्ति डालो; वह हर थीम पर चल जाएगा।
 * tones: [बटन और रेखाएँ, पन्ने की झलक], h = रंग का कोण, c = गहराई (oklch)
 */
import { copper } from './copper';
import { violet } from './violet';
import type { LookColors } from './types';

export interface Tone { h: number; c: number }
interface ColorSet { id: string; hi: string; en: string; tones?: readonly [Tone, Tone]; colors?: LookColors }

export const COLORS: readonly ColorSet[] = [
  { id: 'copper', hi: 'ताँबा', en: 'Copper', colors: copper.colors },
  { id: 'violet', hi: 'जामुनी सोना', en: 'Violet gold', colors: violet.colors },
  { id: 'classic', hi: 'नीला हल्दी', en: 'Marigold', tones: [{ h: 85, c: 0.15 }, { h: 272, c: 0.13 }] },
  { id: 'rose', hi: 'गुलाल', en: 'Gulal', tones: [{ h: 0, c: 0.15 }, { h: 315, c: 0.1 }] },
  { id: 'saffron', hi: 'केसर', en: 'Kesar', tones: [{ h: 65, c: 0.16 }, { h: 40, c: 0.1 }] },
  { id: 'emerald', hi: 'मेहंदी', en: 'Mehndi', tones: [{ h: 150, c: 0.14 }, { h: 160, c: 0.09 }] },
  { id: 'ocean', hi: 'फ़िरोज़ी', en: 'Turquoise', tones: [{ h: 205, c: 0.12 }, { h: 225, c: 0.11 }] },
  { id: 'indigo', hi: 'नील', en: 'Indigo', tones: [{ h: 285, c: 0.14 }, { h: 275, c: 0.12 }] },
  { id: 'sindoor', hi: 'सिंदूर', en: 'Sindoor', tones: [{ h: 26, c: 0.17 }, { h: 45, c: 0.06 }] },
];
