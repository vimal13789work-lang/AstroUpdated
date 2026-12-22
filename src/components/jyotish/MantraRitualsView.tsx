import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import {
  OfflineMantraBasis,
  OfflineVedicMantraData,
  buildOfflineVedicMantra,
} from '../../lib/offlineContentGenerators';
import { RitualCategory, buildDailyRitualsPlan } from '../../lib/dailyRituals';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import {
  SadhanaHabitId,
  SadhanaProgressMap,
  toLocalDateKey,
} from './sadhanaStorage';
import { playDeviceSpeechFallback } from '../../lib/bhaktiAudioEngine';

interface MantraRitualsViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  sadhanaMap: SadhanaProgressMap;
  onToggleHabit: (dateKey: string, habitId: SadhanaHabitId) => void;
}

const RITUAL_TO_HABIT: Record<RitualCategory, SadhanaHabitId> = {
  dhyana: 'dhyana',
  arghya: 'surya-arghya',
  pranayama: 'pranayama',
  'tithi-karma': 'mantra-jap',
  sandhya: 'swadhyaya',
};

type BreathPhase = 'inhale' | 'hold' | 'exhale';

export const MantraRitualsView: React.FC<MantraRitualsViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
  sadhanaMap,
  onToggleHabit,
}) => {
  const isEn = languageMode === 'en';
  const dateKey = toLocalDateKey(selectedDate);
  const completedToday = sadhanaMap[dateKey] ?? [];

  // Mantra state
  const [mantraBasis, setMantraBasis] = useState<OfflineMantraBasis>('vara');
  const [aiMantra, setAiMantra] = useState<OfflineVedicMantraData | null>(null);
  const [mantraLoading, setMantraLoading] = useState(false);
  const [mantraNote, setMantraNote] = useState<string | null>(null);

  // Audio recitation state (/api/dasha-phala-audio)
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Expanded ritual step state
  const [expandedRitualId, setExpandedRitualId] = useState<string | null>(null);

  // Guided Pranayama Pacer state
  const ritualsPlan = useMemo(() => buildDailyRitualsPlan(panchang), [panchang]);
  const breathPattern = ritualsPlan.guide.breathPattern;
  const [pacerActive, setPacerActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(breathPattern.inhaleSec);
  const [completedRounds, setCompletedRounds] = useState<number>(0);

  // Reset pacer when pattern changes
  useEffect(() => {
    setPacerActive(false);
    setBreathPhase('inhale');
    setPhaseSecondsLeft(breathPattern.inhaleSec);
    setCompletedRounds(0);
  }, [breathPattern.inhaleSec, breathPattern.holdSec, breathPattern.exhaleSec]);

  // Run live countdown when pacerActive
  useEffect(() => {
    if (!pacerActive) return;
    const timer = window.setInterval(() => {
      setPhaseSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((currPhase) => {
          if (currPhase === 'inhale') {
            if (breathPattern.holdSec > 0) {
              setPhaseSecondsLeft(breathPattern.holdSec);
              return 'hold';
            }
            setPhaseSecondsLeft(breathPattern.exhaleSec);
            return 'exhale';
          }
          if (currPhase === 'hold') {
            setPhaseSecondsLeft(breathPattern.exhaleSec);
            return 'exhale';
          }
          setCompletedRounds((r) => r + 1);
          setPhaseSecondsLeft(breathPattern.inhaleSec);
          return 'inhale';
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pacerActive, breathPattern.inhaleSec, breathPattern.holdSec, breathPattern.exhaleSec]);

  // Cleanup audio object URL
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const offlineMantra = useMemo(
    () => buildOfflineVedicMantra(panchang, mantraBasis),
    [panchang, mantraBasis]
  );
  const activeMantra = aiMantra ?? offlineMantra;

  const handleSwitchBasis = (nextBasis: OfflineMantraBasis) => {
    setMantraBasis(nextBasis);
    setAiMantra(null);
    setMantraNote(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setAudioError(null);
  };

  const handleRefreshAiMantra = async () => {
    if (mantraLoading) return;
    setMantraLoading(true);
    setMantraNote(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const varaLimb = panchang.limbs.find((l) => l.key === 'vara');
      const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
      const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
      const res = await fetch('/api/vedic-mantra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          basis: mantraBasis,
          dateStrHi: panchang.dateStrHi,
          weekdayHi: panchang.weekdayHi,
          varaDeity: varaLimb?.deityHi ?? '',
          varaLord: varaLimb?.lordHi ?? '',
          nakshatraName: nakshatraLimb?.nameHi ?? '',
          nakshatraDeity: nakshatraLimb?.deityHi ?? '',
          nakshatraLord: nakshatraLimb?.lordHi ?? '',
          tithiName: tithiLimb?.nameHi ?? '',
          refresh: true,
        }),
      });
      window.clearTimeout(timeoutId);
      const data = (await res.json()) as {
        mantra?: OfflineVedicMantraData;
        error?: string;
      };
      if (!res.ok || !data.mantra) {
        setMantraNote(
          data.error ||
            pickLang(languageMode, 'प्रामाणिक स्थानीय मंत्र सक्रिय है।', 'Offline Vedic mantra is active.')
        );
      } else {
        setAiMantra(data.mantra);
      }
    } catch {
      setMantraNote(
        pickLang(
          languageMode,
          'नेटवर्क ऑफ़लाइन है — स्थानीय वैदिक मंत्र संग्रह प्रदर्शित है।',
          'Offline mode — authentic local Vedic mantra library is active.'
        )
      );
    } finally {
      setMantraLoading(false);
    }
  };

  const handleListenMantra = async () => {
    if (audioLoading) return;
    setAudioLoading(true);
    setAudioError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);
    try {
      const scriptHi = `${activeMantra.mantraTitleHi}। ${activeMantra.mantraDevanagari}। ${activeMantra.mantraDevanagari}। अर्थ: ${activeMantra.hindiMeaning}`;
      const res = await fetch('/api/dasha-phala-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          scriptHi,
          mode: 'mantra',
          voiceName: 'Kore',
        }),
      });
      window.clearTimeout(timeoutId);
      const rawText = await res.text();
      let data: {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        setAudioError(
          pickLang(
            languageMode,
            'ऑडियो सेवा अभी अस्थायी रूप से व्यस्त है। कृपया पुनः प्रयास करें।',
            'Audio service is temporarily busy. Please try again.'
          )
        );
        return;
      }
      if (!res.ok || !data.audioBase64) {
        const cancel = playDeviceSpeechFallback({
          text: scriptHi,
          lang: 'hi-IN',
          onStart: () => {
            setAudioLoading(false);
            setAudioError(null);
          },
          onError: () => {
            setAudioError(
              data.error ||
                pickLang(
                  languageMode,
                  'ऑडियो सेवा अभी उपलब्ध नहीं है। आप मंत्र का शांत मानस जप कर सकते हैं।',
                  'Audio recitation temporarily unavailable. Silent mental Japa is always recommended.'
                )
            );
          },
        });
        if (!cancel) {
          setAudioError(
            data.error ||
              pickLang(
                languageMode,
                'ऑडियो सेवा अभी उपलब्ध नहीं है। आप मंत्र का शांत मानस जप कर सकते हैं।',
                'Audio recitation temporarily unavailable. Silent mental Japa is always recommended.'
              )
          );
        }
      } else {
        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const nextUrl = URL.createObjectURL(blob);
        setAudioUrl(nextUrl);
        window.setTimeout(() => {
          audioRef.current?.play().catch(() => {});
        }, 120);
      }
    } catch {
      const cancel = playDeviceSpeechFallback({
        text: `${activeMantra.mantraTitleHi}। ${activeMantra.mantraDevanagari}। ${activeMantra.hindiMeaning}`,
        lang: 'hi-IN',
        onStart: () => {
          setAudioLoading(false);
          setAudioError(null);
        },
        onError: () => {
          setAudioError(
            pickLang(
              languageMode,
              'ऑफ़लाइन होने के कारण ऑडियो तैयार नहीं हो सका।',
              'Unable to synthesize audio while offline.'
            )
          );
        },
      });
      if (!cancel) {
        setAudioError(
          pickLang(
            languageMode,
            'ऑफ़लाइन होने के कारण ऑडियो तैयार नहीं हो सका।',
            'Unable to synthesize audio while offline.'
          )
        );
      }
    } finally {
      setAudioLoading(false);
    }
  };

  const breathPhaseLabel =
    breathPhase === 'inhale'
      ? pickLang(languageMode, 'पूरक · श्वास लें', 'Inhale Slowly')
      : breathPhase === 'hold'
        ? pickLang(languageMode, 'कुम्भक · रोकें', 'Hold Gently')
        : pickLang(languageMode, 'रेचक · छोड़ें', 'Exhale Calmly');

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: Daily Vedic Mantra (7 cols) + Guided Pranayama Pacer (5 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-5">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {activeMantra.deityHi} · {panchang.weekdayHi}
              </div>
              <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {activeMantra.mantraTitleHi}
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => handleSwitchBasis('vara')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mantraBasis === 'vara'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'वार मंत्र', 'Vara Mantra')}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchBasis('nakshatra')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mantraBasis === 'nakshatra'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {pickLang(languageMode, 'नक्षत्र मंत्र', 'Nakshatra Mantra')}
              </button>
            </div>
          </header>

          {/* Sacred Mantra Display */}
          <div className="py-5 px-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
            <p className="font-headline text-2xl sm:text-3xl font-bold text-light-primary dark:text-dark-primary leading-snug">
              {activeMantra.mantraDevanagari}
            </p>
            <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeMantra.transliteration}
            </p>
            <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed mt-1">
              {activeMantra.hindiMeaning}
            </p>
            <PlainMeaning reading={activeMantra.plain} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mb-1">
                {pickLang(languageMode, 'जप विधि', 'Chanting Guidance')}
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {activeMantra.chantingGuidanceHi}
              </p>
            </div>
            <div>
              <div className="font-semibold text-light-tertiary dark:text-dark-tertiary mb-1">
                {pickLang(languageMode, 'मानसिक व आध्यात्मिक लाभ', 'Spiritual Benefit')}
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {activeMantra.benefitHi}
              </p>
            </div>
          </div>

          <footer className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleListenMantra}
                disabled={audioLoading}
                className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  volume_up
                </span>
                {audioLoading
                  ? pickLang(languageMode, 'स्वर तैयार हो रहा है...', 'Preparing Audio...')
                  : pickLang(languageMode, 'मंत्र उच्चारण सुनें', 'Listen Recitation')}
              </button>

              <button
                type="button"
                onClick={handleRefreshAiMantra}
                disabled={mantraLoading}
                className="px-3.5 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                {mantraLoading
                  ? pickLang(languageMode, 'नया मंत्र...', 'Loading...')
                  : pickLang(languageMode, 'वैकल्पिक मंत्र', 'Alternate Mantra')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleHabit(dateKey, 'mantra-jap')}
              className={`px-3.5 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                completedToday.includes('mantra-jap')
                  ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-tertiary'
              }`}
            >
              {completedToday.includes('mantra-jap')
                ? pickLang(languageMode, 'जप पूर्ण ✓', 'Japa Completed ✓')
                : pickLang(languageMode, 'जप पूर्ण चिह्नित करें', 'Mark Japa Done')}
            </button>
          </footer>

          {audioUrl && (
            <audio ref={audioRef} controls src={audioUrl} className="w-full h-9 mt-1" />
          )}
          {(audioError || mantraNote) && (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {audioError || mantraNote}
            </p>
          )}
        </article>

        {/* Guided Pranayama Breath Pacer */}
        <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-4">
          <header>
            <div className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
              {pickLang(languageMode, 'दैनिक प्राणायाम अभ्यास', 'Guided Pranayama Pacer')}
              {' · '}
              <span className="font-mono tabular-nums">
                {breathPattern.inhaleSec}-{breathPattern.holdSec}-{breathPattern.exhaleSec}s
              </span>
            </div>
            <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {breathPattern.nameHi}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {breathPattern.roundsHi}
            </p>
          </header>

          <div className="flex flex-col items-center justify-center py-3 gap-3">
            <div
              className="w-36 h-36 rounded-full border-2 border-light-tertiary dark:border-dark-tertiary bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col items-center justify-center transition-transform duration-700 motion-reduce:transition-none"
              style={{
                transform: pacerActive
                  ? breathPhase === 'inhale'
                    ? 'scale(1.08)'
                    : breathPhase === 'hold'
                      ? 'scale(1.08)'
                      : 'scale(0.92)'
                  : 'scale(1)',
              }}
            >
              <span className="font-mono tabular-nums text-3xl font-bold text-light-tertiary dark:text-dark-tertiary">
                {phaseSecondsLeft}s
              </span>
              <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pacerActive
                  ? breathPhaseLabel
                  : pickLang(languageMode, 'आरंभ करने को तैयार', 'Ready to Begin')}
              </span>
            </div>

            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
              {pickLang(languageMode, 'पूर्ण आवृत्तियाँ:', 'Completed Rounds:')} {completedRounds}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPacerActive((v) => !v)}
                className="px-4 min-h-[38px] rounded-lg bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary text-xs font-semibold whitespace-nowrap"
              >
                {pacerActive
                  ? pickLang(languageMode, 'विराम (Pause)', 'Pause')
                  : pickLang(languageMode, 'श्वास अभ्यास आरंभ करें', 'Start Breath Pacer')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPacerActive(false);
                  setBreathPhase('inhale');
                  setPhaseSecondsLeft(breathPattern.inhaleSec);
                  setCompletedRounds(0);
                }}
                className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap"
              >
                {pickLang(languageMode, 'रीसेट', 'Reset')}
              </button>
            </div>
          </div>

          <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2 text-xs">
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {breathPattern.benefitHi}
            </p>
            <div className="text-light-on-surface dark:text-dark-on-surface">
              <strong>{pickLang(languageMode, 'सात्विक आहार:', 'Sattvic Diet:')}</strong>{' '}
              {ritualsPlan.guide.sattvicDietHi}
            </div>
            <div className="italic text-light-secondary dark:text-dark-secondary">
              “{ritualsPlan.guide.mindsetSutraHi}”
            </div>
          </footer>
        </article>
      </section>

      {/* Row 2: Daily Panchang-Synced Rituals Timeline */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
              {ritualsPlan.guide.themeTitleHi}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(languageMode, 'आज की दैनिक साधना व अनुष्ठान क्रम', 'Today’s Panchang-Aligned Rituals')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {ritualsPlan.guide.alignmentNoteHi}
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-light-tertiary dark:text-dark-tertiary">
            {completedToday.length} / 5 {pickLang(languageMode, 'आज पूर्ण', 'Done Today')}
          </span>
        </header>

        <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {ritualsPlan.rituals.map((ritual) => {
            const habitId = RITUAL_TO_HABIT[ritual.category];
            const isDone = completedToday.includes(habitId);
            const isExpanded = expandedRitualId === ritual.id;
            return (
              <div key={ritual.id} className="py-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleHabit(dateKey, habitId)}
                      aria-pressed={isDone}
                      aria-label={pickLang(languageMode, 'साधना पूर्ण चिह्नित करें', 'Toggle ritual completion')}
                      className={`mt-0.5 w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isDone
                          ? 'bg-light-tertiary dark:bg-dark-tertiary border-light-tertiary dark:border-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                          : 'border-light-outline dark:border-dark-outline bg-transparent'
                      }`}
                    >
                      {isDone && (
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">check</span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-medium text-light-secondary dark:text-dark-secondary">
                          {ritual.periodLabelHi}
                        </span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {formatTimeShortHi(ritual.startMinutes)} – {formatTimeShortHi(ritual.endMinutes)}
                        </span>
                        <span>·</span>
                        <span>{ritual.durationHi}</span>
                        <span>·</span>
                        <span>{ritual.basisLabelHi}</span>
                      </div>
                      <h3
                        className={`font-title text-base font-semibold mt-0.5 ${
                          isDone
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {ritual.titleHi}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-0.5">
                        {ritual.summaryHi}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedRitualId(isExpanded ? null : ritual.id)}
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isExpanded
                      ? pickLang(languageMode, 'विधि छिपाएँ', 'Hide Steps')
                      : pickLang(languageMode, 'सरल विधि देखें', 'View Steps')}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pl-8 pt-2 flex flex-col gap-2 text-xs">
                    <ol className="list-decimal list-inside flex flex-col gap-1 text-light-on-surface dark:text-dark-on-surface">
                      {ritual.stepsHi.map((step, sIdx) => (
                        <li key={sIdx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                    <p className="text-light-tertiary dark:text-dark-tertiary leading-relaxed">
                      <strong>{pickLang(languageMode, 'आध्यात्मिक महत्व:', 'Significance:')}</strong>{' '}
                      {ritual.spiritualSignificanceHi}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
