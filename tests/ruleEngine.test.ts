import { houseCells, nakshatraCell, planetCells } from '../src/lib/bookReport';
import { calculateKundaliDoshas } from '../src/lib/vedicKundali';
/** नियम डेटा में, गणित कोड में: नतीजे वही रहें, और गलत नियम पकड़ा जाए */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { checkRules, runRules, YOGA_RULES } from '../src/lib/ruleEngine';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { summarizeYogas } from '../src/lib/yogaSummary';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const chart = (i: number) =>
  calculateVedicKundali({
    name: 'x', city: DELHI,
    birthDateStr: `${1930 + (i % 90)}-${String(((i * 7) % 12) + 1).padStart(2, '0')}-${String(((i * 5) % 28) + 1).padStart(2, '0')}`,
    birthTimeStr: `${String((i * 11) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  });

/** नियमों को डेटा में ले जाने से पहले वाले इंजन की गिनती, इन्हीं 300 कुंडलियों पर */
const BEFORE: Record<string, number> = {
  "adhi-yoga:full": 24,
  "adhi-yoga:partial": 38,
  // षड्बल पाराशर 27.2-11 से ठीक हुआ, इसलिए तीन योगों में एक-एक कुंडली का दर्जा बदला
  "amala-yoga:full": 69,
  "amala-yoga:partial": 37,
  "budh-aditya:full": 56,
  "budh-aditya:partial": 98,
  // सिर्फ़ युति से (सारावली 15.8); पहले 33 और 16
  "chandra-mangal:full": 13,
  "chandra-mangal:partial": 9,
  // पाराशर 13.4 की शर्त से; पहले 63 और 103
  "dhana-yoga:full": 31,
  "dhana-yoga:partial": 99,
  "dharma-karmadhipati:full": 35,
  "dharma-karmadhipati:partial": 55,
  "gaja-kesari:full": 52,
  "gaja-kesari:partial": 49,
  // भंग सिर्फ़ गर्ग और फलदीपिका 6.5 की शर्त से; गुरु की त्रिकोण दृष्टि और सूर्य का स्रोत नहीं मिला। पहले 119 और 1
  "kemadruma:cancelled": 114,
  "kemadruma:full": 6,
  "neecha-bhanga:full": 75,
  // 72 से 74: स्वामी की विशेष दृष्टि भी गिनी (फलदीपिका 7.28)
  "neecha-bhanga:partial": 74,
  "pancha-mahapurusha:full": 77,
  "pancha-mahapurusha:partial": 20,
  // खल योग (21 कुंडलियाँ) अब सिर्फ़ अनवेरिफ़ाइड पॉपअप में; उनमें एक में दैन्य भी था, इसलिए 99 से 100
  "parivartana-yoga:full": 100,
  "shakata-yoga:cancelled": 28,
  "shakata-yoga:full": 48,
  // पूरा राजयोग उत्तर कालामृत 4.22 की पूरी शर्त से; पहले 28 और 148
  "vipareeta-rajayoga:full": 9,
  "vipareeta-rajayoga:partial": 167,
  "visha-yoga:full": 26
};

test('Moving the rules to data changed no yoga', () => {
  const now: Record<string, number> = {};
  for (let i = 0; i < 300; i++)
    for (const y of analyzeKundaliYogas(chart(i)).yogas) {
      assert.ok(y.significanceHi && y.guidanceHi && y.source.hi && !/undefined|[{}]/.test(y.significanceHi + y.nameHi), y.id);
      if (y.grade !== 'none') now[`${y.id}:${y.grade}`] = (now[`${y.id}:${y.grade}`] ?? 0) + 1;
    }
  assert.deepEqual(now, BEFORE);
});

test('A mistake in a rule is caught, not shown as a wrong result', () => {
  const good = YOGA_RULES[0];
  const bad = (change: object) => () => checkRules([{ ...good, ...change }]);
  const c = { who: ['jupiter'], need: 'any', from: 'moon', in: [1] };
  assert.throws(bad({ when: [{ ...c, who: ['jupitar'] }] }), /wrong planet/);
  assert.throws(bad({ when: [{ ...c, in: [13] }] }), /1 to 12/);
  assert.throws(bad({ when: [{ or: [{ ...c, in: [0] }] }] }), /1 to 12/);
  assert.throws(bad({ when: [{ ...c, need: 2 }] }), /need must be/);
  assert.throws(bad({ source: undefined }), /source/);
  assert.throws(bad({ cancelIfAnyy: [] }), /unknown field/);
  assert.throws(bad({ inCode: true }), /either when or inCode/);
  assert.throws(() => checkRules([good, good]), /used twice/);
});

test('A new rule needs data only', () => {
  const rule = { ...YOGA_RULES[0], id: 'sun-tenth', when: [{ who: ['sun'], need: 'any', from: 'lagna', in: [10] }] };
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const k = chart(i);
    const [r] = runRules(k, checkRules([rule]));
    assert.equal(Boolean(r), k.planets.find((p) => p.key === 'sun')!.house === 10);
    if (r) { seen++; assert.match(r.technicalEn, /Sun in house 10 from Lagna/); }
  }
  assert.ok(seen > 0);
});

test('When yogas disagree: strength first, then dasha, then transit; the summary stays short', () => {
  let mixed = 0;
  for (let i = 0; i < 200; i++) {
    const k = chart(i);
    const s = summarizeYogas(analyzeKundaliYogas(k), k, { dashaLords: ['saturn', 'moon'], goodTransit: ['jupiter'] });
    assert.ok(s.top.length <= 3 && s.lineHi && s.lineEn);
    const w = s.top.map((r) => [r.strong, r.dashaNow, r.gocharNow].map(Number).join(''));
    assert.deepEqual(w, [...w].sort().reverse(), `chart ${i}`);
    if (new Set(s.top.map((r) => r.yoga.nature)).size > 1) mixed++;
  }
  assert.ok(mixed > 0);
});

test('Yoga results come with a book and invented remedies stay out', () => {
  const invented = /चालीसा|जलाभिषेक|प्राणायाम|विष्णु पाठ|३० वर्ष|मसूर/;
  for (const r of YOGA_RULES) assert.ok(!invented.test(JSON.stringify([r.textHi, r.guidanceHi, r.plain])), r.id);
  const seen = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const k = chart(i);
    for (const y of analyzeKundaliYogas(k).yogas) {
      if (y.present) assert.ok(y.plain?.effectHi && y.plain.effectEn, y.id);
      assert.equal(y.plain?.actionHi, '');
      for (const key of y.present ? (y.plainKeys ?? []) : []) if (YOGA_RULES.find((r) => r.id === y.id)?.plain?.states?.[key]) seen.add(key);
    }
    for (const d of calculateKundaliDoshas(k).items) assert.ok(!invented.test(d.explanationHi + d.remedyHi), d.id);
    assert.equal(planetCells(k, false).length, 9);
    assert.equal(houseCells(k, true).length, 12);
    assert.ok([nakshatraCell(k, false), ...planetCells(k, false), ...houseCells(k, false)].every((c) => c.title && c.text));
  }
  for (const key of ['maha', 'dainya', 'harsha', 'sarala', 'vimala', 'ruchaka', 'hamsa', 'partial', 'cancelled']) assert.ok(seen.has(key), key);
});
