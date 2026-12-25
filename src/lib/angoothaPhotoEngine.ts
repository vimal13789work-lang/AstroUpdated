import { addOwned, announceScansChanged, keepUseful, ownedBy, photoId, readActiveProfileId, stillHeld, uniqueSamples } from './scanOwner';
import { thumbProgress } from './photoCompleteness';
import { attachThumbPlain, type PlainReading, withPlain } from './plainReading';
/**
 * 100% Offline Pure-TypeScript Angootha Shastra (Thumbprint Ridge & Yava) Engine
 *
 * Inspired by public-domain NIST PCASYS / Poincaré Index fingerprint topology
 * and directional Gabor ridge enhancement, implemented natively in TypeScript on
 * HTML5 Canvas with zero external WASM, zero third-party fees, and zero network calls.
 *
 * Capabilities:
 * - Auto-crop & principal-axis auto-tilt alignment (skin chroma mask or ink-on-paper mask)
 * - Optional interactive crop box (normalized 0..1)
 * - Local CLAHE-style contrast normalization + directional Gabor ridge filtering
 * - Poincaré Index Core & Delta detection + Core-to-Delta ridge count
 * - Loop direction (Antarmukhi Radial vs Bahirmukhi Ulnar) & Double-Loop Twin Whorl
 * - Dual-Arc Yava (Barley Eye) closed-contour verification (Purna / Yava-Mala / Open / Linear)
 * - Thumb Tip Shape (Conic / Square / Spatulate), Waist Geometry & Base Phalanx lines
 * - Left (Innate) vs. Right (Active Karma) thumb comparison
 */

import {
  getRecommendedThumbPattern,
  THUMB_PATTERNS,
  type ThumbPatternId,
} from './bhavishyaVidyaEngine';
import type { KundaliData } from './vedicKundali';
import type { AppLanguageMode } from './i18n';
import {
  applyGrayWorldWhiteBalance,
  calibrateSkinChromaModel,
  computeThumbPixelMetricsFromRgba,
  evaluateImageElementQuality,
  isAdaptiveSkinPixel,
  type PreScanQualityReport,
  type PureThumbPixelMetrics,
} from './cvCalibration';
import {
  deleteScanArtifactIdb,
  loadScanArtifactIdb,
  saveScanArtifactIdb,
} from './astropiIndexedDb';
import { runThumbPixelAnalysisInWorker } from './cvWorkerClient';
import { readThumbRidges, type ThumbRidgeReading } from './thumbRidges';

export type ThumbCaptureSource = 'auto' | 'photo' | 'ink-print';
export type ThumbHandSide = 'auto' | 'left' | 'right';
export type ThumbFlexibility = 'unspecified' | 'supple' | 'firm';

export interface ThumbCropBox {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  size: number; // normalized width/height fraction 0.35..1
}

export interface SingularPoint {
  type: 'core' | 'delta';
  x: number; // normalized 0..1 on aligned frame
  y: number; // normalized 0..1 on aligned frame
  poincareIndex: number;
}

export interface OrientationBlock {
  cx: number; // normalized 0..1
  cy: number; // normalized 0..1
  theta: number; // ridge angle in radians [0, PI)
  coherence: number; // 0..1
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface AngoothaAnalysisResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  isValidThumb: boolean;
  detectedSource: 'photo' | 'ink-print';
  thumbSide: 'left' | 'right' | 'unknown';
  flexibility: ThumbFlexibility;
  tiltCorrectionDeg: number;
  autoCropped: boolean;
  imageQualityScore: number; // 0..100
  qualityScore?: number;
  preScanGate?: PreScanQualityReport;
  multiFrameCount?: number;
  qualityNote: string;
  primaryPattern: ThumbPatternId;
  patternConfidence: number; // 0..100
  secondaryPattern: ThumbPatternId;
  patternSubTypeHi: string;
  patternSubTypeEn: string;
  loopDirection: 'radial' | 'ulnar' | 'balanced';
  coreDeltaRidgeCount: number;
  yavaStatus: 'clear' | 'partial' | 'none';
  yavaEyeShape: 'purna-yava' | 'yava-mala' | 'open-yava' | 'linear-joint';
  yavaScore: number; // 0..100
  yavaUpperArc: NormalizedPoint[];
  yavaLowerArc: NormalizedPoint[];
  tipShape: 'conic' | 'square' | 'spatulate';
  waistType: 'waisted' | 'broad';
  baseLinesType: 'vertical-support' | 'horizontal-cross' | 'calm-balanced';
  willpowerPct: number; // Top phalanx proportion
  logicPct: number; // Lower/middle phalanx proportion
  ridgeDensityScore: number; // 0..100
  coresCount: number;
  deltasCount: number;
  singularPoints: SingularPoint[];
  orientationGrid: OrientationBlock[];
  alignedDataUrl: string;
  gaborDataUrl: string;
  headline: string;
  ridgeSummary: string;
  yavaSummary: string;
  phalanxSummary: string;
  structureSummary: string;
  /** जितनी फ़ोटो मिलाकर यह नतीजा बना, उन सबका सार */
  samples?: ThumbSample[];
  kundaliCorrelation: string;
  disclaimer: string;
}

/** जोड़ और बनावट वाला हिस्सा: जिस फ़ोटो में जोड़ साफ़ दिखे, वहीं से लिया जाता है */
export type ThumbJointPart = Pick<
  AngoothaAnalysisResult,
  | 'yavaStatus' | 'yavaEyeShape' | 'yavaScore' | 'yavaUpperArc' | 'yavaLowerArc' | 'yavaSummary' | 'tipShape' | 'waistType'
  | 'baseLinesType' | 'willpowerPct' | 'logicPct' | 'phalanxSummary' | 'structureSummary'
>;

export interface ThumbSample {
  id: string;
  quality: number;
  /** महीन रेखाएँ दिखीं */
  ridges: boolean;
  pattern: ThumbPatternId;
  confidence: number;
  /** जोड़ के नीचे तक पूरा अंगूठा दिखा */
  joint: ThumbJointPart | null;
  /** अंगूठे का सिरा कटा नहीं है */
  tip: boolean;
}

const jointPart = (r: AngoothaAnalysisResult): ThumbJointPart => ({
  yavaStatus: r.yavaStatus, yavaEyeShape: r.yavaEyeShape, yavaScore: r.yavaScore, yavaUpperArc: r.yavaUpperArc, yavaLowerArc: r.yavaLowerArc,
  yavaSummary: r.yavaSummary, tipShape: r.tipShape, waistType: r.waistType, baseLinesType: r.baseLinesType, willpowerPct: r.willpowerPct,
  logicPct: r.logicPct, phalanxSummary: r.phalanxSummary, structureSummary: r.structureSummary,
});

export const MAX_THUMB_PHOTOS = 10;

/** एक ही अंगूठे की कई फ़ोटो: पैटर्न साफ़ छाप वाली फ़ोटो के वोट से, जोड़ और यव उस फ़ोटो से जिसमें जोड़ दिखे */
const thumbPattern = (samples: ThumbSample[]) => {
  const tally = new Map<ThumbPatternId, number>();
  for (const s of samples) if (s.ridges) tally.set(s.pattern, (tally.get(s.pattern) ?? 0) + s.confidence);
  return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
};

export function mergeThumbPhotos(all: AngoothaAnalysisResult[]): AngoothaAnalysisResult {
  const samples = keepUseful(uniqueSamples(all.flatMap((r) => r.samples ?? []), 40, (x) => [x.joint ? 'joint' : '', x.tip ? 'tip' : '', x.ridges ? `ridges ${x.pattern}` : ''].filter(Boolean)), (list) => `${thumbProgress(list)}${thumbPattern(list)}`).slice(0, MAX_THUMB_PHOTOS);
  const list = stillHeld(all, samples);
  if (samples.length < 2) return { ...list[0], samples };
  const pattern = thumbPattern(samples);
  const base = [...list].sort(
    (a, b) =>
      Number(b.isValidThumb && b.primaryPattern === pattern) - Number(a.isValidThumb && a.primaryPattern === pattern) ||
      b.patternConfidence - a.patternConfidence
  )[0];
  const joint = [...samples].filter((s) => s.joint).sort((a, b) => b.quality - a.quality)[0]?.joint;
  return {
    ...base,
    ...(joint ?? {}),
    qualityScore: base.imageQualityScore,
    multiFrameCount: samples.length,
    samples,
    plain: undefined,
  };
}

/**
 * Multi-Frame Averaging: blends 2+ thumb frame analyses into stabilized Yava, ridge density, and quality scores.
 */
export function averageAngoothaResults(
  frames: AngoothaAnalysisResult[]
): AngoothaAnalysisResult {
  if (frames.length === 0) {
    throw new Error('Cannot average empty thumb frames');
  }
  if (frames.length === 1) {
    return frames[0];
  }
  const sorted = [...frames].sort((a, b) => b.imageQualityScore - a.imageQualityScore);
  const best = sorted[0];
  const avg = (vals: number[]) =>
    Math.round(vals.reduce((s, v) => s + v, 0) / Math.max(1, vals.length));

  const avgQuality = avg(frames.map((f) => f.imageQualityScore));
  const avgWill = avg(frames.map((f) => f.willpowerPct));

  const averaged: AngoothaAnalysisResult = {
    ...best,
    imageQualityScore: avgQuality,
    qualityScore: avgQuality,
    multiFrameCount: frames.length,
    yavaScore: avg(frames.map((f) => f.yavaScore)),
    ridgeDensityScore: avg(frames.map((f) => f.ridgeDensityScore)),
    patternConfidence: avg(frames.map((f) => f.patternConfidence)),
    coreDeltaRidgeCount: avg(frames.map((f) => f.coreDeltaRidgeCount)),
    willpowerPct: avgWill,
    logicPct: Math.max(0, 100 - avgWill),
  };
  return withPlain(attachThumbPlain, averaged);
}

export interface SavedAngoothaReading {
  id: string;
  /** किस व्यक्ति का स्कैन */
  profileId?: string;
  artifactKey?: string;
  createdAt: string;
  sourceMode: ThumbCaptureSource;
  thumbSide: ThumbHandSide;
  languageMode: AppLanguageMode;
  thumbnailDataUrl: string;
  result: AngoothaAnalysisResult;
}

export interface DualThumbComparisonResult {
  headline: string;
  summary: string;
  patternEvolution: string;
  yavaComparison: string;
  willpowerShiftNote: string;
  karmaHighlights: string[];
}

export const ANGOOTHA_ENGINE_INFO = [
  {
    name: 'Auto-Crop, Tilt & Gabor Ridge Engine',
    license: 'In-House Pure TS · Free & Offline',
    detailHi:
      'त्वचा/स्याही मास्क से अंगूठे को स्वतः क्रॉप व सीधा कर स्थानीय कंट्रास्ट व दिशात्मक Gabor फ़िल्टर से टूटी रिजों को जोड़ता है।',
    detailEn:
      'Auto-isolates and uprights the thumb pad, normalizes uneven lighting, and applies directional Gabor filtering to sharpen ridges.',
  },
  {
    name: 'Poincaré Topology & Dual-Arc Yava Tracer',
    license: 'NIST PCASYS Inspired · Free & Offline',
    detailHi:
      'कोर-डेल्टा रिज गणना, अंतर्मुखी/बहिर्मुखी शंख दिशा, द्वि-चक्र, पूर्ण यव बंध और शीर्ष/कमर संरचना का विश्लेषण करता है।',
    detailEn:
      'Extracts Core-to-Delta ridge count, Radial/Ulnar loop flow, Twin-Whorls, closed Yava joint arcs, and tip/waist proportions.',
  },
] as const;

function pick<T>(mode: AppLanguageMode, hi: T, en: T, hinglish?: T): T {
  if (mode === 'en') return en;
  if (mode === 'hinglish' && hinglish !== undefined) return hinglish;
  return hi;
}

function boxBlurSeparable(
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

/**
 * Step 1: Extract manual crop or auto-crop + principal-axis tilt alignment
 */
function prepareAlignedThumbCanvas(
  img: HTMLImageElement,
  sourceMode: ThumbCaptureSource,
  cropBox?: ThumbCropBox
): {
  canvas: HTMLCanvasElement;
  detectedSource: 'photo' | 'ink-print';
  tiltCorrectionDeg: number;
  autoCropped: boolean;
  skinRatio: number;
  ridges: ThumbRidgeReading;
  jointVisible: boolean;
  tipVisible: boolean;
  photo: string;
} {
  const OUT_W = 192;
  const OUT_H = 240;

  // असली फ़ोटो का चुना हुआ हिस्सा, अनुपात बिगाड़े बिना
  const nw = img.naturalWidth || OUT_W;
  const nh = img.naturalHeight || OUT_H;
  const sx = cropBox ? Math.max(0, Math.min(nw - 10, cropBox.x * nw)) : 0;
  const sy = cropBox ? Math.max(0, Math.min(nh - 10, cropBox.y * nh)) : 0;
  const sw = cropBox ? Math.max(10, Math.min(nw - sx, cropBox.size * nw)) : nw;
  const sh = cropBox ? Math.max(10, Math.min(nh - sy, cropBox.size * nh)) : nh;
  const k = 260 / Math.max(sw, sh);
  const w = Math.max(24, Math.round(sw * k));
  const h = Math.max(24, Math.round(sh * k));

  const probe = document.createElement('canvas');
  probe.width = w;
  probe.height = h;
  const pCtx = probe.getContext('2d');
  if (!pCtx) throw new Error('Canvas unavailable for thumb analysis');
  pCtx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const rgba = applyGrayWorldWhiteBalance(pCtx.getImageData(0, 0, w, h).data, w, h);
  const n = w * h;
  const luma = new Float32Array(n);
  let paper = 0;
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (luma[i] > 185 && Math.abs(r - g) < 16 && Math.abs(g - b) < 16) paper++;
  }
  const detectedSource: 'photo' | 'ink-print' = sourceMode !== 'auto' ? sourceMode : paper / n > 0.34 ? 'ink-print' : 'photo';

  const skinModel = calibrateSkinChromaModel(rgba, w, h, [{ x: 0.5, y: 0.44 }]);
  // धूसर दीवार भी कभी त्वचा जैसी लगती है; लाली दो साफ़ हिस्सों में बँटे तो लाल वाला हिस्सा ही अंगूठा है
  const plain = pCtx.getImageData(0, 0, w, h).data;
  const red = new Float32Array(n);
  for (let i = 0; i < n; i++) red[i] = ((plain[i * 4] - plain[i * 4 + 1]) * 100) / Math.max(40, plain[i * 4] + plain[i * 4 + 1] + plain[i * 4 + 2]);
  const redCut = detectedSource === 'photo' ? otsuCut(red) : null;

  const raw = new Uint8Array(n);
  let skinPixels = 0;
  for (let i = 0; i < n; i++) {
    const skin = isAdaptiveSkinPixel(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2], skinModel);
    if (skin) skinPixels++;
    raw[i] = (detectedSource === 'ink-print' ? luma[i] < 172 : redCut !== null ? red[i] > redCut : skin) ? 1 : 0;
  }
  // स्याही की लकीरों के बीच की ख़ाली जगह भरें, फिर बीच वाला सबसे बड़ा टुकड़ा लें
  const mask = largestBlob(detectedSource === 'ink-print' ? closeMask(raw, w, h, 5) : closeMask(raw, w, h, 2), w, h);

  let fg = 0;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    fg++;
    mx += i % w;
    my += Math.floor(i / w);
  }
  mx = fg ? mx / fg : w / 2;
  my = fg ? my / fg : h / 2;
  let mu20 = 0;
  let mu02 = 0;
  let mu11 = 0;
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    const dx = (i % w) - mx;
    const dy = Math.floor(i / w) - my;
    mu20 += dx * dx;
    mu02 += dy * dy;
    mu11 += dx * dy;
  }
  let tiltDeg = 0;
  // गोल छाप की कोई लंबाई की दिशा नहीं होती, वहाँ घुमाना ग़लत होगा
  const spread = Math.hypot(mu20 - mu02, 2 * mu11) / Math.max(1, mu20 + mu02);
  if (fg > 250 && spread > 0.16) {
    const deg = (-0.5 * Math.atan2(2 * mu11, mu02 - mu20) * 180) / Math.PI;
    if (Math.abs(deg) > 2.5 && Math.abs(deg) <= 40) tiltDeg = Math.round(deg * 10) / 10;
  }

  // सीधा करने के बाद अंगूठे का सिरा और चौड़ाई
  const rad = (-tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const turned = new Map<number, [number, number]>();
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    const dx = (i % w) - mx;
    const dy = Math.floor(i / w) - my;
    const X = dx * cos - dy * sin;
    const Y = Math.round(dx * sin + dy * cos);
    const row = turned.get(Y);
    if (!row) turned.set(Y, [X, X]);
    else {
      if (X < row[0]) row[0] = X;
      if (X > row[1]) row[1] = X;
    }
  }
  const lines = [...turned.entries()].sort((a, b) => a[0] - b[0]);
  const autoCropped = !cropBox && fg / n > 0.03 && fg / n < 0.92 && lines.length > 20;
  // निकालने का चौकोर, अनुपात 192:240
  let jointVisible = false;
  // सबसे ऊपर की कतार में कुछ ही पिक्सेल हों तो सिरा फ़्रेम के अंदर है
  let topEdge = 0;
  for (let x = 0; x < w; x++) if (mask[w + x]) topEdge++;
  const tipVisible = fg > 0 && topEdge < w * 0.05;
  let cropX = -w / 2 + (w / 2 - mx);
  let cropY = -h / 2 + (h / 2 - my);
  let cropW = Math.max(w, (h * OUT_W) / OUT_H);
  if (autoCropped) {
    const top = lines[0][0];
    const bottom = lines[lines.length - 1][0];
    const upper = lines.slice(0, Math.max(8, Math.round(lines.length * 0.6)));
    const widths = upper.map(([, [a, b]]) => b - a).sort((a, b) => a - b);
    const wide = Math.max(8, widths[Math.floor(widths.length * 0.75)]);
    const body = upper.filter(([, [a, b]]) => b - a > wide * 0.75);
    const midX = body.reduce((t, [, [a, b]]) => t + (a + b) / 2, 0) / Math.max(1, body.length);
    if (detectedSource === 'ink-print') {
      cropW = Math.max(wide * 1.12, (((bottom - top) * OUT_W) / OUT_H) * 1.1);
      cropY = (top + bottom) / 2 - (cropW * OUT_H) / OUT_W / 2;
    } else {
      // सिरे से जोड़ के ज़रा नीचे तक: चौड़ाई का क़रीब 1.8 गुना
      // पहले पोर की लंबाई चौड़ाई की क़रीब 1.3 गुना; जोड़ दिखने के लिए इससे आगे तक चाहिए
      jointVisible = bottom - top >= wide * 1.55;
      cropW = wide * 1.45;
      cropY = top - wide * 0.08;
    }
    cropX = midX - cropW / 2;
  }

  const cut = (outW: number, outH: number, boxX: number, boxY: number, boxW: number) => {
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const x = c.getContext('2d');
    if (!x) return null;
    x.fillStyle = detectedSource === 'ink-print' ? '#F8F7F4' : '#1A1614';
    x.fillRect(0, 0, outW, outH);
    x.imageSmoothingQuality = 'high';
    const z = outW / boxW; // probe पिक्सेल से output
    x.translate(-boxX * z, -boxY * z);
    x.rotate(rad);
    x.scale(z, z);
    x.translate(-mx, -my);
    x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return { c, x };
  };

  const main = cut(OUT_W, OUT_H, cropX, cropY, cropW);

  // पैटर्न के लिए सिर्फ़ गद्दी (पहला पोर), असली फ़ोटो की बारीकी से
  const PAD_W = 256;
  const PAD_H = 320;
  const pad = cut(PAD_W, PAD_H, cropX + cropW * (detectedSource === 'photo' ? 0.13 : 0), cropY, cropW * (detectedSource === 'photo' ? 0.74 : 1));
  let ridges: ThumbRidgeReading = { visible: false, visibleRatio: 0, pattern: 'seep', confidence: 0, opens: 'none', doubleCore: false, points: [] };
  if (pad) {
    const px = applyGrayWorldWhiteBalance(pad.x.getImageData(0, 0, PAD_W, PAD_H).data, PAD_W, PAD_H);
    const g = new Float32Array(PAD_W * PAD_H);
    const m = new Uint8Array(PAD_W * PAD_H);
    const local = calibrateSkinChromaModel(px, PAD_W, PAD_H, [{ x: 0.5, y: 0.44 }]);
    for (let i = 0; i < g.length; i++) {
      g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
      m[i] = (detectedSource === 'ink-print' ? g[i] < 172 : isAdaptiveSkinPixel(px[i * 4], px[i * 4 + 1], px[i * 4 + 2], local)) ? 1 : 0;
    }
    // जोड़ की लकीर गद्दी में न आए
    if (detectedSource === 'photo') m.fill(0, PAD_W * Math.round(PAD_H * 0.94));
    ridges = readThumbRidges(g, largestBlob(closeMask(m, PAD_W, PAD_H, 7), PAD_W, PAD_H), PAD_W, PAD_H);
    // बिंदु दिखाने वाली सीधी फ़ोटो के हिसाब से
    const f = detectedSource === 'photo' ? 0.74 : 1;
    const o = detectedSource === 'photo' ? 0.13 : 0;
    ridges = { ...ridges, points: ridges.points.map((p) => ({ ...p, x: o + p.x * f, y: p.y * f })) };
  }

  return {
    canvas: main?.c ?? probe,
    detectedSource,
    tiltCorrectionDeg: tiltDeg,
    autoCropped,
    skinRatio: Math.max(skinPixels, detectedSource === 'photo' ? fg : 0) / n,
    ridges,
    jointVisible,
    tipVisible,
    photo: photoId(img),
  };
}

/** मान दो साफ़ गुटों में बँटें तो बीच की सीमा, नहीं तो null */
function otsuCut(v: Float32Array): number | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of v) {
    if (x < lo) lo = x;
    if (x > hi) hi = x;
  }
  if (hi - lo < 3) return null;
  const bins = new Float64Array(64);
  for (const x of v) bins[Math.min(63, Math.floor(((x - lo) / (hi - lo)) * 64))]++;
  let sum = 0;
  let sq = 0;
  bins.forEach((c, i) => {
    sum += c * i;
    sq += c * i * i;
  });
  const mean = sum / v.length;
  const variance = sq / v.length - mean * mean;
  let w0 = 0;
  let s0 = 0;
  let best = 0;
  let cut = 0;
  for (let i = 0; i < 63; i++) {
    w0 += bins[i];
    s0 += bins[i] * i;
    const w1 = v.length - w0;
    if (!w0 || !w1) continue;
    const between = (w0 * w1 * (s0 / w0 - (sum - s0) / w1) ** 2) / v.length ** 2;
    if (between > best) {
      best = between;
      cut = i;
    }
  }
  return best / Math.max(1e-6, variance) > 0.7 ? lo + ((cut + 1) / 64) * (hi - lo) : null;
}

function closeMask(m: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const pass = (src: Uint8Array, want: 0 | 1) => {
    const run = (get: (i: number, j: number) => number, set: (i: number, j: number, v: number) => void, a: number, b: number) => {
      for (let i = 0; i < a; i++) {
        let last = -1e9;
        const near = new Uint8Array(b);
        for (let j = 0; j < b; j++) {
          if (get(i, j) === want) last = j;
          if (j - last <= r) near[j] = 1;
        }
        last = 1e9;
        for (let j = b - 1; j >= 0; j--) {
          if (get(i, j) === want) last = j;
          if (last - j <= r) near[j] = 1;
        }
        for (let j = 0; j < b; j++) set(i, j, near[j] ? want : 1 - want);
      }
    };
    const t = new Uint8Array(src.length);
    run((y, x) => src[y * w + x], (y, x, v) => (t[y * w + x] = v), h, w);
    const o = new Uint8Array(src.length);
    run((x, y) => t[y * w + x], (x, y, v) => (o[y * w + x] = v), w, h);
    return o;
  };
  return pass(pass(m, 1), 0);
}

/** सबसे बड़ा जुड़ा हुआ टुकड़ा; बीच के पास वाले को बढ़त */
function largestBlob(m: Uint8Array, w: number, h: number): Uint8Array {
  const label = new Int32Array(w * h);
  const stack: number[] = [];
  let best = 0;
  let bestScore = 0;
  let id = 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || label[i]) continue;
    id++;
    let score = 0;
    label[i] = id;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % w;
      const y = (p - x) / w;
      score += Math.abs(x / w - 0.5) < 0.25 && Math.abs(y / h - 0.5) < 0.3 ? 2 : 1;
      if (x > 0 && m[p - 1] && !label[p - 1]) { label[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && m[p + 1] && !label[p + 1]) { label[p + 1] = id; stack.push(p + 1); }
      if (y > 0 && m[p - w] && !label[p - w]) { label[p - w] = id; stack.push(p - w); }
      if (y < h - 1 && m[p + w] && !label[p + w]) { label[p + w] = id; stack.push(p + w); }
    }
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return m.map((_, i) => (best && label[i] === best ? 1 : 0));
}

/**
 * Step 2: Local CLAHE-style contrast normalization
 */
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

/**
 * Step 3: Directional Gabor-Style Enhancement along local ridge tangent
 * Connects broken skin ridges and cleans smudged ink prints.
 */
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
      // Ridge direction (cosT, sinT) and normal across ridge (-sinT, cosT)
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let acc = 0;
      let wSum = 0;

      // 2D rotated Gabor stencil (-2..2 along ridge, -2..2 across ridge)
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

function buildGaborVisualDataUrl(gaborField: Float32Array, w: number, h: number): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const imgData = ctx.createImageData(w, h);
  const dst = imgData.data;
  for (let i = 0; i < w * h; i++) {
    const v = gaborField[i];
    const darkInk = Math.max(0, Math.min(255, 245 - (v - 75) * 1.45));
    const o = i * 4;
    // Warm parchment/sepia ink tone
    dst[o] = Math.round(Math.max(24, Math.min(248, 250 - darkInk * 0.84)));
    dst[o + 1] = Math.round(Math.max(20, Math.min(240, 242 - darkInk * 0.91)));
    dst[o + 2] = Math.round(Math.max(16, Math.min(226, 226 - darkInk * 0.98)));
    dst[o + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

function computeOrientationAndSingularPoints(
  field: Float32Array,
  w: number,
  h: number
): {
  gx: Float32Array;
  gy: Float32Array;
  block: number;
  cols: number;
  rows: number;
  smoothTheta: Float32Array;
  blockCoherence: Float32Array;
  orientationGrid: OrientationBlock[];
  singularPoints: SingularPoint[];
} {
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
  const cols = Math.floor(w / block); // 16
  const rows = Math.floor(h / block); // 20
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
  const orientationGrid: OrientationBlock[] = [];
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

  const singularPoints: SingularPoint[] = [];
  for (let br = 3; br <= 13; br++) {
    for (let bc = 3; bc <= 12; bc++) {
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
    blockCoherence,
    orientationGrid,
    singularPoints,
  };
}

/**
 * Count ridge crest crossings along line between Core and Delta
 */
function countCoreToDeltaRidges(
  gaborField: Float32Array,
  w: number,
  h: number,
  cores: SingularPoint[],
  deltas: SingularPoint[]
): number {
  if (cores.length === 0 || deltas.length === 0) return 0;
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

  return Math.max(3, Math.min(26, crossings));
}

/**
 * Dual-Arc Closed-Contour Yava Joint Tracer
 * Separately locates upper & lower joint creases per column and verifies whether they bow open
 * in the middle and rejoin cleanly at left & right wings (Purna Yava vs Open vs Linear).
 */
function traceYavaJointContour(
  gy: Float32Array,
  w: number,
  h: number
): {
  yavaStatus: AngoothaAnalysisResult['yavaStatus'];
  yavaEyeShape: AngoothaAnalysisResult['yavaEyeShape'];
  yavaScore: number;
  jointCenterY: number;
  yavaUpperArc: NormalizedPoint[];
  yavaLowerArc: NormalizedPoint[];
} {
  const yStart = Math.round(h * 0.63);
  const yEnd = Math.round(h * 0.87);
  const xStart = Math.round(w * 0.24);
  const xEnd = Math.round(w * 0.76);

  // Locate main horizontal joint row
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

  const upperArc: NormalizedPoint[] = [];
  const lowerArc: NormalizedPoint[] = [];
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

  // Detect bimodal gap (Yava-Mala double barley chain)
  let localMinima = 0;
  for (let i = 2; i < m - 2; i++) {
    if (gaps[i] < gaps[i - 1] && gaps[i] < gaps[i + 1] && gaps[i] < centerGap * 0.75) {
      localMinima++;
    }
  }

  const jointClarity = Math.min(40, Math.round((bestRowEnergy / Math.max(1, xEnd - xStart)) * 0.55));
  let yavaScore = 32 + jointClarity;
  let yavaEyeShape: AngoothaAnalysisResult['yavaEyeShape'] = 'linear-joint';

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
  const yavaStatus: AngoothaAnalysisResult['yavaStatus'] =
    yavaEyeShape === 'purna-yava' || yavaEyeShape === 'yava-mala' || yavaScore >= 76
      ? 'clear'
      : yavaEyeShape === 'open-yava' || yavaScore >= 56
        ? 'partial'
        : 'none';

  return {
    yavaStatus,
    yavaEyeShape,
    yavaScore,
    jointCenterY: jointBestY,
    yavaUpperArc: upperArc,
    yavaLowerArc: lowerArc,
  };
}

/**
 * Extract Thumb Tip Shape, Lower Phalanx Waist & Base Lines from foreground mask + gradient
 */
function analyzeThumbStructure(
  alignedData: Uint8ClampedArray,
  detectedSource: 'photo' | 'ink-print',
  gx: Float32Array,
  gy: Float32Array,
  w: number,
  h: number
): {
  tipShape: AngoothaAnalysisResult['tipShape'];
  waistType: AngoothaAnalysisResult['waistType'];
  baseLinesType: AngoothaAnalysisResult['baseLinesType'];
} {
  const bandWidth = (yFrac: number): number => {
    const y = Math.max(2, Math.min(h - 3, Math.round(h * yFrac)));
    let minX = w;
    let maxX = 0;
    let count = 0;
    for (let x = 4; x < w - 4; x++) {
      const o = (y * w + x) * 4;
      const r = alignedData[o];
      const g = alignedData[o + 1];
      const b = alignedData[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const fg =
        detectedSource === 'ink-print'
          ? luma < 175
          : r > 58 && g > 36 && b > 22 && r > g && r > b && r - g > 7;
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
  const tipShape: AngoothaAnalysisResult['tipShape'] =
    tipRatio < 0.72 ? 'conic' : tipRatio > 0.98 ? 'spatulate' : 'square';

  const waistRatio = wWaist / Math.max(12, wMid);
  const waistType: AngoothaAnalysisResult['waistType'] = waistRatio < 0.86 ? 'waisted' : 'broad';

  // Compare vertical lines vs horizontal lines in bottom phalanx (0.78h..0.95h)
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
  const baseLinesType: AngoothaAnalysisResult['baseLinesType'] =
    avgEnergy < 42
      ? 'calm-balanced'
      : ratioVH >= 1.12
        ? 'vertical-support'
        : ratioVH <= 0.88
          ? 'horizontal-cross'
          : 'calm-balanced';

  return { tipShape, waistType, baseLinesType };
}

export interface AnalyzeThumbOptions {
  img: HTMLImageElement;
  sourceMode: ThumbCaptureSource;
  thumbSide: ThumbHandSide;
  flexibility: ThumbFlexibility;
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  cropBox?: ThumbCropBox;
}

/**
 * Pure-TS Poincaré Index & Gabor Ridge Orientation Analyzer for Thumbprints
 */
function analyzeThumbprintOfflineCore(options: AnalyzeThumbOptions): AngoothaAnalysisResult {
  const { img, sourceMode, thumbSide, flexibility, languageMode, kundali, cropBox } = options;
  const w = 192;
  const h = 240;
  const preScanGate = evaluateImageElementQuality(img, 'thumb');

  const aligned = prepareAlignedThumbCanvas(img, sourceMode, cropBox);
  const aCtx = aligned.canvas.getContext('2d');
  if (!aCtx) {
    throw new Error('Aligned thumb canvas unavailable');
  }
  const alignedDataUrl = aligned.canvas.toDataURL('image/jpeg', 0.9);
  const { data } = aCtx.getImageData(0, 0, w, h);

  const metrics = computeThumbPixelMetricsFromRgba(
    data,
    w,
    h,
    aligned.detectedSource,
    thumbSide
  );
  return synthesizeThumbAnalysisResult({
    metrics,
    aligned,
    alignedDataUrl,
    w,
    h,
    thumbSide,
    flexibility,
    languageMode,
    kundali,
    preScanGate,
  });
}

/**
 * Web Worker offloaded Async Thumbprint Analyzer (smooth non-blocking UI during Gabor passes)
 */
async function analyzeThumbprintOfflineAsyncCore(
  options: AnalyzeThumbOptions
): Promise<AngoothaAnalysisResult> {
  const { img, sourceMode, thumbSide, flexibility, languageMode, kundali, cropBox } = options;
  const w = 192;
  const h = 240;
  const preScanGate = evaluateImageElementQuality(img, 'thumb');

  const aligned = prepareAlignedThumbCanvas(img, sourceMode, cropBox);
  const aCtx = aligned.canvas.getContext('2d');
  if (!aCtx) {
    throw new Error('Aligned thumb canvas unavailable');
  }
  const alignedDataUrl = aligned.canvas.toDataURL('image/jpeg', 0.9);
  const { data } = aCtx.getImageData(0, 0, w, h);

  const metrics = await runThumbPixelAnalysisInWorker({
    rgba: data,
    w,
    h,
    detectedSource: aligned.detectedSource,
    thumbSide,
  });
  return synthesizeThumbAnalysisResult({
    metrics,
    aligned,
    alignedDataUrl,
    w,
    h,
    thumbSide,
    flexibility,
    languageMode,
    kundali,
    preScanGate,
  });
}

function synthesizeThumbAnalysisResult(params: {
  metrics: Omit<PureThumbPixelMetrics, 'gx' | 'gy'>;
  aligned: ReturnType<typeof prepareAlignedThumbCanvas>;
  alignedDataUrl: string;
  w: number;
  h: number;
  thumbSide: ThumbHandSide;
  flexibility: ThumbFlexibility;
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  preScanGate?: PreScanQualityReport;
}): AngoothaAnalysisResult {
  const {
    metrics,
    aligned,
    alignedDataUrl,
    w,
    h,
    thumbSide,
    flexibility,
    languageMode,
    kundali,
    preScanGate,
  } = params;
  const {
    meanLuma,
    ridgeContrastAvg,
    gaborField,
    orientationGrid,
    singularPoints: gridPoints,
    coreDeltaRidgeCount,
    concentricIdx,
    spireIdx,
    leftSlopeScore,
    rightSlopeScore,
    inferredSide,
    yavaInfo,
    structure,
  } = metrics;
  const gaborDataUrl = buildGaborVisualDataUrl(gaborField, w, h);

  const { ridges } = aligned;
  // कोर-डेल्टा असली गद्दी की बारीक जाँच से; रिज न दिखें तो पुराना मोटा नक्शा सिर्फ़ दिखाने के लिए
  const singularPoints: SingularPoint[] = ridges.visible
    ? ridges.points.map((p) => ({ ...p, poincareIndex: p.type === 'core' ? 0.5 : -0.5 }))
    : gridPoints;
  const cores = singularPoints.filter((p) => p.type === 'core');
  const deltas = singularPoints.filter((p) => p.type === 'delta');

  // Chirality-aware Radial/Ulnar Loop classification (uses inferredSide when thumbSide === 'auto')
  const effectiveSide: 'left' | 'right' | 'unknown' =
    thumbSide === 'auto' ? inferredSide : thumbSide;
  const sideForLoop: 'left' | 'right' = effectiveSide === 'left' ? 'left' : 'right';
  const opensLeft = ridges.visible && ridges.opens === 'left';
  const opensRight = ridges.visible && ridges.opens === 'right';
  // काग़ज़ की छाप फ़ोटो की उल्टी (दर्पण जैसी) होती है, इसलिए दोनों में दिशा उलट कर पढ़ते हैं
  const mirrored = aligned.detectedSource === 'photo';
  const loopDirection: AngoothaAnalysisResult['loopDirection'] =
    !opensLeft && !opensRight
      ? 'balanced'
      : (sideForLoop === 'left') !== mirrored
        ? opensRight
          ? 'radial'
          : 'ulnar'
        : opensLeft
          ? 'radial'
          : 'ulnar';

  // Willpower vs Logic ratio
  // पहले पोर की लंबाई उसकी चौड़ाई के मुकाबले (आम 1.3 गुना = 50%); काग़ज़ की छाप में जोड़ नहीं दिखता
  const willpowerPct =
    aligned.detectedSource === 'photo' && aligned.autoCropped
      ? Math.max(38, Math.min(62, Math.round(50 + (yavaInfo.jointCenterY / h * 1.81 - 0.08 - 1.3) * 70)))
      : 50;
  const logicPct = 100 - willpowerPct;

  // Pattern Scoring
  const patternScores: Record<ThumbPatternId, number> = {
    chakra:
      40 +
      Math.min(28, cores.length * 14) +
      (concentricIdx > 0.24 ? 24 : 0) +
      (deltas.length >= 2 ? 12 : 0),
    shankh:
      42 +
      (cores.length === 1 ? 22 : 0) +
      (deltas.length === 1 ? 14 : 0) +
      Math.round(Math.abs(leftSlopeScore - rightSlopeScore) * 4),
    seep:
      40 +
      (cores.length === 0 ? 20 : 0) +
      (deltas.length === 0 ? 14 : 0) +
      (spireIdx < 0.22 ? 12 : 0),
    dhwaj: 36 + (spireIdx >= 0.28 ? 30 : 0) + (cores.length === 0 ? 12 : 0),
    padma:
      38 +
      (concentricIdx > 0.18 && cores.length >= 1 && deltas.length === 1 ? 26 : 0) +
      (cores.length === 1 ? 10 : 0),
    yava:
      34 +
      (yavaInfo.yavaEyeShape === 'yava-mala'
        ? 42
        : yavaInfo.yavaEyeShape === 'purna-yava'
          ? 36
          : yavaInfo.yavaStatus === 'partial'
            ? 18
            : 0),
  };

  const ranked = (Object.entries(patternScores) as Array<[ThumbPatternId, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  // पैटर्न रिज से; यव जोड़ का अलग चिह्न है, इसलिए साफ़ हो तो दूसरा नाम वही
  const primaryPattern: ThumbPatternId = ridges.visible ? ridges.pattern : ranked[0][0];
  const secondaryPattern: ThumbPatternId =
    yavaInfo.yavaStatus === 'clear' && primaryPattern !== 'yava'
      ? 'yava'
      : ranked.find(([id]) => id !== primaryPattern)![0];
  const patternConfidence = ridges.visible ? ridges.confidence : Math.min(40, Math.round(ranked[0][1] / 2.4));

  // Classical Sub-Type Labels
  let patternSubTypeHi = THUMB_PATTERNS[primaryPattern].nameHi;
  let patternSubTypeEn = THUMB_PATTERNS[primaryPattern].nameEn;

  if (primaryPattern === 'chakra') {
    if (ridges.doubleCore) {
      patternSubTypeHi = 'द्वि-चक्र / सांख्य (Twin Whorl)';
      patternSubTypeEn = 'Twin-Loop Chakra (Double Whorl)';
    } else if (concentricIdx >= 0.34) {
      patternSubTypeHi = 'सूर्य केंद्र-चक्र (Concentric Target)';
      patternSubTypeEn = 'Concentric Solar Chakra';
    } else {
      patternSubTypeHi = 'आवर्त चक्र (Spiral Whorl)';
      patternSubTypeEn = 'Spiral Chakra Whorl';
    }
  } else if (primaryPattern === 'shankh') {
    if (loopDirection === 'radial') {
      patternSubTypeHi = 'अंतर्मुखी शंख (Radial Loop)';
      patternSubTypeEn = 'Antarmukhi (Radial) Shankh';
    } else {
      patternSubTypeHi = 'बहिर्मुखी शंख (Ulnar Loop)';
      patternSubTypeEn = 'Bahirmukhi (Ulnar) Shankh';
    }
  } else if (primaryPattern === 'yava') {
    patternSubTypeHi =
      yavaInfo.yavaEyeShape === 'yava-mala' ? 'यव-माला (श्रृंखला जौ चिह्न)' : 'पूर्ण यव (अखंड जौ)';
    patternSubTypeEn =
      yavaInfo.yavaEyeShape === 'yava-mala' ? 'Yava-Mala (Barley Chain)' : 'Purna Yava (Closed Eye)';
  }

  // Quality & Validity
  const ridgeDensityScore = Math.max(28, Math.min(96, Math.round(ridgeContrastAvg * 7.8)));
  let qualityScore = 66 + Math.min(20, Math.round(ridgeDensityScore * 0.22));
  if (meanLuma < 52 || meanLuma > 236) qualityScore -= 16;
  if (Math.abs(aligned.tiltCorrectionDeg) > 4) qualityScore += 4;
  const imageQualityScore = Math.max(32, Math.min(98, qualityScore));
  // रिज साफ़ न हों तो पैटर्न का दावा नहीं: दूर की, धुंधली या अंगूठे के बिना फ़ोटो यहीं रुकती है
  const isValidThumb = ridges.visible;

  const primaryMeta = THUMB_PATTERNS[primaryPattern];
  const recommendedByLagna = getRecommendedThumbPattern(kundali);
  const lagnaAligned =
    recommendedByLagna === primaryPattern || recommendedByLagna === secondaryPattern;

  const qualityNote = !ridges.visible
    ? pick(
        languageMode,
        'अंगूठे की महीन रेखाएँ साफ़ नहीं दिखीं। अंगूठे की गद्दी को पास से, अच्छी रोशनी में, बिना हिले फिर से खींचें।',
        'The fine ridges are not visible. Retake a steady close-up of the thumb pad in good light.'
      )
    : imageQualityScore >= 72
      ? pick(
          languageMode,
          `उत्तम रिज स्पष्टता (${imageQualityScore}%)${
            Math.abs(aligned.tiltCorrectionDeg) > 2
              ? ` · झुकाव ${aligned.tiltCorrectionDeg}° सुधारा गया`
              : ''
          }`,
          `Crisp Gabor clarity (${imageQualityScore}%)${
            Math.abs(aligned.tiltCorrectionDeg) > 2
              ? ` · ${aligned.tiltCorrectionDeg}° tilt auto-aligned`
              : ''
          }`
        )
      : pick(
          languageMode,
          `मध्यम स्पष्टता (${imageQualityScore}%) — ज़ूम क्रॉप या उजाले में क्लोज़-अप से और सटीक परिणाम मिलेगा।`,
          `Moderate clarity (${imageQualityScore}%) — adjust crop framing or use side light for sharper ridges.`
        );

  const tipLabelHi =
    structure.tipShape === 'conic'
      ? 'शंक्वाकार/कोमल शीर्ष (कल्पनाशील व कलात्मक)'
      : structure.tipShape === 'spatulate'
        ? 'चपटा/विस्तृत शीर्ष (आविष्कारक व कर्मठ)'
        : 'चौकोर/संतुलित शीर्ष (व्यावहारिक व व्यवस्थित)';
  const tipLabelEn =
    structure.tipShape === 'conic'
      ? 'Conic Tip (intuitive & expressive)'
      : structure.tipShape === 'spatulate'
        ? 'Spatulate Tip (inventive & pioneering)'
        : 'Square Tip (grounded & methodical)';

  const waistLabelHi =
    structure.waistType === 'waisted'
      ? 'सँकरी कमर (कूटनीति व वाक्-चातुर्य)'
      : 'पुष्ट आधार (सीधी स्पष्टवादिता व स्थिर बल)';
  const waistLabelEn =
    structure.waistType === 'waisted'
      ? 'Waisted lower phalanx (natural tact & diplomacy)'
      : 'Broad lower phalanx (direct conviction & stamina)';

  const baseLinesLabelHi =
    structure.baseLinesType === 'vertical-support'
      ? 'निचले पोर पर ऊर्ध्व/सहायक धन रेखाएँ शुभ'
      : structure.baseLinesType === 'horizontal-cross'
        ? 'निचले पोर पर आड़ी रेखाएँ (परिश्रम से सफलता)'
        : 'शांत संतुलित आधार क्षेत्र';
  const baseLinesLabelEn =
    structure.baseLinesType === 'vertical-support'
      ? 'upright prosperity/support lines on lower phalanx'
      : structure.baseLinesType === 'horizontal-cross'
        ? 'cross-lines on lower phalanx (success after effort)'
        : 'calm, balanced lower phalanx surface';

  const flexNoteHi =
    flexibility === 'supple'
      ? 'लचीला अंगूठा — उदारता, अनुकूलन व बहुमुखी सोच।'
      : flexibility === 'firm'
        ? 'दृढ़/सीधा अंगूठा — अडिग संकल्प, अनुशासन व नेतृत्व।'
        : '';
  const flexNoteEn =
    flexibility === 'supple'
      ? 'Supple flexibility adds generosity and adaptability.'
      : flexibility === 'firm'
        ? 'Firm carriage adds discipline and steadfast resolve.'
        : '';

  const yavaSummary =
    yavaInfo.yavaEyeShape === 'yava-mala'
      ? pick(
          languageMode,
          `जोड़ पर यव-माला श्रृंखला (${yavaInfo.yavaScore}%) चिह्नित हुई है—उच्च समृद्धि, निरंतर धन-आगमन व तीक्ष्ण अंतर्ज्ञान का दुर्लभ संकेत।`,
          `Yava-Mala double-eye contour (${yavaInfo.yavaScore}%) traced along the joint—rare classical indicator of sustained prosperity and intuition.`
        )
      : yavaInfo.yavaEyeShape === 'purna-yava'
        ? pick(
            languageMode,
            `ऊपरी और निचली जोड़ रेखाएँ दोनों सिरों पर मिलकर पूर्ण जौ (यव) नेत्र (${yavaInfo.yavaScore}%) बनाती हैं—अन्न, धन व सौभाग्य का शुभ लक्षण।`,
            `Upper and lower joint arcs bow cleanly and rejoin at both wings—a closed Purna Yava eye (${yavaInfo.yavaScore}%) symbolizing sustenance & fortune.`
          )
        : yavaInfo.yavaEyeShape === 'open-yava'
          ? pick(
              languageMode,
              `जोड़ पर आंशिक खुला यव (${yavaInfo.yavaScore}%)—आय अच्छी रहती है; बजट नियम रखने से धन संचय मजबूत होता है।`,
              `Open-wing Yava contour (${yavaInfo.yavaScore}%) at the joint—healthy income flow; structured saving seals wealth retention.`
            )
          : pick(
              languageMode,
              `जोड़ पर एकल सीधी संधि-रेखा (${yavaInfo.yavaScore}%)—व्यवहारिक परिश्रम व स्पष्ट योजना से निरंतर उन्नति।`,
              `Clean linear thumb joint crease (${yavaInfo.yavaScore}%)—steady growth through direct focus and practical work.`
            );

  const kundaliCorrelation = lagnaAligned
    ? pick(
        languageMode,
        `आपका ${patternSubTypeHi} पैटर्न जन्म-कुंडली (${kundali.avakahada.lagnaRashiHi} लग्न · ${kundali.avakahada.janmaNakshatraHi} नक्षत्र) के नाड़ी वर्ग से सीधे मेल खाता है।`,
        `Your ${patternSubTypeEn} imprint aligns directly with your natal Nadi class (${kundali.avakahada.lagnaRashiHi} Lagna · ${kundali.avakahada.janmaNakshatraHi}).`
      )
    : pick(
        languageMode,
        `अंगूठे का ${patternSubTypeHi} और जन्म लग्न (${kundali.avakahada.lagnaRashiHi} → ${THUMB_PATTERNS[recommendedByLagna].nameHi}) का योग समय के साथ अर्जित बहुमुखी कर्म-विकास दर्शाता है।`,
        `Your ${patternSubTypeEn} imprint alongside natal Lagna (${kundali.avakahada.lagnaRashiHi} → ${THUMB_PATTERNS[recommendedByLagna].nameEn}) reflects evolved karmic adaptability.`
      );

  const out: AngoothaAnalysisResult = {
    isValidThumb,
    detectedSource: aligned.detectedSource,
    thumbSide: effectiveSide,
    flexibility,
    tiltCorrectionDeg: aligned.tiltCorrectionDeg,
    autoCropped: aligned.autoCropped,
    imageQualityScore,
    qualityScore: imageQualityScore,
    preScanGate,
    multiFrameCount: 1,
    qualityNote,
    primaryPattern,
    patternConfidence,
    secondaryPattern,
    patternSubTypeHi,
    patternSubTypeEn,
    loopDirection,
    coreDeltaRidgeCount,
    yavaStatus: yavaInfo.yavaStatus,
    yavaEyeShape: yavaInfo.yavaEyeShape,
    yavaScore: yavaInfo.yavaScore,
    yavaUpperArc: yavaInfo.yavaUpperArc,
    yavaLowerArc: yavaInfo.yavaLowerArc,
    tipShape: structure.tipShape,
    waistType: structure.waistType,
    baseLinesType: structure.baseLinesType,
    willpowerPct,
    logicPct,
    ridgeDensityScore,
    coresCount: cores.length,
    deltasCount: deltas.length,
    singularPoints,
    orientationGrid,
    alignedDataUrl,
    gaborDataUrl,
    headline: isValidThumb
      ? pick(
          languageMode,
          `${patternSubTypeHi} · ${primaryMeta.nadiGroupHi}`,
          `${patternSubTypeEn} · ${primaryMeta.nadiGroupEn}`
        )
      : pick(
          languageMode,
          'अंगूठे की रेखाएँ स्पष्ट नहीं दिखीं — कृपया ज़ूम क्रॉप मिलाएँ या क्लोज़-अप फ़ोटो/स्याही छाप अपलोड करें',
          'Thumb ridges unclear — please tighten the crop guide or upload a crisp close-up/ink print'
        ),
    ridgeSummary: pick(
      languageMode,
      `Gabor-Poincaré स्कैन में ${cores.length} कोर, ${deltas.length} डेल्टा${
        coreDeltaRidgeCount > 0 ? `, कोर-डेल्टा रिज संख्या ${coreDeltaRidgeCount}` : ''
      } व घनत्व ${ridgeDensityScore}% मिला → ${patternSubTypeHi}।`,
      `Gabor-Poincaré scan found ${cores.length} core(s), ${deltas.length} delta(s)${
        coreDeltaRidgeCount > 0 ? `, ${coreDeltaRidgeCount} core-to-delta ridges` : ''
      }, and ${ridgeDensityScore}% density → ${patternSubTypeEn}.`
    ),
    yavaSummary,
    phalanxSummary: pick(
      languageMode,
      `प्रथम पोर (इच्छाशक्ति): ${willpowerPct}% · द्वितीय पोर (तर्क): ${logicPct}% — ${
        willpowerPct >= 54
          ? 'दृढ़ संकल्प व स्वतः पहल करने वाला स्वभाव।'
          : logicPct >= 54
            ? 'विश्लेषणात्मक तर्क व योजनाबद्ध निर्णय लेने में दक्ष।'
            : 'संकल्प और तर्क के बीच संतुलित समन्वय।'
      }${flexNoteHi ? ` ${flexNoteHi}` : ''}`,
      `Top Phalanx (Willpower): ${willpowerPct}% · Lower Phalanx (Logic): ${logicPct}% — ${
        willpowerPct >= 54
          ? 'decisive drive and self-initiative.'
          : logicPct >= 54
            ? 'analytical discernment and measured planning.'
            : 'balanced harmony between willpower and logic.'
      }${flexNoteEn ? ` ${flexNoteEn}` : ''}`
    ),
    structureSummary: pick(
      languageMode,
      `आकृति विश्लेषण: ${tipLabelHi} · ${waistLabelHi} · ${baseLinesLabelHi}।`,
      `Thumb Structure: ${tipLabelEn}; ${waistLabelEn}; ${baseLinesLabelEn}.`
    ),
    kundaliCorrelation,
    disclaimer: pick(
      languageMode,
      'यह अंगूठा शास्त्र स्कैन 100% आपके डिवाइस पर ऑफ़लाइन चलता है। बायोमेट्रिक सुरक्षा हेतु कोई भी डेटा या छवि सर्वर पर नहीं भेजी जाती।',
      'Runs 100% offline on your device. For biometric privacy, thumb images never leave your browser.'
    ),
  };
  out.samples = [
    {
      id: aligned.photo,
      quality: imageQualityScore,
      ridges: ridges.visible,
      pattern: primaryPattern,
      confidence: patternConfidence,
      joint: aligned.jointVisible ? jointPart(out) : null,
      tip: aligned.tipVisible,
    },
  ];
  return out;
}

/**
 * Left (Innate) vs Right (Active Karma) Thumb Comparison
 */
export function compareThumbsOffline(
  left: AngoothaAnalysisResult,
  right: AngoothaAnalysisResult,
  languageMode: AppLanguageMode
): DualThumbComparisonResult {
  const samePattern = left.primaryPattern === right.primaryPattern;
  const leftMeta = THUMB_PATTERNS[left.primaryPattern];
  const rightMeta = THUMB_PATTERNS[right.primaryPattern];
  const willDiff = right.willpowerPct - left.willpowerPct;
  const ridgeDiff = right.coreDeltaRidgeCount - left.coreDeltaRidgeCount;

  const headline = samePattern
    ? pick(
        languageMode,
        `स्थिर जन्म-कर्म नाड़ी समन्वय: दोनों अंगूठों में ${right.patternSubTypeHi}`,
        `Unified Birth-Karma Nadi: ${right.patternSubTypeEn} on Both Thumbs`
      )
    : pick(
        languageMode,
        `नाड़ी कर्म-विकास: बायाँ (${leftMeta.nameHi.split(' (')[0]}) → दायाँ (${rightMeta.nameHi.split(' (')[0]})`,
        `Nadi Evolution: Left (${leftMeta.nameEn.split(' (')[0]}) → Right (${rightMeta.nameEn.split(' (')[0]})`
      );

  const summary = samePattern
    ? pick(
        languageMode,
        'बायाँ (जन्मजात स्वभाव) और दायाँ (वर्तमान कर्म) दोनों अंगूठों में समान छाप दर्शाती है कि आपका स्वाभाविक तेज व वर्तमान जीवन-मार्ग एक ही दिशा में प्रबल हैं।',
        'Matching imprints on Left (innate) and Right (karma) thumbs confirm that your natural temperament and active worldly direction move in harmony.'
      )
    : pick(
        languageMode,
        `बायाँ अंगूठा जन्मजात ${leftMeta.nameHi} प्रकृति दिखाता है, जबकि दायाँ अंगूठा वर्तमान जीवन में ${rightMeta.nameHi} ऊर्जा के विकास का संकेत देता है।`,
        `Your Left thumb shows innate ${leftMeta.nameEn} instincts, while your Right thumb reflects cultivated ${rightMeta.nameEn} action in daily life.`
      );

  const patternEvolution = pick(
    languageMode,
    `${leftMeta.nameHi.split(' (')[0]} (${left.patternConfidence}%) → ${rightMeta.nameHi.split(' (')[0]} (${right.patternConfidence}%)`,
    `${leftMeta.nameEn.split(' (')[0]} (${left.patternConfidence}%) → ${rightMeta.nameEn.split(' (')[0]} (${right.patternConfidence}%)`
  );

  const yavaComparison =
    left.yavaStatus === 'clear' && right.yavaStatus === 'clear'
      ? pick(
          languageMode,
          `दोनों अंगूठों पर स्पष्ट यव चिह्न (बायाँ ${left.yavaScore}% · दायाँ ${right.yavaScore}%)—अखंड लक्ष्मी व दीर्घकालिक समृद्धि योग।`,
          `Clear Yava eye on both thumbs (Left ${left.yavaScore}% · Right ${right.yavaScore}%)—sustained abundance and sharp intuition.`
        )
      : right.yavaScore >= left.yavaScore + 8
        ? pick(
            languageMode,
            `दाएँ अंगूठे पर यव अधिक प्रबल है (${right.yavaScore}% बनाम ${left.yavaScore}%)—स्व-अर्जित कर्म से धन-वृद्धि।`,
            `Stronger Yava contour on Right thumb (${right.yavaScore}% vs ${left.yavaScore}%)—prosperity built through active effort.`
          )
        : pick(
            languageMode,
            `यव तुलना: बायाँ ${left.yavaScore}% · दायाँ ${right.yavaScore}%—बचत व नियोजन से स्थिरता बढ़ेगी।`,
            `Yava scores: Left ${left.yavaScore}% vs Right ${right.yavaScore}%—steady budgeting anchors lasting prosperity.`
          );

  const willpowerShiftNote =
    Math.abs(willDiff) >= 4
      ? pick(
          languageMode,
          willDiff > 0
            ? `दाएँ हाथ में इच्छाशक्ति पोर +${willDiff}% अधिक सक्रिय है—निर्णय क्षमता में वृद्धि।`
            : `दाएँ हाथ में तर्क पोर +${Math.abs(willDiff)}% अधिक सक्रिय है—व्यावहारिक सोच का विकास।`,
          willDiff > 0
            ? `Active Right thumb shows +${willDiff}% stronger Willpower phalanx.`
            : `Active Right thumb shows +${Math.abs(willDiff)}% stronger Logic & planning phalanx.`
        )
      : pick(
          languageMode,
          'दोनों अंगूठों में इच्छाशक्ति व तर्क का संतुलन लगभग समान है।',
          'Willpower-to-Logic proportions remain steady across both thumbs.'
        );

  const karmaHighlights: string[] = [
    yavaComparison,
    willpowerShiftNote,
    pick(
      languageMode,
      `रिज घनत्व व संख्या: बायाँ ${left.ridgeDensityScore}% (${left.coreDeltaRidgeCount} रिज) बनाम दायाँ ${right.ridgeDensityScore}% (${right.coreDeltaRidgeCount} रिज, अंतर ${ridgeDiff >= 0 ? `+${ridgeDiff}` : ridgeDiff})।`,
      `Ridge Density & Count: Left ${left.ridgeDensityScore}% (${left.coreDeltaRidgeCount} ridges) vs Right ${right.ridgeDensityScore}% (${right.coreDeltaRidgeCount} ridges, shift ${ridgeDiff >= 0 ? `+${ridgeDiff}` : ridgeDiff}).`
    ),
  ];

  return {
    headline,
    summary,
    patternEvolution,
    yavaComparison,
    willpowerShiftNote,
    karmaHighlights,
  };
}

export interface AngoothaOverlayOptions {
  ridgeFilter: boolean;
  showOrientation: boolean;
  showSingularPoints: boolean;
  isEn: boolean;
}

export function renderAngoothaOverlayCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  result: AngoothaAnalysisResult | null,
  options: AngoothaOverlayOptions
): void {
  const drawOverlay = (baseImg: HTMLImageElement) => {
    const maxW = 520;
    const scale = baseImg.naturalWidth > maxW ? maxW / baseImg.naturalWidth : 1;
    const w = Math.max(1, Math.round(baseImg.naturalWidth * scale));
    const h = Math.max(1, Math.round(baseImg.naturalHeight * scale));

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(baseImg, 0, 0, w, h);

    if (!result) return;

    if (options.showOrientation && result.orientationGrid.length > 0) {
      ctx.save();
      ctx.strokeStyle = options.ridgeFilter
        ? 'rgba(185, 28, 28, 0.72)'
        : 'rgba(245, 158, 11, 0.88)';
      ctx.lineWidth = Math.max(1.4, w / 260);
      ctx.lineCap = 'round';
      const segLen = Math.max(5, Math.round(w / 32));

      for (const blk of result.orientationGrid) {
        if (blk.coherence < 0.14) continue;
        const cx = blk.cx * w;
        const cy = blk.cy * h;
        const dx = Math.cos(blk.theta) * segLen * 0.5;
        const dy = Math.sin(blk.theta) * segLen * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (options.showSingularPoints) {
      ctx.save();
      const r = Math.max(6, Math.round(w / 44));
      ctx.font = `700 ${Math.max(10, Math.round(w / 38))}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';

      for (const pt of result.singularPoints) {
        const cx = pt.x * w;
        const cy = pt.y * h;
        const isCore = pt.type === 'core';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = isCore ? 'rgba(200, 30, 58, 0.25)' : 'rgba(29, 78, 216, 0.25)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isCore ? '#C81E3A' : '#2563EB';
        ctx.stroke();

        const lbl = isCore ? (options.isEn ? 'Core' : 'कोर') : options.isEn ? 'Delta' : 'डेल्टा';
        ctx.fillStyle = options.ridgeFilter ? '#3B0A14' : '#FFFFFF';
        ctx.fillText(lbl, cx, cy - r - 2);
      }

      // Draw Dual-Arc Traced Yava Joint Contours
      if (result.yavaUpperArc.length > 1 && result.yavaLowerArc.length > 1) {
        const strokeColor =
          result.yavaEyeShape === 'purna-yava' || result.yavaEyeShape === 'yava-mala'
            ? '#D97706'
            : result.yavaStatus === 'partial'
              ? '#EA580C'
              : '#64748B';

        ctx.beginPath();
        result.yavaUpperArc.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * w, p.y * h);
          else ctx.lineTo(p.x * w, p.y * h);
        });
        ctx.lineWidth = 2;
        ctx.strokeStyle = strokeColor;
        ctx.stroke();

        ctx.beginPath();
        result.yavaLowerArc.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * w, p.y * h);
          else ctx.lineTo(p.x * w, p.y * h);
        });
        ctx.stroke();

        const mid = result.yavaUpperArc[Math.floor(result.yavaUpperArc.length / 2)];
        ctx.fillStyle = options.ridgeFilter ? '#78350F' : '#FEF3C7';
        ctx.fillText(
          options.isEn
            ? result.yavaEyeShape === 'linear-joint'
              ? 'Joint Crease'
              : 'Yava Contour'
            : result.yavaEyeShape === 'linear-joint'
              ? 'संधि रेखा'
              : 'यव आकृति',
          mid.x * w,
          mid.y * h - 4
        );
      }

      ctx.restore();
    }
  };

  // Prefer Gabor-filtered or upright-aligned data URL so overlays match exact analyzed coordinates
  const targetUrl =
    options.ridgeFilter && result?.gaborDataUrl
      ? result.gaborDataUrl
      : result?.alignedDataUrl || '';

  if (targetUrl) {
    const tmp = new Image();
    tmp.onload = () => drawOverlay(tmp);
    tmp.onerror = () => drawOverlay(img);
    tmp.src = targetUrl;
  } else {
    drawOverlay(img);
  }
}

const ANGOOTHA_HISTORY_KEY = 'astropi_angootha_readings_v2';
const MAX_ANGOOTHA_ITEMS = 6;
const MEMORY_ANGOOTHA_THUMBS = new Map<string, string>();

function readAllAngoothaReadings(): SavedAngoothaReading[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(ANGOOTHA_HISTORY_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    let migrated = false;
    const list = (parsed as SavedAngoothaReading[]).map((item) => {
      const artifactKey = item.artifactKey ?? item.id;
      if (item.thumbnailDataUrl) {
        MEMORY_ANGOOTHA_THUMBS.set(artifactKey, item.thumbnailDataUrl);
        void saveScanArtifactIdb({
          id: artifactKey,
          thumbnailDataUrl: item.thumbnailDataUrl,
          updatedAt: item.createdAt || new Date().toISOString(),
        });
        migrated = true;
        return { ...item, artifactKey, thumbnailDataUrl: '' };
      }
      return {
        ...item,
        artifactKey,
        thumbnailDataUrl: MEMORY_ANGOOTHA_THUMBS.get(artifactKey) ?? '',
      };
    });
    if (migrated) {
      try {
        localStorage.setItem(ANGOOTHA_HISTORY_KEY, JSON.stringify(list));
      } catch {
        // ignore migration failure
      }
    }
    return list;
  } catch {
    return [];
  }
}

function writeAllAngoothaReadings(next: SavedAngoothaReading[]): void {
  const compact = next.map((item) => {
    const artifactKey = item.artifactKey ?? item.id;
    if (item.thumbnailDataUrl) {
      MEMORY_ANGOOTHA_THUMBS.set(artifactKey, item.thumbnailDataUrl);
      void saveScanArtifactIdb({
        id: artifactKey,
        thumbnailDataUrl: item.thumbnailDataUrl,
        updatedAt: item.createdAt || new Date().toISOString(),
      });
    }
    return { ...item, artifactKey, thumbnailDataUrl: '' };
  });
  try {
    localStorage.setItem(ANGOOTHA_HISTORY_KEY, JSON.stringify(compact));
  } catch {
    // जगह कम हो तो सिर्फ़ फ़ोटो की छोटी तस्वीर हटाएँ, नतीजा बचा रहे
    try {
      localStorage.setItem(ANGOOTHA_HISTORY_KEY, JSON.stringify(compact));
    } catch {
      // ignore quota failures silently
    }
  }
  announceScansChanged();
}

export function loadAngoothaReadings(profileId: string = readActiveProfileId()): SavedAngoothaReading[] {
  return ownedBy(readAllAngoothaReadings(), profileId);
}

export async function hydrateAngoothaThumbnails(
  profileId: string = readActiveProfileId()
): Promise<SavedAngoothaReading[]> {
  const items = loadAngoothaReadings(profileId);
  await Promise.all(
    items.map(async (item) => {
      const key = item.artifactKey ?? item.id;
      if (!MEMORY_ANGOOTHA_THUMBS.get(key)) {
        const artifact = await loadScanArtifactIdb(key);
        if (artifact?.thumbnailDataUrl) {
          MEMORY_ANGOOTHA_THUMBS.set(key, artifact.thumbnailDataUrl);
        }
      }
    })
  );
  return items.map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_ANGOOTHA_THUMBS.get(key) || '',
    };
  });
}

/** किस अंगूठे का स्कैन; साफ़ न लिखा हो तो दायाँ माना जाता है */
export const thumbSideOf = (r: SavedAngoothaReading): 'left' | 'right' => (r.thumbSide === 'left' ? 'left' : 'right');

/** हर अंगूठे का सबसे नया स्कैन, पूरा हो या अधूरा */
export function savedThumbs(profileId: string = readActiveProfileId()): { left?: SavedAngoothaReading; right?: SavedAngoothaReading } {
  const all = loadAngoothaReadings(profileId);
  return { left: all.find((r) => thumbSideOf(r) === 'left'), right: all.find((r) => thumbSideOf(r) === 'right') };
}

export function saveAngoothaReading(entry: SavedAngoothaReading): SavedAngoothaReading[] {
  const profileId = entry.profileId ?? readActiveProfileId();
  const artifactKey = entry.artifactKey ?? entry.id;
  if (entry.thumbnailDataUrl) {
    MEMORY_ANGOOTHA_THUMBS.set(artifactKey, entry.thumbnailDataUrl);
    void saveScanArtifactIdb({
      id: artifactKey,
      thumbnailDataUrl: entry.thumbnailDataUrl,
      updatedAt: entry.createdAt || new Date().toISOString(),
    });
  }
  const next = addOwned(
    readAllAngoothaReadings(),
    {
      ...entry,
      artifactKey,
      thumbnailDataUrl: '',
      result: { ...entry.result, alignedDataUrl: '', gaborDataUrl: '' },
      profileId,
    },
    MAX_ANGOOTHA_ITEMS
  );
  writeAllAngoothaReadings(next);
  return ownedBy(next, profileId).map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_ANGOOTHA_THUMBS.get(key) || '',
    };
  });
}

export function deleteAngoothaReading(id: string, profileId: string = readActiveProfileId()): SavedAngoothaReading[] {
  const existing = readAllAngoothaReadings();
  const target = existing.find((item) => item.id === id);
  const artifactKey = target?.artifactKey ?? id;
  MEMORY_ANGOOTHA_THUMBS.delete(artifactKey);
  void deleteScanArtifactIdb(artifactKey);
  const next = existing.filter((item) => item.id !== id);
  writeAllAngoothaReadings(next);
  return ownedBy(next, profileId);
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function analyzeThumbprintOffline(
  ...args: Parameters<typeof analyzeThumbprintOfflineCore>
): ReturnType<typeof analyzeThumbprintOfflineCore> {
  return withPlain(attachThumbPlain, analyzeThumbprintOfflineCore(...args));
}

export async function analyzeThumbprintOfflineAsync(
  ...args: Parameters<typeof analyzeThumbprintOfflineAsyncCore>
): ReturnType<typeof analyzeThumbprintOfflineAsyncCore> {
  return withPlain(attachThumbPlain, await analyzeThumbprintOfflineAsyncCore(...args));
}
