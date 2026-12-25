/** महादशा का फल: फलदीपिका 19-20 और पाराशर 47-48 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { antarFal, antarRelation, DASHA_RULES, dashaFal, dashaState } from '../src/lib/dashaFal';
import { calculateVedicKundali, type PlanetKey } from '../src/lib/vedicKundali';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as PlanetKey[];

test('Lords on which the two texts clash have no good line', () => {
  const none = Object.entries(DASHA_RULES.lords).filter(([, r]) => !r.good).map(([h]) => Number(h));
  assert.deepEqual(none, [2, 3, 6, 7, 8, 11, 12]);
});

test('State follows house, dignity and combustion; every chart gets lines', () => {
  const seen = { good: 0, mixed: 0, weak: 0 };
  for (let i = 0; i < 80; i++) {
    const k = calculateVedicKundali({ name: 'x', city, birthDateStr: `${1945 + i}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`, birthTimeStr: `${String((i * 5) % 24).padStart(2, '0')}:40` });
    for (const key of KEYS) {
      const p = k.planets.find((x) => x.key === key)!;
      const f = dashaFal(k, key);
      seen[f.state]++;
      assert.ok(f.lines.length >= 1);
      if (key !== 'rahu' && key !== 'ketu' && ([6, 8, 12].includes(f.house) || p.dignity === 'debilitated')) assert.notEqual(dashaState(k, key), 'good');
      if (f.state === 'weak') assert.equal(f.disputed.length, 0);
    }
    assert.equal(antarRelation(k, 'sun', 'sun'), null);
    const r = antarRelation(k, 'rahu', 'ketu')!;
    assert.deepEqual(r, { count: 7, good: true });
  }
  console.log(seen);
  assert.ok(seen.good > 100 && seen.weak > 100 && seen.mixed > 5);
});

test('Sub-period results: 79 of 81 pairs, each from two texts or more; disputed pairs stay empty', () => {
  const missing = KEYS.flatMap((a) => KEYS.map((b) => `${a}-${b}`)).filter((p) => !DASHA_RULES.antar[p]);
  assert.deepEqual(missing, ['jupiter-ketu', 'saturn-saturn']);
  assert.equal(Object.keys(DASHA_RULES.antar).length, 79);
  assert.equal(antarFal('saturn', 'saturn'), null);
  assert.equal(antarFal('saturn', 'venus')!.sv, '42.53');
  assert.equal(antarFal('rahu', 'moon')!.hs, '18.56');
  for (const [pair, r] of Object.entries(DASHA_RULES.antar)) assert.ok([r.sv, r.jp, r.hs, r.pd].filter(Boolean).length >= 2, pair);
  // सारावली और फलदीपिका सूर्य-मंगल पर टकराती हैं, इसलिए फलदीपिका का नाम स्रोत में नहीं
  assert.equal(DASHA_RULES.antar['sun-mars'].pd, undefined);
});
