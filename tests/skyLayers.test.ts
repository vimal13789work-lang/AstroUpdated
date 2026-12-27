import test from 'node:test';
import assert from 'node:assert/strict';
import type { Layers } from '../src/components/universe/draw';
import { crowd, goodNow, LAYERS, layersOf, matchView, moveId, nearestTrace, readLook, STRIP_IDS, stripOrder, VIEWS, WHAT, wordFor, WORDS } from '../src/components/universe/layers';

const off = Object.fromEntries([...STRIP_IDS, 'red', 'mark', 'auto'].map((k) => [k, false])) as unknown as Layers;

test('हर परत का नाम, अलग रंग और दोनों भाषा में मतलब', () => {
  assert.equal(new Set(LAYERS.map((l) => l.color)).size, LAYERS.length);
  for (const l of LAYERS) assert.ok(/[ऀ-ॿ]/.test(l.hi) && l.en && l.textHi.length > 10 && l.textEn.length > 10, l.id);
  for (const [id, w] of Object.entries(WHAT)) assert.ok(w.textHi && w.textEn && (!w.layer || STRIP_IDS.includes(w.layer)), id);
});

test('नज़ारे: हर एक अलग, 4 से ज़्यादा भीड़ वाली परतें नहीं, और पहचान में आता है', () => {
  for (const v of VIEWS) {
    const layers = layersOf(v.on, { ...off, red: true });
    assert.ok(crowd(layers).length <= 4, v.id);
    assert.equal(layers.red, true);
    assert.equal(matchView({ layers, power: {}, kids: !!v.kids }, VIEWS), v.id);
    assert.equal(matchView({ layers: { ...layers, grid: true }, power: {}, kids: !!v.kids }, VIEWS), null);
  }
  for (const alt of [-40, -5, 30]) assert.ok(VIEWS.some((v) => v.id === goodNow(alt)));
});

test('याद रखी सेटिंग: टूटी या पुरानी हो तो भी सब परतें मिलें', () => {
  for (const raw of [null, '', '[]', '{', '{"order":["naks","xyz","naks"],"favs":"no","power":{"naks":0.35,"rashi":9},"views":[{"id":"a","name":"मेरा","on":["me","bad"]},null]}']) {
    const p = readLook(raw);
    assert.deepEqual([...p.order].sort(), [...STRIP_IDS].sort());
    assert.ok(p.easy);
  }
  const p = readLook('{"order":["naks"],"favs":["year","me"],"power":{"naks":0.35,"rashi":9},"views":[{"id":"a","name":"मेरा","on":["me","bad"]}]}');
  assert.equal(p.order[0], 'naks');
  assert.deepEqual(p.power, { naks: 0.35 });
  assert.deepEqual(p.views[0].on, ['me']);
  assert.deepEqual(new Set(stripOrder(p).slice(0, 2)), new Set(['year', 'me']));
  assert.equal(stripOrder(p).length, STRIP_IDS.length);
});

test('क्रम बदलना किनारे पर रुकता है', () => {
  assert.deepEqual(moveId(['naks', 'me', 'year'], 'me', -1), ['me', 'naks', 'year']);
  assert.deepEqual(moveId(['naks', 'me'], 'naks', -1), ['naks', 'me']);
  assert.deepEqual(moveId(['naks', 'me'], 'me', 1), ['naks', 'me']);
});

test('रेखा छूना: सबसे पास वाली, बीच में भी, दूर हो तो कुछ नहीं', () => {
  const list = [{ what: 'zodiac' as const, pts: [[0, 0], [100, 0]] as [number, number][] }, { what: 'lagna' as const, pts: [[50, 20]] as [number, number][] }];
  assert.equal(nearestTrace(list, 50, 5, 12), 'zodiac');
  assert.equal(nearestTrace(list, 50, 16, 12), 'lagna');
  assert.equal(nearestTrace(list, 50, 60, 12), null);
  assert.equal(nearestTrace([], 0, 0, 99), null);
});

test('कठिन शब्द कार्ड की पंक्ति से जुड़ते हैं', () => {
  assert.deepEqual(['नक्षत्र', 'दृष्टि', 'चाल', 'Motion', 'चारों चरण'].map((x) => wordFor(x)?.id), ['nak', 'drishti', 'retro', 'retro', 'pada']);
  assert.equal(wordFor('पृथ्वी से दूरी'), null);
  assert.equal(new Set(WORDS.map((w) => w.id)).size, WORDS.length);
});
