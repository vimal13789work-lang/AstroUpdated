/**
 * ============================================================================
 * DYNAMIC SHASTRA WEIGHT CALIBRATION & CONFLICT NARRATIVE ENGINE
 * ============================================================================
 * Tracks per-system user accuracy feedback (in localStorage + sync queue for
 * Firestore), adapts system weights based on birth-time confidence and scan
 * quality, and produces plain-language Conflict Narratives when independent
 * disciplines diverge by >= 20 points.
 */

export interface ShastraFeedbackRecord {
  id: string;
  systemId: string;
  domain: string;
  matchedReality: boolean;
  note?: string;
  timestamp: number;
  profileId?: string;
  syncedToCloud?: boolean;
}

export interface ShastraCalibrationState {
  multipliers: Record<string, number>;
  counts: Record<string, { hits: number; misses: number }>;
  recentFeedback: ShastraFeedbackRecord[];
}

export interface ShastraConflictSystemItem {
  id: string;
  labelHi: string;
  labelEn: string;
  score: number;
}

export interface ShastraConflictNarrative {
  hasConflict: boolean;
  spreadPts: number;
  highSystems: ShastraConflictSystemItem[];
  lowSystems: ShastraConflictSystemItem[];
  summaryHi: string;
  summaryEn: string;
}

const CALIBRATION_STORAGE_KEY = 'astropi_shastra_calibration_v1';
export const SHASTRA_CALIBRATION_EVENT = 'astropi-shastra-calibration-changed';
const MAX_RECENT_FEEDBACK = 60;
const MIN_MULTIPLIER = 0.6;
const MAX_MULTIPLIER = 1.4;

function clampMultiplier(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Number(Math.max(MIN_MULTIPLIER, Math.min(MAX_MULTIPLIER, val)).toFixed(3));
}

function emptyCalibrationState(): ShastraCalibrationState {
  return {
    multipliers: {},
    counts: {},
    recentFeedback: [],
  };
}

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function loadShastraCalibrationState(): ShastraCalibrationState {
  if (!hasLocalStorage()) return emptyCalibrationState();
  try {
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) return emptyCalibrationState();
    const parsed = JSON.parse(raw) as Partial<ShastraCalibrationState>;
    const multipliers: Record<string, number> = {};
    if (parsed.multipliers && typeof parsed.multipliers === 'object') {
      for (const [k, v] of Object.entries(parsed.multipliers)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          multipliers[k] = clampMultiplier(v);
        }
      }
    }
    const counts: Record<string, { hits: number; misses: number }> = {};
    if (parsed.counts && typeof parsed.counts === 'object') {
      for (const [k, v] of Object.entries(parsed.counts)) {
        if (v && typeof v === 'object') {
          counts[k] = {
            hits: Math.max(0, Math.floor(Number((v as { hits?: number }).hits) || 0)),
            misses: Math.max(0, Math.floor(Number((v as { misses?: number }).misses) || 0)),
          };
        }
      }
    }
    const recentFeedback = Array.isArray(parsed.recentFeedback)
      ? parsed.recentFeedback
          .filter(
            (r): r is ShastraFeedbackRecord =>
              Boolean(r) &&
              typeof r === 'object' &&
              typeof r.id === 'string' &&
              typeof r.systemId === 'string' &&
              typeof r.matchedReality === 'boolean'
          )
          .slice(-MAX_RECENT_FEEDBACK)
      : [];
    return { multipliers, counts, recentFeedback };
  } catch {
    return emptyCalibrationState();
  }
}

function saveShastraCalibrationState(state: ShastraCalibrationState): void {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function notifyCalibrationChange(): void {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event(SHASTRA_CALIBRATION_EVENT));
    }
  } catch {
    // ignore non-DOM environments
  }
}

export function resetShastraCalibration(): void {
  if (hasLocalStorage()) {
    try {
      localStorage.removeItem(CALIBRATION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  notifyCalibrationChange();
}

export function recordShastraCalibrationFeedback(input: {
  systemId: string;
  domain: string;
  matchedReality: boolean;
  note?: string;
  profileId?: string;
}): {
  state: ShastraCalibrationState;
  record: ShastraFeedbackRecord;
  newMultiplier: number;
} {
  const state = loadShastraCalibrationState();
  const sysId = (input.systemId || 'general').trim();
  const prev = state.multipliers[sysId] ?? 1.0;

  // Bounded Bayesian/EMA step toward [0.60, 1.40]
  const nextRaw = input.matchedReality
    ? Math.max(prev + 0.04, prev + (MAX_MULTIPLIER - prev) * 0.14)
    : Math.min(prev - 0.05, prev - (prev - MIN_MULTIPLIER) * 0.16);
  const newMultiplier = clampMultiplier(nextRaw);

  const prevCount = state.counts[sysId] ?? { hits: 0, misses: 0 };
  const record: ShastraFeedbackRecord = {
    id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    systemId: sysId,
    domain: input.domain || 'general',
    matchedReality: Boolean(input.matchedReality),
    note: input.note?.trim() || undefined,
    timestamp: Date.now(),
    profileId: input.profileId,
    syncedToCloud: false,
  };

  const nextState: ShastraCalibrationState = {
    multipliers: {
      ...state.multipliers,
      [sysId]: newMultiplier,
    },
    counts: {
      ...state.counts,
      [sysId]: {
        hits: prevCount.hits + (input.matchedReality ? 1 : 0),
        misses: prevCount.misses + (input.matchedReality ? 0 : 1),
      },
    },
    recentFeedback: [...state.recentFeedback, record].slice(-MAX_RECENT_FEEDBACK),
  };

  saveShastraCalibrationState(nextState);
  notifyCalibrationChange();

  return { state: nextState, record, newMultiplier };
}

export function getPendingAccuracyFeedback(): ShastraFeedbackRecord[] {
  return loadShastraCalibrationState().recentFeedback.filter((r) => !r.syncedToCloud);
}

export function markAccuracyFeedbackSynced(ids: string[]): void {
  if (!ids.length) return;
  const idSet = new Set(ids);
  const state = loadShastraCalibrationState();
  let changed = false;
  const updated = state.recentFeedback.map((r) => {
    if (idSet.has(r.id) && !r.syncedToCloud) {
      changed = true;
      return { ...r, syncedToCloud: true };
    }
    return r;
  });
  if (changed) {
    saveShastraCalibrationState({ ...state, recentFeedback: updated });
  }
}

export function applyRemoteAccuracyFeedback(records: ShastraFeedbackRecord[]): void {
  if (!Array.isArray(records) || records.length === 0) return;
  const state = loadShastraCalibrationState();
  const seen = new Set(state.recentFeedback.map((r) => r.id));
  const nextFeedback = [...state.recentFeedback];
  const nextMultipliers = { ...state.multipliers };
  const nextCounts = { ...state.counts };
  let added = false;

  for (const rec of records) {
    if (!rec || typeof rec.id !== 'string' || seen.has(rec.id)) continue;
    seen.add(rec.id);
    added = true;
    nextFeedback.push({ ...rec, syncedToCloud: true });
    const sysId = rec.systemId || 'general';
    const cur = nextMultipliers[sysId] ?? 1.0;
    nextMultipliers[sysId] = clampMultiplier(
      rec.matchedReality
        ? Math.max(cur + 0.04, cur + (MAX_MULTIPLIER - cur) * 0.14)
        : Math.min(cur - 0.05, cur - (cur - MIN_MULTIPLIER) * 0.16)
    );
    const prevC = nextCounts[sysId] ?? { hits: 0, misses: 0 };
    nextCounts[sysId] = {
      hits: prevC.hits + (rec.matchedReality ? 1 : 0),
      misses: prevC.misses + (rec.matchedReality ? 0 : 1),
    };
  }

  if (added) {
    nextFeedback.sort((a, b) => a.timestamp - b.timestamp);
    saveShastraCalibrationState({
      multipliers: nextMultipliers,
      counts: nextCounts,
      recentFeedback: nextFeedback.slice(-MAX_RECENT_FEEDBACK),
    });
    notifyCalibrationChange();
  }
}

export function getShastraCalibrationMultiplier(systemId: string): number {
  const state = loadShastraCalibrationState();
  return clampMultiplier(state.multipliers[systemId] ?? 1.0);
}

const TIME_SENSITIVE_SYSTEM_IDS = new Set([
  'kp',
  'kp-system',
  'chart',
  'varga',
  'jaimini',
  'shastra-kp',
  'shastra-d9',
  'shastra-d10',
]);

const BIOMETRIC_SYSTEM_IDS = new Set([
  'hastarekha',
  'angootha',
  'samudrika',
  'samudrika-forehead',
  'palm',
  'thumb',
  'face',
  'shastra-palm',
  'shastra-thumb',
  'shastra-face',
]);

/**
 * जन्म समय और स्कैन की गुणवत्ता से वज़न घटता है। "सही निकला" वाले जवाब वज़न नहीं बदलते:
 * वे सिर्फ़ रिकॉर्ड हैं, क्योंकि शास्त्र का नियम किसी की पसंद से नहीं बदलता।
 */
export function getCalibratedShastraWeight(
  systemId: string,
  baseWeight: number,
  context?: {
    timeConfidenceLevel?: 'high' | 'moderate' | 'low';
    scanQualityScore?: number;
  }
): number {
  const normalizedId = systemId.toLowerCase();

  let confidenceFactor = 1.0;
  if (TIME_SENSITIVE_SYSTEM_IDS.has(normalizedId)) {
    if (context?.timeConfidenceLevel === 'low') {
      confidenceFactor *= 0.78;
    } else if (context?.timeConfidenceLevel === 'moderate') {
      confidenceFactor *= 0.9;
    }
  }

  if (
    BIOMETRIC_SYSTEM_IDS.has(normalizedId) &&
    typeof context?.scanQualityScore === 'number' &&
    context.scanQualityScore < 55
  ) {
    confidenceFactor *= 0.72;
  }

  return Math.max(0.05, Number((baseWeight * confidenceFactor).toFixed(3)));
}

export interface ConflictNarrativeInputItem {
  id: string;
  labelHi: string;
  labelEn: string;
  score0to100: number;
  horizon?: 'short' | 'medium' | 'long';
}

function inferHorizon(id: string, explicit?: 'short' | 'medium' | 'long'): 'short' | 'medium' | 'long' {
  if (explicit) return explicit;
  const low = id.toLowerCase();
  if (
    low.includes('transit') ||
    low.includes('gochar') ||
    low.includes('panchang') ||
    low.includes('micro') ||
    low.includes('pakshi') ||
    low.includes('swara')
  ) {
    return 'short';
  }
  if (low.includes('lal') || low.includes('num') || low.includes('ayur') || low.includes('vastu')) {
    return 'medium';
  }
  return 'long';
}

export function buildShastraConflictNarrative(
  items: ConflictNarrativeInputItem[]
): ShastraConflictNarrative {
  if (items.length < 2) {
    return {
      hasConflict: false,
      spreadPts: 0,
      highSystems: [],
      lowSystems: [],
      summaryHi: '',
      summaryEn: '',
    };
  }

  const sorted = [...items].sort((a, b) => b.score0to100 - a.score0to100);
  const maxItem = sorted[0];
  const minItem = sorted[sorted.length - 1];
  const spreadPts = Math.round(maxItem.score0to100 - minItem.score0to100);

  if (spreadPts < 20) {
    return {
      hasConflict: false,
      spreadPts,
      highSystems: [],
      lowSystems: [],
      summaryHi: '',
      summaryEn: '',
    };
  }

  const highSystems = sorted
    .filter((i, idx) => i.score0to100 >= 64 || idx === 0)
    .slice(0, 2)
    .map((i) => ({
      id: i.id,
      labelHi: i.labelHi,
      labelEn: i.labelEn,
      score: Math.round(i.score0to100),
    }));

  const lowSystems = [...sorted]
    .reverse()
    .filter((i, idx) => i.score0to100 < 58 || idx === 0)
    .slice(0, 2)
    .map((i) => ({
      id: i.id,
      labelHi: i.labelHi,
      labelEn: i.labelEn,
      score: Math.round(i.score0to100),
    }));

  const highHorizon = inferHorizon(maxItem.id, maxItem.horizon);
  const lowHorizon = inferHorizon(minItem.id, minItem.horizon);

  let reasonHi = '';
  let reasonEn = '';

  if (highHorizon === 'long' && lowHorizon === 'short') {
    reasonHi =
      'दीर्घकालिक जन्म-आधार व दशा (Long-Term Promise) मज़बूत है, किंतु तात्कालिक गोचर/मुहूर्त मौसम में अस्थायी रुकावट दिख रही है—यानी दिशा सही है, बस आज-कल की रफ़्तार धीमी रखें।';
    reasonEn =
      'Your long-term chart promise is strong while short-term transit/Panchang weather is passing through a tighter patch—stay the course, just pace immediate steps carefully.';
  } else if (highHorizon === 'short' && lowHorizon === 'long') {
    reasonHi =
      'आज/अल्पकालिक मुहूर्त और गोचर का साथ मिल रहा है, जबकि मूल दशा या कर्म-संकेत धीरे चल रहे हैं—छोटे व त्वरित काम निपटाने के लिए अच्छा अवसर है, बड़े दांव सोच-समझकर लगाएँ।';
    reasonEn =
      'Short-term timing and transits offer a helpful tailwind even though deeper baseline cycles are demanding—great for quick wins, while big structural commitments need extra verification.';
  } else if (highHorizon !== lowHorizon) {
    reasonHi =
      'ये प्रणालियाँ अलग-अलग समय-सीमा को मापती हैं (वार्षिक वर्षफल/आदत बनाम बहु-वर्षीय दशा या जन्म-रेखा)—अतः इन्हें एक ही मानकर भ्रमित न हों; पहले कमज़ोर कड़ी का सरल उपाय करें।';
    reasonEn =
      'These systems measure different time horizons (annual cycle/daily habits vs. multi-year Dasha or natal promise)—both truths coexist; harmonize the lower-scoring layer first.';
  } else {
    reasonHi = `${maxItem.labelHi} (${Math.round(maxItem.score0to100)}%) पक्ष में होने के बावजूद ${minItem.labelHi} (${Math.round(minItem.score0to100)}%) कमज़ोर होने से ${spreadPts} अंकों का अंतर बना है—निर्णय आगे बढ़ाते समय इसी कमज़ोर पक्ष की दोहरी जाँच आवश्यक है।`;
    reasonEn = `${maxItem.labelEn} (${Math.round(maxItem.score0to100)}%) supports progress while ${minItem.labelEn} (${Math.round(minItem.score0to100)}%) flags caution (${spreadPts}-pt spread)—move ahead while double-checking that bottleneck.`;
  }

  const summaryHi = `${maxItem.labelHi} (${Math.round(maxItem.score0to100)}%) और ${minItem.labelHi} (${Math.round(minItem.score0to100)}%) में ${spreadPts} अंक का अंतर क्यों है: ${reasonHi}`;
  const summaryEn = `Why ${maxItem.labelEn} (${Math.round(maxItem.score0to100)}%) diverges from ${minItem.labelEn} (${Math.round(minItem.score0to100)}%) by ${spreadPts} pts: ${reasonEn}`;

  return {
    hasConflict: true,
    spreadPts,
    highSystems,
    lowSystems,
    summaryHi,
    summaryEn,
  };
}
