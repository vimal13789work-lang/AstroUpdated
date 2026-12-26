import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { HIDDEN_IDS_FOR_TEST, isHidden, isJyotishViewHidden } from '../src/data/unverifiedFeatures';
import { moonRashiFal } from '../src/lib/bookRules';
import { buildDinacharyaTimeline, resolveRitucharya, ritucharyaForMonth } from '../src/lib/dinacharyaRitucharya';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';

test('Moon sign nature names both texts and avoids body or sexual remarks', () => {
  const seen = new Set<string>();
  for (let r = 0; r < 12; r++) {
    const x = moonRashiFal(r);
    assert.ok(x.hi && x.en && x.sourceHi.includes(`17.${r + 1}`));
    assert.doesNotMatch(x.hi, /स्त्री|काम-|भोग|चोर/);
    seen.add(x.hi);
  }
  assert.equal(seen.size, 12);
});

test('Routine is open again and each line has its verse', () => {
  assert.equal(isHidden('dinacharya'), false);
  assert.equal(isJyotishViewHidden('dinacharya'), false);
  const p = calculateVedicPanchang(new Date(2026, 11, 26, 12), INDIAN_CITIES[0]);
  for (const b of buildDinacharyaTimeline(p)) assert.match(b.verse, /^2\.\d+/);
  for (const r of ['वसंत', 'ग्रीष्म', 'वर्षा', 'शरद', 'हेमंत', 'शिशिर']) {
    const x = resolveRitucharya(`${r} ऋतु`);
    assert.ok(x.rituHi.startsWith(r) && /^3\.\d+/.test(x.verse));
  }
  // पौष हेमंत में गिना जाता है (अष्टाङ्गहृदय 3.1-2)
  assert.equal(ritucharyaForMonth(p.purnimantaMonthHi).key, 'hemanta');
  const seasons = new Set<string>();
  for (let m = 0; m < 12; m++) seasons.add(ritucharyaForMonth(calculateVedicPanchang(new Date(2027, m, 10, 12), INDIAN_CITIES[0]).purnimantaMonthHi).key);
  assert.equal(seasons.size, 6);
  assert.doesNotMatch(JSON.stringify(['वसंत', 'ग्रीष्म', 'वर्षा', 'शरद', 'हेमंत', 'शिशिर'].map(resolveRitucharya)), /मांस|शराब|मद्य|meat|wine|alcohol/i);
});

test('The unverified list has 61 closed items', () => assert.equal(HIDDEN_IDS_FOR_TEST.length, 61));
