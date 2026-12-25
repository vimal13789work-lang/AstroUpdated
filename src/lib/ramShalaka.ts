/**
 * श्रीरामशलाका प्रश्नावली: गीता प्रेस, गोरखपुर का श्रीरामचरितमानस (सटीक, पृ. 1053-1055)
 * छुए हुए कोष्ठक से हर नवाँ अक्षर जोड़ने पर नौ में से एक चौपाई बनती है।
 */
import data from '../data/rules/ramShalaka.json';

export interface ShalakaVerse { text: string; placeHi: string; placeEn: string; meaningHi: string; meaningEn: string; answer: 'good' | 'doubt'; hi: string; en: string }

const plain = (s: string) => s.normalize('NFD').replace(/[\s।॥]/g, '');

/** चक्र अपनी जाँच खुद करता है: हर नवाँ अक्षर जोड़कर ठीक वही चौपाई बने, वरना बिल्ड रुक जाए */
export function checkShalaka(d: { grid: string[][]; verses: ShalakaVerse[] }): { cells: string[]; verses: ShalakaVerse[] } {
  const cells = d.grid.flat();
  if (d.grid.length !== 15 || d.grid.some((r) => r.length !== 15) || d.verses.length !== 9) throw new Error('ramShalaka.json: size');
  d.verses.forEach((v, i) => {
    if (plain(cells.filter((_, k) => k % 9 === i).join('')) !== plain(v.text) || !['good', 'doubt'].includes(v.answer)) throw new Error(`ramShalaka.json: verse ${i + 1}`);
  });
  return { cells, verses: d.verses };
}
const { cells, verses } = checkShalaka(data as { grid: string[][]; verses: ShalakaVerse[] });
export const SHALAKA_CELLS: readonly string[] = cells;
export const shalakaVerse = (cell: number): ShalakaVerse => verses[cell % 9];
