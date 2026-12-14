import React, { useState } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import {
  SWISS_EPH_EXPECTED_TOTAL_BYTES,
  formatMegabytes,
} from '../../lib/swissEphManager';

interface AstroEngineSettingsCardProps {
  languageMode: AppLanguageMode;
}

export const AstroEngineSettingsCard: React.FC<AstroEngineSettingsCardProps> = ({
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const {
    astroEngineStatus,
    astroEngineDownload,
    selectAstroEngine,
    downloadHighPrecisionEngine,
    cancelHighPrecisionDownload,
    removeHighPrecisionEngine,
  } = useAppSettings();

  const [confirmRemove, setConfirmRemove] = useState(false);
  const [showRestrictions, setShowRestrictions] = useState(true);

  const isDownloading =
    astroEngineDownload.stage === 'downloading' ||
    astroEngineDownload.stage === 'initializing';
  const isHighActive = astroEngineStatus.activeTier === 'high';
  const isHighDownloaded = astroEngineStatus.isDownloaded;
  const packSizeLabel = formatMegabytes(
    astroEngineStatus.storedBytes > 0
      ? astroEngineStatus.storedBytes
      : SWISS_EPH_EXPECTED_TOTAL_BYTES
  );

  const downloadedDateLabel = astroEngineStatus.downloadedAt
    ? new Date(astroEngineStatus.downloadedAt).toLocaleString(
        isEn ? 'en-IN' : 'hi-IN',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }
      )
    : null;

  return (
    <article
      id="astro-engine-settings"
      className="lg:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-5"
    >
      {/* Card Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            {isEn
              ? 'Offline Ephemeris Engine · 100% Local Computation'
              : 'ऑफ़लाइन खगोलीय गणना इंजन · 100% स्थानीय गणना'}
          </div>
          <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
            {isEn
              ? 'Astrology Calculation Engine (Low Size vs. High Size)'
              : 'ज्योतिष गणना इंजन चयन (कम आकार बनाम उच्च सटीकता)'}
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-3xl leading-relaxed">
            {isEn
              ? 'Choose between the lightweight built-in engine (default) or download the ultra-precision Swiss Ephemeris WebAssembly pack once for permanent offline use.'
              : 'डिफ़ॉल्ट हल्के इंजन का उपयोग करें या एक बार उच्च-सटीकता स्विस इफेमेरिस (WASM + JPL DE431) पैक डाउनलोड कर पूर्णतः ऑफ़लाइन गणना सक्रिय करें।'}
          </p>
        </div>

        <div className="text-left md:text-right shrink-0">
          <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Currently Active' : 'वर्तमान सक्रिय इंजन'}
          </div>
          <div className="text-xs font-semibold text-light-primary dark:text-dark-primary mt-0.5 font-mono tabular-nums">
            {astroEngineStatus.isInitializing
              ? isEn
                ? 'Loading Local Pack...'
                : 'स्थानीय पैक लोड हो रहा है...'
              : isHighActive
                ? isEn
                  ? 'High Size · Swiss Ephemeris (Offline)'
                  : 'उच्च सटीकता · स्विस इफेमेरिस (ऑफ़लाइन)'
                : isEn
                  ? 'Low Size · NASA VSOP87 (Default)'
                  : 'कम आकार · NASA VSOP87 (डिफ़ॉल्ट)'}
          </div>
        </div>
      </div>

      {/* Two Engine Options Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* OPTION 1: LOW SIZE ENGINE (DEFAULT) */}
        <div
          className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
            !isHighActive
              ? 'border-light-primary dark:border-dark-primary bg-light-primary/6 dark:bg-dark-primary/10'
              : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
          }`}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '1. Low Size Astro Engine' : '1. कम आकार खगोल इंजन (डिफ़ॉल्ट)'}
                </h3>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn
                    ? 'NASA VSOP87 + IAU 2000B Nutation · Built-in Default'
                    : 'NASA VSOP87 + IAU 2000B · अंतर्निहित डिफ़ॉल्ट'}
                </div>
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  !isHighActive
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {!isHighActive
                  ? isEn
                    ? '✓ Active'
                    : '✓ सक्रिय'
                  : isEn
                    ? 'Built-in'
                    : 'अंतर्निहित'}
              </span>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Fast, zero-download astronomy engine included inside the app. Accurate to ~1–10 arcseconds for planetary positions, Nakshatras, Dashas, Panchang timings, and daily transits.'
                : 'ऐप में पहले से शामिल तेज़ व हल्का खगोल इंजन। ग्रह स्थिति, नक्षत्र, दशा, पंचांग समय और गोचर के लिए ~1–10 विकला तक सटीक।'}
            </p>

            {/* Key Specs */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-xs">
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Size' : 'आकार'}
                </div>
                <div className="font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  ~120 KB
                </div>
              </div>
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Precision' : 'सटीकता'}
                </div>
                <div className="font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  ~1–10&Prime;
                </div>
              </div>
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'License' : 'लाइसेंस'}
                </div>
                <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  MIT Free
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-2">
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Ready offline immediately' : 'तुरंत ऑफ़लाइन उपलब्ध'}
            </span>
            <button
              type="button"
              disabled={!isHighActive || isDownloading}
              onClick={() => void selectAstroEngine('low')}
              className={`px-3.5 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                !isHighActive
                  ? 'border border-light-primary/40 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary bg-transparent cursor-default'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 disabled:opacity-50'
              }`}
            >
              {!isHighActive
                ? isEn
                  ? 'Selected (Default)'
                  : 'चयनित (डिफ़ॉल्ट)'
                : isEn
                  ? 'Switch to Low Size'
                  : 'कम आकार चुनें'}
            </button>
          </div>
        </div>

        {/* OPTION 2: HIGH SIZE ENGINE (DOWNLOADABLE SWISS EPHEMERIS WASM) */}
        <div
          className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
            isHighActive
              ? 'border-light-primary dark:border-dark-primary bg-light-primary/6 dark:bg-dark-primary/10'
              : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
          }`}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? '2. High Size Astro Engine (Ultra-Precision)'
                    : '2. उच्च सटीकता खगोल इंजन (स्विस इफेमेरिस)'}
                </h3>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {isEn
                    ? 'Swiss Ephemeris WASM + JPL DE431 Tables · Optional Download'
                    : 'स्विस इफेमेरिस WASM + JPL DE431 तालिकाएँ · वैकल्पिक डाउनलोड'}
                </div>
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                  isHighActive
                    ? 'text-light-primary dark:text-dark-primary'
                    : isHighDownloaded
                      ? 'text-light-tertiary dark:text-dark-tertiary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isHighActive
                  ? isEn
                    ? '✓ Active Offline'
                    : '✓ सक्रिय ऑफ़लाइन'
                  : isHighDownloaded
                    ? isEn
                      ? 'Downloaded'
                      : 'डाउनलोड पूर्ण'
                    : isEn
                      ? 'Not Downloaded'
                      : 'डाउनलोड नहीं'}
              </span>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Professional observatory-grade Swiss Ephemeris with JPL DE431 data files (sepl_18, semo_18, seas_18) and native official Lahiri Ayanamsa for milliarcsecond Drik Panchang & Jagannatha Hora parity.'
                : 'प्रोफेशनल वेधशाला-स्तरीय स्विस इफेमेरिस व JPL DE431 फ़ाइलें (sepl_18, semo_18, seas_18) तथा मूल लाहिड़ी अयनांश — दृक पंचांग व जगन्नाथ होरा के समतुल्य मिली-आर्कसेकंड सटीकता।'}
            </p>

            {/* Key Specs */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-xs">
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Download Size' : 'डाउनलोड आकार'}
                </div>
                <div className="font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {packSizeLabel}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Precision' : 'सटीकता'}
                </div>
                <div className="font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  0.001&Prime; (DE431)
                </div>
              </div>
              <div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'JPL Range' : 'JPL अवधि'}
                </div>
                <div className="font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  1800–2399
                </div>
              </div>
            </div>

            {/* LIVE DOWNLOAD PROGRESS */}
            {isDownloading && (
              <div
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {astroEngineDownload.stage === 'initializing'
                      ? isEn
                        ? 'Initializing offline WebAssembly runtime...'
                        : 'ऑफ़लाइन वेब-असेंबली इंजन प्रारंभ हो रहा है...'
                      : isEn
                        ? `Downloading (${astroEngineDownload.currentFileIndex}/${astroEngineDownload.totalFiles}): ${astroEngineDownload.currentFileEn}`
                        : `डाउनलोड हो रहा है (${astroEngineDownload.currentFileIndex}/${astroEngineDownload.totalFiles}): ${astroEngineDownload.currentFileHi}`}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary shrink-0">
                    {astroEngineDownload.percent}%
                  </span>
                </div>

                {/* Progress Track */}
                <div className="w-full h-2.5 rounded-full bg-light-outline-variant/45 dark:bg-dark-outline-variant/45 overflow-hidden">
                  <div
                    className="h-full bg-light-primary dark:bg-dark-primary transition-[width] duration-150 ease-out"
                    style={{ width: `${astroEngineDownload.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>
                    {formatMegabytes(astroEngineDownload.loadedBytes)} /{' '}
                    {formatMegabytes(astroEngineDownload.totalBytes)}
                  </span>
                  {astroEngineDownload.stage === 'downloading' && (
                    <button
                      type="button"
                      onClick={cancelHighPrecisionDownload}
                      className="font-sans font-semibold text-light-error dark:text-dark-error hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                    >
                      {isEn ? 'Cancel' : 'रद्द करें'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* DOWNLOAD ERROR FEEDBACK */}
            {astroEngineDownload.stage === 'error' && (
              <div className="p-3 rounded-lg border border-light-error/40 dark:border-dark-error/40 bg-light-error-container/25 dark:bg-dark-error-container/20 text-xs text-light-error dark:text-dark-error flex flex-col gap-1">
                <div className="font-semibold">
                  {isEn
                    ? 'Download failed — internet is required once to fetch the offline pack.'
                    : 'डाउनलोड विफल — ऑफ़लाइन पैक प्राप्त करने हेतु एक बार इंटरनेट आवश्यक है।'}
                </div>
                {astroEngineDownload.errorMessage && (
                  <div className="text-[11px] opacity-90 font-mono tabular-nums">
                    {astroEngineDownload.errorMessage}
                  </div>
                )}
              </div>
            )}

            {/* DOWNLOAD COMPLETE & 100% OFFLINE CONFIRMATION */}
            {isHighDownloaded && !isDownloading && (
              <div className="p-3.5 rounded-lg border border-light-tertiary/45 dark:border-dark-tertiary/45 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-light-tertiary dark:text-dark-tertiary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      offline_pin
                    </span>
                    <span>
                      {isEn
                        ? 'Download Complete · All Engine Activity Runs 100% Offline'
                        : 'डाउनलोड पूर्ण · सभी गणनाएँ अब 100% ऑफ़लाइन होंगी'}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn
                    ? `The ${packSizeLabel} Swiss Ephemeris pack is saved in your browser's local offline storage${downloadedDateLabel ? ` (${downloadedDateLabel})` : ''}. Panchang, Kundali, Dashas, Transits, and Observatory calculations require zero internet or external APIs.`
                    : `${packSizeLabel} स्विस इफेमेरिस पैक आपके ब्राउज़र के स्थानीय ऑफ़लाइन भंडारण में सहेजा जा चुका है${downloadedDateLabel ? ` (${downloadedDateLabel})` : ''}। पंचांग, कुंडली, दशा, गोचर और वेधशाला गणनाएँ बिना इंटरनेट या API के चलेंगी।`}
                </p>
              </div>
            )}
          </div>

          {/* Action Row for High Size Engine */}
          <div className="pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-wrap items-center justify-between gap-2">
            {!isHighDownloaded ? (
              <>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {astroEngineStatus.wasmSupported
                    ? isEn
                      ? 'One-time download · Cached offline'
                      : 'एक बार डाउनलोड · स्थायी ऑफ़लाइन कैश'
                    : isEn
                      ? 'WebAssembly unsupported on this browser'
                      : 'इस ब्राउज़र में WebAssembly समर्थित नहीं'}
                </span>
                <button
                  type="button"
                  disabled={isDownloading || !astroEngineStatus.wasmSupported}
                  onClick={() => void downloadHighPrecisionEngine()}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    download
                  </span>
                  <span>
                    {isDownloading
                      ? isEn
                        ? `Downloading ${astroEngineDownload.percent}%`
                        : `डाउनलोड ${astroEngineDownload.percent}%`
                      : astroEngineDownload.stage === 'error'
                        ? isEn
                          ? `Retry Download (${packSizeLabel})`
                          : `पुनः डाउनलोड करें (${packSizeLabel})`
                        : isEn
                          ? `Download High Size Engine (${packSizeLabel})`
                          : `उच्च सटीकता इंजन डाउनलोड करें (${packSizeLabel})`}
                  </span>
                </button>
              </>
            ) : (
              <>
                {!confirmRemove ? (
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => setConfirmRemove(true)}
                    className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-error hover:text-light-error whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      delete_outline
                    </span>
                    <span>
                      {isEn ? `Remove Pack (${packSizeLabel})` : `पैक हटाएँ (${packSizeLabel})`}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRemove(false);
                        void removeHighPrecisionEngine();
                      }}
                      className="px-2.5 min-h-[34px] rounded-lg bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[11px] font-semibold whitespace-nowrap"
                    >
                      {isEn ? 'Confirm Remove' : 'हटाने की पुष्टि'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemove(false)}
                      className="px-2.5 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap"
                    >
                      {isEn ? 'Cancel' : 'रद्द'}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isHighActive || astroEngineStatus.isInitializing || isDownloading}
                  onClick={() => void selectAstroEngine('high')}
                  className={`px-3.5 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isHighActive
                      ? 'border border-light-primary/40 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary bg-transparent cursor-default'
                      : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 disabled:opacity-50'
                  }`}
                >
                  {astroEngineStatus.isInitializing
                    ? isEn
                      ? 'Activating...'
                      : 'सक्रिय हो रहा है...'
                    : isHighActive
                      ? isEn
                        ? 'Selected (Active Offline)'
                        : 'चयनित (ऑफ़लाइन सक्रिय)'
                      : isEn
                        ? 'Use High Size Engine'
                        : 'उच्च सटीकता इंजन चुनें'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Engine Information, Coverage & Restrictions */}
      <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setShowRestrictions((v) => !v)}
          className="flex items-center justify-between gap-2 text-left text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors"
        >
          <span>
            {isEn
              ? 'Important Information, Offline Scope & Restrictions'
              : 'महत्वपूर्ण जानकारी, ऑफ़लाइन सीमा एवं तकनीकी नियम'}
          </span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {showRestrictions ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {showRestrictions && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            <div className="flex flex-col gap-0.5">
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '100% Local & Private Execution' : 'पूर्णतः स्थानीय व गोपनीय गणना'}
              </div>
              <p>
                {isEn
                  ? 'Both engines run entirely inside your browser. No birth date, time, location, or chart request is ever sent to any astrology API or external server.'
                  : 'दोनों इंजन पूरी तरह आपके ब्राउज़र में चलते हैं। कोई भी जन्म तिथि, समय या स्थान किसी बाहरी ज्योतिष API या सर्वर को नहीं भेजा जाता।'}
              </p>
            </div>

            <div className="flex flex-col gap-0.5">
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Date Coverage & Automatic Fallback' : 'तिथि सीमा व स्वतः फ़ॉलबैक'}
              </div>
              <p>
                {isEn
                  ? 'High Size JPL DE431 tables cover 1800 CE – 2399 CE at milliarcsecond accuracy. Dates outside 1800–2399 automatically use built-in Moshier calculations (~1″ accuracy across 3000 BCE – 3000 CE).'
                  : 'उच्च सटीकता JPL DE431 तालिकाएँ 1800 ई. से 2399 ई. तक मिली-आर्कसेकंड सटीकता देती हैं। इससे बाहर की तिथियों पर स्वतः Moshier गणना (~1″ सटीकता) उपयोग होती है।'}
              </p>
            </div>

            <div className="flex flex-col gap-0.5">
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Browser Storage & Private Mode Restriction' : 'ब्राउज़र भंडारण व प्राइवेट मोड सीमा'}
              </div>
              <p>
                {isEn
                  ? 'The downloaded pack is stored in your browser Cache/IndexedDB (~2.66 MB). Clearing site data, uninstalling the browser, or using Incognito/Private mode clears the pack and safely falls back to the Low Size Engine.'
                  : 'डाउनलोड किया गया ~2.66 MB पैक आपके ब्राउज़र के स्थानीय Cache/IndexedDB में रहता है। साइट डेटा साफ़ करने या प्राइवेट/इनकॉग्निटो मोड में यह हट जाएगा और ऐप सुरक्षित रूप से कम आकार इंजन पर आ जाएगा।'}
              </p>
            </div>

            <div className="flex flex-col gap-0.5">
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Memory Footprint & Open-Source Licenses' : 'मेमोरी उपयोग व ओपन-सोर्स लाइसेंस'}
              </div>
              <p>
                {isEn
                  ? 'High Size Engine requires WebAssembly and uses ~15–25 MB of runtime RAM while active. Low Size uses astronomy-engine (MIT); High Size uses Swiss Ephemeris WebAssembly (GPL-3.0 / Astrodienst AG dual license).'
                  : 'उच्च सटीकता इंजन के लिए WebAssembly और ~15–25 MB RAM आवश्यक है। कम आकार इंजन MIT (astronomy-engine) और उच्च सटीकता इंजन GPL-3.0 / Astrodienst AG (Swiss Ephemeris) लाइसेंस के अंतर्गत हैं।'}
              </p>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
