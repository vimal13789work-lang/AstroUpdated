import { STORAGE_CUSTOM_VRATS_KEY } from './customVrats';
import { formatDateParam } from './appRouter';

export const VAULT_SCHEMA_VERSION = 1;

// Keys mirrored in full JSON backup & Firebase Cloud Sync
export const SYNCED_STORAGE_KEYS = {
  appSettings: 'surya_panchang_app_settings_v1',
  theme: 'surya_panchang_theme_v1',
  language: 'surya_panchang_language_v1',
  homepageConfig: 'surya_panchang_homepage_config_v2',
  selectedCity: 'surya_panchang_city_v1',
  notifications: 'surya_panchang_notifications_v1',
  userProfile: 'surya_panchang_kundali_v1',
  familyProfiles: 'surya_panchang_family_profiles_v1',
  activeFamilyId: 'surya_panchang_active_family_id_v1',
  astrologyPrefs: 'surya_panchang_astrology_prefs_v1',
  dashboardWidgets: 'surya_panchang_dashboard_widgets_v1',
  pinnedDashaRemedies: 'surya_panchang_pinned_dasha_remedies_v1',
  remediesDone: 'surya_panchang_remedies_done_v1',
  milanCouple: 'surya_panchang_guna_milan_v1',
  savedPartners: 'surya_panchang_saved_partners_v1',
  sadhanaTracker: 'surya_panchang_sadhana_tracker_v1',
  vedicJournal: 'surya_panchang_vedic_journal_v1',
  dashaJournal: 'surya_panchang_dasha_journal_v1',
  bhaktiFavorites: 'surya_panchang_bhakti_favorites_v1',
  bhaktiFontSize: 'surya_panchang_bhakti_fontsize_v1',
  sankalpGotra: 'surya_panchang_sankalp_gotra_v1',
  babyNameShortlist: 'surya_panchang_baby_name_shortlist_v1',
  savedMuhurats: 'surya_panchang_saved_muhurats_v1',
  lalKitabChecked: 'surya_panchang_lalkitab_remedies_v1',
  homeRemediesChecked: 'surya_panchang_home_remedies_checked_v1',
  customVrats: STORAGE_CUSTOM_VRATS_KEY,
} as const;

export interface SuryaBackupPayload {
  vaultVersion: 1;
  exportedAt: string;
  deviceLabel: string;
  activeProfileId: string;
  preferences: Record<string, unknown>;
  profiles: Record<string, unknown>[];
  partnerProfiles: Record<string, unknown>[];
  sadhanaData: Record<string, unknown>;
  journalEntries: Record<string, unknown>[];
  dashaReflections: Record<string, unknown>[];
  customVrats: Record<string, unknown>[];
  babyNameShortlist: string[];
}

export interface BackupSummaryCounts {
  profilesCount: number;
  partnersCount: number;
  journalCount: number;
  dashaReflectionsCount: number;
  customVratsCount: number;
  babyNamesCount: number;
  bhaktiFavoritesCount: number;
  hasSadhanaData: boolean;
}

function safeReadJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function safeReadString(key: string, fallback = ''): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * Strips undefined values recursively so Firestore never rejects a document write.
 */
const BLOCKED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeForFirestore(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (BLOCKED_OBJECT_KEYS.has(k)) continue;
    if (v !== undefined) {
      out[k] = sanitizeForFirestore(v);
    }
  }
  return out;
}

function asBoundedMapList(
  value: unknown,
  maxLen: number
): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    .slice(0, maxLen)
    .map((item) => sanitizeForFirestore(item) as Record<string, unknown>);
}

function asBoundedStringList(value: unknown, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((s) => s.slice(0, 128))
    .slice(0, maxLen);
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Browser';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Safari';
  if (/Mac/i.test(ua)) return 'macOS Web';
  if (/Windows/i.test(ua)) return 'Windows Web';
  if (/Linux/i.test(ua)) return 'Linux Web';
  return 'Web Browser';
}

/**
 * Builds a complete, blueprint-compliant snapshot of all user data from localStorage.
 */
export function buildBackupPayloadFromLocal(): SuryaBackupPayload {
  const familyProfiles = asBoundedMapList(
    safeReadJson(SYNCED_STORAGE_KEYS.familyProfiles),
    25
  );
  const singleProfile = safeReadJson(SYNCED_STORAGE_KEYS.userProfile);
  const profiles =
    familyProfiles.length > 0
      ? familyProfiles
      : singleProfile && typeof singleProfile === 'object' && !Array.isArray(singleProfile)
      ? [sanitizeForFirestore(singleProfile) as Record<string, unknown>]
      : [];

  const partnerProfiles = asBoundedMapList(
    safeReadJson(SYNCED_STORAGE_KEYS.savedPartners),
    25
  );
  const journalEntries = asBoundedMapList(
    safeReadJson(SYNCED_STORAGE_KEYS.vedicJournal),
    100
  );
  const dashaReflections = asBoundedMapList(
    safeReadJson(SYNCED_STORAGE_KEYS.dashaJournal),
    100
  );
  const customVrats = asBoundedMapList(
    safeReadJson(SYNCED_STORAGE_KEYS.customVrats),
    50
  );
  const babyNameShortlist = asBoundedStringList(
    safeReadJson(SYNCED_STORAGE_KEYS.babyNameShortlist),
    60
  );

  const preferences = sanitizeForFirestore({
    appSettings: safeReadJson(SYNCED_STORAGE_KEYS.appSettings) ?? {
      mode: 'offline',
      onlineManualOnly: false,
    },
    themeMode: safeReadString(SYNCED_STORAGE_KEYS.theme, 'light') === 'dark' ? 'dark' : 'light',
    languageMode: ['hi', 'en', 'hinglish'].includes(
      safeReadString(SYNCED_STORAGE_KEYS.language, 'hi')
    )
      ? safeReadString(SYNCED_STORAGE_KEYS.language, 'hi')
      : 'hi',
    selectedCity: safeReadJson(SYNCED_STORAGE_KEYS.selectedCity),
    homepageConfig: safeReadJson(SYNCED_STORAGE_KEYS.homepageConfig),
    notifications: safeReadJson(SYNCED_STORAGE_KEYS.notifications),
    astrologyPrefs: safeReadJson(SYNCED_STORAGE_KEYS.astrologyPrefs),
    dashboardWidgets: safeReadJson(SYNCED_STORAGE_KEYS.dashboardWidgets),
    milanCouple: safeReadJson(SYNCED_STORAGE_KEYS.milanCouple),
  }) as Record<string, unknown>;

  const sadhanaData = sanitizeForFirestore({
    sadhanaTracker: safeReadJson(SYNCED_STORAGE_KEYS.sadhanaTracker),
    bhaktiFavorites: asBoundedStringList(
      safeReadJson(SYNCED_STORAGE_KEYS.bhaktiFavorites),
      80
    ),
    bhaktiFontSize: safeReadString(SYNCED_STORAGE_KEYS.bhaktiFontSize, 'md').slice(0, 16),
    sankalpGotra: safeReadString(SYNCED_STORAGE_KEYS.sankalpGotra, 'कश्यप').slice(0, 64),
    pinnedDashaRemedies: asBoundedStringList(
      safeReadJson(SYNCED_STORAGE_KEYS.pinnedDashaRemedies),
      60
    ),
    remediesDone: safeReadJson(SYNCED_STORAGE_KEYS.remediesDone),
    lalKitabChecked: asBoundedStringList(
      safeReadJson(SYNCED_STORAGE_KEYS.lalKitabChecked),
      60
    ),
    homeRemediesChecked: asBoundedStringList(
      safeReadJson(SYNCED_STORAGE_KEYS.homeRemediesChecked),
      60
    ),
    savedMuhurats: asBoundedStringList(
      safeReadJson(SYNCED_STORAGE_KEYS.savedMuhurats),
      60
    ),
  }) as Record<string, unknown>;

  return {
    vaultVersion: VAULT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    deviceLabel: detectDeviceLabel().slice(0, 80),
    activeProfileId: safeReadString(SYNCED_STORAGE_KEYS.activeFamilyId, '').slice(0, 128),
    preferences,
    profiles,
    partnerProfiles,
    sadhanaData,
    journalEntries,
    dashaReflections,
    customVrats,
    babyNameShortlist,
  };
}

export function getBackupSummaryCounts(
  payload: SuryaBackupPayload
): BackupSummaryCounts {
  const bhaktiFavs = Array.isArray(payload.sadhanaData?.bhaktiFavorites)
    ? payload.sadhanaData.bhaktiFavorites.length
    : 0;
  return {
    profilesCount: payload.profiles.length,
    partnersCount: payload.partnerProfiles.length,
    journalCount: payload.journalEntries.length,
    dashaReflectionsCount: payload.dashaReflections.length,
    customVratsCount: payload.customVrats.length,
    babyNamesCount: payload.babyNameShortlist.length,
    bhaktiFavoritesCount: bhaktiFavs,
    hasSadhanaData: Boolean(payload.sadhanaData?.sadhanaTracker),
  };
}

export function parseAndValidateBackupJson(rawText: string): SuryaBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('अमान्य JSON फ़ाइल — कृपया सूर्य पंचांग बैकअप फ़ाइल चुनें।');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('बैकअप फ़ाइल की संरचना मान्य नहीं है।');
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.vaultVersion !== 1 && !obj.preferences && !obj.profiles) {
    throw new Error('यह सूर्य पंचांग का मान्य बैकअप नहीं प्रतीत होता।');
  }

  return {
    vaultVersion: 1,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    deviceLabel:
      typeof obj.deviceLabel === 'string' && obj.deviceLabel.trim()
        ? obj.deviceLabel.slice(0, 80)
        : 'Imported Backup',
    activeProfileId:
      typeof obj.activeProfileId === 'string'
        ? obj.activeProfileId.slice(0, 128)
        : '',
    preferences:
      obj.preferences && typeof obj.preferences === 'object' && !Array.isArray(obj.preferences)
        ? (sanitizeForFirestore(obj.preferences) as Record<string, unknown>)
        : {},
    profiles: asBoundedMapList(obj.profiles, 25),
    partnerProfiles: asBoundedMapList(obj.partnerProfiles, 25),
    sadhanaData:
      obj.sadhanaData && typeof obj.sadhanaData === 'object' && !Array.isArray(obj.sadhanaData)
        ? (sanitizeForFirestore(obj.sadhanaData) as Record<string, unknown>)
        : {},
    journalEntries: asBoundedMapList(obj.journalEntries, 100),
    dashaReflections: asBoundedMapList(obj.dashaReflections, 100),
    customVrats: asBoundedMapList(obj.customVrats, 50),
    babyNameShortlist: asBoundedStringList(obj.babyNameShortlist, 60),
  };
}

/**
 * Restores a validated SuryaBackupPayload into localStorage.
 */
export function applyBackupPayloadToLocal(payload: SuryaBackupPayload): void {
  const safeSetJson = (key: string, val: unknown) => {
    if (val === null || val === undefined) return;
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore storage errors
    }
  };
  const safeSetStr = (key: string, val: unknown) => {
    if (typeof val !== 'string' || !val) return;
    try {
      localStorage.setItem(key, val);
    } catch {
      // Ignore storage errors
    }
  };

  if (payload.profiles.length > 0) {
    safeSetJson(SYNCED_STORAGE_KEYS.familyProfiles, payload.profiles);
    const active =
      payload.profiles.find((p) => p.id === payload.activeProfileId) ??
      payload.profiles[0];
    if (active) {
      safeSetJson(SYNCED_STORAGE_KEYS.userProfile, active);
    }
  }
  if (payload.activeProfileId) {
    safeSetStr(SYNCED_STORAGE_KEYS.activeFamilyId, payload.activeProfileId);
  }
  if (payload.partnerProfiles.length > 0) {
    safeSetJson(SYNCED_STORAGE_KEYS.savedPartners, payload.partnerProfiles);
  }
  if (payload.journalEntries.length > 0) {
    safeSetJson(SYNCED_STORAGE_KEYS.vedicJournal, payload.journalEntries);
  }
  if (payload.dashaReflections.length > 0) {
    safeSetJson(SYNCED_STORAGE_KEYS.dashaJournal, payload.dashaReflections);
  }
  if (payload.customVrats.length > 0) {
    safeSetJson(SYNCED_STORAGE_KEYS.customVrats, payload.customVrats);
  }
  if (payload.babyNameShortlist.length > 0) {
    safeSetJson(
      SYNCED_STORAGE_KEYS.babyNameShortlist,
      payload.babyNameShortlist
    );
  }

  const prefs = payload.preferences ?? {};
  safeSetJson(SYNCED_STORAGE_KEYS.appSettings, prefs.appSettings);
  safeSetStr(SYNCED_STORAGE_KEYS.theme, prefs.themeMode);
  safeSetStr(SYNCED_STORAGE_KEYS.language, prefs.languageMode);
  safeSetJson(SYNCED_STORAGE_KEYS.selectedCity, prefs.selectedCity);
  safeSetJson(SYNCED_STORAGE_KEYS.homepageConfig, prefs.homepageConfig);
  safeSetJson(SYNCED_STORAGE_KEYS.notifications, prefs.notifications);
  safeSetJson(SYNCED_STORAGE_KEYS.astrologyPrefs, prefs.astrologyPrefs);
  safeSetJson(SYNCED_STORAGE_KEYS.dashboardWidgets, prefs.dashboardWidgets);
  safeSetJson(SYNCED_STORAGE_KEYS.milanCouple, prefs.milanCouple);

  const sadhana = payload.sadhanaData ?? {};
  safeSetJson(SYNCED_STORAGE_KEYS.sadhanaTracker, sadhana.sadhanaTracker);
  safeSetJson(SYNCED_STORAGE_KEYS.bhaktiFavorites, sadhana.bhaktiFavorites);
  safeSetStr(SYNCED_STORAGE_KEYS.bhaktiFontSize, sadhana.bhaktiFontSize);
  safeSetStr(SYNCED_STORAGE_KEYS.sankalpGotra, sadhana.sankalpGotra);
  safeSetJson(
    SYNCED_STORAGE_KEYS.pinnedDashaRemedies,
    sadhana.pinnedDashaRemedies
  );
  safeSetJson(SYNCED_STORAGE_KEYS.remediesDone, sadhana.remediesDone);
  safeSetJson(SYNCED_STORAGE_KEYS.lalKitabChecked, sadhana.lalKitabChecked);
  safeSetJson(
    SYNCED_STORAGE_KEYS.homeRemediesChecked,
    sadhana.homeRemediesChecked
  );
  safeSetJson(SYNCED_STORAGE_KEYS.savedMuhurats, sadhana.savedMuhurats);
}

export function downloadBackupJsonFile(payload?: SuryaBackupPayload): SuryaBackupPayload {
  const data = payload ?? buildBackupPayloadFromLocal();
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const dateStamp = formatDateParam(new Date());
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `surya-panchang-backup-${dateStamp}.json`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  return data;
}
