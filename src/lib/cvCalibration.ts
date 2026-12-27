/**
 * Pure TypeScript, DOM-Free Computer Vision Signal Processing & Adaptive Calibration Core
 *
 * Shared between Web Workers (cvAnalysis.worker.ts), browser main-thread fallbacks,
 * and automated Node verification tests:
 *  - Gray-World White Balance normalization (cast-compensated indoor/daylight)
 *  - Seeded & center-ROI adaptive YCbCr Skin Model (inclusive across Fitzpatrick tones)
 *  - Separable Box Blur + Difference-of-Gaussians (DoG) Palmar Valley Extractor
 *  - Polyline Ridge Path Tracer (continuity, break count, fork detection, curvature)
 *  - Directional Gabor + Poincaré Index + Dual-Arc Yava + Thumb Chirality Estimator
 */

export interface SkinChromaModel {
  medianY: number;
  medianCb: number;
  medianCr: number;
  cbTol: number;
  crTol: number;
  yMin: number;
  calibratedFromSeeds: boolean;
}

export interface NormalizedPt {
  x: number;
  y: number;
}

export interface RidgeFieldData {
  w: number;
  h: number;
  gray: Float32Array;
  valley: Float32Array;
  mag: Float32Array;
  gx: Float32Array;
  gy: Float32Array;
  meanLuma: number;
  contrastStd: number;
  sharpness: number;
  skinRatio: number;
  skinModel: SkinChromaModel;
}

export interface CreasePathTraceStats {
  meanMag: number;
  horizontalBias: number;
  verticalBias: number;
  consistency: number;
  continuityScore: number; // 0..1
  breakCount: number;
  forkRatio: number; // 0..1
  curvatureRatio: number; // normalized arc sagitta / length
  /** असली मिली रेखा के बिंदु (0..1); सिर्फ़ tracePalmLine से आते हैं */
  path?: NormalizedPt[];
  /** हर हिस्से की साफ़ी, त्वचा की आम बनावट के मुकाबले */
  strengthAlong?: number[];
  /** शुरू से अंत तक कितना ऊपर (+) या नीचे (-) गई, सीधी दूरी के मुकाबले */
  rise?: number;
  /** आख़िरी तिहाई हिस्सा कितना साफ़ है और उसमें शाखा कितनी है */
  tailStrength?: number;
  tailFork?: number;
}

/** अनुमानित रेखा; चौथा मान हो तो उतने पिक्सेल दोनों ओर असली रेखा ढूँढी जाती है */
export type PalmBand = [NormalizedPt, NormalizedPt, NormalizedPt, number?];

export interface MountCircleStats {
  meanLuma: number;
  meanRidge: number;
  intersectionRatio: number;
}

export function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function rgbToYCbCr(r: number, g: number, b: number): { y: number; cb: number; cr: number } {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return { y, cb, cr };
}

/**
 * Gray-World White Balance normalization.
 * Suppresses warm tungsten/yellow or cool cyan color casts while clamping gains
 * to avoid amplifying extreme channel noise.
 */
export function applyGrayWorldWhiteBalance(
  rgba: Uint8ClampedArray,
  w: number,
  h: number
): Uint8ClampedArray {
  const totalPx = Math.max(1, w * h);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let validCount = 0;

  // Subsample stride 2 for speed while avoiding saturated white/black outliers
  for (let i = 0; i < totalPx; i += 2) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if (maxC < 248 && minC > 8) {
      sumR += r;
      sumG += g;
      sumB += b;
      validCount++;
    }
  }

  if (validCount < 16) return rgba;
  const meanR = sumR / validCount;
  const meanG = sumG / validCount;
  const meanB = sumB / validCount;
  const meanGray = (meanR + meanG + meanB) / 3;
  if (meanGray < 12) return rgba;

  // Gentle 65% strength Gray-World so natural warm skin tones keep true chroma
  const strength = 0.65;
  const gainR = clampNum(1 + (meanGray / Math.max(1, meanR) - 1) * strength, 0.78, 1.32);
  const gainG = clampNum(1 + (meanGray / Math.max(1, meanG) - 1) * strength, 0.82, 1.24);
  const gainB = clampNum(1 + (meanGray / Math.max(1, meanB) - 1) * strength, 0.78, 1.35);

  if (
    Math.abs(gainR - 1) < 0.03 &&
    Math.abs(gainG - 1) < 0.03 &&
    Math.abs(gainB - 1) < 0.03
  ) {
    return rgba;
  }

  const balanced = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    balanced[i] = Math.min(255, Math.round(rgba[i] * gainR));
    balanced[i + 1] = Math.min(255, Math.round(rgba[i + 1] * gainG));
    balanced[i + 2] = Math.min(255, Math.round(rgba[i + 2] * gainB));
    balanced[i + 3] = rgba[i + 3];
  }
  return balanced;
}

/**
 * Calibrate subject-specific adaptive skin chroma cluster from optional landmark seeds
 * (or center foreground patch), handling fair through very deep skin tones evenly.
 */
export function calibrateSkinChromaModel(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  seedCoordsNorm?: NormalizedPt[]
): SkinChromaModel {
  const ys: number[] = [];
  const cbs: number[] = [];
  const crs: number[] = [];

  const collectSample = (cxNorm: number, cyNorm: number, radPx: number) => {
    const cx = Math.round(clampNum(cxNorm, 0.05, 0.95) * w);
    const cy = Math.round(clampNum(cyNorm, 0.05, 0.95) * h);
    const y0 = Math.max(0, cy - radPx);
    const y1 = Math.min(h - 1, cy + radPx);
    const x0 = Math.max(0, cx - radPx);
    const x1 = Math.min(w - 1, cx + radPx);
    for (let y = y0; y <= y1; y += 2) {
      for (let x = x0; x <= x1; x += 2) {
        const o = (y * w + x) * 4;
        const r = rgba[o];
        const g = rgba[o + 1];
        const b = rgba[o + 2];
        const ycc = rgbToYCbCr(r, g, b);
        // Broad skin envelope supporting very deep to fair complexions
        if (ycc.cb >= 68 && ycc.cb <= 136 && ycc.cr >= 126 && ycc.cr <= 182 && ycc.y >= 18) {
          ys.push(ycc.y);
          cbs.push(ycc.cb);
          crs.push(ycc.cr);
        }
      }
    }
  };

  if (seedCoordsNorm && seedCoordsNorm.length > 0) {
    const rad = Math.max(5, Math.round(Math.min(w, h) * 0.045));
    for (const pt of seedCoordsNorm) {
      collectSample(pt.x, pt.y, rad);
    }
  } else {
    collectSample(0.5, 0.5, Math.max(14, Math.round(Math.min(w, h) * 0.16)));
  }

  if (cbs.length < 18) {
    return {
      medianY: 120,
      medianCb: 112,
      medianCr: 148,
      cbTol: 26,
      crTol: 26,
      yMin: 20,
      calibratedFromSeeds: false,
    };
  }

  ys.sort((a, b) => a - b);
  cbs.sort((a, b) => a - b);
  crs.sort((a, b) => a - b);
  const mid = Math.floor(cbs.length / 2);
  const q25 = Math.floor(cbs.length * 0.25);
  const q75 = Math.floor(cbs.length * 0.75);

  const cbIqr = cbs[q75] - cbs[q25];
  const crIqr = crs[q75] - crs[q25];

  return {
    medianY: ys[mid],
    medianCb: cbs[mid],
    medianCr: crs[mid],
    cbTol: clampNum(Math.max(16, cbIqr * 2.1 + 8), 16, 32),
    crTol: clampNum(Math.max(16, crIqr * 2.1 + 8), 16, 32),
    yMin: Math.max(14, Math.round(ys[q25] * 0.45)),
    calibratedFromSeeds: true,
  };
}

export function isAdaptiveSkinPixel(
  r: number,
  g: number,
  b: number,
  model: SkinChromaModel
): boolean {
  const ycc = rgbToYCbCr(r, g, b);
  if (ycc.y < model.yMin || ycc.y > 248) return false;
  if (model.calibratedFromSeeds) {
    const normDist =
      ((ycc.cb - model.medianCb) / model.cbTol) ** 2 +
      ((ycc.cr - model.medianCr) / model.crTol) ** 2;
    return normDist <= 1.25;
  }
  // General YCbCr fallback supporting fair to deep complexions
  return ycc.cb >= 74 && ycc.cb <= 134 && ycc.cr >= 130 && ycc.cr <= 178 && r >= g - 4;
}

export function boxBlurSeparable(
  src: Float32Array,
  w: number,
  h: number,
  radius: number
): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = radius * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = src[row] * (radius + 1);
    for (let k = 1; k <= radius; k++) {
      sum += src[row + Math.min(w - 1, k)];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / win;
      const removeIdx = Math.max(0, x - radius);
      const addIdx = Math.min(w - 1, x + radius + 1);
      sum += src[row + addIdx] - src[row + removeIdx];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = tmp[x] * (radius + 1);
    for (let k = 1; k <= radius; k++) {
      sum += tmp[Math.min(h - 1, k) * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum / win;
      const removeY = Math.max(0, y - radius);
      const addY = Math.min(h - 1, y + radius + 1);
      sum += tmp[addY * w + x] - tmp[removeY * w + x];
    }
  }

  return dst;
}

export function buildPalmRidgeFieldFromRgba(
  rawRgba: Uint8ClampedArray,
  w: number,
  h: number,
  seedCoordsNorm?: NormalizedPt[]
): RidgeFieldData {
  const n = w * h;
  const rgba = applyGrayWorldWhiteBalance(rawRgba, w, h);
  const skinModel = calibrateSkinChromaModel(rgba, w, h, seedCoordsNorm);

  const gray = new Float32Array(n);
  let sumLuma = 0;
  let skinCount = 0;

  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = luma;
    sumLuma += luma;
    if (isAdaptiveSkinPixel(r, g, b, skinModel)) {
      skinCount++;
    }
  }

  const meanLuma = sumLuma / n;
  let varSum = 0;
  for (let i = 0; i < n; i++) {
    const d = gray[i] - meanLuma;
    varSum += d * d;
  }
  const contrastStd = Math.sqrt(varSum / n);

  const blurFine = boxBlurSeparable(gray, w, h, 1);
  const blurBroad = boxBlurSeparable(gray, w, h, Math.max(5, Math.round(w / 68)));
  const valley = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const diff = Math.max(0, blurBroad[i] - blurFine[i]);
    valley[i] = Math.min(255, diff * 4.2);
  }

  const mag = new Float32Array(n);
  const gxArr = new Float32Array(n);
  const gyArr = new Float32Array(n);
  let edgeSum = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx =
        -gray[idx - w - 1] +
        gray[idx - w + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + w - 1] +
        gray[idx + w + 1];
      const gy =
        -gray[idx - w - 1] -
        2 * gray[idx - w] -
        gray[idx - w + 1] +
        gray[idx + w - 1] +
        2 * gray[idx + w] +
        gray[idx + w + 1];
      const m = Math.hypot(gx, gy) * 0.42 + valley[idx] * 0.72;
      gxArr[idx] = Math.abs(gx);
      gyArr[idx] = Math.abs(gy);
      mag[idx] = m;
      edgeSum += m;
    }
  }

  return {
    w,
    h,
    gray,
    valley,
    mag,
    gx: gxArr,
    gy: gyArr,
    meanLuma,
    contrastStd,
    sharpness: edgeSum / n,
    skinRatio: skinCount / n,
    skinModel,
  };
}

function quadPoint(
  p0: NormalizedPt,
  p1: NormalizedPt,
  p2: NormalizedPt,
  t: number
): NormalizedPt {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

/**
 * Polyline Crease Path Tracer:
 * Walks normal cross-sections along the parabolic band, tracks connected ridge maxima,
 * detects true gaps (breaks), secondary side branches (forks), and geometric arc curvature.
 */
export function tracePalmarCreasePath(
  field: RidgeFieldData,
  p0: NormalizedPt,
  p1: NormalizedPt,
  p2: NormalizedPt,
  radiusPx = 6
): CreasePathTraceStats {
  const steps = 30;
  const segMags: number[] = [];
  const tracedPts: { x: number; y: number }[] = [];
  let horizTotal = 0;
  let vertTotal = 0;
  let forkHits = 0;

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const pt = quadPoint(p0, p1, p2, t);
    const ptPrev = quadPoint(p0, p1, p2, Math.max(0, t - 0.04));
    const ptNext = quadPoint(p0, p1, p2, Math.min(1, t + 0.04));

    const tx = (ptNext.x - ptPrev.x) * field.w;
    const ty = (ptNext.y - ptPrev.y) * field.h;
    const tLen = Math.hypot(tx, ty) || 1;
    // Normal unit vector across expected crease trajectory
    const nx = -ty / tLen;
    const ny = tx / tLen;

    const cx = pt.x * field.w;
    const cy = pt.y * field.h;

    let bestMag = 0;
    let bestGx = 0;
    let bestGy = 0;
    let bestX = Math.round(cx);
    let bestY = Math.round(cy);
    let bestOffset = 0;

    const offsetMags: { d: number; m: number }[] = [];
    for (let d = -radiusPx; d <= radiusPx; d++) {
      const px = Math.max(1, Math.min(field.w - 2, Math.round(cx + nx * d)));
      const py = Math.max(1, Math.min(field.h - 2, Math.round(cy + ny * d)));
      const idx = py * field.w + px;
      // Bias slightly toward continuity with previous ridge offset
      const prevOff = tracedPts.length > 0 ? bestOffset : 0;
      const continuityBonus = 1 - Math.min(0.25, Math.abs(d - prevOff) * 0.03);
      const val = field.mag[idx] * continuityBonus;
      offsetMags.push({ d, m: field.mag[idx] });
      if (val > bestMag) {
        bestMag = field.mag[idx];
        bestGx = field.gx[idx];
        bestGy = field.gy[idx];
        bestX = px;
        bestY = py;
        bestOffset = d;
      }
    }

    // Secondary fork check: distinct ridge peak >= 62% of main peak separated by >= 3 px
    let hasForkAtStep = false;
    if (bestMag > 18) {
      for (const item of offsetMags) {
        if (Math.abs(item.d - bestOffset) >= 3 && item.m >= bestMag * 0.62) {
          hasForkAtStep = true;
          break;
        }
      }
    }
    if (hasForkAtStep) forkHits++;

    segMags.push(bestMag);
    tracedPts.push({ x: bestX, y: bestY });
    horizTotal += bestGy;
    vertTotal += bestGx;
  }

  const meanMag = segMags.reduce((a, b) => a + b, 0) / Math.max(1, segMags.length);
  const variance =
    segMags.reduce((acc, v) => acc + (v - meanMag) ** 2, 0) / Math.max(1, segMags.length);
  const std = Math.sqrt(variance);
  const consistency = meanMag > 1 ? Math.max(0, Math.min(1, 1 - std / (meanMag * 1.35))) : 0.5;

  // Break count: contiguous runs of weak samples (< 42% of band mean)
  const breakThreshold = Math.max(10, meanMag * 0.42);
  let breakCount = 0;
  let inBreak = false;
  let strongSteps = 0;
  for (const m of segMags) {
    if (m >= breakThreshold) {
      strongSteps++;
      inBreak = false;
    } else if (!inBreak) {
      breakCount++;
      inBreak = true;
    }
  }
  const continuityScore = strongSteps / Math.max(1, segMags.length);
  const forkRatio = forkHits / Math.max(1, segMags.length);

  // Compute actual sagitta curvature ratio relative to baseline chord (start -> end)
  const startPt = tracedPts[0];
  const endPt = tracedPts[tracedPts.length - 1];
  const chordLen = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y) || 1;
  let maxPerpDist = 0;
  for (const p of tracedPts) {
    const cross = Math.abs(
      (endPt.y - startPt.y) * p.x -
        (endPt.x - startPt.x) * p.y +
        endPt.x * startPt.y -
        endPt.y * startPt.x
    );
    const d = cross / chordLen;
    if (d > maxPerpDist) maxPerpDist = d;
  }
  const curvatureRatio = Number((maxPerpDist / chordLen).toFixed(3));
  const totalDir = horizTotal + vertTotal + 1e-4;

  return {
    meanMag,
    horizontalBias: horizTotal / totalDir,
    verticalBias: vertTotal / totalDir,
    consistency,
    continuityScore: Number(continuityScore.toFixed(3)),
    breakCount,
    forkRatio: Number(forkRatio.toFixed(3)),
    curvatureRatio,
  };
}

/**
 * हथेली की असली रेखा: अनुमानित रेखा के दोनों ओर `reach` पिक्सेल तक वह लगातार गहरा रास्ता,
 * जिसके दोनों ओर की त्वचा उजली हो (हाथ का किनारा या छाया रेखा नहीं मानी जाती)।
 */
export function tracePalmLine(field: RidgeFieldData, p0: NormalizedPt, p1: NormalizedPt, p2: NormalizedPt, reach: number): CreasePathTraceStats {
  const { w, h, gray } = field;
  const STEPS = 48;
  const R = Math.round(reach);
  const width = 2 * R + 1;
  const at = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(w - 1.001, x));
    const cy = Math.max(0, Math.min(h - 1.001, y));
    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const fx = cx - ix;
    const fy = cy - iy;
    const i = iy * w + ix;
    return (gray[i] * (1 - fx) + gray[i + 1] * fx) * (1 - fy) + (gray[i + w] * (1 - fx) + gray[i + w + 1] * fx) * fy;
  };
  const base: { x: number; y: number; nx: number; ny: number }[] = [];
  for (let s = 0; s < STEPS; s++) {
    const t = s / (STEPS - 1);
    const p = quadPoint(p0, p1, p2, t);
    const a = quadPoint(p0, p1, p2, Math.max(0, t - 0.03));
    const b = quadPoint(p0, p1, p2, Math.min(1, t + 0.03));
    const tx = (b.x - a.x) * w;
    const ty = (b.y - a.y) * h;
    const len = Math.hypot(tx, ty) || 1;
    base.push({ x: p.x * w, y: p.y * h, nx: -ty / len, ny: tx / len });
  }

  // दोनों ओर से गहरी घाटी; तीन कोणों में सबसे अच्छी
  const resp = new Float32Array(STEPS * width);
  for (let s = 0; s < STEPS; s++) {
    const { x, y, nx, ny } = base[s];
    for (let d = -R; d <= R; d++) {
      const cx = x + nx * d;
      const cy = y + ny * d;
      let best = 0;
      for (const turn of [-0.45, 0, 0.45]) {
        const c = Math.cos(turn);
        const q = Math.sin(turn);
        const ax = nx * c - ny * q;
        const ay = nx * q + ny * c;
        let mid = 0;
        let left = 0;
        let right = 0;
        for (let k = -4; k <= 4; k += 2) {
          const px = cx - ay * k;
          const py = cy + ax * k;
          mid += (at(px, py) * 2 + at(px + ax, py + ay) + at(px - ax, py - ay)) / 4;
          left += (at(px + ax * 4, py + ay * 4) + at(px + ax * 5, py + ay * 5)) / 2;
          right += (at(px - ax * 4, py - ay * 4) + at(px - ax * 5, py - ay * 5)) / 2;
        }
        best = Math.max(best, (Math.min(left, right) - mid) / 5);
      }
      resp[s * width + d + R] = best;
    }
  }
  const sorted = Float32Array.from(resp).sort();
  const noise = Math.max(0.7, sorted[Math.floor(sorted.length * 0.75)]);
  const z = (s: number, k: number) => Math.min(6, resp[s * width + k] / noise);

  // सबसे मज़बूत लगातार रास्ता
  const score = new Float32Array(STEPS * width);
  const from = new Int16Array(STEPS * width);
  for (let s = 0; s < STEPS; s++) {
    for (let k = 0; k < width; k++) {
      const off = (k - R) / Math.max(1, R);
      const own = z(s, k) - 0.35 * off * off;
      let best = -1e9;
      let arg = k;
      if (s > 0) {
        for (let j = -3; j <= 3; j++) {
          const m = k + j;
          if (m < 0 || m >= width) continue;
          const v = score[(s - 1) * width + m] - 0.14 * j * j;
          if (v > best) {
            best = v;
            arg = m;
          }
        }
      } else best = 0;
      score[s * width + k] = best + own;
      from[s * width + k] = arg;
    }
  }
  let k = 0;
  for (let i = 1; i < width; i++) if (score[(STEPS - 1) * width + i] > score[(STEPS - 1) * width + k]) k = i;
  const at_ = new Array<number>(STEPS);
  for (let s = STEPS - 1; s >= 0; s--) {
    at_[s] = k;
    k = from[s * width + k];
  }

  const raw = at_.map((o, s) => z(s, o));
  const smooth = raw.map((_, s) => {
    const part = raw.slice(Math.max(0, s - 1), s + 2);
    return part.reduce((a, b) => a + b, 0) / part.length;
  });
  const mean = raw.reduce((a, b) => a + b, 0) / STEPS;
  const std = Math.sqrt(raw.reduce((a, b) => a + (b - mean) ** 2, 0) / STEPS);
  let breakCount = 0;
  let weak = 0;
  let run = 0;
  for (const v of smooth) {
    if (v < 1.1) {
      weak++;
      run++;
      if (run === 4) breakCount++;
    } else run = 0;
  }
  // शाखा: मुख्य रेखा के पास उतनी ही साफ़ दूसरी रेखा, कम से कम 5 पिक्सेल दूर
  const forked = at_.map((o, s) => {
    for (let i = Math.max(1, o - 12); i <= Math.min(width - 2, o + 12); i++) {
      if (Math.abs(i - o) < 5) continue;
      const v = z(s, i);
      if (v > 1.8 && v >= raw[s] * 0.75 && v >= z(s, i - 1) && v >= z(s, i + 1)) return true;
    }
    return false;
  });

  const path = at_.map((o, s) => ({ x: (base[s].x + base[s].nx * (o - R)) / w, y: (base[s].y + base[s].ny * (o - R)) / h }));
  const A = path[0];
  const B = path[STEPS - 1];
  const chord = Math.hypot((B.x - A.x) * w, (B.y - A.y) * h) || 1;
  let sag = 0;
  let horiz = 0;
  let vert = 0;
  path.forEach((p, s) => {
    sag = Math.max(sag, Math.abs((B.y - A.y) * h * (p.x - A.x) * w - (B.x - A.x) * w * (p.y - A.y) * h) / chord);
    if (s > 0) {
      horiz += Math.abs((p.x - path[s - 1].x) * w);
      vert += Math.abs((p.y - path[s - 1].y) * h);
    }
  });
  return {
    meanMag: mean * 13,
    horizontalBias: horiz / (horiz + vert + 1e-4),
    verticalBias: vert / (horiz + vert + 1e-4),
    consistency: Math.max(0, Math.min(1, 1 - std / (mean * 1.35 + 0.01))),
    continuityScore: Number((1 - weak / STEPS).toFixed(3)),
    breakCount,
    forkRatio: Number((forked.filter(Boolean).length / STEPS).toFixed(3)),
    curvatureRatio: Number((sag / chord).toFixed(3)),
    path,
    strengthAlong: smooth.map((v) => Number(v.toFixed(2))),
    rise: Number((((A.y - B.y) * h) / chord).toFixed(3)),
    tailStrength: Number((smooth.slice(32).reduce((a, b) => a + b, 0) / (STEPS - 32)).toFixed(2)),
    tailFork: Number((forked.slice(28).filter(Boolean).length / (STEPS - 28)).toFixed(3)),
  };
}

export const traceBand = (field: RidgeFieldData, [p0, p1, p2, reach]: PalmBand): CreasePathTraceStats =>
  reach ? tracePalmLine(field, p0, p1, p2, reach) : tracePalmarCreasePath(field, p0, p1, p2);

export function sampleMountCircleStats(
  field: RidgeFieldData,
  cxNorm: number,
  cyNorm: number,
  radiusNorm = 0.055
): MountCircleStats {
  const cx = Math.round(cxNorm * field.w);
  const cy = Math.round(cyNorm * field.h);
  const r = Math.max(6, Math.round(radiusNorm * Math.min(field.w, field.h)));

  let lumaSum = 0;
  let ridgeSum = 0;
  let crossCount = 0;
  let count = 0;

  for (let dy = -r; dy <= r; dy++) {
    const py = cy + dy;
    if (py < 1 || py >= field.h - 1) continue;
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const px = cx + dx;
      if (px < 1 || px >= field.w - 1) continue;
      const idx = py * field.w + px;
      lumaSum += field.gray[idx];
      ridgeSum += field.mag[idx];
      if (field.gx[idx] > 24 && field.gy[idx] > 24 && field.valley[idx] > 14) {
        crossCount++;
      }
      count++;
    }
  }

  if (count === 0) return { meanLuma: field.meanLuma, meanRidge: 20, intersectionRatio: 0 };
  return {
    meanLuma: lumaSum / count,
    meanRidge: ridgeSum / count,
    intersectionRatio: crossCount / count,
  };
}

// ---------------------------------------------------------------------------
// Pure Thumbprint Gabor + Poincaré + Dual-Arc Yava + Chirality Core
// ---------------------------------------------------------------------------

export interface PureThumbPixelMetrics {
  meanLuma: number;
  ridgeContrastAvg: number;
  gaborField: Float32Array;
  gx: Float32Array;
  gy: Float32Array;
  orientationGrid: { cx: number; cy: number; theta: number; coherence: number }[];
  singularPoints: { type: 'core' | 'delta'; x: number; y: number; poincareIndex: number }[];
  coreDeltaRidgeCount: number;
  concentricIdx: number;
  spireIdx: number;
  leftSlopeScore: number;
  rightSlopeScore: number;
  inferredSide: 'left' | 'right' | 'unknown';
  yavaInfo: {
    yavaStatus: 'clear' | 'partial' | 'none';
    yavaEyeShape: 'purna-yava' | 'yava-mala' | 'open-yava' | 'linear-joint';
    yavaScore: number;
    jointCenterY: number;
    yavaUpperArc: NormalizedPt[];
    yavaLowerArc: NormalizedPt[];
  };
  structure: {
    tipShape: 'conic' | 'square' | 'spatulate';
    waistType: 'waisted' | 'broad';
    baseLinesType: 'vertical-support' | 'horizontal-cross' | 'calm-balanced';
  };
}

function applyLocalContrastNormalization(gray: Float32Array, w: number, h: number): Float32Array {
  const n = w * h;
  const localMean = boxBlurSeparable(gray, w, h, 7);
  const diffSq = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = gray[i] - localMean[i];
    diffSq[i] = d * d;
  }
  const localVar = boxBlurSeparable(diffSq, w, h, 7);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const std = Math.sqrt(Math.max(24, localVar[i]));
    const norm = ((gray[i] - localMean[i]) / std) * 42 + 128;
    out[i] = Math.max(0, Math.min(255, norm));
  }
  return out;
}

function applyDirectionalGaborPass(
  normalized: Float32Array,
  w: number,
  h: number,
  smoothTheta: Float32Array,
  block: number,
  cols: number,
  rows: number
): Float32Array {
  const out = new Float32Array(w * h);
  const freq = (2 * Math.PI) / 5.4;

  for (let y = 0; y < h; y++) {
    const br = Math.min(rows - 1, Math.floor(y / block));
    for (let x = 0; x < w; x++) {
      const bc = Math.min(cols - 1, Math.floor(x / block));
      const theta = smoothTheta[br * cols + bc];
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let acc = 0;
      let wSum = 0;
      for (let u = -2; u <= 2; u++) {
        for (let v = -2; v <= 2; v++) {
          const sx = Math.max(0, Math.min(w - 1, Math.round(x + u * cosT - v * sinT)));
          const sy = Math.max(0, Math.min(h - 1, Math.round(y + u * sinT + v * cosT)));
          const gauss = Math.exp(-(u * u * 0.18 + v * v * 0.34));
          const wave = Math.cos(freq * v);
          const kernel = gauss * wave;
          acc += normalized[sy * w + sx] * kernel;
          wSum += Math.abs(kernel);
        }
      }
      const val = 128 + (acc / Math.max(1, wSum)) * 2.1;
      out[y * w + x] = Math.max(0, Math.min(255, val));
    }
  }
  return out;
}

function computeOrientationAndSingularPoints(field: Float32Array, w: number, h: number) {
  const n = w * h;
  const gx = new Float32Array(n);
  const gy = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      gx[idx] =
        -field[idx - w - 1] +
        field[idx - w + 1] -
        2 * field[idx - 1] +
        2 * field[idx + 1] -
        field[idx + w - 1] +
        field[idx + w + 1];
      gy[idx] =
        -field[idx - w - 1] -
        2 * field[idx - w] -
        field[idx - w + 1] +
        field[idx + w - 1] +
        2 * field[idx + w] +
        field[idx + w + 1];
    }
  }

  const block = 12;
  const cols = Math.floor(w / block);
  const rows = Math.floor(h / block);
  const rawCos = new Float32Array(cols * rows);
  const rawSin = new Float32Array(cols * rows);
  const blockCoherence = new Float32Array(cols * rows);

  for (let br = 0; br < rows; br++) {
    for (let bc = 0; bc < cols; bc++) {
      let vx = 0;
      let vy = 0;
      let vEnergy = 0;

      for (let dy = 0; dy < block; dy++) {
        const py = br * block + dy;
        for (let dx = 0; dx < block; dx++) {
          const px = bc * block + dx;
          const idx = py * w + px;
          const ix = gx[idx];
          const iy = gy[idx];
          vx += 2 * ix * iy;
          vy += ix * ix - iy * iy;
          vEnergy += ix * ix + iy * iy;
        }
      }

      const bIdx = br * cols + bc;
      const mag = Math.hypot(vx, vy);
      const coh = vEnergy > 1 ? Math.min(1, mag / vEnergy) : 0;
      blockCoherence[bIdx] = coh;

      const doubleAngle = Math.atan2(vx, vy);
      const ridgeTheta = 0.5 * doubleAngle + Math.PI / 2;
      rawCos[bIdx] = Math.cos(2 * ridgeTheta) * (0.2 + coh);
      rawSin[bIdx] = Math.sin(2 * ridgeTheta) * (0.2 + coh);
    }
  }

  const smoothTheta = new Float32Array(cols * rows);
  const orientationGrid: { cx: number; cy: number; theta: number; coherence: number }[] = [];
  for (let br = 0; br < rows; br++) {
    for (let bc = 0; bc < cols; bc++) {
      let sumC = 0;
      let sumS = 0;
      for (let dr = -1; dr <= 1; dr++) {
        const nr = Math.max(0, Math.min(rows - 1, br + dr));
        for (let dc = -1; dc <= 1; dc++) {
          const nc = Math.max(0, Math.min(cols - 1, bc + dc));
          const weight = dr === 0 && dc === 0 ? 4 : dr === 0 || dc === 0 ? 2 : 1;
          const nIdx = nr * cols + nc;
          sumC += rawCos[nIdx] * weight;
          sumS += rawSin[nIdx] * weight;
        }
      }
      let theta = 0.5 * Math.atan2(sumS, sumC);
      if (theta < 0) theta += Math.PI;
      const bIdx = br * cols + bc;
      smoothTheta[bIdx] = theta;

      if (br >= 2 && br <= 15 && bc >= 2 && bc <= 13) {
        orientationGrid.push({
          cx: (bc + 0.5) / cols,
          cy: (br + 0.5) / rows,
          theta,
          coherence: Number(blockCoherence[bIdx].toFixed(2)),
        });
      }
    }
  }

  const loopOffsets: ReadonlyArray<[number, number]> = [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [1, 0],
    [1, -1],
    [0, -1],
  ];

  const singularPoints: { type: 'core' | 'delta'; x: number; y: number; poincareIndex: number }[] = [];
  for (let br = 3; br <= rows - 4; br++) {
    for (let bc = 3; bc <= cols - 4; bc++) {
      const bIdx = br * cols + bc;
      if (blockCoherence[bIdx] < 0.14) continue;

      let angleSum = 0;
      for (let k = 0; k < 8; k++) {
        const [r1, c1] = loopOffsets[k];
        const [r2, c2] = loopOffsets[(k + 1) % 8];
        const a1 = smoothTheta[(br + r1) * cols + (bc + c1)];
        const a2 = smoothTheta[(br + r2) * cols + (bc + c2)];
        let diff = a2 - a1;
        if (diff > Math.PI / 2) diff -= Math.PI;
        if (diff < -Math.PI / 2) diff += Math.PI;
        angleSum += diff;
      }

      const poincare = angleSum / Math.PI;
      const cx = (bc + 0.5) / cols;
      const cy = (br + 0.5) / rows;
      if (poincare >= 0.42 && poincare <= 1.25) {
        const near = singularPoints.some(
          (p) => p.type === 'core' && Math.hypot(p.x - cx, p.y - cy) < 0.14
        );
        if (!near) {
          singularPoints.push({
            type: 'core',
            x: cx,
            y: cy,
            poincareIndex: Number(poincare.toFixed(2)),
          });
        }
      } else if (poincare <= -0.42 && poincare >= -1.25) {
        const near = singularPoints.some(
          (p) => p.type === 'delta' && Math.hypot(p.x - cx, p.y - cy) < 0.15
        );
        if (!near) {
          singularPoints.push({
            type: 'delta',
            x: cx,
            y: cy,
            poincareIndex: Number(poincare.toFixed(2)),
          });
        }
      }
    }
  }

  return {
    gx,
    gy,
    block,
    cols,
    rows,
    smoothTheta,
    orientationGrid,
    singularPoints,
  };
}

export function computeThumbPixelMetricsFromRgba(
  rawRgba: Uint8ClampedArray,
  w: number,
  h: number,
  detectedSource: 'photo' | 'ink-print',
  thumbSide: 'auto' | 'left' | 'right'
): PureThumbPixelMetrics {
  const n = w * h;
  const rgba = applyGrayWorldWhiteBalance(rawRgba, w, h);
  const skinModel = calibrateSkinChromaModel(rgba, w, h, [{ x: 0.5, y: 0.44 }]);

  const gray = new Float32Array(n);
  let sumLuma = 0;
  let bottomLeftFg = 0;
  let bottomRightFg = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[i] = luma;
      sumLuma += luma;

      if (y >= h * 0.62) {
        const fg =
          detectedSource === 'ink-print'
            ? luma < 175
            : isAdaptiveSkinPixel(r, g, b, skinModel);
        if (fg) {
          if (x < w * 0.45) bottomLeftFg++;
          else if (x > w * 0.55) bottomRightFg++;
        }
      }
    }
  }
  const meanLuma = sumLuma / n;

  // Chirality inference from lower thumb base mass asymmetry (Left thumb widens right toward palm web; Right widens left)
  let inferredSide: 'left' | 'right' | 'unknown' = 'unknown';
  if (thumbSide === 'left' || thumbSide === 'right') {
    inferredSide = thumbSide;
  } else {
    const totalBase = bottomLeftFg + bottomRightFg;
    if (totalBase > 40) {
      const asym = (bottomLeftFg - bottomRightFg) / totalBase;
      if (asym > 0.14) inferredSide = 'right';
      else if (asym < -0.14) inferredSide = 'left';
    }
  }

  const localNorm = applyLocalContrastNormalization(gray, w, h);
  const blurFine = boxBlurSeparable(gray, w, h, 1);
  const blurBroad = boxBlurSeparable(gray, w, h, 5);
  let valleyEnergySum = 0;
  for (let i = 0; i < n; i++) {
    valleyEnergySum += Math.abs(blurBroad[i] - blurFine[i]);
  }
  const ridgeContrastAvg = valleyEnergySum / n;

  const pass1 = computeOrientationAndSingularPoints(localNorm, w, h);
  const gaborField = applyDirectionalGaborPass(
    localNorm,
    w,
    h,
    pass1.smoothTheta,
    pass1.block,
    pass1.cols,
    pass1.rows
  );

  const { gx, gy, orientationGrid, singularPoints } = computeOrientationAndSingularPoints(
    gaborField,
    w,
    h
  );

  const cores = singularPoints.filter((p) => p.type === 'core');
  const deltas = singularPoints.filter((p) => p.type === 'delta');
  let coreDeltaRidgeCount = 0;
  if (cores.length > 0 && deltas.length > 0) {
    const c = cores[0];
    const d = deltas[0];
    const x1 = c.x * w;
    const y1 = c.y * h;
    const x2 = d.x * w;
    const y2 = d.y * h;
    const steps = Math.max(18, Math.round(Math.hypot(x2 - x1, y2 - y1)));
    let crossings = 0;
    let prevAbove = false;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = Math.max(0, Math.min(w - 1, Math.round(x1 + (x2 - x1) * t)));
      const py = Math.max(0, Math.min(h - 1, Math.round(y1 + (y2 - y1) * t)));
      const above = gaborField[py * w + px] > 128;
      if (s > 0 && above && !prevAbove) crossings++;
      prevAbove = above;
    }
    coreDeltaRidgeCount = Math.max(3, Math.min(26, crossings));
  }

  let tangentialScore = 0;
  let tangentialCount = 0;
  let steepSpireScore = 0;
  let steepCount = 0;
  let leftSlopeScore = 0;
  let rightSlopeScore = 0;

  for (const blk of orientationGrid) {
    const dx = blk.cx - 0.5;
    const dy = blk.cy - 0.44;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.08 && dist < 0.34) {
      let tangentAngle = Math.atan2(dy, dx) + Math.PI / 2;
      tangentAngle = ((tangentAngle % Math.PI) + Math.PI) % Math.PI;
      let diff = Math.abs(blk.theta - tangentAngle);
      if (diff > Math.PI / 2) diff = Math.PI - diff;
      tangentialScore += Math.cos(2 * diff) * blk.coherence;
      tangentialCount++;
    }

    if (Math.abs(blk.cx - 0.5) < 0.14 && blk.cy >= 0.28 && blk.cy <= 0.62) {
      if (Math.abs(blk.theta - Math.PI / 2) < 0.35) steepSpireScore += blk.coherence;
      steepCount++;
    }

    if (blk.cy >= 0.3 && blk.cy <= 0.62) {
      if (blk.cx < 0.45 && blk.theta < Math.PI / 2) leftSlopeScore += blk.coherence;
      if (blk.cx > 0.55 && blk.theta > Math.PI / 2) rightSlopeScore += blk.coherence;
    }
  }

  // Dual-arc Yava contour tracer
  const yStart = Math.round(h * 0.63);
  const yEnd = Math.round(h * 0.87);
  const xStart = Math.round(w * 0.24);
  const xEnd = Math.round(w * 0.76);

  let jointBestY = Math.round(h * 0.73);
  let bestRowEnergy = 0;
  for (let y = yStart; y < yEnd; y++) {
    let rowSum = 0;
    for (let x = xStart; x < xEnd; x++) {
      rowSum += Math.abs(gy[y * w + x]);
    }
    if (rowSum > bestRowEnergy) {
      bestRowEnergy = rowSum;
      jointBestY = y;
    }
  }

  const upperArc: NormalizedPt[] = [];
  const lowerArc: NormalizedPt[] = [];
  const gaps: number[] = [];

  for (let x = xStart; x <= xEnd; x += 6) {
    let bestU = jointBestY - 3;
    let bestUEnergy = -1;
    let bestL = jointBestY + 3;
    let bestLEnergy = -1;

    const uMin = Math.max(yStart, jointBestY - 14);
    const uMax = Math.max(uMin + 1, jointBestY - 1);
    for (let y = uMin; y <= uMax; y++) {
      const e = Math.abs(gy[y * w + x]);
      if (e > bestUEnergy) {
        bestUEnergy = e;
        bestU = y;
      }
    }

    const lMin = Math.min(yEnd - 1, jointBestY + 1);
    const lMax = Math.min(yEnd, jointBestY + 14);
    for (let y = lMin; y <= lMax; y++) {
      const e = Math.abs(gy[y * w + x]);
      if (e > bestLEnergy) {
        bestLEnergy = e;
        bestL = y;
      }
    }

    upperArc.push({ x: x / w, y: bestU / h });
    lowerArc.push({ x: x / w, y: bestL / h });
    gaps.push(Math.max(0, bestL - bestU));
  }

  const m = gaps.length;
  const midStart = Math.floor(m * 0.35);
  const midEnd = Math.ceil(m * 0.65);
  const centerGap =
    gaps.slice(midStart, midEnd).reduce((a, b) => a + b, 0) / Math.max(1, midEnd - midStart);
  const leftWingGap = (gaps[0] + (gaps[1] ?? gaps[0])) / 2;
  const rightWingGap = (gaps[m - 1] + (gaps[m - 2] ?? gaps[m - 1])) / 2;
  const wingAvg = (leftWingGap + rightWingGap) / 2;
  const bowedRatio = centerGap / Math.max(1.5, wingAvg);
  const closedLeft = leftWingGap <= centerGap * 0.72;
  const closedRight = rightWingGap <= centerGap * 0.72;

  let localMinima = 0;
  for (let i = 2; i < m - 2; i++) {
    if (gaps[i] < gaps[i - 1] && gaps[i] < gaps[i + 1] && gaps[i] < centerGap * 0.75) {
      localMinima++;
    }
  }

  const jointClarity = Math.min(40, Math.round((bestRowEnergy / Math.max(1, xEnd - xStart)) * 0.55));
  let yavaScore = 32 + jointClarity;
  let yavaEyeShape: PureThumbPixelMetrics['yavaInfo']['yavaEyeShape'] = 'linear-joint';
  if (centerGap >= 4.2 && closedLeft && closedRight) {
    yavaScore += 24;
    yavaEyeShape = localMinima >= 1 ? 'yava-mala' : 'purna-yava';
  } else if (centerGap >= 3.4 && (closedLeft || closedRight || bowedRatio >= 1.25)) {
    yavaScore += 14;
    yavaEyeShape = 'open-yava';
  } else {
    yavaScore += Math.min(8, Math.round(bowedRatio * 4));
    yavaEyeShape = 'linear-joint';
  }
  yavaScore = Math.max(28, Math.min(96, yavaScore));
  const yavaStatus: PureThumbPixelMetrics['yavaInfo']['yavaStatus'] =
    yavaEyeShape === 'purna-yava' || yavaEyeShape === 'yava-mala' || yavaScore >= 76
      ? 'clear'
      : yavaEyeShape === 'open-yava' || yavaScore >= 56
        ? 'partial'
        : 'none';

  // Structure metrics with adaptive skin model
  const bandWidth = (yFrac: number): number => {
    const y = Math.max(2, Math.min(h - 3, Math.round(h * yFrac)));
    let minX = w;
    let maxX = 0;
    let count = 0;
    for (let x = 4; x < w - 4; x++) {
      const o = (y * w + x) * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const fg =
        detectedSource === 'ink-print'
          ? luma < 175
          : isAdaptiveSkinPixel(r, g, b, skinModel);
      if (fg) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    return count > 8 ? maxX - minX : w * 0.48;
  };

  const wTop = bandWidth(0.18);
  const wMid = bandWidth(0.42);
  const wWaist = bandWidth(0.84);
  const tipRatio = wTop / Math.max(12, wMid);
  const tipShape = tipRatio < 0.72 ? 'conic' : tipRatio > 0.98 ? 'spatulate' : 'square';
  const waistType = wWaist / Math.max(12, wMid) < 0.86 ? 'waisted' : 'broad';

  let vertE = 0;
  let horizE = 0;
  let samples = 0;
  for (let y = Math.round(h * 0.78); y < Math.round(h * 0.95); y++) {
    for (let x = Math.round(w * 0.26); x < Math.round(w * 0.74); x++) {
      const idx = y * w + x;
      vertE += Math.abs(gx[idx]);
      horizE += Math.abs(gy[idx]);
      samples++;
    }
  }
  const ratioVH = vertE / Math.max(1, horizE);
  const avgEnergy = (vertE + horizE) / Math.max(1, samples);
  const baseLinesType =
    avgEnergy < 42
      ? 'calm-balanced'
      : ratioVH >= 1.12
        ? 'vertical-support'
        : ratioVH <= 0.88
          ? 'horizontal-cross'
          : 'calm-balanced';

  return {
    meanLuma,
    ridgeContrastAvg,
    gaborField,
    gx,
    gy,
    orientationGrid,
    singularPoints,
    coreDeltaRidgeCount,
    concentricIdx: tangentialCount > 0 ? tangentialScore / tangentialCount : 0,
    spireIdx: steepCount > 0 ? steepSpireScore / steepCount : 0,
    leftSlopeScore,
    rightSlopeScore,
    inferredSide,
    yavaInfo: {
      yavaStatus,
      yavaEyeShape,
      yavaScore,
      jointCenterY: jointBestY,
      yavaUpperArc: upperArc,
      yavaLowerArc: lowerArc,
    },
    structure: {
      tipShape,
      waistType,
      baseLinesType,
    },
  };
}

export interface PreScanQualityReport {
  passed: boolean;
  qualityScore: number; // 0..100
  sharpnessLaplacian: number;
  glareRatio: number; // 0..1
  darkShadowRatio: number; // 0..1
  orientationTiltPct: number; // 0..100
  meanLuma: number;
  issuesHi: string[];
  issuesEn: string[];
}

/**
 * Deterministic Pre-Analysis Image Quality Gate (Laplacian sharpness,
 * specular glare washout, underexposure dark-ratio, and framing balance).
 */
export function evaluatePreScanImageQuality(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  mode: 'palm' | 'thumb' | 'face' = 'palm'
): PreScanQualityReport {
  if (w < 8 || h < 8 || rgba.length < w * h * 4) {
    return {
      passed: false,
      qualityScore: 20,
      sharpnessLaplacian: 0,
      glareRatio: 0,
      darkShadowRatio: 1,
      orientationTiltPct: 0,
      meanLuma: 0,
      issuesHi: ['छवि आकार विश्लेषण के लिए बहुत छोटा है'],
      issuesEn: ['Image resolution is too small for reliable scanning'],
    };
  }

  let lumaSum = 0;
  let glareCount = 0;
  let darkCount = 0;
  let lapSum = 0;
  let leftEdgeEnergy = 0;
  let rightEdgeEnergy = 0;
  let totalSamples = 0;
  let lapSamples = 0;

  const lumaAt = (x: number, y: number): number => {
    const o = (y * w + x) * 4;
    return 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
  };

  for (let y = 1; y < h - 1; y += 2) {
    for (let x = 1; x < w - 1; x += 2) {
      const c = lumaAt(x, y);
      lumaSum += c;
      totalSamples++;
      if (c >= 246) glareCount++;
      if (c <= 26) darkCount++;

      const l = lumaAt(x - 1, y);
      const r = lumaAt(x + 1, y);
      const u = lumaAt(x, y - 1);
      const d = lumaAt(x, y + 1);
      const lap = Math.abs(4 * c - l - r - u - d);
      lapSum += lap;
      lapSamples++;

      if (x < w * 0.48) leftEdgeEnergy += Math.abs(r - l);
      else if (x > w * 0.52) rightEdgeEnergy += Math.abs(r - l);
    }
  }

  const meanLuma = totalSamples > 0 ? lumaSum / totalSamples : 0;
  const glareRatio = totalSamples > 0 ? glareCount / totalSamples : 0;
  const darkShadowRatio = totalSamples > 0 ? darkCount / totalSamples : 0;
  const sharpnessLaplacian = lapSamples > 0 ? lapSum / lapSamples : 0;

  const edgeTotal = leftEdgeEnergy + rightEdgeEnergy;
  const orientationTiltPct =
    edgeTotal > 1 ? Math.min(100, Math.round((Math.abs(leftEdgeEnergy - rightEdgeEnergy) / edgeTotal) * 100)) : 0;

  const minLap = mode === 'thumb' ? 7.5 : 6.0;
  const issuesHi: string[] = [];
  const issuesEn: string[] = [];

  let score = 84;
  if (sharpnessLaplacian < minLap) {
    const penalty = Math.min(34, Math.round((minLap - sharpnessLaplacian) * 6));
    score -= penalty;
    issuesHi.push('फ़ोटो हल्का धुंधला (Blur) है — कैमरा स्थिर रखकर दोबारा लें');
    issuesEn.push('Photo looks blurry — hold steady and tap to focus before capturing');
  } else if (sharpnessLaplacian > minLap * 2.1) {
    score += 8;
  }

  if (glareRatio > 0.14) {
    score -= Math.min(26, Math.round((glareRatio - 0.1) * 120));
    issuesHi.push('तेज़ चमक / फ़्लैश प्रतिबिंब (Glare) है — सीधी लाइट हटाकर प्राकृतिक रोशनी में लें');
    issuesEn.push('Harsh specular glare detected — avoid direct flash and use soft daylight');
  }

  if (darkShadowRatio > 0.5 || meanLuma < 42) {
    score -= 26;
    issuesHi.push('रोशनी बहुत कम / गहरी छाया है — उजाले में फ़ोटो लें');
    issuesEn.push('Image is too dark/underexposed — move into brighter even light');
  } else if (meanLuma > 234) {
    score -= 22;
    issuesHi.push('फ़ोटो ओवर-एक्सपोज़्ड है — सीधी धूप/तेज़ बल्ब से बचें');
    issuesEn.push('Image is overexposed — reduce harsh direct light');
  }

  if (orientationTiltPct > 55) {
    score -= 10;
    issuesHi.push('फ़्रेम एक तरफ़ अधिक झुका है — विषय को मध्य में सीधा रखें');
    issuesEn.push('Subject appears off-center or tilted — center upright inside the guide');
  }

  const qualityScore = Math.max(12, Math.min(98, Math.round(score)));
  const passed = issuesEn.length === 0 && qualityScore >= 48;

  return {
    passed,
    qualityScore,
    sharpnessLaplacian: Number(sharpnessLaplacian.toFixed(2)),
    glareRatio: Number(glareRatio.toFixed(3)),
    darkShadowRatio: Number(darkShadowRatio.toFixed(3)),
    orientationTiltPct,
    meanLuma: Math.round(meanLuma),
    issuesHi,
    issuesEn,
  };
}

export function evaluateImageElementQuality(
  img: HTMLImageElement,
  mode: 'palm' | 'thumb' | 'face' = 'palm'
): PreScanQualityReport {
  if (typeof document === 'undefined') {
    return {
      passed: true,
      qualityScore: 80,
      sharpnessLaplacian: 14,
      glareRatio: 0,
      darkShadowRatio: 0,
      orientationTiltPct: 10,
      meanLuma: 128,
      issuesHi: [],
      issuesEn: [],
    };
  }
  const natW = img.naturalWidth || img.width || 240;
  const natH = img.naturalHeight || img.height || 240;
  const scale = Math.min(1, 240 / Math.max(natW, natH));
  const w = Math.max(32, Math.round(natW * scale));
  const h = Math.max(32, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      passed: true,
      qualityScore: 75,
      sharpnessLaplacian: 12,
      glareRatio: 0,
      darkShadowRatio: 0,
      orientationTiltPct: 10,
      meanLuma: 128,
      issuesHi: [],
      issuesEn: [],
    };
  }
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  return evaluatePreScanImageQuality(data, w, h, mode);
}


/* ---- फ़ोटो पढ़ने लायक है या नहीं ---- */

/** 0 = साफ़, 1 = बहुत धुंधली। फ़ोटो को और धुंधला करने पर जितना कम फ़र्क पड़े, वह पहले से उतनी धुंधली है (Crété 2007) */
export function blurAmount(rgba: ArrayLike<number>, w: number, h: number): number {
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  const along = (stride: number, lines: number, step: number, len: number) => {
    let total = 0;
    let lost = 0;
    const row = new Float32Array(len);
    const soft = new Float32Array(len);
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < len; i++) row[i] = g[l * step + i * stride];
      for (let i = 0; i < len; i++) {
        let sum = 0;
        for (let k = -4; k <= 4; k++) sum += row[Math.min(len - 1, Math.max(0, i + k))];
        soft[i] = sum / 9;
      }
      for (let i = 1; i < len; i++) {
        const d = Math.abs(row[i] - row[i - 1]);
        total += d;
        lost += Math.max(0, d - Math.abs(soft[i] - soft[i - 1]));
      }
    }
    return total > 0 ? (total - lost) / total : 1;
  };
  return Math.max(along(1, h, w, w), along(w, w, 1, h));
}

export type PhotoFault = 'blurry' | 'dark' | 'bright';
/** 11 आम तस्वीरों पर नापा: साफ़ 0.17-0.38, हल्की धुंधली 0.24-0.46, ज़्यादा धुंधली 0.43-0.74। शक का फ़ायदा फ़ोटो को। */
const BLUR_LIMIT = 0.5;
export function photoFault(rgba: ArrayLike<number>, w: number, h: number): PhotoFault | null {
  let luma = 0;
  for (let i = 0; i < w * h; i++) luma += 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  luma /= Math.max(1, w * h);
  if (luma < 36) return 'dark';
  if (luma > 240) return 'bright';
  return blurAmount(rgba, w, h) > BLUR_LIMIT ? 'blurry' : null;
}
export function imageFault(img: HTMLImageElement): PhotoFault | null {
  if (typeof document === 'undefined') return null;
  const [nw, nh] = [img.naturalWidth || img.width, img.naturalHeight || img.height];
  const scale = Math.min(1, 480 / Math.max(nw, nh, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(32, Math.round(nw * scale));
  canvas.height = Math.max(32, Math.round(nh * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return photoFault(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
}
export const FAULT_TEXT: Record<PhotoFault, readonly [string, string]> = {
  blurry: ['फ़ोटो धुंधली है, इसलिए इससे कोई नतीजा नहीं निकाला। हाथ और फ़ोन स्थिर रखकर दोबारा लें।', 'The photo is blurry, so no result was made from it. Keep still and take it again.'],
  dark: ['फ़ोटो में बहुत अँधेरा है, इसलिए इससे कोई नतीजा नहीं निकाला। उजाले में दोबारा लें।', 'The photo is too dark, so no result was made from it. Take it again in good light.'],
  bright: ['फ़ोटो में बहुत तेज़ रोशनी है, इसलिए इससे कोई नतीजा नहीं निकाला। सीधी रोशनी से हटकर दोबारा लें।', 'The photo is too bright, so no result was made from it. Take it again away from direct light.'],
};
