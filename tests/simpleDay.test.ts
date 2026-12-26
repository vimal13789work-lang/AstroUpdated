import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_CITY, INDIAN_CITIES } from '../src/data/indianCities';
import { clock, clockWord, dayAnswer, mergeSpans, nextGood, nowAnswer, subtractSpans } from '../src/lib/simpleDay';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';

test('spans merge and subtract', () => {
  assert.deepEqual(mergeSpans([{ start: 5, end: 9 }, { start: 1, end: 5 }, { start: 20, end: 22 }]), [{ start: 1, end: 9 }, { start: 20, end: 22 }]);
  assert.deepEqual(subtractSpans({ start: 0, end: 10 }, [{ start: 3, end: 5 }]), [{ start: 0, end: 3 }, { start: 5, end: 10 }]);
  assert.deepEqual(subtractSpans({ start: 4, end: 6 }, [{ start: 3, end: 7 }]), []);
});

test('a minute is never good and forbidden at once, all year in five cities', () => {
  for (const city of [DEFAULT_CITY, ...INDIAN_CITIES.slice(0, 4)])
    for (let i = 0; i < 365; i += 3) {
      const p = calculateVedicPanchang(new Date(2027, 0, 1 + i, 12), city);
      const day = dayAnswer(p);
      for (const g of day.good) for (const b of day.bad) assert.ok(g.end <= b.start || g.start >= b.end, `${city.id} ${i}`);
      for (const k of p.ashubhKaals.filter((x) => x.quality !== 'samanya'))
        assert.equal(nowAnswer(day, Math.floor((k.startMinutes + k.endMinutes) / 2)).state, 'stop');
      if (day.best) assert.equal(nowAnswer(day, day.best.start).state, 'go');
    }
});

test('26 December 2026 in Delhi: Bhadra covers Abhijit, so wait until 8:05 PM', () => {
  const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi' || c.id === 'new-delhi')!;
  const day = dayAnswer(calculateVedicPanchang(new Date(2026, 11, 26, 12), delhi));
  assert.deepEqual(day.good, []);
  const now = nowAnswer(day, 16 * 60 + 40);
  assert.equal(now.state, 'stop');
  assert.equal(clockWord(now.until!, false), 'रात 8:05');
  const next = nextGood(new Date(2026, 11, 26, 16, 40), delhi)!;
  assert.ok(next.offset >= 1);
  assert.equal(clock(720), '12:00');
});
