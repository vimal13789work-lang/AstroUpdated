/** राम शलाका: गीता प्रेस का चक्र; हर नवाँ अक्षर चौपाई बनाए */
import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/rules/ramShalaka.json';
import { SHALAKA_CELLS, checkShalaka, shalakaVerse, type ShalakaVerse } from '../src/lib/ramShalaka';

test('Every one of the 225 squares leads to the verse its own letters spell', () => {
  const plain = (s: string) => s.normalize('NFD').replace(/[\s।॥]/g, '');
  assert.equal(SHALAKA_CELLS.length, 225);
  for (let start = 0; start < 225; start++) {
    const picked = SHALAKA_CELLS.map((c, i) => (i % 9 === start % 9 ? c : '')).join('');
    assert.equal(picked.normalize('NFD'), plain(shalakaVerse(start).text));
  }
});

test('The printed example and results: the starred square gives "hoihi soi", five verses good, four doubtful', () => {
  // किताब में * वाला म: पाँचवीं पंक्ति, आठवाँ कोष्ठक
  assert.equal(SHALAKA_CELLS[4 * 15 + 7], 'म');
  assert.match(shalakaVerse(4 * 15 + 7).text, /^होइहि सोइ/);
  assert.equal(data.verses.filter((v) => v.answer === 'good').length, 5);
  assert.equal(data.verses.find((v) => v.text.startsWith('उघरहिं'))!.answer, 'doubt');
});

test('One wrong letter stops the build', () => {
  const bad = structuredClone(data) as { grid: string[][]; verses: ShalakaVerse[] };
  bad.grid[7][7] = 'राम';
  assert.throws(() => checkShalaka(bad));
});
