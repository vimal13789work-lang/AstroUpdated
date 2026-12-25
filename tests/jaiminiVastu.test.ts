import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateJaiminiCharaDasha } from '../src/lib/jaiminiSutramEngine';
import { getJaiminiSchool, setJaiminiSchool } from '../src/lib/jyotishCore';
import { VASTU_SECTORS, doorDirectionsForMoon } from '../src/lib/vastuShastra';
import { analyzeHastarekha, analyzeSamudrikaVidya } from '../src/lib/bhavishyaVidyaEngine';
import type { KundaliData } from '../src/lib/vedicKundali';

const kundali = (lagna: number, at: Record<string, number>, dignity: Record<string, string> = {}) =>
  ({ lagnaRashiIndex: lagna, birthDateStr: '1990-01-01', planets: Object.entries(at).map(([key, rashiIndex]) => ({ key, rashiIndex, dignity: dignity[key] ?? 'neutral' })) }) as unknown as KundaliData;
const years = (k: KundaliData) => calculateJaiminiCharaDasha(k, 1).map((p) => p.years);

test('Chara Dasha: worked chart in the BPHS edition (Aries Lagna)', () => {
  const was = getJaiminiSchool();
  setJaiminiSchool('kn-rao'); // उदाहरण बिना उच्च-नीच के गिना है
  // मंगल-शुक्र मिथुन, बुध मीन, चन्द्र वृश्चिक, सूर्य मेष, गुरु धनु, शनि वृष
  const k = kundali(0, { sun: 0, moon: 7, mars: 2, mercury: 11, jupiter: 8, venus: 2, saturn: 1, rahu: 11, ketu: 5 });
  const y = years(k);
  assert.deepEqual([...y.slice(0, 10), y[11]], [2, 1, 9, 8, 4, 6, 8, 7, 12, 8, 3]);
  setJaiminiSchool('uchcha-neecha');
  assert.equal(years(k)[0], 2);
  const e = kundali(0, { sun: 0, moon: 7, mars: 9, mercury: 11, jupiter: 8, venus: 2, saturn: 1, rahu: 11, ketu: 5 }, { mars: 'exalted' });
  assert.equal(years(e)[0], 10); // 9 + 1
  setJaiminiSchool(was);
});

test('Two lords: own-sign one is passed over, company first, then dual over fixed over movable', () => {
  const base = { sun: 3, moon: 4, mercury: 3, jupiter: 0, venus: 3, saturn: 10, rahu: 8, ketu: 2 };
  assert.equal(years(kundali(0, { ...base, mars: 7 }))[7], 7); // मंगल अपनी राशि में: केतु (मिथुन) तक
  assert.equal(years(kundali(0, { ...base, mars: 1 }))[7], 7); // केतु द्विस्वभाव में, मंगल स्थिर में
  assert.equal(years(kundali(0, { ...base, mars: 4 }))[7], 9); // मंगल के साथ चन्द्र
});

test('Vastu rooms follow the sixteen-room list', () => {
  const uses = (id: string) => VASTU_SECTORS.find((s) => s.id === id)!;
  for (const [id, word] of [['NE', 'पूजा'], ['SE', 'रसोई'], ['S', 'सोने'], ['W', 'भोजन'], ['NW', 'अनाज'], ['N', 'धन']] as const) assert.ok(uses(id).idealUsesHi[0].includes(word), id);
  assert.deepEqual(doorDirectionsForMoon(1), ['S']);
  assert.deepEqual(doorDirectionsForMoon(2), ['W']);
  assert.deepEqual(doorDirectionsForMoon(3), ['E', 'N']);
});

test('Palm and face readings carry the text of the books, without invented percentages', () => {
  const palm = analyzeHastarekha({ lifeLine: 'deep-long', headLine: 'sloping', heartLine: 'branched', fateLine: 'subtle', signs: ['fish'] });
  assert.equal(palm.lines.length, 4);
  assert.equal(palm.verdict.calculationFormula, undefined);
  assert.ok(!/%/.test(JSON.stringify(palm.lines) + palm.verdict.subtitleEn));
  const face = analyzeSamudrikaVidya({ foreheadLines: '3-clear', faceShape: 'oval', eyes: 'deep-calm', nose: 'straight-high', moleLocation: 'chin' });
  assert.ok(face.traits.find((t) => t.areaEn.startsWith('Face'))!.readingEn.includes('no separate result'));
});
