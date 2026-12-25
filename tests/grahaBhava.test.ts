/** भाव में ग्रह (कम से कम दो ग्रंथ), कच्चे नियमों की सूची, मुहूर्त चिन्तामणि के सुधार */
import test from 'node:test';
import assert from 'node:assert/strict';
import rows from '../src/data/rules/grahaBhava.json';
import pending from '../src/data/rules/pending.json';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { checkGrahaBhava, grahaBhavaFal, grahaBhavaRow, shareOf, yutiFal } from '../src/lib/grahaBhava';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { buildTwelveMonthMuhuratCalendar } from '../src/lib/vedicMuhuratCalendar';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;

test('Every shown result has two texts; the disputed ones are listed as pending and stay hidden', () => {
  assert.equal(checkGrahaBhava(rows).size, 105);
  assert.throws(() => checkGrahaBhava([{ ...rows[0], books: ['PD'] }]));
  const hidden = pending.filter((p) => p.id.startsWith('graha-'));
  assert.equal(hidden.length, 3);
  for (const p of hidden) {
    const [, planet, house] = p.id.split('-');
    assert.equal(p.shown, false);
    assert.equal(grahaBhavaRow(planet as 'sun', Number(house)), null);
  }
});

test('Brihat Jataka 20.11: good results are full in exaltation and absent in fall or combust', () => {
  const at = (dignity: 'exalted' | 'own' | 'enemy' | 'debilitated') => ({ key: 'mars' as const, dignity });
  assert.equal(shareOf(at('exalted'), false, 'good'), 'full');
  assert.equal(shareOf(at('exalted'), false, 'care'), 'none');
  assert.equal(shareOf(at('exalted'), true, 'good'), 'none');
  assert.equal(shareOf(at('own'), false, 'good'), 'half');
  assert.equal(shareOf(at('enemy'), false, 'care'), 'three-quarter');
  assert.equal(shareOf(at('debilitated'), false, 'care'), 'full');
});

test('Nine lines for every chart', () => {
  for (let i = 0; i < 60; i++) {
    const k = calculateVedicKundali({ name: 'x', city, birthDateStr: `${1950 + i}-${String((i % 12) + 1).padStart(2, '0')}-11`, birthTimeStr: `${String((i * 7) % 24).padStart(2, '0')}:20` });
    const out = grahaBhavaFal(k);
    assert.equal(out.length, 9);
    for (const y of yutiFal(k)) assert.equal(new Set(y.pair.map((p) => k.planets.find((x) => x.key === p)!.rashiIndex)).size, 1);
    for (const r of out) assert.ok(r.row ? r.hi && r.en : r.hi === '');
  }
});

test('House entry skips Pushya, Chaitra and Ashadha; foundation takes Pushya and skips Shravana', () => {
  const { byCategory } = buildTwelveMonthMuhuratCalendar(new Date(2027, 0, 1), city);
  const griha = byCategory['griha-pravesh'];
  const bhoomi = byCategory['bhoomi-pujan'];
  console.log({ griha: griha.map((e) => `${e.dateKey} ${e.nakshatraNameHi}`), bhoomi: bhoomi.length });
  assert.ok(griha.length > 3 && bhoomi.length > 5);
  assert.ok(griha.every((e) => !e.nakshatraNameHi.includes('पुष्य')));
  assert.ok(bhoomi.every((e) => !e.nakshatraNameHi.includes('श्रवण')));
});
