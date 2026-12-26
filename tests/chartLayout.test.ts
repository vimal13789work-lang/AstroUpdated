import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutPlanets, NORTH, SOUTH_CELL, wholeDegree, type Region } from '../src/lib/chartLayout';

const NAMES = ['सू', 'चं', 'मं*', 'बु*', 'गु*', 'शु*', 'श*', 'रा', 'के'];
const inside = (poly: Region['poly'], x: number, y: number) => {
  const sides = poly.map(([x1, y1], i) => {
    const [x2, y2] = poly[(i + 1) % poly.length];
    return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
  });
  return sides.every((v) => v >= -0.01) || sides.every((v) => v <= 0.01);
};

test('one to nine planets with degrees stay inside their house and never overlap', () => {
  for (const [name, region] of [...NORTH.map((r, i) => [`house ${i + 1}`, r] as const), ['south', SOUTH_CELL] as const])
    for (let n = 1; n <= 9; n++) {
      const spots = layoutPlanets(region, NAMES.slice(0, n).map((label) => ({ label, deg: '28°' })));
      assert.equal(spots.length, n);
      const boxes = spots.map((s) => ({ l: s.x - s.width / 2, r: s.x + s.width / 2, t: s.y - s.size * 0.5, b: s.y + s.size * 0.5 }));
      boxes.forEach((b, i) => {
        for (const [x, y] of [[b.l, b.t], [b.r, b.t], [b.l, b.b], [b.r, b.b]]) assert.ok(inside(region.poly, x, y), `${name}, ${n} planets: outside`);
        for (const k of region.keep) assert.ok(b.r <= k.x || b.l >= k.x + k.w || b.b <= k.y || b.t >= k.y + k.h, `${name}, ${n} planets: on the sign number`);
        for (const c of boxes.slice(i + 1)) assert.ok(b.r <= c.l || b.l >= c.r || b.b <= c.t + 0.01 || b.t >= c.b - 0.01, `${name}, ${n} planets: overlap`);
      });
      if (n <= 3) assert.ok(spots[0].size >= 4.4, `${name}, ${n} planets: ${spots[0].size} is too small`);
    }
});

test('degree is the completed degree, as in a panchang', () => {
  assert.deepEqual([0, 14.9, 29.999, 27.2].map(wholeDegree), ['0°', '14°', '29°', '27°']);
});
