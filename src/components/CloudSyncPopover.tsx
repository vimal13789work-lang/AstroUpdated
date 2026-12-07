import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppLanguageMode } from '../lib/i18n';
import { useCloudSync } from '../context/CloudSyncContext';
import {
  applyBackupPayloadToLocal,
  buildBackupPayloadFromLocal,
  downloadBackupJsonFile,
  getBackupSummaryCounts,
  parseAndValidateBackupJson,
} from '../lib/backupAndSync';
import { formatBytesHi } from '../lib/offlineCache';

interface CloudSyncPopoverProps {
  languageMode: AppLanguageMode;
  onOpenCloudSettings: () => void;
}

function formatSyncTime(iso: string | null, isEn: boolean): string {
  if (!iso) return isEn ? 'Not synced yet' : 'अभी सिंक नहीं हुआ';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString(isEn ? 'en-IN' : 'hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isEn ? 'Just now' : 'अभी';
  }
}

export const CloudSyncPopover: React.FC<CloudSyncPopoverProps> = ({
  languageMode,
  onOpenCloudSettings,
}) => {
  const isEn = languageMode === 'en';
  const {
    user,
    authReady,
    isSignedIn,
    isOnlineNetwork,
    syncStatus,
    lastSyncedAt,
    syncSummary,
    autoSyncEnabled,
    setAutoSyncEnabled,
    errorMessage,
    quotaUpgradeUrl,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
  } = useCloudSync();

  const [open, setOpen] = useState(false);
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Compute live local database metrics whenever popover is viewed
  const localBackupSummary = useMemo(() => {
    return getBackupSummaryCounts(buildBackupPayloadFromLocal());
  }, [open]);

  // Compute approximate localStorage size
  const localStorageSizeBytes = useMemo(() => {
    if (typeof localStorage === 'undefined') return 0;
    let total = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) {
          const v = localStorage.getItem(k) || '';
          total += (k.length + v.length) * 2;
        }
      }
    } catch {
      // ignore
    }
    return total;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleExportLocalDb = () => {
    try {
      const data = downloadBackupJsonFile();
      const counts = getBackupSummaryCounts(data);
      setLocalMessage(
        isEn
          ? `Local DB exported (${counts.profilesCount} profiles, ${counts.journalCount} logs). File saved to your device!`
          : `डेटाबेस बैकअप (.json) डाउनलोड हुआ (${counts.profilesCount} प्रोफ़ाइल, ${counts.journalCount} लेख)। फ़ाइल आपके कंप्यूटर पर सुरक्षित है!`
      );
      window.setTimeout(() => setLocalMessage(null), 5000);
    } catch {
      setLocalMessage(isEn ? 'Could not export database.' : 'डेटाबेस बैकअप में त्रुटि आई।');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = parseAndValidateBackupJson(content);
        applyBackupPayloadToLocal(parsed);
        setLocalMessage(
          isEn
            ? 'Database restored successfully! Reloading…'
            : 'स्थानीय डेटाबेस सफलतापूर्वक पुनर्स्थापित हुआ! पुनः लोड हो रहा है…'
        );
        window.setTimeout(() => {
          window.location.reload();
        }, 1200);
      } catch (err) {
        setLocalMessage(
          err instanceof Error
            ? err.message
            : isEn
            ? 'Failed to parse database file.'
            : 'डेटाबेस फ़ाइल अमान्य है।'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const statusIcon =
    syncStatus === 'syncing'
      ? 'sync'
      : syncStatus === 'offline' || !isOnlineNetwork
        ? 'cloud_off'
        : syncStatus === 'error'
          ? 'cloud_alert'
          : isSignedIn
            ? 'cloud_done'
            : 'database';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          isSignedIn
            ? isEn
              ? 'Google Cloud Sync Account'
              : 'गूगल क्लाउड सिंक खाता'
            : isEn
              ? 'Local Database & Storage'
              : 'स्थानीय डेटाबेस व संग्रहण'
        }
        title={
          isSignedIn
            ? `${user?.displayName || user?.email || 'Cloud Sync'}`
            : isEn
              ? 'Local Database (Offline-First on Device)'
              : 'स्थानीय डेटाबेस (डिवाइस पर पूर्णतः सुरक्षित)'
        }
        className={`inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[40px] rounded-full border transition-colors shrink-0 ${
          isSignedIn
            ? 'pl-1.5 pr-2.5 border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
            : 'px-2.5 sm:px-3 border-emerald-600/40 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40'
        }`}
      >
        {isSignedIn && user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Account'}
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant"
          />
        ) : (
          <span className="flex items-center gap-1">
            <span
              className={`material-symbols-outlined text-[18px] ${
                syncStatus === 'syncing'
                  ? 'animate-spin text-light-primary dark:text-dark-primary'
                  : syncStatus === 'error'
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-emerald-700 dark:text-emerald-300'
              }`}
              aria-hidden="true"
            >
              {statusIcon}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </span>
        )}
        <span className="hidden xl:inline text-xs font-semibold whitespace-nowrap">
          {isSignedIn
            ? syncStatus === 'syncing'
              ? isEn
                ? 'Syncing'
                : 'सिंक...'
              : isEn
                ? 'Synced'
                : 'सिंक'
            : isEn
              ? 'Local DB'
              : 'स्थानीय डेटाबेस'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isEn ? 'Local Database & Sync Panel' : 'स्थानीय डेटाबेस व बैकअप पैनल'}
          className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 w-auto sm:w-[360px] max-h-[85dvh] overflow-y-auto overscroll-contain rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface shadow-2xl p-4 sm:p-5 z-50 flex flex-col gap-4 text-left"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <span className="material-symbols-outlined text-[15px]">database</span>
                <span>{isEn ? 'Local-First Architecture' : 'स्थानीय-प्रथम आर्किटेक्चर'}</span>
              </div>
              <div className="text-sm font-headline font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                {isSignedIn
                  ? user?.displayName || (isEn ? 'Signed In & Synced' : 'Google खाता सक्रिय')
                  : isEn
                    ? 'Device Database (100% Offline)'
                    : 'डिवाइस डेटाबेस (१००% ऑफ़लाइन)'}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>
                  {isEn
                    ? 'No Cloud Server or Cloud DB Needed'
                    : 'क्लाउड डेटाबेस की कोई निर्भरता नहीं'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Toast / Notification */}
          {localMessage && (
            <div className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-[12px] font-medium text-emerald-900 dark:text-emerald-200 leading-snug">
              {localMessage}
            </div>
          )}

          {/* Local Machine Database Metrics Card */}
          <div className="rounded-xl p-3.5 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{isEn ? 'Stored on This Machine' : 'इस मशीन पर संग्रहीत डेटा'}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high">
                {formatBytesHi(localStorageSizeBytes)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.profilesCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Kundalis' : 'कुंडलियाँ'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.journalCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Logs & Notes' : 'चेक-इन/जर्नल'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.bhaktiFavoritesCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Bookmarks' : 'पसंदीदा कथा/मंत्र'}
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'All calculations (Panchang, Gochar, Kundali, Dasha, Ashta-koota, Sadhana) run 100% in your browser. Perfect for free static hosting (GitHub Pages, Vercel, Netlify) with zero hosting costs!'
                : 'सभी पंचांग, गोचर, कुंडली, दशा व साधना गणनाएँ आपके ब्राउज़र में १००% स्थानीय रूप से होती हैं। इसे आप GitHub Pages या किसी भी मुफ़्त स्टैटिक होस्टिंग पर बिना किसी सर्वर खर्च के चला सकते हैं!'}
            </p>
          </div>

          {/* Direct Local Database Action Buttons */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleExportLocalDb}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 shadow-xs cursor-pointer transition-transform active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[17px]">download</span>
              <span>
                {isEn
                  ? 'Download Database File (.json)'
                  : 'डेटाबेस बैकअप फ़ाइल (.json) डाउनलोड करें'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[38px] px-3.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">upload_file</span>
              <span>
                {isEn
                  ? 'Restore Database File (.json)'
                  : 'स्थानीय डेटाबेस फ़ाइल अपलोड करें'}
              </span>
            </button>
          </div>

          {/* Optional Cloud Sync (Google) Section */}
          <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-3 flex flex-col gap-2">
            <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-between">
              <span>{isEn ? 'Optional Cloud Sync (Google)' : 'वैकल्पिक क्लाउड सिंक (Google)'}</span>
              <span className="text-[10px] text-light-secondary dark:text-dark-secondary">
                {isEn ? 'For Multi-Device' : 'अन्य उपकरणों हेतु'}
              </span>
            </div>

            {!isSignedIn ? (
              <button
                type="button"
                disabled={!authReady || syncStatus === 'syncing' || !isOnlineNetwork}
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[36px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container-high disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px]">account_circle</span>
                <span>
                  {syncStatus === 'syncing'
                    ? isEn
                      ? 'Connecting Google…'
                      : 'Google से जुड़ रहा है…'
                    : isEn
                      ? 'Sign in with Google (Optional)'
                      : 'Google से सिंक करें (वैकल्पिक)'}
                </span>
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                  <span className="flex items-center gap-1.5 text-[11px] text-light-on-surface dark:text-dark-on-surface truncate">
                    <span className="material-symbols-outlined text-[15px] text-emerald-600">
                      cloud_done
                    </span>
                    <span className="truncate">{user?.email}</span>
                  </span>
                  <span className="font-mono text-[10px] text-light-on-surface-variant">
                    {formatSyncTime(lastSyncedAt, isEn)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                    onClick={() => void syncNow()}
                    className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-1 hover:bg-light-surface-container-highest"
                  >
                    <span className="material-symbols-outlined text-[15px]">sync</span>
                    <span>{isEn ? 'Sync Now' : 'सिंक करें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenCloudSettings();
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg border border-light-outline-variant text-xs text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    {isEn ? 'Manage' : 'प्रबंधन'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutGoogle()}
                    className="min-h-[34px] px-2 rounded-lg text-xs text-light-error hover:bg-light-error-container/30"
                    title={isEn ? 'Sign Out' : 'साइन-आउट'}
                  >
                    <span className="material-symbols-outlined text-[16px]">logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="p-2 rounded-lg border border-light-error/30 bg-light-error-container/25 text-[11px] text-light-error dark:text-dark-error leading-relaxed">
              <div>{errorMessage}</div>
              {quotaUpgradeUrl && (
                <a
                  href={quotaUpgradeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold mt-1 inline-block"
                >
                  {isEn ? 'View Firestore Quota Console' : 'Firestore कोटा देखें'}
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
