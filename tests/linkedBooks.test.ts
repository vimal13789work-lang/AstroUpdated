import { devotionFromBhratrikaraka } from '../src/lib/kundaliDeepSuiteEngine';
import test from 'node:test';
import assert from 'node:assert/strict';
import { countToGroom, isMahendra, rajjuOf, southernRelief, streeDeergha, vedhaBetween } from '../src/lib/milanRules';
import { PLANET_DOSHA, RASHI_DOSHA, calculateAyurJyotish, doshaWitnesses } from '../src/lib/ayurJyotishEngine';
import { HANUMAN_QUESTIONS, hanumanNameEn, resolveHanumanPrashna } from '../src/data/prashnavaliData';
import { DREAM_PRAHARA_META, DREAM_SYMBOLS } from '../src/lib/swapnaShastra';
import { GUHYA_DISCIPLINES } from '../src/lib/ramalAndOraclesEngine';
import { CHINESE_ANIMALS, THUMB_PATTERNS, buildNandiNadiReport } from '../src/lib/bhavishyaVidyaEngine';
import { grahaBhavaRow } from '../src/lib/grahaBhava';
import pending from '../src/data/rules/pending.json';
import { VEDIC_ASPECT_OFFSETS, type KundaliData } from '../src/lib/vedicKundali';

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
  // मेष लग्न 5° (अश्विनी, केतु); सूर्य उच्च लग्न में; मंगल सिंह में; शनि तुला से लग्न को देखता है
  const pos: Record<string, [number, number, string?]> = { sun: [0, 2, 'exalted'], moon: [4, 9], mars: [4, 11], mercury: [1, 3], jupiter: [1, 3], venus: [1, 3], saturn: [6, 14, 'exalted'], rahu: [2, 5], ketu: [8, 18] };
  const planets = Object.entries(pos).map(([key, [rashiIndex, nakshatraIndex, dignity]]) => ({ key, nameHi: key, rashiIndex, house: rashiIndex + 1, dignity: dignity ?? 'neutral', nakshatraIndex }));
  const k = { lagnaRashiIndex: 0, lagnaRashiNameHi: 'मेष', lagnaDegreeInRashi: 5, planets } as unknown as KundaliData;
  const why = doshaWitnesses(k).map((w) => w.why);
  assert.deepEqual(why, ['lagna', 'lagna-lord', 'in-lagna', 'aspects-lagna', 'aspects-lagna', 'moon', 'sun', 'lagna-star', 'mars-star', 'moon-star', 'sun-star', 'exalted', 'exalted'].filter((_, i) => i !== (VEDIC_ASPECT_OFFSETS.ketu.includes(5) ? -1 : 4)));
  const r = calculateAyurJyotish(k);
  assert.equal(r.vataScore + r.pittaScore + r.kaphaScore, 100);
  assert.ok(r.pittaScore > r.vataScore && r.vataScore > r.kaphaScore);
  assert.match(r.anatomicalVulnerabilitiesHi[0], /कमर/); // छठी राशि कन्या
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
  const own = GUHYA_DISCIPLINES.filter((d) => d.originHi.includes('ऐप का अपना')).map((d) => d.id);
  assert.deepEqual(own, ['darpan']);
  assert.match(GUHYA_DISCIPLINES.find((d) => d.id === 'tantra')!.originHi, /कुलार्णव तंत्र 15\.25/);
  for (const p of Object.values(THUMB_PATTERNS)) assert.equal(p.verdict.lalKitabRemedyHi, '');
});

test('Jaimini 1.4.43: Bhratrikaraka gives the form and steadiness of devotion', () => {
  const own = devotionFromBhratrikaraka('jupiter', 'गुरु', 8);
  assert.match(own.hi, /सौम्य/); assert.match(own.hi, /टिकने/);
  assert.match(devotionFromBhratrikaraka('mars', 'मंगल', 3).hi, /तेजस्वी.*मन बदल/); // नीच
  assert.match(devotionFromBhratrikaraka('saturn', 'शनि', 4).hi, /मन बदल/); // शत्रु राशि
  assert.match(devotionFromBhratrikaraka('mars', 'मंगल', 9).hi, /टिकने/); // उच्च
  assert.doesNotMatch(devotionFromBhratrikaraka('venus', 'शुक्र', 2).hi, /टिकने|बदल/); // मित्र राशि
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

test('Chinese zodiac: Doré’s six opposed pairs are cautions on both sides; no match is both good and bad', () => {
  for (const [a, b] of [[6, 1], [0, 7], [10, 9], [5, 2], [3, 4], [8, 11]]) {
    assert.ok(CHINESE_ANIMALS[a].cautionMatchIndices.includes(b) && CHINESE_ANIMALS[b].cautionMatchIndices.includes(a), `${a}-${b}`);
  }
  for (const x of CHINESE_ANIMALS) {
    for (const i of x.bestMatchIndices) assert.ok(CHINESE_ANIMALS[i].bestMatchIndices.includes(x.index), `good ${x.index}-${i}`);
    for (const i of x.cautionMatchIndices) assert.ok(CHINESE_ANIMALS[i].cautionMatchIndices.includes(x.index), `care ${x.index}-${i}`);
  }
  for (const x of CHINESE_ANIMALS) assert.ok(!x.bestMatchIndices.some((i) => x.cautionMatchIndices.includes(i)), x.nameEn);
});

test('Saturn in the 9th shows both views and takes no side', () => {
  const r = grahaBhavaRow('saturn', 9)!;
  assert.equal(r.tone, 'mixed');
  assert.match(r.hi, /बृहज्जातक.*फलदीपिका/);
});
