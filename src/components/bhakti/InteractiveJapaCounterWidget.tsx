import React, { useEffect, useRef, useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { getSharedAudioContext } from '../../lib/uxEnhancements';

interface InteractiveJapaCounterWidgetProps {
  languageMode: AppLanguageMode;
}

const MANTRA_OPTIONS = [
  { id: 'shiva', nameHi: 'ॐ नमः शिवाय', nameEn: 'Om Namah Shivaya', deityHi: 'भगवान शिव' },
  { id: 'gayatri', nameHi: 'गायत्री मंत्र (ॐ भूर्भुवः स्वः)', nameEn: 'Gayatri Mantra', deityHi: 'सवितृ देव' },
  { id: 'mritunjaya', nameHi: 'महामृत्युंजय मंत्र', nameEn: 'Maha Mrityunjaya Mantra', deityHi: 'रुद्राय' },
  { id: 'lakshmi', nameHi: 'ॐ श्रीं महालक्ष्म्यै नमः', nameEn: 'Om Shreem Mahalakshmyai Namah', deityHi: 'माता लक्ष्मी' },
];

export const InteractiveJapaCounterWidget: React.FC<InteractiveJapaCounterWidgetProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [selectedMantraIdx, setSelectedMantraIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [malaRounds, setMalaRounds] = useState(0);
  const [isPlayingChime, setIsPlayingChime] = useState(false);
  const chimeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (chimeTimeoutRef.current !== null) {
        window.clearTimeout(chimeTimeoutRef.current);
      }
    };
  }, []);

  const activeMantra = MANTRA_OPTIONS[selectedMantraIdx];

  const playSingingBowlChime = () => {
    setIsPlayingChime(true);
    try {
      const audioCtx = getSharedAudioContext();
      if (audioCtx) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(432, audioCtx.currentTime); // 432 Hz healing frequency
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // already disconnected
          }
        };
        osc.start();
        osc.stop(audioCtx.currentTime + 2.5);
      }
    } catch {
      // Audio context blocked or unsupported
    }
    if (chimeTimeoutRef.current !== null) {
      window.clearTimeout(chimeTimeoutRef.current);
    }
    chimeTimeoutRef.current = window.setTimeout(() => {
      setIsPlayingChime(false);
      chimeTimeoutRef.current = null;
    }, 2500);
  };

  const handleIncrement = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(35);
    }
    const nextCount = count + 1;
    if (nextCount >= 108) {
      setCount(0);
      setMalaRounds((r) => r + 1);
      playSingingBowlChime();
    } else {
      setCount(nextCount);
    }
  };

  const handleReset = () => {
    setCount(0);
    setMalaRounds(0);
  };

  const progressPercent = Math.round((count / 108) * 100);

  return (
    <section className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 sm:p-6 shadow-sm space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {pickLang(languageMode, 'रुद्राक्ष माला व मंत्र जप काउंटर', 'Rudraksha Mala & Mantra Japa Counter')}
          </span>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Interactive Japa Meditation Hub' : 'साधना जप काउंटर व घंटी नाद'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="font-mono tabular-nums text-xs font-bold px-3 py-1.5 rounded-lg bg-light-tertiary/15 text-light-tertiary dark:text-dark-tertiary">
            {pickLang(languageMode, 'पूर्ण मालाएँ:', 'Mala Rounds:')} <strong className="text-sm font-extrabold">{malaRounds}</strong>
          </div>
        </div>
      </header>

      {/* Mantra Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 overscroll-x-contain">
        {MANTRA_OPTIONS.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedMantraIdx(idx)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedMantraIdx === idx
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
            }`}
          >
            {isEn ? m.nameEn : m.nameHi}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Big Interactive Bead / Circle Counter */}
        <div className="md:col-span-6 flex flex-col items-center justify-center p-6 rounded-2xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/80 dark:bg-dark-surface-container shadow-inner">
          <button
            type="button"
            onClick={handleIncrement}
            className="relative w-44 h-44 rounded-full border-4 border-emerald-500/50 bg-gradient-to-br from-emerald-500/15 via-teal-500/20 to-emerald-600/30 flex flex-col items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
          >
            <span className="font-mono text-4xl sm:text-5xl font-extrabold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {count}
            </span>
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-1">
              / 108 {pickLang(languageMode, 'मनका', 'Beads')}
            </span>
            <span className="absolute bottom-3 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-emerald-500 transition-colors">
              {pickLang(languageMode, 'टैप करके गिनें', 'Tap to Count')}
            </span>
          </button>

          <div className="w-full max-w-xs mt-5 space-y-1.5">
            <div className="flex justify-between text-xs font-mono tabular-nums">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{pickLang(languageMode, 'माला प्रगति', 'Mala Progress')}</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-light-outline-variant/60 dark:bg-dark-outline-variant/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-300 motion-reduce:transition-none"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Mantra Details & Actions */}
        <div className="md:col-span-6 flex flex-col justify-between gap-4 p-5 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container">
          <div className="space-y-2">
            <span className="text-xs text-light-secondary dark:text-dark-secondary">
              {pickLang(languageMode, 'अधिष्ठाता देवता:', 'Ruling Deity:')} <strong className="font-bold">{activeMantra.deityHi}</strong>
            </span>
            <h3 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {activeMantra.nameHi}
            </h3>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
              “{activeMantra.nameEn} — {pickLang(languageMode, 'नियमित जप से चित्त शांत और एकाग्र होता है।', 'Regular practice brings deep inner peace and mental focus.')}”
            </p>
          </div>

          {isPlayingChime && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/15 text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">notifications_active</span>
              <span>{pickLang(languageMode, '108 मनका पूर्ण — घंटी नाद गूँज रहा है!', '108 Beads Completed — Singing Bowl Chime Active!')}</span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <button
              type="button"
              onClick={playSingingBowlChime}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">spatial_audio</span>
              <span>{pickLang(languageMode, 'सिंगिंग बाउल नाद सुनें', 'Play Chime')}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 min-h-[40px] rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {pickLang(languageMode, 'रीसेट', 'Reset')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
