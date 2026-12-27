/** "रेफरेंस डिटेल्स" पन्ने की सूची: RULE_SOURCES और योग के नियमों से बनती है, अलग से कुछ नहीं लिखा जाता। */
import yogas from '../data/rules/yogas.json';
import { AREAS, BOOKS, type AreaId, type BookId, type RefBook } from '../data/referenceBooks';
import { isHidden } from '../data/unverifiedFeatures';
import { RULE_SOURCES, type RuleSource, type ShastraSource } from './shastraSources';

const YOGA_BOOK: readonly (readonly [string, BookId])[] = [['Phaladeepika', 'phaladeepika'], ['BPHS', 'bphs'], ['Saravali', 'saravali'], ['Brihat Jataka', 'brihatjataka'], ['Jataka Parijata', 'jatakaparijata'], ['Uttara Kalamrita', 'uttarakalamrita']];

/** योग के source में लिखे नाम से किताबें */
export const yogaBooks = (sourceEn: string): BookId[] => sourceEn.split('; ').map((part) => {
  const hit = YOGA_BOOK.find(([name]) => part.startsWith(name));
  if (!hit) throw new Error(`references: ${part}`);
  return hit[1];
});

const YOGA_RULES: RuleSource[] = yogas.map((y) => ({
  ruleHi: y.nameHi, ruleEn: y.nameEn, source: y.source as ShastraSource, area: 'yoga', books: yogaBooks(y.source.en),
}));

/** जो फीचर छिपे हैं, उनके नियम यहाँ भी नहीं */
export const REF_RULES: readonly RuleSource[] = [...RULE_SOURCES, ...YOGA_RULES].filter((r) => !r.feature || !isHidden(r.feature));

export const AREA_IDS = Object.keys(AREAS) as AreaId[];
export const BOOK_IDS = Object.keys(BOOKS) as BookId[];
export const rulesOf = (area: AreaId): RuleSource[] => REF_RULES.filter((r) => r.area === area);
export const booksOf = (area: AreaId): BookId[] => BOOK_IDS.filter((b) => rulesOf(area).some((r) => r.books.includes(b)));
export const areasOf = (book: BookId): AreaId[] => AREA_IDS.filter((a) => booksOf(a).includes(book));
export const book = (id: BookId): RefBook => BOOKS[id];

/** कितनी किताबें और उनका रिश्ता, सीधे शब्दों में */
export function checkLabel(r: RuleSource): readonly [string, string] {
  const n = r.books.length;
  if (r.source.level === 'unchecked') return ['किताब से मिलाना बाकी', 'Not checked with a book yet'];
  if (r.source.level === 'science') return ['खगोल गणित', 'Astronomy'];
  if (!n) return ['ऐप का अपना नियम', 'The app’s own rule'];
  if (n === 1) return ['1 किताब से', 'From 1 book'];
  if (r.check === 'same') return [`${n} किताबों से मिलाया`, `Checked in ${n} books`];
  if (r.check === 'min2') return [`हर फल कम से कम 2 किताबों में`, 'Every result in at least 2 books'];
  if (r.check === 'partly') return ['कुछ फल 2 किताबों में, बाकी 1 में', 'Some results in 2 books, the rest in 1'];
  if (r.check === 'parts') return [`${n} किताबें, अलग-अलग हिस्सों के लिए`, `${n} books, for different parts`];
  return [`${n} किताबों में`, `In ${n} books`];
}
