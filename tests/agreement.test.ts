/** एक सवाल का एक ही जवाब: जो बात कई इंजन और पन्ने बताते हैं, वह हर जगह एक हो */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BHAKTI_IDS } from '../src/data/bhaktiIds';
import { BHAKTI_ENTRIES } from '../src/data/bhaktiLibrary';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { computeTarabala } from '../src/lib/dailyRashifal';
import { computeTarabalaAndChandrabala } from '../src/lib/dailyTimingIntelligence';
import { build12MonthOpportunityRoadmap, buildDailyMorningBriefAndWeekdayPlan } from '../src/lib/engagementInsightsEngine';
import { timeEffect } from '../src/lib/birthTimeTrust';
import { buildCombinedVerdict } from '../src/lib/combinedVerdict';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { calculateKPAstrology } from '../src/lib/kpAstrologyEngine';
import { dayBala, daySky, natalMoonOf } from '../src/lib/muhuratRules';
import { gocharIsGood, readDasha, readGochar } from '../src/lib/timeReading';
import { calculateVargaCheck } from './probes/varga';
import { calculateKundaliDoshas, calculateVedicKundali, type PlanetKey } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { getUpcomingVedicFestivals, warmFestivals } from '../src/lib/vedicFestivals';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { computeUpcomingVratParanaList } from '../src/lib/vratParanaCalculator';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const LONDON = INDIAN_CITIES.find((c) => c.id === 'london')!;
const born = (i: number) => {
  const birthDateStr = `${1950 + ((i * 7) % 60)}-${String(((i * 5) % 12) + 1).padStart(2, '0')}-${String(((i * 11) % 28) + 1).padStart(2, '0')}`;
  const birthTimeStr = `${String((i * 7) % 24).padStart(2, '0')}:${String((i * 17) % 60).padStart(2, '0')}`;
  const city = i % 4 === 3 ? LONDON : DELHI;
  const kundali = calculateVedicKundali({ name: 'P', birthDateStr, birthTimeStr, city });
  return { kundali, city, birthDateStr, birthTimeStr };
};
const PEOPLE = Array.from({ length: 12 }, (_, i) => born(i));
const DAYS = Array.from({ length: 15 }, (_, i) => new Date(2026, 11, 1 + i * 2, 12));

test('Tara and moon strength of a day are the same in every engine', () => {
  for (const { kundali } of PEOPLE) {
    const natal = natalMoonOf(kundali.planets.find((p) => p.key === 'moon')!.siderealLon);
    for (const day of DAYS) {
      const panchang = calculateVedicPanchang(day, DELHI);
      const rule = dayBala(natal, daySky(panchang));
      const card = computeTarabalaAndChandrabala(kundali, panchang);
      assert.equal(card.tarabala.taraIndex, rule.tara.number);
      assert.equal(card.chandrabala.houseFromMoon, rule.moon.house);
      assert.equal(card.chandrabala.isFavorable, rule.moon.quality === 'shubh');
      const rashifal = computeTarabala(natal.nakshatraIndex, daySky(panchang).moonLon)!;
      assert.equal(rashifal.taraNumber, rule.tara.number);
      assert.equal(rashifal.quality, rule.tara.quality);
    }
  }
});

test('Moon sign and star of a birth agree between the chart, KP and the dasha', () => {
  for (const { kundali, birthDateStr, birthTimeStr, city } of PEOPLE) {
    const moon = kundali.planets.find((p) => p.key === 'moon')!;
    const natal = natalMoonOf(moon.siderealLon);
    assert.equal(natal.rashiIndex, moon.rashiIndex);
    assert.equal(natal.nakshatraIndex, moon.nakshatraIndex);
    // विंशोत्तरी की पहली दशा जन्म नक्षत्र के स्वामी की
    const LORDS = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'];
    const dasha = calculateVimshottariDasha({ birthDateStr, birthTimeStr, cityId: city.id, cityNameHi: city.nameHi, tzOffset: city.tzOffset, isDefault: false } as never, DAYS[0]);
    assert.equal(dasha.mahadashas[0].planet.key, LORDS[moon.nakshatraIndex % 9]);
    assert.ok(calculateKPAstrology(kundali, DAYS[0]));
  }
});

test('The running dasha reads the same everywhere, and the year view follows it', () => {
  for (const { kundali, birthDateStr, birthTimeStr, city } of PEOPLE.slice(0, 6)) {
    const start = new Date(2026, 11, 15, 12);
    const dasha = calculateVimshottariDasha({ birthDateStr, birthTimeStr, cityId: city.id, cityNameHi: city.nameHi, tzOffset: city.tzOffset, isDefault: false } as never, start);
    const read = readDasha(kundali, dasha);
    assert.equal(read.maha, dasha.activeMahadasha.planet.key);
    assert.equal(read.antar, dasha.activeAntardasha.planet.key);
    const months = build12MonthOpportunityRoadmap({ kundali, ashtakavargaReport: calculateAshtakavarga(kundali), birthDateStr, birthTimeStr, birthCity: city, startDate: start });
    assert.equal(months.length, 12);
    assert.equal(months[0].mahaHi, dasha.activeMahadasha.planet.nameHi);
    assert.equal(months[0].antarHi, dasha.activeAntardasha.planet.nameHi);
  }
});

test('Transit house, its good or bad word and the morning brief agree', () => {
  const sky = calculateVedicKundali({ name: '', birthDateStr: '2026-12-15', birthTimeStr: '12:00', city: DELHI });
  for (const { kundali, birthDateStr, birthTimeStr, city } of PEOPLE) {
    const natal = kundali.planets.find((p) => p.key === 'moon')!;
    for (const g of readGochar(natal.rashiIndex, sky)) {
      const key = g.fal.planet as PlanetKey;
      const planet = sky.planets.find((p) => p.key === key)!;
      assert.equal(g.fal.house, ((planet.rashiIndex - natal.rashiIndex + 12) % 12) + 1, key);
      assert.equal(gocharIsGood(key, g.fal.house), g.fal.tone === 'good', `${key} ${g.fal.house}`);
    }
    const dasha = calculateVimshottariDasha({ birthDateStr, birthTimeStr, cityId: city.id, cityNameHi: city.nameHi, tzOffset: city.tzOffset, isDefault: false } as never, DAYS[0]);
    const { brief } = buildDailyMorningBriefAndWeekdayPlan({ kundali, transitKundali: sky, dasha, selectedDate: new Date(2026, 11, 15, 12) });
    assert.equal(brief.moonHouseFromMoon, ((sky.planets.find((p) => p.key === 'moon')!.rashiIndex - natal.rashiIndex + 12) % 12) + 1);
  }
});

test('Navamsha in the chart matches the plain division of the sign into nine', () => {
  for (const { kundali } of PEOPLE) for (const p of kundali.planets) assert.equal(p.navamshaRashiIndex, calculateVargaCheck(p.siderealLon), p.key);
});

test('Ekadashi in the festival list and in the fast list is one date, and its end time is usable', () => {
  const start = new Date(2026, 11, 1);
  for (const city of [DELHI, LONDON]) {
    const listed = getUpcomingVedicFestivals(start, city, 90).filter((e) => /एकादशी/.test(e.titleHi)).map((e) => e.date.toDateString());
    const fasts = computeUpcomingVratParanaList(start, city, 90).filter((e) => e.kind === 'ekadashi');
    assert.ok(fasts.length >= 5);
    for (const f of fasts) {
      if (!/वैष्णव/.test(f.titleHi)) assert.ok(listed.includes(f.vratDate.toDateString()), f.titleHi);
      assert.equal(Math.round((f.paranaDate.getTime() - f.vratDate.getTime()) / 86400000), 1);
    }
  }
});

test('The stored festival list is the same as a fresh count, on any later day too', async () => {
  const start = new Date(2027, 0, 5);
  const plain = (d: Date, n: number, own = true) => JSON.parse(JSON.stringify(getUpcomingVedicFestivals(d, DELHI, n, own)));
  const days = [0, 1, 6, 14].map((n) => new Date(2027, 0, 5 + n));
  const now = days.map((d) => plain(d, 60, undefined));
  assert.equal(await warmFestivals(start, DELHI), true);
  days.forEach((d, i) => assert.deepEqual(plain(d, 60, undefined), now[i], d.toDateString()));
  assert.equal(await warmFestivals(days[2], DELHI), false, 'still fresh: nothing is counted again');
});

test('An unsure birth time lowers only what rests on it, and an exact one changes nothing', () => {
  let lowered = 0;
  for (const { kundali, birthDateStr, birthTimeStr, city } of PEOPLE) {
    const base = {
      kundali, transitKundali: calculateVedicKundali({ name: '', birthDateStr: '2026-12-15', birthTimeStr: '12:00', city: DELHI }), ashtakavargaReport: calculateAshtakavarga(kundali),
      doshReport: calculateKundaliDoshas(kundali), yogasReport: analyzeKundaliYogas(kundali), date: DAYS[0],
      dasha: calculateVimshottariDasha({ birthDateStr, birthTimeStr, cityId: city.id, cityNameHi: city.nameHi, tzOffset: city.tzOffset, isDefault: false } as never, DAYS[0]),
    };
    const unset = buildCombinedVerdict(base as never);
    const rough = buildCombinedVerdict({ ...base, timeTrust: 'rough' } as never);
    const effect = timeEffect(kundali, 'rough');
    assert.deepEqual(rough.areas.map((a) => a.evidence.map((e) => e.id)), unset.areas.map((a) => a.evidence.map((e) => e.id)), 'no evidence is dropped');
    if (effect.lagnaMayChange) {
      assert.equal(rough.timeConfidenceLevel, 'low');
      if (JSON.stringify(rough.areas.map((a) => a.score)) !== JSON.stringify(unset.areas.map((a) => a.score))) lowered++;
    }
    if (!timeEffect(kundali, 'exact').lagnaMayChange && !timeEffect(kundali, 'exact').navamshaMayChange)
      assert.deepEqual(buildCombinedVerdict({ ...base, timeTrust: 'exact' } as never).areas.map((a) => a.score), unset.areas.map((a) => a.score));
  }
  assert.ok(lowered > 0, 'the weights do reach the result');
});

test('Holika burning falls on the printed dates, 2020 to 2027', () => {
  const seen = Array.from({ length: 8 }, (_, i) => {
    const e = getUpcomingVedicFestivals(new Date(2020 + i, 1, 20), DELHI, 60).find((x) => /होलिका दहन/.test(x.titleHi))!;
    return `${e.date.getMonth() + 1}/${e.date.getDate()}`;
  });
  assert.deepEqual(seen, ['3/9', '3/28', '3/17', '3/7', '3/24', '3/13', '3/3', '3/21']);
});

test('The time to end an ekadashi fast is always inside that one day', () => {
  const at = (t: string) => { const [, h, m, w] = /(\d+):(\d+)\s*(\S+)/.exec(t)!; return ((Number(h) % 12) + (/प्रातः|पूर्वाह्न|AM/.test(w) ? 0 : 12)) * 60 + Number(m); };
  for (const e of computeUpcomingVratParanaList(new Date(2026, 11, 20), DELHI, 400).filter((x) => x.kind === 'ekadashi')) {
    const [from, to] = e.paranaWindowHi.split('–').map((x) => at(x.trim()));
    assert.ok(from < to, `${e.titleHi}: ${e.paranaWindowHi}`);
  }
});

test('The short list of bhakti ids matches the texts', () => {
  assert.deepEqual(BHAKTI_IDS, BHAKTI_ENTRIES.map((e) => e.id));
});
