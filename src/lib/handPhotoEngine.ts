import { addOwned, announceScansChanged, keepUseful, ownedBy, photoId, readActiveProfileId, stillHeld, uniqueSamples } from './scanOwner';
import { palmProgress } from './photoCompleteness';
import { attachHandPlain, type PlainReading, withPlain } from './plainReading';
/**
 * 100% Offline Client-Side Hand Geometry, Valley-Crease & Palmistry Engine
 *
 * Zero cloud APIs, zero third-party SaaS fees, zero external network calls required.
 * Pipeline:
 * 1. Local @mediapipe/tasks-vision (/mediapipe/*, cached by PWA) extracts 21 3D joints,
 *    3-phalanx finger ratios, thumb willpower/logic ratio, and Vedic mount centroids.
 * 2. Palm Orientation Normalization rotates the image & landmarks upright so line angles
 *    stay accurate even when the hand is tilted in phone photos.
 * 3. Pure-TypeScript CLAHE-style local normalization + Difference-of-Gaussians (DoG)
 *    dark-valley filter suppresses hand curvature shadows and isolates true palmar creases.
 * 4. Multi-zone scanner measures Life, Head, Heart, Fate, Sun, Mercury, Travel & Marriage
 *    zones plus Money Triangle Yoga, Age-Timing milestones, and Left-vs-Right Karma comparison.
 */

import {
  analyzeHastarekha,
  getRecommendedPalmSelection,
  type PalmSelection,
} from './bhavishyaVidyaEngine';
import type { KundaliData } from './vedicKundali';
import type { AppLanguageMode } from './i18n';
import {
  buildPalmRidgeFieldFromRgba,
  evaluateImageElementQuality,
  sampleMountCircleStats,
  traceBand,
  type PalmBand,
  type CreasePathTraceStats,
  type MountCircleStats,
  type NormalizedPt,
  type PreScanQualityReport,
} from './cvCalibration';
import {
  deleteScanArtifactIdb,
  loadScanArtifactIdb,
  saveScanArtifactIdb,
} from './astropiIndexedDb';
import { runPalmRidgeAnalysisInWorker, type PalmWorkerResult } from './cvWorkerClient';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export type HandElementType = 'earth' | 'air' | 'fire' | 'water';

export interface MountZone {
  id: 'jupiter' | 'saturn' | 'sun' | 'mercury' | 'venus' | 'moon';
  labelHi: string;
  labelEn: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface FingerPhalanxBreakdown {
  basePct: number;
  midPct: number;
  topPct: number;
  dominant: 'top' | 'mid' | 'base';
}

export interface FingerRatioMetric {
  id: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
  labelHi: string;
  labelEn: string;
  planetHi: string;
  planetEn: string;
  lengthNorm: number;
  ratioToPalm: number;
  phalanges?: FingerPhalanxBreakdown;
}

export interface HandGeometryResult {
  engineStatus: 'ok' | 'no-hand' | 'unavailable';
  engineNote?: string;
  handedness: 'Left' | 'Right' | 'Unknown';
  confidence: number;
  landmarks: NormalizedLandmark[];
  palmLengthNorm: number;
  palmWidthNorm: number;
  palmAspectRatio: number; // length / width
  middleToPalmRatio: number;
  digitRatio2D4D: number; // index / ring
  thumbSpreadDeg: number;
  palmTiltDeg: number;
  thumbWillPct: number;
  thumbLogicPct: number;
  thumbSet: 'high' | 'medium' | 'low';
  element: HandElementType;
  elementLabelHi: string;
  elementLabelEn: string;
  elementTraitHi: string;
  elementTraitEn: string;
  dominantSideFinger: 'index' | 'ring';
  fingers: FingerRatioMetric[];
  mounts: MountZone[];
}

export interface HandLineReading {
  /** एक हाथ की फ़ोटो इस रेखा पर एकमत नहीं */
  disputed?: boolean;
  key: 'life' | 'head' | 'heart' | 'fate' | 'sun';
  nameHi: string;
  nameEn: string;
  appearance: string;
  strength: number; // 0..100
  interpretation: string;
}

export interface HandMountReading {
  key: 'jupiter' | 'saturn' | 'sun' | 'mercury' | 'venus' | 'moon';
  nameHi: string;
  nameEn: string;
  prominence: 'high' | 'balanced' | 'flat';
  observation: string;
}

export interface HandSpecialMark {
  name: string;
  location: string;
  meaning: string;
}

export interface SecondaryPalmistryInsight {
  mercuryLineStrength: number;
  travelLinesStrength: number;
  relationshipLinesStrength: number;
  moneyTriangle: {
    present: boolean;
    strength: number;
    label: string;
    detail: string;
  };
  secondaryNotes: Array<{
    title: string;
    detail: string;
  }>;
  phalanxSummary: string;
  thumbSummary: string;
}

export interface HandPhotoAnalysisResponse {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  isValidHand: boolean;
  imageQualityScore: number; // 0..100
  qualityScore?: number;
  preScanGate?: PreScanQualityReport;
  multiFrameCount?: number;
  qualityNote: string;
  detectedSide: 'left' | 'right' | 'unclear';
  tiltCorrectedDeg: number;
  handShapeSummary: string;
  headline: string;
  overallSummary: string;
  majorLines: HandLineReading[];
  mounts: HandMountReading[];
  specialMarks: HandSpecialMark[];
  secondaryInsights: SecondaryPalmistryInsight;
  goodHighlights: string[];
  watchOuts: string[];
  practicalRemedies: string[];
  kundaliCorrelation: string;
  lineMappings: PalmSelection;
  /** फ़ोटो पर असली मिली रेखाएँ (0..1), ऊपर खींचकर दिखाने के लिए */
  linePaths?: Record<'heart' | 'head' | 'life' | 'fate', { x: number; y: number }[]>;
  calibratedByUser?: boolean;
  /** एक ही हाथ की जितनी फ़ोटो मिलाकर यह नतीजा बना, उन सबका सार */
  samples?: PalmSample[];
  disclaimer: string;
}

export type PalmPart = 'heart' | 'head' | 'life' | 'fate' | 'sun' | 'thumb' | 'fingers';

export interface PalmSample {
  id: string;
  quality: number;
  /** इस फ़ोटो में कौन-कौन सा हिस्सा साफ़ मिला */
  clear: PalmPart[];
  /** हथेली काफ़ी पास और फ़ोटो साफ़ है, यानी न दिखी रेखा सच में हल्की हो सकती है */
  close: boolean;
  mappings: Omit<PalmSelection, 'signs'>;
  signs: PalmSelection['signs'];
  strengths: Record<string, number>;
}


export interface SavedHandPhotoReading {
  id: string;
  /** किस व्यक्ति का स्कैन */
  profileId?: string;
  artifactKey?: string;
  createdAt: string;
  handNote: 'auto' | 'left' | 'right';
  languageMode: AppLanguageMode;
  thumbnailDataUrl: string;
  geometrySummary?: {
    element: HandElementType;
    elementLabelHi: string;
    elementLabelEn: string;
    palmAspectRatio: number;
    digitRatio2D4D: number;
    thumbSpreadDeg: number;
    handedness: 'Left' | 'Right' | 'Unknown';
  };
  analysis: HandPhotoAnalysisResponse;
}

export interface DualHandComparisonResult {
  headline: string;
  summary: string;
  elementShift: string;
  lineDeltas: Array<{
    key: HandLineReading['key'];
    label: string;
    leftPct: number;
    rightPct: number;
    delta: number;
    note: string;
  }>;
  karmaHighlights: string[];
}

export const HAND_SKELETON_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // Index
  [0, 9], [9, 10], [10, 11], [11, 12], // Middle
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring
  [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [5, 9], [9, 13], [13, 17], // Palm knuckle arch
];

export const OPEN_SOURCE_ENGINES = [
  {
    name: 'MediaPipe Hand Landmarker (Local WASM)',
    license: 'Apache-2.0 · 100% Free & Offline',
    roleHi: 'ब्राउज़र में ऑफ़लाइन सक्रिय',
    roleEn: 'Active Offline in Browser',
    strengthsHi:
      'स्थानीय WASM व मॉडल फ़ाइल (/mediapipe/*) से बिना इंटरनेट के 21 3D जॉइंट्स, तीन-पोर (Phalanx) अनुपात, अंगूठे का इच्छा/तर्क संतुलन और 6 पर्वत निकालता है।',
    strengthsEn:
      'Loads locally from /mediapipe/* with zero network calls to extract 21 3D joints, 3-phalanx ratios, thumb will/logic ratio, and 6 Vedic mount zones.',
    limitHi: 'रेखाओं के लिए नीचे दिए गए DoG वैली स्कैनर के साथ मिलकर काम करता है।',
    limitEn: 'Pairs with the local DoG valley scanner below for crease clarity.',
  },
  {
    name: 'DoG Valley + Auto-Tilt Crease Scanner',
    license: 'In-House Built-in · 100% Free & Offline',
    roleHi: 'डिवाइस पर सक्रिय',
    roleEn: 'Active On-Device',
    strengthsHi:
      'हाथ के झुकाव को स्वतः सीधा कर Difference-of-Gaussians (DoG) वैली फ़िल्टर द्वारा छाया हटाता है और प्रमुख रेखाओं, धन-त्रिकोण व यात्रा/सूर्य क्षेत्रों को मापता है।',
    strengthsEn:
      'Auto-aligns hand tilt upright, suppresses shadows via Difference-of-Gaussians (DoG) valley filtering, and scans major lines + Money Triangle locally.',
    limitHi: 'स्पष्ट प्राकृतिक रोशनी में खींची गई सीधी हथेली की फ़ोटो में सर्वोत्तम परिणाम देता है।',
    limitEn: 'Gives sharpest results on crisp, evenly lit open-palm photos.',
  },
  {
    name: 'In-House Vedic Hastarekha + Kundali Engine',
    license: 'Built-in AstroPI · 100% Offline',
    roleHi: 'सक्रिय संश्लेषण',
    roleEn: 'Active Synthesis',
    strengthsHi:
      'हथेली के मापे गए लक्षणों को जन्म-कुंडली, बाएँ-दाएँ हाथ की कर्म तुलना और आयु-काल गणना से जोड़कर हिंदी, हिंग्लिश व अंग्रेज़ी में फलित देता है।',
    strengthsEn:
      'Connects palm traits with natal Kundali, Left-vs-Right Karma comparison, and classical age-timing in Hindi, Hinglish, and English offline.',
    limitHi: 'कोई बाहरी सर्वर या पेड API उपयोग नहीं होती।',
    limitEn: 'Zero external servers, subscriptions, or paid API keys required.',
  },
] as const;

const LOCAL_MEDIAPIPE_WASM = '/mediapipe/wasm';
const LOCAL_HAND_LANDMARKER_MODEL = '/mediapipe/hand_landmarker.task';

type LandmarkerLike = {
  detect: (image: HTMLImageElement | HTMLCanvasElement) => {
    landmarks?: NormalizedLandmark[][];
    handednesses?: Array<Array<{ categoryName?: string; score?: number }>>;
  };
};

let landmarkerPromise: Promise<LandmarkerLike | null> | null = null;
let lastEngineStatus: 'idle' | 'loading' | 'ready' | 'fallback' = 'idle';

export function getOfflineEngineState(): 'idle' | 'loading' | 'ready' | 'fallback' {
  return lastEngineStatus;
}

async function getHandLandmarker(): Promise<LandmarkerLike | null> {
  if (landmarkerPromise) return landmarkerPromise;

  lastEngineStatus = 'loading';
  landmarkerPromise = (async () => {
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(LOCAL_MEDIAPIPE_WASM);

      try {
        const gpu = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: LOCAL_HAND_LANDMARKER_MODEL,
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          numHands: 1,
          minHandDetectionConfidence: 0.35,
          minHandPresenceConfidence: 0.35,
        });
        lastEngineStatus = 'ready';
        return gpu as LandmarkerLike;
      } catch {
        const cpu = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: LOCAL_HAND_LANDMARKER_MODEL,
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          numHands: 1,
          minHandDetectionConfidence: 0.35,
          minHandPresenceConfidence: 0.35,
        });
        lastEngineStatus = 'ready';
        return cpu as LandmarkerLike;
      }
    } catch (err) {
      console.warn('[HandPhotoEngine] Local MediaPipe fallback to Canvas analyzer:', err);
      lastEngineStatus = 'fallback';
      landmarkerPromise = null;
      return null;
    }
  })();

  return landmarkerPromise;
}

export async function warmOfflineHandEngine(): Promise<boolean> {
  const lm = await getHandLandmarker();
  return lm !== null;
}

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function polyLength(pts: NormalizedLandmark[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += dist2D(pts[i - 1], pts[i]);
  }
  return total;
}

function angleBetweenDeg(
  origin: NormalizedLandmark,
  a: NormalizedLandmark,
  b: NormalizedLandmark
): number {
  const ax = a.x - origin.x;
  const ay = a.y - origin.y;
  const bx = b.x - origin.x;
  const by = b.y - origin.y;
  const magA = Math.hypot(ax, ay);
  const magB = Math.hypot(bx, by);
  if (magA < 1e-6 || magB < 1e-6) return 0;
  const cosTheta = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (magA * magB)));
  return Math.round((Math.acos(cosTheta) * 180) / Math.PI);
}

function computePhalanges(
  mcp: NormalizedLandmark,
  pip: NormalizedLandmark,
  dip: NormalizedLandmark,
  tip: NormalizedLandmark
): FingerPhalanxBreakdown {
  const base = dist2D(mcp, pip);
  const mid = dist2D(pip, dip);
  const top = dist2D(dip, tip);
  const sum = Math.max(0.001, base + mid + top);
  const basePct = Math.round((base / sum) * 100);
  const midPct = Math.round((mid / sum) * 100);
  const topPct = Math.max(1, 100 - basePct - midPct);
  const dominant: FingerPhalanxBreakdown['dominant'] =
    topPct >= midPct && topPct >= basePct
      ? 'top'
      : midPct >= basePct
        ? 'mid'
        : 'base';
  return { basePct, midPct, topPct, dominant };
}

function classifyElement(
  palmAspectRatio: number,
  middleToPalmRatio: number
): {
  element: HandElementType;
  labelHi: string;
  labelEn: string;
  traitHi: string;
  traitEn: string;
} {
  // सीमाएँ असली हथेलियों के बीच के मान पर: जोड़ों के बिंदुओं से नापने पर यही "आम" हथेली है
  const isRectangular = palmAspectRatio >= 1.56;
  const isLongFingers = middleToPalmRatio >= 0.86;

  if (!isRectangular && !isLongFingers) {
    return {
      element: 'earth',
      labelHi: 'पृथ्वी तत्त्व हस्त (Earth Hand)',
      labelEn: 'Earth Hand (Prithvi Tattva)',
      traitHi: 'स्थिर, व्यावहारिक, भरोसेमंद और ठोस परिश्रम में विश्वास रखने वाला स्वभाव।',
      traitEn: 'Grounded, practical, dependable, and action-oriented temperament.',
    };
  }
  if (!isRectangular && isLongFingers) {
    return {
      element: 'air',
      labelHi: 'वायु तत्त्व हस्त (Air Hand)',
      labelEn: 'Air Hand (Vayu Tattva)',
      traitHi: 'विश्लेषणात्मक, जिज्ञासु, स्पष्ट संवाद और बौद्धिक लचीलापन।',
      traitEn: 'Analytical, curious, articulate communicator with intellectual agility.',
    };
  }
  if (isRectangular && !isLongFingers) {
    return {
      element: 'fire',
      labelHi: 'अग्नि तत्त्व हस्त (Fire Hand)',
      labelEn: 'Fire Hand (Agni Tattva)',
      traitHi: 'ऊर्जावान, निर्णायक, नेतृत्व-क्षम और स्वतः प्रेरणा से आगे बढ़ने वाला।',
      traitEn: 'Energetic, bold, instinctive leader driven by initiative and passion.',
    };
  }
  return {
    element: 'water',
    labelHi: 'जल तत्त्व हस्त (Water Hand)',
    labelEn: 'Water Hand (Jal Tattva)',
    traitHi: 'संवेदनशील, कल्पनाशील, अंतर्ज्ञानी और कलात्मक गहराई से परिपूर्ण।',
    traitEn: 'Intuitive, empathetic, imaginative, and attuned to subtle emotions.',
  };
}

function lerpPoint(
  a: { x: number; y: number },
  b: { x: number; y: number },
  t: number
): { x: number; y: number } {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** aspect = फ़ोटो की चौड़ाई ÷ ऊँचाई। नाप इसी से असली अनुपात में होती है, वरना लंबी या चौड़ी फ़ोटो में हथेली का आकार बदल जाता है। */
export function computeHandGeometry(
  normalized: NormalizedLandmark[],
  handedness: 'Left' | 'Right' | 'Unknown',
  confidence: number,
  aspect: number
): HandGeometryResult {
  const landmarks = normalized.map((p) => ({ ...p, x: p.x * aspect }));
  const wrist = landmarks[0];
  const thumbCmc = landmarks[1];
  const thumbMcp = landmarks[2];
  const thumbIp = landmarks[3];
  const thumbTip = landmarks[4];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const ringMcp = landmarks[13];
  const pinkyMcp = landmarks[17];

  const palmLengthNorm = Math.max(0.001, dist2D(wrist, middleMcp));
  const palmWidthNorm = Math.max(0.001, dist2D(indexMcp, pinkyMcp));
  const palmAspectRatio = Number((palmLengthNorm / palmWidthNorm).toFixed(2));

  // Palm tilt angle relative to straight up (0 deg = wrist directly below middleMcp)
  const dx = middleMcp.x - wrist.x;
  const dy = middleMcp.y - wrist.y;
  const rawAngleRad = Math.atan2(dy, dx); // -PI/2 is vertical up
  const tiltRad = rawAngleRad + Math.PI / 2;
  const palmTiltDeg = Math.round((tiltRad * 180) / Math.PI);

  const thumbLen = polyLength([thumbCmc, thumbMcp, thumbIp, thumbTip]);
  const indexLen = polyLength([landmarks[5], landmarks[6], landmarks[7], landmarks[8]]);
  const middleLen = polyLength([landmarks[9], landmarks[10], landmarks[11], landmarks[12]]);
  const ringLen = polyLength([landmarks[13], landmarks[14], landmarks[15], landmarks[16]]);
  const pinkyLen = polyLength([landmarks[17], landmarks[18], landmarks[19], landmarks[20]]);

  // Thumb Will (Tip-IP) vs Logic (IP-MCP) phalanx balance
  const willSeg = dist2D(thumbIp, thumbTip);
  const logicSeg = dist2D(thumbMcp, thumbIp);
  const thumbWlSum = Math.max(0.001, willSeg + logicSeg);
  const thumbWillPct = Math.round((willSeg / thumbWlSum) * 100);
  const thumbLogicPct = 100 - thumbWillPct;

  // Thumb set height relative to palm height
  const thumbSetRatio = dist2D(wrist, thumbMcp) / palmLengthNorm;
  const thumbSet: HandGeometryResult['thumbSet'] =
    thumbSetRatio >= 0.87 ? 'high' : thumbSetRatio <= 0.77 ? 'low' : 'medium';

  const middleToPalmRatio = Number((middleLen / palmLengthNorm).toFixed(2));
  const digitRatio2D4D = Number((indexLen / Math.max(0.001, ringLen)).toFixed(2));
  const thumbSpreadDeg = angleBetweenDeg(wrist, thumbTip, indexMcp);

  const elementMeta = classifyElement(palmAspectRatio, middleToPalmRatio);

  const mounts: MountZone[] = [
    {
      id: 'jupiter',
      labelHi: 'गुरु',
      labelEn: 'Jupiter',
      ...lerpPoint(indexMcp, wrist, 0.14),
    },
    {
      id: 'saturn',
      labelHi: 'शनि',
      labelEn: 'Saturn',
      ...lerpPoint(middleMcp, wrist, 0.14),
    },
    {
      id: 'sun',
      labelHi: 'सूर्य',
      labelEn: 'Sun',
      ...lerpPoint(ringMcp, wrist, 0.15),
    },
    {
      id: 'mercury',
      labelHi: 'बुध',
      labelEn: 'Mercury',
      ...lerpPoint(pinkyMcp, wrist, 0.16),
    },
    {
      id: 'venus',
      labelHi: 'शुक्र',
      labelEn: 'Venus',
      x: (wrist.x + thumbCmc.x + indexMcp.x) / 3,
      y: wrist.y * 0.45 + thumbCmc.y * 0.4 + indexMcp.y * 0.15,
    },
    {
      id: 'moon',
      labelHi: 'चन्द्र',
      labelEn: 'Moon',
      x: wrist.x * 0.38 + pinkyMcp.x * 0.62,
      y: wrist.y * 0.56 + pinkyMcp.y * 0.44,
    },
  ];

  const fingers: FingerRatioMetric[] = [
    {
      id: 'thumb',
      labelHi: 'अंगूठा',
      labelEn: 'Thumb',
      planetHi: 'शुक्र / संकल्प',
      planetEn: 'Venus / Will',
      lengthNorm: Number(thumbLen.toFixed(3)),
      ratioToPalm: Number((thumbLen / palmLengthNorm).toFixed(2)),
    },
    {
      id: 'index',
      labelHi: 'तर्जनी',
      labelEn: 'Index',
      planetHi: 'गुरु',
      planetEn: 'Jupiter',
      lengthNorm: Number(indexLen.toFixed(3)),
      ratioToPalm: Number((indexLen / palmLengthNorm).toFixed(2)),
      phalanges: computePhalanges(landmarks[5], landmarks[6], landmarks[7], landmarks[8]),
    },
    {
      id: 'middle',
      labelHi: 'मध्यमा',
      labelEn: 'Middle',
      planetHi: 'शनि',
      planetEn: 'Saturn',
      lengthNorm: Number(middleLen.toFixed(3)),
      ratioToPalm: Number((middleLen / palmLengthNorm).toFixed(2)),
      phalanges: computePhalanges(landmarks[9], landmarks[10], landmarks[11], landmarks[12]),
    },
    {
      id: 'ring',
      labelHi: 'अनामिका',
      labelEn: 'Ring',
      planetHi: 'सूर्य',
      planetEn: 'Sun',
      lengthNorm: Number(ringLen.toFixed(3)),
      ratioToPalm: Number((ringLen / palmLengthNorm).toFixed(2)),
      phalanges: computePhalanges(landmarks[13], landmarks[14], landmarks[15], landmarks[16]),
    },
    {
      id: 'pinky',
      labelHi: 'कनिष्ठा',
      labelEn: 'Pinky',
      planetHi: 'बुध',
      planetEn: 'Mercury',
      lengthNorm: Number(pinkyLen.toFixed(3)),
      ratioToPalm: Number((pinkyLen / palmLengthNorm).toFixed(2)),
      phalanges: computePhalanges(landmarks[17], landmarks[18], landmarks[19], landmarks[20]),
    },
  ];

  return {
    engineStatus: 'ok',
    handedness,
    confidence: Math.round(confidence * 100),
    landmarks: normalized,
    palmLengthNorm: Number(palmLengthNorm.toFixed(3)),
    palmWidthNorm: Number(palmWidthNorm.toFixed(3)),
    palmAspectRatio,
    middleToPalmRatio,
    digitRatio2D4D,
    thumbSpreadDeg,
    palmTiltDeg,
    thumbWillPct,
    thumbLogicPct,
    thumbSet,
    element: elementMeta.element,
    elementLabelHi: elementMeta.labelHi,
    elementLabelEn: elementMeta.labelEn,
    elementTraitHi: elementMeta.traitHi,
    elementTraitEn: elementMeta.traitEn,
    dominantSideFinger: indexLen >= ringLen ? 'index' : 'ring',
    fingers,
    mounts: mounts.map((m) => ({ ...m, x: m.x / aspect })),
  };
}

export async function runMediaPipeHandDetection(
  image: HTMLImageElement
): Promise<HandGeometryResult | null> {
  const landmarker = await getHandLandmarker();
  if (!landmarker) {
    return null;
  }

  try {
    const result = landmarker.detect(image);
    const landmarks = result.landmarks?.[0];
    if (!landmarks || landmarks.length < 21) {
      return null;
    }
    const rawHand = result.handednesses?.[0]?.[0];
    const handedness: 'Left' | 'Right' | 'Unknown' =
      rawHand?.categoryName === 'Left'
        ? 'Left'
        : rawHand?.categoryName === 'Right'
          ? 'Right'
          : 'Unknown';
    const confidence = typeof rawHand?.score === 'number' ? rawHand.score : 0.75;
    return computeHandGeometry(landmarks, handedness, confidence, image.naturalWidth / Math.max(1, image.naturalHeight));
  } catch (err) {
    console.warn('[HandPhotoEngine] Landmark detection error:', err);
    return null;
  }
}

/* ---------------------------------------------------------------------------
 * Anatomical Palm Line & Age-Timing Path Builders
 * ------------------------------------------------------------------------- */

function quadPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
    y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y,
  };
}

function buildLandmarkLineGuides(
  landmarks: NormalizedLandmark[],
  mappings?: PalmSelection
) {
  const wrist = landmarks[0];
  const thumbCmc = landmarks[1];
  const thumbMcp = landmarks[2];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const ringMcp = landmarks[13];
  const pinkyMcp = landmarks[17];

  const radialSide = lerpPoint(thumbMcp, indexMcp, 0.56);
  const ulnarUpper = lerpPoint(pinkyMcp, wrist, 0.23);
  const ulnarMid = lerpPoint(pinkyMcp, wrist, 0.42);
  const ulnarLower = lerpPoint(pinkyMcp, wrist, 0.64);
  const palmCenter = lerpPoint(middleMcp, wrist, 0.48);

  const jupiterZone = lerpPoint(indexMcp, wrist, 0.16);
  const saturnZone = lerpPoint(middleMcp, wrist, 0.17);
  const sunZone = lerpPoint(ringMcp, wrist, 0.18);
  const mercuryZone = lerpPoint(pinkyMcp, wrist, 0.18);

  const heartEnd =
    mappings?.heartLine === 'straight-deep'
      ? lerpPoint(indexMcp, wrist, 0.26)
      : jupiterZone;
  const heartCtrl = lerpPoint(
    lerpPoint(ulnarUpper, heartEnd, 0.5),
    middleMcp,
    0.12
  );

  const headEnd =
    mappings?.headLine === 'sloping'
      ? ulnarLower
      : mappings?.headLine === 'short-sharp'
        ? lerpPoint(radialSide, ulnarMid, 0.72)
        : ulnarMid;
  const headCtrl = lerpPoint(radialSide, headEnd, 0.5);

  const lifeStart = lerpPoint(radialSide, thumbMcp, 0.18);
  const lifeEnd = lerpPoint(wrist, thumbCmc, 0.25);
  const lifeCtrl = lerpPoint(palmCenter, thumbMcp, 0.42);

  const fateStart = lerpPoint(wrist, lifeEnd, 0.35);
  const fateEnd =
    mappings?.fateLine === 'subtle'
      ? lerpPoint(palmCenter, saturnZone, 0.45)
      : saturnZone;

  const sunStart = lerpPoint(palmCenter, ulnarMid, 0.32);

  // Secondary lines: Mercury (Health/Commerce) & Moon Travel edge
  const mercuryStart = lerpPoint(lifeEnd, fateStart, 0.45);
  const mercuryEnd = lerpPoint(mercuryZone, ulnarUpper, 0.45);

  return {
    heart: [ulnarUpper, heartCtrl, heartEnd] as const,
    head: [radialSide, headCtrl, headEnd] as const,
    life: [lifeStart, lifeCtrl, lifeEnd] as const,
    fate: [fateStart, palmCenter, fateEnd] as const,
    sun: [sunStart, sunZone] as const,
    mercury: [mercuryStart, lerpPoint(palmCenter, ulnarMid, 0.4), mercuryEnd] as const,
  };
}

/* ---------------------------------------------------------------------------
 * Fast Pure-TypeScript CLAHE-like Normalization + DoG Dark-Valley Filter
 * ------------------------------------------------------------------------- */

function boxBlurSeparable(
  src: Float32Array,
  w: number,
  h: number,
  radius: number
): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = radius * 2 + 1;

  // Horizontal pass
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

  // Vertical pass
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
 * Pure-TS CLAHE-inspired local contrast + DoG dark-valley crease enhancer.
 * Isolates narrow dark palm creases while suppressing curved-hand lighting shadows.
 */
function applyCreaseEnhancer(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const src = ctx.getImageData(0, 0, w, h);
  const data = src.data;
  const n = w * h;
  const gray = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const o = i * 4;
    gray[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
  }

  // Multi-scale Difference-of-Gaussians approximation
  const blurFine = boxBlurSeparable(gray, w, h, 1);
  const blurBroad = boxBlurSeparable(gray, w, h, Math.max(5, Math.round(w / 72)));
  const out = ctx.createImageData(w, h);
  const dst = out.data;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      // Dark palm creases sit BELOW local broad skin brightness (blurBroad > blurFine)
      const valley = Math.max(0, blurBroad[idx] - blurFine[idx]);
      const localContrast = Math.min(1, valley / Math.max(12, blurBroad[idx] * 0.16));
      const valleyInk = Math.min(255, valley * 4.4 + localContrast * 65);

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
      const sobel = Math.min(255, Math.hypot(gx, gy) * 0.85);
      const ridge = Math.min(255, valleyInk * 0.78 + sobel * 0.34);

      const o = idx * 4;
      const shade = 0.16 * (gray[idx] / 255);
      dst[o] = Math.round(Math.max(24, Math.min(252, 249 - ridge * 0.86 - shade * 14)));
      dst[o + 1] = Math.round(Math.max(18, Math.min(242, 239 - ridge * 0.94 - shade * 18)));
      dst[o + 2] = Math.round(Math.max(14, Math.min(222, 219 - ridge * 1.02 - shade * 22)));
      dst[o + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);
}

export interface OverlayRenderOptions {
  showSkeleton: boolean;
  showMounts: boolean;
  showDetectedLines?: boolean;
  showAgeMarkers?: boolean;
  creaseFilter: boolean;
  lineMappings?: PalmSelection;
  linePaths?: HandPhotoAnalysisResponse['linePaths'];
  isEn: boolean;
}

export function renderPalmOverlayCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  geometry: HandGeometryResult | null,
  options: OverlayRenderOptions
): void {
  const maxW = 720;
  const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  if (options.creaseFilter) {
    applyCreaseEnhancer(ctx, w, h);
  }

  if (!geometry || geometry.landmarks.length < 21) return;

  const guides = buildLandmarkLineGuides(geometry.landmarks, options.lineMappings);

  if (options.showDetectedLines) {
    const strokeWidth = Math.max(2.4, Math.round(w / 180));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawQuad = (
      pts: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }],
      color: string,
      dashed = false
    ) => {
      ctx.beginPath();
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.moveTo(pts[0].x * w, pts[0].y * h);
      ctx.quadraticCurveTo(pts[1].x * w, pts[1].y * h, pts[2].x * w, pts[2].y * h);
      ctx.strokeStyle = 'rgba(15, 18, 38, 0.55)';
      ctx.lineWidth = strokeWidth + 2;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    };

    const found = options.linePaths;
    const draw = (key: 'heart' | 'head' | 'life' | 'fate', color: string, dashed = false) => {
      const pts = found?.[key];
      if (!pts?.length) return drawQuad(guides[key], color, dashed);
      ctx.beginPath();
      ctx.setLineDash(dashed ? [6, 5] : []);
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
      ctx.strokeStyle = 'rgba(15, 18, 38, 0.55)';
      ctx.lineWidth = strokeWidth + 2;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    };
    draw('heart', '#E11D48');
    draw('head', '#2563EB');
    draw('life', '#16A34A', options.lineMappings?.lifeLine === 'chained');
    draw('fate', '#D97706', options.lineMappings?.fateLine === 'subtle');

    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(guides.sun[0].x * w, guides.sun[0].y * h);
    ctx.lineTo(guides.sun[1].x * w, guides.sun[1].y * h);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = Math.max(1.8, strokeWidth - 0.6);
    ctx.stroke();
    ctx.restore();
  }

  if (options.showAgeMarkers) {
    ctx.save();
    const fontSize = Math.max(9, Math.round(w / 52));
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lifeMilestones: Array<{ t: number; label: string }> = [
      { t: 0.22, label: '20y' },
      { t: 0.5, label: '40y' },
      { t: 0.76, label: '60y' },
      { t: 0.94, label: '75y' },
    ];
    for (const ms of lifeMilestones) {
      const lp = options.linePaths?.life;
      const pt = lp?.length ? lp[Math.round(ms.t * (lp.length - 1))] : quadPoint(guides.life[0], guides.life[1], guides.life[2], ms.t);
      const cx = pt.x * w;
      const cy = pt.y * h;
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(9, fontSize * 0.95), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(ms.label, cx, cy);
    }

    const fateMilestones: Array<{ t: number; label: string }> = [
      { t: 0.48, label: '35y' },
      { t: 0.78, label: '52y' },
    ];
    for (const ms of fateMilestones) {
      const fp = options.linePaths?.fate;
      const pt = fp?.length ? fp[Math.round(ms.t * (fp.length - 1))] : quadPoint(guides.fate[0], guides.fate[1], guides.fate[2], ms.t);
      const cx = pt.x * w;
      const cy = pt.y * h;
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(9, fontSize * 0.95), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(ms.label, cx, cy);
    }
    ctx.restore();
  }

  if (options.showSkeleton) {
    ctx.save();
    ctx.strokeStyle = options.creaseFilter ? '#C81E3A' : 'rgba(255, 183, 3, 0.92)';
    ctx.lineWidth = Math.max(2, Math.round(w / 240));
    ctx.lineCap = 'round';

    for (const [startIdx, endIdx] of HAND_SKELETON_CONNECTIONS) {
      const a = geometry.landmarks[startIdx];
      const b = geometry.landmarks[endIdx];
      ctx.beginPath();
      ctx.moveTo(a.x * w, a.y * h);
      ctx.lineTo(b.x * w, b.y * h);
      ctx.stroke();
    }

    const dotR = Math.max(3, Math.round(w / 145));
    geometry.landmarks.forEach((pt, idx) => {
      const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
      ctx.beginPath();
      ctx.arc(pt.x * w, pt.y * h, isTip ? dotR + 1.5 : dotR, 0, Math.PI * 2);
      ctx.fillStyle = isTip ? '#C81E3A' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#1A1423';
      ctx.stroke();
    });
    ctx.restore();
  }

  if (options.showMounts) {
    ctx.save();
    const fontSize = Math.max(11, Math.round(w / 38));
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Anek Devanagari Variable", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const mount of geometry.mounts) {
      const cx = mount.x * w;
      const cy = mount.y * h;
      const radius = Math.max(18, Math.round(w / 24));

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 30, 58, 0.16)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.stroke();

      const label = options.isEn ? mount.labelEn : mount.labelHi;
      const metrics = ctx.measureText(label);
      const padX = 5;
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + 6;
      ctx.fillStyle = 'rgba(26, 20, 35, 0.82)';
      ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
      ctx.fillStyle = '#FFFBF4';
      ctx.fillText(label, cx, cy);
    }
    ctx.restore();
  }
}

/* ---------------------------------------------------------------------------
 * Orientation Alignment + DoG Valley Ridge Field
 * ------------------------------------------------------------------------- */

interface RidgeField {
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
}

export function alignPalmImageAndLandmarks(
  img: HTMLImageElement,
  geometry: HandGeometryResult | null
): {
  canvas: HTMLCanvasElement;
  landmarks: NormalizedLandmark[];
  tiltCorrectedDeg: number;
  /** सीधी की हुई हथेली का बिंदु वापस असली फ़ोटो पर */
  toPhoto?: (p: { x: number; y: number }) => { x: number; y: number };
} {
  const maxDim = 380;
  const largest = Math.max(img.naturalWidth, img.naturalHeight, 1);
  const scale = largest > maxDim ? maxDim / largest : 1;
  const w = Math.max(32, Math.round(img.naturalWidth * scale));
  const h = Math.max(32, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (!geometry || geometry.landmarks.length < 21) {
    if (ctx) ctx.drawImage(img, 0, 0, w, h);
    const fallback: NormalizedLandmark[] = [
      { x: 0.48, y: 0.9, z: 0 },
      { x: 0.25, y: 0.72, z: 0 },
      { x: 0.18, y: 0.54, z: 0 },
      { x: 0.12, y: 0.42, z: 0 },
      { x: 0.08, y: 0.32, z: 0 },
      { x: 0.32, y: 0.38, z: 0 },
      { x: 0.3, y: 0.24, z: 0 },
      { x: 0.29, y: 0.15, z: 0 },
      { x: 0.29, y: 0.08, z: 0 },
      { x: 0.46, y: 0.34, z: 0 },
      { x: 0.46, y: 0.2, z: 0 },
      { x: 0.46, y: 0.11, z: 0 },
      { x: 0.46, y: 0.04, z: 0 },
      { x: 0.6, y: 0.37, z: 0 },
      { x: 0.62, y: 0.24, z: 0 },
      { x: 0.63, y: 0.15, z: 0 },
      { x: 0.64, y: 0.09, z: 0 },
      { x: 0.74, y: 0.44, z: 0 },
      { x: 0.78, y: 0.33, z: 0 },
      { x: 0.8, y: 0.25, z: 0 },
      { x: 0.82, y: 0.19, z: 0 },
    ];
    return { canvas, landmarks: fallback, tiltCorrectedDeg: 0 };
  }

  // हथेली को सीधा करके एक ही नाप (कलाई से मध्यमा की जड़ = PALM_PX) में काटते हैं,
  // ताकि हाथ दूर हो, पास हो या तिरछा, रेखाओं की जाँच एक जैसी रहे।
  const PALM_PX = 170;
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const wrist = geometry.landmarks[0];
  const middleMcp = geometry.landmarks[9];
  const vx = (middleMcp.x - wrist.x) * nw;
  const vy = (middleMcp.y - wrist.y) * nh;
  const rotRad = -(Math.atan2(vy, vx) + Math.PI / 2);
  const tiltDeg = Math.round((-Math.atan2(Math.sin(rotRad), Math.cos(rotRad)) * 180) / Math.PI);
  const zoom = PALM_PX / Math.max(8, Math.hypot(vx, vy));
  const cosR = Math.cos(rotRad) * zoom;
  const sinR = Math.sin(rotRad) * zoom;
  const turned = geometry.landmarks.map((pt) => {
    const px = pt.x * nw;
    const py = pt.y * nh;
    return { x: px * cosR - py * sinR, y: px * sinR + py * cosR, z: pt.z };
  });
  const pad = PALM_PX * 0.22;
  const minX = Math.min(...turned.map((p) => p.x)) - pad;
  const minY = Math.min(...turned.map((p) => p.y)) - pad;
  const cw = Math.min(900, Math.ceil(Math.max(...turned.map((p) => p.x)) + pad - minX));
  const ch = Math.min(900, Math.ceil(Math.max(...turned.map((p) => p.y)) + pad - minY));
  canvas.width = cw;
  canvas.height = ch;
  if (ctx) {
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(cosR, sinR, -sinR, cosR, -minX, -minY);
    ctx.drawImage(img, 0, 0, nw, nh);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return {
    canvas,
    landmarks: turned.map((p) => ({
      x: Math.max(0.01, Math.min(0.99, (p.x - minX) / cw)),
      y: Math.max(0.01, Math.min(0.99, (p.y - minY) / ch)),
      z: p.z,
    })),
    tiltCorrectedDeg: Math.abs(tiltDeg) < 3 ? 0 : tiltDeg,
    toPhoto: (p) => {
      const rx = p.x * cw + minX;
      const ry = p.y * ch + minY;
      const k = zoom * zoom;
      return {
        x: Number(((rx * cosR + ry * sinR) / k / nw).toFixed(4)),
        y: Number(((-rx * sinR + ry * cosR) / k / nh).toFixed(4)),
      };
    },
  };
}

/** सीधी की हुई हथेली में मुख्य रेखाएँ कहाँ होती हैं (u = कनिष्ठा की ओर, v = ऊपर; इकाई = कलाई से मध्यमा की जड़) */
function palmLineBands(lm: NormalizedLandmark[], w: number, h: number): { heart: PalmBand; head: PalmBand; life: PalmBand; fate: PalmBand; sun: PalmBand } {
  const L = Math.hypot((lm[9].x - lm[0].x) * w, (lm[9].y - lm[0].y) * h);
  const side = lm[17].x >= lm[5].x ? 1 : -1;
  const at = (u: number, v: number): NormalizedPt => ({ x: lm[0].x + (u * side * L) / w, y: lm[0].y - (v * L) / h });
  const ringU = (((lm[13].x - lm[0].x) * w) / L) * side;
  const web = lerpPoint(lm[2], lm[5], 0.6);
  const start = { x: web.x + (0.05 * side * L) / w, y: web.y };
  return {
    heart: [at(0.5, 0.66), at(0.15, 0.66), at(-0.1, 0.95), L * 0.13],
    head: [start, at(0, 0.66), at(0.36, 0.46), L * 0.14],
    life: [start, at(0.1, 0.47), at(-0.06, 0.08), L * 0.15],
    fate: [at(0.07, 0.15), at(0.05, 0.5), at(0.02, 0.84), L * 0.06],
    sun: [at(ringU * 0.9, 0.5), at(ringU * 0.95, 0.7), at(ringU, 0.88), L * 0.05],
  };
}

export function extractAlignedRgbaAndSetup(
  img: HTMLImageElement,
  geometry: HandGeometryResult | null,
  activeLm: NormalizedLandmark[],
  alignedCanvas: HTMLCanvasElement
): {
  rgba: Uint8ClampedArray;
  w: number;
  h: number;
  seedCoordsNorm: NormalizedPt[];
  bands: PalmBand[];
  mountZones: MountZone[];
} {
  const w = alignedCanvas.width;
  const h = alignedCanvas.height;
  const ctx = alignedCanvas.getContext('2d');
  const rgba = ctx ? ctx.getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);

  const seedCoordsNorm: NormalizedPt[] = [
    activeLm[0],
    activeLm[5],
    activeLm[9],
    activeLm[17],
    { x: (activeLm[0].x + activeLm[9].x) * 0.5, y: (activeLm[0].y + activeLm[9].y) * 0.5 },
  ];

  const guides = buildLandmarkLineGuides(activeLm);
  const lines = palmLineBands(activeLm, w, h);
  const bands: PalmBand[] = [
    lines.heart, // 0 heart
    lines.head, // 1 head
    lines.life, // 2 life
    lines.fate, // 3 fate
    lines.sun, // 4 sun
    [guides.mercury[0], guides.mercury[1], guides.mercury[2]], // 5 mercury
    [
      lerpPoint(activeLm[17], activeLm[0], 0.58),
      lerpPoint(activeLm[17], activeLm[0], 0.72),
      lerpPoint(activeLm[17], activeLm[0], 0.86),
    ], // 6 travelEdge
    [
      lerpPoint(activeLm[17], activeLm[0], 0.08),
      lerpPoint(activeLm[17], activeLm[0], 0.14),
      lerpPoint(activeLm[17], activeLm[0], 0.2),
    ], // 7 relationEdge
  ];

  const mountZones = computeHandGeometry(activeLm, geometry?.handedness ?? 'Unknown', 0.7, w / h).mounts;
  return { rgba, w, h, seedCoordsNorm, bands, mountZones };
}

function pick<T>(mode: AppLanguageMode, hi: T, en: T, hinglish?: T): T {
  if (mode === 'en') return en;
  if (mode === 'hinglish' && hinglish !== undefined) return hinglish;
  return hi;
}

function buildLineReadingsFromMappings(
  lineMappings: PalmSelection,
  rawScores: { life: number; head: number; heart: number; fate: number; sun: number },
  languageMode: AppLanguageMode
): {
  majorLines: HandLineReading[];
  hastarekha: ReturnType<typeof analyzeHastarekha>;
} {
  const hastarekha = analyzeHastarekha(lineMappings);
  const { lifeLine, headLine, heartLine, fateLine } = lineMappings;

  const scoreByIndex = (idx: number, rawMag: number) => {
    const base = hastarekha.scores[idx]?.pct ?? 75;
    const boost = Math.round(Math.max(-5, Math.min(8, (rawMag - 28) * 0.25)));
    return Math.max(52, Math.min(96, base + boost));
  };

  const lifeStrength = scoreByIndex(0, rawScores.life);
  const headStrength = scoreByIndex(1, rawScores.head);
  const heartStrength = scoreByIndex(2, rawScores.heart);
  const fateStrength = scoreByIndex(3, rawScores.fate);
  const sunStrength = Math.max(50, Math.min(94, Math.round(60 + rawScores.sun * 0.65)));

  const majorLines: HandLineReading[] = [
    {
      key: 'life',
      nameHi: 'जीवन रेखा (Jeevan Rekha)',
      nameEn: 'Life Line',
      appearance:
        lifeLine === 'deep-long'
          ? pick(languageMode, 'गहरी, स्पष्ट व संतुलित चाप', 'Deep, clear & continuous arc')
          : lifeLine === 'forked'
            ? pick(languageMode, 'नीचे की ओर द्विशाखित चाप', 'Wide arc with lower travel fork')
            : pick(languageMode, 'हल्की / संवेदनशील श्रृंखलाबद्ध रेखा', 'Fine / delicate segmented arc'),
      strength: lifeStrength,
      interpretation: pick(
        languageMode,
        lifeLine === 'deep-long'
          ? 'मजबूत प्राण-शक्ति, स्थिर शारीरिक सहनशक्ति और कठिन परिस्थितियों से उबरने की क्षमता।'
          : lifeLine === 'forked'
            ? 'स्वस्थ ऊर्जा के साथ स्थान-परिवर्तन, यात्रा व नए वातावरण से प्रगति का संकेत।'
            : 'संवेदनशील जीवन-ऊर्जा—नियमित दिनचर्या, प्राणायाम और पर्याप्त विश्राम अत्यंत लाभकारी रहेगा।',
        lifeLine === 'deep-long'
          ? 'Resilient vitality, steady physical endurance, and strong recovery capacity.'
          : lifeLine === 'forked'
            ? 'Active life force drawn toward travel, relocation, or expanding horizons.'
            : 'Sensitive constitution—consistent sleep, hydration, and pranayama significantly boost stamina.'
      ),
    },
    {
      key: 'head',
      nameHi: 'मस्तिष्क रेखा (Mastishk Rekha)',
      nameEn: 'Head Line',
      appearance:
        headLine === 'straight'
          ? pick(languageMode, 'सीधी व सुस्पष्ट क्षैतिज रेखा', 'Straight & steady horizontal path')
          : headLine === 'sloping'
            ? pick(languageMode, 'चन्द्र पर्वत की ओर झुकी वक्र रेखा', 'Gracefully sloping toward Moon mount')
            : pick(languageMode, 'संक्षिप्त पर तीक्ष्ण व स्पष्ट', 'Compact, crisp & fast-decisive'),
      strength: headStrength,
      interpretation: pick(
        languageMode,
        headLine === 'straight'
          ? 'तार्किक, व्यावहारिक और योजनाबद्ध बुद्धि—वित्त, प्रबंधन व तकनीक में उत्कृष्ट पकड़।'
          : headLine === 'sloping'
            ? 'कल्पनाशीलता, लेखन, डिज़ाइन और अंतर्ज्ञान से समस्याएँ सुलझाने की अद्भुत प्रतिभा।'
            : 'त्वरित निर्णय लेने की शक्ति—अधिक सोचने के बजाय ठोस क्रियान्वयन पर बल।',
        headLine === 'straight'
          ? 'Logical, grounded reasoning suited for finance, systems, and practical execution.'
          : headLine === 'sloping'
            ? 'Imaginative, intuitive thinker gifted in creative problem-solving, writing, or design.'
            : 'Crisp, fast decision-maker who favors direct action over overthinking.'
      ),
    },
    {
      key: 'heart',
      nameHi: 'हृदय रेखा (Hriday Rekha)',
      nameEn: 'Heart Line',
      appearance:
        heartLine === 'curved-up'
          ? pick(languageMode, 'गुरु पर्वत की ओर ऊपर उठती हुई', 'Curving upward toward Jupiter')
          : heartLine === 'branched'
            ? pick(languageMode, 'ऊपरी सिरों पर शाखाओं युक्त', 'Warm curve with upward branches')
            : pick(languageMode, 'सीधी, शांत व गहरी रेखा', 'Straight, composed & steady'),
      strength: heartStrength,
      interpretation: pick(
        languageMode,
        heartLine === 'curved-up'
          ? 'स्नेहिल, आदर्शवादी और संबंधों में निष्ठावान—भावनात्मक गर्मजोशी आपकी शक्ति है।'
          : heartLine === 'branched'
            ? 'हृदय व बुद्धि का संतुलित संगम—मैत्री, करुणा और व्यावहारिक समझ दोनों प्रबल हैं।'
            : 'भावुकता पर संयम रखने वाला परिपक्व हृदय—रिश्तों में स्थिरता व विश्वास।',
        heartLine === 'curved-up'
          ? 'Warm, idealistic, and deeply loyal in relationships; expresses care openly.'
          : heartLine === 'branched'
            ? 'Balances empathy with discernment, nurturing supportive long-term bonds.'
            : 'Calm, composed emotional depth; values steadiness and quiet loyalty over drama.'
      ),
    },
    {
      key: 'fate',
      nameHi: 'भाग्य रेखा (Bhagya Rekha)',
      nameEn: 'Fate Line',
      appearance:
        fateLine === 'clear-saturn'
          ? pick(languageMode, 'शनि पर्वत की ओर स्पष्ट ऊर्ध्व रेखा', 'Clear vertical rise toward Saturn')
          : fateLine === 'broken-shift'
            ? pick(languageMode, 'मध्य में दिशा बदलती हुई रेखा', 'Shifting / multi-phase career line')
            : pick(languageMode, 'सूक्ष्म व स्व-निर्मित रेखा', 'Subtle / self-directed path'),
      strength: fateStrength,
      interpretation: pick(
        languageMode,
        fateLine === 'clear-saturn'
          ? 'कर्म-क्षेत्र में स्पष्ट दिशा और परिश्रम से उच्च पद व स्थायी आर्थिक उन्नति।'
          : fateLine === 'broken-shift'
            ? 'जीवन में एक से अधिक करियर मोड़ या कौशल-परिवर्तन के माध्यम से प्रगति।'
            : 'लकीरों से बंधे बिना अपनी स्वतंत्र इच्छाशक्ति से भाग्य गढ़ने वाला कर्मयोगी स्वभाव।',
        fateLine === 'clear-saturn'
          ? 'Defined sense of vocation; sustained discipline yields steady professional authority.'
          : fateLine === 'broken-shift'
            ? 'Dynamic career evolution through intentional pivots and expanding skills.'
            : 'Self-made freedom—shapes destiny through personal choice rather than rigid scripts.'
      ),
    },
    {
      key: 'sun',
      nameHi: 'सूर्य रेखा (Surya Rekha)',
      nameEn: 'Sun Line',
      appearance:
        sunStrength >= 72
          ? pick(languageMode, 'अनामिका के नीचे स्पष्ट तेज-रेखा', 'Visible vertical ridge under Ring finger')
          : pick(languageMode, 'सूक्ष्म व शांत प्रतिष्ठा रेखा', 'Subtle / emerging ridge under Ring finger'),
      strength: sunStrength,
      interpretation: pick(
        languageMode,
        sunStrength >= 72
          ? 'स्व-अर्जित मान-सम्मान, रचनात्मक प्रभाव और कार्य की गुणवत्ता से पहचान।'
          : 'शांत, विनम्र कार्यशैली—निरंतर निपुणता से मध्य आयु के बाद विशेष यश मिलता है।',
        sunStrength >= 72
          ? 'Supports creative distinction, earned credibility, and public appreciation.'
          : 'Quiet craftsman energy—recognition builds steadily through consistent quality.'
      ),
    },
  ];

  return { majorLines, hastarekha };
}

export interface OfflineAnalysisInput {
  img: HTMLImageElement;
  geometry: HandGeometryResult | null;
  handNote: 'auto' | 'left' | 'right';
  languageMode: AppLanguageMode;
  kundali: KundaliData;
}

function analyzeHandPhotoOfflineCore(input: OfflineAnalysisInput): HandPhotoAnalysisResponse {
  const { img, geometry, handNote, languageMode, kundali } = input;
  const preScanGate = evaluateImageElementQuality(img, 'palm');
  const { canvas: alignedCanvas, landmarks: activeLm, tiltCorrectedDeg, toPhoto } =
    alignPalmImageAndLandmarks(img, geometry);
  const setup = extractAlignedRgbaAndSetup(img, geometry, activeLm, alignedCanvas);
  const field = buildPalmRidgeFieldFromRgba(
    setup.rgba,
    setup.w,
    setup.h,
    setup.seedCoordsNorm
  );
  const workerRes: PalmWorkerResult = {
    summary: {
      meanLuma: field.meanLuma,
      contrastStd: field.contrastStd,
      sharpness: field.sharpness,
      skinRatio: field.skinRatio,
    },
    bandStats: setup.bands.map((b) => traceBand(field, b)),
    mountStats: setup.mountZones.map((m) => ({
      id: m.id,
      stats: sampleMountCircleStats(field, m.x, m.y),
    })),
  };
  return synthesizeHandPhotoResponse({
    geometry,
    handNote,
    languageMode,
    kundali,
    tiltCorrectedDeg,
    mountZones: setup.mountZones,
    workerRes,
    palmPx: palmPixels(img, geometry),
    photo: photoId(img),
    toPhoto,
    preScanGate,
  });
}

/**
 * Worker-offloaded Async Hand Analyzer (prevents main-thread UI freeze during DoG & crease tracing)
 */
async function analyzeHandPhotoOfflineAsyncCore(
  input: OfflineAnalysisInput
): Promise<HandPhotoAnalysisResponse> {
  const { img, geometry, handNote, languageMode, kundali } = input;
  const preScanGate = evaluateImageElementQuality(img, 'palm');
  const { canvas: alignedCanvas, landmarks: activeLm, tiltCorrectedDeg, toPhoto } =
    alignPalmImageAndLandmarks(img, geometry);
  const setup = extractAlignedRgbaAndSetup(img, geometry, activeLm, alignedCanvas);
  const workerRes = await runPalmRidgeAnalysisInWorker({
    rgba: setup.rgba,
    w: setup.w,
    h: setup.h,
    seedCoordsNorm: setup.seedCoordsNorm,
    bands: setup.bands,
    mounts: setup.mountZones.map((m) => ({ id: m.id, x: m.x, y: m.y })),
  });
  return synthesizeHandPhotoResponse({
    geometry,
    handNote,
    languageMode,
    kundali,
    tiltCorrectedDeg,
    mountZones: setup.mountZones,
    workerRes,
    palmPx: palmPixels(img, geometry),
    photo: photoId(img),
    toPhoto,
    preScanGate,
  });
}

const palmPixels = (img: HTMLImageElement, g: HandGeometryResult | null) =>
  g ? Math.hypot((g.landmarks[9].x - g.landmarks[0].x) * img.naturalWidth, (g.landmarks[9].y - g.landmarks[0].y) * img.naturalHeight) : 0;

function synthesizeHandPhotoResponse(params: {
  geometry: HandGeometryResult | null;
  handNote: 'auto' | 'left' | 'right';
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  tiltCorrectedDeg: number;
  mountZones: MountZone[];
  workerRes: PalmWorkerResult;
  /** फ़ोटो में कलाई से मध्यमा की जड़ तक कितने पिक्सेल */
  palmPx: number;
  photo: string;
  toPhoto?: (p: { x: number; y: number }) => { x: number; y: number };
  preScanGate?: PreScanQualityReport;
}): HandPhotoAnalysisResponse {
  const {
    geometry,
    handNote,
    languageMode,
    kundali,
    tiltCorrectedDeg,
    mountZones,
    workerRes,
    palmPx,
    photo,
    toPhoto,
    preScanGate,
  } = params;
  const field = workerRes.summary;
  const hasLandmarks = Boolean(geometry && geometry.landmarks.length >= 21);

  // Real photo quality assessment
  let qualityScore = 72;
  const issuesHi: string[] = [];
  const issuesEn: string[] = [];

  if (field.meanLuma < 56) {
    qualityScore -= 20;
    issuesHi.push('रोशनी कम है');
    issuesEn.push('lighting is low');
  } else if (field.meanLuma > 228) {
    qualityScore -= 18;
    issuesHi.push('तेज़ चमक / ओवरएक्सपोज़र');
    issuesEn.push('photo is overexposed');
  } else {
    qualityScore += 8;
  }

  if (field.contrastStd < 22) {
    qualityScore -= 15;
    issuesHi.push('हल्का कंट्रास्ट');
    issuesEn.push('low contrast');
  } else if (field.contrastStd >= 35) {
    qualityScore += 7;
  }

  if (field.sharpness < 14) {
    qualityScore -= 18;
    issuesHi.push('फ़ोटो हल्का धुंधला है');
    issuesEn.push('slight motion blur');
  } else if (field.sharpness > 24) {
    qualityScore += 8;
  }

  if (hasLandmarks && geometry) {
    qualityScore += Math.min(10, Math.round(geometry.confidence / 12));
  }

  const imageQualityScore = Math.max(25, Math.min(98, Math.round(qualityScore)));
  // पहचानने वाला मॉडल चल रहा हो और हाथ न मिले, तो सिर्फ़ त्वचा का रंग देखकर हाथ न मानें
  const isValidHand = hasLandmarks || (lastEngineStatus !== 'ready' && field.skinRatio >= 0.16);

  const tiltNote =
    Math.abs(tiltCorrectedDeg) >= 3
      ? pick(
          languageMode,
          ` · ${Math.abs(tiltCorrectedDeg)}° झुकाव स्वतः सीधा किया गया`,
          ` · auto-aligned ${Math.abs(tiltCorrectedDeg)}° tilt`
        )
      : '';

  const qualityNote =
    issuesEn.length === 0
      ? pick(
          languageMode,
          `उत्तम स्पष्टता (${imageQualityScore}%)${tiltNote}`,
          `Crisp lighting & sharpness (${imageQualityScore}%)${tiltNote}`,
          `Badhiya clarity (${imageQualityScore}%)${tiltNote}`
        )
      : pick(
          languageMode,
          `गुणवत्ता ${imageQualityScore}% (${issuesHi.join(', ')})${tiltNote}`,
          `Quality ${imageQualityScore}% (${issuesEn.join(', ')})${tiltNote}`,
          `Quality ${imageQualityScore}% (${issuesEn.join(', ')})${tiltNote}`
        );

  let detectedSide: 'left' | 'right' | 'unclear' = 'unclear';
  if (handNote !== 'auto') {
    detectedSide = handNote;
  } else if (geometry?.handedness === 'Left') {
    detectedSide = 'left';
  } else if (geometry?.handedness === 'Right') {
    detectedSide = 'right';
  }

  const [heartStats, headStats, lifeStats, fateStats, sunStats, mercuryStats, travelEdgeStats, relationEdgeStats] =
    workerRes.bandStats;

  // असली मिली रेखा के आकार से वर्गीकरण (सीमाएँ खुली तस्वीरों पर परखी गईं)
  const heartLine: PalmSelection['heartLine'] =
    (heartStats.tailFork ?? 0) >= 0.35
      ? 'branched'
      : (heartStats.rise ?? 0) >= 0.53 || heartStats.curvatureRatio >= 0.15
        ? 'curved-up'
        : 'straight-deep';

  const headLine: PalmSelection['headLine'] =
    (headStats.tailStrength ?? 0) < 1.3
      ? 'short-sharp'
      : (headStats.rise ?? 0) <= -0.54
        ? 'sloping'
        : 'straight';

  const lifeLine: PalmSelection['lifeLine'] =
    lifeStats.breakCount >= 2 || lifeStats.continuityScore < 0.8
      ? 'chained'
      : (lifeStats.tailFork ?? 0) >= 0.4
        ? 'forked'
        : 'deep-long';

  // भाग्य रेखा जहाँ जीवन रेखा पर ही चढ़ जाए, वहाँ उसे अलग रेखा नहीं गिनते
  const fatePath = fateStats.path ?? [];
  const lifePath = lifeStats.path ?? [];
  const fateShared =
    fatePath.filter((p) => lifePath.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.012)).length / Math.max(1, fatePath.length);

  const fateLine: PalmSelection['fateLine'] =
    fateShared > 0.4 || fateStats.continuityScore < 0.6
      ? 'subtle'
      : fateStats.continuityScore >= 0.85 && fateStats.breakCount === 0
        ? 'clear-saturn'
        : 'broken-shift';

  // Mount prominence scan (from worker mount circle stats)
  const mountStatsMap = new Map<string, MountCircleStats>(
    workerRes.mountStats.map((m) => [m.id, m.stats])
  );
  const mountMetrics = mountZones.map((m) => ({
    zone: m,
    stats: mountStatsMap.get(m.id) ?? {
      meanLuma: field.meanLuma,
      meanRidge: 20,
      intersectionRatio: 0,
    },
  }));
  const avgMountLuma =
    mountMetrics.reduce((s, item) => s + item.stats.meanLuma, 0) /
    Math.max(1, mountMetrics.length);

  const mounts: HandMountReading[] = mountMetrics.map(({ zone, stats }) => {
    const relLuma = stats.meanLuma - avgMountLuma;
    const prominence: HandMountReading['prominence'] =
      relLuma > 5.5 || (zone.id === 'jupiter' && geometry?.dominantSideFinger === 'index')
        ? 'high'
        : relLuma < -7.5
          ? 'flat'
          : 'balanced';

    const obsMap: Record<
      MountZone['id'],
      Record<HandMountReading['prominence'], { hi: string; en: string }>
    > = {
      jupiter: {
        high: {
          hi: 'तर्जनी मूल पर उभार व स्पष्ट आभा—स्वाभिमान, नैतिक नेतृत्व और शिक्षण/मार्गदर्शन क्षमता।',
          en: 'Elevated glow below index finger—signals self-respect, leadership poise, and moral guidance.',
        },
        balanced: {
          hi: 'संतुलित गुरु पर्वत—व्यावहारिक महत्वाकांक्षा और परिवार-समाज में सम्मान।',
          en: 'Balanced Jupiter zone—steady ambition paired with grounded family/social respect.',
        },
        flat: {
          hi: 'शांत गुरु क्षेत्र—कम अहंकार, सहयोगी कार्यशैली व धैर्यपूर्ण उन्नति।',
          en: 'Quiet Jupiter mount—modest, collaborative temperament thriving without ego.',
        },
      },
      saturn: {
        high: {
          hi: 'मध्यमा के नीचे सक्रिय क्षेत्र—गहन एकाग्रता, अनुशासन व गंभीर कर्मठता।',
          en: 'Marked Saturn zone—deep focus, endurance, and long-horizon responsibility.',
        },
        balanced: {
          hi: 'सम शनि पर्वत—नियमित दिनचर्या और परिश्रम से स्थायी सफलता।',
          en: 'Balanced Saturn mount—consistent discipline turns steady effort into durable gains.',
        },
        flat: {
          hi: 'हल्का शनि पर्वत—लचीला स्वभाव; स्पष्ट समय-सारणी अपनाने से लाभ होगा।',
          en: 'Light Saturn mount—adaptable spirit; structured weekly routines boost execution.',
        },
      },
      sun: {
        high: {
          hi: 'अनामिका के नीचे उज्ज्वल क्षेत्र—कला, अभिव्यक्ति और सामाजिक यश का प्रबल योग।',
          en: 'Bright Sun mount—artistic flair, visibility, and earned recognition.',
        },
        balanced: {
          hi: 'संतुलित सूर्य पर्वत—सृजनात्मक रुचि और शांत आत्मविश्वास।',
          en: 'Balanced Sun mount—healthy self-expression and quiet confidence.',
        },
        flat: {
          hi: 'शांत सूर्य क्षेत्र—पर्दे के पीछे ठोस कार्य में निपुणता।',
          en: 'Subtle Sun mount—prefers tangible behind-the-scenes mastery over spotlight.',
        },
      },
      mercury: {
        high: {
          hi: 'कनिष्ठा के नीचे सक्रिय बुध पर्वत—संवाद, व्यापार, गणना व त्वरित सूझबूझ।',
          en: 'Prominent Mercury mount—articulate speech, commerce instinct, and quick wit.',
        },
        balanced: {
          hi: 'संतुलित बुध पर्वत—व्यावहारिक संवाद और कुशल प्रबंधन।',
          en: 'Balanced Mercury mount—clear communication and reliable organization.',
        },
        flat: {
          hi: 'शांत बुध क्षेत्र—कम बोलकर सटीक कार्य करने की शैली।',
          en: 'Calm Mercury mount—concise speech; writing ideas down clarifies decisions.',
        },
      },
      venus: {
        high: {
          hi: 'अंगूठे के मूल में पुष्ट शुक्र पर्वत—उच्च जीवन-ऊर्जा, कला-प्रेम व स्नेहशीलता।',
          en: 'Full Venus mount—warm vitality, appreciation for beauty, and generous affection.',
        },
        balanced: {
          hi: 'संतुलित शुक्र पर्वत—गृहस्थी में सुख, संयम और सौंदर्यबोध।',
          en: 'Balanced Venus mount—harmonious domestic comfort and steady stamina.',
        },
        flat: {
          hi: 'हल्का शुक्र क्षेत्र—सादा, वैराग्यपूर्ण या मितव्ययी जीवनशैली; नियमित विश्राम आवश्यक।',
          en: 'Restrained Venus mount—minimalist temperament; prioritize rest and nourishing warmth.',
        },
      },
      moon: {
        high: {
          hi: 'हथेली के बाहरी निचले भाग में उभार—कल्पनाशीलता, अंतर्ज्ञान व यात्रा-प्रेम।',
          en: 'Developed Moon mount—vivid imagination, intuition, and love for travel/change.',
        },
        balanced: {
          hi: 'संतुलित चन्द्र पर्वत—भावनात्मक स्थिरता और मधुर कल्पनाशक्ति।',
          en: 'Balanced Moon mount—calm emotional rhythm and practical creativity.',
        },
        flat: {
          hi: 'हल्का चन्द्र क्षेत्र—तथ्यात्मक व यथार्थवादी दृष्टि।',
          en: 'Flat Moon mount—pragmatic, fact-first mindset grounded in tangible reality.',
        },
      },
    };

    const label =
      zone.id === 'jupiter'
        ? { hi: 'गुरु पर्वत', en: 'Mount of Jupiter' }
        : zone.id === 'saturn'
          ? { hi: 'शनि पर्वत', en: 'Mount of Saturn' }
          : zone.id === 'sun'
            ? { hi: 'सूर्य पर्वत', en: 'Mount of Sun' }
            : zone.id === 'mercury'
              ? { hi: 'बुध पर्वत', en: 'Mount of Mercury' }
              : zone.id === 'venus'
                ? { hi: 'शुक्र पर्वत', en: 'Mount of Venus' }
                : { hi: 'चन्द्र पर्वत', en: 'Mount of Moon' };

    return {
      key: zone.id,
      nameHi: label.hi,
      nameEn: label.en,
      prominence,
      observation: pick(
        languageMode,
        obsMap[zone.id][prominence].hi,
        obsMap[zone.id][prominence].en
      ),
    };
  });

  // Secondary Palmistry: Mercury/Health line, Moon Travel edge, Relationship edge, Money Triangle, Phalanges & Thumb
  const mercuryLineStrength = Math.max(40, Math.min(95, Math.round(52 + mercuryStats.meanMag * 0.72)));
  const travelLinesStrength = Math.max(38, Math.min(94, Math.round(48 + travelEdgeStats.meanMag * 0.75)));
  const relationshipLinesStrength = Math.max(
    42,
    Math.min(94, Math.round(50 + relationEdgeStats.meanMag * 0.74))
  );

  const headAvg = headStats.meanMag;
  const moneyTriangleScore = Math.max(
    42,
    Math.min(
      96,
      Math.round(
        (Math.min(100, headAvg * 1.1) +
          Math.min(100, fateStats.meanMag * 1.4) +
          mercuryLineStrength) /
          3
      )
    )
  );
  const moneyTrianglePresent =
    fateLine !== 'subtle' && mercuryLineStrength >= 64 && moneyTriangleScore >= 68;

  // Phalanges summary
  const fingerPhalanges = (geometry?.fingers ?? []).filter((f) => f.phalanges);
  const domCounts = { top: 0, mid: 0, base: 0 };
  for (const f of fingerPhalanges) {
    if (f.phalanges) domCounts[f.phalanges.dominant]++;
  }
  const overallPhalanxMode =
    domCounts.top >= domCounts.mid && domCounts.top >= domCounts.base
      ? 'top'
      : domCounts.mid >= domCounts.base
        ? 'mid'
        : 'base';

  const phalanxSummary =
    fingerPhalanges.length === 0
      ? pick(
          languageMode,
          'पोर अनुपात के लिए पाँचों उंगलियों सहित फ़ोटो लें।',
          'Frame all 5 fingers clearly to measure 3-phalanx proportions.'
        )
      : overallPhalanxMode === 'top'
        ? pick(
            languageMode,
            'ऊपरी पोर (Mental/Sattva Phalanx) प्रधान हैं—गहन विचार, आदर्शवाद व आध्यात्मिक/बौद्धिक रुचि प्रबल।',
            'Top phalanges lead—reflective, idealistic, and drawn to knowledge, strategy, or spiritual insight.'
          )
        : overallPhalanxMode === 'mid'
          ? pick(
              languageMode,
              'मध्य पोर (Practical/Rajas Phalanx) प्रधान हैं—व्यवसाय, प्रबंधन और व्यावहारिक योजना में दक्षता।',
              'Middle phalanges lead—practical executive drive, organization, and steady execution.'
            )
          : pick(
              languageMode,
              'निचले पोर (Material/Tamas Phalanx) पुष्ट हैं—भौतिक सुख, कला-शिल्प व ज़मीनी सहनशक्ति प्रबल।',
              'Base phalanges lead—grounded vitality, craftsmanship, and appreciation for tangible comfort.'
            );

  const thumbSummary = !geometry
    ? pick(
        languageMode,
        'अंगूठे के इच्छाशक्ति व तर्क पोर मापने हेतु पूरा अंगूठा फ़्रेम में रखें।',
        'Include full thumb in frame to measure Will vs. Logic phalanges.'
      )
    : pick(
        languageMode,
        `अंगूठा विन्यास: इच्छाशक्ति ${geometry.thumbWillPct}% बनाम तर्क ${geometry.thumbLogicPct}% · ${
          geometry.thumbSet === 'high'
            ? 'उच्च-स्थापित अंगूठा (सतर्क व संयमित)'
            : geometry.thumbSet === 'low'
              ? 'निम्न-स्थापित विस्तृत अंगूठा (उदार, लचीला व साहसी)'
              : 'मध्य-स्थापित संतुलित अंगूठा (विवेक व संकल्प का मेल)'
        }।`,
        `Thumb profile: Willpower ${geometry.thumbWillPct}% vs Logic ${geometry.thumbLogicPct}% · ${
          geometry.thumbSet === 'high'
            ? 'High-set thumb (cautious, structured)'
            : geometry.thumbSet === 'low'
              ? 'Low-set wide thumb (generous, adaptable, bold)'
              : 'Balanced mid-set thumb (harmony of resolve and reasoning)'
        }.`
      );

  const secondaryInsights: SecondaryPalmistryInsight = {
    mercuryLineStrength,
    travelLinesStrength,
    relationshipLinesStrength,
    moneyTriangle: {
      present: moneyTrianglePresent,
      strength: moneyTriangleScore,
      label: moneyTrianglePresent
        ? pick(languageMode, 'धन-त्रिकोण (Money Triangle) सक्रिय', 'Money Triangle Present')
        : pick(languageMode, 'निर्माणशील धन-त्रिकोण योग', 'Developing Wealth Triangle'),
      detail: moneyTrianglePresent
        ? pick(
            languageMode,
            `मस्तिष्क, भाग्य और बुध रेखा के संगम से स्पष्ट धन-त्रिकोण (${moneyTriangleScore}%) बन रहा है—बचत व निवेश क्षमता का शुभ संकेत।`,
            `Head, Fate, and Mercury lines converge into a clear Money Triangle (${moneyTriangleScore}%), supporting savings retention and wealth discipline.`
          )
        : pick(
            languageMode,
            `धन-त्रिकोण आंशिक (${moneyTriangleScore}%) है—नियमित बजट व बुध-संबंधी कौशल बढ़ाने से संचय योग मजबूत होगा।`,
            `Partial triangle formation (${moneyTriangleScore}%)—automated savings and Mercury-ruled skills strengthen asset retention.`
          ),
    },
    secondaryNotes: [
      {
        title: pick(languageMode, 'बुध / स्वास्थ्य एवं व्यापार रेखा', 'Mercury / Commerce & Health Line'),
        detail: pick(
          languageMode,
          `सक्रियता ${mercuryLineStrength}% — पाचन-नियमितता, व्यापारिक सूझबूझ व स्पष्ट संवाद की क्षमता।`,
          `Clarity ${mercuryLineStrength}% — reflects metabolic rhythm, analytical commerce instinct, and clear speech.`
        ),
      },
      {
        title: pick(languageMode, 'चन्द्र यात्रा रेखाएँ (Travel Edge)', 'Moon-Edge Travel Lines'),
        detail: pick(
          languageMode,
          `संकेत बल ${travelLinesStrength}% — ${
            travelLinesStrength >= 70
              ? 'विदेश/दूरस्थ यात्राओं, नए सांस्कृतिक अनुभवों व परिवर्तन से लाभ।'
              : 'स्थानीय स्थिरता व सुविचारित छोटी यात्राएँ अधिक अनुकूल।'
          }`,
          `Activity ${travelLinesStrength}% — ${
            travelLinesStrength >= 70
              ? 'indicates rewarding long-distance journeys and cross-cultural growth.'
              : 'favors grounded local roots with purposeful short trips.'
          }`
        ),
      },
      {
        title: pick(languageMode, 'कनिष्ठा बाह्य संबंध रेखा (Relationship Edge)', 'Mercury-Edge Bond Lines'),
        detail: pick(
          languageMode,
          `स्पष्टता ${relationshipLinesStrength}% — भावनात्मक निष्ठा, पारिवारिक समन्वय व दीर्घकालिक साझेदारी का सूचक।`,
          `Clarity ${relationshipLinesStrength}% — points to relational warmth, loyalty, and partnership maturity.`
        ),
      },
    ],
    phalanxSummary,
    thumbSummary,
  };

  // Special marks
  const signs: PalmSelection['signs'] = [];
  const specialMarks: HandSpecialMark[] = [];

  const jupiterStats = mountMetrics.find((m) => m.zone.id === 'jupiter')?.stats;
  const sunMountStats = mountMetrics.find((m) => m.zone.id === 'sun')?.stats;
  const moonMountStats = mountMetrics.find((m) => m.zone.id === 'moon')?.stats;

  if (heartLine === 'branched' || (sunMountStats && sunMountStats.intersectionRatio > 0.13)) {
    signs.push('trishul');
    specialMarks.push({
      name: pick(languageMode, 'शाखा / त्रिशूल आभास', 'Branched / Trishul Pattern'),
      location: pick(languageMode, 'हृदय रेखा / सूर्य क्षेत्र', 'Upper Heart / Sun Zone'),
      meaning: pick(
        languageMode,
        'ऊपरी हथेली में बहुमुखी शाखाएँ—ज्ञान, कला और सेवा से त्रिकालिक सम्मान का सूचक।',
        'Upward-branching ridge energy near upper mounts—denotes multifaceted talent and protection.'
      ),
    });
  }
  if (jupiterStats && jupiterStats.intersectionRatio > 0.15 && geometry?.dominantSideFinger === 'index') {
    signs.push('star');
    specialMarks.push({
      name: pick(languageMode, 'उर्ध्व तारा / क्रॉस संयोग', 'Jupiter Intersection Mark'),
      location: pick(languageMode, 'गुरु पर्वत (तर्जनी मूल)', 'Mount of Jupiter'),
      meaning: pick(
        languageMode,
        'गुरु क्षेत्र में सक्रिय रेखा-संयोग—नेतृत्व, मार्गदर्शन व सौभाग्यपूर्ण सहयोग दर्शाता है।',
        'Active ridge convergence beneath index finger—classical indicator of mentorship and honor.'
      ),
    });
  }
  if (moonMountStats && lifeLine === 'forked') {
    signs.push('fish');
    specialMarks.push({
      name: pick(languageMode, 'यात्रा / मत्स्य मुखी शाखा', 'Lower Life Bifurcation'),
      location: pick(languageMode, 'निचली जीवन व चन्द्र सीमा', 'Lower Life / Moon Border'),
      meaning: pick(
        languageMode,
        'निचले भाग में द्विशाखित गति—यात्रा, नए स्थान व आकस्मिक उत्थान से लाभ।',
        'Lower fork toward Moon zone—signals rewarding journeys and resilience during shifts.'
      ),
    });
  }
  if (lifeLine === 'chained') {
    signs.push('island');
    specialMarks.push({
      name: pick(languageMode, 'सूक्ष्म द्वीप / श्रृंखला संकेत', 'Chained / Pocket Texture'),
      location: pick(languageMode, 'जीवन रेखा मध्य खंड', 'Mid Life Line Arc'),
      meaning: pick(
        languageMode,
        'हल्की टूटी या श्रृंखलाबद्ध बनावट—नियमित नींद, जलयोजन और तनाव-प्रबंधन की सलाह देती है।',
        'Delicate segmented ridge pattern—advises steady sleep rhythm and calm stress hygiene.'
      ),
    });
  }
  if (moneyTrianglePresent) {
    signs.push('chakra');
  }

  const lineMappings: PalmSelection = {
    lifeLine,
    headLine,
    heartLine,
    fateLine,
    signs,
  };

  // "साफ़ मिली" की सीमाएँ: असली हथेलियों पर बिना रेखा वाली त्वचा इतना नहीं देती
  const found = (st: CreasePathTraceStats, mag: number, unbroken: number) => st.meanMag >= mag && st.continuityScore >= unbroken;
  const inFrame = (ids: number[]) =>
    Boolean(geometry) && ids.every((i) => { const q = geometry!.landmarks[i]; return q.x > 0.01 && q.x < 0.99 && q.y > 0.01 && q.y < 0.99; });
  const clearParts: PalmPart[] = [];
  if (found(heartStats, 55, 0.9)) clearParts.push('heart');
  if (found(headStats, 50, 0.85)) clearParts.push('head');
  if (found(lifeStats, 52, 0.88)) clearParts.push('life');
  if (fateShared <= 0.4 && found(fateStats, 47, 0.88)) clearParts.push('fate');
  if (found(sunStats, 42, 0.88)) clearParts.push('sun');
  if (inFrame([1, 2, 3, 4])) clearParts.push('thumb');
  if (inFrame([0, 8, 12, 16, 20])) clearParts.push('fingers');

  const thin = (st: CreasePathTraceStats) => (st.path ?? []).filter((_, i) => i % 3 === 0 || i === 47).map((p) => toPhoto!(p));
  const linePaths =
    toPhoto && lifeStats.path
      ? { heart: thin(heartStats), head: thin(headStats), life: thin(lifeStats), fate: thin(fateStats) }
      : undefined;

  const rawScores = {
    life: lifeStats.meanMag * 0.45,
    head: headAvg * 0.45,
    heart: heartStats.meanMag * 0.45,
    fate: fateStats.meanMag * 0.45,
    sun: sunStats.meanMag,
  };

  const { majorLines, hastarekha } = buildLineReadingsFromMappings(
    lineMappings,
    rawScores,
    languageMode
  );

  const kundaliPalm = getRecommendedPalmSelection(kundali);
  const lagnaName = kundali.avakahada.lagnaRashiHi;
  const moonNakshatra = kundali.avakahada.janmaNakshatraHi;
  const matchesCount =
    (kundaliPalm.lifeLine === lifeLine ? 1 : 0) +
    (kundaliPalm.headLine === headLine ? 1 : 0) +
    (kundaliPalm.heartLine === heartLine ? 1 : 0) +
    (kundaliPalm.fateLine === fateLine ? 1 : 0);

  const kundaliCorrelation = pick(
    languageMode,
    `आपकी कुंडली (${lagnaName} लग्न · ${moonNakshatra} नक्षत्र) के साथ 4 प्रमुख रेखाओं में से ${matchesCount} में सीधा सामंजस्य है। ${
      geometry
        ? `हथेली का ${geometry.elementLabelHi} और ${
            geometry.dominantSideFinger === 'index' ? 'तर्जनी (गुरु)' : 'अनामिका (सूर्य)'
          } की प्रधानता आपकी कुंडली के आत्मबल व कर्म-भाव का समर्थन करती है।`
        : 'कुंडली के भाव और हथेली के पर्वत एक-दूसरे के पूरक हैं।'
    }`,
    `Your natal chart (${lagnaName} Lagna · ${moonNakshatra} Nakshatra) aligns directly on ${matchesCount} of 4 major palm lines. ${
      geometry
        ? `Your ${geometry.elementLabelEn} with ${
            geometry.dominantSideFinger === 'index' ? 'Index (Jupiter)' : 'Ring (Sun)'
          } finger emphasis reinforces your chart's core leadership and creative dharma.`
        : 'Your palm mounts mirror your active planetary houses.'
    }`,
    `Aapki Kundali (${lagnaName} Lagna · ${moonNakshatra} Nakshatra) ke saath 4 mein se ${matchesCount} major lines seedhe match hoti hain.`
  );

  const shapeSummary = geometry
    ? pick(
        languageMode,
        `${geometry.elementLabelHi} · हथेली अनुपात ${geometry.palmAspectRatio} · 2D:4D ${geometry.digitRatio2D4D} · अंगूठा विस्तार ${geometry.thumbSpreadDeg}°`,
        `${geometry.elementLabelEn} · Palm Aspect ${geometry.palmAspectRatio} · 2D:4D ${geometry.digitRatio2D4D} · Thumb Spread ${geometry.thumbSpreadDeg}°`
      )
    : pick(
        languageMode,
        'DoG वैली क्रीज़-स्कैन द्वारा हथेली विश्लेषण (फ़ोटो पर उंगलियाँ स्पष्ट न होने से पूर्ण ज्यामिति सीमित)',
        'On-device DoG valley ridge analysis (full fingertips not framed for MediaPipe joint ratios)'
      );

  const headline = isValidHand
    ? pick(
        languageMode,
        geometry
          ? `${geometry.elementLabelHi.split(' (')[0]} · संतुलित हस्तरेखा व पर्वत संश्लेषण`
          : 'ऑफ़लाइन हस्तरेखा एवं पर्वत विश्लेषण',
        geometry
          ? `${geometry.elementLabelEn.split(' (')[0]} · Palmistry & Mount Synthesis`
          : 'Offline Palmistry & Mount Synthesis'
      )
    : pick(
        languageMode,
        'हथेली स्पष्ट रूप से पहचानी नहीं जा सकी — कृपया उजाले में सीधी हथेली की फ़ोटो अपलोड करें',
        'Palm not clearly detected — please upload a well-lit flat open palm photo'
      );

  const overallSummary = isValidHand
    ? pick(languageMode, hastarekha.verdict.lifeStoryHi, hastarekha.verdict.lifeStoryEn)
    : pick(
        languageMode,
        'इस चित्र में स्पष्ट हथेली और उंगलियों की आकृति नहीं मिली। कृपया सादे बैकग्राउंड पर खुली हथेली की सीधी फ़ोटो लें।',
        'No clear open palm silhouette was found in this image. Try capturing an open palm against a plain background in good daylight.'
      );

  const goodHighlights = [
    pick(languageMode, hastarekha.verdict.goodHi, hastarekha.verdict.goodEn),
    geometry
      ? pick(languageMode, geometry.elementTraitHi, geometry.elementTraitEn)
      : pick(
          languageMode,
          'हथेली की प्रमुख रेखाओं में स्वाभाविक संतुलन व कर्म-प्रेरणा दिखती है।',
          'Major palm zones show balanced rhythm and self-directed momentum.'
        ),
  ];

  const watchOuts = [
    pick(languageMode, hastarekha.verdict.badHi, hastarekha.verdict.badEn),
  ];

  const practicalRemedies = [
    pick(languageMode, hastarekha.verdict.laymanRemedyHi, hastarekha.verdict.laymanRemedyEn),
  ];

  return {
    isValidHand,
    imageQualityScore,
    qualityScore: imageQualityScore,
    preScanGate,
    multiFrameCount: 1,
    qualityNote,
    detectedSide,
    tiltCorrectedDeg,
    handShapeSummary: shapeSummary,
    headline,
    overallSummary,
    majorLines,
    mounts,
    specialMarks,
    secondaryInsights,
    goodHighlights,
    watchOuts,
    practicalRemedies,
    kundaliCorrelation,
    lineMappings,
    linePaths,
    samples: geometry
      ? [
          {
            id: photo,
            quality: imageQualityScore,
            clear: clearParts,
            close: palmPx >= 150 && imageQualityScore >= 60,
            mappings: { lifeLine, headLine, heartLine, fateLine },
            signs,
            strengths: Object.fromEntries(majorLines.map((l) => [l.key, l.strength])),
          },
        ]
      : undefined,
    disclaimer: pick(
      languageMode,
      'यह विश्लेषण 100% आपके डिवाइस पर ऑफ़लाइन चलता है (MediaPipe + DoG वैली स्कैनर)। हस्तरेखा आत्म-चिंतन व मार्गदर्शन का साधन है, चिकित्सा या अंतिम भविष्यवाणी नहीं।',
      'Runs 100% offline on your device (MediaPipe + DoG valley scanner). Palmistry is a reflective traditional art, not medical or deterministic advice.'
    ),
  };
}

/**
 * Instant 1-tap calibration recalculator when the user confirms or adjusts
 * any detected line (Life, Head, Heart, Fate) directly on the result.
 */
function recalculateAnalysisWithCalibrationCore(
  prev: HandPhotoAnalysisResponse,
  nextMappings: PalmSelection,
  languageMode: AppLanguageMode
): HandPhotoAnalysisResponse {
  const prevMap = new Map(prev.majorLines.map((l) => [l.key, l.strength]));
  const rawScores = {
    life: Math.max(24, ((prevMap.get('life') ?? 78) - 55) * 1.1),
    head: Math.max(24, ((prevMap.get('head') ?? 78) - 55) * 1.1),
    heart: Math.max(24, ((prevMap.get('heart') ?? 78) - 55) * 1.1),
    fate: Math.max(22, ((prevMap.get('fate') ?? 74) - 55) * 1.1),
    sun: Math.max(22, ((prevMap.get('sun') ?? 70) - 58) * 1.2),
  };

  const { majorLines, hastarekha } = buildLineReadingsFromMappings(
    nextMappings,
    rawScores,
    languageMode
  );

  return {
    ...prev,
    calibratedByUser: true,
    lineMappings: nextMappings,
    majorLines,
    overallSummary: pick(languageMode, hastarekha.verdict.lifeStoryHi, hastarekha.verdict.lifeStoryEn),
    goodHighlights: [
      pick(languageMode, hastarekha.verdict.goodHi, hastarekha.verdict.goodEn),
      ...prev.goodHighlights.slice(1),
    ],
    watchOuts: [pick(languageMode, hastarekha.verdict.badHi, hastarekha.verdict.badEn)],
    practicalRemedies: [
      pick(languageMode, hastarekha.verdict.laymanRemedyHi, hastarekha.verdict.laymanRemedyEn),
    ],
  };
}

/**
 * Compares Left Hand (Innate / Janma potential) vs Right Hand (Karma / active effort)
 * completely offline.
 */
export function compareHandsOffline(
  left: HandPhotoAnalysisResponse,
  right: HandPhotoAnalysisResponse,
  languageMode: AppLanguageMode
): DualHandComparisonResult {
  const rightMap = new Map(right.majorLines.map((l) => [l.key, l]));
  const lineDeltas = left.majorLines.map((lLine) => {
    const rLine = rightMap.get(lLine.key);
    const leftPct = lLine.strength;
    const rightPct = rLine?.strength ?? leftPct;
    const delta = rightPct - leftPct;
    const note =
      delta >= 5
        ? pick(
            languageMode,
            'कर्म व प्रयास से इस क्षेत्र में उल्लेखनीय सुदृढ़ता आई है।',
            'Active Karma and discipline have noticeably strengthened this line over birth potential.'
          )
        : delta <= -5
          ? pick(
              languageMode,
              'जन्मजात क्षमता उच्च है—सचेत अभ्यास से इसे पुनः उभारा जा सकता है।',
              'Innate reserve is higher than current expression—mindful routine unlocks this potential.'
            )
          : pick(
              languageMode,
              'जन्मजात स्वभाव और वर्तमान कर्म में संतुलित निरंतरता है।',
              'Strong continuity between innate tendencies and current life direction.'
            );

    return {
      key: lLine.key,
      label: pick(languageMode, lLine.nameHi, lLine.nameEn),
      leftPct,
      rightPct,
      delta,
      note,
    };
  });

  const avgDelta =
    lineDeltas.reduce((acc, item) => acc + item.delta, 0) / Math.max(1, lineDeltas.length);
  const strongestGain = [...lineDeltas].sort((a, b) => b.delta - a.delta)[0];

  const headline =
    avgDelta >= 3
      ? pick(
          languageMode,
          'कर्म-प्रधान उत्थान: दायाँ हाथ जन्मजात संभावनाओं से अधिक सशक्त है',
          'Karma Elevation: Active Right Hand Exceeds Innate Potential'
        )
      : avgDelta <= -3
        ? pick(
            languageMode,
            'अंतर्निहित क्षमता जागरण: बायाँ हाथ गहन गुप्त सामर्थ्य दर्शाता है',
            'Latent Reserve: Left Hand Shows Untapped Natural Gifts'
          )
        : pick(
            languageMode,
            'संतुलित जन्म-कर्म समन्वय: दोनों हाथों में अद्भुत समरसता',
            'Balanced Alignment: Innate Nature & Active Karma Move in Harmony'
          );

  const summary = pick(
    languageMode,
    `बाएँ (जन्मजात) और दाएँ (कर्मशील) हाथ की तुलना में औसत परिवर्तन ${avgDelta >= 0 ? '+' : ''}${Math.round(avgDelta)}% है। सबसे सकारात्मक प्रगति "${strongestGain.label}" (${strongestGain.delta >= 0 ? '+' : ''}${strongestGain.delta}%) में दिखती है।`,
    `Comparing Left (innate) vs Right (karma) hands shows a ${avgDelta >= 0 ? '+' : ''}${Math.round(avgDelta)}% average shift, with strongest growth in ${strongestGain.label} (${strongestGain.delta >= 0 ? '+' : ''}${strongestGain.delta}%).`
  );

  const karmaHighlights = [
    left.secondaryInsights.moneyTriangle.present || right.secondaryInsights.moneyTriangle.present
      ? pick(
          languageMode,
          `धन-त्रिकोण स्थिति: बायाँ ${left.secondaryInsights.moneyTriangle.strength}% → दायाँ ${right.secondaryInsights.moneyTriangle.strength}%`,
          `Money Triangle progression: Left ${left.secondaryInsights.moneyTriangle.strength}% → Right ${right.secondaryInsights.moneyTriangle.strength}%`
        )
      : pick(
          languageMode,
          'दोनों हाथों में कर्म-अनुशासन से वित्तीय स्थिरता निरंतर विकसित हो रही है।',
          'Financial stability develops steadily across both palms through disciplined effort.'
        ),
    pick(
      languageMode,
      `यात्रा व बाह्य संपर्क ऊर्जा: बायाँ ${left.secondaryInsights.travelLinesStrength}% · दायाँ ${right.secondaryInsights.travelLinesStrength}%`,
      `Travel & horizon expansion: Left ${left.secondaryInsights.travelLinesStrength}% · Right ${right.secondaryInsights.travelLinesStrength}%`
    ),
  ];

  return {
    headline,
    summary,
    elementShift: `${left.handShapeSummary.split(' · ')[0]} → ${right.handShapeSummary.split(' · ')[0]}`,
    lineDeltas,
    karmaHighlights,
  };
}

export interface CompressedImagePayload {
  mimeType: 'image/jpeg';
  base64Data: string;
  dataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
}

export function compressHandImage(
  fileOrBlob: Blob,
  maxDim = 1024,
  quality = 0.82
): Promise<CompressedImagePayload> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const largest = Math.max(img.naturalWidth, img.naturalHeight, 1);
        const scale = largest > maxDim ? maxDim / largest : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, w, h);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Data = dataUrl.split(',')[1] ?? '';

        const thumbMax = 200;
        const tScale = largest > thumbMax ? thumbMax / largest : 1;
        const tw = Math.max(1, Math.round(img.naturalWidth * tScale));
        const th = Math.max(1, Math.round(img.naturalHeight * tScale));
        const tCanvas = document.createElement('canvas');
        tCanvas.width = tw;
        tCanvas.height = th;
        const tCtx = tCanvas.getContext('2d');
        let thumbnailDataUrl = '';
        if (tCtx) {
          tCtx.drawImage(img, 0, 0, tw, th);
          thumbnailDataUrl = tCanvas.toDataURL('image/jpeg', 0.62);
        }

        URL.revokeObjectURL(objectUrl);
        resolve({
          mimeType: 'image/jpeg',
          base64Data,
          dataUrl,
          thumbnailDataUrl,
          width: w,
          height: h,
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Could not decode selected image. Please upload a valid JPG, PNG, or WebP hand photo.'
        )
      );
    };
    img.src = objectUrl;
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

const HISTORY_STORAGE_KEY = 'astropi_hand_photo_readings_v1';
const MAX_HISTORY_ITEMS = 8;
const MEMORY_HAND_THUMBS = new Map<string, string>();

function readAllHandPhotoReadings(): SavedHandPhotoReading[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    let migrated = false;
    const list = (parsed as SavedHandPhotoReading[]).map((item) => {
      const artifactKey = item.artifactKey ?? item.id;
      if (item.thumbnailDataUrl) {
        MEMORY_HAND_THUMBS.set(artifactKey, item.thumbnailDataUrl);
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
        thumbnailDataUrl: MEMORY_HAND_THUMBS.get(artifactKey) ?? '',
      };
    });
    if (migrated) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // ignore migration error
      }
    }
    return list;
  } catch {
    return [];
  }
}

function writeAllHandPhotoReadings(next: SavedHandPhotoReading[]): void {
  const compact = next.map((item) => {
    const artifactKey = item.artifactKey ?? item.id;
    if (item.thumbnailDataUrl) {
      MEMORY_HAND_THUMBS.set(artifactKey, item.thumbnailDataUrl);
      void saveScanArtifactIdb({
        id: artifactKey,
        thumbnailDataUrl: item.thumbnailDataUrl,
        updatedAt: item.createdAt || new Date().toISOString(),
      });
    }
    return { ...item, artifactKey, thumbnailDataUrl: '' };
  });
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // जगह कम हो तो सिर्फ़ फ़ोटो की छोटी तस्वीर हटाएँ, नतीजा बचा रहे
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore quota failures silently
    }
  }
  announceScansChanged();
}

export function loadHandPhotoReadings(profileId: string = readActiveProfileId()): SavedHandPhotoReading[] {
  return ownedBy(readAllHandPhotoReadings(), profileId);
}

export async function hydrateHandReadingThumbnails(
  profileId: string = readActiveProfileId()
): Promise<SavedHandPhotoReading[]> {
  const items = loadHandPhotoReadings(profileId);
  await Promise.all(
    items.map(async (item) => {
      const key = item.artifactKey ?? item.id;
      if (!MEMORY_HAND_THUMBS.get(key)) {
        const artifact = await loadScanArtifactIdb(key);
        if (artifact?.thumbnailDataUrl) {
          MEMORY_HAND_THUMBS.set(key, artifact.thumbnailDataUrl);
        }
      }
    })
  );
  return items.map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_HAND_THUMBS.get(key) || '',
    };
  });
}

export const MAX_PALM_PHOTOS = 10;

/**
 * एक ही हाथ की कई फ़ोटो से एक नतीजा: हर रेखा उन्हीं फ़ोटो से जिनमें वह साफ़ दिखी, साफ़ फ़ोटो का वोट भारी।
 * सबसे साफ़ तीन फ़ोटो देखी जाती हैं और वही बताया जाता है जो उन सब में हो। एक फ़ोटो की छाया या मोड़ नतीजा नहीं बदल पाता।
 */
export function palmConsensus(samples: PalmSample[]) {
  const weight = (s: PalmSample) => Math.max(1, s.quality - 30);
  const best = [...samples].sort((a, b) => b.quality - a.quality).slice(0, 3);
  const seen = (part: PalmPart) => {
    const ok = samples.filter((s) => s.clear.includes(part)).sort((a, b) => b.quality - a.quality).slice(0, 3);
    return ok.length > 0 ? ok : best;
  };
  const vote = <K extends keyof PalmSample['mappings']>(key: K, part: PalmPart): PalmSample['mappings'][K] => {
    const tally = new Map<PalmSample['mappings'][K], number>();
    for (const s of seen(part)) tally.set(s.mappings[key], (tally.get(s.mappings[key]) ?? 0) + weight(s));
    return [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0];
  };
  const mappings = {
    lifeLine: vote('lifeLine', 'life'),
    headLine: vote('headLine', 'head'),
    heartLine: vote('heartLine', 'heart'),
    fateLine: vote('fateLine', 'fate'),
  };
  const signs = [...new Set(best.flatMap((s) => s.signs))].filter((x) => best.every((s) => s.signs.includes(x)));
  /** इन रेखाओं पर फ़ोटो आपस में नहीं मिलीं */
  const disputed = (['heart', 'head', 'life', 'fate'] as const).filter((part) => new Set(seen(part).map((s) => s.mappings[`${part}Line`])).size > 1);
  return { mappings, signs, weight, seen, disputed };
}

export function mergePalmPhotos(all: HandPhotoAnalysisResponse[], languageMode: AppLanguageMode): HandPhotoAnalysisResponse {
  const samples = keepUseful(uniqueSamples(all.flatMap((a) => a.samples ?? []), 40, (x) => x.clear), (list) => {
    const { mappings, signs } = palmConsensus(list);
    return JSON.stringify([palmProgress(list), mappings, [...signs].sort()]);
  }).slice(0, MAX_PALM_PHOTOS);
  const list = stillHeld(all, samples);
  if (samples.length < 2) return { ...list[0], samples };
  const { mappings, signs, weight, seen, disputed } = palmConsensus(samples);
  // दिखाने के लिए वह फ़ोटो जो मिले-जुले नतीजे के सबसे पास हो
  const same = (a: HandPhotoAnalysisResponse) => (Object.keys(mappings) as (keyof typeof mappings)[]).filter((k) => a.lineMappings[k] === mappings[k]).length;
  const base = [...list].sort((a, b) => same(b) - same(a) || b.imageQualityScore - a.imageQualityScore)[0];
  const merged = recalculateAnalysisWithCalibrationCore(base, { ...mappings, signs }, languageMode);
  const note = pick(languageMode, `${samples.length} फ़ोटो मिलाकर`, `${samples.length} photos combined`);
  return {
    ...merged,
    qualityScore: merged.imageQualityScore,
    multiFrameCount: samples.length,
    calibratedByUser: base.calibratedByUser,
    samples,
    qualityNote: `${note} · ${base.qualityNote.replace(/^\d+ (फ़ोटो मिलाकर|photos combined) · /, '')}`,
    majorLines: merged.majorLines.map((l) => {
      const from = seen(l.key as PalmPart);
      const w = from.reduce((t, s) => t + weight(s), 0);
      const unsure = (disputed as string[]).includes(l.key);
      return {
        ...l, disputed: unsure,
        ...(unsure ? { interpretation: pick(languageMode, 'इस रेखा पर आपकी फ़ोटो आपस में नहीं मिलीं, इसलिए इसका नतीजा नहीं दिया। एक और साफ़ फ़ोटो दें।', 'Your photos do not agree on this line, so no result is given. Add one more clear photo.') } : {}),
        strength: Math.round(from.reduce((t, s) => t + (s.strengths[l.key] ?? l.strength) * weight(s), 0) / w) };
    }),
    plain: undefined,
  };
}

/**
 * Multi-Frame Averaging: blends 2+ palm frame analyses into stabilized line strength & quality metrics.
 */
export function averagePalmPhotoAnalyses(
  frames: HandPhotoAnalysisResponse[]
): HandPhotoAnalysisResponse {
  if (frames.length === 0) {
    throw new Error('Cannot average empty palm frames');
  }
  if (frames.length === 1) {
    return frames[0];
  }
  const sorted = [...frames].sort((a, b) => b.imageQualityScore - a.imageQualityScore);
  const best = sorted[0];
  const avg = (vals: number[]) =>
    Math.round(vals.reduce((s, v) => s + v, 0) / Math.max(1, vals.length));

  const avgQuality = avg(frames.map((f) => f.imageQualityScore));
  const majorLines = best.majorLines.map((line) => {
    const vals = frames
      .map((f) => f.majorLines?.find((l) => l.key === line.key)?.strength)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    return {
      ...line,
      strength: vals.length > 0 ? avg(vals) : line.strength,
    };
  });

  const secondaryInsights: SecondaryPalmistryInsight = best.secondaryInsights
    ? {
        ...best.secondaryInsights,
        mercuryLineStrength: avg(
          frames.map((f) => f.secondaryInsights?.mercuryLineStrength ?? best.secondaryInsights.mercuryLineStrength)
        ),
        travelLinesStrength: avg(
          frames.map((f) => f.secondaryInsights?.travelLinesStrength ?? best.secondaryInsights.travelLinesStrength)
        ),
        relationshipLinesStrength: avg(
          frames.map((f) => f.secondaryInsights?.relationshipLinesStrength ?? best.secondaryInsights.relationshipLinesStrength)
        ),
        moneyTriangle: {
          ...best.secondaryInsights.moneyTriangle,
          strength: avg(
            frames.map((f) => f.secondaryInsights?.moneyTriangle?.strength ?? best.secondaryInsights.moneyTriangle.strength)
          ),
        },
      }
    : best.secondaryInsights;

  const averaged: HandPhotoAnalysisResponse = {
    ...best,
    imageQualityScore: avgQuality,
    qualityScore: avgQuality,
    multiFrameCount: frames.length,
    majorLines,
    secondaryInsights,
  };
  return withPlain(attachHandPlain, averaged);
}

/** यह स्कैन किस हाथ का है; पुराने स्कैन जिनमें पता न चला हो, दायाँ माने जाते हैं */
export const palmSideOf = (r: SavedHandPhotoReading): 'left' | 'right' =>
  (r.handNote !== 'auto' ? r.handNote : r.analysis?.detectedSide) === 'left' ? 'left' : 'right';

/** इस व्यक्ति के हर हाथ का सबसे नया स्कैन, पूरा हो या अधूरा */
export function savedPalms(profileId: string = readActiveProfileId()): { left?: SavedHandPhotoReading; right?: SavedHandPhotoReading } {
  const ok = loadHandPhotoReadings(profileId).filter((r) => r.analysis?.isValidHand);
  return { left: ok.find((r) => palmSideOf(r) === 'left'), right: ok.find((r) => palmSideOf(r) === 'right') };
}

export function saveHandPhotoReading(entry: SavedHandPhotoReading): SavedHandPhotoReading[] {
  const profileId = entry.profileId ?? readActiveProfileId();
  const artifactKey = entry.artifactKey ?? entry.id;
  if (entry.thumbnailDataUrl) {
    MEMORY_HAND_THUMBS.set(artifactKey, entry.thumbnailDataUrl);
    void saveScanArtifactIdb({
      id: artifactKey,
      thumbnailDataUrl: entry.thumbnailDataUrl,
      updatedAt: entry.createdAt || new Date().toISOString(),
    });
  }
  const next = addOwned(
    readAllHandPhotoReadings(),
    { ...entry, profileId, artifactKey, thumbnailDataUrl: '' },
    MAX_HISTORY_ITEMS
  );
  writeAllHandPhotoReadings(next);
  return ownedBy(next, profileId).map((item) => {
    const key = item.artifactKey ?? item.id;
    return {
      ...item,
      thumbnailDataUrl: item.thumbnailDataUrl || MEMORY_HAND_THUMBS.get(key) || '',
    };
  });
}

export function deleteHandPhotoReading(id: string, profileId: string = readActiveProfileId()): SavedHandPhotoReading[] {
  const existing = readAllHandPhotoReadings();
  const target = existing.find((item) => item.id === id);
  const artifactKey = target?.artifactKey ?? id;
  MEMORY_HAND_THUMBS.delete(artifactKey);
  void deleteScanArtifactIdb(artifactKey);
  const next = existing.filter((item) => item.id !== id);
  writeAllHandPhotoReadings(next);
  return ownedBy(next, profileId);
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function analyzeHandPhotoOffline(
  ...args: Parameters<typeof analyzeHandPhotoOfflineCore>
): ReturnType<typeof analyzeHandPhotoOfflineCore> {
  return withPlain(attachHandPlain, analyzeHandPhotoOfflineCore(...args));
}

export async function analyzeHandPhotoOfflineAsync(
  ...args: Parameters<typeof analyzeHandPhotoOfflineAsyncCore>
): ReturnType<typeof analyzeHandPhotoOfflineAsyncCore> {
  return withPlain(attachHandPlain, await analyzeHandPhotoOfflineAsyncCore(...args));
}

export function recalculateAnalysisWithCalibration(
  ...args: Parameters<typeof recalculateAnalysisWithCalibrationCore>
): ReturnType<typeof recalculateAnalysisWithCalibrationCore> {
  return withPlain(attachHandPlain, recalculateAnalysisWithCalibrationCore(...args));
}
