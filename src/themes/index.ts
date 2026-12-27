/**
 * थीम की सूची। नई थीम जोड़ने के लिए: copper.ts जैसी एक फ़ाइल बनाओ और LOOKS में नाम डालो। बस।
 * थीम पन्ना, सेटिंग, रंगों की जाँच (tests/theme.test.ts) सब इसी सूची से चलते हैं।
 */
import { copper } from './copper';
import { dibba } from './dibba';
import { gola } from './gola';
import { kahani } from './kahani';
import { patra } from './patra';
import { rekha } from './rekha';
import { violet } from './violet';
import type { Look } from './types';

export { menuFor, type Look } from './types';
export const LOOKS = [copper, dibba, gola, rekha, patra, kahani, violet] as const satisfies readonly Look[];
export const DEFAULT_LOOK = copper;
