import React, { useState, useEffect } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';

export const DigitalMalaTimerView: React.FC = () => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';

  const [count, setCount] = useState<number>(0);
  const [malasCompleted, setMalasCompleted] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeMantra, setActiveMantra] = useState<string>('ॐ नमः शिवाय');

  const mantras = [
    { title: 'महामृत्युंजय मंत्र', text: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय माऽमृतात्॥' },
    { title: 'गायत्री मंत्र', text: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥' },
    { title: 'शिव पंचाक्षर मंत्र', text: 'ॐ नमः शिवाय॥' },
    { title: 'विष्णु मंत्र', text: 'ॐ नमो भगवते वासुदेवाय॥' },
    { title: 'गणेश मंत्र', text: 'ॐ गं गणपतये नमः॥' },
  ];

  useEffect(() => {
    let timer: number | undefined;
    if (isTimerRunning) {
      timer = window.setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isTimerRunning]);

  const handleJapClick = () => {
    const next = count + 1;
    if (next >= 108) {
      setCount(0);
      setMalasCompleted((m) => m + 1);
      if (soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(528, ctx.currentTime);
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 1.5);
        } catch {
          // Ignore audio errors
        }
      }
    } else {
      setCount(next);
      if (soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(432, ctx.currentTime);
          gain.gain.setValueAtTime(0.05, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
        } catch {
          // Ignore
        }
      }
    }
    if (!isTimerRunning && secondsElapsed === 0) {
      setIsTimerRunning(true);
    }
  };

  const handleReset = () => {
    setCount(0);
    setMalasCompleted(0);
    setSecondsElapsed(0);
    setIsTimerRunning(false);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col gap-gutter-xl max-w-4xl mx-auto w-full">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Digital Japa Mala & Sadhana Timer' : 'डिजिटल जप माला और मंत्र साधना टाइमर'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Sacred Mantra Japa Counter' : 'पवित्र मंत्र जप माला एवं ध्यान टाइमर'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
            <span>{soundEnabled ? (isEn ? 'Sound On' : 'ध्वनि चालू') : (isEn ? 'Sound Off' : 'ध्वनि बंद')}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>{isEn ? 'Reset Mala' : 'माला रीसेट करें'}</span>
          </button>
        </div>
      </section>

      {/* Mantra Selector */}
      <section className="flex flex-wrap gap-2">
        {mantras.map((m, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveMantra(m.text)}
            className={`px-gutter-md py-gutter-xs rounded-full border text-label-md transition-colors ${
              activeMantra === m.text
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high'
            }`}
          >
            {m.title}
          </button>
        ))}
      </section>

      {/* Active Mantra Display Card */}
      <article className="rounded-xl border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl text-center flex flex-col gap-gutter-md shadow-sm">
        <h3 className="font-headline text-title-lg text-light-primary dark:text-dark-primary">
          {activeMantra}
        </h3>
        <div className="flex items-center justify-center gap-6 text-body-lg text-light-on-surface dark:text-dark-on-surface font-medium">
          <span>{isEn ? 'Mala Count:' : 'जप संख्या:'} <strong className="text-2xl text-light-primary dark:text-dark-primary">{count} / 108</strong></span>
          <span>·</span>
          <span>{isEn ? 'Malas Completed:' : 'पूर्ण मालाएँ:'} <strong className="text-2xl text-amber-600 dark:text-amber-400">{malasCompleted}</strong></span>
          <span>·</span>
          <span>{isEn ? 'Time:' : 'समय:'} <strong className="text-xl">{formatTime(secondsElapsed)}</strong></span>
        </div>
      </article>

      {/* Giant Interactive Japa Bead Clicker */}
      <section className="flex flex-col items-center justify-center py-10">
        <button
          type="button"
          onClick={handleJapClick}
          className="w-64 h-64 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 dark:from-amber-600 dark:to-amber-900 text-white shadow-2xl flex flex-col items-center justify-center gap-2 transform active:scale-95 transition-transform cursor-pointer border-4 border-amber-300 dark:border-amber-500"
          aria-label="Tap to Chant Jap"
        >
          <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
            radio_button_checked
          </span>
          <span className="font-headline text-display-md">{count}</span>
          <span className="font-body text-label-md uppercase tracking-wider">
            {isEn ? 'Tap to Chant' : 'जप करने के लिए स्पर्श करें'}
          </span>
        </button>
      </section>
    </div>
  );
};
