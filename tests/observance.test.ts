import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN, TIE_RULES, observedDay, shivaratriDay, type ObservanceDay } from '../src/lib/observance';

const DAY = 1440 * MIN;
const days: ObservanceDay[] = Array.from({ length: 4 }, (_, i) => ({
  midnightMs: i * DAY, sunrise: i * DAY + 360 * MIN, sunset: i * DAY + 1080 * MIN, nextSunrise: (i + 1) * DAY + 360 * MIN, moonriseMinutes: 1200,
}));
const span = (from: number, to: number) => ({ tithi: 9, start: from * 60 * MIN, end: to * 60 * MIN });

test('तिथि मध्याह्न में दोनों दिन: राम नवमी बाद वाली, गणेश चतुर्थी पहली', () => {
  const both = span(24 + 10, 48 + 14);
  assert.equal(observedDay(both, 'madhyahna', days, TIE_RULES.ramNavami), 2);
  assert.equal(observedDay(both, 'madhyahna', days, TIE_RULES.ganesh), 1);
});
test('तिथि मध्याह्न में किसी दिन नहीं: नवमी और चतुर्थी बाद वाली, विजयादशमी पहली', () => {
  assert.equal(observedDay(span(24 + 14, 48 + 10), 'madhyahna', days, TIE_RULES.ramNavami), 2);
  assert.equal(observedDay(span(24 + 14, 48 + 10), 'madhyahna', days, TIE_RULES.ganesh), 2);
  assert.equal(observedDay(span(24 + 16, 48 + 13), 'aparahna', days, TIE_RULES.vijayadashami), 1);
});
test('शिवरात्रि: एक आधी रात हो तो वही; दोनों हों तो प्रदोष वाला दिन', () => {
  assert.equal(shivaratriDay(span(24 + 20, 48 + 20), days), 1);
  assert.equal(shivaratriDay(span(24 + 23, 72 + 1), days), 2);
  assert.equal(shivaratriDay(span(48 + 1, 48 + 23), days), 2);
});
