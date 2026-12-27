import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, BOOKS, NO_BOOK } from '../src/data/referenceBooks';
import { FEATURES } from '../src/lib/featureMap';
import { AREA_IDS, areasOf, BOOK_IDS, checkLabel, REF_RULES, rulesOf } from '../src/lib/references';

const data = (name: string) => JSON.parse(readFileSync(new URL(`../src/data/rules/${name}.json`, import.meta.url), 'utf8'));
const rule = (books: string) => REF_RULES.find((r) => r.books.join(' ') === books)!;

test('references: ऐप का हर पन्ना या किसी किताब के नीचे है या "बाकी" में', () => {
  const listed = [...Object.values(AREAS), ...NO_BOOK].flatMap((a) => [...a.features]).sort();
  assert.deepEqual(listed, FEATURES.map((f) => f.id).sort());
});

test('references: हर विषय में नियम, हर किताब कहीं काम आई, रिश्ता साफ़', () => {
  for (const a of AREA_IDS) assert.ok(rulesOf(a).length, a);
  for (const b of BOOK_IDS) {
    assert.ok(areasOf(b).length, b);
    assert.ok(BOOKS[b].aboutHi.length > 40 && BOOKS[b].aboutEn.length > 40, b);
  }
  const names = REF_RULES.map((r) => `${r.area}:${r.ruleEn}`);
  assert.equal(new Set(names).size, names.length);
  for (const r of REF_RULES) {
    if (r.check) assert.ok(r.books.length > 1, r.ruleEn);
    if (!r.books.length) assert.match(checkLabel(r)[1], /own rule|Not checked/, r.ruleEn);
  }
});

test('references: लिखी गिनती असली डेटा की है', () => {
  const tally = (list: number[]) => (n: number) => list.filter((x) => x === n).length;
  const houses = data('grahaBhava').map((x: { books: string[] }) => x.books.length);
  const h = tally(houses);
  assert.deepEqual([houses.length, h(3), h(2), h(4) + h(5)], [108, 84, 17, 7]);
  assert.match(rule('phaladeepika saravali brihatjataka jatakaparijata chamatkara').countEn!, /108.*84.*17.*7/);
  const lords = data('bhavesh').map((x: { mansagari?: string }) => x.mansagari);
  assert.deepEqual([lords.length, ...['same', undefined, 'opposite'].map((k) => lords.filter((x: string) => x === k).length)], [144, 62, 75, 7]);
  assert.match(rule('bphs manasagari lomasha').countEn!, /144.*62.*75.*7/);
  const pairs = Object.values(data('dasha').antar).map((x) => ['pd', 'sv', 'jp', 'hs', 'bp'].filter((k) => k in (x as object)).length);
  const p = tally(pairs);
  assert.deepEqual([pairs.length, p(2), p(3)], [81, 78, 3]);
  assert.match(rule('saravali jatakaparijata horasara phaladeepika').countEn!, /81.*78.*3/);
});
