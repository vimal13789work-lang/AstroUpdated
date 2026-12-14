import React, { useEffect, useRef, useState } from 'react';

interface AcharyaAudioButtonProps {
  text: string;
  lang: 'en' | 'hi';
  labelEn?: string;
  labelHi?: string;
  compact?: boolean;
}

const SPEED_OPTIONS = [0.9, 1.0, 1.15] as const;

export const AcharyaAudioButton: React.FC<AcharyaAudioButtonProps> = ({
  text,
  lang,
  labelEn = 'Listen',
  labelHi = 'सुनें',
  compact = false,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speedIdx, setSpeedIdx] = useState<number>(1);
  const [supported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeUtteranceRef.current = null;
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      if (activeUtteranceRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Stop playback if text or language switches while speaking
  useEffect(() => {
    if (isSpeaking) {
      stopSpeaking();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, lang]);

  if (!supported) return null;

  const startSpeaking = (rate: number) => {
    if (!text.trim()) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLangPrefix = lang === 'hi' ? 'hi' : 'en';
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi-in' : 'en-in')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLangPrefix));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = rate;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      activeUtteranceRef.current = null;
      setIsSpeaking(false);
    };
    utterance.onerror = () => {
      activeUtteranceRef.current = null;
      setIsSpeaking(false);
    };

    activeUtteranceRef.current = utterance;
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggle = () => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      startSpeaking(SPEED_OPTIONS[speedIdx]);
    }
  };

  const handleCycleSpeed = () => {
    const nextIdx = (speedIdx + 1) % SPEED_OPTIONS.length;
    setSpeedIdx(nextIdx);
    if (isSpeaking) {
      startSpeaking(SPEED_OPTIONS[nextIdx]);
    }
  };

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isSpeaking}
        title={
          isSpeaking
            ? lang === 'en' ? 'Stop audio narration' : 'ऑडियो बंद करें'
            : lang === 'en' ? 'Listen to Acharya narration offline' : 'ऑफ़लाइन ऑडियो फलादेश सुनें'
        }
        className={`inline-flex items-center gap-1.5 rounded border transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1 text-label-sm' : 'px-gutter-md py-gutter-xs text-label-md'
        } ${
          isSpeaking
            ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
            : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {isSpeaking ? 'stop_circle' : 'volume_up'}
        </span>
        <span>
          {isSpeaking
            ? lang === 'en' ? 'Stop' : 'रोकें'
            : lang === 'en' ? labelEn : labelHi}
        </span>
      </button>

      {isSpeaking && (
        <button
          type="button"
          onClick={handleCycleSpeed}
          title={lang === 'en' ? 'Change playback speed' : 'बोलने की गति बदलें'}
          className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
        >
          {SPEED_OPTIONS[speedIdx]}x
        </button>
      )}
    </div>
  );
};
