import type { CityLocation } from '../data/indianCities';
import {
  getCustomAyanamsaOffsetDeg,
  getPanchangRuleset,
  getSelectedAyanamsaSystem,
  getSelectedNodeMode,
  getTopocentricMoonEnabled,
} from './jyotishCore';
import { getSelectedAstroEngineTier } from './swissEphManager';
import { PanchangData, calculateVedicPanchang } from './vedicPanchang';
import { PlanetKey, getSinglePlanetSiderealLonAtTimestamp } from './vedicKundali';
import type {
  EphemerisWorkerRequest,
  EphemerisWorkerResponse,
  WorkerEngineConfig,
} from '../workers/ephemerisBatch.worker';

export interface EphemerisWorkerCallOptions {
  signal?: AbortSignal;
  /** Latest-wins channel key: a new job on the same channel cancels superseded jobs */
  channelKey?: string;
}

type PendingJob = {
  id: number;
  channelKey?: string;
  resolve: (value: EphemerisWorkerResponse) => void;
  reject: (reason?: unknown) => void;
};

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingJobs = new Map<number, PendingJob>();
const latestChannelJobId = new Map<string, number>();

function createAbortError(message = 'Ephemeris request cancelled'): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

function getCurrentEngineConfig(): WorkerEngineConfig {
  return {
    tier: getSelectedAstroEngineTier(),
    ayanamsa: getSelectedAyanamsaSystem(),
    customAyanamsaOffsetDeg: getCustomAyanamsaOffsetDeg(),
    nodeMode: getSelectedNodeMode(),
    topocentricMoon: getTopocentricMoonEnabled(),
    panchangRuleset: getPanchangRuleset(),
  };
}

function getEphemerisWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    try {
      workerInstance = new Worker(
        new URL('../workers/ephemerisBatch.worker.ts', import.meta.url),
        { type: 'module' }
      );
      workerInstance.onmessage = (event: MessageEvent<EphemerisWorkerResponse>) => {
        const res = event.data;
        const job = pendingJobs.get(res.id);
        if (!job) return;
        pendingJobs.delete(res.id);
        if (job.channelKey && latestChannelJobId.get(job.channelKey) === job.id) {
          latestChannelJobId.delete(job.channelKey);
        }
        if (res.ok) {
          job.resolve(res);
        } else if (res.cancelled) {
          job.reject(createAbortError(res.error));
        } else {
          job.reject(new Error(res.error));
        }
      };
      workerInstance.onerror = (err) => {
        pendingJobs.forEach((job) => job.reject(err));
        pendingJobs.clear();
        latestChannelJobId.clear();
        workerInstance?.terminate();
        workerInstance = null;
      };
    } catch {
      workerInstance = null;
      return null;
    }
  }
  return workerInstance;
}

export function cancelEphemerisChannel(channelKey: string): void {
  const prevId = latestChannelJobId.get(channelKey);
  if (prevId === undefined) return;
  latestChannelJobId.delete(channelKey);
  const job = pendingJobs.get(prevId);
  if (job) {
    pendingJobs.delete(prevId);
    job.reject(createAbortError(`Superseded channel: ${channelKey}`));
  }
  if (workerInstance) {
    try {
      workerInstance.postMessage({
        id: nextRequestId++,
        type: 'cancel',
        targetId: prevId,
        channelKey,
      } satisfies EphemerisWorkerRequest);
    } catch {
      // ignore
    }
  }
}

export async function runPanchangBatchOffThread(
  dates: Date[],
  city: CityLocation,
  options?: EphemerisWorkerCallOptions
): Promise<PanchangData[]> {
  if (options?.signal?.aborted) {
    throw createAbortError();
  }
  const timestampsMs = dates.map((d) => d.getTime());
  const worker = getEphemerisWorker();
  if (!worker) {
    return timestampsMs.map((ts) => calculateVedicPanchang(new Date(ts), city));
  }

  if (options?.channelKey) {
    cancelEphemerisChannel(options.channelKey);
  }

  const id = nextRequestId++;
  if (options?.channelKey) {
    latestChannelJobId.set(options.channelKey, id);
  }

  try {
    const response = await new Promise<EphemerisWorkerResponse>((resolve, reject) => {
      const onAbort = () => {
        pendingJobs.delete(id);
        if (options?.channelKey && latestChannelJobId.get(options.channelKey) === id) {
          latestChannelJobId.delete(options.channelKey);
        }
        try {
          worker.postMessage({
            id: nextRequestId++,
            type: 'cancel',
            targetId: id,
            channelKey: options?.channelKey,
          } satisfies EphemerisWorkerRequest);
        } catch {
          // ignore
        }
        reject(createAbortError());
      };

      if (options?.signal) {
        options.signal.addEventListener('abort', onAbort, { once: true });
      }

      pendingJobs.set(id, {
        id,
        channelKey: options?.channelKey,
        resolve: (val) => {
          options?.signal?.removeEventListener('abort', onAbort);
          resolve(val);
        },
        reject: (err) => {
          options?.signal?.removeEventListener('abort', onAbort);
          reject(err);
        },
      });

      const req: EphemerisWorkerRequest = {
        id,
        type: 'panchang-batch',
        timestampsMs,
        city,
        engineConfig: getCurrentEngineConfig(),
      };
      worker.postMessage(req);
    });

    if (response.ok && response.type === 'panchang-batch') {
      return response.results;
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    // Graceful synchronous fallback if module worker fails
  }
  return timestampsMs.map((ts) => calculateVedicPanchang(new Date(ts), city));
}

export async function runPlanetSweepOffThread(
  planetKey: PlanetKey,
  timestampsMs: number[],
  options?: EphemerisWorkerCallOptions
): Promise<number[]> {
  if (options?.signal?.aborted) {
    throw createAbortError();
  }
  const worker = getEphemerisWorker();
  if (!worker) {
    return timestampsMs.map((ts) =>
      getSinglePlanetSiderealLonAtTimestamp(planetKey, ts)
    );
  }

  if (options?.channelKey) {
    cancelEphemerisChannel(options.channelKey);
  }

  const id = nextRequestId++;
  if (options?.channelKey) {
    latestChannelJobId.set(options.channelKey, id);
  }

  try {
    const response = await new Promise<EphemerisWorkerResponse>((resolve, reject) => {
      const onAbort = () => {
        pendingJobs.delete(id);
        if (options?.channelKey && latestChannelJobId.get(options.channelKey) === id) {
          latestChannelJobId.delete(options.channelKey);
        }
        try {
          worker.postMessage({
            id: nextRequestId++,
            type: 'cancel',
            targetId: id,
            channelKey: options?.channelKey,
          } satisfies EphemerisWorkerRequest);
        } catch {
          // ignore
        }
        reject(createAbortError());
      };

      if (options?.signal) {
        options.signal.addEventListener('abort', onAbort, { once: true });
      }

      pendingJobs.set(id, {
        id,
        channelKey: options?.channelKey,
        resolve: (val) => {
          options?.signal?.removeEventListener('abort', onAbort);
          resolve(val);
        },
        reject: (err) => {
          options?.signal?.removeEventListener('abort', onAbort);
          reject(err);
        },
      });

      const req: EphemerisWorkerRequest = {
        id,
        type: 'planet-sweep',
        planetKey,
        timestampsMs,
        engineConfig: getCurrentEngineConfig(),
      };
      worker.postMessage(req);
    });
    if (response.ok && response.type === 'planet-sweep') {
      return response.longitudes;
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    // Graceful synchronous fallback
  }
  return timestampsMs.map((ts) =>
    getSinglePlanetSiderealLonAtTimestamp(planetKey, ts)
  );
}
