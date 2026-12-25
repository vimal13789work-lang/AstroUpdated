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
import {
  type AstroEngineTier,
  initializeSwissEphFromOfflineStorage,
  isSwissEphLoadedInMemory,
  setSelectedAstroEngineTier,
} from '../lib/swissEphManager';
import { PanchangData, calculateVedicPanchang } from '../lib/vedicPanchang';
import { PlanetKey, getSinglePlanetSiderealLonAtTimestamp } from '../lib/vedicKundali';

export interface WorkerEngineConfig {
  tier?: AstroEngineTier;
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
      engineTierUsed: AstroEngineTier;
    }
  | {
      id: number;
      ok: true;
      type: 'planet-sweep';
      longitudes: number[];
      engineTierUsed: AstroEngineTier;
    }
  | {
      id: number;
      ok: false;
      cancelled?: boolean;
      error: string;
    };

const cancelledRequestIds = new Set<number>();
let wasmAttemptedInWorker = false;
let jobQueue: Promise<void> = Promise.resolve();

async function applyWorkerEngineConfig(
  cfg?: WorkerEngineConfig
): Promise<AstroEngineTier> {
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

  if (cfg?.tier === 'high') {
    if (!isSwissEphLoadedInMemory() && !wasmAttemptedInWorker) {
      wasmAttemptedInWorker = true;
      await initializeSwissEphFromOfflineStorage();
    }
    if (isSwissEphLoadedInMemory()) {
      setSelectedAstroEngineTier('high');
      return 'high';
    }
  }

  setSelectedAstroEngineTier('low');
  return 'low';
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
    const activeTier = await applyWorkerEngineConfig(msg.engineConfig);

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
        engineTierUsed: activeTier,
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
        engineTierUsed: activeTier,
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
