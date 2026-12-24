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
import { getUpcomingVedicFestivals } from '../src/lib/vedicFestivals';
import { evaluateGrahanCatalog, scanVakriRetrogradeWindows } from '../src/lib/grahanAndVakri';
import { romanName } from '../src/lib/romanName';
import { chineseNewYear } from '../src/lib/bhavishyaVidyaEngine';
import { getLalKitabVarshaphalHouse } from '../src/lib/lalKitabDeepEngine';
import { deriveBirthPakshi, pakshiActivityAt } from '../src/lib/panchapakshi';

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

test('Festivals fall on the published dates', () => {
  // छपे पंचांगों की तारीखें (दिल्ली)
  const known: Record<number, Record<string, string>> = {
    2025: {
      'मकर संक्रांति': '1-14', 'बसंत पंचमी': '2-2', महाशिवरात्रि: '2-26', 'होली (': '3-14', 'राम नवमी': '4-6',
      'अक्षय तृतीया': '4-30', रक्षाबंधन: '8-9', 'गणेश चतुर्थी (': '8-27', विजयदशमी: '10-2', 'करवा चौथ': '10-10',
      धनतेरस: '10-18', 'दीपावली (महालक्ष्मी': '10-20', 'भाई दूज': '10-23',
    },
    2026: {
      'मकर संक्रांति': '1-14', महाशिवरात्रि: '2-15', 'होली (': '3-4', 'चैत्र नवरात्रि': '3-19', 'राम नवमी': '3-26',
      'अक्षय तृतीया': '4-19', 'वट सावित्री': '5-16', 'गंगा दशहरा': '5-25', 'पद्मिनी एकादशी': '5-26', 'परमा एकादशी': '6-11',
      'निर्जला एकादशी': '6-25', 'गुरु पूर्णिमा': '7-29', रक्षाबंधन: '8-28', 'श्रीकृष्ण जन्माष्टमी': '9-4',
      'गणेश चतुर्थी (': '9-14', 'शारदीय नवरात्रि': '10-11', विजयदशमी: '10-20', 'शरद पूर्णिमा': '10-25', 'करवा चौथ': '10-29',
      धनतेरस: '11-6', 'दीपावली (महालक्ष्मी': '11-8', गोवर्धन: '11-10', 'भाई दूज': '11-11',
    },
    2027: {
      'मकर संक्रांति': '1-15', 'बसंत पंचमी': '2-11', महाशिवरात्रि: '3-6', 'राम नवमी': '4-15', 'अक्षय तृतीया': '5-9',
      नृसिंह: '5-18', रक्षाबंधन: '8-17', 'गणेश चतुर्थी (': '9-4', 'ऋषि पंचमी': '9-5', 'शारदीय नवरात्रि': '9-30',
      विजयदशमी: '10-9', 'करवा चौथ': '10-18', धनतेरस: '10-27', 'दीपावली (महालक्ष्मी': '10-29', 'काल भैरव जयंती': '11-20',
    },
  };
  for (const [year, list] of Object.entries(known)) {
    const events = getUpcomingVedicFestivals(new Date(Number(year), 0, 1), DELHI, 365);
    for (const [name, date] of Object.entries(list)) {
      const e = events.find((x) => x.titleHi.includes(name));
      assert.ok(e, `${name} ${year} नहीं मिला`);
      assert.equal(`${e.date.getMonth() + 1}-${e.date.getDate()}`, date, `${name} ${year}`);
    }
    assert.equal(new Set(events.map((e) => e.id)).size, events.length, 'हर पर्व की id अलग');
  }
});

test('A festival keeps its date whichever day the list starts on', () => {
  for (let i = 0; i < 12; i++) {
    const events = getUpcomingVedicFestivals(new Date(2026, 10, 1 + (i % 8)), DELHI, 10 + i);
    const d = events.find((e) => e.titleHi.includes('दीपावली ('));
    if (d) assert.equal(d.date.getDate(), 8);
  }
});

test('Eclipses, retrograde dates and Chinese new year match the almanac', () => {
  const k = CHARTS[0];
  const list = evaluateGrahanCatalog(new Date(2025, 0, 1), DELHI, k);
  const sept = list.find((g) => g.id === 'cg-2025-09-07')!;
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  assert.ok(Math.abs(min(sept.sparshLocalStr) - (21 * 60 + 57)) <= 2, sept.sparshLocalStr);
  assert.ok(Math.abs(min(sept.mokshaLocalStr) - 86) <= 2, sept.mokshaLocalStr);
  assert.ok(list.some((g) => g.id === 'sg-2027-08-02' && g.sutakApplicable));
  assert.ok(list.some((g) => g.id === 'cg-2027-08-17' && !g.sutakApplicable));

  const w = scanVakriRetrogradeWindows(new Date(2026, 0, 1), DELHI, k);
  const sat = w.find((x) => x.planetKey === 'saturn')!;
  assert.ok(Math.abs(sat.startDate.getTime() - Date.UTC(2026, 6, 26, 19)) < 1.5 * 86400000);
  assert.ok(Math.abs(sat.endDate.getTime() - Date.UTC(2026, 11, 10, 23)) < 1.5 * 86400000);

  for (const [y, d] of Object.entries({ 1966: '1-21', 1985: '2-20', 2015: '2-19', 2023: '1-22', 2024: '2-10', 2025: '1-29', 2026: '2-17', 2034: '2-19' })) {
    const n = chineseNewYear(Number(y));
    assert.equal(`${n.month}-${n.day}`, d, y);
  }
});

test('Lal Kitab year table and Panch Pakshi table follow the books', () => {
  const row = (age: number) => Array.from({ length: 12 }, (_, i) => getLalKitabVarshaphalHouse(i + 1, age)).join(' ');
  assert.equal(row(1), '1 9 10 3 5 2 11 7 6 12 4 8');
  assert.equal(row(21), '12 2 8 5 10 3 9 4 1 11 7 6');
  assert.equal(row(61), '1 11 10 6 12 2 4 7 8 9 5 3');
  assert.equal(row(120), '6 8 7 12 2 3 5 4 11 1 9 10');
  for (let b = 0; b < 10; b++) {
    for (let h = 1; h <= 12; h++) {
      assert.equal(new Set(Array.from({ length: 12 }, (_, i) => getLalKitabVarshaphalHouse(h, b * 12 + i + 1))).size, 12);
    }
  }
  assert.equal(deriveBirthPakshi(5, true), 'owl'); // आर्द्रा
  assert.equal(deriveBirthPakshi(11, true), 'crow'); // उत्तरा फाल्गुनी
  assert.equal(deriveBirthPakshi(17, false), 'owl'); // ज्येष्ठा, कृष्ण पक्ष
  // शुक्ल रविवार का पहला दिन-याम: गिद्ध भोजन, उल्लू गमन, कौआ शासन, मुर्गा निद्रा, मोर मरण
  assert.deepEqual([0, 1, 2, 3, 4].map((b) => pakshiActivityAt(true, 'day', 0, b, 0)), ['eat', 'walk', 'rule', 'sleep', 'die']);
});

test('A name has one number whether written in Hindi or English', () => {
  const pairs: [string, string][] = [
    ['विमल', 'vimal'], ['सपना', 'sapna'], ['कृष्ण', 'krishna'], ['अनिल कुमार', 'anil kumar'], ['संजय', 'sanjay'], ['प्रिया', 'priya'],
    ['राहुल', 'rahul'], ['सुनीता', 'sunita'], ['Vimal', 'Vimal'], ['ज्ञानेश', 'gyanesh'], ['अंकित', 'ankit'], ['नमन', 'naman'],
  ];
  for (const [hi, en] of pairs) assert.equal(romanName(hi), en);
});
