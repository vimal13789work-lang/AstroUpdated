import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  auth,
  getFirestoreUpgradeUrl,
  googleProvider,
  isFirestoreQuotaError,
} from '../lib/firebase';
import {
  CloudSyncSummary,
  EVENT_LOCAL_MUTATED,
  SyncDirectionMode,
  runCloudSync,
  subscribeToCloudSettings,
} from '../lib/cloudSyncService';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

const STORAGE_AUTO_SYNC_KEY = 'astropi_cloud_autosync_v1';
const STORAGE_LAST_SYNCED_KEY = 'astropi_cloud_last_synced_v1';

interface CloudSyncContextValue {
  user: User | null;
  authReady: boolean;
  isSignedIn: boolean;
  isOnlineNetwork: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  syncSummary: CloudSyncSummary | null;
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
  const [syncSummary, setSyncSummary] = useState<CloudSyncSummary | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabledState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_AUTO_SYNC_KEY);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quotaUpgradeUrl, setQuotaUpgradeUrl] = useState<string | null>(null);
  const [accountReadyUid, setAccountReadyUid] = useState<string | null>(null);

  const syncInFlightRef = useRef(false);
  const initialUserSyncedRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const setAutoSyncEnabled = useCallback((enabled: boolean) => {
    setAutoSyncEnabledState(enabled);
    try {
      localStorage.setItem(STORAGE_AUTO_SYNC_KEY, String(enabled));
    } catch {
      // ignore
    }
  }, []);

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

      try {
        const summary = await runCloudSync(targetUser, mode);
        const nowIso = new Date().toISOString();
        setSyncSummary(summary);
        setLastSyncedAt(nowIso);
        setAccountReadyUid(targetUser.uid);
        setSyncStatus('synced');
        try {
          localStorage.setItem(STORAGE_LAST_SYNCED_KEY, nowIso);
        } catch {
          // ignore
        }
      } catch (error) {
        setSyncStatus('error');
        if (isFirestoreQuotaError(error)) {
          setQuotaUpgradeUrl(getFirestoreUpgradeUrl());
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

  // Track browser online/offline transitions for seamless local-first fallback
  useEffect(() => {
    const handleOnline = () => {
      setIsOnlineNetwork(true);
      if (auth.currentUser && autoSyncEnabled) {
        void executeSync(auth.currentUser, 'merge');
      } else {
        setSyncStatus('idle');
      }
    };
    const handleOffline = () => {
      setIsOnlineNetwork(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [autoSyncEnabled, executeSync]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        initialUserSyncedRef.current = null;
        setAccountReadyUid(null);
        setSyncStatus(
          typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle'
        );
        return;
      }
      // Run automatic initial local-first merge once per signed-in session
      if (initialUserSyncedRef.current !== firebaseUser.uid) {
        initialUserSyncedRef.current = firebaseUser.uid;
        if (typeof navigator === 'undefined' || navigator.onLine) {
          void executeSync(firebaseUser, 'merge');
        } else {
          setSyncStatus('offline');
        }
      }
    });
    return () => unsub();
  }, [executeSync]);

  // Attach live Firestore listener only when authReady, user is authenticated, and /users/{uid} exists
  useEffect(() => {
    if (!authReady || !user || !isOnlineNetwork || accountReadyUid !== user.uid) return;
    const unsub = subscribeToCloudSettings(
      user.uid,
      () => {
        if (autoSyncEnabled && !syncInFlightRef.current) {
          void executeSync(user, 'pull');
        }
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          setQuotaUpgradeUrl(getFirestoreUpgradeUrl());
          setSyncStatus('error');
        }
      }
    );
    return () => unsub();
  }, [authReady, user, isOnlineNetwork, accountReadyUid, autoSyncEnabled, executeSync]);

  // Debounced background push on local mutations when signed in & auto-sync enabled
  useEffect(() => {
    if (!authReady || !user || !autoSyncEnabled || !isOnlineNetwork) return;
    const handleLocalMutation = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        if (auth.currentUser && navigator.onLine) {
          void executeSync(auth.currentUser, 'push');
        }
      }, 2800);
    };
    window.addEventListener(EVENT_LOCAL_MUTATED, handleLocalMutation);
    return () => {
      window.removeEventListener(EVENT_LOCAL_MUTATED, handleLocalMutation);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [authReady, user, autoSyncEnabled, isOnlineNetwork, executeSync]);

  const signInWithGoogle = useCallback(async () => {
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
      const cred = await signInWithPopup(auth, googleProvider);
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
      setErrorMessage(
        code === 'auth/popup-blocked'
          ? 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.'
          : 'Google Sign-In could not complete. Your local data remains fully available.'
      );
    }
  }, [executeSync]);

  const signOutGoogle = useCallback(async () => {
    try {
      await signOut(auth);
      initialUserSyncedRef.current = null;
      setSyncSummary(null);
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
    await executeSync(auth.currentUser, 'merge');
  }, [executeSync]);

  const pushLocalToCloud = useCallback(async () => {
    await executeSync(auth.currentUser, 'push');
  }, [executeSync]);

  const pullCloudToLocal = useCallback(async () => {
    await executeSync(auth.currentUser, 'pull');
  }, [executeSync]);

  const value = useMemo<CloudSyncContextValue>(
    () => ({
      user,
      authReady,
      isSignedIn: Boolean(user),
      isOnlineNetwork,
      syncStatus,
      lastSyncedAt,
      syncSummary,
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
      syncSummary,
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
