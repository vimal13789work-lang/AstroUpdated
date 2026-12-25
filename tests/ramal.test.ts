/** रमल: रमलनवरत्न के नियम और उसी का छपा उदाहरण */
import test from 'node:test';
import assert from 'node:assert/strict';
import figures from '../src/data/rules/ramal.json';
import { checkRamal, mothersFromDice, ramalChart, ramalJudge, ramalReading, shaklOf, throwRamalDice, type RamalFigure, type RamalShakl, type RamalTopic } from '../src/lib/ramal';

const fig = (en: string) => [...figures.find((f) => f.en === en)!.rows].map(Number) as unknown as RamalFigure;

test('The printed chart comes out the same (Ramal Navaratna 4.30-41)', () => {
  const c = ramalChart([fig('Humra'), fig('Ankish'), fig('Qabz-ul-Kharij'), fig('Qabz-ul-Kharij')]).map((f) => shaklOf(f).en);
  const book: Record<number, string> = { 5: 'Nusrat-ul-Dakhil', 7: 'Nusrat-ul-Dakhil', 8: 'Humra', 10: 'Jamat', 11: 'Naqi', 13: 'Qabz-ul-Dakhil', 14: 'Nusrat-ul-Kharij', 15: 'Uqla', 16: 'Farha' };
  for (const [h, want] of Object.entries(book)) assert.equal(c[Number(h) - 1], want, `house ${h}`);
});

test('Sixteen figures: opposites are mirror images, kinds follow first and last row, a bad row stops the build', () => {
  for (const [a, b] of [['Lahyan', 'Ankish'], ['Qabz-ul-Dakhil', 'Qabz-ul-Kharij'], ['Farha', 'Naqi'], ['Humra', 'Bayaz'], ['Nusrat-ul-Kharij', 'Nusrat-ul-Dakhil'], ['Atbe-Kharij', 'Atbe-Dakhil']])
    assert.deepEqual([...fig(a)].reverse(), [...fig(b)], a);
  for (const k of ['kharij', 'dakhil', 'sabit', 'munqalib']) assert.equal(figures.filter((f) => f.kind === k).length, 4);
  assert.throws(() => checkRamal((figures as RamalShakl[]).map((f, i) => (i ? f : { ...f, rows: '1111' }))));
});

test('The judge figure always has an even number of dots; throws are fair and give every figure', () => {
  const seen = new Set<string>();
  let ones = 0;
  for (let i = 0; i < 2000; i++) {
    const d = throwRamalDice();
    ones += d.flat().filter((x) => x === 1).length;
    const c = ramalChart(mothersFromDice(d));
    assert.equal([...c[14]].reduce<number>((a, b) => a + b, 0) % 2, 0);
    seen.add(c[0].join(''));
  }
  assert.equal(seen.size, 16);
  assert.ok(Math.abs(ones / 32000 - 0.5) < 0.02, String(ones / 32000));
});

test('Answers follow 5.8-15 and the illness rule 5.74-75', () => {
  assert.equal(ramalJudge('gain', 'dakhil', 'good'), 'yes');
  assert.equal(ramalJudge('gain', 'kharij', 'good'), 'no');
  assert.equal(ramalJudge('leave', 'kharij', 'good'), 'yes');
  assert.equal(ramalJudge('stay', 'munqalib', 'middle'), 'no');
  assert.equal(ramalJudge('gain', 'sabit', 'bad'), 'unclear');
  const topics: RamalTopic[] = ['general', 'career', 'wealth', 'marriage', 'property', 'health', 'travel'];
  for (const t of topics) {
    const got = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const r = ramalReading(throwRamalDice(), t);
      got.add(r.answer);
      if (t === 'health') assert.equal(r.answer === 'no', ['dakhil', 'sabit'].includes(shaklOf(r.chart[5]).kind));
    }
    assert.ok(got.size >= 3, t);
  }
});
