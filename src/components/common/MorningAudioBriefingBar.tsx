import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  GeminiTtsVoiceId,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';
import {
  PanchangData,
  formatTimeShortHi,
  resolveActiveHora,
} from '../../lib/vedicPanchang';
import { KundaliData } from '../../lib/vedicKundali';
import { VimshottariResult } from '../../lib/vimshottariDasha';
import { AppLanguageMode } from '../../lib/i18n';

interface MorningAudioBriefingBarProps {
  panchang: PanchangData;
  kundali: KundaliData;
  dasha: VimshottariResult;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  userName?: string;
  onOpenBulletin?: () => void;
}

export const MorningAudioBriefingBar: React.FC<MorningAudioBriefingBarProps> = ({
  panchang,
  kundali,
  dasha,
  nowMinutes,
  languageMode,
  userName,
  onOpenBulletin,
}) => {
  const isEn = languageMode === 'en';
  const [voice, setVoice] = useState<GeminiTtsVoiceId>('Kore');
  const [playbackRate, setPlaybackRate] = useState<0.9 | 1 | 1.2>(1);
  const [copiedScript, setCopiedScript] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const activeHora = useMemo(
    () => resolveActiveHora(panchang, nowMinutes).activeHora,
    [panchang, nowMinutes]
  );

  const morningScript = useMemo(() => {
    const cleanName = userName?.trim() || (isEn ? 'Seeker' : 'साधक');
    const abhijitStr = abhijit
      ? `${formatTimeShortHi(abhijit.startMinutes)} से ${formatTimeShortHi(abhijit.endMinutes)}`
      : isEn
        ? 'midday'
        : 'मध्याह्न';
    const rahuStr = rahuKaal
      ? `${formatTimeShortHi(rahuKaal.startMinutes)} से ${formatTimeShortHi(rahuKaal.endMinutes)}`
      : isEn
        ? 'afternoon'
        : 'दिन में';

    if (isEn) {
      return [
        `Namaste ${cleanName}. Here is your Panchang briefing for ${panchang.city.nameHi} on ${panchang.weekdayHi}.`,
        `Today is ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} ${tithiLimb?.nameHi ?? ''}, with Moon transiting ${panchang.chandraRashiHi} in ${nakshatraLimb?.nameHi ?? ''} Nakshatra.`,
        `Sunrise is at ${formatTimeShortHi(panchang.sunriseMinutes)} and Sunset at ${formatTimeShortHi(panchang.sunsetMinutes)}.`,
        abhijit
          ? `Abhijit auspicious window runs around midday, while Rahu Kaal requires pause from ${formatTimeShortHi(rahuKaal?.startMinutes ?? null)} to ${formatTimeShortHi(rahuKaal?.endMinutes ?? null)}.`
          : '',
        `The current planetary Hora is ${activeHora.rulingPlanetHi ?? activeHora.nameHi}. Your natal chart sits under ${dasha.activeMahadasha.planet.nameHi} Mahadasha and ${dasha.activeAntardasha.planet.nameHi} Antardasha. Stay calm, intentional, and mindful of Disha Shool toward ${panchang.dishaShoolHi}.`,
      ]
        .filter(Boolean)
        .join(' ');
    }

    return [
      `प्रणाम ${cleanName} जी। ${panchang.city.nameHi} क्षेत्र के लिए आज ${panchang.weekdayHi} का प्रातःकालीन पंचांग सारांश सुनें।`,
      `आज विक्रम संवत् ${panchang.vikramSamvat}, ${panchang.purnimantaMonthHi} मास, ${panchang.pakshaHi} की ${tithiLimb?.nameHi ?? ''} तिथि एवं ${nakshatraLimb?.nameHi ?? ''} नक्षत्र सक्रिय है, तथा चन्द्रमा ${panchang.chandraRashiHi} राशि में संचरण कर रहे हैं।`,
      `आज सूर्योदय ${formatTimeShortHi(panchang.sunriseMinutes)} पर और सूर्यास्त ${formatTimeShortHi(panchang.sunsetMinutes)} पर है।`,
      abhijit ? `शुभ अभिजित मुहूर्त ${abhijitStr} तक रहेगा।` : '',
      rahuKaal ? `राहुकाल ${rahuStr} के मध्य रहेगा, इस समय बड़े नवीन आरंभ से बचें।` : '',
      `वर्तमान में ${activeHora.rulingPlanetHi ?? activeHora.nameHi} की होरा चल रही है, तथा आपकी जन्म कुंडली में ${dasha.activeMahadasha.planet.nameHi} महादशा व ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा सक्रिय है। आज ${panchang.dishaShoolHi} में दिशाशूल रहेगा। आपका दिन मंगलमय हो।`,
    ]
      .filter(Boolean)
      .join(' ');
  }, [
    userName,
    isEn,
    panchang,
    tithiLimb,
    nakshatraLimb,
    abhijit,
    rahuKaal,
    activeHora,
    dasha,
  ]);

  const stopAudio = () => {
    abortRef.current?.abort();
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentSec(0);
    setDurationSec(0);
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  // Sync live playback speed onto active audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Stop if date or language switches
  useEffect(() => {
    stopAudio();
  }, [panchang.dateStrHi, languageMode]);

  const cyclePlaybackRate = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.2 : prev === 1.2 ? 0.9 : 1));
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(morningScript);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        stopAudio();
      }
      return;
    }

    if (audioRef.current && audioRef.current.paused && currentSec > 0) {
      audioRef.current.playbackRate = playbackRate;
      await audioRef.current.play();
      setIsPlaying(true);
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: morningScript,
        voiceName: voice,
        mode: 'sankalp',
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      const audio = new Audio(objectUrl);
      audio.playbackRate = playbackRate;
      audioRef.current = audio;

      audio.onloadedmetadata = () => {
        setDurationSec(audio.duration || 0);
      };
      audio.ontimeupdate = () => {
        setCurrentSec(audio.currentTime);
      };
      audio.onended = () => {
        setIsPlaying(false);
        setCurrentSec(0);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        setIsLoading(false);
      };

      await audio.play();
      setIsLoading(false);
      setIsPlaying(true);
    } catch {
      if (controller.signal.aborted) return;
      const cancel = playDeviceSpeechFallback({
        text: morningScript,
        lang: isEn ? 'en-IN' : 'hi-IN',
        onStart: () => {
          setIsLoading(false);
          setIsPlaying(true);
          setErrorMsg(null);
        },
        onEnd: () => {
          setIsPlaying(false);
          cancelSpeechRef.current = null;
        },
        onError: () => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMsg(
            isEn
              ? 'Voice playback unavailable right now.'
              : 'श्रव्य पंचांग अभी अनुपलब्ध है।'
          );
        },
      });
      if (cancel) {
        cancelSpeechRef.current = cancel;
      } else {
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMsg(
          isEn
            ? 'Voice playback unavailable offline.'
            : 'श्रव्य पंचांग सेवा अभी अनुपलब्ध है।'
        );
      }
    }
  };

  return (
    <section
      aria-label={isEn ? 'Spoken Morning Panchang Briefing' : 'प्रातःकालीन श्रव्य पंचांग'}
      className="w-full h-full rounded-2xl border border-amber-500/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3.5 sm:p-4 flex flex-col justify-between gap-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {onOpenBulletin && (
            <button
              type="button"
              onClick={onOpenBulletin}
              title={isEn ? 'WhatsApp Morning Bulletin' : 'व्हाट्सऐप प्रातःकालीन बुलेटिन'}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[17px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                chat
              </span>
              <span>{isEn ? 'Bulletin' : 'बुलेटिन'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleTogglePlay()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white text-xs font-bold whitespace-nowrap shrink-0 hover:opacity-95 disabled:opacity-60 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isLoading ? 'hourglass_top' : isPlaying ? 'pause' : 'volume_up'}
            </span>
            <span>
              {isLoading
                ? isEn
                  ? 'Preparing Audio...'
                  : 'स्वर तैयार हो रहा...'
                : isPlaying
                  ? isEn
                    ? 'Pause Briefing'
                    : 'रोकें'
                  : isEn
                    ? 'Listen Morning Briefing'
                    : 'प्रातःकालीन पंचांग सुनें'}
            </span>
          </button>

          {(isPlaying || currentSec > 0) && (
            <button
              type="button"
              onClick={stopAudio}
              aria-label={isEn ? 'Stop briefing' : 'बंद करें'}
              className="w-9 h-9 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant hover:text-light-error shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">stop</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {durationSec > 0 && (
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant">
              {formatAudioTime(currentSec)} / {formatAudioTime(durationSec)}
            </span>
          )}

          <button
            type="button"
            onClick={cyclePlaybackRate}
            title={isEn ? 'Playback speed' : 'बोलने की गति बदलें'}
            aria-label={isEn ? `Playback speed ${playbackRate}x` : `गति ${playbackRate}x`}
            className="px-2 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-[11px] font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap"
          >
            {playbackRate}×
          </button>

          <select
            aria-label={isEn ? 'Voice style' : 'स्वर चुनें'}
            value={voice}
            onChange={(e) => {
              stopAudio();
              setVoice(e.target.value as GeminiTtsVoiceId);
            }}
            className="min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2 text-xs text-light-on-surface dark:text-dark-on-surface"
          >
            {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.labelHi}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="px-2.5 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary whitespace-nowrap"
          >
            {showTranscript
              ? isEn
                ? 'Hide Text'
                : 'पाठ छुपाएँ'
              : isEn
                ? 'Script'
                : 'पाठ देखें'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 min-w-0 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
        <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">
          {isEn ? 'Daily Audio Panchang & Dasha Digest' : 'प्रातःकालीन श्रव्य पंचांग व दशा सार'}
        </span>
        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
          {tithiLimb?.nameHi} · {nakshatraLimb?.nameHi} · {panchang.chandraRashiHi}{' '}
          {isEn ? 'Moon' : 'चन्द्र'} · {kundali.lagnaRashiNameHi}
        </span>
      </div>

      {durationSec > 0 && (
        <div className="h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
          <div
            className="h-full bg-amber-600 transition-all duration-150"
            style={{ width: `${Math.min(100, (currentSec / durationSec) * 100)}%` }}
          />
        </div>
      )}

      {showTranscript && (
        <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
          <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            {morningScript}
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {copiedScript ? 'check' : 'content_copy'}
              </span>
              <span>
                {copiedScript
                  ? isEn
                    ? 'Copied!'
                    : 'कॉपी हो गया'
                  : isEn
                    ? 'Copy Script'
                    : 'पाठ कॉपी करें'}
              </span>
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs text-light-error dark:text-dark-error">{errorMsg}</p>
      )}
    </section>
  );
};
