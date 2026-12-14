import React from 'react';
import { type AppLanguageMode } from '../../lib/i18n';
import { useAmbientAudio } from '../../context/AmbientAudioContext';

interface VedicAmbientSoundscapePanelProps {
  languageMode: AppLanguageMode;
  compact?: boolean;
  onJumpToFocusLogs?: () => void;
}

export const VedicAmbientSoundscapePanel: React.FC<VedicAmbientSoundscapePanelProps> = ({
  languageMode,
  compact = false,
  onJumpToFocusLogs,
}) => {
  const isEn = languageMode === 'en';
  const {
    presets,
    isPlaying,
    activePreset,
    autoLinkEnabled,
    effectiveVolume,
    focusEnergy,
    togglePlay,
    selectPreset,
    setAutoLinkEnabled,
    setManualVolume,
    applyRecommendedPreset,
  } = useAmbientAudio();

  const recommendedMeta = presets.find((p) => p.id === focusEnergy.recommendedPreset);

  if (compact) {
    return (
      <section
        aria-label={isEn ? 'Sadhana Soundscapes Audio Manager' : 'साधना ध्वनि वातावरण प्रबंधक'}
        className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 flex flex-wrap items-center justify-between gap-2"
      >
        {/* Left: Soundscape status icon + 5 Icon-only preset buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            title={
              isEn
                ? `Sadhana Soundscapes · ${isPlaying ? 'Playing' : 'Off'}`
                : `साधना ध्वनि वातावरण · ${isPlaying ? 'सक्रिय' : 'बंद'}`
            }
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              graphic_eq
            </span>
          </span>

          <div
            role="group"
            aria-label={isEn ? 'Soundscape Presets' : 'नाद विकल्प'}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap py-0.5 max-w-full overscroll-x-contain"
          >
            {presets.map((preset) => {
              const isSelected = activePreset === preset.id;
              const name = isEn ? preset.nameEn : preset.nameHi;
              const desc = isEn ? preset.descEn : preset.descHi;
              const tooltip = `${name}${isSelected ? (isEn ? ' (Selected)' : ' (चयनित)') : ''} — ${desc}`;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id)}
                  aria-pressed={isSelected}
                  aria-label={name}
                  title={tooltip}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                    isSelected
                      ? `${preset.colorClass} ring-2 ring-amber-500 dark:ring-amber-400 shadow-xs scale-[1.03]`
                      : 'border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    {preset.icon}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Volume Bar + Play/Pause Icon Button */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <label
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40"
            title={isEn ? `Volume: ${effectiveVolume}%` : `ध्वनि तीव्रता: ${effectiveVolume}%`}
          >
            <span
              className="material-symbols-outlined text-[17px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
              aria-hidden="true"
            >
              {effectiveVolume <= 25
                ? 'volume_mute'
                : effectiveVolume <= 55
                  ? 'volume_down'
                  : 'volume_up'}
            </span>
            <input
              type="range"
              min="5"
              max="100"
              value={effectiveVolume}
              onChange={(e) => setManualVolume(Number(e.target.value))}
              aria-label={isEn ? 'Soundscape volume' : 'ध्वनि तीव्रता'}
              className="w-20 sm:w-24 accent-amber-600 dark:accent-amber-400 h-1.5 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high cursor-pointer"
            />
            <span className="font-mono tabular-nums text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface w-8 text-right">
              {effectiveVolume}%
            </span>
          </label>

          <button
            type="button"
            onClick={togglePlay}
            aria-pressed={isPlaying}
            aria-label={
              isPlaying
                ? isEn
                  ? 'Pause Soundscape'
                  : 'ध्वनि रोकें'
                : isEn
                  ? 'Play Soundscape'
                  : 'नाद प्रारंभ करें'
            }
            title={
              isPlaying
                ? isEn
                  ? 'Pause Soundscape'
                  : 'ध्वनि बंद करें'
                : isEn
                  ? 'Play Soundscape'
                  : 'नाद प्रारंभ'
            }
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
              isPlaying
                ? 'bg-amber-600 text-white hover:bg-amber-700 shadow-xs'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {isPlaying ? 'pause' : 'play_arrow'}
            </span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={isEn ? 'Sadhana Soundscapes Audio Manager' : 'साधना ध्वनि वातावरण प्रबंधक'}
      className={`rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low ${
        compact ? 'p-4 space-y-3' : 'p-4 md:p-5 space-y-4'
      }`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              graphic_eq
            </span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-headline font-semibold text-sm md:text-base text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Sadhana Soundscapes' : 'साधना ध्वनि वातावरण (Soundscapes)'}
              </h3>
              <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                · {isPlaying ? (isEn ? 'Playing' : 'सक्रिय') : isEn ? 'Off' : 'बंद'}
              </span>
            </div>
            {!compact && (
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Ambient chants, temple bells & rain tuned to your Focus and Energy logs for deep work'
                  : 'गहन कार्य व ध्यान हेतु आपकी एकाग्रता व ऊर्जा लॉग के अनुसार स्वतः समायोजित वैदिक ध्वनि'}
              </p>
            )}
          </div>
        </div>

        {/* Master Volume Slider + Toggle On/Off */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label className="flex items-center gap-2 text-xs">
            <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
              {effectiveVolume <= 25 ? 'volume_mute' : effectiveVolume <= 55 ? 'volume_down' : 'volume_up'}
            </span>
            <input
              type="range"
              min="5"
              max="100"
              value={effectiveVolume}
              onChange={(e) => setManualVolume(Number(e.target.value))}
              aria-label={isEn ? 'Soundscape volume' : 'ध्वनि तीव्रता'}
              className="w-20 sm:w-24 accent-light-primary dark:accent-dark-primary h-1.5 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high cursor-pointer"
            />
            <span className="font-mono tabular-nums text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface w-8 text-right">
              {effectiveVolume}%
            </span>
          </label>

          <button
            type="button"
            onClick={togglePlay}
            aria-pressed={isPlaying}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              isPlaying
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              {isPlaying ? 'pause' : 'play_arrow'}
            </span>
            <span>
              {isPlaying
                ? isEn
                  ? 'Turn Off'
                  : 'ध्वनि बंद करें'
                : isEn
                  ? 'Turn On'
                  : 'नाद प्रारंभ'}
            </span>
          </button>
        </div>
      </div>

      {!compact && (
        <>
          {/* Focus & Energy Log Volume Linkage Strip */}
          <div className="rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 p-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? focusEnergy.modeLabelEn : focusEnergy.modeLabelHi}
                </span>
                <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary font-semibold">
                  {isEn
                    ? `Focus ${focusEnergy.focus}/5 · Energy ${focusEnergy.energy}/5 · Adaptive ${focusEnergy.adaptiveVolume}%`
                    : `एकाग्रता ${focusEnergy.focus}/5 · ऊर्जा ${focusEnergy.energy}/5 · अनुशंसित ${focusEnergy.adaptiveVolume}%`}
                </span>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ·{' '}
                  {focusEnergy.hasUserLog
                    ? isEn
                      ? focusEnergy.isTodayLog
                        ? 'From today’s log'
                        : `From log ${focusEnergy.sourceDateKey}`
                      : focusEnergy.isTodayLog
                        ? 'आज के लॉग पर आधारित'
                        : `लॉग ${focusEnergy.sourceDateKey} से`
                    : isEn
                      ? 'Baseline (log Focus/Energy to personalize)'
                      : 'आधार मान (लॉग करने पर स्वतः अद्यतन)'}
                </span>
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? focusEnergy.rationaleEn : focusEnergy.rationaleHi}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAutoLinkEnabled(!autoLinkEnabled)}
                aria-pressed={autoLinkEnabled}
                className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                  autoLinkEnabled
                    ? 'bg-light-primary/12 dark:bg-dark-primary/20 border-light-primary/40 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary font-semibold'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                {autoLinkEnabled
                  ? isEn
                    ? 'Auto-Link Vol: ON'
                    : 'स्वतः तीव्रता: चालू'
                  : isEn
                    ? 'Auto-Link Vol: Manual'
                    : 'तीव्रता: मैनुअल'}
              </button>

              {recommendedMeta && activePreset !== focusEnergy.recommendedPreset && (
                <button
                  type="button"
                  onClick={applyRecommendedPreset}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn
                    ? `Try ${recommendedMeta.nameEn}`
                    : `${recommendedMeta.nameHi} चुनें`}
                </button>
              )}

              {onJumpToFocusLogs && (
                <button
                  type="button"
                  onClick={onJumpToFocusLogs}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Update Focus/Energy →' : 'ऊर्जा लॉग बदलें →'}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* Preset Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {presets.map((preset) => {
          const isSelected = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => selectPreset(preset.id)}
              aria-pressed={isSelected}
              className={`p-3 rounded-lg border text-left flex flex-col justify-between gap-2 transition-colors ${
                isSelected
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                  : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`w-7 h-7 rounded-md flex items-center justify-center ${preset.colorClass}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {preset.icon}
                  </span>
                </span>
                {isSelected && (
                  <span className="text-[10px] font-semibold text-light-primary dark:text-dark-primary">
                    {isPlaying ? (isEn ? 'Live' : 'सक्रिय') : isEn ? 'Selected' : 'चयनित'}
                  </span>
                )}
              </div>

              <div>
                <h4 className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? preset.nameEn : preset.nameHi}
                </h4>
                {!compact && (
                  <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 line-clamp-2">
                    {isEn ? preset.descEn : preset.descHi}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
