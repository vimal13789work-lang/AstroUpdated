import type { User } from 'firebase/auth';
import {
  Unsubscribe,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { INDIAN_CITIES } from '../data/indianCities';
import {
  AstrologyPreferences,
  DEFAULT_ASTROLOGY_PREFERENCES,
  FamilyRelationHi,
  PinnedDashaBhuktiPair,
  STORAGE_ACTIVE_FAMILY_ID_KEY,
  STORAGE_ASTROLOGY_PREFS_KEY,
  STORAGE_FAMILY_PROFILES_KEY,
  STORAGE_MILAN_COUPLE_KEY,
  STORAGE_PINNED_DASHA_REMEDIES_KEY,
  STORAGE_REMEDIES_DONE_KEY,
  STORAGE_USER_PROFILE_KEY,
  SavedFamilyProfile,
  SharedMilanCoupleState,
} from '../context/UserProfileContext';
import {
  DEFAULT_HOMEPAGE_CONFIG,
  HomepageBlockConfigItem,
  mergeHomepageConfig,
} from '../types/homepageConfig';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NotificationPreferences,
  loadNotificationPrefs,
  saveNotificationPrefs,
} from './notifications';
import {
  BehaviourCheckInEntry,
  BehaviourMoodId,
  STORAGE_BEHAVIOUR_LOGS_KEY,
  loadBehaviourCheckIns,
} from './vedicBehaviour';
import {
  SadhanaHabitId,
  SadhanaProgressMap,
  VedicJournalCategory,
  VedicJournalEntry,
  loadSadhanaProgress,
  loadVedicJournal,
} from '../components/jyotish/sadhanaStorage';
import { detectDeviceLabel } from './backupAndSync';
import { OperationType, db, handleFirestoreError } from './firebase';
import { loadBodyScans } from './bodyScans';
import { isTimeTrust } from './birthTimeTrust';
import {
  applyRemoteAccuracyFeedback,
  getPendingAccuracyFeedback,
  markAccuracyFeedbackSynced,
  type ShastraFeedbackRecord,
} from './shastraCalibration';
import { EVENT_CLOUD_HYDRATED, EVENT_LOCAL_MUTATED, emitCloudHydrated, emitLocalMutation } from './syncEvents';
export { EVENT_CLOUD_HYDRATED, EVENT_LOCAL_MUTATED, emitCloudHydrated, emitLocalMutation };

// Custom browser events for seamless live React hydration & auto-sync without page reload

// Blueprint-synchronized regex & constant guards (verbatim with firebase-blueprint.json & firestore.rules)
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_STR_PATTERN = /^\d{2}:\d{2}$/;

const VALID_RELATIONS: FamilyRelationHi[] = [
  'स्वयं',
  'जीवनसाथी',
  'संतान',
  'माता',
  'पिता',
  'परिवारजन',
];
const VALID_MOODS: BehaviourMoodId[] = [
  'calm',
  'focused',
  'inspired',
  'reflective',
  'restless',
];
const VALID_JOURNAL_CATEGORIES: VedicJournalCategory[] = [
  'dasha',
  'sadhana',
  'gratitude',
  'intuition',
];
const VALID_HABITS: SadhanaHabitId[] = [
  'surya-arghya',
  'pranayama',
  'mantra-jap',
  'dhyana',
  'swadhyaya',
];
const VALID_LEAD_DAYS = new Set([1, 3, 7, 15]);
const VALID_CITY_IDS = new Set(INDIAN_CITIES.map((c) => c.id));

// LocalStorage keys synchronized across all 6 Firestore collections
const STORAGE_APP_SETTINGS_KEY = 'surya_panchang_app_settings_v1';
const STORAGE_THEME_KEY = 'surya_panchang_theme_v1';
const STORAGE_LANGUAGE_KEY = 'surya_panchang_language_v1';
const STORAGE_HOMEPAGE_CONFIG_KEY = 'surya_panchang_homepage_config_v2';
const STORAGE_CITY_KEY = 'astropi_selected_city_v1';
const STORAGE_BHAKTI_FAVS_KEY = 'surya_panchang_bhakti_favorites_v1';
const STORAGE_BHAKTI_FONT_KEY = 'surya_panchang_bhakti_fontsize_v1';
const STORAGE_SANKALP_GOTRA_KEY = 'surya_panchang_sankalp_gotra_v1';
const STORAGE_SADHANA_STREAK_KEY = 'astropi_sadhana_streak_v1';
const STORAGE_SADHANA_DAYS_KEY = 'astropi_sadhana_days_v1';
const STORAGE_DAILY_JAPA_KEY = 'astropi_daily_japa_v1';
const STORAGE_VEDIC_JOURNAL_KEY = 'astropi_vedic_journal_v1';

export interface CloudSyncSummary {
  profilesCount: number;
  partnersCount: number;
  behaviourCheckInsCount: number;
  vedicJournalsCount: number;
  sadhanaDaysCount: number;
  hasSettings: boolean;
  mergedFromCloudCount: number;
  pushedToCloudCount: number;
  bodyScansSynced?: number;
  accuracyFeedbackSynced?: number;
}


// ============================================================================
// DEFENSIVE PAYLOAD SANITIZERS (100% synchronized with firebase-blueprint.json)
// ============================================================================

function sanitizeId(raw: unknown, fallbackPrefix: string): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = str.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (cleaned.length > 0 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`.slice(0, 128);
}

function sanitizeStr(raw: unknown, maxLen: number, fallback = ''): string {
  const str = typeof raw === 'string' ? raw : fallback;
  return str.slice(0, maxLen);
}

function sanitizeDateKey(raw: unknown, fallback = '1995-08-15'): string {
  if (typeof raw === 'string' && DATE_KEY_PATTERN.test(raw)) return raw;
  return fallback;
}

function sanitizeTimeStr(raw: unknown, fallback = '07:30'): string {
  if (typeof raw === 'string' && TIME_STR_PATTERN.test(raw)) return raw;
  return fallback;
}

function sanitizeCityId(raw: unknown, fallback = 'varanasi'): string {
  if (typeof raw === 'string' && VALID_CITY_IDS.has(raw) && ID_PATTERN.test(raw)) {
    return raw.slice(0, 64);
  }
  return fallback;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : fallback;
  return Math.max(min, Math.min(max, n));
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore localStorage quota errors
  }
}

function safeWriteString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore localStorage quota errors
  }
}

function sanitizeBoundedStringList(raw: unknown, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((s) => s.slice(0, 128))
    )
  ).slice(0, maxLen);
}

function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// ============================================================================
// LOCAL SNAPSHOT READERS
// ============================================================================

interface LocalSnapshot {
  activeProfileId: string;
  profiles: SavedFamilyProfile[];
  milanCouple: SharedMilanCoupleState;
  behaviourLogs: BehaviourCheckInEntry[];
  vedicJournals: VedicJournalEntry[];
  sadhanaProgress: SadhanaProgressMap;
  sadhanaHomeDays: string[];
  dailyJapa: { dateKey: string; count: number } | null;
  settingsDoc: {
    themeMode: 'light' | 'dark';
    languageMode: 'hi' | 'en' | 'hinglish';
    connectionMode: 'offline' | 'online';
    onlineManualOnly: boolean;
    selectedCityId: string;
    sankalpGotra: string;
    bhaktiFontSize: 'sm' | 'md' | 'lg';
    homepageConfig: HomepageBlockConfigItem[];
    astrologyPrefs: AstrologyPreferences;
    notifications: {
      enabled: boolean;
      morningMode: 'sunrise' | 'brahma' | 'custom';
      customTime: string;
      includePanchangSummary: boolean;
      includeAbhijitAlert: boolean;
      includeRahuKaalAlert: boolean;
      includeFestivalAlert: boolean;
      includeGocharAlerts: boolean;
      includeDashaAlerts: boolean;
      astroLeadDays: 1 | 3 | 7 | 15;
    };
    bhaktiFavorites: string[];
    completedRemedyIds: string[];
    pinnedDashaKeys: string[];
  };
}

function readLocalSnapshot(): LocalSnapshot {
  const rawProfiles = safeReadJson<SavedFamilyProfile[]>(STORAGE_FAMILY_PROFILES_KEY, []);
  const profiles: SavedFamilyProfile[] = Array.isArray(rawProfiles)
    ? rawProfiles.slice(0, 25).map((p, idx) => ({
        id: sanitizeId(p?.id, `profile-${idx + 1}`),
        name: sanitizeStr(p?.name, 120, ''),
        relationHi: VALID_RELATIONS.includes(p?.relationHi) ? p.relationHi : 'परिवारजन',
        birthDateStr: sanitizeDateKey(p?.birthDateStr, '1995-08-15'),
        birthTimeStr: sanitizeTimeStr(p?.birthTimeStr, '07:30'),
        cityId: sanitizeCityId(p?.cityId, 'delhi'),
        gotra: sanitizeStr(p?.gotra, 64, ''),
        isDefault: Boolean(p?.isDefault),
        // यह सिर्फ़ फ़ोन में रहता है: क्लाउड के नियम नया खाना नहीं लेते
        ...(isTimeTrust(p?.timeTrust) ? { timeTrust: p.timeTrust } : {}),
      }))
    : [];

  const activeProfileId = sanitizeStr(
    localStorage.getItem(STORAGE_ACTIVE_FAMILY_ID_KEY) ?? profiles[0]?.id ?? 'profile-self',
    128,
    'profile-self'
  ).replace(/[^a-zA-Z0-9_-]/g, '_');

  const rawMilan = safeReadJson<Partial<SharedMilanCoupleState>>(STORAGE_MILAN_COUPLE_KEY, {});
  const milanCouple: SharedMilanCoupleState = {
    person1: {
      name: sanitizeStr(rawMilan.person1?.name, 120, 'आरव शर्मा'),
      birthDateStr: sanitizeDateKey(rawMilan.person1?.birthDateStr, '1995-08-15'),
      birthTimeStr: sanitizeTimeStr(rawMilan.person1?.birthTimeStr, '07:30'),
      cityId: sanitizeCityId(rawMilan.person1?.cityId, 'delhi'),
    },
    person2: {
      name: sanitizeStr(rawMilan.person2?.name, 120, 'अनन्या वर्मा'),
      birthDateStr: sanitizeDateKey(rawMilan.person2?.birthDateStr, '1997-04-22'),
      birthTimeStr: sanitizeTimeStr(rawMilan.person2?.birthTimeStr, '10:15'),
      cityId: sanitizeCityId(rawMilan.person2?.cityId, 'jaipur'),
    },
    useCustomPerson1: Boolean(rawMilan.useCustomPerson1),
  };

  const behaviourLogs = loadBehaviourCheckIns().slice(0, 120);
  const vedicJournals = loadVedicJournal().slice(0, 120);
  const sadhanaProgress = loadSadhanaProgress();
  const sadhanaHomeDays = safeReadJson<string[]>(STORAGE_SADHANA_DAYS_KEY, []).filter(
    (d) => typeof d === 'string' && DATE_KEY_PATTERN.test(d)
  );
  const rawDailyJapa = safeReadJson<{ dateKey?: string; count?: number } | null>(
    STORAGE_DAILY_JAPA_KEY,
    null
  );
  const dailyJapa =
    rawDailyJapa &&
    typeof rawDailyJapa.dateKey === 'string' &&
    DATE_KEY_PATTERN.test(rawDailyJapa.dateKey)
      ? {
          dateKey: rawDailyJapa.dateKey,
          count: clampInt(rawDailyJapa.count, 0, 108000, 0),
        }
      : null;

  const rawAppSettings = safeReadJson<{ mode?: string; onlineManualOnly?: boolean }>(
    STORAGE_APP_SETTINGS_KEY,
    { mode: 'offline', onlineManualOnly: false }
  );
  const rawTheme = localStorage.getItem(STORAGE_THEME_KEY);
  const rawLang = localStorage.getItem(STORAGE_LANGUAGE_KEY);
  const rawCity = localStorage.getItem(STORAGE_CITY_KEY);
  const rawFont = localStorage.getItem(STORAGE_BHAKTI_FONT_KEY);
  const rawGotra = localStorage.getItem(STORAGE_SANKALP_GOTRA_KEY);

  const rawHomepage = safeReadJson<unknown>(STORAGE_HOMEPAGE_CONFIG_KEY, null);
  const homepageConfig = rawHomepage
    ? mergeHomepageConfig(rawHomepage).slice(0, 25)
    : DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item }));

  const rawAstro = safeReadJson<Partial<AstrologyPreferences>>(
    STORAGE_ASTROLOGY_PREFS_KEY,
    DEFAULT_ASTROLOGY_PREFERENCES
  );
  const astrologyPrefs: AstrologyPreferences = {
    showLalKitabInKundali:
      typeof rawAstro.showLalKitabInKundali === 'boolean'
        ? rawAstro.showLalKitabInKundali
        : DEFAULT_ASTROLOGY_PREFERENCES.showLalKitabInKundali,
    showEasternAstrology:
      typeof rawAstro.showEasternAstrology === 'boolean'
        ? rawAstro.showEasternAstrology
        : DEFAULT_ASTROLOGY_PREFERENCES.showEasternAstrology,
    showAshtakavargaDetailedReport:
      typeof rawAstro.showAshtakavargaDetailedReport === 'boolean'
        ? rawAstro.showAshtakavargaDetailedReport
        : DEFAULT_ASTROLOGY_PREFERENCES.showAshtakavargaDetailedReport,
    showHomeRemediesChecklist:
      typeof rawAstro.showHomeRemediesChecklist === 'boolean'
        ? rawAstro.showHomeRemediesChecklist
        : DEFAULT_ASTROLOGY_PREFERENCES.showHomeRemediesChecklist,
    remedyFocusMode: rawAstro.remedyFocusMode === 'all' ? 'all' : 'weak-first',
  };

  const notifFull = loadNotificationPrefs();
  const notifications = {
    enabled: Boolean(notifFull.enabled),
    morningMode:
      notifFull.morningMode === 'brahma' || notifFull.morningMode === 'custom'
        ? notifFull.morningMode
        : ('sunrise' as const),
    customTime: sanitizeTimeStr(notifFull.customTime, '06:30'),
    includePanchangSummary: Boolean(notifFull.includePanchangSummary),
    includeAbhijitAlert: Boolean(notifFull.includeAbhijitAlert),
    includeRahuKaalAlert: Boolean(notifFull.includeRahuKaalAlert),
    includeFestivalAlert: Boolean(notifFull.includeFestivalAlert),
    includeGocharAlerts: Boolean(notifFull.includeGocharAlerts),
    includeDashaAlerts: Boolean(notifFull.includeDashaAlerts),
    astroLeadDays: VALID_LEAD_DAYS.has(notifFull.astroLeadDays)
      ? notifFull.astroLeadDays
      : (7 as const),
  };

  const bhaktiFavorites = sanitizeBoundedStringList(
    safeReadJson<unknown>(STORAGE_BHAKTI_FAVS_KEY, []),
    80
  );
  const completedRemedyIds = sanitizeBoundedStringList(
    safeReadJson<unknown>(STORAGE_REMEDIES_DONE_KEY, []),
    80
  );
  const rawPinned = safeReadJson<PinnedDashaBhuktiPair[]>(
    STORAGE_PINNED_DASHA_REMEDIES_KEY,
    []
  );
  const pinnedDashaKeys = sanitizeBoundedStringList(
    Array.isArray(rawPinned)
      ? rawPinned
          .filter(
            (p) =>
              p &&
              typeof p.mahaKey === 'string' &&
              typeof p.antarKey === 'string'
          )
          .map((p) => `${p.mahaKey}:${p.antarKey}`)
      : [],
    40
  );

  return {
    activeProfileId,
    profiles,
    milanCouple,
    behaviourLogs,
    vedicJournals,
    sadhanaProgress,
    sadhanaHomeDays,
    dailyJapa,
    settingsDoc: {
      themeMode: rawTheme === 'dark' ? 'dark' : 'light',
      languageMode:
        rawLang === 'en' || rawLang === 'hinglish' ? rawLang : 'hi',
      connectionMode: rawAppSettings.mode === 'online' ? 'online' : 'offline',
      onlineManualOnly: Boolean(rawAppSettings.onlineManualOnly),
      selectedCityId: sanitizeCityId(rawCity, 'varanasi'),
      sankalpGotra: sanitizeStr(rawGotra, 64, 'कश्यप'),
      bhaktiFontSize:
        rawFont === 'sm' || rawFont === 'lg' ? rawFont : 'md',
      homepageConfig,
      astrologyPrefs,
      notifications,
      bhaktiFavorites,
      completedRemedyIds,
      pinnedDashaKeys,
    },
  };
}

// ============================================================================
// FIRESTORE MASTER GATE & SUBCOLLECTION HELPERS
// ============================================================================

async function ensureUserAccountDoc(
  user: User,
  activeProfileId: string
): Promise<{ existed: boolean; cloudActiveProfileId: string }> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const displayName = sanitizeStr(user.displayName, 120, 'Surya Sadhak');
  const email = sanitizeStr(user.email, 254, '');
  const photoURL = sanitizeStr(user.photoURL, 512, '');
  const deviceLabel = sanitizeStr(detectDeviceLabel(), 80, 'Web Browser');
  const cleanActiveId = sanitizeStr(activeProfileId, 128, '').replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        userId: uid,
        displayName,
        email,
        photoURL,
        activeProfileId: cleanActiveId,
        deviceLabel,
        schemaVersion: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return { existed: false, cloudActiveProfileId: cleanActiveId };
  }

  const existingData = snap.data() as Record<string, unknown>;
  const cloudActiveId =
    typeof existingData.activeProfileId === 'string'
      ? existingData.activeProfileId
      : cleanActiveId;

  try {
    await updateDoc(userRef, {
      displayName,
      email,
      photoURL,
      activeProfileId: cleanActiveId || cloudActiveId,
      deviceLabel,
      schemaVersion: 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  return { existed: true, cloudActiveProfileId: cloudActiveId };
}

async function listOwnedSubcollection(
  uid: string,
  subcollectionName: string
): Promise<Map<string, Record<string, unknown>>> {
  const path = `users/${uid}/${subcollectionName}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollectionName),
      where('userId', '==', uid)
    );
    const snap = await getDocs(q);
    const map = new Map<string, Record<string, unknown>>();
    snap.forEach((docSnap) => {
      map.set(docSnap.id, docSnap.data() as Record<string, unknown>);
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function upsertProfileDoc(
  uid: string,
  profile: SavedFamilyProfile,
  existsInCloud: boolean
): Promise<void> {
  const cleanId = sanitizeId(profile.id, 'profile');
  const path = `users/${uid}/profiles/${cleanId}`;
  const ref = doc(db, 'users', uid, 'profiles', cleanId);
  const mutableFields = {
    name: sanitizeStr(profile.name, 120, ''),
    relationHi: VALID_RELATIONS.includes(profile.relationHi)
      ? profile.relationHi
      : 'परिवारजन',
    birthDateStr: sanitizeDateKey(profile.birthDateStr, '1995-08-15'),
    birthTimeStr: sanitizeTimeStr(profile.birthTimeStr, '07:30'),
    cityId: sanitizeCityId(profile.cityId, 'delhi'),
    gotra: sanitizeStr(profile.gotra, 64, ''),
    isDefault: Boolean(profile.isDefault),
    updatedAt: serverTimestamp(),
  };

  if (existsInCloud) {
    try {
      await updateDoc(ref, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        id: cleanId,
        userId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertPartnerDoc(
  uid: string,
  partnerId: string,
  role: 'person1' | 'person2' | 'saved',
  data: {
    name: string;
    birthDateStr: string;
    birthTimeStr: string;
    cityId: string;
    useCustomPerson1: boolean;
  },
  existsInCloud: boolean
): Promise<void> {
  const cleanId = sanitizeId(partnerId, 'partner');
  const path = `users/${uid}/partners/${cleanId}`;
  const ref = doc(db, 'users', uid, 'partners', cleanId);
  const mutableFields = {
    role,
    name: sanitizeStr(data.name, 120, ''),
    birthDateStr: sanitizeDateKey(data.birthDateStr, '1997-04-22'),
    birthTimeStr: sanitizeTimeStr(data.birthTimeStr, '10:15'),
    cityId: sanitizeCityId(data.cityId, 'jaipur'),
    useCustomPerson1: Boolean(data.useCustomPerson1),
    updatedAt: serverTimestamp(),
  };

  if (existsInCloud) {
    try {
      await updateDoc(ref, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        id: cleanId,
        userId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertBehaviourCheckInDoc(
  uid: string,
  entry: BehaviourCheckInEntry,
  existsInCloud: boolean
): Promise<void> {
  const cleanId = sanitizeId(entry.id, 'beh');
  const path = `users/${uid}/behaviourCheckIns/${cleanId}`;
  const ref = doc(db, 'users', uid, 'behaviourCheckIns', cleanId);

  if (existsInCloud) {
    try {
      await updateDoc(ref, {
        mood: VALID_MOODS.includes(entry.mood) ? entry.mood : 'calm',
        energy: clampInt(entry.energy, 1, 5, 3),
        focus: clampInt(entry.focus, 1, 5, 3),
        note: sanitizeStr(entry.note, 1000, ''),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        id: cleanId,
        userId: uid,
        dateKey: sanitizeDateKey(entry.dateKey, getLocalTodayKey()),
        createdAtIso: sanitizeStr(
          entry.createdAtIso,
          40,
          new Date().toISOString()
        ),
        mood: VALID_MOODS.includes(entry.mood) ? entry.mood : 'calm',
        energy: clampInt(entry.energy, 1, 5, 3),
        focus: clampInt(entry.focus, 1, 5, 3),
        note: sanitizeStr(entry.note, 1000, ''),
        tithiHi: sanitizeStr(entry.tithiHi, 64, ''),
        nakshatraHi: sanitizeStr(entry.nakshatraHi, 64, ''),
        pakshaHi: sanitizeStr(entry.pakshaHi, 64, ''),
        chandraRashiHi: sanitizeStr(entry.chandraRashiHi, 64, ''),
        mahadashaHi: sanitizeStr(entry.mahadashaHi, 64, ''),
        antardashaHi: sanitizeStr(entry.antardashaHi, 64, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertVedicJournalDoc(
  uid: string,
  entry: VedicJournalEntry,
  existsInCloud: boolean
): Promise<void> {
  const cleanId = sanitizeId(entry.id, 'vj');
  const path = `users/${uid}/vedicJournals/${cleanId}`;
  const ref = doc(db, 'users', uid, 'vedicJournals', cleanId);

  if (existsInCloud) {
    try {
      await updateDoc(ref, {
        category: VALID_JOURNAL_CATEGORIES.includes(entry.category)
          ? entry.category
          : 'sadhana',
        title: sanitizeStr(entry.title, 200, ''),
        body: sanitizeStr(entry.body, 4000, ''),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        id: cleanId,
        userId: uid,
        dateKey: sanitizeDateKey(entry.dateKey, getLocalTodayKey()),
        createdAtIso: sanitizeStr(
          entry.createdAtIso,
          40,
          new Date().toISOString()
        ),
        category: VALID_JOURNAL_CATEGORIES.includes(entry.category)
          ? entry.category
          : 'sadhana',
        title: sanitizeStr(entry.title, 200, ''),
        body: sanitizeStr(entry.body, 4000, ''),
        tithiHi: sanitizeStr(entry.tithiHi, 64, ''),
        nakshatraHi: sanitizeStr(entry.nakshatraHi, 64, ''),
        mahadashaHi: sanitizeStr(entry.mahadashaHi, 64, ''),
        antardashaHi: sanitizeStr(entry.antardashaHi, 64, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertSadhanaDayDoc(
  uid: string,
  dateKey: string,
  habits: SadhanaHabitId[],
  japaCount: number,
  homeLogged: boolean,
  existsInCloud: boolean
): Promise<void> {
  if (!DATE_KEY_PATTERN.test(dateKey)) return;
  const path = `users/${uid}/sadhanaDays/${dateKey}`;
  const ref = doc(db, 'users', uid, 'sadhanaDays', dateKey);
  const cleanHabits = Array.from(
    new Set(habits.filter((h): h is SadhanaHabitId => VALID_HABITS.includes(h)))
  ).slice(0, 5);
  const cleanJapa = clampInt(japaCount, 0, 108000, 0);

  if (existsInCloud) {
    try {
      await updateDoc(ref, {
        habits: cleanHabits,
        japaCount: cleanJapa,
        homeLogged: Boolean(homeLogged),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        dateKey,
        userId: uid,
        habits: cleanHabits,
        japaCount: cleanJapa,
        homeLogged: Boolean(homeLogged),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertSettingsDoc(
  uid: string,
  settingsDoc: LocalSnapshot['settingsDoc'],
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');

  const cleanHomepage = settingsDoc.homepageConfig.slice(0, 25).map((item) => ({
    id: sanitizeStr(item.id, 64, 'hero_panchang'),
    enabled: Boolean(item.enabled),
  }));

  const mutableFields = {
    themeMode: settingsDoc.themeMode,
    languageMode: settingsDoc.languageMode,
    connectionMode: settingsDoc.connectionMode,
    onlineManualOnly: Boolean(settingsDoc.onlineManualOnly),
    selectedCityId: sanitizeCityId(settingsDoc.selectedCityId, 'varanasi'),
    sankalpGotra: sanitizeStr(settingsDoc.sankalpGotra, 64, 'कश्यप'),
    bhaktiFontSize: settingsDoc.bhaktiFontSize,
    homepageConfig: cleanHomepage,
    astrologyPrefs: settingsDoc.astrologyPrefs,
    notifications: settingsDoc.notifications,
    bhaktiFavorites: sanitizeBoundedStringList(settingsDoc.bhaktiFavorites, 80),
    completedRemedyIds: sanitizeBoundedStringList(settingsDoc.completedRemedyIds, 80),
    pinnedDashaKeys: sanitizeBoundedStringList(settingsDoc.pinnedDashaKeys, 40),
    updatedAt: serverTimestamp(),
  };

  if (existsInCloud) {
    try {
      await updateDoc(ref, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        id: 'preferences',
        userId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

async function upsertBodyScanSummaryDoc(
  uid: string,
  profileId: string,
  existsInCloud: boolean
): Promise<boolean> {
  const cleanProfileId = sanitizeId(profileId, 'profile');
  const scans = loadBodyScans(profileId);
  if (!scans.palm && !scans.thumb && !scans.face) {
    return false;
  }

  const path = `users/${uid}/bodyScanSummaries/${cleanProfileId}`;
  const ref = doc(db, 'users', uid, 'bodyScanSummaries', cleanProfileId);
  const rawYava = scans.thumb?.yavaStatus;
  const thumbYavaStatus: 'clear' | 'partial' | 'none' | '' =
    rawYava === 'clear' || rawYava === 'partial' || rawYava === 'none' ? rawYava : '';

  const mutableFields = {
    palmHeadline: sanitizeStr(scans.palm?.headline ?? '', 160, ''),
    palmQualityScore: clampInt(scans.palm?.qualityScore ?? scans.palm?.imageQualityScore, 0, 100, 0),
    thumbPattern: sanitizeStr(scans.thumb?.primaryPattern ?? '', 64, ''),
    thumbYavaStatus,
    thumbQualityScore: clampInt(scans.thumb?.qualityScore ?? scans.thumb?.imageQualityScore, 0, 100, 0),
    faceHeadline: sanitizeStr(scans.face?.headlineEn || scans.face?.headlineHi || '', 160, ''),
    faceHarmonyScore: clampInt(scans.face?.overallHarmonyScore, 0, 100, 0),
    faceQualityScore: clampInt(scans.face?.qualityScore ?? scans.face?.imageQualityScore, 0, 100, 0),
    updatedIso: new Date().toISOString().slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  if (existsInCloud) {
    try {
      await updateDoc(ref, mutableFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        profileId: cleanProfileId,
        userId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return true;
}

async function upsertAccuracyFeedbackDoc(
  uid: string,
  rec: ShastraFeedbackRecord,
  existsInCloud: boolean
): Promise<string> {
  const cleanId = sanitizeId(rec.id, 'fb');
  const path = `users/${uid}/accuracyFeedback/${cleanId}`;
  const ref = doc(db, 'users', uid, 'accuracyFeedback', cleanId);
  const cleanNote = sanitizeStr(rec.note ?? '', 400, '');

  if (existsInCloud) {
    try {
      await updateDoc(ref, {
        matchedReality: Boolean(rec.matchedReality),
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const cleanSystemId = sanitizeId(rec.systemId, 'general').slice(0, 64);
    const cleanDomain = sanitizeStr(rec.domain, 64, 'general').trim() || 'general';
    const cleanProfileId = sanitizeStr(rec.profileId ?? '', 128, '');
    const recordedAtMs = clampInt(rec.timestamp, 0, 9_000_000_000_000, Date.now());
    try {
      await setDoc(ref, {
        id: cleanId,
        userId: uid,
        systemId: cleanSystemId,
        domain: cleanDomain,
        matchedReality: Boolean(rec.matchedReality),
        note: cleanNote,
        profileId: cleanProfileId,
        recordedAtMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return cleanId;
}

// ============================================================================
// HYDRATION HELPERS (Apply Cloud Preferences & Merged Entities to localStorage)
// ============================================================================

function applySettingsDocToLocal(cloudSettings: Record<string, unknown>): void {
  if (cloudSettings.themeMode === 'dark' || cloudSettings.themeMode === 'light') {
    safeWriteString(STORAGE_THEME_KEY, cloudSettings.themeMode);
  }
  if (
    cloudSettings.languageMode === 'hi' ||
    cloudSettings.languageMode === 'en' ||
    cloudSettings.languageMode === 'hinglish'
  ) {
    safeWriteString(STORAGE_LANGUAGE_KEY, cloudSettings.languageMode);
  }
  if (
    cloudSettings.connectionMode === 'offline' ||
    cloudSettings.connectionMode === 'online'
  ) {
    safeWriteJson(STORAGE_APP_SETTINGS_KEY, {
      mode: cloudSettings.connectionMode,
      onlineManualOnly: Boolean(cloudSettings.onlineManualOnly),
    });
  }
  if (
    typeof cloudSettings.selectedCityId === 'string' &&
    VALID_CITY_IDS.has(cloudSettings.selectedCityId)
  ) {
    safeWriteString(STORAGE_CITY_KEY, cloudSettings.selectedCityId);
  }
  if (typeof cloudSettings.sankalpGotra === 'string') {
    safeWriteString(STORAGE_SANKALP_GOTRA_KEY, cloudSettings.sankalpGotra.slice(0, 64));
  }
  if (
    cloudSettings.bhaktiFontSize === 'sm' ||
    cloudSettings.bhaktiFontSize === 'md' ||
    cloudSettings.bhaktiFontSize === 'lg'
  ) {
    safeWriteString(STORAGE_BHAKTI_FONT_KEY, cloudSettings.bhaktiFontSize);
  }
  if (Array.isArray(cloudSettings.homepageConfig)) {
    const mergedHome = mergeHomepageConfig(cloudSettings.homepageConfig);
    safeWriteJson(STORAGE_HOMEPAGE_CONFIG_KEY, mergedHome);
  }
  if (
    cloudSettings.astrologyPrefs &&
    typeof cloudSettings.astrologyPrefs === 'object'
  ) {
    safeWriteJson(STORAGE_ASTROLOGY_PREFS_KEY, cloudSettings.astrologyPrefs);
  }
  if (
    cloudSettings.notifications &&
    typeof cloudSettings.notifications === 'object'
  ) {
    const existingNotif = loadNotificationPrefs();
    const mergedNotif: NotificationPreferences = {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...existingNotif,
      ...(cloudSettings.notifications as Partial<NotificationPreferences>),
    };
    saveNotificationPrefs(mergedNotif);
  }
  if (Array.isArray(cloudSettings.bhaktiFavorites)) {
    safeWriteJson(
      STORAGE_BHAKTI_FAVS_KEY,
      sanitizeBoundedStringList(cloudSettings.bhaktiFavorites, 80)
    );
  }
  if (Array.isArray(cloudSettings.completedRemedyIds)) {
    safeWriteJson(
      STORAGE_REMEDIES_DONE_KEY,
      sanitizeBoundedStringList(cloudSettings.completedRemedyIds, 80)
    );
  }
  if (Array.isArray(cloudSettings.pinnedDashaKeys)) {
    const pairs = sanitizeBoundedStringList(cloudSettings.pinnedDashaKeys, 40)
      .map((k) => {
        const [mahaKey, antarKey] = k.split(':');
        return mahaKey && antarKey ? { mahaKey, antarKey } : null;
      })
      .filter(Boolean);
    safeWriteJson(STORAGE_PINNED_DASHA_REMEDIES_KEY, pairs);
  }
}

// ============================================================================
// PUBLIC SYNC OPERATIONS (Merge, Push, Pull, Live Settings Listener)
// ============================================================================

export type SyncDirectionMode = 'merge' | 'push' | 'pull';

export async function runCloudSync(
  user: User,
  mode: SyncDirectionMode = 'merge'
): Promise<CloudSyncSummary> {
  const uid = user.uid;
  const local = readLocalSnapshot();

  // Step 1 (Master Gate): Ensure /users/{uid} exists before accessing any subcollection
  const { cloudActiveProfileId } = await ensureUserAccountDoc(
    user,
    local.activeProfileId
  );

  // Step 2: Fetch existing cloud state across all 8 subcollections in parallel
  const [
    cloudProfilesMap,
    cloudPartnersMap,
    cloudBehaviourMap,
    cloudJournalsMap,
    cloudSadhanaMap,
    cloudSettingsMap,
    cloudBodyScansMap,
    cloudAccuracyFeedbackMap,
  ] = await Promise.all([
    listOwnedSubcollection(uid, 'profiles'),
    listOwnedSubcollection(uid, 'partners'),
    listOwnedSubcollection(uid, 'behaviourCheckIns'),
    listOwnedSubcollection(uid, 'vedicJournals'),
    listOwnedSubcollection(uid, 'sadhanaDays'),
    listOwnedSubcollection(uid, 'settings'),
    listOwnedSubcollection(uid, 'bodyScanSummaries'),
    listOwnedSubcollection(uid, 'accuracyFeedback'),
  ]);

  let mergedFromCloudCount = 0;
  let pushedToCloudCount = 0;
  let bodyScansSynced = 0;
  let accuracyFeedbackSynced = 0;

  // --- 1. USER & FAMILY BIRTH PROFILES ---
  const mergedProfilesById = new Map<string, SavedFamilyProfile>();
  const localHasOnlyDefault =
    local.profiles.length <= 1 && Boolean(local.profiles[0]?.isDefault);

  if (mode !== 'push') {
    cloudProfilesMap.forEach((docData, docId) => {
      mergedProfilesById.set(docId, {
        id: docId,
        name: sanitizeStr(docData.name, 120, ''),
        relationHi: VALID_RELATIONS.includes(docData.relationHi as FamilyRelationHi)
          ? (docData.relationHi as FamilyRelationHi)
          : 'परिवारजन',
        birthDateStr: sanitizeDateKey(docData.birthDateStr, '1995-08-15'),
        birthTimeStr: sanitizeTimeStr(docData.birthTimeStr, '07:30'),
        cityId: sanitizeCityId(docData.cityId, 'delhi'),
        gotra: sanitizeStr(docData.gotra, 64, ''),
        isDefault: Boolean(docData.isDefault),
      });
    });
  }

  for (const lp of local.profiles) {
    const cloudMatch = mergedProfilesById.get(lp.id);
    if (mode === 'pull' && cloudMatch) {
      // क्लाउड वाला रखें, पर जन्म वही हो तो 'समय कितना पक्का' का जवाब न खोए
      if (lp.timeTrust && lp.birthDateStr === cloudMatch.birthDateStr && lp.birthTimeStr === cloudMatch.birthTimeStr) cloudMatch.timeTrust = lp.timeTrust;
      continue;
    }
    if (mode === 'merge' && localHasOnlyDefault && cloudProfilesMap.size > 0 && lp.isDefault) {
      // Do not overwrite user's saved cloud profiles with an untouched fresh-device default
      continue;
    }
    mergedProfilesById.set(lp.id, lp);
  }

  const finalProfiles = Array.from(mergedProfilesById.values()).slice(0, 25);
  if (mode !== 'push') {
    for (const p of finalProfiles) {
      if (!local.profiles.some((lp) => lp.id === p.id)) mergedFromCloudCount += 1;
    }
  }
  if (finalProfiles.length > 0 && mode !== 'push') {
    safeWriteJson(STORAGE_FAMILY_PROFILES_KEY, finalProfiles);
    const chosenActiveId =
      finalProfiles.some((p) => p.id === local.activeProfileId) && !localHasOnlyDefault
        ? local.activeProfileId
        : finalProfiles.some((p) => p.id === cloudActiveProfileId)
          ? cloudActiveProfileId
          : finalProfiles[0].id;
    safeWriteString(STORAGE_ACTIVE_FAMILY_ID_KEY, chosenActiveId);
    const activeObj =
      finalProfiles.find((p) => p.id === chosenActiveId) ?? finalProfiles[0];
    safeWriteJson(STORAGE_USER_PROFILE_KEY, {
      name: activeObj.name,
      birthDateStr: activeObj.birthDateStr,
      birthTimeStr: activeObj.birthTimeStr,
      cityId: activeObj.cityId,
      gotra: activeObj.gotra ?? '',
      isDefault: Boolean(activeObj.isDefault),
    });
  }

  if (mode !== 'pull') {
    for (const p of finalProfiles) {
      await upsertProfileDoc(uid, p, cloudProfilesMap.has(p.id));
      pushedToCloudCount += 1;
    }
  }

  // --- 2. PARTNER PROFILES (GUNA MILAN) ---
  const cloudP1 = cloudPartnersMap.get('milan-person1');
  const cloudP2 = cloudPartnersMap.get('milan-person2');
  let finalMilan: SharedMilanCoupleState = local.milanCouple;

  if ((mode === 'pull' || (mode === 'merge' && cloudP2 && !localStorage.getItem(STORAGE_MILAN_COUPLE_KEY))) && (cloudP1 || cloudP2)) {
    finalMilan = {
      person1: cloudP1
        ? {
            name: sanitizeStr(cloudP1.name, 120, local.milanCouple.person1.name),
            birthDateStr: sanitizeDateKey(cloudP1.birthDateStr, local.milanCouple.person1.birthDateStr),
            birthTimeStr: sanitizeTimeStr(cloudP1.birthTimeStr, local.milanCouple.person1.birthTimeStr),
            cityId: sanitizeCityId(cloudP1.cityId, local.milanCouple.person1.cityId),
          }
        : local.milanCouple.person1,
      person2: cloudP2
        ? {
            name: sanitizeStr(cloudP2.name, 120, local.milanCouple.person2.name),
            birthDateStr: sanitizeDateKey(cloudP2.birthDateStr, local.milanCouple.person2.birthDateStr),
            birthTimeStr: sanitizeTimeStr(cloudP2.birthTimeStr, local.milanCouple.person2.birthTimeStr),
            cityId: sanitizeCityId(cloudP2.cityId, local.milanCouple.person2.cityId),
          }
        : local.milanCouple.person2,
      useCustomPerson1: Boolean(cloudP1?.useCustomPerson1 ?? cloudP2?.useCustomPerson1 ?? false),
    };
    safeWriteJson(STORAGE_MILAN_COUPLE_KEY, finalMilan);
    mergedFromCloudCount += 1;
  }

  if (mode !== 'pull') {
    await upsertPartnerDoc(
      uid,
      'milan-person1',
      'person1',
      { ...finalMilan.person1, useCustomPerson1: finalMilan.useCustomPerson1 },
      cloudPartnersMap.has('milan-person1')
    );
    await upsertPartnerDoc(
      uid,
      'milan-person2',
      'person2',
      { ...finalMilan.person2, useCustomPerson1: finalMilan.useCustomPerson1 },
      cloudPartnersMap.has('milan-person2')
    );
    pushedToCloudCount += 2;
  }

  // --- 3. BEHAVIOUR & MOOD CHECK-INS ---
  const mergedBehaviourById = new Map<string, BehaviourCheckInEntry>();
  if (mode !== 'push') {
    cloudBehaviourMap.forEach((docData, docId) => {
      mergedBehaviourById.set(docId, {
        id: docId,
        dateKey: sanitizeDateKey(docData.dateKey, getLocalTodayKey()),
        createdAtIso: sanitizeStr(docData.createdAtIso, 40, new Date().toISOString()),
        mood: VALID_MOODS.includes(docData.mood as BehaviourMoodId)
          ? (docData.mood as BehaviourMoodId)
          : 'calm',
        energy: clampInt(docData.energy, 1, 5, 3),
        focus: clampInt(docData.focus, 1, 5, 3),
        note: sanitizeStr(docData.note, 1000, ''),
        tithiHi: sanitizeStr(docData.tithiHi, 64, ''),
        nakshatraHi: sanitizeStr(docData.nakshatraHi, 64, ''),
        pakshaHi: sanitizeStr(docData.pakshaHi, 64, ''),
        chandraRashiHi: sanitizeStr(docData.chandraRashiHi, 64, ''),
        mahadashaHi: sanitizeStr(docData.mahadashaHi, 64, ''),
        antardashaHi: sanitizeStr(docData.antardashaHi, 64, ''),
      });
    });
  }

  for (const lb of local.behaviourLogs) {
    const cleanId = sanitizeId(lb.id, 'beh');
    if (mode === 'pull' && mergedBehaviourById.has(cleanId)) continue;
    mergedBehaviourById.set(cleanId, { ...lb, id: cleanId });
  }

  const finalBehaviour = Array.from(mergedBehaviourById.values())
    .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''))
    .slice(0, 120);

  if (mode !== 'push') {
    for (const item of finalBehaviour) {
      if (!local.behaviourLogs.some((lb) => sanitizeId(lb.id, 'beh') === item.id)) {
        mergedFromCloudCount += 1;
      }
    }
    safeWriteJson(STORAGE_BEHAVIOUR_LOGS_KEY, finalBehaviour);
  }
  if (mode !== 'pull') {
    for (const entry of finalBehaviour) {
      if (mode === 'push' || !cloudBehaviourMap.has(entry.id)) {
        await upsertBehaviourCheckInDoc(uid, entry, cloudBehaviourMap.has(entry.id));
        pushedToCloudCount += 1;
      }
    }
  }

  // --- 4. VEDIC REFLECTION JOURNALS ---
  const mergedJournalsById = new Map<string, VedicJournalEntry>();
  if (mode !== 'push') {
    cloudJournalsMap.forEach((docData, docId) => {
      mergedJournalsById.set(docId, {
        id: docId,
        dateKey: sanitizeDateKey(docData.dateKey, getLocalTodayKey()),
        createdAtIso: sanitizeStr(docData.createdAtIso, 40, new Date().toISOString()),
        category: VALID_JOURNAL_CATEGORIES.includes(
          docData.category as VedicJournalCategory
        )
          ? (docData.category as VedicJournalCategory)
          : 'sadhana',
        title: sanitizeStr(docData.title, 200, ''),
        body: sanitizeStr(docData.body, 4000, ''),
        tithiHi: sanitizeStr(docData.tithiHi, 64, ''),
        nakshatraHi: sanitizeStr(docData.nakshatraHi, 64, ''),
        mahadashaHi: sanitizeStr(docData.mahadashaHi, 64, ''),
        antardashaHi: sanitizeStr(docData.antardashaHi, 64, ''),
      });
    });
  }

  for (const lj of local.vedicJournals) {
    const cleanId = sanitizeId(lj.id, 'vj');
    if (mode === 'pull' && mergedJournalsById.has(cleanId)) continue;
    mergedJournalsById.set(cleanId, { ...lj, id: cleanId });
  }

  const finalJournals = Array.from(mergedJournalsById.values())
    .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''))
    .slice(0, 120);

  if (mode !== 'push') {
    for (const item of finalJournals) {
      if (!local.vedicJournals.some((lj) => sanitizeId(lj.id, 'vj') === item.id)) {
        mergedFromCloudCount += 1;
      }
    }
    safeWriteJson(STORAGE_VEDIC_JOURNAL_KEY, finalJournals);
  }
  if (mode !== 'pull') {
    for (const entry of finalJournals) {
      if (mode === 'push' || !cloudJournalsMap.has(entry.id)) {
        await upsertVedicJournalDoc(uid, entry, cloudJournalsMap.has(entry.id));
        pushedToCloudCount += 1;
      }
    }
  }

  // --- 5. SADHANA STREAK DAYS ---
  const mergedSadhana = new Map<
    string,
    { habits: Set<SadhanaHabitId>; japaCount: number; homeLogged: boolean }
  >();

  const ensureDay = (dk: string) => {
    let rec = mergedSadhana.get(dk);
    if (!rec) {
      rec = { habits: new Set<SadhanaHabitId>(), japaCount: 0, homeLogged: false };
      mergedSadhana.set(dk, rec);
    }
    return rec;
  };

  if (mode !== 'push') {
    cloudSadhanaMap.forEach((docData, dateKey) => {
      if (!DATE_KEY_PATTERN.test(dateKey)) return;
      const rec = ensureDay(dateKey);
      if (Array.isArray(docData.habits)) {
        for (const h of docData.habits) {
          if (typeof h === 'string' && VALID_HABITS.includes(h as SadhanaHabitId)) {
            rec.habits.add(h as SadhanaHabitId);
          }
        }
      }
      rec.japaCount = Math.max(rec.japaCount, clampInt(docData.japaCount, 0, 108000, 0));
      rec.homeLogged = rec.homeLogged || Boolean(docData.homeLogged);
    });
  }

  for (const [dateKey, habits] of Object.entries(local.sadhanaProgress)) {
    if (!DATE_KEY_PATTERN.test(dateKey) || !Array.isArray(habits)) continue;
    const rec = ensureDay(dateKey);
    for (const h of habits) {
      if (VALID_HABITS.includes(h)) rec.habits.add(h);
    }
  }
  for (const dk of local.sadhanaHomeDays) {
    ensureDay(dk).homeLogged = true;
  }
  if (local.dailyJapa && local.dailyJapa.count > 0) {
    const rec = ensureDay(local.dailyJapa.dateKey);
    rec.japaCount = Math.max(rec.japaCount, local.dailyJapa.count);
  }

  const finalSadhanaProgress: SadhanaProgressMap = {};
  const finalHomeDays: string[] = [];
  const todayKey = getLocalTodayKey();
  let todayJapa = local.dailyJapa?.dateKey === todayKey ? local.dailyJapa.count : 0;

  mergedSadhana.forEach((rec, dateKey) => {
    const habitList = Array.from(rec.habits).slice(0, 5);
    if (habitList.length > 0) {
      finalSadhanaProgress[dateKey] = habitList;
    }
    if (rec.homeLogged) {
      finalHomeDays.push(dateKey);
    }
    if (dateKey === todayKey && rec.japaCount > todayJapa) {
      todayJapa = rec.japaCount;
    }
  });

  if (mode !== 'push') {
    cloudSadhanaMap.forEach((_v, dk) => {
      if (!local.sadhanaProgress[dk] && !local.sadhanaHomeDays.includes(dk)) {
        mergedFromCloudCount += 1;
      }
    });
    safeWriteJson(STORAGE_SADHANA_STREAK_KEY, finalSadhanaProgress);
    safeWriteJson(STORAGE_SADHANA_DAYS_KEY, Array.from(new Set(finalHomeDays)).sort());
    if (todayJapa > 0) {
      safeWriteJson(STORAGE_DAILY_JAPA_KEY, { dateKey: todayKey, count: todayJapa });
    }
  }

  if (mode !== 'pull') {
    const recentDates = Array.from(mergedSadhana.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 90);
    for (const [dateKey, rec] of recentDates) {
      const habitList = Array.from(rec.habits).slice(0, 5);
      if (habitList.length === 0 && rec.japaCount === 0 && !rec.homeLogged) continue;
      await upsertSadhanaDayDoc(
        uid,
        dateKey,
        habitList,
        rec.japaCount,
        rec.homeLogged,
        cloudSadhanaMap.has(dateKey)
      );
      pushedToCloudCount += 1;
    }
  }

  // --- 6. HOMEPAGE & APP SETTINGS ---
  const cloudSettings = cloudSettingsMap.get('preferences');
  let hasSettings = Boolean(cloudSettings);

  if (mode === 'pull' && cloudSettings) {
    applySettingsDocToLocal(cloudSettings);
    mergedFromCloudCount += 1;
  } else if (mode === 'merge') {
    if (cloudSettings && !localStorage.getItem(STORAGE_HOMEPAGE_CONFIG_KEY)) {
      applySettingsDocToLocal(cloudSettings);
      mergedFromCloudCount += 1;
    } else {
      await upsertSettingsDoc(uid, local.settingsDoc, Boolean(cloudSettings));
      hasSettings = true;
      pushedToCloudCount += 1;
    }
  } else if (mode === 'push') {
    await upsertSettingsDoc(uid, local.settingsDoc, Boolean(cloudSettings));
    hasSettings = true;
    pushedToCloudCount += 1;
  }

  // --- 7. COMPACT BODY SCAN SUMMARIES (No raw image blobs) ---
  if (mode !== 'pull') {
    const profileIdsToSync = Array.from(
      new Set<string>([
        ...finalProfiles.map((p) => p.id),
        ...(local.activeProfileId ? [local.activeProfileId] : []),
      ])
    ).slice(0, 25);

    for (const pid of profileIdsToSync) {
      const cleanPid = sanitizeId(pid, 'profile');
      const synced = await upsertBodyScanSummaryDoc(
        uid,
        pid,
        cloudBodyScansMap.has(cleanPid)
      );
      if (synced) {
        bodyScansSynced += 1;
        pushedToCloudCount += 1;
      }
    }
  }

  // --- 8. SHASTRA ACCURACY CALIBRATION FEEDBACK ---
  if (mode !== 'push' && cloudAccuracyFeedbackMap.size > 0) {
    const remoteRecords: ShastraFeedbackRecord[] = [];
    cloudAccuracyFeedbackMap.forEach((docData, docId) => {
      remoteRecords.push({
        id: docId,
        systemId: sanitizeId(docData.systemId, 'general').slice(0, 64),
        domain: sanitizeStr(docData.domain, 64, 'general') || 'general',
        matchedReality: Boolean(docData.matchedReality),
        note: sanitizeStr(docData.note, 400, ''),
        profileId: sanitizeStr(docData.profileId, 128, ''),
        timestamp: clampInt(docData.recordedAtMs, 0, 9_000_000_000_000, Date.now()),
        syncedToCloud: true,
      });
    });
    const pendingBeforeIds = new Set(getPendingAccuracyFeedback().map((r) => r.id));
    applyRemoteAccuracyFeedback(remoteRecords);
    for (const rec of remoteRecords) {
      if (!pendingBeforeIds.has(rec.id)) {
        mergedFromCloudCount += 1;
      }
    }
  }

  if (mode !== 'pull') {
    const pendingFeedback = getPendingAccuracyFeedback().slice(0, 40);
    const pushedFeedbackIds: string[] = [];
    for (const fb of pendingFeedback) {
      const cleanFbId = sanitizeId(fb.id, 'fb');
      if (mode === 'push' || !cloudAccuracyFeedbackMap.has(cleanFbId)) {
        await upsertAccuracyFeedbackDoc(
          uid,
          fb,
          cloudAccuracyFeedbackMap.has(cleanFbId)
        );
        pushedFeedbackIds.push(fb.id);
        accuracyFeedbackSynced += 1;
        pushedToCloudCount += 1;
      } else {
        pushedFeedbackIds.push(fb.id);
      }
    }
    if (pushedFeedbackIds.length > 0) {
      markAccuracyFeedbackSynced(pushedFeedbackIds);
    }
  }

  if (mode !== 'push') {
    emitCloudHydrated();
  }

  return {
    profilesCount: finalProfiles.length,
    partnersCount: 2,
    behaviourCheckInsCount: finalBehaviour.length,
    vedicJournalsCount: finalJournals.length,
    sadhanaDaysCount: mergedSadhana.size,
    hasSettings,
    mergedFromCloudCount,
    pushedToCloudCount,
    bodyScansSynced,
    accuracyFeedbackSynced,
  };
}

/**
 * Attaches a live Firestore listener on the owner's settings/preferences doc
 * only when auth is ready and user is signed in.
 */
export function subscribeToCloudSettings(
  uid: string,
  onRemoteUpdate: () => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, 'users', uid, 'settings', 'preferences');
  let isFirstSnapshot = true;

  return onSnapshot(
    ref,
    (snapshot) => {
      if (isFirstSnapshot) {
        isFirstSnapshot = false;
        return;
      }
      if (!snapshot.metadata.hasPendingWrites && snapshot.exists()) {
        onRemoteUpdate();
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}
