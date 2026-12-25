/**
 * Unified IndexedDB Store for Heavy Ephemeris Tables, 3D Sweeps,
 * Offline Cache Overflow, and Body Scan Artifacts.
 *
 * Works seamlessly in Browser Main Thread AND Web Workers.
 * Fails gracefully to null/no-op in private/restricted environments.
 */

const ASTROPI_DB_NAME = 'astropi_engine_store_v1';
const ASTROPI_DB_VERSION = 1;

export type AstroPiIdbStoreName =
  | 'panchang_tables'
  | 'offline_ai_cache'
  | 'scan_artifacts'
  | 'helix_sweeps';

const ALL_STORES: readonly AstroPiIdbStoreName[] = [
  'panchang_tables',
  'offline_ai_cache',
  'scan_artifacts',
  'helix_sweeps',
];

function openAstroPiDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(ASTROPI_DB_NAME, ASTROPI_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const store of ALL_STORES) {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store);
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbReadRecord<T>(
  storeName: AstroPiIdbStoreName,
  key: string
): Promise<T | null> {
  const db = await openAstroPiDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => {
        const val = req.result as T | undefined;
        db.close();
        resolve(val === undefined ? null : val);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve(null);
    }
  });
}

export async function idbWriteRecord<T>(
  storeName: AstroPiIdbStoreName,
  key: string,
  value: T
): Promise<boolean> {
  const db = await openAstroPiDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve(false);
    }
  });
}

export async function idbDeleteRecord(
  storeName: AstroPiIdbStoreName,
  key: string
): Promise<void> {
  const db = await openAstroPiDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve();
    }
  });
}

export async function idbClearStore(
  storeName: AstroPiIdbStoreName
): Promise<void> {
  const db = await openAstroPiDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve();
    }
  });
}

export interface ScanArtifactPayload {
  id: string;
  thumbnailDataUrl?: string;
  landmarks?: Array<{ x: number; y: number }>;
  updatedAt: string;
}

export async function saveScanArtifactIdb(
  artifact: ScanArtifactPayload
): Promise<boolean> {
  return idbWriteRecord('scan_artifacts', artifact.id, artifact);
}

export async function loadScanArtifactIdb(
  id: string
): Promise<ScanArtifactPayload | null> {
  return idbReadRecord<ScanArtifactPayload>('scan_artifacts', id);
}

export async function deleteScanArtifactIdb(id: string): Promise<void> {
  return idbDeleteRecord('scan_artifacts', id);
}
