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
const MAX_ENTRIES_PER_NAMESPACE = 45;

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

function getBucketStorageKey(namespace: CacheNamespace): string {
  return `${STORAGE_KEY_PREFIX}${namespace}`;
}

function readBucket<T>(namespace: CacheNamespace): Record<string, OfflineCacheEntry<T>> {
  try {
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

function writeBucket<T>(
  namespace: CacheNamespace,
  bucket: Record<string, OfflineCacheEntry<T>>
): void {
  const entries = Object.values(bucket);
  if (entries.length > MAX_ENTRIES_PER_NAMESPACE) {
    // Keep newest entries, always preferring 'online' entries over 'local'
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
    try {
      localStorage.setItem(getBucketStorageKey(namespace), JSON.stringify(trimmed));
    } catch {
      // Ignore quota errors
    }
    return;
  }

  try {
    localStorage.setItem(getBucketStorageKey(namespace), JSON.stringify(bucket));
  } catch {
    // If storage quota is full, trim oldest half of this bucket and retry once
    try {
      const sorted = entries.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
      const trimmed: Record<string, OfflineCacheEntry<T>> = {};
      for (const item of sorted.slice(0, Math.max(5, Math.floor(sorted.length / 2)))) {
        trimmed[item.key] = item;
      }
      localStorage.setItem(getBucketStorageKey(namespace), JSON.stringify(trimmed));
    } catch {
      // Ignore if still unable to write
    }
  }
}

/**
 * Reads a permanently cached item from localStorage on the user's machine.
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
 * Permanently saves an item to localStorage on the user's machine so it never
 * needs to be fetched again.
 */
export function writeOfflineEntry<T>(
  namespace: CacheNamespace,
  key: string,
  data: T,
  origin: CacheOrigin = 'online'
): OfflineCacheEntry<T> {
  const bucket = readBucket<T>(namespace);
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
 * Returns live statistics of all offline-saved data stored on the local machine.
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
      const raw = localStorage.getItem(getBucketStorageKey(ns));
      if (!raw) continue;
      totalBytes += raw.length * 2; // UTF-16 approximate bytes
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const count = parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 0;
      byNamespace[ns] = count;
      totalItems += count;
    } catch {
      // Ignore malformed storage entries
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
    try {
      localStorage.removeItem(getBucketStorageKey(ns));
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
