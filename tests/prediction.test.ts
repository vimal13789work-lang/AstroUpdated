/** भविष्यवाणी के नियम: आधे घंटे की जाँच, सही अंश, तीनों की सहमति, जवाबों से सीखना, जन्म समय की परख */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { evaluateAllShastrasForTimeSpan, todaySpan } from '../src/lib/allShastraTimeSpanEngine';
import { degreeTransits } from '../src/lib/gocharDegree';
import { readThreeSigns } from '../src/lib/threeSigns';
import { learnedMultipliers, type DayFeedback } from '../src/lib/dayFeedback';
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
  const people = [['1990-05-15', '08:15'], ['1983-11-02', '21:40'], ['1972-08-09', '14:00'], ['2001-03-19', '03:30'], ['1966-01-08', '18:05'], ['1995-07-23', '11:50']].map(([d, t]) => person(d, t));
  const tiers: Record<string, number> = {};
  for (const p of people) for (let i = 0; i < 40; i++) {
    const t = p(new Date(2027, 0, 1 + i * 9)).verdictTier;
    tiers[t] = (tiers[t] ?? 0) + 1;
  }
  const good = (tiers['ati-uttam'] ?? 0) + (tiers.uttam ?? 0);
  assert.ok(good > 24 && good < 168, JSON.stringify(tiers));
  assert.ok((tiers.savdhan ?? 0) > 12, JSON.stringify(tiers));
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

test('Weights move only after enough answers, slowly, and towards the shastra that was right', () => {
  const day = (i: number, answer: DayFeedback['answer']): DayFeedback => ({
    id: String(i), profileId: 'a', date: `2026-01-${i + 1}`, answer, told: 1, scores: { right: answer === 'yes' ? 80 : 30, wrong: answer === 'yes' ? 30 : 80, flat: 60 },
  });
  const list = Array.from({ length: 24 }, (_, i) => day(i, i % 2 ? 'yes' : 'worse'));
  assert.deepEqual(learnedMultipliers(list.slice(0, 6)), {});
  const early = learnedMultipliers(list.slice(0, 8));
  const late = learnedMultipliers(list);
  assert.ok(late.right > early.right && early.right > 1);
  assert.ok(late.wrong < 1 && late.wrong >= 0.5 && late.right <= 1.75);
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
