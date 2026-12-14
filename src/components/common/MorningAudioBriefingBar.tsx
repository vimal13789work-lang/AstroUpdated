import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Loader2,
  MessageCircle,
  Pause,
  Square,
  Volume2,
} from 'lucide-react';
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
import { Button, Card } from '../ui';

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
          ? `Abhijit auspicious window runs from ${formatTimeShortHi(abhijit.startMinutes)} to ${formatTimeShortHi(abhijit.endMinutes)}.`
          : '',
        rahuKaal
          ? `Rahu Kaal requires pause from ${formatTimeShortHi(rahuKaal.startMinutes)} to ${formatTimeShortHi(rahuKaal.endMinutes)}.`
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

  useEffect(() => () => stopAudio(), []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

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
      // ignore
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
      try {
        audioRef.current.playbackRate = playbackRate;
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setErrorMsg(
          isEn ? 'Unable to resume audio playback.' : 'ऑडियो पुनः प्रारंभ नहीं हो सका।'
        );
      }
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

      audio.onloadedmetadata = () => setDurationSec(audio.duration || 0);
      audio.ontimeupdate = () => setCurrentSec(audio.currentTime);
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
            isEn ? 'Voice playback unavailable right now.' : 'श्रव्य पंचांग अभी अनुपलब्ध है।'
          );
        },
      });
      if (cancel) {
        cancelSpeechRef.current = cancel;
      } else {
        setIsLoading(false);
        setIsPlaying(false);
        setErrorMsg(
          isEn ? 'Voice playback unavailable offline.' : 'श्रव्य पंचांग सेवा अभी अनुपलब्ध है।'
        );
      }
    }
  };

  return (
    <Card
      tone="indigo"
      className="w-full h-full p-4 flex flex-col justify-between gap-3 print:hidden"
      aria-label={isEn ? 'Spoken Morning Panchang Briefing' : 'प्रातःकालीन श्रव्य पंचांग'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Button
            type="button"
            variant="vibrant"
            size="sm"
            onClick={() => void handleTogglePlay()}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
            <span>
              {isLoading
                ? isEn
                  ? 'Preparing...'
                  : 'तैयार हो रहा...'
                : isPlaying
                  ? isEn
                    ? 'Pause'
                    : 'रोकें'
                  : isEn
                    ? 'Listen Morning Briefing'
                    : 'प्रातःकालीन पंचांग सुनें'}
            </span>
          </Button>

          {onOpenBulletin && (
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={onOpenBulletin}
              title={isEn ? 'WhatsApp Morning Bulletin' : 'व्हाट्सऐप प्रातःकालीन बुलेटिन'}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{isEn ? 'Bulletin' : 'बुलेटिन'}</span>
            </Button>
          )}

          {(isPlaying || currentSec > 0) && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={stopAudio}
              aria-label={isEn ? 'Stop briefing' : 'बंद करें'}
            >
              <Square className="h-3.5 w-3.5 fill-current text-rose-500" />
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {durationSec > 0 && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatAudioTime(currentSec)} / {formatAudioTime(durationSec)}
            </span>
          )}

          <button
            type="button"
            onClick={cyclePlaybackRate}
            title={isEn ? 'Playback speed' : 'बोलने की गति बदलें'}
            className="px-2.5 h-8 rounded-lg border border-border bg-card font-mono text-[11px] font-bold tabular-nums text-foreground hover:border-indigo-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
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
            className="h-8 rounded-lg border border-border bg-card px-2 text-xs font-medium text-foreground"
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
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-indigo-400 transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>
              {showTranscript
                ? isEn
                  ? 'Hide'
                  : 'छुपाएँ'
                : isEn
                  ? 'Script'
                  : 'पाठ'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0 pt-2 border-t border-indigo-200/60 dark:border-indigo-500/20">
        <span className="text-xs font-bold text-foreground truncate">
          {isEn ? 'Daily Audio Panchang & Dasha Digest' : 'प्रातःकालीन श्रव्य पंचांग व दशा सार'}
        </span>
        <span className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold truncate">
          {tithiLimb?.nameHi} · {nakshatraLimb?.nameHi} · {panchang.chandraRashiHi}{' '}
          {isEn ? 'Moon' : 'चन्द्र'} · {kundali.lagnaRashiNameHi}
        </span>
      </div>

      {durationSec > 0 && (
        <div className="h-1.5 rounded-full bg-indigo-200/70 dark:bg-indigo-950 overflow-hidden">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-transform duration-150 will-change-transform motion-reduce:transition-none"
            style={{ transform: `scaleX(${Math.min(1, currentSec / durationSec)})` }}
          />
        </div>
      )}

      {showTranscript && (
        <div className="p-3 rounded-xl bg-card border border-border/80 flex flex-col gap-2 astropi-fade-in">
          <p className="text-xs leading-relaxed text-foreground">{morningScript}</p>
          <div className="flex justify-end">
            <Button size="xs" variant="outline" onClick={() => void handleCopyScript()}>
              {copiedScript ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>
                {copiedScript
                  ? isEn
                    ? 'Copied!'
                    : 'कॉपी हो गया'
                  : isEn
                    ? 'Copy Script'
                    : 'पाठ कॉपी करें'}
              </span>
            </Button>
          </div>
        </div>
      )}

      {errorMsg && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>}
    </Card>
  );
};
