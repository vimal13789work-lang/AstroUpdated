import { KundaliLinkStrip } from '../common/KundaliLinkStrip';
import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { formatDigits } from '../../lib/numeralUtils';
import {
  GUHYA_DISCIPLINES,
  GuhyaDiscipline,
  PANCHA_PRANA_LIST,
  RAM_SHALAKA_CHAUPAIS,
  RAM_SHALAKA_GRID,
  SWARA_VIGYAN_MAP,
  buildRamalPrashnavali,
} from '../../lib/ramalAndOraclesEngine';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

interface EsotericAndRamalProps {
  subView: 'guhya' | 'prana' | 'ramal-shalaka';
  languageMode: AppLanguageMode;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
}

export const EsotericAndRamalView: React.FC<EsotericAndRamalProps> = ({
  subView,
  languageMode,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { kundali, profile } = useUserProfile();

  // 12. Guhya Vidya + Interactive Trataka Focus Timer
  const [selectedGuhyaId, setSelectedGuhyaId] = useState<GuhyaDiscipline['id']>('trataka');
  const [tratakaMode, setTratakaMode] = useState<'flame' | 'bindu'>('flame');
  const [tratakaSecondsLeft, setTratakaSecondsLeft] = useState<number>(60);
  const [tratakaRunning, setTratakaRunning] = useState(false);

  // 13. Prana Vidya + Swara Vigyan + Breathing Pacer
  const [activeNostril, setActiveNostril] = useState<'left' | 'right' | 'both'>('left');
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPattern, setBreathPattern] = useState<'4-4-6' | '4-7-8' | '5-5-5'>('4-4-6');
  const [breathTick, setBreathTick] = useState(0);

  // 14. Ramal Prashnavali (3 Sandalwood Dice 1..4) + Shri Ram Shalaka 15x15 Grid
  const [oracleMode, setOracleMode] = useState<'ramal' | 'ram-shalaka'>('ramal');
  const [ramalQuestion, setRamalQuestion] = useState('');
  const [ramalDice, setRamalDice] = useState<[number, number, number]>([3, 1, 4]);
  const [rollingDice, setRollingDice] = useState(false);
  const [shalakaSelectedCell, setShalakaSelectedCell] = useState<number | null>(null);

  // Trataka countdown effect
  useEffect(() => {
    if (!tratakaRunning) return;
    const id = window.setInterval(() => {
      setTratakaSecondsLeft((prev) => {
        if (prev <= 1) {
          setTratakaRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [tratakaRunning]);

  // Breathing pacer ticker (1s)
  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setBreathTick((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning]);

  const ramalReading = useMemo(
    () => buildRamalPrashnavali(ramalDice, ramalQuestion),
    [ramalDice, ramalQuestion]
  );

  /* -------------------------------------------------------------------------
   * 12. गुह्य विद्या (GUHYA VIDYA + INTERACTIVE TRATAKA TIMER)
   * ----------------------------------------------------------------------- */
  if (subView === 'guhya') {
    const activeDisc =
      GUHYA_DISCIPLINES.find((d) => d.id === selectedGuhyaId) ?? GUHYA_DISCIPLINES[0];

    const guhyaVerdict = {
      titleHi: `गुह्य विद्या सार · ${activeDisc.titleHi}`,
      titleEn: `Guhya Vidya Synthesis · ${activeDisc.titleEn}`,
      subtitleHi: activeDisc.originHi,
      subtitleEn: activeDisc.originEn,
      tone: 'good' as const,
      goodPct: 85,
      lifeStoryHi: activeDisc.essenceHi,
      lifeStoryEn: activeDisc.essenceEn,
      goodHi: activeDisc.goodHi,
      goodEn: activeDisc.goodEn,
      badHi: activeDisc.cautionHi,
      badEn: activeDisc.cautionEn,
      laymanRemedyHi: activeDisc.safePracticeHi,
      laymanRemedyEn: activeDisc.safePracticeEn,
      lalKitabAnalysisHi: activeDisc.lalKitabTieHi,
      lalKitabAnalysisEn: activeDisc.lalKitabTieEn,
      lalKitabRemedyHi: 'सात्विक आचरण, स्वच्छ स्थान और शांत संकल्प के साथ प्रातः ५–१० मिनट का नियम बनाएँ।',
      lalKitabRemedyEn: 'Maintain a calm 5–10 minute morning discipline in a clean, peaceful space with pure intent.',
    };

    return (
      <div className="flex flex-col gap-5">
        <KundaliLinkStrip />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? '7 Classical Esoteric Disciplines · Tantra · Trataka · Trikal · Madhu · Indrajal · Para-Apara · Darpan'
                : '७ प्राचीन गुह्य विद्याएँ · तंत्र · त्राटक · त्रिकाल · मधु विद्या · इन्द्रजाल · परा-अपरा · दर्पण विद्या'}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Guhya Vidya — Sattvic Esoteric Sciences & Guided Trataka' : 'गुह्य विद्या — सात्विक रहस्य विज्ञान एवं त्राटक अभ्यास'}
            </h2>
          </div>

          {/* 7 Discipline Selector */}
          <div className="flex flex-wrap gap-1.5">
            {GUHYA_DISCIPLINES.map((disc) => {
              const active = disc.id === selectedGuhyaId;
              return (
                <button
                  key={disc.id}
                  type="button"
                  onClick={() => setSelectedGuhyaId(disc.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? disc.titleEn : disc.titleHi}
                </button>
              );
            })}
          </div>

          {/* Interactive Trataka Focus Chamber */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-[#17120F] text-amber-100 p-5 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-200">
                  {isEn ? 'Guided Trataka Focus' : 'लाइव त्राटक एकाग्रता कक्ष'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTratakaMode('flame')}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      tratakaMode === 'flame' ? 'bg-amber-600 text-white' : 'text-amber-300/80 hover:text-white'
                    } transition-colors`}
                  >
                    {isEn ? 'Lamp Flame' : 'दीप ज्योति'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTratakaMode('bindu')}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      tratakaMode === 'bindu' ? 'bg-amber-600 text-white' : 'text-amber-300/80 hover:text-white'
                    } transition-colors`}
                  >
                    {isEn ? 'Bindu Dot' : 'शून्य बिंदु'}
                  </button>
                </div>
              </div>

              <div className="h-36 flex items-center justify-center">
                {tratakaMode === 'flame' ? (
                  <svg viewBox="0 0 120 120" className="w-28 h-28" aria-label="Steady Diya Flame">
                    <circle cx="60" cy="52" r="38" fill="#F59E0B" opacity={tratakaRunning ? '0.16' : '0.09'} />
                    <path
                      d="M60,22 C72,42 74,56 60,70 C46,56 48,42 60,22 Z"
                      fill="#F59E0B"
                    />
                    <path
                      d="M60,36 C66,48 66,57 60,66 C54,57 54,48 60,36 Z"
                      fill="#FEF3C7"
                    />
                    <path d="M36,78 Q60,92 84,78 L78,88 Q60,96 42,88 Z" fill="#92400E" />
                  </svg>
                ) : (
                  <div className="w-28 h-28 rounded-full bg-[#FBF6EA] flex items-center justify-center border border-amber-500/40">
                    <div className="w-4 h-4 rounded-full bg-[#1C1917]" />
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center gap-2 w-full">
                <div className="font-mono tabular-nums text-2xl font-bold text-amber-200">
                  {fmt(String(Math.floor(tratakaSecondsLeft / 60)).padStart(2, '0'))}:
                  {fmt(String(tratakaSecondsLeft % 60).padStart(2, '0'))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (tratakaSecondsLeft === 0) setTratakaSecondsLeft(60);
                      setTratakaRunning((r) => !r);
                    }}
                    className="px-3.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    {tratakaRunning
                      ? isEn
                        ? 'Pause'
                        : 'रोकें'
                      : isEn
                        ? 'Start 1-Min Trataka'
                        : 'त्राटक आरंभ करें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTratakaRunning(false);
                      setTratakaSecondsLeft(60);
                    }}
                    className="px-3 py-1.5 rounded-md border border-amber-500/40 text-amber-200 text-xs font-semibold hover:bg-amber-900/40 whitespace-nowrap transition-colors"
                  >
                    {isEn ? 'Reset' : 'रीसेट'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2">
                <div className="text-xs text-light-primary dark:text-dark-primary font-semibold">
                  {isEn ? activeDisc.taglineEn : activeDisc.taglineHi}
                </div>
                <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? activeDisc.titleEn : activeDisc.titleHi}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? activeDisc.originEn : activeDisc.originHi}
                </p>
                <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed pt-1">
                  {isEn ? activeDisc.essenceEn : activeDisc.essenceHi}
                </p>
              </div>

              <div className="rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 text-xs">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Safe Daily Protocol: ' : 'सुरक्षित दैनिक अभ्यास विधि: '}
                </span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? activeDisc.safePracticeEn : activeDisc.safePracticeHi}
                </span>
              </div>
            </div>
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={guhyaVerdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 13. प्राण विद्या (PRANA VIDYA — SWARA VIGYAN, PANCHA PRANA & BREATH PACER)
   * ----------------------------------------------------------------------- */
  if (subView === 'prana') {
    const swara = SWARA_VIGYAN_MAP[activeNostril];
    const [inSec, holdSec, outSec] =
      breathPattern === '4-4-6' ? [4, 4, 6] : breathPattern === '4-7-8' ? [4, 7, 8] : [5, 5, 5];
    const cycleTotal = inSec + holdSec + outSec;
    const posInCycle = breathTick % cycleTotal;
    const breathPhase =
      posInCycle < inSec
        ? { hi: 'पूरक (श्वास भरें)', en: 'Inhale Slowly', secLeft: inSec - posInCycle, scale: 'scale-110' }
        : posInCycle < inSec + holdSec
          ? { hi: 'कुंभक (शांत रोकें)', en: 'Hold Gently', secLeft: inSec + holdSec - posInCycle, scale: 'scale-110' }
          : { hi: 'रेचक (धीमे छोड़ें)', en: 'Exhale Softly', secLeft: cycleTotal - posInCycle, scale: 'scale-95' };

    return (
      <div className="flex flex-col gap-5">
        <KundaliLinkStrip />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Prana Vidya · Active for ${profile.name || 'My Kundali'} (${kundali.avakahada.janmaRashiHi} Moon Sign) · Swara Vigyan`
                : `प्राण विद्या · ${profile.name || 'मेरी कुंडली'} (${kundali.avakahada.janmaRashiHi} चन्द्र राशि) अनुसार स्वरोदय साधना`}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Prana Vidya — Live Swara Vigyan & Breath Mastery' : 'प्राण विद्या — स्वरोदय भविष्यवाणी व प्राणायाम साधना'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Swara Vigyan Interactive Nostril Forecast */}
            <div className="lg:col-span-7 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Swara Vigyan (Check Which Nostril Flows Stronger Right Now)'
                    : 'स्वरोदय परीक्षण (अभी किस नथुने से श्वास अधिक चल रही है, चुनें)'}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Hold your palm softly beneath your nose and exhale once to detect your active Nadi:'
                    : 'अपनी हथेली नाक के नीचे रखकर हल्की श्वास छोड़ें और सक्रिय नाड़ी चुनें:'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'left', hi: 'बायाँ (इड़ा / चन्द्र)', en: 'Left (Ida / Moon)' },
                    { id: 'right', hi: 'दायाँ (पिंगला / सूर्य)', en: 'Right (Pingala / Sun)' },
                    { id: 'both', hi: 'दोनों (सुषुम्ना)', en: 'Both (Sushumna)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setActiveNostril(opt.id)}
                    className={`py-2.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                      activeNostril === opt.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? opt.en : opt.hi}
                  </button>
                ))}
              </div>

              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col gap-2 text-xs">
                <div className="font-bold text-light-primary dark:text-dark-primary">
                  {isEn ? swara.nadiEn : swara.nadiHi} · {isEn ? swara.planetEn : swara.planetHi}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? swara.natureEn : swara.natureHi}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {(isEn ? swara.bestActionsEn : swara.bestActionsHi).map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
                <p className="text-rose-800 dark:text-rose-300 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                  <strong>{isEn ? 'Avoid right now: ' : 'अभी टालें: '}</strong>
                  {isEn ? swara.avoidEn : swara.avoidHi}
                </p>
              </div>
            </div>

            {/* Guided Pranayama Pacer */}
            <div className="lg:col-span-5 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-4 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between text-xs">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Prana Breath Pacer' : 'प्राण लय अभ्यास'}
                </span>
                <div className="flex items-center gap-1">
                  {(['4-4-6', '4-7-8', '5-5-5'] as const).map((pat) => (
                    <button
                      key={pat}
                      type="button"
                      onClick={() => {
                        setBreathPattern(pat);
                        setBreathTick(0);
                      }}
                      className={`px-2 py-0.5 rounded font-mono tabular-nums text-[11px] font-semibold ${
                        breathPattern === pat
                          ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {pat}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`w-32 h-32 rounded-full border-2 border-light-primary/70 dark:border-dark-primary/70 bg-light-primary/10 dark:bg-dark-primary/15 flex flex-col items-center justify-center text-center transition-transform duration-700 ${
                  breathRunning ? breathPhase.scale : 'scale-100'
                } motion-reduce:transition-none`}
              >
                <span className="font-mono tabular-nums text-2xl font-bold text-light-primary dark:text-dark-primary">
                  {breathRunning ? fmt(breathPhase.secLeft) : fmt(inSec)}s
                </span>
                <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface px-2">
                  {breathRunning
                    ? isEn
                      ? breathPhase.en
                      : breathPhase.hi
                    : isEn
                      ? 'Ready'
                      : 'तैयार'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBreathRunning((r) => !r);
                  if (!breathRunning) setBreathTick(0);
                }}
                className="px-4 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap"
              >
                {breathRunning
                  ? isEn
                    ? 'Stop Session'
                    : 'अभ्यास रोकें'
                  : isEn
                    ? 'Start Guided Breathing'
                    : 'प्राण साधना आरंभ करें'}
              </button>
            </div>
          </div>

          {/* Pancha Prana 5-Column Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            {PANCHA_PRANA_LIST.map((p) => (
              <div
                key={p.nameHi}
                className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-3 flex flex-col gap-1"
              >
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {p.nameHi}
                </div>
                <div className="text-[11px] text-light-primary dark:text-dark-primary">
                  {p.seatHi}
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? p.roleEn : p.roleHi}
                </p>
              </div>
            ))}
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={swara.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 14. रमल प्रश्नावली एवं श्री राम शलाका (RAMAL 16-HOUSE ZAYCHA + RAM SHALAKA)
   * ----------------------------------------------------------------------- */
  const handleRollRamalDice = () => {
    if (rollingDice) return;
    setRollingDice(true);
    window.setTimeout(() => {
      const next: [number, number, number] = [
        Math.floor(Math.random() * 4) + 1,
        Math.floor(Math.random() * 4) + 1,
        Math.floor(Math.random() * 4) + 1,
      ];
      setRamalDice(next);
      setRollingDice(false);
    }, 350);
  };

  const activeChaupai =
    shalakaSelectedCell !== null
      ? RAM_SHALAKA_CHAUPAIS[RAM_SHALAKA_GRID[shalakaSelectedCell].chaupaiIndex]
      : null;

  return (
    <div className="flex flex-col gap-5">
        <KundaliLinkStrip />
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1 max-w-3xl">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Ramal & Shalaka · Active Seeker: ${profile.name || 'My Kundali'} (${kundali.avakahada.lagnaRashiHi} Lagna) · Maa Kushmanda Invocations`
                : `रमल व शलाका · साधक: ${profile.name || 'मेरी कुंडली'} (${kundali.avakahada.lagnaRashiHi} लग्न) · माँ कूष्मांडा स्मरण`}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {oracleMode === 'ramal'
                ? isEn
                  ? 'Ramal Prashnavali — 16-House Zaycha & Dice Oracle'
                  : 'रमल प्रश्नावली — १६-घरीय जायचा (प्रस्तार) व पाँसा भविष्यवाणी'
                : isEn
                  ? 'Shri Ram Shalaka Prashnavali (15×15 Sacred Grid)'
                  : 'श्री राम शलाका प्रश्नावली (१५×१५ रामचरितमानस चौपाई चक्र)'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs shrink-0">
            <button
              type="button"
              onClick={() => setOracleMode('ramal')}
              className={`px-3 py-1.5 rounded font-semibold whitespace-nowrap ${
                oracleMode === 'ramal'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'Ramal 16-House Zaycha' : 'रमल प्रश्नावली (१६ घर)'}
            </button>
            <button
              type="button"
              onClick={() => setOracleMode('ram-shalaka')}
              className={`px-3 py-1.5 rounded font-semibold whitespace-nowrap ${
                oracleMode === 'ram-shalaka'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'Shri Ram Shalaka (15×15)' : 'श्री राम शलाका (१५×१५)'}
            </button>
          </div>
        </div>

        {oracleMode === 'ramal' ? (
          <>
            {/* Authentic Origin Legends Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3">
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
                  {isEn ? 'Vedic Legend (Shiva–Bhairav & Maa Kushmanda)' : 'पौराणिक उत्पत्ति (शिव-भैरव व माँ कूष्मांडा)'}
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn
                    ? 'Tradition attributes Ramal’s 4-dot geometry to Lord Shiva and Bhairav, invoked with devotion to Maa Kushmanda using three sandalwood dice numbered 1–4.'
                    : 'मान्यता है कि भगवान शिव व भैरव से ४ बिंदुओं की इस विद्या का प्राकट्य हुआ। माँ कूष्मांडा का स्मरण कर चंदन की लकड़ी के ३ पाँसों (अंक १ से ४) से १६ घरों का जायचा तैयार किया जाता है।'}
                </p>
              </div>
              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3">
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
                  {isEn ? 'Structure of 16 Houses & 4 Elements' : '१६ घर, गवाहान (१३–१६) व ४ तत्व सिद्धांत'}
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn
                    ? 'Houses 1–12 mirror the 12 life houses across Fire, Water, Air, and Earth elements, while Houses 13–16 act as Gavahan (Witness & Supreme Judge) sealing the final verdict.'
                    : 'घर १ से १२ जन्म कुंडली के समान जीवन के अंग दर्शाते हैं (अग्नि: १, ५, ७, १३; जल: २, ६, १०, ११, १४, १५), जबकि घर १३ से १६ ‘गवाहान’ (साक्षी व न्यायाधीश) कहलाते हैं जो अंतिम निर्णय देते हैं।'}
                </p>
              </div>
            </div>

            {/* Interactive 3-Dice Sandalwood Roller */}
            <div className="rounded-md border border-amber-800/30 dark:border-amber-500/30 bg-[#FBF6EA] dark:bg-[#231D15] p-4 flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input aria-label="Input in Esoteric And Ramal View"
                  type="text"
                  value={ramalQuestion}
                  onChange={(e) => setRamalQuestion(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Think of your question sincerely (e.g., Will this job / venture / journey succeed?)...'
                      : 'माँ कूष्मांडा का स्मरण कर अपना प्रश्न लिखें (जैसे—क्या यह कार्य/यात्रा सफल होगी?)...'
                  }
                  className="flex-1 h-10 px-3 rounded-md border border-amber-800/30 dark:border-amber-500/30 bg-white dark:bg-[#191510] text-xs text-light-on-surface dark:text-dark-on-surface"
                />
                <button
                  type="button"
                  onClick={handleRollRamalDice}
                  disabled={rollingDice}
                  className="h-10 px-4 rounded-md bg-[#6E091C] hover:bg-[#8B0D24] text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {rollingDice
                    ? isEn
                      ? 'Casting 3 Dice...'
                      : 'पाँसे फेंके जा रहे हैं...'
                    : isEn
                      ? 'Cast 3 Sandalwood Dice (1–4)'
                      : '३ चंदन पाँसे फेंकें (१–४)'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {ramalReading.dice.map((val, idx) => (
                    <div
                      key={idx}
                      className="w-12 h-12 rounded-md border-2 border-[#8C6239] bg-[#F3E1C0] dark:bg-[#3A2918] flex flex-col items-center justify-center shadow-xs"
                    >
                      <span className="font-mono tabular-nums text-lg font-bold text-[#4A2511] dark:text-amber-100">
                        {fmt(val)}
                      </span>
                      <span className="text-[10px] text-[#734C2F] dark:text-amber-300">
                        {isEn ? `Die ${idx + 1}` : `पाँसा ${fmt(idx + 1)}`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-right">
                  <div className="font-headline text-sm sm:text-base font-bold text-[#4A2511] dark:text-amber-200">
                    {isEn ? ramalReading.verdictLabelEn : ramalReading.verdictLabelHi}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#734C2F] dark:text-amber-300/80">
                    {isEn
                      ? `Fire ${ramalReading.elementCounts.fire} · Water ${ramalReading.elementCounts.water} · Air ${ramalReading.elementCounts.air} · Earth ${ramalReading.elementCounts.earth}`
                      : `अग्नि ${fmt(ramalReading.elementCounts.fire)} · जल ${fmt(ramalReading.elementCounts.water)} · वायु ${fmt(ramalReading.elementCounts.air)} · पृथ्वी ${fmt(ramalReading.elementCounts.earth)}`}
                  </div>
                </div>
              </div>
            </div>

            {/* 16-House Zaycha / Prastar Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {ramalReading.houses.map((h) => (
                <div
                  key={h.houseNumber}
                  className={`rounded-md border p-2.5 flex flex-col gap-1.5 ${
                    h.isGavahan
                      ? 'border-light-primary/60 dark:border-dark-primary/60 bg-light-primary/8 dark:bg-dark-primary/12'
                      : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {isEn ? h.titleEn : h.titleHi}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {isEn ? h.elementEn : h.elementHi}
                    </span>
                  </div>

                  {/* 4-row Ramal Dot Figure */}
                  <div className="flex items-center justify-between gap-2 py-1">
                    <div className="flex flex-col items-center gap-0.5 px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container font-mono tabular-nums text-[10px] leading-none text-light-primary dark:text-dark-primary">
                      {h.dots.map((d, dIdx) => (
                        <span key={dIdx}>{d === 1 ? '●' : '● ●'}</span>
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {isEn ? h.shaklEn : h.shaklHi}
                      </div>
                      <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                        {isEn ? h.meaningEn : h.meaningHi}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* SHRI RAM SHALAKA 15x15 INTERACTIVE GRID */
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <p>
                {isEn
                  ? 'Close your eyes briefly, think of Lord Shri Ram and your question, then click any sacred Devanagari square in the 15×15 grid below:'
                  : 'आँखें बंद कर भगवान श्री राम का स्मरण करें, मन में अपना प्रश्न सोचें और नीचे १५×१५ शलाका चक्र के किसी भी अक्षर पर क्लिक करें:'}
              </p>
              <button
                type="button"
                onClick={() => setShalakaSelectedCell(Math.floor(Math.random() * 225))}
                className="px-3 py-1.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold whitespace-nowrap shrink-0"
              >
                {isEn ? 'Auto-Touch Sacred Square' : 'स्वतः शलाका स्पर्श करें'}
              </button>
            </div>

            <div className="overflow-x-auto overscroll-x-contain">
              <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-0.5 min-w-[420px] max-w-2xl mx-auto p-2 rounded-md border border-amber-800/35 dark:border-amber-500/35 bg-[#FBF6EA] dark:bg-[#231D15]">
                {RAM_SHALAKA_GRID.map((cell) => {
                  const isPicked = shalakaSelectedCell === cell.index;
                  const isSameChaupai =
                    shalakaSelectedCell !== null &&
                    cell.chaupaiIndex === RAM_SHALAKA_GRID[shalakaSelectedCell].chaupaiIndex;
                  return (
                    <button
                      key={cell.index}
                      type="button"
                      onClick={() => setShalakaSelectedCell(cell.index)}
                      className={`aspect-square flex items-center justify-center text-[11px] sm:text-xs font-headline font-semibold rounded-[2px] transition-colors ${
                        isPicked
                          ? 'bg-[#6E091C] text-white font-bold shadow-xs'
                          : isSameChaupai
                            ? 'bg-amber-500/30 text-[#4A2511] dark:text-amber-100'
                            : 'bg-white/80 dark:bg-[#191510] text-[#3F2312] dark:text-amber-200/90 hover:bg-amber-200/70 dark:hover:bg-amber-900/50'
                      }`}
                    >
                      {cell.akshara}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeChaupai && (
              <div className="rounded-md border border-amber-800/35 dark:border-amber-500/35 bg-[#FBF6EA] dark:bg-[#231D15] p-4 text-center flex flex-col gap-2">
                <span className="text-xs font-semibold text-[#734C2F] dark:text-amber-300">
                  {isEn ? activeChaupai.outcomeLabelEn : activeChaupai.outcomeLabelHi}
                </span>
                <p className="font-headline text-lg sm:text-xl font-bold text-[#6E091C] dark:text-amber-100">
                  “{activeChaupai.chaupaiHi}”
                </p>
                <p className="text-xs sm:text-sm text-[#2F1B10] dark:text-amber-50/90 max-w-2xl mx-auto leading-relaxed">
                  {isEn ? activeChaupai.meaningEn : activeChaupai.meaningHi}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      <LaymanAnalysisVerdictStrip
        bundle={oracleMode === 'ramal' ? ramalReading.verdict : (activeChaupai?.verdict ?? ramalReading.verdict)}
        onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
      />
    </div>
  );
};
