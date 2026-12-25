import test from 'node:test';
import assert from 'node:assert/strict';
import { LK_RINS, lkHouseResult, lkHouseVerdict, lkRinCause, lkSleepCause, lkTeva, type LkPlace } from '../src/lib/lalKitabRules';

const chart = (o: Record<string, number>): LkPlace[] => Object.entries(o).map(([key, house]) => ({ key: key as LkPlace['key'], house }));
const base = { sun: 3, moon: 6, mars: 5, mercury: 3, jupiter: 8, venus: 4, saturn: 12, rahu: 1, ketu: 7 };
const rin = (o: Record<string, number>, id: string) => lkRinCause(chart({ ...base, ...o }), LK_RINS.find((r) => r.id === id)!).map((c) => c.key);

test('Debts follow the printed table: enemy in the root, planet outside its safe houses', () => {
  assert.deepEqual(rin({ jupiter: 8, rahu: 12 }, 'pitra-rin').includes('rahu'), true);
  assert.deepEqual(rin({ jupiter: 9, venus: 5, mercury: 4 }, 'pitra-rin'), []); // गुरु अपने घर में
  assert.deepEqual(rin({ jupiter: 9, mercury: 12 }, 'pitra-rin'), ['mercury']); // पहली हालत
  assert.deepEqual(rin({ moon: 6, saturn: 4, venus: 2 }, 'matri-rin'), ['saturn']);
  assert.deepEqual(rin({ moon: 4, saturn: 4 }, 'matri-rin'), []);
  assert.deepEqual(rin({ sun: 11, saturn: 5 }, 'swayam-rin'), []);
});

test('Chart types follow the book', () => {
  assert.equal(lkTeva(chart({ ...base, sun: 4, saturn: 12 })).ardhAndha, false);
  assert.equal(lkTeva(chart({ ...base, sun: 4, saturn: 7 })).ardhAndha, true);
  assert.equal(lkTeva(chart({ ...base, rahu: 4, ketu: 10, saturn: 11 })).dharmi, true);
  assert.equal(lkTeva(chart({ ...base, rahu: 4, ketu: 10, saturn: 2 })).dharmi, false);
  assert.equal(lkTeva(chart({ ...base, sun: 10, saturn: 10 })).andha, true);
  assert.equal(lkTeva(chart({ ...base, sun: 10, jupiter: 10 })).andha, false);
  assert.equal(lkTeva(chart({ ...base, venus: 5, rahu: 2, ketu: 8, mercury: 1 })).nabalig, true);
});

test('A planet sleeps when nothing stands in its aspect, never in its own Pakka house', () => {
  const c = chart(base);
  const p = (k: string) => c.find((x) => x.key === k)!;
  assert.equal(lkSleepCause(c, p('rahu')), null); // 1 → 7 में केतु
  assert.equal(lkSleepCause(c, p('venus')), 10); // 4 → 10 खाली
  assert.equal(lkSleepCause(c, p('moon')), null); // 6 → 12 में शनि
  assert.equal(lkSleepCause(c, p('jupiter')), 2); // 8 → 2 खाली
  assert.equal(lkSleepCause(chart({ ...base, saturn: 10 }), { key: 'saturn', house: 10 }), null);
});

test('Good and weak houses follow the printed table; every house has its own result', () => {
  assert.equal(lkHouseVerdict('sun', 8), 'good');
  assert.equal(lkHouseVerdict('sun', 10), 'challenging');
  assert.equal(lkHouseVerdict('jupiter', 10), 'challenging');
  assert.equal(lkHouseVerdict('saturn', 7), 'good');
  assert.equal(lkHouseVerdict('ketu', 6), 'mixed'); // पक्का घर भी, नीच घर भी
  assert.equal(lkHouseVerdict('moon', 11), 'challenging');
  const seen = new Set<string>();
  for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const)
    for (let h = 1; h <= 12; h++) seen.add(lkHouseResult(p, h).hi);
  assert.equal(seen.size, 108);
});
