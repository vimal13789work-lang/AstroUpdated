/** फ़ोटो वाले इंजन: बनाई हुई तस्वीरों पर, जिनका सही जवाब पहले से मालूम है */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readThumbRidges } from '../src/lib/thumbRidges';
import { blurAmount, buildPalmRidgeFieldFromRgba, photoFault, tracePalmLine } from '../src/lib/cvCalibration';
import { computeHandGeometry, palmConsensus, type PalmPart } from '../src/lib/handPhotoEngine';
import { faceCompleteness, palmCompleteness, palmProgress, thumbCompleteness } from '../src/lib/photoCompleteness';
import { chooseFrames, isVideo, sharpnessOf } from '../src/lib/videoVerificationEngine';
import { keepUseful, photoId, uniqueSamples } from '../src/lib/scanOwner';

const W = 256;
const H = 320;
const print = (phase: (x: number, y: number) => number) => {
  const g = new Float32Array(W * H);
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      m[i] = ((x - W / 2) / (W * 0.46)) ** 2 + ((y - H / 2) / (H * 0.47)) ** 2 < 1 ? 1 : 0;
      g[i] = m[i] ? 140 + 60 * Math.sin((2 * Math.PI * phase(x - W / 2, y - H / 2)) / 9) : 240;
    }
  }
  return readThumbRidges(g, m, W, H);
};

test('Thumb: rings are chakra, gentle waves are seep, plain skin is refused', () => {
  const ring = print((x, y) => Math.hypot(x, y * 0.8));
  assert.ok(ring.visible);
  assert.equal(ring.pattern, 'chakra');
  const arch = print((x, y) => y + 22 * Math.exp(-((x / 60) ** 2)));
  assert.ok(arch.visible);
  assert.equal(arch.pattern, 'seep');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 30;
  const g = Float32Array.from({ length: W * H }, () => 150 + rnd());
  assert.equal(readThumbRidges(g, new Uint8Array(W * H).fill(1), W, H).visible, false);
});

test('Palm: the tracer finds a line that is away from where it was expected', () => {
  const w = 220;
  const h = 200;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const lineY = (x: number) => 100 + 14 * Math.sin(x / 40);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = 1 - 0.35 * Math.exp(-(((y - lineY(x)) / 1.6) ** 2));
      const o = (y * w + x) * 4;
      rgba.set([210 * k, 165 * k, 135 * k, 255], o);
    }
  }
  const field = buildPalmRidgeFieldFromRgba(rgba, w, h);
  const r = tracePalmLine(field, { x: 0.1, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 0.9, y: 0.5 }, 22);
  for (const p of r.path!) assert.ok(Math.abs(p.y * h - lineY(p.x * w)) < 3, `${p.x * w} ${p.y * h}`);
  assert.equal(r.breakCount, 0);
});

test('Palm: the same hand measures the same in a wide or tall photo', () => {
  const pts = Array.from({ length: 21 }, (_, i) => ({ x: 0.3 + 0.02 * i, y: 0.9 - 0.035 * ((i * 7) % 21), z: 0 }));
  const square = computeHandGeometry(pts as never, 'Right', 0.9, 1);
  const wide = computeHandGeometry(pts.map((p) => ({ ...p, x: p.x / 1.7 })) as never, 'Right', 0.9, 1.7);
  assert.equal(square.palmAspectRatio, wide.palmAspectRatio);
  assert.equal(square.element, wide.element);
});

const palmSample = (id: string, clear: PalmPart[], close = true, quality = 80) => ({
  id, clear, close, quality,
  mappings: { lifeLine: 'long-deep', headLine: 'straight', heartLine: 'curved', fateLine: 'absent' } as never,
  signs: [], strengths: { heart: 70, head: 60, life: 65, fate: 40, sun: 40 },
});

test('Palm list: every part must be found, a faint line is accepted only after more clear photos', () => {
  const most: PalmPart[] = ['heart', 'head', 'life', 'thumb', 'fingers'];
  assert.equal(palmCompleteness(null).complete, false);
  assert.equal(palmCompleteness({ samples: undefined }).complete, false);
  const full: PalmPart[] = [...most, 'fate', 'sun'];
  assert.equal(palmCompleteness({ samples: [palmSample('a', full)] }).complete, false, 'one photo is never enough');
  assert.ok(palmCompleteness({ samples: [palmSample('a', full), palmSample('b', full)] }).complete);
  const one = palmCompleteness({ samples: [palmSample('a', most)] });
  assert.equal(one.complete, false);
  assert.ok(one.askHi);
  assert.equal(palmCompleteness({ samples: [palmSample('a', most, false), palmSample('b', most, false)] }).complete, false, 'far photos settle nothing');
  const two = palmCompleteness({ samples: [palmSample('a', most), palmSample('b', most)] });
  assert.ok(two.complete);
  assert.ok(two.parts.find((p) => p.id === 'fate')!.faint);
  const noThumb = [1, 2, 3, 4, 5].map((n) => palmSample(String(n), ['heart', 'head', 'life', 'fate', 'sun', 'fingers']));
  assert.equal(palmCompleteness({ samples: noThumb }).complete, false, 'the thumb is never skipped');
});

test('Thumb list: the pattern needs two agreeing photos, plus tip and joint', () => {
  const s = (id: string, pattern: string, joint: boolean) => ({ id, quality: 80, ridges: true, pattern, confidence: 80, tip: true, joint: joint ? {} : null }) as never;
  assert.equal(thumbCompleteness({ samples: [s('a', 'shankh', true)] }).complete, false);
  assert.equal(thumbCompleteness({ samples: [s('a', 'shankh', true), s('b', 'chakra', false)] }).complete, false);
  assert.equal(thumbCompleteness({ samples: [s('a', 'shankh', false), s('b', 'shankh', false)] }).complete, false);
  assert.ok(thumbCompleteness({ samples: [s('a', 'shankh', true), s('b', 'shankh', false)] }).complete);
});

test('Face list: front, forehead and both sides are needed; full body is optional', () => {
  const s = (id: string, yaw: number, extra = {}) => ({ id, yaw, pitch: 0, neutral: 85, light: 80, glare: false, hairline: true, quality: 80, width: 300, moles: [], selection: {}, ...extra }) as never;
  assert.equal(faceCompleteness({ samples: [s('a', 0)] }).complete, false);
  assert.equal(faceCompleteness({ samples: [s('a', 0), s('b', 25), s('c', 30)] }).complete, false, 'both photos from the same side');
  assert.ok(faceCompleteness({ samples: [s('a', 0), s('b', 25), s('c', -25)] }).complete);
  assert.equal(faceCompleteness({ samples: [s('a', 0, { hairline: false }), s('b', 25), s('c', -25)] }).complete, false);
  assert.equal(faceCompleteness({ samples: [s('a', 0, { width: 60 }), s('b', 25), s('c', -25)] }).complete, false, 'face too small');
});

test('The same photo given twice counts once', () => {
  assert.deepEqual(uniqueSamples([{ id: 'x', n: 1 }, { id: 'x', n: 2 }, { id: 'y', n: 3 }], 8).map((x) => x.n), [1, 3]);
  assert.equal(photoId({ src: 'data:abc' }), photoId({ src: 'data:abc' }));
  assert.notEqual(photoId({ src: 'data:abc' }), photoId({ src: 'data:abd' }));
});

test('Video engine: one sharp frame from each part of the video, blurred ones dropped', () => {
  const frames = Array.from({ length: 30 }, (_, i) => ({ t: i / 3, sharp: i % 5 === 2 ? 100 : 60, i }));
  const picked = chooseFrames(frames, 6);
  assert.deepEqual(picked.map((f) => f.sharp), [100, 100, 100, 100, 100, 100]);
  assert.ok(picked.every((f, k) => k === 0 || f.t > picked[k - 1].t));
  assert.equal(chooseFrames(frames.map((f) => ({ ...f, sharp: f.t < 5 ? 100 : 5 })), 6).length, 3);
  assert.deepEqual(chooseFrames([], 6), []);
  const w = 60;
  const stripes = Float32Array.from({ length: w * w }, (_, i) => ((i % w) % 4 < 2 ? 200 : 50));
  const soft = Float32Array.from({ length: w * w }, (_, i) => 125 + 75 * Math.sin((i % w) / 10));
  assert.ok(sharpnessOf(stripes, w, w) > 20 * sharpnessOf(soft, w, w));
  assert.ok(isVideo({ type: 'video/mp4' }) && isVideo({ type: '', name: 'a.MOV' }) && !isVideo({ type: 'image/jpeg' }));
});

test('A part found earlier is not lost when many new photos arrive', () => {
  const thumb = { id: 'old', k: ['thumb'] };
  const many = Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, k: ['life'] }));
  const kept = uniqueSamples([...many, thumb], 10, (s) => s.k);
  assert.equal(kept.length, 10);
  assert.ok(kept.includes(thumb));
});

test('Only useful photos stay: repeats go, but nothing found so far is lost', () => {
  const most: PalmPart[] = ['heart', 'head', 'life', 'thumb', 'fingers'];
  const prune = (list: ReturnType<typeof palmSample>[]) => keepUseful(list, (l) => palmProgress(l as never));
  // दस एक जैसी फ़ोटो: बाकी रेखाएँ हल्की मानने के लिए दो ही काफ़ी
  const ten = prune(Array.from({ length: 10 }, (_, i) => palmSample(String(i), most, true, 60 + i)));
  assert.deepEqual(ten.map((s) => s.id), ['8', '9'], 'the two clearest stay');
  assert.ok(palmCompleteness({ samples: ten as never }).complete);
  // एक फ़ोटो में सब कुछ हो तो वह और मिलान के लिए एक और
  const all = palmSample('full', [...most, 'fate', 'sun'], true, 50);
  assert.deepEqual(prune([palmSample('a', most), all, palmSample('b', most)]).map((s) => s.id), ['full', 'b']);
  // अधूरी हालत में अब तक की कोशिशों की गिनती बची रहती है
  const noHeart = Array.from({ length: 3 }, (_, i) => palmSample(String(i), ['head', 'life', 'thumb', 'fingers']));
  assert.equal(prune(noHeart).length, 3);
  assert.ok(palmCompleteness({ samples: [...prune(noHeart), palmSample('4', ['head', 'life', 'thumb', 'fingers'])] as never }).complete);
});

test('A blurry, dark or washed-out photo is refused; a sharp or slightly soft one is not', () => {
  const w = 240;
  const h = 200;
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // तेज़ किनारों वाले चौकोर और थोड़ा दाना
  const spots = Array.from({ length: 60 }, () => [rnd() * w, rnd() * h, 8 + rnd() * 26, 40 + rnd() * 180]);
  const base = Float32Array.from({ length: w * h }, (_, i) => spots.reduce((v, [x, y, r, t]) => (Math.abs((i % w) - x) < r && Math.abs(Math.floor(i / w) - y) < r ? t : v), 120));
  const soft = (src: Float32Array, r: number) => {
    let a = src;
    for (let pass = 0; pass < 2; pass++)
      for (const [dx, dy] of [[1, 0], [0, 1]])
        a = a.map((_, i) => {
          let sum = 0;
          for (let k = -r; k <= r; k++) sum += a[Math.min(h - 1, Math.max(0, Math.floor(i / w) + k * dy)) * w + Math.min(w - 1, Math.max(0, (i % w) + k * dx))];
          return sum / (2 * r + 1);
        });
    return a;
  };
  const rgba = (g: Float32Array, k = 1, add = 0) => Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 255 : g[i >> 2] * k + add + rnd() * 3));
  assert.equal(photoFault(rgba(base), w, h), null);
  assert.equal(photoFault(rgba(soft(base, 1)), w, h), null, 'slightly soft is still read');
  assert.equal(photoFault(rgba(soft(base, 7)), w, h), 'blurry');
  assert.equal(photoFault(rgba(base, 0.1), w, h), 'dark');
  assert.equal(photoFault(rgba(base, 0.05, 243), w, h), 'bright');
  const amounts = [0, 1, 3, 7].map((r) => blurAmount(rgba(r ? soft(base, r) : base), w, h));
  assert.deepEqual(amounts, [...amounts].sort((a, b) => a - b), 'more blur always measures higher');
});

test('Only a sign seen in every photo is told, and a line the photos disagree on is marked', () => {
  const shot = (id: string, quality: number, signs: string[], head: string) => ({
    id, quality, clear: ['heart', 'head', 'life', 'fate', 'thumb', 'fingers', 'sun'], close: true, signs, strengths: {},
    mappings: { heartLine: 'a', headLine: head, lifeLine: 'a', fateLine: 'a', handShape: 'a' },
  });
  const c = palmConsensus([shot('1', 90, ['star', 'fish'], 'x'), shot('2', 80, ['star'], 'x'), shot('3', 70, ['star', 'fish'], 'y')] as never);
  assert.deepEqual(c.signs, ['star'], 'fish was missing in one photo');
  assert.deepEqual(c.disputed, ['head']);
  assert.deepEqual(palmConsensus([shot('1', 90, ['star'], 'x'), shot('2', 80, ['star'], 'x')] as never).disputed, []);
});
