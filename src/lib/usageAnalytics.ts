import { ALL_CACHE_NAMESPACES, CacheNamespace } from './offlineCache';

export type UsageEventSource = 'api' | 'offline-cache' | 'local-engine';

export interface ModuleUsageCounts {
  apiCalls: number;
  offlineCacheHits: number;
  localEngineServes: number;
}

export interface UsageAnalyticsStats {
  totalApiCalls: number;
  totalOfflineCacheHits: number;
  totalLocalEngineServes: number;
  estimatedTokensUsed: number;
  estimatedTokensSaved: number;
  byNamespace: Record<CacheNamespace, ModuleUsageCounts>;
  lastUpdatedAt: string | null;
}

const STORAGE_USAGE_KEY = 'surya_panchang_usage_analytics_v1';

/**
 * Realistic average token footprint per Gemini structured JSON response
 * for each feature module in Surya Panchang.
 */
export const ESTIMATED_TOKENS_PER_MODULE: Record<CacheNamespace, number> = {
  panchang_wisdom: 480,
  vedic_insight: 460,
  vedic_mantra: 380,
  astronomy_fact: 440,
  kundali_reading: 760,
};

function createEmptyModuleCounts(): ModuleUsageCounts {
  return {
    apiCalls: 0,
    offlineCacheHits: 0,
    localEngineServes: 0,
  };
}

export function createEmptyUsageStats(): UsageAnalyticsStats {
  return {
    totalApiCalls: 0,
    totalOfflineCacheHits: 0,
    totalLocalEngineServes: 0,
    estimatedTokensUsed: 0,
    estimatedTokensSaved: 0,
    byNamespace: {
      panchang_wisdom: createEmptyModuleCounts(),
      vedic_insight: createEmptyModuleCounts(),
      vedic_mantra: createEmptyModuleCounts(),
      astronomy_fact: createEmptyModuleCounts(),
      kundali_reading: createEmptyModuleCounts(),
    },
    lastUpdatedAt: null,
  };
}

export function loadUsageAnalytics(): UsageAnalyticsStats {
  try {
    const raw = localStorage.getItem(STORAGE_USAGE_KEY);
    if (!raw) return createEmptyUsageStats();
    const parsed = JSON.parse(raw) as Partial<UsageAnalyticsStats>;
    const base = createEmptyUsageStats();

    const byNamespace: Record<CacheNamespace, ModuleUsageCounts> = {
      ...base.byNamespace,
    };

    for (const ns of ALL_CACHE_NAMESPACES) {
      const m = parsed.byNamespace?.[ns];
      if (m && typeof m === 'object') {
        byNamespace[ns] = {
          apiCalls: typeof m.apiCalls === 'number' && m.apiCalls >= 0 ? m.apiCalls : 0,
          offlineCacheHits:
            typeof m.offlineCacheHits === 'number' && m.offlineCacheHits >= 0
              ? m.offlineCacheHits
              : 0,
          localEngineServes:
            typeof m.localEngineServes === 'number' && m.localEngineServes >= 0
              ? m.localEngineServes
              : 0,
        };
      }
    }

    let totalApiCalls = 0;
    let totalOfflineCacheHits = 0;
    let totalLocalEngineServes = 0;
    let estimatedTokensUsed = 0;
    let estimatedTokensSaved = 0;

    for (const ns of ALL_CACHE_NAMESPACES) {
      const counts = byNamespace[ns];
      const weight = ESTIMATED_TOKENS_PER_MODULE[ns];
      totalApiCalls += counts.apiCalls;
      totalOfflineCacheHits += counts.offlineCacheHits;
      totalLocalEngineServes += counts.localEngineServes;
      estimatedTokensUsed += counts.apiCalls * weight;
      estimatedTokensSaved +=
        (counts.offlineCacheHits + counts.localEngineServes) * weight;
    }

    return {
      totalApiCalls,
      totalOfflineCacheHits,
      totalLocalEngineServes,
      estimatedTokensUsed,
      estimatedTokensSaved,
      byNamespace,
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return createEmptyUsageStats();
  }
}

function saveUsageAnalytics(stats: UsageAnalyticsStats): void {
  try {
    localStorage.setItem(STORAGE_USAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

// Short cooldown map to avoid double-counting identical rapid renders (e.g. StrictMode)
const recentEventTimestamps = new Map<string, number>();

export function recordUsageAnalyticsEvent(
  namespace: CacheNamespace,
  source: UsageEventSource,
  dedupeKey?: string
): UsageAnalyticsStats {
  const now = Date.now();
  const signature = `${namespace}|${source}|${dedupeKey || ''}`;
  const lastTs = recentEventTimestamps.get(signature);
  if (lastTs !== undefined && now - lastTs < 800) {
    return loadUsageAnalytics();
  }
  recentEventTimestamps.set(signature, now);

  const current = loadUsageAnalytics();
  const weight = ESTIMATED_TOKENS_PER_MODULE[namespace];
  const mod = { ...current.byNamespace[namespace] };

  if (source === 'api') {
    mod.apiCalls += 1;
    current.totalApiCalls += 1;
    current.estimatedTokensUsed += weight;
  } else if (source === 'offline-cache') {
    mod.offlineCacheHits += 1;
    current.totalOfflineCacheHits += 1;
    current.estimatedTokensSaved += weight;
  } else {
    mod.localEngineServes += 1;
    current.totalLocalEngineServes += 1;
    current.estimatedTokensSaved += weight;
  }

  const next: UsageAnalyticsStats = {
    ...current,
    byNamespace: {
      ...current.byNamespace,
      [namespace]: mod,
    },
    lastUpdatedAt: new Date().toISOString(),
  };

  saveUsageAnalytics(next);
  return next;
}

export function resetUsageAnalytics(): UsageAnalyticsStats {
  recentEventTimestamps.clear();
  const empty = createEmptyUsageStats();
  saveUsageAnalytics(empty);
  return empty;
}
