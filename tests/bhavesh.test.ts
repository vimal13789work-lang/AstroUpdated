/** बृहत् पाराशर होरा शास्त्र: भावेश फल (24), अष्टकवर्ग (66), शोधन (68), वर्ग (6) */
import test from 'node:test';
import assert from 'node:assert/strict';
import rows from '../src/data/rules/bhavesh.json';
import pending from '../src/data/rules/pending.json';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { PARASHARA_BAV_OFFSETS, calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { getVargaVirupas } from '../src/lib/advancedParashariEngine';
import { bhaveshFal, bhaveshRow, checkBhavesh, falShare, toneOf } from '../src/lib/bhavesh';
import { calculateVedicKundali } from '../src/lib/vedicKundali';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const person = (i: number) => calculateVedicKundali({
  name: 'x', city,
  birthDateStr: `${1950 + (i % 60)}-${String(((i * 7) % 12) + 1).padStart(2, '0')}-${String(((i * 5) % 28) + 1).padStart(2, '0')}`,
  birthTimeStr: `${String((i * 11) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
});

test('144 house-lord rows; a broken row stops the build', () => {
  assert.equal(bhaveshRow(9, 10).verse, 106);
  assert.equal(bhaveshRow(12, 12).verse, 144);
  assert.throws(() => checkBhavesh(rows.slice(1)));
  assert.throws(() => checkBhavesh(rows.map((r, i) => (i === 5 ? { ...r, gives: ['typo'] } : r))));
});

test('Strength gives full, half or quarter; opposite results of one planet cancel', () => {
  assert.deepEqual([1.2, 0.9, 0.5].map(falShare), ['full', 'half', 'quarter']);
  const seen = { full: 0, half: 0, quarter: 0 };
  const tones = { good: 0, mixed: 0, care: 0 };
  let cancelled = 0;
  for (let i = 0; i < 80; i++) {
    const out = bhaveshFal(person(i));
    assert.equal(out.length, 12);
    for (const r of out) {
      seen[r.share]++; tones[r.tone]++;
      if (!r.cancelled.length) continue;
      cancelled++;
      const twin = out.find((x) => x.planet === r.planet && x.lord !== r.lord)!;
      assert.equal(twin.house, r.house);
      assert.deepEqual([...twin.cancelled].sort(), [...r.cancelled].sort());
      assert.equal(r.tone, toneOf(r.gives.filter((t) => !r.cancelled.includes(t)), r.lacks.filter((t) => !r.cancelled.includes(t))));
    }
  }
  console.log(seen, tones, { cancelled });
  assert.ok(seen.full && seen.half && cancelled);
});

test('Ashtakavarga follows verses 66.20-22 and 66.35-38 and still totals 337', () => {
  const m = PARASHARA_BAV_OFFSETS.moon;
  assert.deepEqual([m.moon.includes(9), m.mars.includes(9), m.jupiter.includes(2), m.jupiter.includes(12)], [true, false, true, false]);
  assert.deepEqual(PARASHARA_BAV_OFFSETS.venus.mars, [3, 4, 6, 9, 11, 12]);
  const totals = Object.values(PARASHARA_BAV_OFFSETS).map((r) => Object.values(r).reduce((a, x) => a + x.length, 0));
  assert.deepEqual(totals, [48, 49, 39, 54, 56, 52, 39]);
});

test('Ekadhipatya: two empty signs of one lord both take the smaller number (68.1-5)', () => {
  const pairs = [[0, 7], [1, 6], [2, 5], [8, 11], [9, 10]];
  let checked = 0;
  for (let i = 0; i < 30; i++) {
    const k = person(i);
    const full = new Set(k.planets.filter((p) => p.key !== 'rahu' && p.key !== 'ketu').map((p) => p.rashiIndex));
    for (const row of calculateAshtakavarga(k).planetRows) for (const [a, b] of pairs) {
      const [x, y] = [row.afterTrikonaByRashi[a], row.afterTrikonaByRashi[b]];
      if (full.has(a) || full.has(b) || !x || !y) continue;
      const want = x === y ? 0 : Math.min(x, y);
      assert.deepEqual([row.afterEkadhipatyaByRashi[a], row.afterEkadhipatyaByRashi[b]], [want, want]);
      checked++;
    }
  }
  assert.ok(checked > 20);
});

test('Results that Manasagari contradicts show both views by name and are not counted', () => {
  const opposite = (rows as { lord: number; house: number; mansagari?: string }[]).filter((r) => r.mansagari === 'opposite');
  assert.equal(opposite.length, 7);
  assert.ok(!pending.some((p) => p.id.startsWith('bhavesh-')));
  let seen = 0;
  for (let i = 0; i < 80; i++) for (const r of bhaveshFal(person(i))) if (r.mansagari === 'opposite') {
    seen++;
    assert.match(r.hi, /पाराशर/);
    assert.match(r.hi, /मानसागरी/);
    assert.deepEqual([r.gives, r.lacks], [[], []]);
  }
  assert.ok(seen > 10);
});

test('Seven-varga strength follows BPHS 27.2-4: own 30, great friend 20, friend 15, neutral 10, enemy 4, great enemy 2', () => {
  const keys = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const;
  const seen = new Set<number>();
  for (let i = 0; i < 40; i++) {
    const rashi = Object.fromEntries(keys.map((k, j) => [k, ((i * (j + 2) + j * 5) % 12) + 1])) as Record<(typeof keys)[number], number>;
    for (const k of keys) for (let r = 1; r <= 12; r++) seen.add(getVargaVirupas(k, r, rashi, false));
  }
  assert.deepEqual([...seen].sort((a, b) => a - b), [2, 4, 10, 15, 20, 30]);
  assert.equal(getVargaVirupas('sun', 5, {} as never, true), 45);
});
