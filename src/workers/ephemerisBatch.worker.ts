import type { CityLocation } from '../data/indianCities';
import {
  type AyanamsaSystem,
  type LunarNodeMode,
  type PanchangRulesetConfig,
  setCustomAyanamsaOffsetDeg,
  setPanchangRuleset,
  setSelectedAyanamsaSystem,
  setSelectedNodeMode,
  setTopocentricMoonEnabled,
} from '../lib/jyotishCore';
import { PanchangData, calculateVedicPanchang } from '../lib/vedicPanchang';
import { PlanetKey, getSinglePlanetSiderealLonAtTimestamp } from '../lib/vedicKundali';

export interface WorkerEngineConfig {
  ayanamsa?: AyanamsaSystem;
  customAyanamsaOffsetDeg?: number;
  nodeMode?: LunarNodeMode;
  topocentricMoon?: boolean;
  panchangRuleset?: PanchangRulesetConfig;
}

export type EphemerisWorkerRequest =
  | {
      id: number;
      type: 'panchang-batch';
      timestampsMs: number[];
      city: CityLocation;
      engineConfig?: WorkerEngineConfig;
    }
  | {
      id: number;
      type: 'planet-sweep';
      planetKey: PlanetKey;
      timestampsMs: number[];
      engineConfig?: WorkerEngineConfig;
    }
  | {
      id: number;
      type: 'cancel';
      targetId: number;
      channelKey?: string;
    };

export type EphemerisWorkerResponse =
  | {
      id: number;
      ok: true;
      type: 'panchang-batch';
      results: PanchangData[];
    }
  | {
      id: number;
      ok: true;
      type: 'planet-sweep';
      longitudes: number[];
    }
  | {
      id: number;
      ok: false;
      cancelled?: boolean;
      error: string;
    };

const cancelledRequestIds = new Set<number>();
let jobQueue: Promise<void> = Promise.resolve();

function applyWorkerEngineConfig(cfg?: WorkerEngineConfig): void {
  if (cfg?.ayanamsa) setSelectedAyanamsaSystem(cfg.ayanamsa);
  if (typeof cfg?.customAyanamsaOffsetDeg === 'number') {
    setCustomAyanamsaOffsetDeg(cfg.customAyanamsaOffsetDeg);
  }
  if (cfg?.nodeMode) setSelectedNodeMode(cfg.nodeMode);
  if (typeof cfg?.topocentricMoon === 'boolean') {
    setTopocentricMoonEnabled(cfg.topocentricMoon);
  }
  if (cfg?.panchangRuleset) {
    setPanchangRuleset(cfg.panchangRuleset);
  }
}

async function processRequest(msg: EphemerisWorkerRequest): Promise<void> {
  if (msg.type === 'cancel') return;
  if (cancelledRequestIds.has(msg.id)) {
    cancelledRequestIds.delete(msg.id);
    const cancelResp: EphemerisWorkerResponse = {
      id: msg.id,
      ok: false,
      cancelled: true,
      error: 'Cancelled stale ephemeris request',
    };
    self.postMessage(cancelResp);
    return;
  }

  try {
    applyWorkerEngineConfig(msg.engineConfig);

    if (cancelledRequestIds.has(msg.id)) {
      cancelledRequestIds.delete(msg.id);
      const cancelResp: EphemerisWorkerResponse = {
        id: msg.id,
        ok: false,
        cancelled: true,
        error: 'Cancelled stale ephemeris request',
      };
      self.postMessage(cancelResp);
      return;
    }

    if (msg.type === 'panchang-batch') {
      const results = msg.timestampsMs.map((ts) =>
        calculateVedicPanchang(new Date(ts), msg.city)
      );
      const response: EphemerisWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'panchang-batch',
        results,
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'planet-sweep') {
      const longitudes = msg.timestampsMs.map((ts) =>
        getSinglePlanetSiderealLonAtTimestamp(msg.planetKey, ts)
      );
      const response: EphemerisWorkerResponse = {
        id: msg.id,
        ok: true,
        type: 'planet-sweep',
        longitudes,
      };
      self.postMessage(response);
    }
  } catch (err) {
    const response: EphemerisWorkerResponse = {
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Ephemeris batch worker error',
    };
    self.postMessage(response);
  }
}

self.onmessage = (event: MessageEvent<EphemerisWorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'cancel') {
    cancelledRequestIds.add(msg.targetId);
    return;
  }
  jobQueue = jobQueue.then(() => processRequest(msg));
};
