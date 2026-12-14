import React from 'react';
import { useAmbientAudio, type SoundscapePresetId } from '../../context/AmbientAudioContext';
import { pickLang, type AppLanguageMode } from '../../lib/i18n';

interface AmbientAudioMiniBarProps {
  languageMode: AppLanguageMode;
  onOpenSoundscapes: () => void;
}

export const AmbientAudioMiniBar: React.FC<AmbientAudioMiniBarProps> = ({
  languageMode,
  onOpenSoundscapes,
}) => {
  const {
    presets,
    isPlaying,
    activePreset,
    activePresetMeta,
    effectiveVolume,
    togglePlay,
    selectPreset,
    setManualVolume,
  } = useAmbientAudio();

  if (!isPlaying) return null;

  const isEn = languageMode === 'en';
  const currentIdx = Math.max(
    0,
    presets.findIndex((p) => p.id === activePreset)
  );
  const stepPreset = (delta: number) => {
    if (presets.length === 0) return;
    const nextIdx = (currentIdx + delta + presets.length) % presets.length;
    selectPreset(presets[nextIdx].id);
  };

  return (
    <aside
      aria-label={pickLang(languageMode, 'साधना नाद नियंत्रण', 'Ambient Soundscape Player')}
      className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-40 sm:w-auto rounded-2xl border border-orange-200/80 dark:border-amber-500/35 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-xl shadow-xl px-3 sm:px-3.5 py-2 sm:py-2.5 flex items-center justify-between sm:justify-start gap-2 sm:gap-3 print:hidden"
    >
      <button
        type="button"
        onClick={onOpenSoundscapes}
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activePresetMeta.colorClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
        title={pickLang(languageMode, 'नाद स्टूडियो खोलें', 'Open Soundscape Studio')}
        aria-label={pickLang(languageMode, 'नाद स्टूडियो खोलें', 'Open Soundscape Studio')}
      >
        <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
          {activePresetMeta.icon}
        </span>
      </button>

      <div className="min-w-0 flex-1 sm:flex-initial flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-light-primary dark:text-dark-primary whitespace-nowrap truncate">
            {pickLang(languageMode, 'सक्रिय नाद', 'Playing Naad')}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
            {effectiveVolume}%
          </span>
        </div>

        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => stepPreset(-1)}
            title={pickLang(languageMode, 'पिछला नाद', 'Previous Soundscape')}
            aria-label={pickLang(languageMode, 'पिछला नाद', 'Previous Soundscape')}
            className="w-8 h-8 sm:w-6 sm:h-6 rounded-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              chevron_left
            </span>
          </button>

          <label className="sr-only" htmlFor="ambient-mini-preset">
            {pickLang(languageMode, 'नाद प्रकार चुनें', 'Select soundscape preset')}
          </label>
          <select
            id="ambient-mini-preset"
            value={activePreset}
            onChange={(e) => selectPreset(e.target.value as SoundscapePresetId)}
            className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface bg-transparent border-0 p-0 pr-1 focus:outline-none cursor-pointer min-w-0 w-full sm:max-w-[140px] truncate"
          >
            {presets.map((preset) => (
              <option
                key={preset.id}
                value={preset.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
              >
                {isEn ? preset.nameEn : preset.nameHi}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stepPreset(1)}
            title={pickLang(languageMode, 'अगला नाद', 'Next Soundscape')}
            aria-label={pickLang(languageMode, 'अगला नाद', 'Next Soundscape')}
            className="w-8 h-8 sm:w-6 sm:h-6 rounded-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
      </div>

      <div className="flex sm:hidden items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setManualVolume(Math.max(5, effectiveVolume - 15))}
          aria-label={pickLang(languageMode, 'ध्वनि कम करें', 'Decrease volume')}
          className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            volume_down
          </span>
        </button>
        <button
          type="button"
          onClick={() => setManualVolume(Math.min(100, effectiveVolume + 15))}
          aria-label={pickLang(languageMode, 'ध्वनि बढ़ाएँ', 'Increase volume')}
          className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            volume_up
          </span>
        </button>
      </div>

      <div className="hidden sm:flex items-center gap-1.5">
        <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">
          volume_up
        </span>
        <input
          type="range"
          min={5}
          max={100}
          value={effectiveVolume}
          onChange={(e) => setManualVolume(Number(e.target.value))}
          aria-label={pickLang(languageMode, 'ध्वनि स्तर', 'Soundscape volume')}
          className="w-20 accent-light-primary dark:accent-dark-primary cursor-pointer"
        />
      </div>

      <button
        type="button"
        onClick={togglePlay}
        title={pickLang(languageMode, 'नाद रोकें', 'Pause soundscape')}
        aria-label={pickLang(languageMode, 'नाद रोकें', 'Pause soundscape')}
        className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#C81E3A] to-[#EA580C] dark:from-[#FFB703] dark:to-[#FB7185] text-white dark:text-[#1A1000] flex items-center justify-center shrink-0 hover:brightness-110 shadow-sm cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          pause
        </span>
      </button>
    </aside>
  );
};
