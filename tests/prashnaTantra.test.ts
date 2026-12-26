import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { buildLalKitabDeepSuite } from '../src/lib/lalKitabDeepEngine';
import { RIN_BOOK, lkHouseResult } from '../src/lib/lalKitabRules';
import { EASY_PRASHNA_TOPICS, PRASHNA_TOPICS, calculatePrashnaKundali } from '../src/lib/varshaphalAndPrashna';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { RASHI_LORD_KEY } from '../src/lib/jyotishCore';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi') ?? INDIAN_CITIES[0];
const away = (a: number, b: number) => [2, 6, 8, 12].includes(((b - a + 12) % 12) + 1);

test('Prashna: no success when the lord of the matter sees neither Lagna nor its lord (Prashna Tantra 2.13)', () => {
  let no = 0;
  for (let i = 0; i < 150; i++) {
    const moment = new Date(Date.UTC(2026, 0, 1) + i * 79_900_000);
    for (const t of PRASHNA_TOPICS) {
      if (t.id === 'health') continue;
      const r = calculatePrashnaKundali({ topicId: t.id, city: DELHI, moment });
      const k = r.prashnaKundali;
      assert.ok(/प्रश्नतन्त्र 2\.\d+/.test(r.ruling.main[0]), r.ruling.main[0]);
      const [L, K] = [k.lagnaRashiIndex, (k.lagnaRashiIndex + t.targetHouse - 1) % 12].map((s) => k.planets.find((p) => p.key === RASHI_LORD_KEY[s])!);
      if (L.key === K.key) continue;
      const blind = away(K.rashiIndex, k.lagnaRashiIndex) && away(K.rashiIndex, L.rashiIndex);
      if (blind) {
        no++;
        assert.equal(r.verdictLevel, 'wait');
        assert.ok(r.ruling.main[0].includes('2.13'));
        assert.equal(r.ruling.speed, null);
      }
    }
  }
  assert.ok(no > 20);
});

test('Prashna gives no count of days in its answer', () => {
  for (const t of EASY_PRASHNA_TOPICS) {
    const r = calculatePrashnaKundali({ topicId: t.id, city: DELHI, moment: new Date(Date.UTC(2026, 11, 26, 5)) });
    assert.doesNotMatch([r.plain!.meaningHi, r.ruling.main[0], ...r.ruling.lines.map((l) => l[0]), r.ruling.speed?.[0] ?? ''].join(' '), /दिन|हफ़्त|महीन/);
  }
});

test('Lal Kitab page keeps only what the books say', () => {
  const k = calculateVedicKundali({ name: 'A', birthDateStr: '1990-05-14', birthTimeStr: '10:20', city: DELHI, referenceDate: new Date(Date.UTC(2026, 11, 26)) });
  const av = calculateAshtakavarga(k);
  const s = buildLalKitabDeepSuite(k, av, new Date(Date.UTC(2026, 11, 26)));
  assert.equal(s.homeAuditItems.length, 0);
  assert.ok(s.tevaTypes.every((t) => !t.goodHi && !t.badHi && t.id !== 'bhagya-axis'));
  for (const p of s.baseReport.planets) assert.ok(!p.goodEffectsHi.length && !p.precautionsHi.length && !p.improvementActionHi);
  for (const v of s.varshaphalShifts) assert.equal(v.goodHi || v.badHi, lkHouseResult(v.planet.key, v.annualHouse).hi);
  for (const r of s.extendedRins) assert.equal(r.remedyHi, RIN_BOOK[r.id].remedyHi);
  // पॉपअप में ऐप वाली पूरी सलाह बनी रहती है
  assert.ok(buildLalKitabDeepSuite(k, av, new Date(Date.UTC(2026, 11, 26)), undefined, true).homeAuditItems.length > 0);
});
