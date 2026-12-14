import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import { DeepDashaPlanetProfile } from '../../lib/vedicDashaPsychology';
import {
  buildDashaMantraRecommendation,
  MantraVariantId,
} from '../../lib/dashaMantraRecommendation';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  DevotionalTanpuraDrone,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
  GeminiTtsVoiceId,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';
import { GuidedSadhanaSessionModal } from './GuidedSadhanaSessionModal';

export interface DashaMantraRecommendationSectionProps {
  mahaPlanet: DeepDashaPlanetProfile;
  languageMode: AppLanguageMode;
  id?: string;
}

type RepeatCycleCount = 1 | 3 | 11;
type PlaybackSource = 'none' | 'studio' | 'device';

const VOICE_LABELS_EN: Record<GeminiTtsVoiceId, string> = {
  Kore: 'Calm Voice',
  Charon: 'Scholarly Priest',
  Zephyr: 'Melodic Voice',
};

export const DashaMantraRecommendationSection: React.FC<
  DashaMantraRecommendationSectionProps
> = ({ mahaPlanet, languageMode, id = 'dasha-mantra-recommendation' }) => {
  const isEn = languageMode === 'en';

  const recommendation = useMemo(
    () => buildDashaMantraRecommendation(mahaPlanet),
    [mahaPlanet]
  );

  const [variant, setVariant] = useState<MantraVariantId>('beej');
  const [voiceName, setVoiceName] = useState<GeminiTtsVoiceId>('Kore');
  const [repeatTarget, setRepeatTarget] = useState<RepeatCycleCount>(3);
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSource, setPlaybackSource] = useState<PlaybackSource>('none');
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [tanpuraActive, setTanpuraActive] = useState<boolean>(false);
  const [japaCount, setJapaCount] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [guidedModalOpen, setGuidedModalOpen] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const repeatTimerRef = useRef<number | null>(null);
  const droneRef = useRef<DevotionalTanpuraDrone | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Latest refs for callbacks inside async audio / speech listeners
  const repeatTargetRef = useRef<RepeatCycleCount>(repeatTarget);
  const currentCycleRef = useRef<number>(currentCycle);
  useEffect(() => {
    repeatTargetRef.current = repeatTarget;
  }, [repeatTarget]);

  const activeMantra =
    variant === 'beej'
      ? recommendation.beejMantra
      : recommendation.gayatriMantra;

  const stopChantPlayback = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;

    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }

    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onloadedmetadata = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }

    setIsLoadingAudio(false);
    setIsPlaying(false);
    setPlaybackSource('none');
    setCurrentSec(0);
    setDurationSec(0);
    currentCycleRef.current = 1;
    setCurrentCycle(1);
  }, []);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      stopChantPlayback();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      droneRef.current?.dispose();
      droneRef.current = null;
    };
  }, [stopChantPlayback]);

  // Reset active chant playback when Mahadasha lord changes
  useEffect(() => {
    stopChantPlayback();
    setJapaCount(0);
    setAudioError(null);
  }, [mahaPlanet.planetKey, stopChantPlayback]);

  // Stop active chant when switching mantra text or narrator voice
  const handleSelectVariant = (nextVariant: MantraVariantId) => {
    if (nextVariant === variant) return;
    stopChantPlayback();
    setAudioError(null);
    setVariant(nextVariant);
  };

  const handleSelectVoice = (nextVoice: GeminiTtsVoiceId) => {
    if (nextVoice === voiceName) return;
    stopChantPlayback();
    setAudioError(null);
    setVoiceName(nextVoice);
  };

  const toggleTanpura = () => {
    if (!droneRef.current) {
      droneRef.current = new DevotionalTanpuraDrone();
    }
    if (tanpuraActive) {
      droneRef.current.fadeOut();
      setTanpuraActive(false);
    } else {
      droneRef.current.start();
      setTanpuraActive(true);
    }
  };

  const startDeviceFallbackCycle = useCallback(
    (scriptText: string, cycleNum: number) => {
      currentCycleRef.current = cycleNum;
      setCurrentCycle(cycleNum);
      setPlaybackSource('device');

      const cancel = playDeviceSpeechFallback({
        text: scriptText,
        lang: 'hi-IN',
        onStart: () => {
          setIsLoadingAudio(false);
          setIsPlaying(true);
          setAudioError(null);
        },
        onEnd: () => {
          setJapaCount((c) => c + 1);
          if (cycleNum < repeatTargetRef.current) {
            repeatTimerRef.current = window.setTimeout(() => {
              startDeviceFallbackCycle(scriptText, cycleNum + 1);
            }, 650);
          } else {
            setIsPlaying(false);
            setPlaybackSource('none');
            currentCycleRef.current = 1;
            setCurrentCycle(1);
            cancelSpeechRef.current = null;
          }
        },
        onError: () => {
          setIsLoadingAudio(false);
          setIsPlaying(false);
          setPlaybackSource('none');
          setAudioError(
            isEn
              ? 'Voice audio is unavailable in this environment; silent mental japa with the 136.1 Hz drone remains available.'
              : 'इस उपकरण पर श्रव्य उच्चारण उपलब्ध नहीं है; आप १३६.१ Hz तानपुरा नाद के साथ मानस जप कर सकते हैं।'
          );
        },
      });

      if (cancel) {
        cancelSpeechRef.current = cancel;
      } else {
        setIsLoadingAudio(false);
        setIsPlaying(false);
        setPlaybackSource('none');
        setAudioError(
          isEn
            ? 'Speech playback is unsupported on this browser; use the Japa counter and 136.1 Hz drone below.'
            : 'इस ब्राउज़र में श्रव्य पाठ उपलब्ध नहीं है; आप तानपुरा नाद और जप माला काउंटर का उपयोग करें।'
        );
      }
    },
    [isEn]
  );

  const handleTogglePlayPause = async () => {
    // Pause active HTML5 audio
    if (isPlaying) {
      if (audioRef.current && playbackSource === 'studio') {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        stopChantPlayback();
      }
      return;
    }

    // Resume paused studio audio
    if (
      audioRef.current &&
      audioRef.current.paused &&
      playbackSource === 'studio' &&
      audioRef.current.currentTime > 0
    ) {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        stopChantPlayback();
      }
    }

    setAudioError(null);
    setIsLoadingAudio(true);
    currentCycleRef.current = 1;
    setCurrentCycle(1);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: activeMantra.chantScriptHi,
        voiceName,
        mode: 'bhakti',
        styleHint: recommendation.ttsStyleHint,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      const audio = new Audio(objectUrl);
      audioRef.current = audio;
      setPlaybackSource('studio');

      audio.onloadedmetadata = () => {
        setDurationSec(audio.duration || 0);
      };
      audio.ontimeupdate = () => {
        setCurrentSec(audio.currentTime);
      };
      audio.onended = () => {
        setJapaCount((c) => c + 1);
        const completed = currentCycleRef.current;
        if (completed < repeatTargetRef.current) {
          const nextCycle = completed + 1;
          currentCycleRef.current = nextCycle;
          setCurrentCycle(nextCycle);
          repeatTimerRef.current = window.setTimeout(() => {
            if (!audioRef.current) return;
            audioRef.current.currentTime = 0;
            audioRef.current
              .play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch(() => {
                stopChantPlayback();
              });
          }, 650);
        } else {
          setIsPlaying(false);
          setCurrentSec(0);
          currentCycleRef.current = 1;
          setCurrentCycle(1);
        }
      };
      audio.onerror = () => {
        if (controller.signal.aborted) return;
        startDeviceFallbackCycle(activeMantra.chantScriptHi, 1);
      };

      await audio.play();
      setIsLoadingAudio(false);
      setIsPlaying(true);
    } catch {
      if (controller.signal.aborted) return;
      startDeviceFallbackCycle(activeMantra.chantScriptHi, 1);
    }
  };

  const handleCopyMantra = async () => {
    try {
      const text = `${activeMantra.devanagari}\n${activeMantra.translit}\n(${
        isEn ? activeMantra.meaningEn : activeMantra.meaningHi
      })`;
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const progressPct =
    durationSec > 0 ? Math.min(100, Math.round((currentSec / durationSec) * 100)) : 0;

  return (
    <section
      id={id}
      aria-label={
        isEn
          ? 'Mantra Recommendation & Audio Recitation'
          : 'मंत्र अनुशंसा एवं श्रव्य उच्चारण'
      }
      className="relative z-10 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/85 p-4 sm:p-5 flex flex-col gap-4 shadow-2xs"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-indigo-100 dark:border-indigo-900/60">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 border border-amber-300/60 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              graphic_eq
            </span>
          </span>

          <div className="flex flex-col gap-0.5 min-w-0">
            <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn
                ? 'Mantra Recommendation'
                : 'मंत्र अनुशंसा व नाद चिकित्सा'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `${recommendation.planetNameEn} Mahadasha · ${recommendation.presidingDeityEn} · ${recommendation.recommendedDayEn} (${recommendation.bestTimeEn})`
                : `${recommendation.planetNameHi} महादशा · ${recommendation.presidingDeityHi} · ${recommendation.recommendedDayHi} (${recommendation.bestTimeHi})`}
            </p>
          </div>
        </div>

        {/* Mantra Variant Switcher + Copy */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label={isEn ? 'Select Mantra Form' : 'मंत्र प्रकार चुनें'}
            className="inline-flex items-center p-0.5 rounded-lg bg-indigo-100/70 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleSelectVariant('beej')}
              className={`min-h-[40px] px-3 rounded-md transition-colors whitespace-nowrap ${
                variant === 'beej'
                  ? 'bg-white dark:bg-dark-surface-container text-indigo-950 dark:text-indigo-100 shadow-2xs'
                  : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Beej Mantra' : 'बीज मंत्र'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectVariant('gayatri')}
              className={`min-h-[40px] px-3 rounded-md transition-colors whitespace-nowrap ${
                variant === 'gayatri'
                  ? 'bg-white dark:bg-dark-surface-container text-indigo-950 dark:text-indigo-100 shadow-2xs'
                  : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Graha Gayatri' : 'ग्रह गायत्री'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyMantra()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copied ? 'done' : 'content_copy'}
            </span>
            <span>{copied ? (isEn ? 'Copied' : 'कॉपी हुआ') : isEn ? 'Copy' : 'कॉपी'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopChantPlayback();
              if (tanpuraActive) {
                droneRef.current?.fadeOut();
                setTanpuraActive(false);
              }
              setGuidedModalOpen(true);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-amber-950 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              self_improvement
            </span>
            <span>{isEn ? 'Guided Session' : 'सजीव साधना'}</span>
          </button>
        </div>
      </div>

      {/* Sacred Mantra Showcase */}
      <div className="rounded-xl border border-amber-200/70 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/60 via-white to-indigo-50/40 dark:from-amber-950/25 dark:via-dark-surface-container-low dark:to-indigo-950/30 p-4 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-amber-900 dark:text-amber-300">
            {isEn ? activeMantra.titleEn : activeMantra.titleHi}
          </span>
          <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Recommended: ${recommendation.recommendedJapaCount}× (Quick: ${recommendation.quickJapaCount}×)`
              : `अनुशंसित जप: ${recommendation.recommendedJapaCount}× (त्वरित: ${recommendation.quickJapaCount}×)`}
          </span>
        </div>

        <p className="font-serif text-lg sm:text-xl font-bold tracking-wide text-light-on-surface dark:text-dark-on-surface leading-relaxed">
          {activeMantra.devanagari}
        </p>

        <p className="text-xs sm:text-sm italic text-indigo-800 dark:text-indigo-300 font-medium">
          {activeMantra.translit}
        </p>

        <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed pt-1 border-t border-amber-200/50 dark:border-amber-800/40">
          {isEn ? activeMantra.meaningEn : activeMantra.meaningHi}
        </p>
      </div>

      {/* Audio Recitation Console & Japa Controls */}
      <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-light-surface-container-low/70 dark:bg-dark-surface-container-low/80 p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Play/Pause & Stop */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTogglePlayPause()}
              disabled={isLoadingAudio}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 rounded-lg bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-bold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isLoadingAudio
                  ? 'hourglass_top'
                  : isPlaying
                    ? 'pause'
                    : 'play_arrow'}
              </span>
              <span>
                {isLoadingAudio
                  ? isEn
                    ? 'Preparing Voice…'
                    : 'स्वर तैयार…'
                  : isPlaying
                    ? isEn
                      ? `Pause (${currentCycle}/${repeatTarget})`
                      : `विराम (${currentCycle}/${repeatTarget})`
                    : audioRef.current && playbackSource === 'studio' && currentSec > 0
                      ? isEn
                        ? 'Resume Chant'
                        : 'पुनः सुनें'
                      : isEn
                        ? 'Play Mantra Audio'
                        : 'मंत्र उच्चारण सुनें'}
              </span>
            </button>

            {(isPlaying || isLoadingAudio || currentSec > 0) && (
              <button
                type="button"
                onClick={stopChantPlayback}
                aria-label={isEn ? 'Stop audio' : 'ऑडियो बंद करें'}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  stop
                </span>
              </button>
            )}
          </div>

          {/* Repeat Cycles, Voice & 136.1 Hz Tanpura */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={isEn ? 'Chant repetitions' : 'मंत्र आवृत्ति'}
              className="inline-flex items-center rounded-lg border border-indigo-200/80 dark:border-indigo-800/80 bg-white dark:bg-dark-surface-container p-0.5 text-xs font-mono tabular-nums"
            >
              {([1, 3, 11] as RepeatCycleCount[]).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setRepeatTarget(cnt)}
                  className={`min-h-[40px] min-w-[40px] px-2.5 rounded-md font-semibold transition-colors ${
                    repeatTarget === cnt
                      ? 'bg-indigo-600 text-white'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-indigo-700 dark:hover:text-indigo-300'
                  }`}
                >
                  {cnt}×
                </button>
              ))}
            </div>

            <label className="sr-only" htmlFor={`${id}-voice-select`}>
              {isEn ? 'Narrator voice' : 'स्वर शैली'}
            </label>
            <select
              id={`${id}-voice-select`}
              value={voiceName}
              onChange={(e) => handleSelectVoice(e.target.value as GeminiTtsVoiceId)}
              className="min-h-[40px] px-2.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/80 bg-white dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              {DEVOTIONAL_VOICE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isEn ? VOICE_LABELS_EN[opt.id] : opt.labelHi}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTanpura}
              aria-pressed={tanpuraActive}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                tanpuraActive
                  ? 'border-amber-500/80 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                  : 'border-indigo-200/80 dark:border-indigo-800/80 bg-white dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-amber-800 dark:hover:text-amber-300'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {tanpuraActive ? 'volume_up' : 'music_note'}
              </span>
              <span className="font-mono tabular-nums">
                {isEn ? '136.1 Hz Om Drone' : '१३६.१ Hz नाद'}
              </span>
            </button>
          </div>
        </div>

        {/* Scrubber & Japa Counter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          {/* Audio Timeline */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
              {playbackSource === 'device'
                ? isEn
                  ? `Device Recitation · Cycle ${currentCycle}/${repeatTarget}`
                  : `स्थानीय वाणी · आवृत्ति ${currentCycle}/${repeatTarget}`
                : `${formatAudioTime(currentSec)} / ${formatAudioTime(durationSec)}`}
            </span>
            <div className="h-1.5 flex-1 rounded-full bg-indigo-100 dark:bg-indigo-950 overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-150 motion-reduce:transition-none"
                style={{
                  width:
                    playbackSource === 'device' && isPlaying
                      ? `${Math.round((currentCycle / repeatTarget) * 100)}%`
                      : `${progressPct}%`,
                }}
              />
            </div>
          </div>

          {/* Interactive Mala Bead Counter */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Mala:' : 'जप माला:'}{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {japaCount} / {recommendation.recommendedJapaCount}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setJapaCount((c) => c + 1)}
              className="min-h-[40px] px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-dark-surface-container text-xs font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors font-mono tabular-nums"
            >
              +1 {isEn ? 'Bead' : 'मनका'}
            </button>
            {japaCount > 0 && (
              <button
                type="button"
                onClick={() => setJapaCount(0)}
                aria-label={isEn ? 'Reset mala counter' : 'जप संख्या रीसेट करें'}
                className="min-h-[40px] px-2.5 rounded-lg border border-indigo-200/70 dark:border-indigo-800/70 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
              >
                {isEn ? 'Reset' : 'रीसेट'}
              </button>
            )}
          </div>
        </div>

        {audioError && (
          <p className="text-xs text-amber-800 dark:text-amber-300" role="status">
            {audioError}
          </p>
        )}
      </div>

      {/* Psychological Balancing Rationale Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1.5">
          <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
              psychology_alt
            </span>
            <span>
              {isEn
                ? 'Psychological Influence to Balance'
                : 'संतुलन हेतु मनोवैज्ञानिक वृत्ति'}
            </span>
          </span>
          <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
            {isEn
              ? recommendation.psychologicalBalance.tensionToBalanceEn
              : recommendation.psychologicalBalance.tensionToBalanceHi}
          </p>
          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-indigo-100/70 dark:border-indigo-900/50">
            <strong>{isEn ? 'Mudra & Posture: ' : 'मुद्रा व आसन: '}</strong>
            {isEn
              ? recommendation.psychologicalBalance.mudraAndPostureEn
              : recommendation.psychologicalBalance.mudraAndPostureHi}
          </p>
        </div>

        <div className="p-3.5 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/25 flex flex-col gap-1.5">
          <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
              spa
            </span>
            <span>
              {isEn
                ? 'How This Mantra Restores Equilibrium'
                : 'नाद योग द्वारा मानसिक संतुलन'}
            </span>
          </span>
          <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
            {isEn
              ? recommendation.psychologicalBalance.nadaMechanismEn
              : recommendation.psychologicalBalance.nadaMechanismHi}
          </p>
          <p className="text-[11px] text-emerald-900/80 dark:text-emerald-200/80 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/50">
            <strong>{isEn ? 'Chanting Cadence: ' : 'उच्चारण लय: '}</strong>
            {isEn
              ? recommendation.psychologicalBalance.svaraCadenceEn
              : recommendation.psychologicalBalance.svaraCadenceHi}
          </p>
        </div>
      </div>

      <GuidedSadhanaSessionModal
        isOpen={guidedModalOpen}
        onClose={() => setGuidedModalOpen(false)}
        mahaPlanet={mahaPlanet}
        languageMode={languageMode}
        onJapaComplete={(delta) => setJapaCount((c) => c + delta)}
      />
    </section>
  );
};
