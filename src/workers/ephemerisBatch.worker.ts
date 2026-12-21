import type { CityLocation } from '../data/indianCities';
import { PanchangData, calculateVedicPanchang } from '../lib/vedicPanchang';
import { PlanetKey, getSinglePlanetSiderealLonAtTimestamp } from '../lib/vedicKundali';

export type EphemerisWorkerRequest =
  | {
      id: number;
      type: 'panchang-batch';
      timestampsMs: number[];
      city: CityLocation;
    }
  | {
      id: number;
      type: 'planet-sweep';
      planetKey: PlanetKey;
      timestampsMs: number[];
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
      error: string;
    };

self.onmessage = (event: MessageEvent<EphemerisWorkerRequest>) => {
  const msg = event.data;
  try {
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
};
