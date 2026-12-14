import React, { useEffect, useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { AppLanguageMode } from '../lib/i18n';

interface PWAInstallButtonProps {
  languageMode: AppLanguageMode;
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  languageMode,
  variant = 'header',
}) => {
  const isEn = languageMode === 'en';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  // In header mode, stay invisible when already installed or when neither prompt nor iOS is detected
  if (variant === 'header') {
    if (isInstalled) return null;
    if (!isInstallable && !isIOS) return null;
  }

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const renderGuideModal = () => {
    if (!showGuideModal) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 print:hidden"
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Install AstroPI App' : 'AstroPI ऐप इंस्टॉल करें'}
        onClick={() => setShowGuideModal(false)}
      >
        <div
          className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 shadow-xl flex flex-col gap-4 overscroll-contain"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
            <div>
              <h3 className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isIOS
                  ? isEn
                    ? 'Install on iPhone / iPad'
                    : 'iPhone / iPad पर इंस्टॉल करें'
                  : isEn
                    ? 'Install AstroPI PWA'
                    : 'AstroPI ऐप इंस्टॉल करें'}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'Full offline Lahiri Panchang, Kundali & Bhakti reader.'
                  : 'संपूर्ण ऑफ़लाइन लाहिड़ी पंचांग, कुंडली व भक्ति संग्रह।'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Close"
              className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>

          {isIOS ? (
            <ol className="flex flex-col gap-2.5 text-sm text-light-on-surface dark:text-dark-on-surface list-decimal pl-5">
              <li>
                {isEn ? (
                  <>
                    Tap the <strong>Share</strong> icon in the Safari toolbar.
                  </>
                ) : (
                  <>
                    Safari टूलबार में नीचे स्थित <strong>Share</strong> बटन पर टैप करें।
                  </>
                )}
              </li>
              <li>
                {isEn ? (
                  <>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    नीचे स्क्रॉल करें और <strong>Add to Home Screen</strong> चुनें।
                  </>
                )}
              </li>
              <li>
                {isEn ? (
                  <>
                    Tap <strong>Add</strong> to launch AstroPI in standalone mode.
                  </>
                ) : (
                  <>
                    दाईं ओर ऊपर <strong>Add</strong> पर टैप करें — ऐप होम स्क्रीन पर जुड़ जाएगा।
                  </>
                )}
              </li>
            </ol>
          ) : (
            <ol className="flex flex-col gap-2.5 text-sm text-light-on-surface dark:text-dark-on-surface list-decimal pl-5">
              <li>
                {isEn
                  ? 'Open this app directly in Chrome, Edge, or Brave (outside an embedded preview).'
                  : 'इस ऐप को Chrome, Edge या Brave ब्राउज़र में खोलें।'}
              </li>
              <li>
                {isEn
                  ? 'Click the Install icon in the address bar or open the browser menu and select "Install AstroPI".'
                  : 'एड्रेस बार में Install आइकन दबाएँ या ब्राउज़र मेन्यू से "Install AstroPI" चुनें।'}
              </li>
            </ol>
          )}

          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="w-full min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors"
          >
            {isEn ? 'Got It' : 'ठीक है'}
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'card') {
    return (
      <>
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isInstalled ? 'verified' : 'install_mobile'}
              </span>
            </span>
            <div>
              <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isInstalled
                  ? isEn
                    ? 'AstroPI PWA Installed'
                    : 'AstroPI ऐप इंस्टॉल है'
                  : isEn
                    ? 'Install AstroPI — Surya Panchang'
                    : 'AstroPI — सूर्य पंचांग ऐप इंस्टॉल करें'}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isInstalled
                  ? isEn
                    ? 'Running in standalone offline-first app mode.'
                    : 'स्टैंडअलोन ऑफ़लाइन-फ़र्स्ट ऐप मोड में सक्रिय।'
                  : isEn
                    ? 'Launch from your home screen with 100% offline Panchang, Kundali & Bhakti texts.'
                    : 'होम स्क्रीन से सीधे चलाएँ — १००% ऑफ़लाइन पंचांग, कुंडली व भक्ति संग्रह।'}
              </p>
            </div>
          </div>

          {!isInstalled && (
            <button
              type="button"
              onClick={handleTriggerInstall}
              className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                download
              </span>
              <span>
                {isInstallable
                  ? isEn
                    ? 'Install App'
                    : 'ऐप इंस्टॉल करें'
                  : isIOS
                    ? isEn
                      ? 'iOS Install Steps'
                      : 'iOS इंस्टॉल विधि'
                    : isEn
                      ? 'Install Guide'
                      : 'इंस्टॉल गाइड'}
              </span>
            </button>
          )}
        </article>
        {renderGuideModal()}
      </>
    );
  }

  // Compact header button (only renders when installable on Chromium or on iOS Safari)
  return (
    <>
      <button
        type="button"
        onClick={handleTriggerInstall}
        className="hidden md:inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        title={isEn ? 'Install AstroPI PWA' : 'AstroPI ऐप इंस्टॉल करें'}
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          download
        </span>
        <span>{isEn ? 'Install' : 'इंस्टॉल'}</span>
      </button>
      {renderGuideModal()}
    </>
  );
};

export const OfflineIndicator: React.FC<{ languageMode: AppLanguageMode }> = ({
  languageMode,
}) => {
  const isOnline = useOnlineStatus();
  const isEn = languageMode === 'en';

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(74px+env(safe-area-inset-bottom))] md:bottom-4 left-3 md:left-[88px] lg:left-[264px] right-3 sm:right-auto sm:max-w-sm z-40 flex items-center gap-2 rounded-lg border border-light-secondary dark:border-dark-secondary bg-light-surface-container-lowest dark:bg-dark-surface-container px-3.5 py-2 text-xs font-medium text-light-on-surface dark:text-dark-on-surface shadow-lg print:hidden"
    >
      <span className="material-symbols-outlined text-[16px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
        cloud_off
      </span>
      <span>
        {isEn
          ? 'Offline Mode — All Panchang, Kundali & Bhakti calculations work locally.'
          : 'ऑफ़लाइन मोड — पंचांग, कुंडली व भक्ति गणनाएँ स्थानीय रूप से सक्रिय हैं।'}
      </span>
    </div>
  );
};
