/**
 * Browser-Safe Web Worker Client for Computer Vision Engines
 * Automatically falls back to synchronous main-thread execution if Worker is unavailable.
 */

import {
  buildPalmRidgeFieldFromRgba,
  computeThumbPixelMetricsFromRgba,
  sampleMountCircleStats,
  tracePalmarCreasePath,
  type CreasePathTraceStats,
  type MountCircleStats,
  type NormalizedPt,
  type PureThumbPixelMetrics,
} from './cvCalibration';

export interface PalmWorkerResult {
  summary: {
    meanLuma: number;
    contrastStd: number;
    sharpness: number;
    skinRatio: number;
  };
  bandStats: CreasePathTraceStats[];
  mountStats: Array<{ id: string; stats: MountCircleStats }>;
}

let cvWorker: Worker | null = null;
let cvWorkerBroken = false;
let nextReqId = 1;
const pending = new Map<
  number,
  { resolve: (val: unknown) => void; reject: (err: unknown) => void }
>();

function getCvWorker(): Worker | null {
  if (cvWorkerBroken || typeof Worker === 'undefined') return null;
  if (cvWorker) return cvWorker;
  try {
    cvWorker = new Worker(new URL('../workers/cvAnalysis.worker.ts', import.meta.url), {
      type: 'module',
    });
    cvWorker.onmessage = (evt: MessageEvent<{ id: number; ok: boolean; error?: string }>) => {
      const entry = pending.get(evt.data.id);
      if (!entry) return;
      pending.delete(evt.data.id);
      if (evt.data.ok) entry.resolve(evt.data);
      else entry.reject(new Error(evt.data.error || 'CV worker failed'));
    };
    cvWorker.onerror = () => {
      cvWorkerBroken = true;
      for (const entry of pending.values()) {
        entry.reject(new Error('CV worker crashed'));
      }
      pending.clear();
      cvWorker = null;
    };
    return cvWorker;
  } catch {
    cvWorkerBroken = true;
    return null;
  }
}

export async function runPalmRidgeAnalysisInWorker(params: {
  rgba: Uint8ClampedArray;
  w: number;
  h: number;
  seedCoordsNorm: NormalizedPt[];
  bands: Array<[NormalizedPt, NormalizedPt, NormalizedPt]>;
  mounts: Array<{ id: string; x: number; y: number }>;
}): Promise<PalmWorkerResult> {
  const { rgba, w, h, seedCoordsNorm, bands, mounts } = params;
  const worker = getCvWorker();

  if (worker) {
    try {
      const id = nextReqId++;
      const bufferCopy = rgba.buffer.slice(0);
      const res = await new Promise<{
        summary: PalmWorkerResult['summary'];
        bandStats: CreasePathTraceStats[];
        mountStats: PalmWorkerResult['mountStats'];
      }>((resolve, reject) => {
        pending.set(id, { resolve: resolve as (val: unknown) => void, reject });
        worker.postMessage(
          {
            type: 'palm-ridge',
            id,
            rgbaBuffer: bufferCopy,
            w,
            h,
            seedCoordsNorm,
            bands,
            mounts,
          },
          [bufferCopy]
        );
      });
      return {
        summary: res.summary,
        bandStats: res.bandStats,
        mountStats: res.mountStats,
      };
    } catch {
      // Fallback cleanly to synchronous main-thread compute
    }
  }

  const field = buildPalmRidgeFieldFromRgba(rgba, w, h, seedCoordsNorm);
  return {
    summary: {
      meanLuma: field.meanLuma,
      contrastStd: field.contrastStd,
      sharpness: field.sharpness,
      skinRatio: field.skinRatio,
    },
    bandStats: bands.map(([p0, p1, p2]) => tracePalmarCreasePath(field, p0, p1, p2)),
    mountStats: mounts.map((m) => ({
      id: m.id,
      stats: sampleMountCircleStats(field, m.x, m.y),
    })),
  };
}

export async function runThumbPixelAnalysisInWorker(params: {
  rgba: Uint8ClampedArray;
  w: number;
  h: number;
  detectedSource: 'photo' | 'ink-print';
  thumbSide: 'auto' | 'left' | 'right';
}): Promise<Omit<PureThumbPixelMetrics, 'gx' | 'gy'>> {
  const { rgba, w, h, detectedSource, thumbSide } = params;
  const worker = getCvWorker();

  if (worker) {
    try {
      const id = nextReqId++;
      const bufferCopy = rgba.buffer.slice(0);
      const res = await new Promise<{
        metrics: Omit<PureThumbPixelMetrics, 'gx' | 'gy' | 'gaborField'>;
        gaborBuffer: ArrayBuffer;
      }>((resolve, reject) => {
        pending.set(id, { resolve: resolve as (val: unknown) => void, reject });
        worker.postMessage(
          {
            type: 'thumb-pixel',
            id,
            rgbaBuffer: bufferCopy,
            w,
            h,
            detectedSource,
            thumbSide,
          },
          [bufferCopy]
        );
      });
      return {
        ...res.metrics,
        gaborField: new Float32Array(res.gaborBuffer),
      };
    } catch {
      // Fallback to synchronous compute
    }
  }

  const syncMetrics = computeThumbPixelMetricsFromRgba(rgba, w, h, detectedSource, thumbSide);
  return {
    meanLuma: syncMetrics.meanLuma,
    ridgeContrastAvg: syncMetrics.ridgeContrastAvg,
    gaborField: syncMetrics.gaborField,
    orientationGrid: syncMetrics.orientationGrid,
    singularPoints: syncMetrics.singularPoints,
    coreDeltaRidgeCount: syncMetrics.coreDeltaRidgeCount,
    concentricIdx: syncMetrics.concentricIdx,
    spireIdx: syncMetrics.spireIdx,
    leftSlopeScore: syncMetrics.leftSlopeScore,
    rightSlopeScore: syncMetrics.rightSlopeScore,
    inferredSide: syncMetrics.inferredSide,
    yavaInfo: syncMetrics.yavaInfo,
    structure: syncMetrics.structure,
  };
}
