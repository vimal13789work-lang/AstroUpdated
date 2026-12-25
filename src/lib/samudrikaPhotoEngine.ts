import { addOwned, announceScansChanged, keepUseful, ownedBy, photoId, readActiveProfileId, stillHeld, uniqueSamples } from './scanOwner';
import { faceProgress, isFrontFace } from './photoCompleteness';
import { attachFacePlain, type PlainReading, withPlain } from './plainReading';
/**
 * ============================================================================
 * SAMUDRIKA VIDYA PHOTO ANALYZER v2 — 3D POSE, BLENDSHAPES, IRIS, FOREHEAD 7-LINE,
 * TRI-BHAG RATIO, TIL SKIN-MASK & ASHTA-TALA BODY ANALYZER
 * ============================================================================
 * 100% Free, Open-License (Apache-2.0 / In-House), Client-Side Only.
 *
 * Pipeline:
 * 1. Google MediaPipe FaceLandmarker (/mediapipe/face_landmarker.task):
 *    - 478 3D mesh landmarks including Iris centers & rings (#468-#477)
 *    - 3D Facial Transformation Matrix (Yaw, Pitch, Roll degrees) + automatic
 *      Roll deskewing of the forehead & cheek ROIs
 *    - 52 Face Blendshapes (Expression Neutrality % & Smile/Squint detection)
 * 2. Classical Samudrika Sub-Analyzers (Pure TypeScript):
 *    - Real YCbCr Skin-Boundary Hairline (Trichion) Detection -> Tri-Bhag 3-Zone
 *      Balance (Brahma Forehead / Vishnu Middle / Rudra Lower)
 *    - 7-Planetary Forehead Line Mapper (Shani -> Chandra ridge energy & breaks)
 *    - Iris-to-Eye Proportion & Corneal Sparkle (Kamal / Mriga / Meenakshi / Tejasvi)
 *    - Eyebrow (Bhrukuti), Lip (Oshtha) & Chin (Hanu) Classifiers
 *    - Lighting Uniformity & Glasses Specular Glare Guardrails
 *    - YCbCr Skin-Verified Circular Til / Mole Cluster Detector (Shadow/Beard safe)
 * 3. Google MediaPipe PoseLandmarker (/mediapipe/pose_landmarker_lite.task):
 *    - 33 3D body landmarks -> Shoulder/Hip frame (Simha/Vrishabha/Ashwa/Gaja)
 *    - Ashta-Tala / Nava-Tala Height-to-Head Units & Ajanubahu Arm-Reach Ratio
 */

import type { Classifications, Matrix, NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { AppLanguageMode } from './i18n';
import type { SamudrikaSelection } from './bhavishyaVidyaEngine';
import {
  applyGrayWorldWhiteBalance,
  calibrateSkinChromaModel,
  isAdaptiveSkinPixel,
  rgbToYCbCr as coreRgbToYCbCr,
  type PreScanQualityReport,
} from './cvCalibration';
import {
  deleteScanArtifactIdb,
  loadScanArtifactIdb,
  saveScanArtifactIdb,
} from './astropiIndexedDb';
import type { KundaliData } from './vedicKundali';

export type SamudrikaScanMode = 'auto' | 'face' | 'body';
export type SamudrikaBodyArchetypeId = 'simha' | 'vrishabha' | 'ashwa' | 'gaja' | 'unknown';

export interface SamudrikaDetectedMole {
  location: SamudrikaSelection['moleLocation'];
  labelHi: string;
  labelEn: string;
  xNorm: number;
  yNorm: number;
  contrastStrength: number;
  manualPin?: boolean;
}

export interface ForeheadPlanetaryLineReading {
  planetKey: 'saturn' | 'jupiter' | 'mars' | 'sun' | 'venus' | 'mercury' | 'moon';
  nameHi: string;
  nameEn: string;
  status: 'clear' | 'subtle' | 'absent';
  strengthPct: number;
  continuityPct: number;
  yRatioInForehead: number;
}

export interface SamudrikaValidityGuardrails {
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  headPoseValid: boolean;
  headPoseWarningHi: string | null;
  headPoseWarningEn: string | null;
  expressionNeutralityPct: number;
  expressionLabelHi: string;
  expressionLabelEn: string;
  lightingUniformityPct: number;
  lightingWarningHi: string | null;
  lightingWarningEn: string | null;
  glassesGlareDetected: boolean;
  overallValidityScore: number; // 0..100
}

export interface SamudrikaTriBhagRatio {
  hairlineYNorm: number;
  hairlineSource: 'skin-detected' | 'manual' | 'estimated';
  upperThirdPct: number; // Brahma (Forehead / Intellect)
  middleThirdPct: number; // Vishnu (Eyes–Nose / Action & Ambition)
  lowerThirdPct: number; // Rudra (Mouth–Chin / Vitality & Instinct)
  balanceScore: number;
  dominantZoneHi: string;
  dominantZoneEn: string;
  summaryHi: string;
  summaryEn: string;
}

export interface SamudrikaFacialSubFeatures {
  eyeTypeHi: string;
  eyeTypeEn: string;
  irisToEyeRatio: number;
  cornealSparklePct: number;
  eyebrowTypeHi: string;
  eyebrowTypeEn: string;
  ajnaGapRatio: number;
  lipTypeHi: string;
  lipTypeEn: string;
  lipBalanceRatio: number;
  chinTypeHi: string;
  chinTypeEn: string;
}

export interface SamudrikaFacialMetrics {
  faceDetected: boolean;
  landmarkCount: number;
  aspectRatio: number;
  jawToCheekRatio: number;
  foreheadRatio: number;
  eyeOpennessRatio: number;
  noseWidthToLengthRatio: number;
  symmetryScore: number;
  goldenRatioScore: number;
  foreheadCreaseCount: number;
  tiltCorrectionDeg: number;
  detectedMoles: SamudrikaDetectedMole[];
  validity: SamudrikaValidityGuardrails;
  triBhag: SamudrikaTriBhagRatio;
  subFeatures: SamudrikaFacialSubFeatures;
  foreheadPlanetaryLines: ForeheadPlanetaryLineReading[];
}

export interface SamudrikaBodyMetrics {
  poseDetected: boolean;
  landmarkCount: number;
  shoulderToHipRatio: number;
  shoulderTiltDeg: number;
  postureScore: number;
  bodyArchetype: SamudrikaBodyArchetypeId;
  archetypeTitleHi: string;
  archetypeTitleEn: string;
  archetypeSummaryHi: string;
  archetypeSummaryEn: string;
  fullBodyVisible: boolean;
  talaUnits: number | null; // Head-to-body ratio (~7.5 - 8.5 Ashta-Tala)
  talaLabelHi: string | null;
  talaLabelEn: string | null;
  armReachRatio: number | null; // Wrist-to-hip/knee proportion (Ajanubahu indicator)
  ajanubahuDetected: boolean;
  neckBalanceHi: string | null;
  neckBalanceEn: string | null;
}

export interface SamudrikaPhotoAnalysisResult {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  isValidSubject: boolean;
  detectedScope: 'face-only' | 'body-and-face' | 'body-only' | 'fallback';
  engineStatus: 'mediapipe-ready' | 'canvas-fallback';
  imageQualityScore: number;
  qualityScore?: number;
  preScanGate?: PreScanQualityReport;
  multiFrameCount?: number;
  qualityNoteHi: string;
  qualityNoteEn: string;
  recommendedSelection: SamudrikaSelection;
  facial: SamudrikaFacialMetrics;
  body: SamudrikaBodyMetrics;
  overallHarmonyScore: number;
  headlineHi: string;
  headlineEn: string;
  summaryHi: string;
  summaryEn: string;
  kundaliCorrelationHi: string;
  kundaliCorrelationEn: string;
  highlightsHi: string[];
  highlightsEn: string[];
  overlayFaceLandmarks?: NormalizedLandmark[];
  overlayPoseLandmarks?: NormalizedLandmark[];
  /** जितनी फ़ोटो मिलाकर यह नतीजा बना, उन सबका सार */
  samples?: FaceSample[];
}

export interface FaceSample {
  id: string;
  /** ऊपर-नीचे और बाएँ-दाएँ कितना मुड़ा है; + यानी बायाँ गाल सामने */
  yaw: number;
  pitch: number;
  neutral: number;
  light: number;
  glare: boolean;
  hairline: boolean;
  quality: number;
  /** चेहरे की चौड़ाई पिक्सेल में, जब फ़ोटो की लंबी भुजा 640 हो */
  width: number;
  moles: SamudrikaDetectedMole[];
  selection: SamudrikaSelection;
  /** पूरा शरीर दिखा हो तो उसकी नाप */
  body?: SamudrikaBodyMetrics;
}

export const MAX_FACE_PHOTOS = 10;

/**
 * एक ही चेहरे की कई फ़ोटो: बनावट सिर्फ़ सीधी, सहज फ़ोटो के वोट से; तिल वही जो दो अलग फ़ोटो में दिखे,
 * ताकि छाया या दाग तिल न बन जाए; देह की नाप पूरे शरीर वाली फ़ोटो से।
 */
function faceConsensus(samples: FaceSample[]) {
  const front = samples.filter(isFrontFace);
  const pool = front.length > 0 ? front : samples;
  const vote = <K extends 'faceShape' | 'eyes' | 'nose' | 'foreheadLines'>(key: K): SamudrikaSelection[K] => {
    const tally = new Map<SamudrikaSelection[K], number>();
    for (const s of pool) tally.set(s.selection[key], (tally.get(s.selection[key]) ?? 0) + s.quality);
    return [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0];
  };
  const seenIn = (label: string) => samples.filter((s) => s.moles.some((m) => m.labelEn === label)).length;
  const moles = samples
    .flatMap((s) => s.moles)
    .filter((m, i, all) => all.findIndex((x) => x.labelEn === m.labelEn) === i && seenIn(m.labelEn) >= 2)
    .sort((a, b) => b.contrastStrength - a.contrastStrength);
  const selection: SamudrikaSelection = {
    foreheadLines: vote('foreheadLines'), faceShape: vote('faceShape'), eyes: vote('eyes'), nose: vote('nose'), moleLocation: moles[0]?.location ?? 'none',
  };
  return { selection, moles };
}

export function mergeFacePhotos(all: SamudrikaPhotoAnalysisResult[]): SamudrikaPhotoAnalysisResult {
  const samples = keepUseful(uniqueSamples(all.flatMap((r) => r.samples ?? []), 40, (x) => [isFrontFace(x) ? 'front' : '', isFrontFace(x) && x.hairline ? 'hairline' : '', x.yaw >= 15 ? 'side+' : '', x.yaw <= -15 ? 'side-' : '', x.body ? 'body' : ''].filter(Boolean)), (list) => {
    const { selection, moles } = faceConsensus(list);
    return JSON.stringify([faceProgress(list), selection, moles.map((m) => m.labelEn).sort()]);
  }).slice(0, MAX_FACE_PHOTOS);
  const list = stillHeld(all, samples);
  if (samples.length < 2) return { ...list[0], samples };
  const { selection, moles } = faceConsensus(samples);
  // दिखाने के लिए सीधी फ़ोटो, जो मिले-जुले नतीजे के सबसे पास हो
  const rank = (r: SamudrikaPhotoAnalysisResult) => {
    const v = r.facial.validity;
    const own = { yaw: v.yawDeg, pitch: v.pitchDeg, neutral: v.expressionNeutralityPct, light: v.lightingUniformityPct, glare: v.glassesGlareDetected, width: 999 };
    const same = (['foreheadLines', 'faceShape', 'eyes', 'nose'] as const).filter((k) => r.recommendedSelection[k] === selection[k]).length;
    return (r.facial.faceDetected ? 200 : 0) + (isFrontFace(own as FaceSample) ? 100 : 0) - Math.abs(v.yawDeg) + same * 5;
  };
  const base = [...list].sort((a, b) => rank(b) - rank(a))[0];
  const moleHi = moles.length > 0 ? `दो फ़ोटो में मिला तिल: ${moles[0].labelHi}।` : 'मुख पर कोई पक्का तिल नहीं मिला।';
  const moleEn = moles.length > 0 ? `Mole seen in two photos: ${moles[0].labelEn}.` : 'No mole confirmed in two photos.';
  return {
    ...base,
    samples,
    recommendedSelection: selection,
    facial: { ...base.facial, detectedMoles: moles },
    body: samples.find((s) => s.body)?.body ?? base.body,
    summaryHi: base.summaryHi.replace(/(त्वचा-सत्यापित तिल: [^।]*।|दो फ़ोटो में मिला तिल: [^।]*।|मुख पर कोई [^।]*।)$/, moleHi),
    summaryEn: base.summaryEn.replace(/(Verified Til: [^.]*\.|Clear facial skin [^.]*\.|Mole seen [^.]*\.|No mole [^.]*\.)$/, moleEn),
    plain: undefined,
  };
}

export interface SavedSamudrikaPhotoReading {
  id: string;
  /** किस व्यक्ति का स्कैन */
  profileId?: string;
  createdAt: string;
  scanMode: SamudrikaScanMode;
  languageMode: AppLanguageMode;
  thumbnailDataUrl: string;
  artifactKey?: string;
  result: SamudrikaPhotoAnalysisResult;
}

export const SAMUDRIKA_STORAGE_KEY = 'astropi_samudrika_scans_v1';

export const SAMUDRIKA_ENGINE_CATALOG = [
  {
    name: 'MediaPipe FaceLandmarker v2 (478 Mesh + Iris + 3D Pose + 52 Blendshapes)',
    license: 'Apache-2.0 · Free & Open Source',
    roleHi: '३D मुख, नेत्र-तारा व भाव वैधता',
    roleEn: '3D Face, Iris & Expression Validity',
  },
  {
    name: 'MediaPipe PoseLandmarker (33 Landmarks · Ashta-Tala)',
    license: 'Apache-2.0 · Free & Open Source',
    roleHi: 'अष्टताल कद, आजानुबाहु व देह मुद्रा',
    roleEn: 'Ashta-Tala Height & Body Frame',
  },
  {
    name: 'YCbCr Hairline + 7-Line Forehead + Skin-Verified Til CV',
    license: 'Built-in AstroPI · 100% Offline',
    roleHi: 'त्रिभाग केश-रेखा, ७ ललाट व तिल',
    roleEn: 'Tri-Bhag Hairline, 7-Lines & Til',
  },
] as const;

const LOCAL_MEDIAPIPE_WASM = '/mediapipe/wasm';
const LOCAL_FACE_MODEL = '/mediapipe/face_landmarker.task';
const LOCAL_POSE_MODEL = '/mediapipe/pose_landmarker_lite.task';

type FaceLandmarkerLike = {
  detect: (image: HTMLImageElement | HTMLCanvasElement) => {
    faceLandmarks?: NormalizedLandmark[][];
    faceBlendshapes?: Classifications[];
    facialTransformationMatrixes?: Matrix[];
  };
};

type PoseLandmarkerLike = {
  detect: (image: HTMLImageElement | HTMLCanvasElement) => {
    landmarks?: NormalizedLandmark[][];
  };
};

let faceLandmarkerPromise: Promise<FaceLandmarkerLike | null> | null = null;
let poseLandmarkerPromise: Promise<PoseLandmarkerLike | null> | null = null;

async function getFaceLandmarker(): Promise<FaceLandmarkerLike | null> {
  if (faceLandmarkerPromise) return faceLandmarkerPromise;
  faceLandmarkerPromise = (async () => {
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(LOCAL_MEDIAPIPE_WASM);
      const opts = {
        runningMode: 'IMAGE' as const,
        numFaces: 1,
        minFaceDetectionConfidence: 0.4,
        minFacePresenceConfidence: 0.4,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      };
      try {
        const gpu = await vision.FaceLandmarker.createFromOptions(fileset, {
          ...opts,
          baseOptions: { modelAssetPath: LOCAL_FACE_MODEL, delegate: 'GPU' },
        });
        return gpu as FaceLandmarkerLike;
      } catch {
        const cpu = await vision.FaceLandmarker.createFromOptions(fileset, {
          ...opts,
          baseOptions: { modelAssetPath: LOCAL_FACE_MODEL, delegate: 'CPU' },
        });
        return cpu as FaceLandmarkerLike;
      }
    } catch (err) {
      console.warn('[SamudrikaPhotoEngine] FaceLandmarker unavailable, using fallback:', err);
      faceLandmarkerPromise = null;
      return null;
    }
  })();
  return faceLandmarkerPromise;
}

async function getPoseLandmarker(): Promise<PoseLandmarkerLike | null> {
  if (poseLandmarkerPromise) return poseLandmarkerPromise;
  poseLandmarkerPromise = (async () => {
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(LOCAL_MEDIAPIPE_WASM);
      try {
        const gpu = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: LOCAL_POSE_MODEL, delegate: 'GPU' },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.4,
          minPosePresenceConfidence: 0.4,
        });
        return gpu as PoseLandmarkerLike;
      } catch {
        const cpu = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: LOCAL_POSE_MODEL, delegate: 'CPU' },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.4,
          minPosePresenceConfidence: 0.4,
        });
        return cpu as PoseLandmarkerLike;
      }
    } catch (err) {
      console.warn('[SamudrikaPhotoEngine] PoseLandmarker unavailable, using fallback:', err);
      poseLandmarkerPromise = null;
      return null;
    }
  })();
  return poseLandmarkerPromise;
}

export async function warmSamudrikaEngines(): Promise<{ faceReady: boolean; poseReady: boolean }> {
  const [f, p] = await Promise.all([getFaceLandmarker(), getPoseLandmarker()]);
  return { faceReady: f !== null, poseReady: p !== null };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function distLm(a: NormalizedLandmark, b: NormalizedLandmark, w: number, h: number): number {
  return Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
}

function rgbToYCbCr(r: number, g: number, b: number): { y: number; cb: number; cr: number } {
  return coreRgbToYCbCr(r, g, b);
}

/**
 * Extract 3D Head Pose Angles (Yaw, Pitch, Roll in Degrees) from MediaPipe Matrix or Landmarks
 */
function extractHeadPoseAngles(
  mat: Matrix | undefined,
  lm: NormalizedLandmark[] | undefined,
  w: number,
  h: number
): { yawDeg: number; pitchDeg: number; rollDeg: number } {
  let yawDeg = 0;
  let pitchDeg = 0;
  let rollDeg = 0;

  if (mat && mat.data && mat.data.length >= 16) {
    const d = mat.data;
    // OpenGL column-major 3x3 rotation top-left
    const m00 = d[0];
    const m10 = d[1];
    const m20 = d[2];
    const m21 = d[6];
    const m22 = d[10];
    const sy = Math.hypot(m00, m10);
    if (sy > 1e-4) {
      yawDeg = (Math.atan2(-m20, sy) * 180) / Math.PI;
      pitchDeg = (Math.atan2(m21, m22) * 180) / Math.PI;
      // मॉडल का y ऊपर की ओर है, चित्र का नीचे की ओर: चिह्न उलटना ज़रूरी, वरना तिरछा चेहरा सीधा होने की जगह दुगुना तिरछा होता है
      rollDeg = (-Math.atan2(m10, m00) * 180) / Math.PI;
    }
  } else if (lm && lm.length >= 468) {
    // 2D geometric fallback
    const dy = (lm[263].y - lm[33].y) * h;
    const dx = (lm[263].x - lm[33].x) * w;
    rollDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    const midEyeX = (lm[33].x + lm[263].x) * 0.5;
    const faceW = Math.max(0.05, Math.abs(lm[454].x - lm[234].x));
    yawDeg = ((lm[1].x - midEyeX) / faceW) * 90;
  }

  return {
    yawDeg: Number(clamp(yawDeg, -60, 60).toFixed(1)),
    pitchDeg: Number(clamp(pitchDeg, -60, 60).toFixed(1)),
    rollDeg: Number(clamp(rollDeg, -45, 45).toFixed(1)),
  };
}

/**
 * Evaluate 52 Face Blendshapes for Expression Neutrality
 */
function evaluateBlendshapeNeutrality(blend: Classifications | undefined): {
  neutralityPct: number;
  labelHi: string;
  labelEn: string;
} {
  if (!blend || !blend.categories || blend.categories.length === 0) {
    return {
      neutralityPct: 86,
      labelHi: 'स्वाभाविक तटस्थ मुद्रा',
      labelEn: 'Natural Neutral Pose',
    };
  }
  const map = new Map<string, number>();
  for (const c of blend.categories) {
    map.set(c.categoryName, c.score);
  }
  const smile = Math.max(map.get('mouthSmileLeft') ?? 0, map.get('mouthSmileRight') ?? 0);
  const squint = Math.max(map.get('eyeSquintLeft') ?? 0, map.get('eyeSquintRight') ?? 0);
  const browUp = map.get('browInnerUp') ?? 0;
  const jawOpen = map.get('jawOpen') ?? 0;

  const penalty = smile * 38 + squint * 35 + browUp * 22 + jawOpen * 35;
  const neutralityPct = Math.round(clamp(100 - penalty, 32, 99));

  if (smile > 0.35) {
    return {
      neutralityPct,
      labelHi: 'मुस्कान मुद्रा (गाल/जबड़े पर हल्का खिंचाव)',
      labelEn: 'Smiling Expression (Slight Cheek/Jaw Shift)',
    };
  }
  if (squint > 0.35) {
    return {
      neutralityPct,
      labelHi: 'संकुचित नेत्र (आँखें सिकुड़ी हुई)',
      labelEn: 'Squinting Expression (Narrowed Eyes)',
    };
  }
  if (browUp > 0.4) {
    return {
      neutralityPct,
      labelHi: 'उठी हुई भौंहें (ललाट पर अस्थायी सिलवट)',
      labelEn: 'Raised Brows (Temporary Forehead Creasing)',
    };
  }
  return {
    neutralityPct,
    labelHi: 'तटस्थ व शांत सामुद्रिक मुद्रा',
    labelEn: 'Neutral & Balanced Expression',
  };
}

/**
 * Evaluate Left-vs-Right Lighting Uniformity & Specular Eye Glare (Glasses Check)
 */
function evaluateLightingAndGlare(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lm: NormalizedLandmark[] | undefined
): {
  lightingUniformityPct: number;
  lightingWarningHi: string | null;
  lightingWarningEn: string | null;
  glassesGlareDetected: boolean;
} {
  if (!lm || lm.length < 468) {
    return {
      lightingUniformityPct: 80,
      lightingWarningHi: null,
      lightingWarningEn: null,
      glassesGlareDetected: false,
    };
  }

  const sampleRegionLum = (xNorm: number, yNorm: number, radPx = 10) => {
    const cx = Math.floor(clamp(xNorm, 0.05, 0.95) * w);
    const cy = Math.floor(clamp(yNorm, 0.05, 0.95) * h);
    const x0 = Math.max(0, cx - radPx);
    const y0 = Math.max(0, cy - radPx);
    const bw = Math.min(w - x0, radPx * 2);
    const bh = Math.min(h - y0, radPx * 2);
    if (bw < 2 || bh < 2) return { mean: 128, specularFrac: 0 };
    const data = ctx.getImageData(x0, y0, bw, bh).data;
    let sum = 0;
    let bright = 0;
    const total = bw * bh;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      sum += lum;
      if (lum > 246) bright++;
    }
    return { mean: sum / total, specularFrac: bright / total };
  };

  const lCheek = sampleRegionLum(lm[50].x, lm[50].y, 12);
  const rCheek = sampleRegionLum(lm[280].x, lm[280].y, 12);
  const diff = Math.abs(lCheek.mean - rCheek.mean);
  const lightingUniformityPct = Math.round(clamp(100 - diff * 1.15, 38, 99));

  const lEyeGlare = sampleRegionLum((lm[33].x + lm[133].x) * 0.5, (lm[159].y + lm[145].y) * 0.5, 10);
  const rEyeGlare = sampleRegionLum((lm[362].x + lm[263].x) * 0.5, (lm[386].y + lm[374].y) * 0.5, 10);
  const glassesGlareDetected = lEyeGlare.specularFrac > 0.08 || rEyeGlare.specularFrac > 0.08;

  const uneven = lightingUniformityPct < 74;
  return {
    lightingUniformityPct,
    lightingWarningHi: uneven
      ? 'एक तरफ की रोशनी अधिक तेज़ है — समरूपता व तिल जाँच हेतु सामने से समान उजाला रखें।'
      : null,
    lightingWarningEn: uneven
      ? 'Uneven side lighting detected — front daylight improves symmetry & Til accuracy.'
      : null,
    glassesGlareDetected,
  };
}

/**
 * Detect Real Hairline (Trichion) Using Skin Chroma Continuity Upward from Forehead Landmark #10
 */
function detectHairlineAndTriBhag(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lm: NormalizedLandmark[] | undefined,
  manualHairlineFrac?: number
): SamudrikaTriBhagRatio {
  if (!lm || lm.length < 468) {
    return {
      hairlineYNorm: 0.18,
      hairlineSource: 'estimated',
      upperThirdPct: 33,
      middleThirdPct: 34,
      lowerThirdPct: 33,
      balanceScore: 80,
      dominantZoneHi: 'संतुलित त्रिभाग अनुपात',
      dominantZoneEn: 'Balanced Tri-Bhag Ratio',
      summaryHi: 'चेहरा अपलोड करने पर वास्तविक केश-रेखा से ब्रह्मा-विष्णु-रुद्र त्रिभाग मापा जाता है।',
      summaryEn: 'Upload a front portrait to measure real Trichion hairline and Tri-Bhag ratios.',
    };
  }

  const glabella = lm[9];
  const subnasale = lm[2];
  const chin = lm[152];
  const foreRef = lm[10];

  // Sample skin baseline from center forehead below landmark #10
  const refX = Math.floor(clamp(glabella.x, 0.1, 0.9) * w);
  const refY = Math.floor(clamp((glabella.y + foreRef.y) * 0.5, 0.05, 0.85) * h);
  const patch = ctx.getImageData(Math.max(0, refX - 8), Math.max(0, refY - 6), 16, 12).data;
  let refCb = 0;
  let refCr = 0;
  let refYlum = 0;
  const pxCount = patch.length / 4;
  for (let i = 0; i < patch.length; i += 4) {
    const ycc = rgbToYCbCr(patch[i], patch[i + 1], patch[i + 2]);
    refYlum += ycc.y;
    refCb += ycc.cb;
    refCr += ycc.cr;
  }
  refYlum /= pxCount;
  refCb /= pxCount;
  refCr /= pxCount;

  // Walk upward from foreRef.y until skin chroma/luminance deviates (hairline)
  let hairlineYNorm = clamp(foreRef.y - (glabella.y - foreRef.y) * 0.35, 0.02, foreRef.y);
  let hairlineSource: SamudrikaTriBhagRatio['hairlineSource'] = 'estimated';

  if (typeof manualHairlineFrac === 'number' && manualHairlineFrac > 0.01 && manualHairlineFrac < glabella.y - 0.03) {
    hairlineYNorm = manualHairlineFrac;
    hairlineSource = 'manual';
  } else {
    const startScanY = Math.floor(foreRef.y * h);
    const maxWalkUp = Math.floor(Math.max(12, (glabella.y - foreRef.y) * h * 1.45));
    const topLimitY = Math.max(3, startScanY - maxWalkUp);
    const colStart = Math.max(2, refX - 10);
    const colWidth = Math.min(w - colStart, 20);
    let nonSkinStreak = 0;

    // Adaptive elliptical tolerance derived from subject forehead patch + Gray-World compensation
    const balancedPatch = applyGrayWorldWhiteBalance(patch, 16, 12);
    const patchCbs: number[] = [];
    const patchCrs: number[] = [];
    for (let i = 0; i < balancedPatch.length; i += 4) {
      const ycc = rgbToYCbCr(balancedPatch[i], balancedPatch[i + 1], balancedPatch[i + 2]);
      patchCbs.push(ycc.cb);
      patchCrs.push(ycc.cr);
    }
    const cbVar = patchCbs.reduce((a, v) => a + (v - refCb) ** 2, 0) / Math.max(1, patchCbs.length);
    const crVar = patchCrs.reduce((a, v) => a + (v - refCr) ** 2, 0) / Math.max(1, patchCrs.length);
    const chromaRad = Math.max(18, Math.min(34, Math.hypot(Math.sqrt(cbVar), Math.sqrt(crVar)) * 2.5 + 14));

    for (let y = startScanY; y >= topLimitY; y--) {
      const rowData = ctx.getImageData(colStart, y, colWidth, 1).data;
      let skinPixels = 0;
      for (let x = 0; x < colWidth; x++) {
        const idx = x * 4;
        const ycc = rgbToYCbCr(rowData[idx], rowData[idx + 1], rowData[idx + 2]);
        const chromaDist = Math.hypot(ycc.cb - refCb, ycc.cr - refCr);
        const lumDiff = Math.abs(ycc.y - refYlum);
        if (chromaDist < chromaRad && lumDiff < 54) {
          skinPixels++;
        }
      }
      if (skinPixels < colWidth * 0.42) {
        nonSkinStreak++;
        if (nonSkinStreak >= 3) {
          hairlineYNorm = clamp((y + 3) / h, 0.02, foreRef.y);
          hairlineSource = 'skin-detected';
          break;
        }
      } else {
        nonSkinStreak = 0;
      }
    }
  }

  const uH = Math.max(0.02, glabella.y - hairlineYNorm);
  const mH = Math.max(0.02, subnasale.y - glabella.y);
  const lH = Math.max(0.02, chin.y - subnasale.y);
  const sumH = uH + mH + lH;

  const upperThirdPct = Math.round((uH / sumH) * 100);
  const middleThirdPct = Math.round((mH / sumH) * 100);
  const lowerThirdPct = Math.max(10, 100 - upperThirdPct - middleThirdPct);

  const maxDiff =
    Math.abs(upperThirdPct - 33.3) +
    Math.abs(middleThirdPct - 33.3) +
    Math.abs(lowerThirdPct - 33.3);
  const balanceScore = Math.round(clamp(98 - maxDiff * 1.6, 52, 97));

  let dominantZoneHi = 'संतुलित ब्रह्मा–विष्णु–रुद्र त्रिभाग';
  let dominantZoneEn = 'Balanced Brahma–Vishnu–Rudra Harmony';
  if (upperThirdPct >= middleThirdPct + 4 && upperThirdPct >= lowerThirdPct + 4) {
    dominantZoneHi = 'उच्च ललाट (ब्रह्मांश प्रमुख — प्रखर बुद्धि व दूरदृष्टि)';
    dominantZoneEn = 'Elevated Upper Third (Intellect, Planning & Foresight)';
  } else if (middleThirdPct >= upperThirdPct + 4 && middleThirdPct >= lowerThirdPct + 4) {
    dominantZoneHi = 'प्रबल मध्य-भाग (विष्ण्वांश प्रमुख — कर्मठता व महत्वाकांक्षा)';
    dominantZoneEn = 'Prominent Middle Third (Drive, Ambition & Execution)';
  } else if (lowerThirdPct >= upperThirdPct + 4 && lowerThirdPct >= middleThirdPct + 4) {
    dominantZoneHi = 'पुष्ट अधो-भाग (रुद्रांश प्रमुख — संकल्प, प्राण व भोग-बल)';
    dominantZoneEn = 'Strong Lower Third (Grit, Vitality & Material Endurance)';
  }

  return {
    hairlineYNorm,
    hairlineSource,
    upperThirdPct,
    middleThirdPct,
    lowerThirdPct,
    balanceScore,
    dominantZoneHi,
    dominantZoneEn,
    summaryHi: `केश-रेखा से ठोड़ी तक ३ खंड: ललाट ${upperThirdPct}% : मध्य ${middleThirdPct}% : अधो-भाग ${lowerThirdPct}% (${balanceScore}% संतुलन)।`,
    summaryEn: `Classical 3-fold vertical facial split: Forehead ${upperThirdPct}% : Mid-Face ${middleThirdPct}% : Jaw/Chin ${lowerThirdPct}% (${balanceScore}% balance).`,
  };
}

/**
 * Deskewed 7-Planetary Forehead Line Mapper (Shani -> Chandra)
 */
const FOREHEAD_7_PLANETS: {
  planetKey: ForeheadPlanetaryLineReading['planetKey'];
  nameHi: string;
  nameEn: string;
}[] = [
  { planetKey: 'saturn', nameHi: 'शनि रेखा (शीर्ष कर्म-रेखा)', nameEn: 'Saturn Line (Karma & Longevity)' },
  { planetKey: 'jupiter', nameHi: 'गुरु रेखा (धर्म व विवेक)', nameEn: 'Jupiter Line (Wisdom & Grace)' },
  { planetKey: 'mars', nameHi: 'मंगल रेखा (साहस व ऊर्जा)', nameEn: 'Mars Line (Courage & Will)' },
  { planetKey: 'sun', nameHi: 'सूर्य रेखा (कीर्ति व तेज)', nameEn: 'Sun Line (Honor & Authority)' },
  { planetKey: 'venus', nameHi: 'शुक्र रेखा (कला व सुख)', nameEn: 'Venus Line (Harmony & Charisma)' },
  { planetKey: 'mercury', nameHi: 'बुध रेखा (वाक् व व्यापार)', nameEn: 'Mercury Line (Speech & Trade)' },
  { planetKey: 'moon', nameHi: 'चन्द्र रेखा (भ्रू-समीप मन)', nameEn: 'Moon Line (Intuition & Calm)' },
];

function analyzeSevenForeheadLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lm: NormalizedLandmark[] | undefined,
  hairlineYNorm: number
): {
  creaseCount: number;
  classification: SamudrikaSelection['foreheadLines'];
  planetaryLines: ForeheadPlanetaryLineReading[];
} {
  let xMin = 0.34;
  let xMax = 0.66;
  let yTop = clamp(hairlineYNorm + 0.01, 0.02, 0.4);
  let yBottom = 0.34;

  if (lm && lm.length >= 468) {
    const lT = lm[54] ?? lm[21];
    const rT = lm[284] ?? lm[251];
    const gl = lm[9] ?? lm[168];
    xMin = clamp(Math.min(lT.x, rT.x) + 0.02, 0.05, 0.9);
    xMax = clamp(Math.max(lT.x, rT.x) - 0.02, xMin + 0.04, 0.95);
    yBottom = clamp(gl.y - 0.012, 0.1, 0.9);
    yTop = clamp(hairlineYNorm + 0.006, 0.02, yBottom - 0.028);
  }

  const px = Math.floor(xMin * w);
  const py = Math.floor(yTop * h);
  const pw = Math.max(14, Math.floor((xMax - xMin) * w));
  const ph = Math.max(14, Math.floor((yBottom - yTop) * h));
  const imgData = ctx.getImageData(px, py, pw, ph).data;

  const rowDip = new Float32Array(ph);
  const rowContinuity = new Float32Array(ph);

  // Measure per-row horizontal gradient dip + continuity across forehead width
  const rowLum = new Float32Array(ph);
  for (let y = 0; y < ph; y++) {
    let sum = 0;
    for (let x = 0; x < pw; x++) {
      const idx = (y * pw + x) * 4;
      sum += 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
    }
    rowLum[y] = sum / pw;
  }

  for (let y = 2; y < ph - 2; y++) {
    let localSum = 0;
    for (let k = -2; k <= 2; k++) localSum += rowLum[y + k];
    const localMean = localSum / 5;
    rowDip[y] = Math.max(0, localMean - rowLum[y]);

    let darkCols = 0;
    for (let x = 0; x < pw; x++) {
      const idx = (y * pw + x) * 4;
      const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
      if (localMean - lum > 2.5) darkCols++;
    }
    rowContinuity[y] = (darkCols / pw) * 100;
  }

  // Evaluate each of the 7 planetary horizontal bands
  const bandSize = ph / 7;
  let clearBands = 0;
  let subtleBands = 0;

  const planetaryLines: ForeheadPlanetaryLineReading[] = FOREHEAD_7_PLANETS.map((meta, idx) => {
    const r0 = Math.max(1, Math.floor(idx * bandSize));
    const r1 = Math.min(ph - 2, Math.ceil((idx + 1) * bandSize));
    let maxDip = 0;
    let bestCont = 0;
    for (let y = r0; y <= r1; y++) {
      if (rowDip[y] > maxDip) {
        maxDip = rowDip[y];
        bestCont = rowContinuity[y];
      }
    }
    const strengthPct = Math.round(clamp(42 + maxDip * 11, 35, 95));
    const continuityPct = Math.round(clamp(bestCont * 1.45, 25, 96));
    const status: ForeheadPlanetaryLineReading['status'] =
      maxDip >= 2.6 ? 'clear' : maxDip >= 1.3 ? 'subtle' : 'absent';
    if (status === 'clear') clearBands++;
    else if (status === 'subtle') subtleBands++;

    return {
      ...meta,
      status,
      strengthPct,
      continuityPct,
      yRatioInForehead: Number(((idx + 0.5) / 7).toFixed(2)),
    };
  });

  const creaseCount = clearBands > 0 ? clearBands : subtleBands >= 3 ? 2 : 0;
  const classification: SamudrikaSelection['foreheadLines'] =
    creaseCount >= 3 ? '3-clear' : creaseCount >= 1 ? '1-2-deep' : 'broad-smooth';

  return { creaseCount, classification, planetaryLines };
}

/**
 * Analyze Iris (#468-#477), Eyebrows, Lips & Chin from 478 Landmarks
 */
function analyzeFacialSubFeatures(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lm: NormalizedLandmark[] | undefined
): SamudrikaFacialSubFeatures {
  if (!lm || lm.length < 468) {
    return {
      eyeTypeHi: 'संतुलित शांत नेत्र',
      eyeTypeEn: 'Balanced Calm Eyes',
      irisToEyeRatio: 0.42,
      cornealSparklePct: 76,
      eyebrowTypeHi: 'संतुलित धनुषाकार भृकुटि',
      eyebrowTypeEn: 'Balanced Crescent Eyebrows',
      ajnaGapRatio: 0.28,
      lipTypeHi: 'सम-अनुपातित ओष्ठ',
      lipTypeEn: 'Balanced Lip Proportions',
      lipBalanceRatio: 0.85,
      chinTypeHi: 'सुडौल संतुलित ठोड़ी',
      chinTypeEn: 'Balanced Contoured Chin',
    };
  }

  // Iris diameter (#469-#471 right/left iris boundary in 478 model)
  let irisToEyeRatio = 0.42;
  const lEyeW = Math.max(4, distLm(lm[33], lm[133], w, h));
  const rEyeW = Math.max(4, distLm(lm[362], lm[263], w, h));
  if (lm.length >= 478) {
    const lIrisW = distLm(lm[469], lm[471], w, h);
    const rIrisW = distLm(lm[474], lm[476], w, h);
    irisToEyeRatio = Number((((lIrisW / lEyeW) + (rIrisW / rEyeW)) / 2).toFixed(2));
  }

  // Corneal Sparkle (Contrast around eye center)
  let cornealSparklePct = 76;
  const irisCenter = lm[468] ?? {
    x: (lm[33].x + lm[133].x) * 0.5,
    y: (lm[159].y + lm[145].y) * 0.5,
    z: 0,
  };
  const ex = Math.floor(clamp(irisCenter.x, 0.05, 0.95) * w);
  const ey = Math.floor(clamp(irisCenter.y, 0.05, 0.95) * h);
  const eyePatch = ctx.getImageData(Math.max(0, ex - 6), Math.max(0, ey - 5), 12, 10).data;
  let minE = 255;
  let maxE = 0;
  for (let i = 0; i < eyePatch.length; i += 4) {
    const lum = 0.299 * eyePatch[i] + 0.587 * eyePatch[i + 1] + 0.114 * eyePatch[i + 2];
    if (lum < minE) minE = lum;
    if (lum > maxE) maxE = lum;
  }
  cornealSparklePct = Math.round(clamp(45 + (maxE - minE) * 0.45, 50, 96));

  const eyeTilt = Math.abs(lm[33].y - lm[133].y) * h / lEyeW;
  let eyeTypeHi = 'कमल-नयन (प्रशांत व आकर्षणयुक्त नेत्र)';
  let eyeTypeEn = 'Kamal-Nayana (Balanced Lotus Eyes)';
  if (cornealSparklePct >= 82 && irisToEyeRatio >= 0.41) {
    eyeTypeHi = 'तेजस्वी मृग-नयन (तीक्ष्ण दृष्टि व प्रबल तेज)';
    eyeTypeEn = 'Tejasvi Mriga-Nayana (Radiant & Expressive Gaze)';
  } else if (eyeTilt >= 0.075) {
    eyeTypeHi = 'मीनाक्षी नेत्र (तीखे बाह्य कोने व कूटनीतिक सूझ)';
    eyeTypeEn = 'Meenakshi Gaze (Almond Lift & Sharp Perception)';
  }

  // Eyebrows (#70 outer -> #105 arch -> #107 inner, #336 inner -> #334 arch -> #300 outer)
  const browGap = distLm(lm[107], lm[336], w, h);
  const interOcular = Math.max(6, distLm(lm[133], lm[362], w, h));
  const ajnaGapRatio = Number((browGap / interOcular).toFixed(2));
  const browArch = Math.max(0, ((lm[70].y + lm[107].y) * 0.5 - lm[105].y) * h) / lEyeW;

  let eyebrowTypeHi = 'सम-धनुषाकार भृकुटि (उत्तम आज्ञा-संतुलन)';
  let eyebrowTypeEn = 'Crescent-Arched Brows (Clear Ajna Balance)';
  if (ajnaGapRatio < 0.72) {
    eyebrowTypeHi = 'समीपस्थ भृकुटि (गहन एकाग्रता व संवेदनशील मन)';
    eyebrowTypeEn = 'Close-Set Brows (Deep Concentration & Intensity)';
  } else if (browArch >= 0.14) {
    eyebrowTypeHi = 'उन्नत धनुषाकार भृकुटि (कल्पनाशीलता व नेतृत्व)';
    eyebrowTypeEn = 'High-Arched Brows (Creative Vision & Poise)';
  }

  // Lips (#0 top outer -> #13 top inner, #14 bottom inner -> #17 bottom outer, #61-#291 corners)
  const upperLipH = Math.max(1, distLm(lm[0], lm[13], w, h));
  const lowerLipH = Math.max(1, distLm(lm[14], lm[17], w, h));
  const lipBalanceRatio = Number((upperLipH / lowerLipH).toFixed(2));
  const mouthW = distLm(lm[61], lm[291], w, h);
  const noseW = Math.max(4, distLm(lm[98], lm[327], w, h));

  let lipTypeHi = 'संतुलित मधुर ओष्ठ (सुस्पष्ट वाणी व उदारता)';
  let lipTypeEn = 'Balanced Full Lips (Persuasive Speech & Warmth)';
  if (lipBalanceRatio > 1.05) {
    lipTypeHi = 'उन्नत ऊर्ध्व ओष्ठ (स्वाभिमान व निर्णायक कथन)';
    lipTypeEn = 'Defined Upper Lip (Self-Respect & Crisp Articulation)';
  } else if (mouthW / noseW >= 1.55) {
    lipTypeHi = 'विस्तृत प्रसन्न ओष्ठ (नेतृत्व, साहस व समृद्धि)';
    lipTypeEn = 'Generous Smile Width (Leadership & Open-Heartedness)';
  }

  // Chin (#152 menton, #17 bottom lip, #148/#377 chin sides)
  const chinW = distLm(lm[148], lm[377], w, h);
  const jawW = Math.max(6, distLm(lm[172], lm[397], w, h));
  const chinRatio = chinW / jawW;
  let chinTypeHi = 'सुडौल संतुलित हनु (स्थिर संकल्प व धैर्य)';
  let chinTypeEn = 'Contoured Balanced Chin (Steady Will & Poise)';
  if (chinRatio >= 0.62) {
    chinTypeHi = 'पुष्ट व चौड़ी हनु (अटूट हठ, कर्मठता व दीर्घायु)';
    chinTypeEn = 'Broad Prominent Chin (High Tenacity & Endurance)';
  } else if (chinRatio <= 0.48) {
    chinTypeHi = 'तीक्ष्ण कलात्मक हनु (तीव्र बुद्धि व कूटनीति)';
    chinTypeEn = 'Tapered Refined Chin (Quick Intellect & Diplomacy)';
  }

  return {
    eyeTypeHi,
    eyeTypeEn,
    irisToEyeRatio,
    cornealSparklePct,
    eyebrowTypeHi,
    eyebrowTypeEn,
    ajnaGapRatio,
    lipTypeHi,
    lipTypeEn,
    lipBalanceRatio,
    chinTypeHi,
    chinTypeEn,
  };
}

/**
 * Enhanced YCbCr Skin-Verified Circular Til / Mole Cluster Detector
 * Rejects beard stubble, dark glasses shadows, and wide uneven shadow gradients.
 */
function scanFacialMolesSafe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lm: NormalizedLandmark[] | undefined,
  dismissedLocations: SamudrikaSelection['moleLocation'][] = []
): SamudrikaDetectedMole[] {
  if (!lm || lm.length < 468) return [];

  const foreheadCenter = lm[10];
  const rightTemple = lm[284];
  const eyebrowCenter = lm[9];
  const leftCheek = lm[50];
  const rightCheek = lm[280];
  const chinTip = lm[152];
  const lowerLip = lm[17];

  const roiSpecs: {
    location: SamudrikaSelection['moleLocation'];
    labelHi: string;
    labelEn: string;
    xNorm: number;
    yNorm: number;
    radiusNorm: number;
  }[] = [
    {
      location: 'forehead-right',
      labelHi: 'दायाँ माथा / ललाट तिल',
      labelEn: 'Right Forehead Til',
      xNorm: (foreheadCenter.x + rightTemple.x) * 0.5,
      yNorm: (foreheadCenter.y + rightTemple.y) * 0.5,
      radiusNorm: 0.032,
    },
    {
      location: 'eyebrow-center',
      labelHi: 'आज्ञा-चक्र (भौंहों के मध्य) तिल',
      labelEn: 'Between-Eyebrows (Ajna) Til',
      xNorm: eyebrowCenter.x,
      yNorm: eyebrowCenter.y,
      radiusNorm: 0.018,
    },
    {
      location: 'cheek',
      labelHi: 'बायाँ गाल तिल',
      labelEn: 'Left Cheek Til',
      xNorm: leftCheek.x,
      yNorm: leftCheek.y,
      radiusNorm: 0.03,
    },
    {
      location: 'cheek',
      labelHi: 'दायाँ गाल तिल',
      labelEn: 'Right Cheek Til',
      xNorm: rightCheek.x,
      yNorm: rightCheek.y,
      radiusNorm: 0.03,
    },
    {
      location: 'chin',
      labelHi: 'ठोड़ी पर तिल',
      labelEn: 'Chin Til',
      xNorm: (chinTip.x + lowerLip.x) * 0.5,
      yNorm: (chinTip.y + lowerLip.y) * 0.52,
      radiusNorm: 0.022,
    },
  ];

  const found: SamudrikaDetectedMole[] = [];

  for (const spec of roiSpecs) {
    if (dismissedLocations.includes(spec.location)) continue;

    const cx = Math.floor(clamp(spec.xNorm, 0.05, 0.95) * w);
    const cy = Math.floor(clamp(spec.yNorm, 0.05, 0.95) * h);
    const rad = Math.max(8, Math.floor(spec.radiusNorm * Math.min(w, h)));

    const x0 = Math.max(0, cx - rad);
    const y0 = Math.max(0, cy - rad);
    const bw = Math.min(w - x0, rad * 2);
    const bh = Math.min(h - y0, rad * 2);
    if (bw < 6 || bh < 6) continue;

    const rawPatch = ctx.getImageData(x0, y0, bw, bh).data;
    const balancedPatch = applyGrayWorldWhiteBalance(rawPatch, bw, bh);
    const skinModel = calibrateSkinChromaModel(balancedPatch, bw, bh);
    const lums: number[] = [];
    let skinPxCount = 0;

    for (let i = 0; i < balancedPatch.length; i += 4) {
      const r = balancedPatch[i];
      const g = balancedPatch[i + 1];
      const b = balancedPatch[i + 2];
      const ycc = rgbToYCbCr(r, g, b);
      lums.push(ycc.y);
      if (isAdaptiveSkinPixel(r, g, b, skinModel)) {
        skinPxCount++;
      }
    }

    // Reject regions dominated by hair/beard rather than smooth skin
    if (skinPxCount < bw * bh * 0.48) continue;

    const sorted = [...lums].sort((a, b) => a - b);
    const medianSkinLum = sorted[Math.floor(sorted.length * 0.65)] ?? 128;

    let bestDrop = 0;
    let bestX = cx;
    let bestY = cy;
    let darkCount = 0;

    for (let y = 2; y < bh - 2; y++) {
      for (let x = 2; x < bw - 2; x++) {
        const idx = y * bw + x;
        const drop = medianSkinLum - lums[idx];
        if (drop >= 30) {
          darkCount++;
          if (drop > bestDrop) {
            bestDrop = drop;
            bestX = x0 + x;
            bestY = y0 + y;
          }
        }
      }
    }

    const areaFrac = darkCount / Math.max(1, bw * bh);
    // Strict compact-spot check (between 1.2% and 11% of ROI so shadows & beards don't false-trigger)
    if (areaFrac >= 0.012 && areaFrac <= 0.11 && bestDrop >= 36) {
      found.push({
        location: spec.location,
        labelHi: spec.labelHi,
        labelEn: spec.labelEn,
        xNorm: bestX / w,
        yNorm: bestY / h,
        contrastStrength: Math.round(clamp(bestDrop, 36, 95)),
      });
    }
  }

  return found.sort((a, b) => b.contrastStrength - a.contrastStrength);
}

/**
 * Main Upgraded Offline Samudrika Vidya Photo Analyzer
 */
async function analyzeSamudrikaPhotoOfflineCore(params: {
  img: HTMLImageElement;
  scanMode: SamudrikaScanMode;
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  manualHairlineFrac?: number;
  dismissedMoleLocations?: SamudrikaSelection['moleLocation'][];
}): Promise<SamudrikaPhotoAnalysisResult> {
  const { img, scanMode, kundali, manualHairlineFrac, dismissedMoleLocations } = params;
  const maxDim = 640;
  const natW = img.naturalWidth || img.width || 480;
  const natH = img.naturalHeight || img.height || 480;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(160, Math.round(natW * scale));
  const h = Math.max(160, Math.round(natH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.drawImage(img, 0, 0, w, h);

  // Measure overall image brightness & edge sharpness
  const sampleData = ctx.getImageData(0, 0, w, h).data;
  let lumSum = 0;
  let edgeSum = 0;
  const step = 4;
  let count = 0;
  for (let y = 0; y < h - step; y += step) {
    for (let x = 0; x < w - step; x += step) {
      const i = (y * w + x) * 4;
      const j = (y * w + (x + step)) * 4;
      const lum = 0.299 * sampleData[i] + 0.587 * sampleData[i + 1] + 0.114 * sampleData[i + 2];
      const lumNext = 0.299 * sampleData[j] + 0.587 * sampleData[j + 1] + 0.114 * sampleData[j + 2];
      lumSum += lum;
      edgeSum += Math.abs(lum - lumNext);
      count++;
    }
  }
  const avgLum = lumSum / Math.max(1, count);
  const avgEdge = edgeSum / Math.max(1, count);
  const imageQualityScore = Math.round(
    clamp((avgLum >= 45 && avgLum <= 220 ? 55 : 32) + Math.min(45, avgEdge * 2.4), 28, 98)
  );

  // Execute MediaPipe FaceLandmarker + PoseLandmarker
  const shouldRunFace = scanMode === 'auto' || scanMode === 'face';
  const shouldRunPose = scanMode === 'auto' || scanMode === 'body';

  const [faceLmInst, poseLmInst] = await Promise.all([
    shouldRunFace ? getFaceLandmarker() : Promise.resolve(null),
    shouldRunPose ? getPoseLandmarker() : Promise.resolve(null),
  ]);

  const faceRes = faceLmInst ? faceLmInst.detect(workCanvas) : null;
  const poseRes = poseLmInst ? poseLmInst.detect(workCanvas) : null;

  const faceLms = faceRes?.faceLandmarks?.[0];
  const poseLms = poseRes?.landmarks?.[0];
  const faceDetected = Boolean(faceLms && faceLms.length >= 468);
  const poseDetected = Boolean(poseLms && poseLms.length >= 25);
  const engineReady = faceLmInst !== null || poseLmInst !== null;

  // 1. 3D Head Pose Matrix & Roll Deskewed Canvas for Forehead/Symmetry
  const poseAngles = extractHeadPoseAngles(
    faceRes?.facialTransformationMatrixes?.[0],
    faceLms,
    w,
    h
  );
  const headPoseValid = Math.abs(poseAngles.yawDeg) <= 14 && Math.abs(poseAngles.pitchDeg) <= 14;
  const blendEval = evaluateBlendshapeNeutrality(faceRes?.faceBlendshapes?.[0]);
  const lightEval = evaluateLightingAndGlare(ctx, w, h, faceLms);

  // Create Roll-Deskewed Canvas when Roll > 1.5° so Forehead Lines & Til run perfectly horizontal
  let evalCtx = ctx;
  let evalFaceLms = faceLms;
  if (faceLms && faceLms.length >= 468 && Math.abs(poseAngles.rollDeg) > 1.5) {
    const deskewCanvas = document.createElement('canvas');
    deskewCanvas.width = w;
    deskewCanvas.height = h;
    const dCtx = deskewCanvas.getContext('2d');
    if (dCtx) {
      const midEyeX = ((faceLms[33].x + faceLms[263].x) * 0.5) * w;
      const midEyeY = ((faceLms[33].y + faceLms[263].y) * 0.5) * h;
      const rad = (-poseAngles.rollDeg * Math.PI) / 180;
      dCtx.translate(midEyeX, midEyeY);
      dCtx.rotate(rad);
      dCtx.translate(-midEyeX, -midEyeY);
      dCtx.drawImage(workCanvas, 0, 0);
      dCtx.setTransform(1, 0, 0, 1, 0, 0);
      evalCtx = dCtx;
      // Rotate normalized landmark coordinates equivalently around eye midpoint
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      evalFaceLms = faceLms.map((pt) => {
        const px = pt.x * w - midEyeX;
        const py = pt.y * h - midEyeY;
        return {
          ...pt,
          x: (px * cosR - py * sinR + midEyeX) / w,
          y: (px * sinR + py * cosR + midEyeY) / h,
        };
      });
    }
  }

  const headPoseWarningHi = !headPoseValid
    ? `चेहरा थोड़ा मुड़ा हुआ है (Yaw ${poseAngles.yawDeg}°, Pitch ${poseAngles.pitchDeg}°) — सीधा सामने देखकर फ़ोटो लेने से समरूपता अधिक सटीक आएगी।`
    : null;
  const headPoseWarningEn = !headPoseValid
    ? `Head tilted/turned (Yaw ${poseAngles.yawDeg}°, Pitch ${poseAngles.pitchDeg}°) — a straight front gaze yields stricter symmetry.`
    : null;

  const overallValidityScore = Math.round(
    clamp(
      (headPoseValid ? 35 : 18) +
        blendEval.neutralityPct * 0.35 +
        lightEval.lightingUniformityPct * 0.3 -
        (lightEval.glassesGlareDetected ? 8 : 0),
      35,
      98
    )
  );

  // 2. Real Hairline + Tri-Bhag Ratio + 7-Planetary Forehead Lines + Sub-Features + Moles
  const triBhag = detectHairlineAndTriBhag(evalCtx, w, h, evalFaceLms, manualHairlineFrac);
  const foreheadScan = analyzeSevenForeheadLines(evalCtx, w, h, evalFaceLms, triBhag.hairlineYNorm);
  const subFeatures = analyzeFacialSubFeatures(evalCtx, w, h, evalFaceLms);
  const detectedMoles = scanFacialMolesSafe(evalCtx, w, h, evalFaceLms, dismissedMoleLocations);
  const primaryMole: SamudrikaSelection['moleLocation'] = detectedMoles[0]?.location ?? 'none';

  let faceShape: SamudrikaSelection['faceShape'] = 'oval';
  let eyes: SamudrikaSelection['eyes'] = 'deep-calm';
  let nose: SamudrikaSelection['nose'] = 'straight-high';
  let aspectRatio = 1.34;
  let jawToCheekRatio = 0.78;
  let foreheadRatio = Number((triBhag.upperThirdPct / 100).toFixed(2));
  let eyeOpennessRatio = 0.31;
  let noseWidthToLengthRatio = 0.62;
  let symmetryScore = 82;
  let goldenRatioScore = 80;

  if (evalFaceLms && evalFaceLms.length >= 468) {
    const chin = evalFaceLms[152];
    const hairlineY = triBhag.hairlineYNorm * h;
    const fullFaceHeight = Math.max(20, chin.y * h - hairlineY);
    const cheekWidth = Math.max(10, distLm(evalFaceLms[234], evalFaceLms[454], w, h));
    const jawWidth = Math.max(8, distLm(evalFaceLms[172], evalFaceLms[397], w, h));

    aspectRatio = Number((fullFaceHeight / cheekWidth).toFixed(2));
    jawToCheekRatio = Number((jawWidth / cheekWidth).toFixed(2));

    if (aspectRatio >= 1.48) faceShape = 'long';
    else if (jawToCheekRatio >= 0.85 && aspectRatio < 1.44) faceShape = 'square';
    else if (aspectRatio <= 1.26) faceShape = 'round';
    else faceShape = 'oval';

    const lEyeW = Math.max(4, distLm(evalFaceLms[33], evalFaceLms[133], w, h));
    const lEyeH = distLm(evalFaceLms[159], evalFaceLms[145], w, h);
    const rEyeW = Math.max(4, distLm(evalFaceLms[362], evalFaceLms[263], w, h));
    const rEyeH = distLm(evalFaceLms[386], evalFaceLms[374], w, h);
    eyeOpennessRatio = Number((((lEyeH / lEyeW) + (rEyeH / rEyeW)) / 2).toFixed(2));

    const lTilt = Math.abs(evalFaceLms[33].y - evalFaceLms[133].y) * h;
    if (eyeOpennessRatio >= 0.34) eyes = 'large-bright';
    else if (lTilt / lEyeW >= 0.075 || eyeOpennessRatio <= 0.27) eyes = 'almond-sharp';
    else eyes = 'deep-calm';

    const noseLen = Math.max(6, distLm(evalFaceLms[168], evalFaceLms[2], w, h));
    const noseWidth = Math.max(4, distLm(evalFaceLms[98], evalFaceLms[327], w, h));
    noseWidthToLengthRatio = Number((noseWidth / noseLen).toFixed(2));

    if (noseWidthToLengthRatio >= 0.72) nose = 'rounded-full';
    else if (noseWidthToLengthRatio <= 0.56) nose = 'sharp-refined';
    else nose = 'straight-high';

    // Bilateral Symmetry on Roll-Deskewed Landmarks
    const midX = (evalFaceLms[168].x + evalFaceLms[2].x) * 0.5;
    const pairs: [number, number][] = [
      [33, 263],
      [133, 362],
      [234, 454],
      [172, 397],
      [61, 291],
      [98, 327],
    ];
    let symPenalty = 0;
    for (const [li, ri] of pairs) {
      const dl = Math.abs(evalFaceLms[li].x - midX);
      const dr = Math.abs(evalFaceLms[ri].x - midX);
      symPenalty += Math.abs(dl - dr) / Math.max(0.02, (dl + dr) * 0.5);
    }
    // Slight compensation if Yaw > 10° so perspective doesn't overly penalize score
    const yawComp = Math.min(8, Math.abs(poseAngles.yawDeg) * 0.35);
    symmetryScore = Math.round(clamp(96 - (symPenalty / pairs.length) * 65 + yawComp, 60, 97));

    const idealPhi = 1.618;
    const mouthW = Math.max(6, distLm(evalFaceLms[61], evalFaceLms[291], w, h));
    const phiErr = Math.abs(aspectRatio - 1.46) * 18 + Math.abs(mouthW / noseWidth - idealPhi) * 20;
    goldenRatioScore = Math.round(clamp(95 - phiErr, 62, 96));
  }

  // 3. Body Structure + Ashta-Tala Height Ratio + Ajanubahu Check
  let shoulderToHipRatio = 1.28;
  let shoulderTiltDeg = 0;
  let postureScore = 78;
  let bodyArchetype: SamudrikaBodyArchetypeId = 'unknown';
  let fullBodyVisible = false;
  let talaUnits: number | null = null;
  let talaLabelHi: string | null = null;
  let talaLabelEn: string | null = null;
  let armReachRatio: number | null = null;
  let ajanubahuDetected = false;
  let neckBalanceHi: string | null = null;
  let neckBalanceEn: string | null = null;

  if (poseLms && poseLms.length >= 29) {
    const lSh = poseLms[11];
    const rSh = poseLms[12];
    const lHip = poseLms[23];
    const rHip = poseLms[24];
    const nosePt = poseLms[0];

    const shWidth = Math.max(6, distLm(lSh, rSh, w, h));
    const hipWidth = Math.max(5, distLm(lHip, rHip, w, h));
    shoulderToHipRatio = Number((shWidth / hipWidth).toFixed(2));

    const shDy = (rSh.y - lSh.y) * h;
    const shDx = Math.max(6, Math.abs(rSh.x - lSh.x) * w);
    shoulderTiltDeg = Number(((Math.atan2(shDy, shDx) * 180) / Math.PI).toFixed(1));

    const shMidX = (lSh.x + rSh.x) * 0.5;
    const shMidY = (lSh.y + rSh.y) * 0.5;
    const hipMidX = (lHip.x + rHip.x) * 0.5;
    const spineShift = Math.abs(shMidX - hipMidX) * 100;
    const headAlign = Math.abs(nosePt.x - shMidX) * 100;

    postureScore = Math.round(
      clamp(95 - Math.abs(shoulderTiltDeg) * 3.5 - spineShift * 1.8 - headAlign * 1.5, 52, 96)
    );

    if (shoulderToHipRatio >= 1.42) bodyArchetype = 'simha';
    else if (shoulderToHipRatio >= 1.26) bodyArchetype = 'vrishabha';
    else if (shoulderToHipRatio <= 1.12) bodyArchetype = 'gaja';
    else bodyArchetype = 'ashwa';

    // Neck-to-shoulder proportion
    const neckH = Math.max(0.01, shMidY - nosePt.y);
    const neckToSh = neckH / Math.max(0.05, Math.abs(rSh.x - lSh.x));
    neckBalanceHi =
      neckToSh >= 0.42
        ? 'उन्नत हंस-ग्रीवा (स्पष्ट अभिव्यक्ति व गरिमा)'
        : 'सुदृढ़ स्कंध-ग्रीवा (स्थिर बल व सहनशक्ति)';
    neckBalanceEn =
      neckToSh >= 0.42
        ? 'Long Graceful Neck (Articulate & Dignified Bearing)'
        : 'Sturdy Compact Neck (Grounded Stamina & Grit)';

    // Full-Body Ashta-Tala & Ajanubahu Check when ankles (#27/#28) & knees (#25/#26) are visible
    const lAnk = poseLms[27];
    const rAnk = poseLms[28];
    const lKnee = poseLms[25];
    const rKnee = poseLms[26];
    const lWrist = poseLms[15];
    const rWrist = poseLms[16];

    if ((lAnk.visibility ?? 0) > 0.45 && (rAnk.visibility ?? 0) > 0.45) {
      fullBodyVisible = true;
      const avgAnkleY = (lAnk.y + rAnk.y) * 0.5;
      // Head crown sits roughly 6% of body height above nose/ears
      const estBodyHeight = Math.max(0.2, avgAnkleY - (nosePt.y - 0.05));
      const estHeadHeight = Math.max(0.04, (shMidY - nosePt.y) * 1.15);
      talaUnits = Number(clamp(estBodyHeight / estHeadHeight, 5.5, 10.5).toFixed(1));

      if (talaUnits >= 7.6 && talaUnits <= 8.5) {
        talaLabelHi = `${talaUnits} ताल (शास्त्रीय अष्टताल महापुरुष अनुपात)`;
        talaLabelEn = `${talaUnits} Tala (Classical Ashta-Tala Balanced Stature)`;
      } else if (talaUnits > 8.5) {
        talaLabelHi = `${talaUnits} ताल (नवताल दीर्घ कद व नेतृत्व योग)`;
        talaLabelEn = `${talaUnits} Tala (Nava-Tala Tall Executive Frame)`;
      } else {
        talaLabelHi = `${talaUnits} ताल (सघन व सुदृढ़ शारीरिक गठन)`;
        talaLabelEn = `${talaUnits} Tala (Compact Grounded Build)`;
      }

      // Ajanubahu Check (Wrists extending close to mid-thigh / knee ratio)
      const hipY = (lHip.y + rHip.y) * 0.5;
      const kneeY = (lKnee.y + rKnee.y) * 0.5;
      const avgWristY = (lWrist.y + rWrist.y) * 0.5;
      if (kneeY > hipY + 0.05) {
        armReachRatio = Number(((avgWristY - hipY) / (kneeY - hipY)).toFixed(2));
        ajanubahuDetected = armReachRatio >= 0.42;
      }
    }
  }

  const archetypeMeta: Record<
    SamudrikaBodyArchetypeId,
    { titleHi: string; titleEn: string; sumHi: string; sumEn: string }
  > = {
    simha: {
      titleHi: 'सिंह-प्रकृति (विस्तृत स्कंध व तेजस्वी मुद्रा)',
      titleEn: 'Simha Frame (Broad Shoulders & Commanding Stature)',
      sumHi: 'कंधे व वक्ष का अनुपात नेतृत्व, साहस और स्वतः उत्तरदायित्व लेने की क्षमता दर्शाता है।',
      sumEn: 'Strong shoulder-to-hip taper reflects leadership drive, executive courage, and presence.',
    },
    vrishabha: {
      titleHi: 'वृषभ-प्रकृति (दृढ़ स्कंध व कर्मठ संरचना)',
      titleEn: 'Vrishabha Frame (Sturdy Build & Steadfast Posture)',
      sumHi: 'संतुलित और मजबूत कंधों-कमर का ढाँचा दीर्घकालिक परिश्रम, धैर्य व स्थायित्व का सूचक है।',
      sumEn: 'Grounded shoulder and torso structure signals endurance, patience, and steady building power.',
    },
    ashwa: {
      titleHi: 'अश्व-प्रकृति (स्फूर्त, लचीला व गतिशील गठन)',
      titleEn: 'Ashwa Frame (Agile, Balanced & Quick Proportions)',
      sumHi: 'संतुलित अंग-अनुपात तीव्र बुद्धि, यात्रा-रुचि व समय के साथ शीघ्र ढलने का संकेत देता है।',
      sumEn: 'Streamlined frame points to mental agility, adaptability, and active communication.',
    },
    gaja: {
      titleHi: 'गज-प्रकृति (शांत, गुरु-गंभीर व स्थिर आसन)',
      titleEn: 'Gaja Frame (Grounded, Calm & Dignified Bearing)',
      sumHi: 'स्थिर मध्य-भाग और सम संतुलन राजसी धैर्य, विवेक और आर्थिक सुरक्षा का लक्षण है।',
      sumEn: 'Centered lower-to-upper mass distribution conveys wisdom, calm poise, and lasting stability.',
    },
    unknown: {
      titleHi: 'मुख-केंद्रित स्कैन (पूर्ण देह हेतु पूरा फ़ोटो लें)',
      titleEn: 'Face-Focused Scan (Upload Full Body for Ashta-Tala)',
      sumHi: 'इस फ़ोटो में मुख के ४७८ सूक्ष्म बिंदु पढ़े गए; अष्टताल कद व कंधा-कमर हेतु खड़े शरीर का फ़ोटो अपलोड करें।',
      sumEn: 'Facial mesh analyzed cleanly; upload a full-length photo for Ashta-Tala and shoulder-to-hip metrics.',
    },
  };

  const scope: SamudrikaPhotoAnalysisResult['detectedScope'] =
    faceDetected && poseDetected
      ? 'body-and-face'
      : faceDetected
        ? 'face-only'
        : poseDetected
          ? 'body-only'
          : 'fallback';

  const isValidSubject = faceDetected || poseDetected;
  const overallHarmonyScore = isValidSubject
    ? Math.round(
        clamp(
          (faceDetected
            ? symmetryScore * 0.4 + goldenRatioScore * 0.35 + triBhag.balanceScore * 0.25
            : 74) *
            (poseDetected ? 0.72 : 1) +
            (poseDetected ? postureScore * 0.28 : 0),
          56,
          96
        )
      )
    : 64;

  const faceShapeLabelsHi: Record<SamudrikaSelection['faceShape'], string> = {
    oval: 'अंडाकार (संतुलित)',
    round: 'गोलाकार (सौम्य)',
    square: 'चौकोर (दृढ़)',
    long: 'लंबा (दार्शनिक)',
  };

  const recommendedSelection: SamudrikaSelection = {
    foreheadLines: foreheadScan.classification,
    faceShape,
    eyes,
    nose,
    moleLocation: primaryMole,
  };

  const lagnaHi = kundali.avakahada.lagnaRashiHi;
  const lagnaLordHi = kundali.avakahada.lagnaLordHi;

  const headlineHi = !isValidSubject
    ? 'स्पष्ट चेहरा या शरीर नहीं मिला — सीधे प्रकाश में फ़ोटो लें'
    : poseDetected && faceDetected
      ? `${faceShapeLabelsHi[faceShape]} मुख + ${archetypeMeta[bodyArchetype].titleHi.split(' (')[0]} (${overallHarmonyScore}% समरूपता)`
      : faceDetected
        ? `${faceShapeLabelsHi[faceShape]} मुख · समरूपता ${symmetryScore}% · त्रिभाग ${triBhag.balanceScore}%`
        : `${archetypeMeta[bodyArchetype].titleHi} · मुद्रा बल ${postureScore}%`;

  const headlineEn = !isValidSubject
    ? 'No clear face or body detected — retry with well-lit front photo'
    : poseDetected && faceDetected
      ? `${faceShape.toUpperCase()} Face + ${bodyArchetype.toUpperCase()} Frame (${overallHarmonyScore}% Harmony)`
      : faceDetected
        ? `${faceShape.toUpperCase()} Face · Symmetry ${symmetryScore}% · Tri-Bhag ${triBhag.balanceScore}%`
        : `${archetypeMeta[bodyArchetype].titleEn} · Posture ${postureScore}%`;

  const summaryHi = !isValidSubject
    ? 'कृपया सीधा, साफ़ व अच्छी रोशनी वाला फ्रंट फेस या खड़े शरीर का फ़ोटो अपलोड करें ताकि ४७८ मुख बिंदु, ३D मुद्रा व ३३ शारीरिक जोड़ सटीक मापे जा सकें।'
    : `${triBhag.summaryHi} नेत्र प्रकार: ${subFeatures.eyeTypeHi}; ${subFeatures.eyebrowTypeHi}; ${subFeatures.lipTypeHi}। ${detectedMoles.length > 0 ? `त्वचा-सत्यापित तिल: ${detectedMoles[0].labelHi}।` : 'मुख पर कोई गहरा एकाकी तिल नहीं मिला।'}`;

  const summaryEn = !isValidSubject
    ? 'Please upload a front-facing, evenly lit photo of your face or full body so MediaPipe FaceLandmarker (478 pts + 3D Pose) and PoseLandmarker (33 pts) can lock accurately.'
    : `${triBhag.summaryEn} Gaze: ${subFeatures.eyeTypeEn}; Brows: ${subFeatures.eyebrowTypeEn}; Lips: ${subFeatures.lipTypeEn}. ${detectedMoles.length > 0 ? `Verified Til: ${detectedMoles[0].labelEn}.` : 'Clear facial skin with no isolated dark mole clusters.'}`;

  const kundaliCorrelationHi = `आपका जन्म लग्न ${lagnaHi} (स्वामी ${lagnaLordHi}) है। ${
    overallHarmonyScore >= 78
      ? `मुख का ${triBhag.balanceScore}% त्रिभाग संतुलन और ${overallHarmonyScore}% सम-रूपता आपके लग्नेश ${lagnaLordHi} के शुभ प्रभाव को प्रत्यक्ष पुष्ट करती है।`
      : `लग्नेश ${lagnaLordHi} को प्रबल करने हेतु शांत मुद्रा, प्रातः सूर्य-दर्शन व नियमित प्राणायाम लाभदायक रहेगा।`
  }`;

  const kundaliCorrelationEn = `Your Natal Lagna is ${lagnaHi} (ruled by ${lagnaLordHi}). ${
    overallHarmonyScore >= 78
      ? `This ${triBhag.balanceScore}% Tri-Bhag vertical balance and ${overallHarmonyScore}% harmony reinforce your Lagna lord’s auspicious strength.`
      : `Morning breathwork and upright posture further empower your Lagna lord vitality.`
  }`;

  const highlightsHi = [
    `मुख H/W: ${aspectRatio} · जबड़ा/गाल: ${jawToCheekRatio} · ३D कोण: Y${poseAngles.yawDeg}° P${poseAngles.pitchDeg}° R${poseAngles.rollDeg}°`,
    `नेत्र-तारा अनुपात: ${subFeatures.irisToEyeRatio} · तेज: ${subFeatures.cornealSparklePct}% · भौंह अंतर: ${subFeatures.ajnaGapRatio}`,
    fullBodyVisible && talaLabelHi
      ? `${talaLabelHi}${ajanubahuDetected ? ' · आजानुबाहु भुजा योग' : ''}`
      : poseDetected
        ? `कंधा/कमर: ${shoulderToHipRatio} · ${neckBalanceHi ?? ''}`
        : `सक्रिय ललाट रेखाएँ: ${foreheadScan.planetaryLines.filter((l) => l.status === 'clear').length}/७ स्पष्ट`,
  ];

  const highlightsEn = [
    `Face H/W: ${aspectRatio} · Jaw/Cheek: ${jawToCheekRatio} · 3D Angle: Y${poseAngles.yawDeg}° P${poseAngles.pitchDeg}° R${poseAngles.rollDeg}°`,
    `Iris Ratio: ${subFeatures.irisToEyeRatio} · Sparkle: ${subFeatures.cornealSparklePct}% · Brow Gap: ${subFeatures.ajnaGapRatio}`,
    fullBodyVisible && talaLabelEn
      ? `${talaLabelEn}${ajanubahuDetected ? ' · Ajanubahu Arm Reach' : ''}`
      : poseDetected
        ? `Shoulder/Hip: ${shoulderToHipRatio} · ${neckBalanceEn ?? ''}`
        : `Forehead Planetary Lines: ${foreheadScan.planetaryLines.filter((l) => l.status === 'clear').length}/7 clear`,
  ];

  const out: SamudrikaPhotoAnalysisResult = {
    isValidSubject,
    detectedScope: scope,
    engineStatus: engineReady ? 'mediapipe-ready' : 'canvas-fallback',
    imageQualityScore,
    qualityScore: imageQualityScore,
    multiFrameCount: 1,
    qualityNoteHi:
      imageQualityScore >= 70
        ? 'उत्तम प्रकाश व स्पष्ट फ़ोटो गुणवत्ता'
        : 'मध्यम प्रकाश — बेहतर परिणाम हेतु सामने से उजाला रखें',
    qualityNoteEn:
      imageQualityScore >= 70
        ? 'Crisp lighting and clear facial focus'
        : 'Moderate lighting — front daylight yields higher precision',
    recommendedSelection,
    facial: {
      faceDetected,
      landmarkCount: faceLms?.length ?? 0,
      aspectRatio,
      jawToCheekRatio,
      foreheadRatio,
      eyeOpennessRatio,
      noseWidthToLengthRatio,
      symmetryScore,
      goldenRatioScore,
      foreheadCreaseCount: foreheadScan.creaseCount,
      tiltCorrectionDeg: poseAngles.rollDeg,
      detectedMoles,
      validity: {
        yawDeg: poseAngles.yawDeg,
        pitchDeg: poseAngles.pitchDeg,
        rollDeg: poseAngles.rollDeg,
        headPoseValid,
        headPoseWarningHi,
        headPoseWarningEn,
        expressionNeutralityPct: blendEval.neutralityPct,
        expressionLabelHi: blendEval.labelHi,
        expressionLabelEn: blendEval.labelEn,
        lightingUniformityPct: lightEval.lightingUniformityPct,
        lightingWarningHi: lightEval.lightingWarningHi,
        lightingWarningEn: lightEval.lightingWarningEn,
        glassesGlareDetected: lightEval.glassesGlareDetected,
        overallValidityScore,
      },
      triBhag,
      subFeatures,
      foreheadPlanetaryLines: foreheadScan.planetaryLines,
    },
    body: {
      poseDetected,
      landmarkCount: poseLms?.length ?? 0,
      shoulderToHipRatio,
      shoulderTiltDeg,
      postureScore,
      bodyArchetype,
      archetypeTitleHi: archetypeMeta[bodyArchetype].titleHi,
      archetypeTitleEn: archetypeMeta[bodyArchetype].titleEn,
      archetypeSummaryHi: archetypeMeta[bodyArchetype].sumHi,
      archetypeSummaryEn: archetypeMeta[bodyArchetype].sumEn,
      fullBodyVisible,
      talaUnits,
      talaLabelHi,
      talaLabelEn,
      armReachRatio,
      ajanubahuDetected,
      neckBalanceHi,
      neckBalanceEn,
    },
    overallHarmonyScore,
    headlineHi,
    headlineEn,
    summaryHi,
    summaryEn,
    kundaliCorrelationHi,
    kundaliCorrelationEn,
    highlightsHi,
    highlightsEn,
    overlayFaceLandmarks: faceLms,
    overlayPoseLandmarks: poseLms,
  };
  out.samples = [
    {
      id: photoId(img),
      yaw: faceDetected ? poseAngles.yawDeg : 0,
      pitch: poseAngles.pitchDeg,
      neutral: blendEval.neutralityPct,
      light: lightEval.lightingUniformityPct,
      glare: lightEval.glassesGlareDetected,
      hairline: triBhag.hairlineSource !== 'estimated',
      quality: imageQualityScore,
      width: faceLms && faceDetected ? Math.round(distLm(faceLms[234], faceLms[454], w, h)) : 0,
      moles: detectedMoles,
      selection: recommendedSelection,
      body: poseDetected && fullBodyVisible ? out.body : undefined,
    },
  ];
  return out;
}

/**
 * Draw Upgraded Interactive Overlay (Face Mesh, Iris Rings, Tri-Bhag Dividers, 7-Forehead Bands, Pose Skeleton, Til Circles)
 */
export function renderSamudrikaOverlayCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  analysis: SamudrikaPhotoAnalysisResult | null,
  opts: {
    showFaceMesh: boolean;
    showPoseSkeleton: boolean;
    showMoleMarkers: boolean;
    showTriBhagGuides?: boolean;
  }
): void {
  const natW = img.naturalWidth || img.width || 480;
  const natH = img.naturalHeight || img.height || 480;
  const maxW = 540;
  const scale = Math.min(1, maxW / Math.max(natW, natH));
  const cw = Math.max(200, Math.round(natW * scale));
  const ch = Math.max(200, Math.round(natH * scale));

  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);

  if (!analysis) return;

  const faceLms = analysis.overlayFaceLandmarks;
  if (opts.showFaceMesh && faceLms && faceLms.length >= 468) {
    const drawChain = (indices: number[], color: string, width = 1.5, close = false) => {
      ctx.beginPath();
      indices.forEach((idx, i) => {
        const pt = faceLms[idx];
        if (!pt) return;
        const x = pt.x * cw;
        const y = pt.y * ch;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      if (close) ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    // Face outer oval & jaw/cheek axes
    drawChain(
      [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
      'rgba(245, 158, 11, 0.82)',
      1.7,
      true
    );
    drawChain([10, 9, 168, 6, 197, 195, 4, 2, 152], 'rgba(251, 191, 36, 0.6)', 1.2, false);
    drawChain([234, 454], 'rgba(56, 189, 248, 0.65)', 1.1, false);
    drawChain([172, 397], 'rgba(56, 189, 248, 0.6)', 1.1, false);

    // Eyebrows & Lips
    drawChain([70, 63, 105, 66, 107], 'rgba(251, 146, 60, 0.85)', 1.4, false);
    drawChain([336, 296, 334, 293, 300], 'rgba(251, 146, 60, 0.85)', 1.4, false);
    drawChain([61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], 'rgba(244, 114, 182, 0.78)', 1.3, true);

    // Eyes & Iris rings (#468 / #473)
    drawChain([33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], 'rgba(52, 211, 153, 0.85)', 1.3, true);
    drawChain([362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382], 'rgba(52, 211, 153, 0.85)', 1.3, true);

    if (faceLms.length >= 478) {
      for (const [cIdx, rIdx] of [[468, 469], [473, 474]]) {
        const cPt = faceLms[cIdx];
        const rPt = faceLms[rIdx];
        if (cPt && rPt) {
          const rPx = Math.max(2, distLm(cPt, rPt, cw, ch));
          ctx.beginPath();
          ctx.arc(cPt.x * cw, cPt.y * ch, rPx, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.95)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
    }

    // Tri-Bhag Hairline & 3-Zone Guides
    if (opts.showTriBhagGuides !== false) {
      const lX = faceLms[234].x * cw;
      const rX = faceLms[454].x * cw;
      const yLines = [
        { y: analysis.facial.triBhag.hairlineYNorm * ch, color: 'rgba(167, 139, 250, 0.9)' },
        { y: faceLms[9].y * ch, color: 'rgba(167, 139, 250, 0.6)' },
        { y: faceLms[2].y * ch, color: 'rgba(167, 139, 250, 0.6)' },
        { y: faceLms[152].y * ch, color: 'rgba(167, 139, 250, 0.7)' },
      ];
      ctx.setLineDash([4, 3]);
      for (const line of yLines) {
        ctx.beginPath();
        ctx.moveTo(lX, line.y);
        ctx.lineTo(rX, line.y);
        ctx.strokeStyle = line.color;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }

  // Body Pose Skeleton
  const poseLms = analysis.overlayPoseLandmarks;
  if (opts.showPoseSkeleton && poseLms && poseLms.length >= 25) {
    const segs: [number, number][] = [
      [11, 12],
      [11, 23],
      [12, 24],
      [23, 24],
      [11, 13],
      [13, 15],
      [12, 14],
      [14, 16],
      [23, 25],
      [25, 27],
      [24, 26],
      [26, 28],
    ];
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2.2;
    for (const [a, b] of segs) {
      const p1 = poseLms[a];
      const p2 = poseLms[b];
      if (!p1 || !p2) continue;
      if ((p1.visibility ?? 1) < 0.35 || (p2.visibility ?? 1) < 0.35) continue;
      ctx.beginPath();
      ctx.moveTo(p1.x * cw, p1.y * ch);
      ctx.lineTo(p2.x * cw, p2.y * ch);
      ctx.stroke();
    }
    for (const idx of [11, 12, 15, 16, 23, 24, 27, 28]) {
      const pt = poseLms[idx];
      if (!pt || (pt.visibility ?? 1) < 0.4) continue;
      ctx.beginPath();
      ctx.arc(pt.x * cw, pt.y * ch, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0EA5E9';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Til / Mole Markers
  if (opts.showMoleMarkers && analysis.facial.detectedMoles.length > 0) {
    for (const mole of analysis.facial.detectedMoles.slice(0, 4)) {
      const mx = mole.xNorm * cw;
      const my = mole.yNorm * ch;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

const MEMORY_SAMUDRIKA_THUMBS = new Map<string, string>();

function readAllSamudrikaReadings(): SavedSamudrikaPhotoReading[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAMUDRIKA_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    let migrated = false;
    const list = (parsed as SavedSamudrikaPhotoReading[]).map((item) => {
      const artifactKey = item.artifactKey ?? item.id;
      if (item.thumbnailDataUrl) {
        MEMORY_SAMUDRIKA_THUMBS.set(artifactKey, item.thumbnailDataUrl);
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
        thumbnailDataUrl: MEMORY_SAMUDRIKA_THUMBS.get(artifactKey) ?? '',
      };
    });
    if (migrated) {
      try {
        localStorage.setItem(SAMUDRIKA_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // ignore migration failure
      }
    }
    return list;
  } catch {
    return [];
  }
}

function writeAllSamudrikaReadings(next: SavedSamudrikaPhotoReading[]): void {
  const compact = next.map((item) => {
    const artifactKey = item.artifactKey ?? item.id;
    if (item.thumbnailDataUrl) {
      MEMORY_SAMUDRIKA_THUMBS.set(artifactKey, item.thumbnailDataUrl);
      void saveScanArtifactIdb({
        id: artifactKey,
        thumbnailDataUrl: item.thumbnailDataUrl,
        updatedAt: item.createdAt || new Date().toISOString(),
      });
    }
    return { ...item, artifactKey, thumbnailDataUrl: '' };
  });
  try {
    localStorage.setItem(SAMUDRIKA_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota failures silently
  }
  announceScansChanged();
}

export function loadSamudrikaReadings(profileId: string = readActiveProfileId()): SavedSamudrikaPhotoReading[] {
  return ownedBy(readAllSamudrikaReadings(), profileId);
}

export async function hydrateSamudrikaThumbnails(
  profileId: string = readActiveProfileId()
): Promise<SavedSamudrikaPhotoReading[]> {
  const items = loadSamudrikaReadings(profileId);
  await Promise.all(
    items.map(async (item) => {
      const key = item.artifactKey ?? item.id;
      if (!MEMORY_SAMUDRIKA_THUMBS.get(key)) {
        const artifact = await loadScanArtifactIdb(key);
        if (artifact?.thumbnailDataUrl) {
          MEMORY_SAMUDRIKA_THUMBS.set(key, artifact.thumbnailDataUrl);
        }
      }
    })
  );
  return items.map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_SAMUDRIKA_THUMBS.get(key) || '',
    };
  });
}

export function saveSamudrikaReading(
  entry: Omit<SavedSamudrikaPhotoReading, 'id' | 'createdAt'>
): SavedSamudrikaPhotoReading[] {
  const profileId = entry.profileId ?? readActiveProfileId();
  const id = `samudrika-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const artifactKey = entry.artifactKey ?? id;
  const createdAt = new Date().toISOString();
  if (entry.thumbnailDataUrl) {
    MEMORY_SAMUDRIKA_THUMBS.set(artifactKey, entry.thumbnailDataUrl);
    void saveScanArtifactIdb({
      id: artifactKey,
      thumbnailDataUrl: entry.thumbnailDataUrl,
      updatedAt: createdAt,
    });
  }
  const next = addOwned(
    readAllSamudrikaReadings(),
    {
      ...entry,
      profileId,
      artifactKey,
      thumbnailDataUrl: '',
      result: { ...entry.result, overlayFaceLandmarks: undefined, overlayPoseLandmarks: undefined },
      id,
      createdAt,
    },
    8
  );
  writeAllSamudrikaReadings(next);
  return ownedBy(next, profileId).map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_SAMUDRIKA_THUMBS.get(key) || '',
    };
  });
}

export function deleteSamudrikaReading(id: string, profileId: string = readActiveProfileId()): SavedSamudrikaPhotoReading[] {
  const existing = readAllSamudrikaReadings();
  const target = existing.find((item) => item.id === id);
  const artifactKey = target?.artifactKey ?? id;
  MEMORY_SAMUDRIKA_THUMBS.delete(artifactKey);
  void deleteScanArtifactIdb(artifactKey);
  const next = existing.filter((item) => item.id !== id);
  writeAllSamudrikaReadings(next);
  return ownedBy(next, profileId);
}

/**
 * Multi-Frame Averaging: blends 2+ Samudrika face/body frame analyses into
 * a stabilized harmony, symmetry, golden-ratio, and Tri-Bhag verdict.
 */
export function averageSamudrikaResults(
  frames: SamudrikaPhotoAnalysisResult[]
): SamudrikaPhotoAnalysisResult {
  if (frames.length === 0) {
    throw new Error('Cannot average empty Samudrika frames');
  }
  if (frames.length === 1) {
    return frames[0];
  }
  const sorted = [...frames].sort((a, b) => b.imageQualityScore - a.imageQualityScore);
  const best = sorted[0];
  const avg = (vals: number[]) => Math.round(vals.reduce((s, v) => s + v, 0) / Math.max(1, vals.length));

  const avgQuality = avg(frames.map((f) => f.imageQualityScore));
  const avgHarmony = avg(frames.map((f) => f.overallHarmonyScore));
  const avgSym = avg(frames.map((f) => f.facial.symmetryScore));
  const avgGolden = avg(frames.map((f) => f.facial.goldenRatioScore));
  const avgBalance = avg(frames.map((f) => f.facial.triBhag.balanceScore));
  const avgPosture = avg(frames.map((f) => f.body.postureScore));

  const merged: SamudrikaPhotoAnalysisResult = {
    ...best,
    imageQualityScore: avgQuality,
    qualityScore: avgQuality,
    multiFrameCount: frames.length,
    overallHarmonyScore: avgHarmony,
    facial: {
      ...best.facial,
      symmetryScore: avgSym,
      goldenRatioScore: avgGolden,
      triBhag: {
        ...best.facial.triBhag,
        balanceScore: avgBalance,
      },
    },
    body: {
      ...best.body,
      postureScore: avgPosture,
    },
  };
  return withPlain(attachFacePlain, merged);
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export async function analyzeSamudrikaPhotoOffline(
  ...args: Parameters<typeof analyzeSamudrikaPhotoOfflineCore>
): ReturnType<typeof analyzeSamudrikaPhotoOfflineCore> {
  return withPlain(attachFacePlain, await analyzeSamudrikaPhotoOfflineCore(...args));
}
