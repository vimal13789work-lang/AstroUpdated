import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import { DeepDashaPlanetProfile } from '../../lib/vedicDashaPsychology';
import { buildDashaMantraRecommendation } from '../../lib/dashaMantraRecommendation';
import {
  DevotionalTanpuraDrone,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';

export interface GuidedSadhanaSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  mahaPlanet: DeepDashaPlanetProfile;
  languageMode: AppLanguageMode;
  onJapaComplete?: (countDelta: number) => void;
}

type SessionDurationMinutes = 3 | 5 | 11;
type BreathingModeId = 'planet' | 'sama' | 'calm478';
type BreathPhaseKey = 'inhale' | 'hold' | 'exhale' | 'rest';

interface BreathPhaseCycle {
  inhale: number;
  hold: number;
  exhale: number;
  rest: number;
}

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

function normalizeDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)));
}

function parsePlanetPranayamaRatio(raw: string): BreathPhaseCycle {
  const normalized = normalizeDevanagariDigits(raw);
  const nums = (normalized.match(/\d+/g) ?? [])
    .map((n) => Math.max(1, Math.min(12, Number(n))))
    .filter((n) => Number.isFinite(n));

  if (nums.length >= 4) {
    return { inhale: nums[0], hold: nums[1], exhale: nums[2], rest: nums[3] };
  }
  if (nums.length === 3) {
    return { inhale: nums[0], hold: nums[1], exhale: nums[2], rest: 0 };
  }
  if (nums.length === 2) {
    return { inhale: nums[0], hold: 0, exhale: nums[1], rest: 0 };
  }
  return { inhale: 4, hold: 2, exhale: 6, rest: 0 };
}

export const GuidedSadhanaSessionModal: React.FC<GuidedSadhanaSessionModalProps> = ({
  isOpen,
  onClose,
  mahaPlanet,
  languageMode,
  onJapaComplete,
}) => {
  const isEn = languageMode === 'en';
  const recommendation = useMemo(
    () => buildDashaMantraRecommendation(mahaPlanet),
    [mahaPlanet]
  );
  const planetCycle = useMemo(
    () => parsePlanetPranayamaRatio(mahaPlanet.sattvavajaya.pranayamaRatio),
    [mahaPlanet.sattvavajaya.pranayamaRatio]
  );

  const [durationMinutes, setDurationMinutes] = useState<SessionDurationMinutes>(5);
  const [breathingMode, setBreathingMode] = useState<BreathingModeId>('planet');
  const [isSessionRunning, setIsSessionRunning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5 * 60);
  const [sessionJapaCount, setSessionJapaCount] = useState<number>(0);
  const [japaTarget, setJapaTarget] = useState<11 | 108>(11);
  const [mantraLoopEnabled, setMantraLoopEnabled] = useState(true);
  const [tanpuraEnabled, setTanpuraEnabled] = useState(true);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [audioStatusNote, setAudioStatusNote] = useState<string | null>(null);

  // Breath engine ticker (seconds elapsed in current cycle)
  const [cycleTickSec, setCycleTickSec] = useState<number>(0);

  const activeCycle: BreathPhaseCycle = useMemo(() => {
    if (breathingMode === 'sama') return { inhale: 4, hold: 4, exhale: 4, rest: 4 };
    if (breathingMode === 'calm478') return { inhale: 4, hold: 7, exhale: 8, rest: 0 };
    return planetCycle;
  }, [breathingMode, planetCycle]);

  const cycleTotalSeconds =
    activeCycle.inhale + activeCycle.hold + activeCycle.exhale + activeCycle.rest;

  const breathPhaseState = useMemo((): {
    phase: BreathPhaseKey;
    labelEn: string;
    labelHi: string;
    phaseSecondsLeft: number;
    circleScale: number;
  } => {
    const t = cycleTotalSeconds > 0 ? cycleTickSec % cycleTotalSeconds : 0;
    const { inhale, hold, exhale, rest } = activeCycle;
    if (t < inhale) {
      const progress = (t + 1) / inhale;
      return {
        phase: 'inhale',
        labelEn: 'Inhale Slowly',
        labelHi: 'पूरक · धीरे श्वास लें',
        phaseSecondsLeft: Math.max(1, inhale - t),
        circleScale: 0.72 + progress * 0.28,
      };
    }
    if (t < inhale + hold) {
      return {
        phase: 'hold',
        labelEn: 'Hold Gently',
        labelHi: 'कुंभक · श्वास रोकें',
        phaseSecondsLeft: Math.max(1, inhale + hold - t),
        circleScale: 1,
      };
    }
    if (t < inhale + hold + exhale) {
      const elapsedExhale = t - (inhale + hold);
      const progress = (elapsedExhale + 1) / exhale;
      return {
        phase: 'exhale',
        labelEn: 'Exhale & Release',
        labelHi: 'रेचक · श्वास छोड़ें',
        phaseSecondsLeft: Math.max(1, inhale + hold + exhale - t),
        circleScale: 1 - progress * 0.28,
      };
    }
    return {
      phase: 'rest',
      labelEn: 'Rest in Stillness',
      labelHi: 'बाह्य कुंभक · शांत रहें',
      phaseSecondsLeft: Math.max(1, cycleTotalSeconds - t),
      circleScale: 0.72,
    };
  }, [activeCycle, cycleTickSec, cycleTotalSeconds]);

  // Refs for clean hardware teardown
  const droneRef = useRef<DevotionalTanpuraDrone | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const chantGapTimerRef = useRef<number | null>(null);
  const isRunningRef = useRef<boolean>(false);
  const mantraLoopRef = useRef<boolean>(mantraLoopEnabled);

  useEffect(() => {
    isRunningRef.current = isSessionRunning;
  }, [isSessionRunning]);

  useEffect(() => {
    mantraLoopRef.current = mantraLoopEnabled;
  }, [mantraLoopEnabled]);

  const stopAllAudio = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;

    if (chantGapTimerRef.current !== null) {
      window.clearTimeout(chantGapTimerRef.current);
      chantGapTimerRef.current = null;
    }

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }

    droneRef.current?.fadeOut();
  }, []);

  const fullTeardown = useCallback(() => {
    stopAllAudio();
    droneRef.current?.dispose();
    droneRef.current = null;
    setIsSessionRunning(false);
  }, [stopAllAudio]);

  // Reset when modal opens or planet changes
  useEffect(() => {
    if (!isOpen) {
      fullTeardown();
      return;
    }
    setSecondsRemaining(durationMinutes * 60);
    setCycleTickSec(0);
    setSessionCompleted(false);
    setAudioStatusNote(null);
  }, [isOpen, mahaPlanet.planetKey, durationMinutes, fullTeardown]);

  // Escape key closes cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        fullTeardown();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, fullTeardown, onClose]);

  useEffect(() => {
    return () => {
      fullTeardown();
    };
  }, [fullTeardown]);

  const runMantraSpeechCycle = useCallback(
    (scriptHi: string) => {
      if (!isRunningRef.current || !mantraLoopRef.current) return;
      const cancel = playDeviceSpeechFallback({
        text: scriptHi,
        lang: 'hi-IN',
        onEnd: () => {
          setSessionJapaCount((c) => c + 1);
          onJapaComplete?.(1);
          if (isRunningRef.current && mantraLoopRef.current) {
            chantGapTimerRef.current = window.setTimeout(() => {
              runMantraSpeechCycle(scriptHi);
            }, 900);
          }
        },
        onError: () => {
          setAudioStatusNote(
            isEn
              ? 'Voice recitation unavailable in this browser; breath pacer & 136.1 Hz drone remain active.'
              : 'इस ब्राउज़र में मंत्र वाणी अनुपलब्ध है; श्वास लय और १३६.१ Hz नाद सक्रिय हैं।'
          );
        },
      });
      if (cancel) {
        cancelSpeechRef.current = cancel;
      }
    },
    [isEn, onJapaComplete]
  );

  const startMantraAudioLoop = useCallback(async () => {
    if (!mantraLoopRef.current) return;
    const scriptHi = recommendation.beejMantra.chantScriptHi;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi,
        voiceName: 'Kore',
        mode: 'bhakti',
        styleHint: recommendation.ttsStyleHint,
        signal: controller.signal,
      });
      if (controller.signal.aborted || !isRunningRef.current || !mantraLoopRef.current) {
        return;
      }

      const audio = new Audio(objectUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setSessionJapaCount((c) => c + 1);
        onJapaComplete?.(1);
        if (isRunningRef.current && mantraLoopRef.current) {
          chantGapTimerRef.current = window.setTimeout(() => {
            if (!audioRef.current || !isRunningRef.current || !mantraLoopRef.current) {
              return;
            }
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {
              runMantraSpeechCycle(scriptHi);
            });
          }, 900);
        }
      };
      audio.onerror = () => {
        if (!controller.signal.aborted) {
          runMantraSpeechCycle(scriptHi);
        }
      };

      await audio.play();
    } catch {
      if (!controller.signal.aborted && isRunningRef.current && mantraLoopRef.current) {
        runMantraSpeechCycle(scriptHi);
      }
    }
  }, [recommendation, onJapaComplete, runMantraSpeechCycle]);

  // Master 1-second session & breath ticker
  useEffect(() => {
    if (!isOpen || !isSessionRunning) return;
    const intervalId = window.setInterval(() => {
      setCycleTickSec((t) => t + 1);
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          stopAllAudio();
          setIsSessionRunning(false);
          setSessionCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isOpen, isSessionRunning, stopAllAudio]);

  // Toggle tanpura mid-session
  useEffect(() => {
    if (!isOpen || !isSessionRunning) return;
    if (tanpuraEnabled) {
      if (!droneRef.current) droneRef.current = new DevotionalTanpuraDrone();
      droneRef.current.start();
    } else {
      droneRef.current?.fadeOut();
    }
  }, [isOpen, isSessionRunning, tanpuraEnabled]);

  const handleToggleSession = () => {
    if (isSessionRunning) {
      stopAllAudio();
      setIsSessionRunning(false);
      return;
    }

    if (secondsRemaining <= 0) {
      setSecondsRemaining(durationMinutes * 60);
    }
    setSessionCompleted(false);
    setAudioStatusNote(null);
    isRunningRef.current = true;
    setIsSessionRunning(true);

    if (tanpuraEnabled) {
      if (!droneRef.current) droneRef.current = new DevotionalTanpuraDrone();
      droneRef.current.start();
    }
    if (mantraLoopEnabled) {
      void startMantraAudioLoop();
    }
  };

  const handleToggleMantraLoop = () => {
    const next = !mantraLoopEnabled;
    setMantraLoopEnabled(next);
    mantraLoopRef.current = next;
    if (!isSessionRunning) return;

    if (!next) {
      abortRef.current?.abort();
      cancelSpeechRef.current?.();
      if (chantGapTimerRef.current !== null) {
        window.clearTimeout(chantGapTimerRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    } else {
      void startMantraAudioLoop();
    }
  };

  if (!isOpen) return null;

  const totalDurationSec = durationMinutes * 60;
  const elapsedPct = Math.round(
    ((totalDurationSec - secondsRemaining) / Math.max(1, totalDurationSec)) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Guided Sadhana & Pranayama Session' : 'सजीव मंत्र एवं प्राणायाम साधना सत्र'}
      onClick={() => {
        fullTeardown();
        onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 border border-amber-300/60 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                self_improvement
              </span>
            </span>
            <div className="min-w-0">
              <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {isEn ? 'Guided Sadhana Session' : 'सजीव प्राणायाम व मंत्र साधना'}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {isEn
                  ? `${mahaPlanet.nameEn} · ${mahaPlanet.sattvavajaya.pranayamaNameEn}`
                  : `${mahaPlanet.nameHi} · ${mahaPlanet.sattvavajaya.pranayamaNameHi}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              fullTeardown();
              onClose();
            }}
            aria-label={isEn ? 'Close guided session' : 'सत्र बंद करें'}
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </header>

        {/* Scrollable Sanctuary Stage */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-5 overscroll-contain">
          {/* Duration & Breath Ratio Configuration */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label={isEn ? 'Session duration' : 'साधना अवधि'}
              className="inline-flex items-center p-0.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-xs font-mono tabular-nums"
            >
              {([3, 5, 11] as SessionDurationMinutes[]).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isSessionRunning}
                  onClick={() => {
                    setDurationMinutes(mins);
                    setSecondsRemaining(mins * 60);
                  }}
                  className={`min-h-[40px] px-3 rounded-md font-semibold transition-colors disabled:opacity-60 ${
                    durationMinutes === mins
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {mins} {isEn ? 'min' : 'मिनट'}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label={isEn ? 'Breathing cadence' : 'प्राणायाम गति'}
              className="inline-flex items-center p-0.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-xs"
            >
              {(
                [
                  { id: 'planet', labelEn: 'Dasha Ratio', labelHi: 'दशा अनुपात' },
                  { id: 'sama', labelEn: '4·4·4·4 Equal', labelHi: 'समवृत्ति' },
                  { id: 'calm478', labelEn: '4·7·8 Calm', labelHi: '४·७·८ शांति' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setBreathingMode(opt.id);
                    setCycleTickSec(0);
                  }}
                  className={`min-h-[40px] px-3 rounded-md font-medium transition-colors whitespace-nowrap ${
                    breathingMode === opt.id
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-2xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? opt.labelEn : opt.labelHi}
                </button>
              ))}
            </div>
          </div>

          {/* Central Pranayama Pacer & Countdown Sanctuary */}
          <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/60 via-white to-amber-50/40 dark:from-indigo-950/35 dark:via-dark-surface-container dark:to-amber-950/20 p-6 flex flex-col items-center justify-center gap-4 text-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              {/* Outer ambient ring */}
              <div
                className="absolute inset-0 rounded-full border-2 border-indigo-300/60 dark:border-indigo-700/60 transition-transform duration-1000 ease-in-out motion-reduce:transition-none"
                style={{
                  transform: `scale(${isSessionRunning ? breathPhaseState.circleScale : 0.85})`,
                  background:
                    breathPhaseState.phase === 'inhale'
                      ? 'radial-gradient(circle, rgba(99,102,241,0.18), rgba(99,102,241,0.03))'
                      : breathPhaseState.phase === 'hold'
                        ? 'radial-gradient(circle, rgba(245,158,11,0.20), rgba(245,158,11,0.04))'
                        : 'radial-gradient(circle, rgba(16,185,129,0.16), rgba(16,185,129,0.02))',
                }}
                aria-hidden="true"
              />
              <div className="relative z-10 flex flex-col items-center gap-1">
                <span className="font-mono text-3xl font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {isSessionRunning
                    ? breathPhaseState.phaseSecondsLeft
                    : formatAudioTime(secondsRemaining)}
                </span>
                <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-200">
                  {isSessionRunning
                    ? isEn
                      ? breathPhaseState.labelEn
                      : breathPhaseState.labelHi
                    : sessionCompleted
                      ? isEn
                        ? 'Sadhana Complete'
                        : 'साधना पूर्ण हुई'
                      : isEn
                        ? 'Ready to Begin'
                        : 'प्रारंभ हेतु तैयार'}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeCycle.inhale}-{activeCycle.hold}-{activeCycle.exhale}
                  {activeCycle.rest > 0 ? `-${activeCycle.rest}` : ''}s
                </span>
              </div>
            </div>

            {/* Sacred Mantra Line */}
            <div className="max-w-lg flex flex-col gap-1">
              <p className="font-serif text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {recommendation.beejMantra.devanagari}
              </p>
              <p className="text-xs italic text-indigo-700 dark:text-indigo-300">
                {recommendation.beejMantra.translit}
              </p>
            </div>

            {/* Session Timer Progress */}
            <div className="w-full max-w-md flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {isEn ? 'Remaining:' : 'शेष समय:'} {formatAudioTime(secondsRemaining)}
                </span>
                <span>{elapsedPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-indigo-100 dark:bg-indigo-950 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${elapsedPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Interactive Audio & Japa Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Sacred Soundscape' : 'ध्वनि व नाद नियंत्रण'}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleToggleMantraLoop}
                  aria-pressed={mantraLoopEnabled}
                  className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                    mantraLoopEnabled
                      ? 'border-indigo-500/70 bg-indigo-500/12 text-indigo-800 dark:text-indigo-200'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    record_voice_over
                  </span>
                  <span>{isEn ? 'Chant Loop' : 'मंत्र आवृत्ति'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTanpuraEnabled((v) => !v)}
                  aria-pressed={tanpuraEnabled}
                  className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                    tanpuraEnabled
                      ? 'border-amber-500/70 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    music_note
                  </span>
                  <span className="font-mono tabular-nums">136.1 Hz</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Session Japa Counter' : 'सत्र जप माला'}
                </span>
                <div className="inline-flex items-center gap-1 font-mono tabular-nums">
                  {([11, 108] as const).map((tgt) => (
                    <button
                      key={tgt}
                      type="button"
                      onClick={() => setJapaTarget(tgt)}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        japaTarget === tgt
                          ? 'bg-amber-600 text-white'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                      } transition-colors`}
                    >
                      {tgt}×
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {sessionJapaCount} / {japaTarget}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSessionJapaCount((c) => c + 1);
                    onJapaComplete?.(1);
                  }}
                  className="min-h-[40px] px-3.5 rounded-lg border border-amber-500/60 bg-amber-500/12 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 text-xs font-semibold font-mono tabular-nums transition-colors"
                >
                  +1 {isEn ? 'Bead' : 'मनका'}
                </button>
              </div>
            </div>
          </div>

          {audioStatusNote && (
            <p className="text-xs text-amber-800 dark:text-amber-300" role="status">
              {audioStatusNote}
            </p>
          )}
        </div>

        {/* Footer Launch / Pause Controls */}
        <footer className="px-5 py-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3 shrink-0 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
            {isEn
              ? recommendation.psychologicalBalance.mudraAndPostureEn
              : recommendation.psychologicalBalance.mudraAndPostureHi}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setIsSessionRunning(false);
                setSecondsRemaining(durationMinutes * 60);
                setCycleTickSec(0);
                setSessionCompleted(false);
              }}
              className="min-h-[40px] px-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
            >
              {isEn ? 'Reset' : 'रीसेट'}
            </button>
            <button
              type="button"
              onClick={handleToggleSession}
              className="min-h-[40px] inline-flex items-center gap-2 px-5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isSessionRunning ? 'pause' : 'play_arrow'}
              </span>
              <span>
                {isSessionRunning
                  ? isEn
                    ? 'Pause Session'
                    : 'सत्र रोकें'
                  : sessionCompleted
                    ? isEn
                      ? 'Restart Session'
                      : 'पुनः प्रारंभ करें'
                    : isEn
                      ? 'Begin Guided Session'
                      : 'सजीव साधना प्रारंभ करें'}
              </span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
