import type { CityLocation } from '../data/indianCities';
import { PanchangData, calculateVedicPanchang } from './vedicPanchang';
import { PlanetKey, getSinglePlanetSiderealLonAtTimestamp } from './vedicKundali';
import type {
  EphemerisWorkerRequest,
  EphemerisWorkerResponse,
} from '../workers/ephemerisBatch.worker';

type PendingJob = {
  resolve: (value: EphemerisWorkerResponse) => void;
  reject: (reason?: unknown) => void;
};

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingJobs = new Map<number, PendingJob>();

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
        if (res.ok) {
          job.resolve(res);
        } else {
          job.reject(new Error(res.error));
        }
      };
      workerInstance.onerror = (err) => {
        pendingJobs.forEach((job) => job.reject(err));
        pendingJobs.clear();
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

export async function runPanchangBatchOffThread(
  dates: Date[],
  city: CityLocation
): Promise<PanchangData[]> {
  const timestampsMs = dates.map((d) => d.getTime());
  const worker = getEphemerisWorker();
  if (!worker) {
    return timestampsMs.map((ts) => calculateVedicPanchang(new Date(ts), city));
  }

  try {
    const id = nextRequestId++;
    const response = await new Promise<EphemerisWorkerResponse>((resolve, reject) => {
      pendingJobs.set(id, { resolve, reject });
      const req: EphemerisWorkerRequest = {
        id,
        type: 'panchang-batch',
        timestampsMs,
        city,
      };
      worker.postMessage(req);
    });
    if (response.ok && response.type === 'panchang-batch') {
      return response.results;
    }
  } catch {
    // Graceful synchronous fallback if module worker fails
  }
  return timestampsMs.map((ts) => calculateVedicPanchang(new Date(ts), city));
}

export async function runPlanetSweepOffThread(
  planetKey: PlanetKey,
  timestampsMs: number[]
): Promise<number[]> {
  const worker = getEphemerisWorker();
  if (!worker) {
    return timestampsMs.map((ts) =>
      getSinglePlanetSiderealLonAtTimestamp(planetKey, ts)
    );
  }

  try {
    const id = nextRequestId++;
    const response = await new Promise<EphemerisWorkerResponse>((resolve, reject) => {
      pendingJobs.set(id, { resolve, reject });
      const req: EphemerisWorkerRequest = {
        id,
        type: 'planet-sweep',
        planetKey,
        timestampsMs,
      };
      worker.postMessage(req);
    });
    if (response.ok && response.type === 'planet-sweep') {
      return response.longitudes;
    }
  } catch {
    // Graceful synchronous fallback
  }
  return timestampsMs.map((ts) =>
    getSinglePlanetSiderealLonAtTimestamp(planetKey, ts)
  );
}
