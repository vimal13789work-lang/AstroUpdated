import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedSwara, sunriseSwara } from '../src/lib/swara';

test('Sunrise breath changes every three tithis, Moon first in the bright half and Sun first in the dark', () => {
  const run = (from: number) => Array.from({ length: 15 }, (_, i) => sunriseSwara(from + i)[0]).join('');
  assert.equal(run(1), 'lllrrrlllrrrlll');
  assert.equal(run(16), 'rrrlllrrrlllrrr');
});

test('The side changes every 60 minutes from sunrise, and before sunrise belongs to the previous day', () => {
  const p = { tithiNumber: 1, sunriseMinutes: 400, weekdayIndex: 1 };
  assert.equal(expectedSwara(400, p).side, 'left');
  assert.equal(expectedSwara(459, p).side, 'left');
  assert.equal(expectedSwara(460, p).side, 'right');
  assert.equal(expectedSwara(400, p).weekdaySupports, true); // सोम + चन्द्र स्वर
  // पिछली तिथि अमावस्या (30): सूर्योदय का स्वर सूर्य; 23वाँ बदलाव चन्द्र
  assert.equal(expectedSwara(399, p).side, 'left');
  assert.equal(expectedSwara(399, p).sunriseSide, 'right');
});
