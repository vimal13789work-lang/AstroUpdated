import { idbDeleteRecord, idbReadRecord, idbWriteRecord } from './astropiIndexedDb';

export type CacheNamespace =
  | 'panchang_wisdom'
  | 'vedic_insight'
  | 'vedic_mantra'
  | 'astronomy_fact'
  | 'kundali_reading';

export type CacheOrigin = 'online' | 'local';

export interface OfflineCacheEntry<T> {
  key: string;
  namespace: CacheNamespace;
  data: T;
  savedAt: string;
  origin: CacheOrigin;
}

export interface OfflineCacheStats {
  totalItems: number;
  totalBytes: number;
  byNamespace: Record<CacheNamespace, number>;
}

const STORAGE_KEY_PREFIX = 'surya_offline_cache_v2:';
const MAX_ENTRIES_PER_NAMESPACE = 60;
const LOCALSTORAGE_MIRROR_BYTE_CAP = 12_000;

export const CACHE_NAMESPACE_LABELS_HI: Record<CacheNamespace, string> = {
  panchang_wisdom: 'पंचांग बोध मार्गदर्शन',
  vedic_insight: 'वैदिक अंतर्दृष्टि (तिथि व नक्षत्र)',
  vedic_mantra: 'दैनिक वैदिक मंत्र',
  astronomy_fact: 'वैदिक खगोल तथ्य',
  kundali_reading: 'जन्म कुंडली विस्तृत फल',
};

export const ALL_CACHE_NAMESPACES: CacheNamespace[] = [
  'panchang_wisdom',
  'vedic_insight',
  'vedic_mantra',
  'astronomy_fact',
  'kundali_reading',
];

type BucketMap = Record<string, OfflineCacheEntry<unknown>>;
const MEMORY_BUCKETS = new Map<CacheNamespace, BucketMap>();
let idbHydrationStarted = false;

function getBucketStorageKey(namespace: CacheNamespace): string {
  return `${STORAGE_KEY_PREFIX}${namespace}`;
}

function readLegacyLocalBucket<T>(namespace: CacheNamespace): Record<string, OfflineCacheEntry<T>> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(getBucketStorageKey(namespace));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OfflineCacheEntry<T>>;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // Ignore storage read / parse errors
  }
  return {};
}

function readBucket<T>(namespace: CacheNamespace): Record<string, OfflineCacheEntry<T>> {
  const mem = MEMORY_BUCKETS.get(namespace);
  if (mem) {
    return mem as Record<string, OfflineCacheEntry<T>>;
  }
  const legacy = readLegacyLocalBucket<T>(namespace);
  if (Object.keys(legacy).length > 0) {
    MEMORY_BUCKETS.set(namespace, legacy as BucketMap);
  }
  if (!idbHydrationStarted) {
    void hydrateOfflineCacheFromIdb();
  }
  return legacy;
}

function trimBucket<T>(
  bucket: Record<string, OfflineCacheEntry<T>>
): Record<string, OfflineCacheEntry<T>> {
  const entries = Object.values(bucket);
  if (entries.length <= MAX_ENTRIES_PER_NAMESPACE) return bucket;
  entries.sort((a, b) => {
    if (a.origin !== b.origin) {
      return a.origin === 'online' ? -1 : 1;
    }
    return b.savedAt.localeCompare(a.savedAt);
  });
  const trimmed: Record<string, OfflineCacheEntry<T>> = {};
  for (const item of entries.slice(0, MAX_ENTRIES_PER_NAMESPACE)) {
    trimmed[item.key] = item;
  }
  return trimmed;
}

function writeBucket<T>(
  namespace: CacheNamespace,
  bucket: Record<string, OfflineCacheEntry<T>>
): void {
  const trimmed = trimBucket(bucket);
  MEMORY_BUCKETS.set(namespace, trimmed as BucketMap);
  const storageKey = getBucketStorageKey(namespace);

  // Persist primary copy asynchronously in IndexedDB
  void idbWriteRecord('offline_ai_cache', storageKey, trimmed);

  // Keep localStorage clean: store compact buckets only, evict oversized legacy blobs
  try {
    if (typeof localStorage === 'undefined') return;
    const serialized = JSON.stringify(trimmed);
    if (serialized.length * 2 <= LOCALSTORAGE_MIRROR_BYTE_CAP) {
      localStorage.setItem(storageKey, serialized);
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  }
}

/**
 * Hydrates in-memory cache from IndexedDB and migrates any bulky legacy localStorage buckets.
 */
export async function hydrateOfflineCacheFromIdb(): Promise<void> {
  if (idbHydrationStarted) return;
  idbHydrationStarted = true;
  for (const ns of ALL_CACHE_NAMESPACES) {
    const storageKey = getBucketStorageKey(ns);
    const [idbData, legacy] = await Promise.all([
      idbReadRecord<BucketMap>('offline_ai_cache', storageKey),
      Promise.resolve(readLegacyLocalBucket<unknown>(ns)),
    ]);
    const merged: BucketMap = {
      ...(idbData && typeof idbData === 'object' ? idbData : {}),
      ...(legacy && typeof legacy === 'object' ? legacy : {}),
      ...(MEMORY_BUCKETS.get(ns) ?? {}),
    };
    if (Object.keys(merged).length > 0) {
      const trimmed = trimBucket(merged);
      MEMORY_BUCKETS.set(ns, trimmed);
      void idbWriteRecord('offline_ai_cache', storageKey, trimmed);
      try {
        if (typeof localStorage !== 'undefined') {
          const serialized = JSON.stringify(trimmed);
          if (serialized.length * 2 > LOCALSTORAGE_MIRROR_BYTE_CAP) {
            localStorage.removeItem(storageKey);
          }
        }
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Reads a cached item from memory/IndexedDB mirror (with legacy localStorage fallback).
 */
export function readOfflineEntry<T>(
  namespace: CacheNamespace,
  key: string
): OfflineCacheEntry<T> | null {
  const bucket = readBucket<T>(namespace);
  const entry = bucket[key];
  if (!entry || entry.data === undefined || entry.data === null) {
    return null;
  }
  return entry;
}

/**
 * Saves an item into memory + IndexedDB (and keeps localStorage free of bulky blobs).
 */
export function writeOfflineEntry<T>(
  namespace: CacheNamespace,
  key: string,
  data: T,
  origin: CacheOrigin = 'online'
): OfflineCacheEntry<T> {
  const bucket = { ...readBucket<T>(namespace) };
  const entry: OfflineCacheEntry<T> = {
    key,
    namespace,
    data,
    savedAt: new Date().toISOString(),
    origin,
  };
  bucket[key] = entry;
  writeBucket(namespace, bucket);
  return entry;
}

/**
 * Returns live statistics of all offline-saved data stored across memory & IndexedDB.
 */
export function getOfflineCacheStats(): OfflineCacheStats {
  const byNamespace: Record<CacheNamespace, number> = {
    panchang_wisdom: 0,
    vedic_insight: 0,
    vedic_mantra: 0,
    astronomy_fact: 0,
    kundali_reading: 0,
  };

  let totalItems = 0;
  let totalBytes = 0;

  for (const ns of ALL_CACHE_NAMESPACES) {
    try {
      const bucket = readBucket<unknown>(ns);
      const count = Object.keys(bucket).length;
      if (count > 0) {
        totalBytes += JSON.stringify(bucket).length * 2;
      }
      byNamespace[ns] = count;
      totalItems += count;
    } catch {
      // Ignore malformed entries
    }
  }

  return { totalItems, totalBytes, byNamespace };
}

/**
 * Clears either a specific namespace or all offline cached AI data.
 */
export function clearOfflineCache(namespace?: CacheNamespace): void {
  const targets = namespace ? [namespace] : ALL_CACHE_NAMESPACES;
  for (const ns of targets) {
    const key = getBucketStorageKey(ns);
    MEMORY_BUCKETS.delete(ns);
    void idbDeleteRecord('offline_ai_cache', key);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

export function formatBytesHi(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
