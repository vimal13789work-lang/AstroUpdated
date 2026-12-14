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

type HeaderSyncVisualState =
  | 'syncing'
  | 'error'
  | 'offline-pending'
  | 'offline'
  | 'pending-cloud'
  | 'synced'
  | 'local-pending'
  | 'local-clean';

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
    nextScheduledSyncAt,
    pendingChangesCount,
    lastLocalMutationAt,
    isAutoSyncQueued,
    syncScheduleMode,
    setSyncScheduleMode,
    errorMessage,
    quotaUpgradeUrl,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
    pushLocalToCloud,
  } = useCloudSync();

  const [open, setOpen] = useState(false);
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Compute live local database metrics whenever popover opens or local changes occur
  const localBackupSummary = useMemo(() => {
    void pendingChangesCount;
    return getBackupSummaryCounts(buildBackupPayloadFromLocal());
  }, [open, pendingChangesCount]);

  // Compute approximate localStorage size
  const localStorageSizeBytes = useMemo(() => {
    void pendingChangesCount;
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
  }, [open, pendingChangesCount]);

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
    if (file.size > 5 * 1024 * 1024) {
      setLocalMessage(
        isEn
          ? 'Backup file is too large (max 5 MB).'
          : 'बैकअप फ़ाइल ५ MB से अधिक नहीं हो सकती।'
      );
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setLocalMessage(
        isEn
          ? 'Could not read the selected backup file.'
          : 'चयनित बैकअप फ़ाइल पढ़ी नहीं जा सकी।'
      );
    };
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

  // Resolve exact unified visual state for the header badge
  const visualState: HeaderSyncVisualState =
    syncStatus === 'syncing'
      ? 'syncing'
      : !isOnlineNetwork || syncStatus === 'offline'
        ? pendingChangesCount > 0
          ? 'offline-pending'
          : 'offline'
        : syncStatus === 'error'
          ? 'error'
          : isSignedIn
            ? pendingChangesCount > 0
              ? 'pending-cloud'
              : 'synced'
            : pendingChangesCount > 0
              ? 'local-pending'
              : 'local-clean';

  const compactPendingText =
    pendingChangesCount > 99 ? '99+' : String(pendingChangesCount);

  const badgeMeta = useMemo(() => {
    switch (visualState) {
      case 'syncing':
        return {
          icon: 'sync',
          spin: true,
          label: isEn ? 'Syncing' : 'सिंक…',
          statusDesc: isEn
            ? 'Synchronizing local changes with Cloud Sync'
            : 'स्थानीय बदलाव क्लाउड के साथ सिंक हो रहे हैं',
          buttonClasses:
            'border-light-primary/50 dark:border-dark-primary/50 bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary hover:bg-light-primary/15',
          iconClasses: 'text-light-primary dark:text-dark-primary',
          countClasses:
            'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary',
        };
      case 'error':
        return {
          icon: 'cloud_alert',
          spin: false,
          label: isEn ? 'Sync Error' : 'सिंक त्रुटि',
          statusDesc: isEn
            ? 'Cloud sync paused with an error — local data is safe'
            : 'क्लाउड सिंक में त्रुटि — आपका स्थानीय डेटा सुरक्षित है',
          buttonClasses:
            'border-light-error/55 dark:border-dark-error/55 bg-light-error-container/35 dark:bg-dark-error-container/25 text-light-error dark:text-dark-error hover:opacity-95',
          iconClasses: 'text-light-error dark:text-dark-error',
          countClasses:
            'bg-light-error text-light-on-error dark:bg-dark-error dark:text-dark-on-error',
        };
      case 'offline-pending':
        return {
          icon: 'cloud_off',
          spin: false,
          label: isEn ? 'Offline' : 'ऑफ़लाइन',
          statusDesc: isEn
            ? `Offline · ${pendingChangesCount} local change${pendingChangesCount === 1 ? '' : 's'} queued on device`
            : `ऑफ़लाइन · ${pendingChangesCount} स्थानीय बदलाव डिवाइस पर लंबित`,
          buttonClasses:
            'border-amber-500/60 dark:border-amber-500/50 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/45',
          iconClasses: 'text-amber-700 dark:text-amber-300',
          countClasses:
            'bg-amber-600 text-white dark:bg-amber-400 dark:text-amber-950',
        };
      case 'offline':
        return {
          icon: 'cloud_off',
          spin: false,
          label: isEn ? 'Offline' : 'ऑफ़लाइन',
          statusDesc: isEn
            ? 'Working offline — all calculations & local DB active'
            : 'ऑफ़लाइन मोड — सभी गणनाएँ व स्थानीय डेटाबेस सक्रिय',
          buttonClasses:
            'border-amber-400/55 dark:border-amber-700/60 bg-light-surface-container-low dark:bg-dark-surface-container text-amber-900 dark:text-amber-200 hover:bg-amber-50/70 dark:hover:bg-amber-950/35',
          iconClasses: 'text-amber-700 dark:text-amber-300',
          countClasses:
            'bg-amber-600 text-white dark:bg-amber-400 dark:text-amber-950',
        };
      case 'pending-cloud':
        return {
          icon: 'cloud_upload',
          spin: false,
          label: isAutoSyncQueued
            ? isEn
              ? 'Queued'
              : 'कतार में'
            : isEn
              ? 'Pending'
              : 'लंबित',
          statusDesc: isAutoSyncQueued
            ? isEn
              ? `${pendingChangesCount} local change${pendingChangesCount === 1 ? '' : 's'} queued · Next 3-min sync at ${formatSyncTime(nextScheduledSyncAt, true)}`
              : `${pendingChangesCount} स्थानीय बदलाव कतार में · अगला ३-मिनट सिंक ${formatSyncTime(nextScheduledSyncAt, false)} पर`
            : isEn
              ? `${pendingChangesCount} unsynced local change${pendingChangesCount === 1 ? '' : 's'} (Manual sync mode)`
              : `${pendingChangesCount} असिंक स्थानीय बदलाव (केवल मैनुअल सिंक मोड)`,
          buttonClasses:
            'border-amber-500/55 dark:border-amber-500/45 bg-amber-50/85 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/40',
          iconClasses: 'text-amber-700 dark:text-amber-300',
          countClasses:
            'bg-amber-600 text-white dark:bg-amber-400 dark:text-amber-950',
        };
      case 'synced':
        return {
          icon: 'cloud_done',
          spin: false,
          label: isEn ? 'Synced' : 'सिंक पूर्ण',
          statusDesc: isEn
            ? `Cloud Sync up to date (${formatSyncTime(lastSyncedAt, true)})`
            : `क्लाउड सिंक अद्यतन (${formatSyncTime(lastSyncedAt, false)})`,
          buttonClasses:
            'border-emerald-600/40 dark:border-emerald-500/40 bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/75 dark:hover:bg-emerald-900/40',
          iconClasses: 'text-emerald-700 dark:text-emerald-300',
          countClasses:
            'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950',
        };
      case 'local-pending':
        return {
          icon: 'database',
          spin: false,
          label: isEn ? 'Local' : 'स्थानीय',
          statusDesc: isEn
            ? `${pendingChangesCount} local change${pendingChangesCount === 1 ? '' : 's'} saved on device (not backed up to cloud)`
            : `${pendingChangesCount} स्थानीय बदलाव डिवाइस पर सहेजे गए (क्लाउड सिंक बंद)`,
          buttonClasses:
            'border-amber-500/50 dark:border-amber-500/45 bg-amber-50/75 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40',
          iconClasses: 'text-amber-700 dark:text-amber-300',
          countClasses:
            'bg-amber-600 text-white dark:bg-amber-400 dark:text-amber-950',
        };
      default:
        return {
          icon: 'database',
          spin: false,
          label: isEn ? 'Local DB' : 'स्थानीय',
          statusDesc: isEn
            ? 'Local Database active (100% offline-first on device)'
            : 'स्थानीय डेटाबेस सक्रिय (डिवाइस पर पूर्णतः सुरक्षित)',
          buttonClasses:
            'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/50 hover:bg-light-surface-container',
          iconClasses: 'text-emerald-700 dark:text-emerald-300',
          countClasses:
            'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary',
        };
    }
  }, [visualState, isEn, pendingChangesCount, isAutoSyncQueued, lastSyncedAt, nextScheduledSyncAt]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <input aria-label="Input in Cloud Sync Popover"
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/50 dark:focus-visible:ring-dark-primary/50"
        onChange={handleFileChange}
      />

      {/* Enhanced Offline & Cloud Sync Status Indicator Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={badgeMeta.statusDesc}
        title={badgeMeta.statusDesc}
        className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${badgeMeta.buttonClasses}`}
      >
        <span
          className={`material-symbols-outlined text-[17px] shrink-0 ${badgeMeta.iconClasses} ${
            badgeMeta.spin ? 'animate-spin motion-reduce:animate-none' : ''
          }`}
          aria-hidden="true"
        >
          {badgeMeta.icon}
        </span>

        <span className="hidden md:inline whitespace-nowrap">
          {badgeMeta.label}
        </span>

        {pendingChangesCount > 0 && (
          <span
            className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10px] font-mono font-bold tabular-nums leading-none shrink-0 ${badgeMeta.countClasses}`}
            aria-label={
              isEn
                ? `${pendingChangesCount} pending local changes`
                : `${pendingChangesCount} लंबित स्थानीय बदलाव`
            }
          >
            {compactPendingText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isEn ? 'Offline Sync & Local Database Panel' : 'ऑफ़लाइन सिंक व स्थानीय डेटाबेस पैनल'}
          className="fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 w-auto sm:w-[372px] max-h-[85dvh] overflow-y-auto overscroll-contain rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface shadow-2xl p-4 sm:p-5 z-50 flex flex-col gap-4 text-left print:hidden"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-light-secondary dark:text-dark-secondary">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {badgeMeta.icon}
                </span>
                <span>
                  {isOnlineNetwork
                    ? isEn
                      ? 'Online · Local-First Sync'
                      : 'ऑनलाइन · स्थानीय-प्रथम सिंक'
                    : isEn
                      ? 'Offline Mode · Local Storage Active'
                      : 'ऑफ़लाइन मोड · स्थानीय भंडारण सक्रिय'}
                </span>
              </div>
              <div className="text-sm font-headline font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                {isSignedIn
                  ? user?.displayName || (isEn ? 'Cloud Sync Connected' : 'Google क्लाउड सिंक सक्रिय')
                  : isEn
                    ? 'Device Database (100% Offline)'
                    : 'डिवाइस डेटाबेस (१००% ऑफ़लाइन)'}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {badgeMeta.statusDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
          </div>

          {/* Live Sync Queue & Pending Local Changes Summary */}
          <div className="rounded-xl p-3.5 border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Pending Local Changes' : 'लंबित स्थानीय बदलाव'}
                </div>
                <div className="font-mono text-base font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5 flex items-baseline gap-1.5">
                  <span
                    className={
                      pendingChangesCount > 0
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }
                  >
                    {pendingChangesCount}
                  </span>
                  <span className="font-sans text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pendingChangesCount === 0
                      ? isEn
                        ? 'All saved'
                        : 'सब सुरक्षित'
                      : isEn
                        ? 'waiting'
                        : 'लंबित'}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Cloud Sync Status' : 'क्लाउड सिंक स्थिति'}
                </div>
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface mt-1 truncate">
                  {!isOnlineNetwork
                    ? isEn
                      ? 'Paused (Offline)'
                      : 'रुका हुआ (ऑफ़लाइन)'
                    : syncStatus === 'syncing'
                      ? isEn
                        ? 'Syncing now…'
                        : 'सिंक हो रहा है…'
                      : syncStatus === 'error'
                        ? isEn
                          ? 'Attention needed'
                          : 'त्रुटि — पुनः प्रयास करें'
                        : isSignedIn
                          ? isEn
                            ? `Synced · ${formatSyncTime(lastSyncedAt, true)}`
                            : `सिंक · ${formatSyncTime(lastSyncedAt, false)}`
                          : isEn
                            ? 'Local-only (Signed out)'
                            : 'केवल स्थानीय (लॉगआउट)'}
                </div>
              </div>
            </div>

            {lastLocalMutationAt && pendingChangesCount > 0 && (
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span>{isEn ? 'Last local edit' : 'अंतिम स्थानीय बदलाव'}</span>
                  <span className="font-mono tabular-nums">
                    {formatSyncTime(lastLocalMutationAt, isEn)}
                  </span>
                </div>
                {isSignedIn && isOnlineNetwork && (
                  <div className="flex items-center justify-between gap-2">
                    <span>{isEn ? 'Sync schedule' : 'सिंक नियम'}</span>
                    <span className="font-mono tabular-nums">
                      {syncScheduleMode === 'interval_3m' && nextScheduledSyncAt
                        ? isEn
                          ? `Next at ${formatSyncTime(nextScheduledSyncAt, true)}`
                          : `अगला ${formatSyncTime(nextScheduledSyncAt, false)} पर`
                        : isEn
                          ? 'Manual only'
                          : 'केवल मैनुअल'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Contextual Sync Action for Pending Changes */}
            {isSignedIn && isOnlineNetwork && (pendingChangesCount > 0 || syncStatus === 'error') && (
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => void pushLocalToCloud()}
                className="w-full min-h-[36px] px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50"
              >
                <span
                  className={`material-symbols-outlined text-[16px] ${
                    syncStatus === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''
                  }`}
                  aria-hidden="true"
                >
                  {syncStatus === 'syncing' ? 'sync' : 'cloud_upload'}
                </span>
                <span>
                  {syncStatus === 'syncing'
                    ? isEn
                      ? 'Uploading Changes…'
                      : 'बदलाव अपलोड हो रहे हैं…'
                    : syncStatus === 'error'
                      ? isEn
                        ? 'Retry Cloud Sync Now'
                        : 'क्लाउड सिंक पुनः प्रयास करें'
                      : isEn
                        ? `Sync ${pendingChangesCount} Pending Change${pendingChangesCount === 1 ? '' : 's'} Now`
                        : `${pendingChangesCount} लंबित बदलाव अभी सिंक करें`}
                </span>
              </button>
            )}

            {!isOnlineNetwork && (
              <div className="text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                {isSignedIn
                  ? isEn
                    ? 'You are offline. All edits stay safely on this device and will automatically sync when internet reconnects.'
                    : 'आप ऑफ़लाइन हैं। सभी बदलाव इस डिवाइस पर सुरक्षित हैं और इंटरनेट जुड़ते ही स्वतः क्लाउड पर सिंक हो जाएँगे।'
                  : isEn
                    ? 'You are offline. Panchang, Kundali, Dashas, and your local database continue running without internet.'
                    : 'आप ऑफ़लाइन हैं। पंचांग, कुंडली, दशा व आपका स्थानीय डेटाबेस बिना इंटरनेट के पूरी तरह कार्यरत है।'}
              </div>
            )}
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
              <span className="font-mono tabular-nums text-[11px] text-light-on-surface dark:text-dark-on-surface">
                {formatBytesHi(localStorageSizeBytes)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono tabular-nums text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.profilesCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Kundalis' : 'कुंडलियाँ'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono tabular-nums text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.journalCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Logs & Notes' : 'चेक-इन/जर्नल'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                <div className="font-mono tabular-nums text-base font-bold text-light-primary dark:text-dark-primary">
                  {localBackupSummary.bhaktiFavoritesCount}
                </div>
                <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Bookmarks' : 'पसंदीदा कथा/मंत्र'}
                </div>
              </div>
            </div>
          </div>

          {/* Direct Local Database Action Buttons */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleExportLocalDb}
              className="w-full min-h-[38px] px-3.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 shadow-xs cursor-pointer transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">download</span>
              <span>
                {isEn
                  ? 'Download Database File (.json)'
                  : 'डेटाबेस बैकअप फ़ाइल (.json) डाउनलोड करें'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[36px] px-3.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">upload_file</span>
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
              <span>{isEn ? 'Cloud Sync (Google)' : 'क्लाउड सिंक (Google)'}</span>
              <span className="text-[10px] text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Multi-Device Backup' : 'अन्य उपकरणों हेतु'}
              </span>
            </div>

            {!isSignedIn ? (
              <button
                type="button"
                disabled={!authReady || syncStatus === 'syncing' || !isOnlineNetwork}
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[36px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center justify-center gap-2 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">account_circle</span>
                <span>
                  {syncStatus === 'syncing'
                    ? isEn
                      ? 'Connecting Google…'
                      : 'Google से जुड़ रहा है…'
                    : pendingChangesCount > 0
                      ? isEn
                        ? `Sign in to Sync ${pendingChangesCount} Local Change${pendingChangesCount === 1 ? '' : 's'}`
                        : `${pendingChangesCount} स्थानीय बदलाव सिंक करने हेतु साइन-इन करें`
                      : isEn
                        ? 'Sign in with Google (Optional)'
                        : 'Google से सिंक करें (वैकल्पिक)'}
                </span>
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                  <span className="flex items-center gap-1.5 text-[11px] text-light-on-surface dark:text-dark-on-surface truncate">
                    <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                      cloud_done
                    </span>
                    <span className="truncate">{user?.email}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                    {formatSyncTime(lastSyncedAt, isEn)}
                  </span>
                </div>

                {/* Sync Frequency Selector: Manual Only vs Every 3 Minutes */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <span className="text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {isEn ? 'Sync Mode' : 'सिंक मोड'}
                  </span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => setSyncScheduleMode('manual')}
                      aria-pressed={syncScheduleMode === 'manual'}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        syncScheduleMode === 'manual'
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {isEn ? 'Manual' : 'मैनुअल'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncScheduleMode('interval_3m')}
                      aria-pressed={syncScheduleMode === 'interval_3m'}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        syncScheduleMode === 'interval_3m'
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {isEn ? 'Every 3 min' : 'हर ३ मिनट'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={syncStatus === 'syncing' || !isOnlineNetwork}
                    onClick={() => void syncNow()}
                    className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface flex items-center justify-center gap-1 hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest disabled:opacity-50 transition-colors"
                  >
                    <span
                      className={`material-symbols-outlined text-[15px] ${
                        syncStatus === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''
                      }`}
                      aria-hidden="true"
                    >
                      sync
                    </span>
                    <span>{isEn ? 'Sync Now' : 'सिंक करें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenCloudSettings();
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                  >
                    {isEn ? 'Manage' : 'प्रबंधन'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutGoogle()}
                    className="min-h-[34px] px-2 rounded-lg text-xs text-light-error dark:text-dark-error hover:bg-light-error-container/30 dark:hover:bg-dark-error-container/30 transition-colors"
                    title={isEn ? 'Sign Out' : 'साइन-आउट'}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-lg border border-light-error/30 dark:border-dark-error/30 bg-light-error-container/25 dark:bg-dark-error-container text-[11px] text-light-error dark:text-dark-error leading-relaxed">
              <div>{errorMessage}</div>
              {errorMessage.includes('not authorized in Firebase') && (
                <a
                  href="https://console.firebase.google.com/project/micro-reporter-j5gvv/authentication/settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold mt-1.5 inline-flex items-center gap-1 text-light-primary dark:text-dark-primary"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>
                  <span>{isEn ? 'Open Firebase Authorized Domains' : 'Firebase अधिकृत डोमेन सेटिंग्स खोलें'}</span>
                </a>
              )}
              {quotaUpgradeUrl && (
                <a
                  href={quotaUpgradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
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
