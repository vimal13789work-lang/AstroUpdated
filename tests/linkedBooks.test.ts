import test from 'node:test';
import assert from 'node:assert/strict';
import { countToGroom, isMahendra, rajjuOf, southernRelief, streeDeergha, vedhaBetween } from '../src/lib/milanRules';
import { PLANET_DOSHA, RASHI_DOSHA, calculateAyurJyotish } from '../src/lib/ayurJyotishEngine';
import { HANUMAN_QUESTIONS, hanumanNameEn, resolveHanumanPrashna } from '../src/data/prashnavaliData';
import { DREAM_PRAHARA_META, DREAM_SYMBOLS } from '../src/lib/swapnaShastra';
import { GUHYA_DISCIPLINES } from '../src/lib/ramalAndOraclesEngine';
import { THUMB_PATTERNS, buildNandiNadiReport } from '../src/lib/bhavishyaVidyaEngine';
import pending from '../src/data/rules/pending.json';
import type { KundaliData } from '../src/lib/vedicKundali';

test('Rajju groups and Vedha pairs as in Kalaprakasika and Prasna Marga 21', () => {
  const groups: Record<string, number[]> = {
    pada: [0, 8, 9, 17, 18, 26], kati: [1, 7, 10, 16, 19, 25], nabhi: [2, 6, 11, 15, 20, 24], kantha: [3, 5, 12, 14, 21, 23], shiro: [4, 13, 22],
  };
  for (const [g, list] of Object.entries(groups)) for (const n of list) assert.equal(rajjuOf(n), g, String(n));
  assert.ok(vedhaBetween(0, 17) && vedhaBetween(14, 3) && !vedhaBetween(0, 1));
  assert.deepEqual(Array.from({ length: 27 }, (_, i) => i + 1).filter(isMahendra), [4, 7, 10, 13, 16, 19, 22, 25]);
});

test('Stree-Deergha: beyond 13 is full, beyond 7 is accepted by some', () => {
  assert.deepEqual([7, 8, 13, 14].map(streeDeergha), ['none', 'some', 'some', 'full']);
  assert.equal(countToGroom(0, 0), 1);
  assert.equal(countToGroom(0, 26), 2);
});

test('Relief: friendly or shared sign lords, or opposite signs', () => {
  assert.ok(southernRelief(0, 0, 5) && southernRelief(0, 6, 1) && southernRelief(6, 0, 1));
  assert.ok(!southernRelief(0, 5, 1));
});

test('Planet and sign natures from Parashara; the shares add to 100', () => {
  assert.deepEqual([...PLANET_DOSHA.moon].sort(), ['kapha', 'vata']);
  assert.deepEqual(PLANET_DOSHA.saturn, ['vata']);
  assert.equal(PLANET_DOSHA.mercury.length, 3);
  assert.deepEqual(RASHI_DOSHA.map((d) => d.length), [1, 1, 3, 1]);
  const planets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'].map((key) => ({ key, rashiIndex: 4, house: 5, dignity: 'neutral', nakshatraIndex: 9 }));
  const k = { lagnaRashiIndex: 0, lagnaRashiNameHi: 'मेष', planets } as unknown as KundaliData;
  const r = calculateAyurJyotish(k); // मेष, मंगल और सिंह: तीनों पित्त
  assert.deepEqual([r.vataScore, r.pittaScore, r.kaphaScore], [0, 100, 0]);
});

test('Hanuman Jyotish: ten named cells per question, all with both languages', () => {
  assert.equal(HANUMAN_QUESTIONS.length, 28);
  for (const q of HANUMAN_QUESTIONS) {
    assert.equal(new Set(q.cells.map((c) => c.name)).size, 10, q.id);
    for (const c of q.cells) assert.ok(c.hi && c.en && hanumanNameEn(c.name) !== c.name, `${q.id} ${c.name}`);
  }
  assert.equal(resolveHanumanPrashna('yatra', 1)?.name, 'नल');
  const unclear = HANUMAN_QUESTIONS.flatMap((q) => q.cells.filter((c) => c.tone === 'unclear').map((c) => `${q.id}-${c.name}`));
  assert.deepEqual(unclear, ['yatra-राम']);
  assert.ok(pending.some((p) => p.id === 'hanuman-yatra-ram' && !p.shown));
  assert.ok(!/मृत्यु|मौत|death|disease/i.test(JSON.stringify(HANUMAN_QUESTIONS)));
});

test('Dreams: every symbol names its source; unsourced ones are neither good nor bad', () => {
  assert.equal(DREAM_PRAHARA_META.length, 5);
  for (const s of DREAM_SYMBOLS) {
    assert.ok(s.sourceHi && s.sourceEn, s.id);
    if (!s.sourceHi.startsWith('प्रश्नमार्ग')) assert.equal(s.auspiciousLean, 'reflective', s.id);
  }
});

test('Guhya: practices without a verse say so; thumb patterns quote no Lal Kitab', () => {
  const none = GUHYA_DISCIPLINES.filter((d) => d.originHi.includes('श्लोक नहीं मिला')).map((d) => d.id);
  assert.deepEqual(none, ['tantra', 'indrajal', 'darpan']);
  for (const p of Object.values(THUMB_PATTERNS)) assert.equal(p.verdict.lalKitabRemedyHi, '');
});

test('Nadi houses: Jeeva is the star lord of the house lord, Shareera the star lord of the Jeeva', () => {
  // मेष लग्न, मंगल रोहिणी (3, स्वामी चन्द्र) में; चन्द्र पुष्य (7, स्वामी शनि) में
  const naks: Record<string, number> = { sun: 0, moon: 7, mars: 3, mercury: 1, jupiter: 2, venus: 4, saturn: 5, rahu: 6, ketu: 8 };
  const names: Record<string, string> = { sun: 'सूर्य', moon: 'चन्द्र', mars: 'मंगल', mercury: 'बुध', jupiter: 'गुरु', venus: 'शुक्र', saturn: 'शनि', rahu: 'राहु', ketu: 'केतु' };
  const planets = Object.entries(naks).map(([key, nakshatraIndex], i) => ({ key, nameHi: names[key], nakshatraIndex, nakshatraNameHi: '', rashiIndex: i, house: i + 1, degreeInSign: 10, longitude: i * 30 + 10, dignity: 'neutral' }));
  const k = { lagnaRashiIndex: 0, planets, birthDateStr: '1990-01-01' } as unknown as KundaliData;
  const first = buildNandiNadiReport(k).kandams[0];
  assert.match(first.predictionHi, /जीव चन्द्र है/);
  assert.match(first.predictionHi, /शरीर शनि/);
  assert.match(first.predictionHi, /चन्द्र की दशा/);
});
