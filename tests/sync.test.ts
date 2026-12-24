/**
 * एक चीज़, एक जवाब: ये जाँचें हर बिल्ड से पहले चलती हैं (package.json का "build")।
 * कोई बदलाव दो जगह अलग नतीजे दिखाने लगे या गणना बिगड़े, तो बिल्ड रुक जाता है और साइट पर नहीं जाता।
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateVedicKundali, type KundaliData } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateFullShadbala } from '../src/lib/advancedParashariEngine';
import { calculateChartShadbala, calculateKundaliGrahaPowerReport } from '../src/lib/grahaPowerAndDominance';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { calculateAshtakootaMilan } from '../src/lib/ashtakootaMilan';
import { calculateNakshatraQuickMilan, type QuickMatchInput } from '../src/lib/nakshatraQuickMilan';
import { computeDailyLuckyAlignment, computeTarabalaAndChandrabala } from '../src/lib/dailyTimingIntelligence';
import { computeDailyRashifal } from '../src/lib/dailyRashifal';
import { calculatePersonalCycle, dayNumberAndColor } from '../src/lib/bhavishyaVidyaEngine';
import { daySkyKundali } from '../src/lib/daySky';
import { NATURAL_ENEMIES, NATURAL_FRIENDS } from '../src/lib/grahaMaitri';
import { evaluateAllShastrasForTimeSpan, todaySpan } from '../src/lib/allShastraTimeSpanEngine';
import { EASY_PRASHNA_TOPICS, calculatePrashnaKundali } from '../src/lib/varshaphalAndPrashna';
import { plainDayScore } from '../src/lib/plainReading';
import { easyMuhuratMeaning } from '../src/lib/easyMuhurat';

const city = (id: string) => INDIAN_CITIES.find((c) => c.id === id)!;
const DELHI = city('delhi');
const chart = (birthDateStr: string, birthTimeStr: string, c = DELHI): KundaliData =>
  calculateVedicKundali({ name: 'जाँच', birthDateStr, birthTimeStr, city: c });
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const CHARTS = [
  chart('1990-05-15', '08:15'),
  chart('1983-11-02', '21:40'),
  chart('2004-02-29', '00:20'),
  chart('1972-08-09', '14:00'),
  chart('1961-01-30', '05:05'),
  chart('1998-12-21', '23:55'),
];

test('Planets and lagna match Swiss Ephemeris (Lahiri) within 0.01 degree', () => {
  // [सूर्य, चन्द्र, मंगल, बुध, गुरु, शुक्र, शनि], लग्न — pyswisseph 2.10.03
  const REF: [string, string, string, number[], number][] = [
    ['1990-05-15', '08:15', 'delhi', [30.299, 268.691, 324.322, 14.339, 75.743, 348.653, 271.53], 70.562],
    ['1983-11-02', '21:40', 'mumbai', [196.037, 166.363, 146.984, 197.912, 229.121, 149.513, 193.902], 71.265],
    ['2004-02-29', '00:20', 'chennai', [315.61, 52.558, 22.286, 311.929, 140.629, 359.388, 72.432], 223.349],
    ['2026-12-24', '14:00', 'varanasi', [248.294, 72.483, 134.45, 243.544, 122.579, 201.85, 343.858], 19.331],
  ];
  const keys = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  for (const [d, t, c, lons, lagna] of REF) {
    const k = chart(d, t, city(c));
    keys.forEach((key, i) => {
      const lon = k.planets.find((p) => p.key === key)!.siderealLon;
      assert.ok(gap(lon, lons[i]) < 0.01, `${d} ${key}: ${lon} vs ${lons[i]}`);
    });
    assert.ok(gap(k.lagnaLon, lagna) < 0.01, `${d} lagna ${k.lagnaLon} vs ${lagna}`);
  }
});

test('Panchang and transit chart see the same Moon every day', () => {
  for (let i = 0; i < 90; i++) {
    const date = new Date(2026, 11, 1 + i, 12);
    const panchangMoon = calculateVedicPanchang(date, DELHI).moonLongitude;
    const skyMoon = daySkyKundali(date, DELHI).planets.find((p) => p.key === 'moon')!.siderealLon;
    assert.ok(gap(panchangMoon, skyMoon) < 0.01, `${date.toDateString()}: ${panchangMoon} vs ${skyMoon}`);
  }
});

test('Tarabala is the same in the rashifal and the daily timing panel', () => {
  for (const k of CHARTS) {
    const moon = k.planets.find((p) => p.key === 'moon')!;
    for (let i = 0; i < 27; i++) {
      const panchang = calculateVedicPanchang(new Date(2026, 11, 1 + i, 12), DELHI);
      const a = computeDailyRashifal(panchang, moon.rashiIndex, moon.nakshatraIndex);
      const b = computeTarabalaAndChandrabala(k, panchang);
      assert.equal(a.tarabala!.taraNumber, b.tarabala.taraIndex);
      assert.equal(a.tarabala!.quality === 'shubh', b.tarabala.isAuspicious);
    }
  }
});

test('Strongest and weakest planet are the same everywhere', () => {
  for (const k of CHARTS) {
    const full = calculateFullShadbala(k);
    const compare = calculateChartShadbala(k);
    const power = calculateKundaliGrahaPowerReport(k);
    for (const r of [compare.strongestPlanet.key, power.strongestPlanet.planet.key]) assert.equal(r, full.strongestPlanet.key);
    for (const r of [compare.weakestPlanet.key, power.weakestPlanet.planet.key]) assert.equal(r, full.weakestPlanet.key);
    for (const row of compare.rows) assert.equal(row.totalRupas, full.planets[row.key].totalRupas);
  }
});

test('Birth at midnight or exactly on the hour is not silently moved', () => {
  const rupas = (t: string) => Object.values(calculateFullShadbala(chart('1990-05-15', t)).planets).map((p) => p.totalRupas);
  const near = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
  assert.ok(near(rupas('14:00'), rupas('14:01')) < 0.1);
  assert.ok(near(rupas('00:10'), rupas('00:11')) < 0.1);
  assert.ok(near(rupas('00:10'), rupas('08:10')) > 0.3);
});

test('There is one planetary friendship table', () => {
  const lib = join(import.meta.dirname, '../src/lib');
  const own = readdirSync(lib).filter(
    (f) => f !== 'grahaMaitri.ts' && /const [A-Z_]*(FRIENDS|ENEMIES): *Record</.test(readFileSync(join(lib, f), 'utf8')),
  );
  assert.deepEqual(own, []);
  for (const [a, list] of Object.entries(NATURAL_FRIENDS)) {
    for (const b of list) assert.ok(!NATURAL_ENEMIES[a as keyof typeof NATURAL_ENEMIES].includes(b), `${a}-${b} is both`);
  }
});

test('Quick matching gives the same guna total as full matching', () => {
  const input = (k: KundaliData): QuickMatchInput => {
    const m = k.planets.find((p) => p.key === 'moon')!;
    return { nakshatraIndex: m.nakshatraIndex, pada: m.nakshatraPada as QuickMatchInput['pada'], degreeInRashi: m.degreeInRashi };
  };
  for (const a of CHARTS) {
    for (const b of CHARTS) {
      assert.equal(calculateNakshatraQuickMilan(input(a), input(b)).totalObtained, calculateAshtakootaMilan(a, b).totalObtained);
    }
  }
});

test('Number and colour of the day are the same on every page', () => {
  for (const k of CHARTS) {
    for (let i = 0; i < 9; i++) {
      const date = new Date(2026, 11, 20 + i, 12);
      const day = dayNumberAndColor(k.birthDateStr, date);
      const lucky = computeDailyLuckyAlignment(calculateVedicPanchang(date, DELHI), k);
      assert.equal(day.number, calculatePersonalCycle(k.birthDateStr, date).personalDay);
      assert.equal(lucky.number, day.number);
      assert.equal(lucky.colorHi, day.color.name[0]);
    }
  }
});

test('Best and weakest time agree with the overall score', () => {
  for (const k of CHARTS.slice(0, 3)) {
    const { start, end } = todaySpan(new Date(2026, 11, 24, 12));
    const r = evaluateAllShastrasForTimeSpan({
      startDateTime: start,
      endDateTime: end,
      kundali: k,
      ashtakavargaReport: calculateAshtakavarga(k),
      profile: { name: k.name, birthDateStr: k.birthDateStr, birthTimeStr: k.birthTimeStr },
      birthCity: DELHI,
      currentCity: DELHI,
      languageMode: 'hi',
    });
    assert.ok(r.peakWindow.score >= r.overallScore && r.cautionWindow.score <= r.overallScore);
    // एडवांस का स्कोरकार्ड और सिंपल मोड एक ही सुर में बोलें
    const area = (id: string) => r.domains.find((d) => d.id === id)!.score;
    const card = plainDayScore({
      overall: r.overallScore,
      parts: [
        { id: 'manobal', score: area('spiritual') },
        { id: 'karmabal', score: area('career') },
        { id: 'arthabal', score: area('wealth') },
        { id: 'arogyabal', score: area('health') },
      ],
    });
    assert.equal(card.tone === 'good', r.easy.hi.verdict.includes('समय अच्छा है'));
  }
});

test('Each prashna topic has its own answer', () => {
  for (let h = 0; h < 48; h += 3) {
    const moment = new Date(Date.UTC(2026, 11, 24, h));
    const said = EASY_PRASHNA_TOPICS.map((t) => {
      const plain = calculatePrashnaKundali({ topicId: t.id, city: DELHI, moment }).plain!;
      return `${plain.meaningHi} ${plain.actionHi}`;
    });
    assert.equal(new Set(said).size, EASY_PRASHNA_TOPICS.length);
  }
});

test('Every muhurat shown has a meaning', () => {
  for (let i = 0; i < 60; i++) {
    const p = calculateVedicPanchang(new Date(2026, 11, 1 + i, 12), DELHI);
    for (const w of p.ashubhKaals) assert.ok(easyMuhuratMeaning(w.id, w.quality), w.id);
    for (const w of p.shubhMuhurats) {
      if (['brahma', 'pratah-sandhya', 'nishita'].includes(w.id)) continue;
      assert.ok(easyMuhuratMeaning(w.id, w.quality), w.id);
    }
  }
});
