import test from 'node:test';
import assert from 'node:assert/strict';
import { GANA_POINTS, milanCancellations, yoniPoints } from '../src/lib/milanRules';
import { calculateNakshatraQuickMilan } from '../src/lib/nakshatraQuickMilan';

const quick = (n1: number, p1: 1 | 2 | 3 | 4, n2: number, p2: 1 | 2 | 3 | 4) =>
  calculateNakshatraQuickMilan({ nakshatraIndex: n1, pada: p1 }, { nakshatraIndex: n2, pada: p2 });
const koota = (r: ReturnType<typeof quick>, id: string) => r.kootas.find((k) => k.id === id)!;

test('Gana points follow the printed table: groom in rows, bride in columns', () => {
  assert.deepEqual(GANA_POINTS, [[6, 6, 0], [5, 6, 0], [1, 0, 6]]);
  // वर कृत्तिका (राक्षस), वधू अश्विनी (देव) = 1; उल्टा = 0
  assert.equal(koota(quick(2, 1, 0, 1), 'gana').obtained, 1);
  assert.equal(koota(quick(0, 1, 2, 1), 'gana').obtained, 0);
});

test('Seven sworn Yoni pairs score 0 and the same Yoni scores 4', () => {
  // अश्व-महिष, गज-सिंह, मेष-वानर, सर्प-नकुल, श्वान-मृग, मार्जार-मूषक, गौ-व्याघ्र
  for (const [a, b] of [[0, 12], [1, 22], [2, 19], [3, 20], [5, 16], [6, 9], [11, 13]]) {
    assert.equal(koota(quick(a, 1, b, 1), 'yoni').obtained, 0, `${a}-${b}`);
    assert.equal(koota(quick(b, 1, a, 1), 'yoni').obtained, 0, `${b}-${a}`);
  }
  for (let n = 0; n < 27; n++) assert.equal(koota(quick(n, 1, n, 2), 'yoni').obtained, 4);
});

test('Bhakoot is never cancelled while Nadi Dosha stands', () => {
  let checked = 0;
  for (let a = 0; a < 108; a++) for (let b = 0; b < 108; b++) {
    const r = quick(a >> 2, ((a & 3) + 1) as 1, b >> 2, ((b & 3) + 1) as 1);
    if (koota(r, 'nadi').status === 'dosh') {
      assert.notEqual(koota(r, 'bhakoot').status, 'parihar', `${a}-${b}`);
      checked++;
    }
  }
  assert.ok(checked > 1000);
});

test('One-sided friendship does not cancel; two-sided friendship does', () => {
  const base = { p1: { nakshatraIndex: 0, rashiIndex: 0, pada: 1 }, p2: { nakshatraIndex: 10, rashiIndex: 4, pada: 1 }, amshaLordScore: 0, taraScore: 1.5, vashyaScore: 0.5, sameNadi: false };
  assert.equal(milanCancellations({ ...base, lordScore: 4 }).bhakoot, null);
  assert.equal(milanCancellations({ ...base, lordScore: 5 }).bhakoot, 'lords');
  assert.equal(milanCancellations({ ...base, lordScore: 5, sameNadi: true }).bhakoot, null);
});

test('Same Nakshatra: Nadi is cancelled by a different Pada, not by the same one', () => {
  assert.equal(koota(quick(3, 1, 3, 2), 'nadi').status, 'parihar');
  assert.equal(koota(quick(3, 1, 3, 1), 'nadi').status, 'dosh');
});

test('Yoni points follow the printed table (row girl, column boy)', () => {
  assert.equal(yoniPoints(0, 2), 3); // वर अश्व, कन्या मेष
  assert.equal(yoniPoints(5, 0), 3); // वर मार्जार, कन्या अश्व
  assert.equal(yoniPoints(0, 5), 2); // वर अश्व, कन्या मार्जार
  assert.equal(yoniPoints(13, 8), 3); // सिंह और महिष
  assert.equal(yoniPoints(0, 8), 0); // महावैर
});
