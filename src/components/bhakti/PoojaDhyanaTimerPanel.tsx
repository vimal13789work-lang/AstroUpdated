import React, { useEffect, useRef, useState } from 'react';
import {
  DHYANA_SOUNDSCAPE_OPTIONS,
  DhyanaSoundscapeEngine,
  SoundscapeId,
} from '../../lib/dhyanaSoundscape';
import { AppLanguageMode } from '../../lib/i18n';
import { getSharedAudioContext } from '../../lib/uxEnhancements';

interface PoojaDhyanaTimerPanelProps {
  languageMode: AppLanguageMode;
}

const PRESET_MINUTES = [5, 11, 15, 21, 30] as const;

function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playCompletionBell(): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [
      { freq: 432, gain: 0.24, decay: 3.4 },
      { freq: 864, gain: 0.09, decay: 2.4 },
      { freq: 1296, gain: 0.04, decay: 1.6 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.gain, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // already disconnected
        }
      };
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    }
  } catch {
    // ignore Web Audio autoplay restrictions
  }
}

export const PoojaDhyanaTimerPanel: React.FC<PoojaDhyanaTimerPanelProps> = ({
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [selectedMinutes, setSelectedMinutes] = useState<number>(11);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(11 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedMessage, setCompletedMessage] = useState<boolean>(false);
  const [soundscape, setSoundscape] = useState<SoundscapeId>('om-chanting');
  const [volume, setVolume] = useState<number>(0.55);

  const engineRef = useRef<DhyanaSoundscapeEngine | null>(null);

  useEffect(() => {
    engineRef.current = new DhyanaSoundscapeEngine();
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync soundscape playback with timer running state
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isRunning && soundscape !== 'off') {
      engine.start(soundscape, volume);
    } else {
      engine.stop();
    }
  }, [isRunning, soundscape]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          setCompletedMessage(true);
          engineRef.current?.stop();
          playCompletionBell();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const handleSelectDuration = (mins: number) => {
    setIsRunning(false);
    setCompletedMessage(false);
    setSelectedMinutes(mins);
    setRemainingSeconds(mins * 60);
  };

  const handleToggleStart = () => {
    setCompletedMessage(false);
    if (remainingSeconds <= 0) {
      setRemainingSeconds(selectedMinutes * 60);
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setCompletedMessage(false);
    setRemainingSeconds(selectedMinutes * 60);
    engineRef.current?.stop();
  };

  const totalSeconds = Math.max(1, selectedMinutes * 60);
  const progressRatio = 1 - remainingSeconds / totalSeconds;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Pooja & Dhyana Timer' : 'पूजा व ध्यान टाइमर'}
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            {isEn
              ? 'Offline Web Audio soundscape + completion brass bell'
              : 'ऑफ़लाइन वेब ऑडियो नाद एवं समापन मंदिर घंटानाद'}
          </p>
        </div>
        <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary" aria-hidden="true">
          self_improvement
        </span>
      </header>

      {/* Circular Countdown & Duration Presets */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              className="stroke-light-primary dark:stroke-dark-primary transition-all duration-300 motion-reduce:transition-none"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="absolute font-mono text-lg font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatTimerClock(remainingSeconds)}
          </span>
        </div>

        <div className="flex-1 flex flex-col gap-2">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Session Duration' : 'अवधि चुनें'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_MINUTES.map((m) => {
              const active = selectedMinutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSelectDuration(m)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {m}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Soundscape Picker */}
      <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Ambient Dhyana Soundscape' : 'ध्यान परिवेश ध्वनि (Soundscape)'}
          </span>
          <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {Math.round(volume * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {DHYANA_SOUNDSCAPE_OPTIONS.map((opt) => {
            const active = soundscape === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSoundscape(opt.id)}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  active
                    ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-semibold'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/60 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <div>{opt.labelHi}</div>
                <div className="text-[11px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {opt.shortDescHi}
                </div>
              </button>
            );
          })}
        </div>

        {soundscape !== 'off' && (
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={volume}
            aria-label={isEn ? 'Soundscape volume' : 'ध्वनि तीव्रता'}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-light-primary dark:accent-dark-primary"
          />
        )}
      </div>

      {completedMessage && (
        <div className="rounded-lg border border-light-tertiary/40 dark:border-dark-tertiary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 py-2 text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
          {isEn
            ? 'Dhyana session complete. Shanti, Shanti, Shanti.'
            : 'ध्यान सत्र पूर्ण हुआ। ॐ शांतिः शांतिः शांतिः।'}
        </div>
      )}

      <footer className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={handleReset}
          className="px-3.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          {isEn ? 'Reset' : 'रीसेट'}
        </button>

        <button
          type="button"
          onClick={handleToggleStart}
          className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {isRunning ? 'pause' : 'play_arrow'}
          </span>
          <span>
            {isRunning
              ? isEn
                ? 'Pause Dhyana'
                : 'ध्यान रोकें'
              : isEn
                ? 'Start Dhyana'
                : 'ध्यान प्रारंभ करें'}
          </span>
        </button>
      </footer>
    </article>
  );
};
