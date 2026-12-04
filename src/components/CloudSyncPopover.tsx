import React, { useEffect, useRef, useState } from 'react';
import { AppLanguageMode } from '../lib/i18n';
import { useCloudSync } from '../context/CloudSyncContext';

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
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const statusIcon =
    syncStatus === 'syncing'
      ? 'sync'
      : syncStatus === 'offline' || !isOnlineNetwork
        ? 'cloud_off'
        : syncStatus === 'error'
          ? 'cloud_alert'
          : isSignedIn
            ? 'cloud_done'
            : 'cloud_queue';

  return (
    <div ref={containerRef} className="relative shrink-0">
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
              ? 'Sign in for Cloud Sync'
              : 'क्लाउड सिंक हेतु साइन-इन'
        }
        title={
          isSignedIn
            ? `${user?.displayName || user?.email || 'Cloud Sync'}`
            : isEn
              ? 'Cloud Sync (Local-First)'
              : 'क्लाउड सिंक (स्थानीय-प्रथम)'
        }
        className={`inline-flex items-center gap-1.5 min-h-[38px] md:min-h-[40px] rounded-full border transition-colors shrink-0 ${
          isSignedIn
            ? 'pl-1.5 pr-2.5 border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
            : 'px-2.5 border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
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
          <span
            className={`material-symbols-outlined text-[18px] ${
              syncStatus === 'syncing'
                ? 'animate-spin text-light-primary dark:text-dark-primary'
                : syncStatus === 'error'
                  ? 'text-light-error dark:text-dark-error'
                  : isSignedIn
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            aria-hidden="true"
          >
            {statusIcon}
          </span>
        )}
        <span className="hidden xl:inline text-xs font-medium whitespace-nowrap">
          {isSignedIn
            ? syncStatus === 'syncing'
              ? isEn
                ? 'Syncing'
                : 'सिंक...'
              : isEn
                ? 'Synced'
                : 'सिंक'
            : isEn
              ? 'Cloud Sync'
              : 'क्लाउड'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isEn ? 'Cloud Sync Panel' : 'क्लाउड सिंक पैनल'}
          className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface shadow-xl p-4 z-50 flex flex-col gap-3.5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-light-secondary dark:text-dark-secondary">
                {isEn ? 'AstroPI Cloud Vault' : 'AstroPI क्लाउड वॉल्ट'}
              </div>
              <div className="text-sm font-headline font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                {isSignedIn
                  ? user?.displayName || (isEn ? 'Signed In' : 'साइन-इन सक्रिय')
                  : isEn
                    ? 'Local-First Mode Active'
                    : 'स्थानीय-प्रथम मोड सक्रिय'}
              </div>
              {isSignedIn && user?.email && (
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {user.email}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="w-7 h-7 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>

          {!isSignedIn ? (
            <>
              <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Sign in with Google to sync your Kundali profiles, Guna Milan partners, Behaviour check-ins, Vedic journals, Sadhana streaks, and Homepage layout across devices with local-first merge.'
                  : 'अपनी कुंडली प्रोफ़ाइल, गुण मिलान साथी, व्यवहार चेक-इन, वैदिक जर्नल, साधना स्ट्रीक व होमपेज सेटिंग्स को सभी उपकरणों पर सुरक्षित रूप से सिंक करने हेतु Google से साइन-इन करें।'}
              </p>

              <button
                type="button"
                disabled={!authReady || syncStatus === 'syncing'}
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[42px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  account_circle
                </span>
                <span>
                  {syncStatus === 'syncing'
                    ? isEn
                      ? 'Connecting Google...'
                      : 'Google से जुड़ रहा है...'
                    : isEn
                      ? 'Sign in with Google'
                      : 'Google से साइन-इन करें'}
                </span>
              </button>

              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Optional — AstroPI works 100% offline locally without an account.'
                  : 'वैकल्पिक — बिना खाते के भी सभी डेटा आपके उपकरण पर सुरक्षित रहता है।'}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="flex items-center gap-1.5 font-medium text-light-on-surface dark:text-dark-on-surface">
                  <span
                    className={`material-symbols-outlined text-[16px] ${
                      syncStatus === 'syncing'
                        ? 'animate-spin text-light-primary dark:text-dark-primary'
                        : syncStatus === 'offline'
                          ? 'text-light-secondary'
                          : syncStatus === 'error'
                            ? 'text-light-error'
                            : 'text-light-tertiary dark:text-dark-tertiary'
                    }`}
                  >
                    {statusIcon}
                  </span>
                  <span>
                    {syncStatus === 'syncing'
                      ? isEn
                        ? 'Merging...'
                        : 'सिंक हो रहा है...'
                      : syncStatus === 'offline'
                        ? isEn
                          ? 'Offline (Local Saved)'
                          : 'ऑफ़लाइन (स्थानीय सुरक्षित)'
                        : syncStatus === 'error'
                          ? isEn
                            ? 'Sync Paused'
                            : 'सिंक रुका'
                          : isEn
                            ? 'Cloud & Local Merged'
                            : 'क्लाउड व स्थानीय सिंक'}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {formatSyncTime(lastSyncedAt, isEn)}
                </span>
              </div>

              {syncSummary && (
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                    <div className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                      {syncSummary.profilesCount}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Profiles' : 'प्रोफ़ाइल'}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                    <div className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                      {syncSummary.behaviourCheckInsCount + syncSummary.vedicJournalsCount}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Logs & Notes' : 'चेक-इन/जर्नल'}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                    <div className="font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                      {syncSummary.sadhanaDaysCount}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Sadhana Days' : 'साधना दिन'}
                    </div>
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between gap-2 text-xs text-light-on-surface dark:text-dark-on-surface cursor-pointer">
                <span>{isEn ? 'Auto-sync changes' : 'बदलाव स्वतः सिंक करें'}</span>
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#6E091C]"
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                  onClick={() => void syncNow()}
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">sync</span>
                  <span>{isEn ? 'Sync Now' : 'अभी सिंक करें'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenCloudSettings();
                  }}
                  className="min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"
                >
                  {isEn ? 'Details' : 'विवरण'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void signOutGoogle()}
                className="w-full py-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error text-center border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2.5"
              >
                {isEn ? 'Sign Out (Keep Local Data)' : 'साइन-आउट करें (स्थानीय डेटा सुरक्षित रहेगा)'}
              </button>
            </>
          )}

          {errorMessage && (
            <div className="p-2.5 rounded-lg border border-light-error/30 bg-light-error-container/25 text-[11px] text-light-error dark:text-dark-error leading-relaxed">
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
