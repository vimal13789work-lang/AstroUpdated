/** परिवर्तन योग: फलदीपिका का वर्गीकरण पाराशर 24 के फलों से मिलाया */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { isHidden } from '../src/data/unverifiedFeatures';
import { bhaveshRow } from '../src/lib/bhavesh';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { calculateVedicKundali } from '../src/lib/vedicKundali';

test('Parashara ch. 24 agrees with Phaladeepika on Dainya and Maha, not on Khala', () => {
  const n = { dainya: [0, 0], khala: [0, 0], maha: [0, 0] };
  for (let a = 1; a <= 12; a++)
    for (let b = a + 1; b <= 12; b++) {
      const kind = [a, b].some((h) => [6, 8, 12].includes(h)) ? 'dainya' : a === 3 || b === 3 ? 'khala' : 'maha';
      const r = [bhaveshRow(a, b), bhaveshRow(b, a)];
      const d = r.reduce((s, x) => s + x.gives.length - x.lacks.length, 0);
      if (d > 0) n[kind][0]++;
      if (d < 0) n[kind][1]++;
    }
  assert.deepEqual(n, { dainya: [2, 24], khala: [6, 1], maha: [27, 1] });
});

test('Every exchange shows both Parashara verses for its own houses', () => {
  const city = INDIAN_CITIES[0];
  const seen: (string | number)[][] = [];
  for (let y = 1960; y < 2010; y++) {
    const k = calculateVedicKundali({ name: 'x', birthDateStr: `${y}-0${(y % 9) + 1}-15`, birthTimeStr: '10:30', city });
    const yoga = analyzeKundaliYogas(k).yogas.find((x) => x.id === 'parivartana-yoga')!;
    if (!yoga.present) {
      assert.equal(yoga.secondText?.length, 0);
      continue;
    }
    const pairs = [...yoga.formationDetailHi.matchAll(/\(भाव (\d+)\)[^(]*\(भाव (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    assert.equal(yoga.secondText!.length, pairs.length * 2);
    pairs.forEach(([a, b], i) => {
      assert.ok(yoga.secondText![i * 2].hi.startsWith(`पाराशर 24.${(a - 1) * 12 + b},`));
      assert.ok(yoga.secondText![i * 2 + 1].hi.startsWith(`पाराशर 24.${(b - 1) * 12 + a},`));
      seen.push([k.birthDateStr, a, b]);
    });
  }
  assert.ok(seen.length > 3);
  console.log(seen.slice(0, 5).join(' | '));
});

test('Khala yoga is only in the popup: hidden from every result, and nothing else is lost', () => {
  assert.ok(isHidden('khala-yoga') && isHidden('hanuman-jyotish'));
  const city = INDIAN_CITIES[0];
  let khala = 0;
  for (let y = 1950; y < 2010; y++)
    for (const m of ['02', '06', '10']) {
      const k = calculateVedicKundali({ name: 'x', birthDateStr: `${y}-${m}-15`, birthTimeStr: '10:30', city });
      const main = analyzeKundaliYogas(k);
      assert.ok(!main.yogas.some((x) => /खल/.test(JSON.stringify(x))), `${y}-${m}`);
      const only = analyzeKundaliYogas(k, 'khala').yogas.find((x) => x.id === 'parivartana-yoga')!;
      if (only.present) {
        khala++;
        assert.equal(only.nameHi, 'खल परिवर्तन योग');
        assert.ok(only.secondText!.length >= 2);
      }
    }
  assert.ok(khala > 2);
});
