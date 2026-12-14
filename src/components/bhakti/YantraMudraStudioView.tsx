import React, { useEffect, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import {
  HASTA_MUDRAS,
  HastaMudraSpec,
  SACRED_YANTRAS,
  YantraId,
  YantraPlateFinish,
} from '../../lib/yantraMudraData';
import type { PlanetKey } from '../../lib/vedicKundali';
import { getSharedAudioContext } from '../../lib/uxEnhancements';

interface YantraMudraStudioViewProps {
  languageMode: AppLanguageMode;
}

type BreathPhase = 'inhale' | 'hold' | 'exhale';

function getPlateStyles(finish: YantraPlateFinish): {
  bgClass: string;
  strokeMain: string;
  strokeSoft: string;
  binduFill: string;
  labelColor: string;
} {
  if (finish === 'gold') {
    return {
      bgClass: 'bg-amber-950/90 dark:bg-amber-950/95',
      strokeMain: '#FBBF24',
      strokeSoft: 'rgba(251, 191, 36, 0.45)',
      binduFill: '#FEF08A',
      labelColor: '#FDE68A',
    };
  }
  if (finish === 'bhojpatra') {
    return {
      bgClass: 'bg-stone-100 dark:bg-stone-900',
      strokeMain: '#9A3412',
      strokeSoft: 'rgba(154, 52, 18, 0.42)',
      binduFill: '#DC2626',
      labelColor: '#7C2D12',
    };
  }
  return {
    bgClass: 'bg-orange-950/90 dark:bg-stone-950',
    strokeMain: '#FB923C',
    strokeSoft: 'rgba(251, 146, 60, 0.45)',
    binduFill: '#FDBA74',
    labelColor: '#FED7AA',
  };
}

function playSoftStudioBell(): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(432, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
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
    osc.start();
    osc.stop(ctx.currentTime + 1.45);
  } catch {
    // ignore audio fallback error
  }
}

const MudraHandDiagram: React.FC<{
  posture: HastaMudraSpec['fingerPosture'];
}> = ({ posture }) => {
  const fingerTip = (
    x: number,
    yTop: number,
    state: 'touch-thumb' | 'open' | 'folded'
  ) => {
    if (state === 'touch-thumb') {
      return (
        <g>
          <path
            d={`M ${x} 112 Q ${x - 8} 82 54 88`}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="54" cy="88" r="4.5" className="fill-amber-500" />
        </g>
      );
    }
    if (state === 'folded') {
      return (
        <path
          d={`M ${x} 112 Q ${x} 95 ${x - 2} 108`}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.7"
        />
      );
    }
    return (
      <line
        x1={x}
        y1="112"
        x2={x}
        y2={yTop}
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    );
  };

  return (
    <svg
      viewBox="0 0 140 165"
      className="w-24 h-28 text-light-primary dark:text-dark-primary shrink-0"
      aria-hidden="true"
    >
      {/* Palm */}
      <rect
        x="48"
        y="108"
        width="54"
        height="42"
        rx="16"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      {/* Thumb curving toward center */}
      <path
        d="M 48 128 Q 34 102 54 88"
        fill="none"
        stroke="currentColor"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      {/* Index, Middle, Ring, Pinky */}
      {fingerTip(58, 42, posture.index)}
      {fingerTip(72, 34, posture.middle)}
      {fingerTip(86, 40, posture.ring)}
      {fingerTip(99, 54, posture.pinky)}
    </svg>
  );
};

export const YantraMudraStudioView: React.FC<YantraMudraStudioViewProps> = ({
  languageMode,
}) => {
  const { dasha } = useUserProfile();
  const isEn = languageMode === 'en';

  const activeMahaKey = dasha.activeMahadasha?.planet.key as PlanetKey | undefined;
  const activeMahaHi = dasha.activeMahadasha?.planet.nameHi ?? 'सूर्य';

  const [selectedYantraId, setSelectedYantraId] = useState<YantraId>('shree');
  const [plateFinish, setPlateFinish] = useState<YantraPlateFinish>('copper');
  const [selectedMudraId, setSelectedMudraId] = useState<HastaMudraSpec['id']>('gyan');

  // Breath-paced illumination & Trataka Timer
  const [sessionMinutes, setSessionMinutes] = useState<number>(3);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(180);
  const [isMeditating, setIsMeditating] = useState<boolean>(false);
  const [breathTick, setBreathTick] = useState<number>(0); // 0..13 cycle (4s inhale, 4s hold, 6s exhale)

  useEffect(() => {
    setSecondsRemaining(sessionMinutes * 60);
    setIsMeditating(false);
  }, [sessionMinutes]);

  useEffect(() => {
    if (!isMeditating) return;
    const id = window.setInterval(() => {
      setBreathTick((t) => (t + 1) % 14);
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsMeditating(false);
          playSoftStudioBell();
          return sessionMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isMeditating, sessionMinutes]);

  const breathPhase: BreathPhase =
    breathTick < 4 ? 'inhale' : breathTick < 8 ? 'hold' : 'exhale';
  const breathScale =
    !isMeditating
      ? 1.0
      : breathPhase === 'inhale'
        ? 0.96 + (breathTick / 4) * 0.08
        : breathPhase === 'hold'
          ? 1.04
          : 1.04 - ((breathTick - 8) / 6) * 0.08;

  const activeYantra =
    SACRED_YANTRAS.find((y) => y.id === selectedYantraId) ?? SACRED_YANTRAS[0];
  const activeMudra =
    HASTA_MUDRAS.find((m) => m.id === selectedMudraId) ?? HASTA_MUDRAS[0];
  const plate = getPlateStyles(plateFinish);

  const mm = String(Math.floor(secondsRemaining / 60)).padStart(2, '0');
  const ss = String(secondsRemaining % 60).padStart(2, '0');

  const breathLabel = !isMeditating
    ? pickLang(languageMode, 'त्रिकाल ध्यान हेतु प्रारंभ दबाएँ', 'Press Start for breath-paced Trataka')
    : breathPhase === 'inhale'
      ? pickLang(languageMode, 'पूरक · धीरे श्वास लें (४ से.)', 'Inhale slowly (4s)')
      : breathPhase === 'hold'
        ? pickLang(languageMode, 'कुंभक · बिंदु पर स्थिर रहें (४ से.)', 'Hold gaze on Bindu (4s)')
        : pickLang(languageMode, 'रेचक · शांत निःश्वास छोड़ें (६ से.)', 'Exhale smoothly (6s)');

  return (
    <div className="flex flex-col gap-6">
      {/* Studio Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-mono tabular-nums text-light-secondary dark:text-dark-secondary">
            {pickLang(
              languageMode,
              `वैदिक ज्यामिति व मुद्रा साधना · सक्रिय महादशा: ${activeMahaHi}`,
              `Sacred Geometry & Hasta Mudras · Active Mahadasha: ${activeMahaKey?.toUpperCase() || 'ACTIVE'}`
            )}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
            {pickLang(
              languageMode,
              'श्री यन्त्र, नवग्रह यन्त्र व हस्त मुद्रा ध्यान कक्ष',
              'Sacred Yantra & Guided Hasta Mudra Studio'
            )}
          </h1>
        </div>

        {/* Plate Finish Selector */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container max-w-full overflow-x-auto no-scrollbar self-start md:self-auto shrink-0 overscroll-x-contain">
          {(
            [
              { id: 'copper', hi: 'ताम्र पत्र', en: 'Copper' },
              { id: 'gold', hi: 'स्वर्ण पट्ट', en: 'Gold' },
              { id: 'bhojpatra', hi: 'भोजपत्र', en: 'Bhojpatra' },
            ] as const
          ).map((f) => {
            const active = plateFinish === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setPlateFinish(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? f.en : f.hi}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main 12-Col Studio Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Sacred Yantra Selector + Precision SVG Canvas (7 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          {/* Yantra Tabs */}
          <div className="flex flex-wrap gap-2">
            {SACRED_YANTRAS.map((y) => {
              const active = y.id === selectedYantraId;
              const isDashaMatch = activeMahaKey && y.rulingPlanet === activeMahaKey;
              return (
                <button
                  key={y.id}
                  type="button"
                  onClick={() => setSelectedYantraId(y.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {isEn ? y.nameEn : y.nameHi}
                  {isDashaMatch ? ' ★' : ''}
                </button>
              );
            })}
          </div>

          {/* Sacred Geometry SVG Viewport */}
          <div
            className={`rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant p-4 sm:p-6 flex flex-col items-center justify-center gap-4 transition-colors ${plate.bgClass}`}
          >
            <div className="w-full flex items-center justify-between text-xs font-mono tabular-nums" style={{ color: plate.labelColor }}>
              <span>{isEn ? activeYantra.deityEn : activeYantra.deityHi}</span>
              <span className="tabular-nums">{mm}:{ss}</span>
            </div>

            <div
              className="w-full max-w-[360px] aspect-square flex items-center justify-center transition-transform duration-1000 ease-out motion-reduce:transition-none"
              style={{ transform: `scale(${breathScale})` }}
            >
              {activeYantra.id === 'navagraha' && activeYantra.gridNumbers ? (
                /* 3x3 Navagraha Magic Square Yantra */
                <div className="w-full h-full p-4 flex items-center justify-center">
                  <div
                    className="grid grid-cols-3 gap-2 w-full h-full border-2 p-3 rounded-lg"
                    style={{ borderColor: plate.strokeMain }}
                  >
                    {activeYantra.gridNumbers.map((cell) => {
                      const isDashaPlanet = activeMahaKey === cell.key;
                      return (
                        <div
                          key={cell.num}
                          className="rounded-md border flex flex-col items-center justify-center p-2 transition-all motion-reduce:transition-none"
                          style={{
                            borderColor: isDashaPlanet ? plate.binduFill : plate.strokeSoft,
                            backgroundColor: isDashaPlanet ? 'rgba(251, 191, 36, 0.14)' : 'transparent',
                            color: plate.strokeMain,
                          }}
                        >
                          <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums">
                            {cell.num}
                          </span>
                          <span className="text-[11px] font-medium mt-0.5" style={{ color: plate.labelColor }}>
                            {isEn ? cell.planetEn : cell.planetHi}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Concentric Geometric Yantra SVG */
                <svg
                  viewBox="0 0 400 400"
                  className="w-full h-full"
                  aria-label={isEn ? activeYantra.nameEn : activeYantra.nameHi}
                >
                  {/* Outer Bhupura 4-Gate Square */}
                  <rect x="24" y="24" width="352" height="352" fill="none" stroke={plate.strokeMain} strokeWidth="2.2" />
                  <rect x="34" y="34" width="332" height="332" fill="none" stroke={plate.strokeSoft} strokeWidth="1.2" />
                  {/* 4 Cardinal Gates */}
                  <rect x="175" y="14" width="50" height="10" fill="none" stroke={plate.strokeMain} strokeWidth="1.8" />
                  <rect x="175" y="376" width="50" height="10" fill="none" stroke={plate.strokeMain} strokeWidth="1.8" />
                  <rect x="14" y="175" width="10" height="50" fill="none" stroke={plate.strokeMain} strokeWidth="1.8" />
                  <rect x="376" y="175" width="10" height="50" fill="none" stroke={plate.strokeMain} strokeWidth="1.8" />

                  {/* Concentric Rings */}
                  <circle cx="200" cy="200" r="148" fill="none" stroke={plate.strokeMain} strokeWidth="1.5" />
                  <circle cx="200" cy="200" r="122" fill="none" stroke={plate.strokeSoft} strokeWidth="1.2" />
                  <circle cx="200" cy="200" r="96" fill="none" stroke={plate.strokeMain} strokeWidth="1.4" />

                  {/* 16-Petal Padma */}
                  {Array.from({ length: activeYantra.id === 'surya' ? 12 : 16 }).map((_, i, arr) => {
                    const angle = (i * 360) / arr.length;
                    return (
                      <g key={`p16-${i}`} transform={`rotate(${angle} 200 200)`}>
                        <path
                          d="M 188 78 Q 200 52 212 78"
                          fill="none"
                          stroke={plate.strokeSoft}
                          strokeWidth="1.3"
                        />
                      </g>
                    );
                  })}

                  {/* 8-Petal Inner Padma */}
                  {Array.from({ length: 8 }).map((_, i) => (
                    <g key={`p8-${i}`} transform={`rotate(${i * 45} 200 200)`}>
                      <path
                        d="M 186 104 Q 200 84 214 104"
                        fill="none"
                        stroke={plate.strokeMain}
                        strokeWidth="1.4"
                      />
                    </g>
                  ))}

                  {/* Inner Interlocking Geometry based on Yantra type */}
                  {activeYantra.id === 'shree' && (
                    <g fill="none" stroke={plate.strokeMain} strokeWidth="1.6">
                      {/* 4 Upward Shiva Triangles */}
                      <polygon points="200,108 122,256 278,256" />
                      <polygon points="200,126 138,242 262,242" stroke={plate.strokeSoft} />
                      <polygon points="200,146 156,228 244,228" />
                      <polygon points="200,168 175,216 225,216" stroke={plate.strokeSoft} />
                      {/* 5 Downward Shakti Triangles */}
                      <polygon points="200,292 122,144 278,144" />
                      <polygon points="200,274 138,158 262,158" stroke={plate.strokeSoft} />
                      <polygon points="200,252 154,172 246,172" />
                      <polygon points="200,232 172,184 228,184" stroke={plate.strokeSoft} />
                      <polygon points="200,214 185,192 215,192" />
                    </g>
                  )}

                  {(activeYantra.id === 'surya' || activeYantra.id === 'shani') && (
                    <g fill="none" stroke={plate.strokeMain} strokeWidth="1.8">
                      <polygon points="200,118 272,244 128,244" />
                      <polygon points="200,282 128,156 272,156" />
                      <circle cx="200" cy="200" r="42" stroke={plate.strokeSoft} />
                    </g>
                  )}

                  {activeYantra.id === 'guru' && (
                    <g fill="none" stroke={plate.strokeMain} strokeWidth="1.8">
                      <polygon points="200,116 276,252 124,252" />
                      <rect x="155" y="155" width="90" height="90" stroke={plate.strokeSoft} transform="rotate(45 200 200)" />
                    </g>
                  )}

                  {/* Central Bindu */}
                  <circle cx="200" cy="200" r="6" fill={plate.binduFill} />
                  <circle cx="200" cy="200" r="14" fill="none" stroke={plate.strokeSoft} strokeWidth="1" />
                </svg>
              )}
            </div>

            {/* Breath Pacer & Trataka Timer Controls */}
            <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15">
              <div className="text-xs font-medium" style={{ color: plate.labelColor }}>
                {breathLabel}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {[1, 3, 5, 11].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setSessionMinutes(mins)}
                    className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums transition-colors ${
                      sessionMinutes === mins
                        ? 'bg-amber-500 text-stone-950 font-bold'
                        : 'bg-white/10 text-white/80 hover:bg-white/20'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    if (!isMeditating) playSoftStudioBell();
                    setIsMeditating((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold whitespace-nowrap transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isMeditating ? 'pause' : 'play_arrow'}
                  </span>
                  <span>
                    {isMeditating
                      ? isEn
                        ? 'Pause'
                        : 'रोकें'
                      : isEn
                        ? 'Start Trataka'
                        : 'त्राटक आरंभ'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Yantra Mantra & Benefit Card */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-2">
            <div className="text-xs font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? activeYantra.mantraEn : activeYantra.mantraHi}
            </div>
            <p className="text-xs text-light-on-surface dark:text-dark-on-surface">
              {isEn ? activeYantra.benefitEn : activeYantra.benefitHi}
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? activeYantra.tratakaGuideEn : activeYantra.tratakaGuideHi}
            </p>
          </article>
        </section>

        {/* Right: Guided Hasta Mudra Studio (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(
                languageMode,
                'हस्त मुद्रा विज्ञान (ग्रह संतुलन)',
                'Hasta Mudra Practice Guide'
              )}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Pair your Yantra meditation with a Vedic hand seal aligned to your active Mahadasha.'
                : 'यन्त्र ध्यान के साथ अपनी वर्तमान दशा व ग्रह के अनुरूप हस्त मुद्रा धारण करें।'}
            </p>
          </div>

          {/* Mudra Picker Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
            {HASTA_MUDRAS.map((m) => {
              const active = m.id === selectedMudraId;
              const matchesDasha =
                activeMahaKey && m.balancingPlanets.includes(activeMahaKey);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMudraId(m.id)}
                  className={`text-left rounded-xl border p-3 flex flex-col gap-1 transition-colors ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span className="font-headline text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? m.nameEn.split(' (')[0] : m.nameHi}
                    {matchesDasha ? ' ★' : ''}
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? m.planetNamesEn : m.planetNamesHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Mudra Detail + Geometric Hand Posture */}
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-2">
                <MudraHandDiagram posture={activeMudra.fingerPosture} />
              </div>
              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <span className="text-[11px] font-medium text-light-secondary dark:text-dark-secondary">
                  {isEn ? activeMudra.elementEn : activeMudra.elementHi} ·{' '}
                  {isEn ? activeMudra.durationEn : activeMudra.durationHi}
                </span>
                <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? activeMudra.nameEn : activeMudra.nameHi}
                </h3>
                <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                  {isEn ? 'Balances: ' : 'संतुलित ग्रह: '}
                  {isEn ? activeMudra.planetNamesEn : activeMudra.planetNamesHi}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs">
              <div>
                <strong className="text-light-on-surface dark:text-dark-on-surface block mb-0.5">
                  {isEn ? 'How to form:' : 'मुद्रा विधि:'}
                </strong>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? activeMudra.postureEn : activeMudra.postureHi}
                </p>
              </div>
              <div>
                <strong className="text-light-on-surface dark:text-dark-on-surface block mb-0.5">
                  {isEn ? 'Pranic & Jyotish Benefit:' : 'प्राणिक व ज्योतिषीय लाभ:'}
                </strong>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? activeMudra.benefitEn : activeMudra.benefitHi}
                </p>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
};
