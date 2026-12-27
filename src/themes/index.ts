/**
 * थीम की सूची। नई थीम जोड़ने के लिए: ticket.ts जैसी एक छोटी फ़ाइल बनाओ और LOOKS में नाम डालो। बस।
 * थीम पन्ना, सेटिंग, रंगों की जाँच (tests/theme.test.ts) सब इसी सूची से चलते हैं।
 */
import { board } from './board';
import { chat } from './chat';
import { copper } from './copper';
import { dibba } from './dibba';
import { gola } from './gola';
import { jharokha } from './jharokha';
import { kahani } from './kahani';
import { mosaic } from './mosaic';
import { patra } from './patra';
import { rekha } from './rekha';
import { ticket } from './ticket';
import { violet } from './violet';
import type { Look } from './types';

export { menuFor, type Look } from './types';
export const LOOKS = [copper, dibba, gola, rekha, patra, kahani, ticket, board, mosaic, chat, jharokha, violet] as const satisfies readonly Look[];
export const DEFAULT_LOOK = copper;
