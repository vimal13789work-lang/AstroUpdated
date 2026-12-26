/** मुहूर्त का क्रम और चन्द्र-तारा का बल: मुहूर्त चिन्तामणि 4.1-4, 4.12-13 और नारद का श्लोक */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { computeLiveWindowCountdown } from '../src/lib/dailyTimingIntelligence';
import { cleanPart } from '../src/lib/timeWindows';
import { isHidden } from '../src/data/unverifiedFeatures';
import { lagnaPurity } from '../src/lib/muhuratShuddhi';
import { TITHI_WORKS, nakshatraGroup } from '../src/lib/limbWorks';
import { barredForReport } from '../src/lib/panchangReportExporter';
import { YOGA_DEITIES, type TimeWindow, VARA_DOSHA_TO, VISHA_GHATI, varaDoshaPart, calculateVedicPanchang, inspectMomentOfDay } from '../src/lib/vedicPanchang';
import { balaOrder, compareInOrder, moonStrength, skyAt, taraStrength, tithiStrength } from '../src/lib/muhuratRules';
import { findMultiPersonMuhurats } from '../src/lib/multiPersonMuhurat';
import { planBestUpcomingMuhurats } from '../src/lib/muhuratPlanner';
import { calculateVedicKundali } from '../src/lib/vedicKundali';

const city = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const NAK = 360 / 27;
/** चन्द्र जन्म राशि (मेष) से `house` में, बाकी सब ग्रह `others` में */
const sky = (house: number, shukla: boolean, others: number, mercury = others) => {
  const r = others - 1;
  return { shukla, rashi: { sun: r, moon: house - 1, mars: r, mercury: mercury - 1, jupiter: r, venus: r, saturn: r, rahu: r, ketu: r } };
};

test('Moon: six houses always good; 2, 5, 9 only in the waxing half and unobstructed', () => {
  for (const h of [1, 3, 6, 7, 10, 11]) assert.equal(moonStrength(0, sky(h, false, 12)).quality, 'shubh');
  for (const h of [4, 8, 12]) assert.equal(moonStrength(0, sky(h, true, 1)).quality, 'sanyam');
  for (const [h, facing] of [[2, 6], [5, 8], [9, 4]]) {
    assert.equal(moonStrength(0, sky(h, true, 12)).quality, 'shubh');
    assert.equal(moonStrength(0, sky(h, false, 12)).quality, 'madhyam');
    assert.equal(moonStrength(0, sky(h, true, facing)).quality, 'madhyam');
    assert.equal(moonStrength(0, sky(h, true, 12, facing)).quality, 'shubh', 'Mercury does not obstruct');
  }
});

test('Tara: 3, 5, 7 barred in cycle 1, one quarter in cycle 2, free in cycle 3', () => {
  const at = (count: number, quarter: number) => taraStrength(0, (count - 1 + (quarter - 0.5) / 4) * NAK).quality;
  for (const [t, bad] of [[3, 1], [5, 4], [7, 3]])
    for (const q of [1, 2, 3, 4]) {
      assert.equal(at(t, q), 'sanyam');
      assert.equal(at(t + 9, q), q === bad ? 'sanyam' : 'madhyam');
      assert.equal(at(t + 18, q), 'madhyam');
    }
  for (const t of [2, 4, 6, 8, 9]) assert.equal(at(t, 1), 'shubh');
});

test('Moon leads in the waxing half, star in the waning half; tithi thirds', () => {
  assert.deepEqual(balaOrder(true, 'shubh', 'sanyam'), [2, 0]);
  assert.deepEqual(balaOrder(false, 'shubh', 'sanyam'), [0, 2]);
  assert.deepEqual([1, 6, 15, 16, 21, 30].map(tithiStrength), [0, 1, 2, 2, 1, 0]);
  assert.ok(compareInOrder([1, 0, 0], [0, 1, 2]) < 0, 'earlier limb outweighs all later ones');
});

test('Finder lists fully aligned days first, then better lagna', () => {
  const list = findMultiPersonMuhurats({
    startDate: new Date(2026, 11, 26), city, category: 'vahan-sampatti', horizonDays: 300,
    participants: [{ id: 'a', name: 'A', janmaNakshatraIndex: 3, janmaRashiIndex: 1 }],
  });
  assert.ok(list.length > 10);
  const key = list.map((r) => Number(r.allAligned) * 2 + r.entry.rank[0]);
  assert.deepEqual(key, [...key].sort((a, b) => b - a));
});

test('Planner: daylight only except puja, at most two windows a day, suited days first', () => {
  const kundali = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-15', birthTimeStr: '10:30', city });
  for (const category of ['vyapar', 'yatra', 'vidya', 'medical', 'puja'] as const) {
    const list = planBestUpcomingMuhurats({ startDate: new Date(2026, 11, 26), city, kundali, category });
    assert.ok(list.length > 0, category);
    const fits = list.map((o) => Number(o.dayFits));
    assert.deepEqual(fits, [...fits].sort((a, b) => b - a));
    for (const o of list) {
      assert.ok(list.filter((x) => x.dateKey === o.dateKey).length <= 2);
      if (category !== 'puja') assert.ok(o.startMinutes > 6 * 60 && o.endMinutes < 18 * 60, o.id);
    }
  }
});

const ALL_KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const;
/** सब ग्रह `base` भाव में, ऊपर से `put` */
const houses = (base: number, put: Partial<Record<(typeof ALL_KEYS)[number], number>> = {}) =>
  ({ ...Object.fromEntries(ALL_KEYS.map((k) => [k, base])), ...put }) as Record<(typeof ALL_KEYS)[number], number>;

test('Lagna for travel: not Aquarius or Pisces, not the 8th sign from birth, its lord not in 6, 7, 8, 12', () => {
  const natal = { rashi: 0, lagna: 1 };
  assert.equal(lagnaPurity('yatra', 10, houses(3), 0, natal), null);
  assert.equal(lagnaPurity('yatra', 11, houses(3), 0, natal), null);
  assert.equal(lagnaPurity('yatra', 2, houses(3), 10, natal), null, 'Aquarius navamsa');
  assert.equal(lagnaPurity('yatra', 7, houses(3), 0, natal), null, '8th from Moon sign');
  assert.equal(lagnaPurity('yatra', 8, houses(3), 0, natal), null, '8th from birth Lagna');
  for (const h of [6, 7, 8, 12]) assert.equal(lagnaPurity('yatra', 2, houses(3, { mercury: h }), 0, natal), null);
  assert.equal(lagnaPurity('yatra', 2, houses(3, { moon: 1 }), 0, natal), null);
  assert.equal(lagnaPurity('yatra', 2, houses(3), 0, natal), 1);
  assert.equal(lagnaPurity('yatra', 2, houses(3, { jupiter: 1 }), 0, natal), 2);
});

test('Lagna for study, medicine and puja', () => {
  assert.equal(lagnaPurity('vidya', 0, houses(3, { venus: 8 })), null);
  assert.equal(lagnaPurity('vidya', 0, houses(3)), 1);
  assert.equal(lagnaPurity('vidya', 0, houses(3, { jupiter: 5 })), 2);
  for (const h of [7, 8, 12]) assert.equal(lagnaPurity('medical', 0, houses(3, { jupiter: h })), null);
  assert.equal(lagnaPurity('medical', 0, houses(3)), 1);
  assert.equal(lagnaPurity('puja', 0, houses(3, { jupiter: 1 })), 2);
});

test('Choghadiya has no verse: empty everywhere, kept only for the popup', () => {
  const p = calculateVedicPanchang(new Date(2026, 11, 26), city);
  assert.ok(isHidden('choghadiya') && isHidden('instant-advisor'));
  assert.equal(p.dayChoghadiya.length + p.nightChoghadiya.length, 0);
  assert.equal(p.unverifiedChoghadiya.day.length + p.unverifiedChoghadiya.night.length, 16);
  for (let m = 0; m < 1440; m += 30) assert.ok(!/चौघड़िया/.test(JSON.stringify(inspectMomentOfDay(p, m))));
  const kundali = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-15', birthTimeStr: '10:30', city });
  for (const category of ['vyapar', 'yatra', 'vidya', 'medical', 'puja'] as const) {
    const list = planBestUpcomingMuhurats({ startDate: new Date(2026, 11, 26), city, kundali, category });
    for (const o of list) {
      assert.ok(!/चौघड़िया/.test(JSON.stringify(o)));
      assert.ok(o.lagnaPure || o.windowNameHi === 'अभिजित मुहूर्त');
      if (o.plain!.tone === 'good') assert.ok(o.lagnaPure && o.dayFits);
    }
  }
});

test('Visha ghati: Kashyapa’s 27 numbers, scaled to the real length of the star, and avoided in every muhurta', () => {
  assert.equal(VISHA_GHATI.length, 27);
  assert.deepEqual([0, 3, 8, 18, 26].map((i) => VISHA_GHATI[i]), [50, 40, 32, 56, 30]);
  const kundali = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-15', birthTimeStr: '10:30', city });
  let seen = 0;
  for (let d = 0; d < 28; d++) {
    const p = calculateVedicPanchang(new Date(2026, 11, 26 + d), city);
    const list = p.ashubhKaals.filter((k) => k.id.startsWith('visha-ghati'));
    seen += list.length;
    assert.ok(!p.shubhMuhurats.some((w) => w.id === 'amrit-kaal'));
    for (const k of list) {
      assert.ok(k.endMinutes - k.startMinutes > 75 && k.endMinutes - k.startMinutes < 115, `${d}: ${k.endMinutes - k.startMinutes}`);
      // शुरू के पल चन्द्र नक्षत्र के उतने ही हिस्से पर हो (चन्द्र की चाल थोड़ी बदलती है)
      const at = skyAt(p, k.startMinutes).moonLon / NAK;
      assert.ok(Math.abs((at % 1) * 60 - VISHA_GHATI[Math.floor(at)]) < 1.5, `${d}: ${at}`);
    }
  }
  assert.ok(seen >= 26, String(seen));
  for (const o of planBestUpcomingMuhurats({ startDate: new Date(2026, 11, 26), city, kundali, category: 'vidya' })) {
    const p = calculateVedicPanchang(o.date, city);
    assert.ok(!p.ashubhKaals.some((k) => k.quality === 'ashubh' && o.startMinutes < k.endMinutes && o.endMinutes > k.startMinutes), o.id);
  }
});

test('A good time inside a barred time is never called the next good muhurta', () => {
  for (let d = 0; d < 20; d++) {
    const p = calculateVedicPanchang(new Date(2026, 11, 20 + d), city);
    for (let m = 0; m < 1440; m += 120) {
      const w = computeLiveWindowCountdown(p, m).nextShubhWindow;
      if (w) assert.ok(!p.ashubhKaals.some((k) => k.quality === 'ashubh' && k.startMinutes < w.endMinutes && k.endMinutes > w.startMinutes));
    }
  }
});

test('Weekday faults: Sunday kulika 14, kalavela 8, kantaka 6 of 16; Yamaghanta always inside Yamaganda', () => {
  const [kulika, kalavela, kantaka] = VARA_DOSHA_TO.map(([, , to]) => [0, 1, 2, 3, 4, 5, 6].map((w) => varaDoshaPart(w, to)));
  assert.deepEqual(kulika, [14, 12, 10, 8, 6, 4, 2]);
  assert.deepEqual(kalavela, [8, 6, 4, 2, 14, 12, 10]);
  assert.deepEqual(kantaka, [6, 4, 2, 14, 12, 10, 8]);
  for (let d = 0; d < 7; d++) {
    const p = calculateVedicPanchang(new Date(2026, 11, 27 + d), city);
    const part = varaDoshaPart(p.weekdayIndex, 4);
    const day = p.sunsetMinutes - p.sunriseMinutes;
    const yama = p.ashubhKaals.find((k) => k.id === 'yamaganda')!;
    assert.ok(p.sunriseMinutes + ((part - 1) / 16) * day >= yama.startMinutes - 1 && p.sunriseMinutes + (part / 16) * day <= yama.endMinutes + 1);
    for (const id of ['kulika', 'kalavela', 'kantaka', 'ardhayama']) assert.ok(p.ashubhKaals.some((k) => k.id === id), id);
  }
});

test('cleanPart keeps the longest free piece', () => {
  const w = (a: number, b: number) => ({ startMinutes: a, endMinutes: b }) as TimeWindow;
  assert.deepEqual(cleanPart(w(700, 750), [w(690, 715)]), w(715, 750));
  assert.equal(cleanPart(w(700, 750), [w(690, 730)]), null);
  assert.deepEqual(cleanPart(w(700, 750), []), w(700, 750));
});

test('Star groups are the seven of Muhurta Chintamani 2.2-8 and every limb has its work', () => {
  const count = new Map<string, number>();
  for (let i = 0; i < 27; i++) count.set(nakshatraGroup(i), (count.get(nakshatraGroup(i)) ?? 0) + 1);
  assert.deepEqual(Object.fromEntries(count), { kshipra: 3, ugra: 5, mishra: 2, dhruva: 4, mridu: 4, tikshna: 4, chara: 5 });
  assert.equal(TITHI_WORKS.length, 15);
  assert.equal(YOGA_DEITIES.length, 27);
  for (let d = 0; d < 60; d++) for (const l of calculateVedicPanchang(new Date(2026, 11, 1 + d), city).limbs) assert.ok(l.guidanceHi && l.deityHi, `${l.key} ${l.nameHi}`);
});

test('The daily report never drops Rahu Kaal or Bhadra', () => {
  for (let d = 0; d < 60; d++) {
    const p = calculateVedicPanchang(new Date(2026, 11, 1 + d), city);
    const shown = barredForReport(p.ashubhKaals).map((w) => w.id);
    assert.ok(shown.length <= 10 && shown.includes('rahu-kaal'));
    for (const w of p.ashubhKaals) if (w.id.startsWith('bhadra')) assert.ok(shown.includes(w.id));
  }
});
