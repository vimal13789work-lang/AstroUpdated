import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User } from 'firebase/auth';
import type { CloudSyncSummary, SyncDirectionMode } from '../lib/cloudSyncService';
import { EVENT_LOCAL_MUTATED } from '../lib/syncEvents';

// Firebase SDK is loaded lazily (separate chunk) so the first screen opens faster.
let firebaseClientPromise: Promise<typeof import('../lib/firebaseClient')> | null = null;
import { CLOUD_LOGIN_ENABLED } from '../lib/featureFlags';

function loadFirebase() {
  if (!firebaseClientPromise) {
    firebaseClientPromise = import('../lib/firebaseClient').catch((err) => {
      firebaseClientPromise = null; // allow retry (e.g. offline at first load)
      throw err;
    });
  }
  return firebaseClientPromise;
}

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
export type SyncScheduleMode = 'manual' | 'interval_3m';

export const AUTO_SYNC_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes

const STORAGE_AUTO_SYNC_KEY = 'astropi_cloud_autosync_v1';
const STORAGE_SYNC_SCHEDULE_KEY = 'astropi_cloud_sync_schedule_v1';
const STORAGE_LAST_SYNCED_KEY = 'astropi_cloud_last_synced_v1';
const STORAGE_PENDING_CHANGES_KEY = 'astropi_cloud_pending_changes_v1';
const STORAGE_LAST_MUTATION_KEY = 'astropi_cloud_last_mutation_v1';

function loadSyncScheduleMode(): SyncScheduleMode {
  try {
    const raw = localStorage.getItem(STORAGE_SYNC_SCHEDULE_KEY);
    if (raw === 'manual' || raw === 'interval_3m') {
      return raw;
    }
    const legacy = localStorage.getItem(STORAGE_AUTO_SYNC_KEY);
    if (legacy === 'false') return 'manual';
  } catch {
    // ignore
  }
  return 'interval_3m';
}

function saveSyncScheduleMode(mode: SyncScheduleMode): void {
  try {
    localStorage.setItem(STORAGE_SYNC_SCHEDULE_KEY, mode);
    localStorage.setItem(STORAGE_AUTO_SYNC_KEY, String(mode === 'interval_3m'));
  } catch {
    // ignore
  }
}

function loadPendingChangesCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_PENDING_CHANGES_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function savePendingChangesCount(count: number): void {
  try {
    if (count <= 0) {
      localStorage.removeItem(STORAGE_PENDING_CHANGES_KEY);
    } else {
      localStorage.setItem(STORAGE_PENDING_CHANGES_KEY, String(count));
    }
  } catch {
    // ignore
  }
}

function loadLastLocalMutationAt(): string | null {
  try {
    return localStorage.getItem(STORAGE_LAST_MUTATION_KEY);
  } catch {
    return null;
  }
}

function saveLastLocalMutationAt(iso: string | null): void {
  try {
    if (!iso) {
      localStorage.removeItem(STORAGE_LAST_MUTATION_KEY);
    } else {
      localStorage.setItem(STORAGE_LAST_MUTATION_KEY, iso);
    }
  } catch {
    // ignore
  }
}

interface CloudSyncContextValue {
  user: User | null;
  authReady: boolean;
  isSignedIn: boolean;
  isOnlineNetwork: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  nextScheduledSyncAt: string | null;
  pendingChangesCount: number;
  lastLocalMutationAt: string | null;
  isAutoSyncQueued: boolean;
  syncSummary: CloudSyncSummary | null;
  syncScheduleMode: SyncScheduleMode;
  setSyncScheduleMode: (mode: SyncScheduleMode) => void;
  autoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  errorMessage: string | null;
  quotaUpgradeUrl: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  syncNow: () => Promise<void>;
  pushLocalToCloud: () => Promise<void>;
  pullCloudToLocal: () => Promise<void>;
}

const CloudSyncContext = createContext<CloudSyncContextValue | null>(null);

export const CloudSyncProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOnlineNetwork, setIsOnlineNetwork] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_LAST_SYNCED_KEY);
    } catch {
      return null;
    }
  });
  const [nextScheduledSyncAt, setNextScheduledSyncAt] = useState<string | null>(null);
  const [pendingChangesCount, setPendingChangesCount] = useState<number>(() =>
    loadPendingChangesCount()
  );
  const [lastLocalMutationAt, setLastLocalMutationAt] = useState<string | null>(() =>
    loadLastLocalMutationAt()
  );
  const [syncSummary, setSyncSummary] = useState<CloudSyncSummary | null>(null);
  const [syncScheduleMode, setSyncScheduleModeState] = useState<SyncScheduleMode>(() =>
    loadSyncScheduleMode()
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quotaUpgradeUrl, setQuotaUpgradeUrl] = useState<string | null>(null);

  const autoSyncEnabled = syncScheduleMode === 'interval_3m';

  const syncInFlightRef = useRef(false);
  const initialUserSyncedRef = useRef<string | null>(null);
  const scheduleTimerRef = useRef<number | null>(null);
  const mutationSequenceRef = useRef(0);
  const lastMutationBurstMsRef = useRef(0);
  const pendingChangesRef = useRef(pendingChangesCount);
  const syncScheduleModeRef = useRef<SyncScheduleMode>(syncScheduleMode);

  useEffect(() => {
    pendingChangesRef.current = pendingChangesCount;
  }, [pendingChangesCount]);

  useEffect(() => {
    syncScheduleModeRef.current = syncScheduleMode;
  }, [syncScheduleMode]);

  const setSyncScheduleMode = useCallback((mode: SyncScheduleMode) => {
    syncScheduleModeRef.current = mode;
    setSyncScheduleModeState(mode);
    saveSyncScheduleMode(mode);
  }, []);

  const setAutoSyncEnabled = useCallback(
    (enabled: boolean) => {
      setSyncScheduleMode(enabled ? 'interval_3m' : 'manual');
    },
    [setSyncScheduleMode]
  );

  const clearError = useCallback(() => {
    setErrorMessage(null);
    setQuotaUpgradeUrl(null);
  }, []);

  const executeSync = useCallback(
    async (targetUser: User | null, mode: SyncDirectionMode) => {
      if (!targetUser) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      if (syncInFlightRef.current) return;

      syncInFlightRef.current = true;
      setSyncStatus('syncing');
      setErrorMessage(null);
      setQuotaUpgradeUrl(null);

      const sequenceAtStart = mutationSequenceRef.current;

      try {
        const fb = await loadFirebase();
        const summary = await fb.runCloudSync(targetUser, mode);
        const nowIso = new Date().toISOString();
        setSyncSummary(summary);
        setLastSyncedAt(nowIso);
        setSyncStatus('synced');

        // Clear pending count on push/merge if no newer local mutation happened during upload
        if (mode === 'push' || mode === 'merge') {
          const addedWhileSyncing = Math.max(
            0,
            mutationSequenceRef.current - sequenceAtStart
          );
          pendingChangesRef.current = addedWhileSyncing;
          setPendingChangesCount(addedWhileSyncing);
          savePendingChangesCount(addedWhileSyncing);
          if (addedWhileSyncing === 0) {
            setLastLocalMutationAt(null);
            saveLastLocalMutationAt(null);
          }
        }

        try {
          localStorage.setItem(STORAGE_LAST_SYNCED_KEY, nowIso);
        } catch {
          // ignore
        }
      } catch (error) {
        setSyncStatus('error');
        const fb = await loadFirebase().catch(() => null);
        if (fb && fb.isFirestoreQuotaError(error)) {
          setQuotaUpgradeUrl(fb.getFirestoreUpgradeUrl());
          setErrorMessage(
            'Firestore daily free-tier quota exceeded. Your data remains safely stored locally and quota resets tomorrow.'
          );
        } else {
          const msg =
            error instanceof Error
              ? error.message
              : 'Cloud sync encountered an error. Local data remains intact.';
          setErrorMessage(
            msg.length > 220
              ? 'Cloud sync paused due to a network or permission error. Your local data is completely safe.'
              : msg
          );
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    []
  );

  // Track local mutations locally without triggering immediate network syncs
  useEffect(() => {
    const handleAnyLocalMutation = () => {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      setLastLocalMutationAt(nowIso);
      saveLastLocalMutationAt(nowIso);

      // Coalesce multi-key writes dispatched within 200ms of a single user action into 1 pending change
      if (nowMs - lastMutationBurstMsRef.current >= 200) {
        lastMutationBurstMsRef.current = nowMs;
        mutationSequenceRef.current += 1;
        setPendingChangesCount((prev) => {
          const next = prev + 1;
          pendingChangesRef.current = next;
          savePendingChangesCount(next);
          return next;
        });
      }
    };
    window.addEventListener(EVENT_LOCAL_MUTATED, handleAnyLocalMutation);
    return () => {
      window.removeEventListener(EVENT_LOCAL_MUTATED, handleAnyLocalMutation);
    };
  }, []);

  // Track browser online/offline transitions without forcing immediate sync bursts
  useEffect(() => {
    const handleOnline = () => {
      setIsOnlineNetwork(true);
      setSyncStatus((prev) => (prev === 'offline' ? 'idle' : prev));
    };
    const handleOffline = () => {
      setIsOnlineNetwork(false);
      setNextScheduledSyncAt(null);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen to Firebase Auth state (only initial merge if in 3-minute auto mode; manual mode stays strictly manual)
  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | null = null;
    if (!CLOUD_LOGIN_ENABLED) {
      // Login अभी बंद है — Firebase auth लोड नहीं करना
      setAuthReady(true);
      return;
    }
    loadFirebase()
      .then((fb) => {
        if (cancelled) return;
        unsub = fb.onAuthStateChanged(fb.auth, (firebaseUser) => {
          setUser(firebaseUser);
          setAuthReady(true);
          if (!firebaseUser) {
            initialUserSyncedRef.current = null;
            setNextScheduledSyncAt(null);
            setSyncStatus(
              typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle'
            );
            return;
          }
          if (initialUserSyncedRef.current !== firebaseUser.uid) {
            initialUserSyncedRef.current = firebaseUser.uid;
            if (typeof navigator !== 'undefined' && !navigator.onLine) {
              setSyncStatus('offline');
            } else if (syncScheduleModeRef.current === 'interval_3m') {
              void executeSync(firebaseUser, 'merge');
            } else {
              setSyncStatus('idle');
            }
          }
        });
      })
      .catch(() => {
        // Firebase could not load (offline / blocked). App keeps working locally.
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [executeSync]);

  // Strict 3-minute background sync timer when enabled — ONLY runs when local changes are pending
  useEffect(() => {
    if (scheduleTimerRef.current !== null) {
      window.clearTimeout(scheduleTimerRef.current);
      scheduleTimerRef.current = null;
    }

    if (
      !authReady ||
      !user ||
      syncScheduleMode !== 'interval_3m' ||
      !isOnlineNetwork ||
      pendingChangesCount === 0
    ) {
      setNextScheduledSyncAt(null);
      return;
    }

    const nextRunIso = new Date(Date.now() + AUTO_SYNC_INTERVAL_MS).toISOString();
    setNextScheduledSyncAt(nextRunIso);

    scheduleTimerRef.current = window.setTimeout(() => {
      scheduleTimerRef.current = null;
      setNextScheduledSyncAt(null);
      void loadFirebase().then((fb) => {
        if (
          fb.auth.currentUser &&
          navigator.onLine &&
          syncScheduleModeRef.current === 'interval_3m' &&
          pendingChangesRef.current > 0
        ) {
          void executeSync(fb.auth.currentUser, 'push');
        }
      });
    }, AUTO_SYNC_INTERVAL_MS);

    return () => {
      if (scheduleTimerRef.current !== null) {
        window.clearTimeout(scheduleTimerRef.current);
        scheduleTimerRef.current = null;
      }
    };
  }, [
    authReady,
    user,
    syncScheduleMode,
    isOnlineNetwork,
    pendingChangesCount > 0,
    lastSyncedAt,
    executeSync,
  ]);

  const signInWithGoogle = useCallback(async () => {
    if (!CLOUD_LOGIN_ENABLED) return;
    setErrorMessage(null);
    setQuotaUpgradeUrl(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      setErrorMessage(
        'You are currently offline. Continue using AstroPI locally and sign in once back online.'
      );
      return;
    }
    try {
      setSyncStatus('syncing');
      const fb = await loadFirebase();
      const cred = await fb.signInWithPopup(fb.auth, fb.googleProvider);
      if (cred.user) {
        initialUserSyncedRef.current = cred.user.uid;
        await executeSync(cred.user, 'merge');
      }
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setSyncStatus('idle');
        return;
      }
      setSyncStatus('error');
      if (code === 'auth/unauthorized-domain') {
        const currentHost =
          typeof window !== 'undefined' ? window.location.hostname : 'astro.privacy360.online';
        setErrorMessage(
          `Domain "${currentHost}" is not authorized in Firebase. Add "${currentHost}" to Firebase Console > Authentication > Settings > Authorized Domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage(
          'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.'
        );
      } else {
        const rawMsg = error instanceof Error ? error.message : '';
        setErrorMessage(
          rawMsg && rawMsg.length < 150
            ? rawMsg
            : 'Google Sign-In could not complete. Your local data remains fully available on this device.'
        );
      }
    }
  }, [executeSync]);

  const signOutGoogle = useCallback(async () => {
    try {
      const fb = await loadFirebase();
      await fb.signOut(fb.auth);
      initialUserSyncedRef.current = null;
      setSyncSummary(null);
      setNextScheduledSyncAt(null);
      setErrorMessage(null);
      setQuotaUpgradeUrl(null);
      setSyncStatus(
        typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle'
      );
    } catch {
      setErrorMessage('Could not sign out cleanly. Please retry.');
    }
  }, []);

  const syncNow = useCallback(async () => {
    await executeSync((await loadFirebase()).auth.currentUser, 'merge');
  }, [executeSync]);

  const pushLocalToCloud = useCallback(async () => {
    await executeSync((await loadFirebase()).auth.currentUser, 'push');
  }, [executeSync]);

  const pullCloudToLocal = useCallback(async () => {
    await executeSync((await loadFirebase()).auth.currentUser, 'pull');
  }, [executeSync]);

  const isAutoSyncQueued = Boolean(
    autoSyncEnabled && isOnlineNetwork && user && pendingChangesCount > 0 && nextScheduledSyncAt
  );

  const value = useMemo<CloudSyncContextValue>(
    () => ({
      user,
      authReady,
      isSignedIn: Boolean(user),
      isOnlineNetwork,
      syncStatus,
      lastSyncedAt,
      nextScheduledSyncAt,
      pendingChangesCount,
      lastLocalMutationAt,
      isAutoSyncQueued,
      syncSummary,
      syncScheduleMode,
      setSyncScheduleMode,
      autoSyncEnabled,
      setAutoSyncEnabled,
      errorMessage,
      quotaUpgradeUrl,
      clearError,
      signInWithGoogle,
      signOutGoogle,
      syncNow,
      pushLocalToCloud,
      pullCloudToLocal,
    }),
    [
      user,
      authReady,
      isOnlineNetwork,
      syncStatus,
      lastSyncedAt,
      nextScheduledSyncAt,
      pendingChangesCount,
      lastLocalMutationAt,
      isAutoSyncQueued,
      syncSummary,
      syncScheduleMode,
      setSyncScheduleMode,
      autoSyncEnabled,
      setAutoSyncEnabled,
      errorMessage,
      quotaUpgradeUrl,
      clearError,
      signInWithGoogle,
      signOutGoogle,
      syncNow,
      pushLocalToCloud,
      pullCloudToLocal,
    ]
  );

  return (
    <CloudSyncContext.Provider value={value}>
      {children}
    </CloudSyncContext.Provider>
  );
};

export function useCloudSync(): CloudSyncContextValue {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) {
    throw new Error('useCloudSync must be used inside CloudSyncProvider');
  }
  return ctx;
}
