/**
 * थीम की सूची। नई थीम जोड़ने के लिए: copper.ts जैसी एक फ़ाइल बनाओ और LOOKS में नाम डालो। बस।
 * थीम पन्ना, सेटिंग, रंगों की जाँच (tests/theme.test.ts) सब इसी सूची से चलते हैं।
 */
import { copper } from './copper';
import { violet } from './violet';
import type { Look } from './types';

export type { Look } from './types';
export const LOOKS = [copper, violet] as const satisfies readonly Look[];
export const DEFAULT_LOOK = copper;
