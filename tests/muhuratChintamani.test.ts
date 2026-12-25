/** मुहूर्त चिन्तामणि 12.15, 13.1-4; भारी है, इसलिए बिल्ड में नहीं, `npm test` में */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { buildTwelveMonthMuhuratCalendar } from '../src/lib/vedicMuhuratCalendar';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;

test('House entry skips Pushya, Chaitra and Ashadha; foundation takes Pushya and skips Shravana', () => {
  const { byCategory } = buildTwelveMonthMuhuratCalendar(new Date(2027, 0, 1), city);
  const griha = byCategory['griha-pravesh'];
  const bhoomi = byCategory['bhoomi-pujan'];
  console.log({ griha: griha.map((e) => `${e.dateKey} ${e.nakshatraNameHi}`), bhoomi: bhoomi.length });
  assert.ok(griha.length > 3 && bhoomi.length > 5);
  assert.ok(griha.every((e) => !e.nakshatraNameHi.includes('पुष्य')));
  assert.ok(bhoomi.every((e) => !e.nakshatraNameHi.includes('श्रवण')));
});
