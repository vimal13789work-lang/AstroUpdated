/**
 * Dedicated Off-Main-Thread Computer Vision Web Worker
 * Runs heavy DoG ridge extraction, polyline crease tracing, Gabor enhancement,
 * and Poincaré singularity detection without blocking UI interactions.
 */

import {
  buildPalmRidgeFieldFromRgba,
  computeThumbPixelMetricsFromRgba,
  sampleMountCircleStats,
  tracePalmarCreasePath,
  type NormalizedPt,
} from '../lib/cvCalibration';

type WorkerRequest =
  | {
      type: 'palm-ridge';
      id: number;
      rgbaBuffer: ArrayBuffer;
      w: number;
      h: number;
      seedCoordsNorm: NormalizedPt[];
      bands: Array<[NormalizedPt, NormalizedPt, NormalizedPt]>;
      mounts: Array<{ id: string; x: number; y: number }>;
    }
  | {
      type: 'thumb-pixel';
      id: number;
      rgbaBuffer: ArrayBuffer;
      w: number;
      h: number;
      detectedSource: 'photo' | 'ink-print';
      thumbSide: 'auto' | 'left' | 'right';
    };

self.onmessage = (evt: MessageEvent<WorkerRequest>) => {
  const msg = evt.data;
  try {
    if (msg.type === 'palm-ridge') {
      const rgba = new Uint8ClampedArray(msg.rgbaBuffer);
      const field = buildPalmRidgeFieldFromRgba(rgba, msg.w, msg.h, msg.seedCoordsNorm);
      const bandStats = msg.bands.map(([p0, p1, p2]) => tracePalmarCreasePath(field, p0, p1, p2));
      const mountStats = msg.mounts.map((m) => ({
        id: m.id,
        stats: sampleMountCircleStats(field, m.x, m.y),
      }));

      self.postMessage({
        type: 'palm-ridge-done',
        id: msg.id,
        ok: true,
        summary: {
          meanLuma: field.meanLuma,
          contrastStd: field.contrastStd,
          sharpness: field.sharpness,
          skinRatio: field.skinRatio,
        },
        bandStats,
        mountStats,
      });
    } else if (msg.type === 'thumb-pixel') {
      const rgba = new Uint8ClampedArray(msg.rgbaBuffer);
      const metrics = computeThumbPixelMetricsFromRgba(
        rgba,
        msg.w,
        msg.h,
        msg.detectedSource,
        msg.thumbSide
      );
      const gaborCopy = metrics.gaborField.buffer.slice(0);
      self.postMessage(
        {
          type: 'thumb-pixel-done',
          id: msg.id,
          ok: true,
          metrics: {
            meanLuma: metrics.meanLuma,
            ridgeContrastAvg: metrics.ridgeContrastAvg,
            orientationGrid: metrics.orientationGrid,
            singularPoints: metrics.singularPoints,
            coreDeltaRidgeCount: metrics.coreDeltaRidgeCount,
            concentricIdx: metrics.concentricIdx,
            spireIdx: metrics.spireIdx,
            leftSlopeScore: metrics.leftSlopeScore,
            rightSlopeScore: metrics.rightSlopeScore,
            inferredSide: metrics.inferredSide,
            yavaInfo: metrics.yavaInfo,
            structure: metrics.structure,
          },
          gaborBuffer: gaborCopy,
        },
        { transfer: [gaborCopy] }
      );
    }
  } catch (err) {
    self.postMessage({
      type: `${msg.type}-done`,
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'CV worker error',
    });
  }
};
