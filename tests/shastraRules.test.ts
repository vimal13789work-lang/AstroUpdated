/** शास्त्र के नियम: जो ठीक किया गया वह फिर न बिगड़े */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateParashariDrishti, calculateFullShadbala, evaluateSpecialMuhuratYogas } from '../src/lib/advancedParashariEngine';
import { getMoonApparentTropical, getSunApparentTropical, getTrueLahiriAyanamsa } from '../src/lib/highPrecisionEphemeris';
import { getJaiminiSchool, setJaiminiSchool } from '../src/lib/jyotishCore';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { evaluateAllShastrasForTimeSpan, todaySpan } from '../src/lib/allShastraTimeSpanEngine';
import { astaOn, blockedByAsta, lagnaPurity } from '../src/lib/muhuratShuddhi';
import { SARVARTHA_SIDDHI } from '../src/lib/muhuratYogas';
import { agreementOf, tierOf } from '../src/lib/parashariVerdict';
import { RULE_SOURCES, SHASTRA_SOURCE } from '../src/lib/shastraSources';
import { computeVargaChart } from '../src/lib/vargaAndChalit';
import { calculateVedicKundali, evaluateManglikFromPlanets } from '../src/lib/vedicKundali';
import { buildTwelveMonthMuhuratCalendar } from '../src/lib/vedicMuhuratCalendar';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';

const VARANASI = INDIAN_CITIES.find((c) => c.id === 'varanasi')!;
const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const chart = (i: number) =>
  calculateVedicKundali({
    name: 'x', city: DELHI,
    birthDateStr: `${1950 + (i % 60)}-${String(((i * 7) % 12) + 1).padStart(2, '0')}-${String(((i * 5) % 28) + 1).padStart(2, '0')}`,
    birthTimeStr: `${String((i * 11) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  });

test('Every minute of Bhadra (Vishti karana) is listed as a bad time', () => {
  const half = (ms: number) => {
    const jd = ms / 86400000 + 2440587.5;
    return Math.floor((((getMoonApparentTropical(jd).lon - getSunApparentTropical(jd).lon) % 360) + 360) % 360 / 6);
  };
  let seen = 0;
  for (let i = 0; i < 90; i++) {
    const p = calculateVedicPanchang(new Date(2026, 0, 1 + i), VARANASI);
    const midnight = Date.UTC(2026, 0, 1 + i) - 5.5 * 3600e3;
    let real = 0;
    for (let m = p.sunriseMinutes; m < p.nextSunriseMinutes; m += 5) {
      const h = half(midnight + m * 60000);
      if (h >= 1 && h <= 56 && (h - 1) % 7 === 6) real += 5;
    }
    const listed = p.ashubhKaals.filter((k) => k.id.startsWith('bhadra')).reduce((t, k) => t + Math.min(k.endMinutes, p.nextSunriseMinutes) - k.startMinutes, 0);
    assert.ok(Math.abs(real - listed) <= 15, `day ${i}: ${real} vs ${listed}`);
    if (real) seen++;
  }
  assert.ok(seen > 20);
});

test('Sarvartha Siddhi on Tuesday: Ashwini, Krittika, Ashlesha, Uttara Bhadrapada', () => {
  assert.deepEqual([...SARVARTHA_SIDDHI[2]].sort((a, b) => a - b), [0, 2, 8, 25]);
  const july7 = calculateVedicPanchang(new Date(2026, 6, 7), VARANASI);
  assert.equal(evaluateSpecialMuhuratYogas(july7).isSarvarthaSiddhi, true);
});

test('Pushya-paksha ayanamsa is about 22.7 degrees in 2000', () => {
  const a = getTrueLahiriAyanamsa(2451545, 'pushya_paksha');
  assert.ok(Math.abs(a - 22.72) < 0.05, String(a));
});

test('Marriage and griha pravesh dates avoid asta and need a pure lagna', () => {
  assert.ok(blockedByAsta('vivah') && blockedByAsta('griha-pravesh') && !blockedByAsta('vahan-sampatti'));
  const { byCategory } = buildTwelveMonthMuhuratCalendar(new Date(2027, 0, 1), VARANASI);
  for (const id of ['vivah', 'griha-pravesh'] as const) {
    assert.ok(byCategory[id].length >= 3, id);
    for (const e of byCategory[id]) {
      const [y, m, d] = e.dateKey.split('-').map(Number);
      const a = astaOn(calculateVedicPanchang(new Date(y, m - 1, d), VARANASI));
      assert.ok(!a.guru && !a.shukra, e.dateKey);
      assert.ok(e.checksHi, e.dateKey);
    }
  }
  assert.ok(byCategory.vivah.some((e) => /फाल्गुनी|भाद्रपद/.test(e.nakshatraNameHi)), 'Uttara stars are no longer lost to spelling');
  const houses = { sun: 11, moon: 2, mars: 3, mercury: 11, jupiter: 1, venus: 5, saturn: 6, rahu: 6, ketu: 12 };
  assert.ok(lagnaPurity('vivah', 2, houses));
  assert.equal(lagnaPurity('vivah', 2, { ...houses, sun: 7 }), null);
  assert.equal(lagnaPurity('vivah', 2, { ...houses, moon: 8 }), null);
});

test('Manglik: houses 1, 4, 7, 8, 12 from Lagna only; second house does not count', () => {
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const k = chart(i);
    const r = evaluateManglikFromPlanets(k.planets);
    const house = k.planets.find((p) => p.key === 'mars')!.house;
    assert.equal(r.isManglik, [1, 4, 7, 8, 12].includes(house));
    if (!r.isManglik) assert.equal(r.isCancelled, false);
    if (r.isManglik) n++;
  }
  assert.ok(n > 60 && n < 110, String(n));
});

test('Yogas: a cancelled or partial yoga is never listed as a full one', () => {
  for (let i = 0; i < 80; i++) {
    const r = analyzeKundaliYogas(chart(i));
    assert.ok(r.activeAuspicious.every((y) => y.grade === 'full'));
    assert.ok(r.neutralizedYogas.every((y) => y.grade !== 'full'));
  }
});

test('Special aspects reach the full 60 at the exact angle', () => {
  for (const [p, angles] of [['saturn', [60, 270]], ['mars', [90, 210]], ['jupiter', [120, 240]]] as const)
    for (const a of angles) assert.equal(calculateParashariDrishti(p, 0, a), 60, `${p} ${a}`);
  assert.equal(calculateParashariDrishti('sun', 0, 90), 45);
  assert.equal(calculateParashariDrishti('sun', 0, 180), 60);
});

test('Planetary war: what one gains the other loses', () => {
  let wars = 0;
  for (let i = 0; i < 500 && wars < 5; i++) {
    const y = Object.values(calculateFullShadbala(chart(i)).planets as Record<string, { yuddhaBala: number }>).map((p) => p.yuddhaBala);
    const fought = y.filter((v) => v !== 0);
    if (!fought.length) continue;
    wars++;
    assert.ok(Math.abs(fought.reduce((a, b) => a + b, 0)) < 0.3);
  }
  assert.ok(wars > 0);
});

test('Jaimini school can be chosen and D20, D27, D40, D45 follow their counting', () => {
  const was = getJaiminiSchool();
  setJaiminiSchool('uchcha-neecha');
  assert.equal(getJaiminiSchool(), 'uchcha-neecha');
  setJaiminiSchool(was);
  const k = chart(3);
  const starts: Record<string, (sign: number) => number> = {
    D20: (s) => [0, 8, 4][s % 3], // चर मेष, स्थिर धनु, द्विस्वभाव सिंह
    D27: (s) => [0, 3, 6, 9][s % 4], // अग्नि मेष, पृथ्वी कर्क, वायु तुला, जल मकर
    D40: (s) => (s % 2 === 0 ? 0 : 6), // विषम मेष, सम तुला
    D45: (s) => [0, 4, 8][s % 3], // चर मेष, स्थिर सिंह, द्विस्वभाव धनु
  };
  for (const id of ['D20', 'D27', 'D40', 'D45'] as const) {
    const n = Number(id.slice(1));
    const v = computeVargaChart(k, id);
    for (const p of k.planets) {
      const want = (starts[id](p.rashiIndex) + Math.floor((p.siderealLon % 30) / (30 / n))) % 12;
      assert.equal(v.placements.find((x) => x.planet.key === p.key)!.rashiIndex, want, `${id} ${p.key}`);
    }
  }
});

test('Dasha decides; other methods are counted as opinions, never mixed in', () => {
  assert.equal(tierOf(1, 1, 1), 'ati-uttam');
  assert.equal(tierOf(1, 1, 0), 'uttam');
  assert.equal(tierOf(1, 0, 1), 'uttam');
  assert.equal(tierOf(0, -1, 0), 'savdhan');
  const three = (a: 1 | 0 | -1, b: 1 | 0 | -1, c: 1 | 0 | -1 | null) =>
    agreementOf('uttam', [
      { id: 'kp-system', nameHi: 'क', nameEn: 'a', vote: a }, { id: 'jaimini', nameHi: 'ख', nameEn: 'b', vote: b }, { id: 'lal-kitab', nameHi: 'ग', nameEn: 'c', vote: c },
    ]);
  assert.equal(three(1, 1, -1).shortEn, '3 of 4 methods agree');
  assert.equal(three(1, 1, null).total, 3);
  assert.equal(three(-1, 0, 0).agree, 1);
});

test('Result: rule sources on every shastra, and photos without a scan are not counted', () => {
  const kundali = chart(7);
  const { start, end } = todaySpan(new Date(2027, 1, 3));
  const r = evaluateAllShastrasForTimeSpan({
    startDateTime: start, endDateTime: end, kundali, ashtakavargaReport: calculateAshtakavarga(kundali),
    profile: { name: 'x', birthDateStr: kundali.birthDateStr, birthTimeStr: kundali.birthTimeStr }, birthCity: DELHI, currentCity: DELHI, languageMode: 'hi',
  });
  for (const s of r.shastras) assert.ok(s.source === SHASTRA_SOURCE[s.id] && s.source.hi, s.id);
  assert.deepEqual(r.shastras.filter((s) => s.role === 'decides').map((s) => s.id).sort(), ['gochar-sav', 'parashari-dasha']);
  assert.deepEqual(r.shastras.filter((s) => s.role === 'estimate').map((s) => s.id).sort(), ['angootha', 'hastarekha', 'samudrika-forehead']);
  assert.equal(r.favorableCount + r.balancedCount + r.cautionCount, 11);
  assert.ok(!/%/.test(r.finalHeadlineHi + r.finalVerdictStoryEn));
  assert.ok(RULE_SOURCES.some((x) => x.source.level === 'verse') && RULE_SOURCES.some((x) => x.source.level === 'modern'));
});
