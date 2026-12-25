/** भविष्यवाणी के नियम: आधे घंटे की जाँच, सही अंश, तीनों की सहमति, जवाब सिर्फ़ रिकॉर्ड, जन्म समय की परख */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { evaluateAllShastrasForTimeSpan, todaySpan } from '../src/lib/allShastraTimeSpanEngine';
import { degreeTransits } from '../src/lib/gocharDegree';
import { readThreeSigns } from '../src/lib/threeSigns';
import { saveDayFeedback, loadDayFeedback } from '../src/lib/dayFeedback';
import { calculateKPAstrology, kpShift } from '../src/lib/kpAstrologyEngine';
import { calculateJaiminiCharaDasha } from '../src/lib/jaiminiSutramEngine';
import { charaDashaAt, palmMeaning, rashiSees } from '../src/lib/shastraScores';
import { yoginiAt } from '../src/lib/yoginiDasha';
import { timeEffect } from '../src/lib/birthTimeTrust';
import { dashaLordsAt, rateBirthTimes } from '../src/lib/birthTimeFromEvents';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const person = (birthDateStr: string, birthTimeStr: string) => {
  const kundali = calculateVedicKundali({ name: 'x', birthDateStr, birthTimeStr, city: DELHI });
  const ashtakavargaReport = calculateAshtakavarga(kundali);
  return (date: Date) => {
    const { start, end } = todaySpan(date);
    return evaluateAllShastrasForTimeSpan({
      startDateTime: start, endDateTime: end, kundali, ashtakavargaReport,
      profile: { name: 'x', birthDateStr, birthTimeStr }, birthCity: DELHI, currentCity: DELHI, languageMode: 'hi',
    });
  };
};

test('Not every day is a good day: verdicts really differ', () => {
  // लंबी दशा एक ही व्यक्ति को महीनों एक ही ओर रखती है, इसलिए कम दिन और ज़्यादा लोग
  const tiers: Record<string, number> = {};
  for (let i = 0; i < 40; i++) {
    const p = person(`${1950 + i}-${String(((i * 7) % 12) + 1).padStart(2, '0')}-${String(((i * 5) % 28) + 1).padStart(2, '0')}`, `${String((i * 11) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`);
    for (let j = 0; j < 6; j++) {
      const t = p(new Date(2027, 0, 1 + j * 61)).verdictTier;
      tiers[t] = (tiers[t] ?? 0) + 1;
    }
  }
  const good = (tiers['ati-uttam'] ?? 0) + (tiers.uttam ?? 0);
  assert.ok(good > 24 && good < 168, JSON.stringify(tiers));
  assert.ok((tiers.savdhan ?? 0) > 7, JSON.stringify(tiers));
});

test('Best time of a day never touches Rahu Kaal or another bad time', () => {
  const p = person('1990-05-15', '08:15');
  for (let i = 0; i < 30; i++) {
    const day = new Date(2026, 11, 24 + i);
    const { peakWindow, cautionWindow, overallScore } = p(day);
    const a = new Date(peakWindow.isoDateTime);
    const from = a.getHours() * 60 + a.getMinutes();
    const to = from + (new Date(peakWindow.untilIso!).getTime() - a.getTime()) / 60000;
    assert.ok(to - from >= 30 && to - from <= 120);
    assert.ok(peakWindow.score >= overallScore && cautionWindow.score <= overallScore);
    const bad = calculateVedicPanchang(day, DELHI).ashubhKaals.filter((k) => k.quality === 'ashubh');
    const touch = bad.filter((k) => Math.min(k.endMinutes, to) - Math.max(k.startMinutes, from) > 6);
    const wholeDayBad = bad.some((k) => k.endMinutes - k.startMinutes > 900);
    if (!wholeDayBad) assert.deepEqual(touch.map((k) => k.nameHi), [], day.toDateString());
  }
});

test('Transit counts by exact degree: near is strong, far is nothing', () => {
  const k = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-15', birthTimeStr: '08:15', city: DELHI });
  const moon = k.planets.find((p) => p.key === 'moon')!.siderealLon;
  const sky = (lon: number) => ({ ...k, planets: k.planets.filter((p) => p.key === 'saturn').map((p) => ({ ...p, siderealLon: (lon + 360) % 360 })) });
  const hit = (d: number) => degreeTransits(k, sky(moon + d)).hits.find((h) => h.target === 'moon' && h.aspect === 1)?.effect ?? 0;
  assert.ok(hit(0.2) < hit(2) && hit(2) < 0);
  assert.equal(hit(8), 0);
});

test('A sure answer needs dasha, transit and divisional charts to agree', () => {
  assert.equal(readThreeSigns(1, 1, 1).level, 'sure');
  assert.equal(readThreeSigns(1, 0, 1).level, 'leaning');
  assert.equal(readThreeSigns(1, 1, -1).level, 'unsure');
  const p = person('1983-11-02', '21:40');
  for (let i = 0; i < 60; i++) {
    const r = p(new Date(2027, 0, 1 + i * 6));
    if (r.threeSigns.level === 'unsure') assert.equal(r.verdictTier, 'madhyam');
  }
});

test('Feedback is only a record: it never changes the result', () => {
  const store = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown; window?: unknown };
  const before = person('1990-05-15', '08:15')(new Date(2027, 3, 4));
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  g.window = { dispatchEvent: () => true };
  try {
    store.set('surya_panchang_active_family_id_v1', 'a');
    for (let i = 0; i < 30; i++) saveDayFeedback({ profileId: 'a', date: `d${i}`, answer: 'worse', told: 1, scores: { 'parashari-dasha': 90, 'kp-system': 20 } });
    assert.equal(loadDayFeedback('a').length, 30);
    const after = person('1990-05-15', '08:15')(new Date(2027, 3, 4));
    assert.equal(after.overallScore, before.overallScore);
    assert.equal(after.verdictTier, before.verdictTier);
    assert.deepEqual(after.domains.map((d) => d.tier), before.domains.map((d) => d.tier));
  } finally {
    delete g.localStorage;
    delete g.window;
  }
});

test('Birth time check uses the same dasha as the app and refuses random dates', () => {
  const [d, t] = ['1990-05-15', '08:15'];
  const k = calculateVedicKundali({ name: 'x', birthDateStr: d, birthTimeStr: t, city: DELHI });
  const birth = Date.UTC(1990, 4, 15, 2, 45);
  let same = 0;
  for (let i = 1; i <= 100; i++) {
    const at = birth + i * 131.7 * 86400000;
    const r = calculateVimshottariDasha({ birthDateStr: d, birthTimeStr: t, cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: 5.5, isDefault: false }, new Date(at));
    const l = dashaLordsAt(k.planets.find((p) => p.key === 'moon')!.siderealLon, birth, at);
    if (r.activeMahadasha.planet.key === l[0] && r.activeAntardasha.planet.key === l[1] && r.activePratyantardasha.planet.key === l[2]) same++;
  }
  assert.ok(same >= 97, String(same));

  let trusted = 0;
  for (let i = 0; i < 20; i++) {
    const q = (n: number) => ((i * 7919 + n * 104729) % 1000) / 1000;
    const events = (['job', 'marriage', 'child', 'home'] as const).map((type, j) => ({ id: String(j), type, when: `${2010 + Math.floor(q(j) * 14)}-${String(1 + Math.floor(q(j + 9) * 12)).padStart(2, '0')}` }));
    if (rateBirthTimes({ birthDateStr: '1985-03-04', birthTimeStr: `1${i % 10}:20`, city: DELHI, events })!.trust === 'good') trusted++;
  }
  assert.ok(trusted <= 5, String(trusted));
  assert.equal(rateBirthTimes({ birthDateStr: d, birthTimeStr: t, city: DELHI, events: [] }), null);
});

const chartOf = (birthDateStr: string, birthTimeStr: string) => calculateVedicKundali({ name: 'x', birthDateStr, birthTimeStr, city: DELHI });

test('Jaimini, KP and Nadi scores follow their own rules: they differ by person and move with time', () => {
  const seen: Record<string, Set<number>> = { jaimini: new Set(), 'kp-system': new Set(), 'nandi-nadi': new Set() };
  const moved: Record<string, number> = { jaimini: 0, 'kp-system': 0, 'nandi-nadi': 0 };
  for (let i = 0; i < 14; i++) {
    const p = person(`${1955 + i * 4}-0${(i % 9) + 1}-1${i % 10}`, `${String((i * 5) % 24).padStart(2, '0')}:20`);
    const [a, b] = [p(new Date(2026, 0, 10)), p(new Date(2029, 6, 21))];
    for (const id of Object.keys(seen)) {
      const x = a.shastras.find((s) => s.id === id)!.score;
      seen[id].add(x);
      if (x !== b.shastras.find((s) => s.id === id)!.score) moved[id]++;
    }
  }
  for (const id of Object.keys(seen)) {
    // केपी और जैमिनी अब तीन में से एक राय देते हैं (पक्ष, बीच, सावधानी); नाड़ी का अंक बारीक है
    const fine = id === 'nandi-nadi';
    assert.ok(seen[id].size >= (fine ? 8 : 2), `${id} gives only ${seen[id].size} values`);
    assert.ok(moved[id] >= (fine ? 8 : 2), `${id} hardly moves in three years (${moved[id]})`);
  }
});

test('KP uses its own ayanamsa', () => {
  const k = chartOf('1990-05-15', '08:15');
  const arcmin = kpShift(k) * 60;
  assert.ok(arcmin > 5 && arcmin < 6.5, String(arcmin));
  assert.ok(Math.abs(calculateKPAstrology(k).cusps[0].cuspDegree - k.lagnaLon - kpShift(k)) < 0.01);
});

test('Sign aspects and Chara dasha: aspects are mutual, sub-periods end in the sign itself', () => {
  for (let a = 0; a < 12; a++) {
    let n = 0;
    for (let b = 0; b < 12; b++) {
      assert.equal(rashiSees(a, b), rashiSees(b, a));
      if (rashiSees(a, b)) n++;
    }
    assert.equal(n, 3);
  }
  const k = chartOf('1990-05-15', '08:15');
  const first = calculateJaiminiCharaDasha(k, 1)[0];
  const at = new Date(1990, 4, 15, 8, 15).getTime() + (first.years - 0.01) * 365.2425 * 86_400_000;
  assert.deepEqual(charaDashaAt(k, new Date(at)), { main: k.lagnaRashiIndex, sub: k.lagnaRashiIndex });
});

test('Yogini dasha: starts from the birth star and repeats after 36 years', () => {
  const year = 365.2425 * 86_400_000;
  // अश्विनी = भ्रामरी, आर्द्रा = मंगला
  assert.equal(yoginiAt(0.01, 0, 0).main.en, 'Bhramari');
  assert.equal(yoginiAt(67, 0, 0).main.en, 'Mangala');
  assert.deepEqual(yoginiAt(100, 0, 10 * year), yoginiAt(100, 0, 46 * year));
  assert.equal(yoginiAt(0.0001, 0, 0.01 * year).sub.en, 'Bhramari');
});

test('Birth time in doubt: fine parts count less and nothing is called sure if the Lagna may change', () => {
  const k = chartOf('1990-05-15', '08:15');
  assert.deepEqual(timeEffect(k, undefined).weights, {});
  assert.equal(timeEffect(k, 'exact').noteHi, null);
  assert.ok(timeEffect(k, 'near').weights['kp-system'] < 1);
  const rough = timeEffect(k, 'rough');
  assert.ok(rough.lagnaMayChange && rough.noteHi && rough.weights.jaimini < 1);
  assert.equal(readThreeSigns(1, 1, 1).level, 'sure');
  assert.equal(readThreeSigns(1, 1, 1, { timeUnsure: true }).level, 'leaning');
  assert.equal(readThreeSigns(1, 1, 1, { yogini: { vote: -1, hi: 'क', en: 'a' } }).level, 'leaning');
  assert.equal(readThreeSigns(1, 1, 1, { yogini: { vote: 1, hi: 'क', en: 'a' } }).level, 'sure');
});

test('Palm score comes from what the lines mean, not from how dark they are', () => {
  const good = { lifeLine: 'deep-long', headLine: 'straight', heartLine: 'curved-up', fateLine: 'clear-saturn', signs: [] } as const;
  const weak = { lifeLine: 'chained', headLine: 'short-sharp', heartLine: 'straight-deep', fateLine: 'broken-shift', signs: ['island'] } as const;
  assert.ok(palmMeaning(good as never, [{ strength: 60 }]) > palmMeaning(weak as never, [{ strength: 95 }]) + 15);
});
