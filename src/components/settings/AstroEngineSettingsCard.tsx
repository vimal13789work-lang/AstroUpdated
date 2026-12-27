import React from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { AyanamsaSystem } from '../../lib/jyotishCore';

const AYANAMSA_OPTIONS: {
  id: AyanamsaSystem;
  labelHi: string;
  labelEn: string;
  hintHi: string;
  hintEn: string;
}[] = [
  {
    id: 'lahiri',
    labelHi: 'लाहिड़ी (चित्रापक्ष - आधिकारिक)',
    labelEn: 'Lahiri (Chitrapaksha - Official)',
    hintHi: 'भारत सरकार व दृक पंचांग मानक',
    hintEn: 'Gov. of India & Drik Panchang standard',
  },
  {
    id: 'true_citra',
    labelHi: 'ट्रू चित्रा (स्पिका १८०°००′)',
    labelEn: 'True Citra (Spica 180°00′)',
    hintHi: 'चित्रा तारा आधारित शुद्ध अयनांश',
    hintEn: 'Fixed Spica 180° sidereal anchor',
  },
  {
    id: 'pushya_paksha',
    labelHi: 'पुष्य पक्ष (नृसिंह राव मानक)',
    labelEn: 'Pushya Paksha (Delta Cancri 106°)',
    hintHi: 'पुष्य तारा १०६°००′ आधारित पारंपरिक पक्ष',
    hintEn: 'Pushya Nakshatra anchored sidereal mode',
  },
  {
    id: 'kp',
    labelHi: 'कृष्णमूर्ति (KP न्यू)',
    labelEn: 'KP (Krishnamurti)',
    hintHi: 'के.पी. सब-लॉर्ड व होररी पद्घति',
    hintEn: 'KP Sub-Lord & Horary system',
  },
  {
    id: 'raman',
    labelHi: 'बी.वी. रमन',
    labelEn: 'B.V. Raman',
    hintHi: 'रमन पारंपरिक कुंडली गणना',
    hintEn: 'Traditional Raman horoscopy',
  },
  {
    id: 'fagan_bradley',
    labelHi: 'फेगन-ब्रैडली',
    labelEn: 'Fagan-Bradley',
    hintHi: 'पाश्चात्य सायन-निरयण मानक',
    hintEn: 'Western Sidereal standard',
  },
  {
    id: 'custom',
    labelHi: 'कस्टम अयनांश ऑफ़सेट (± डिग्री)',
    labelEn: 'Custom Offset (± degrees)',
    hintHi: 'लाहिड़ी आधार में कस्टम अंश जोड़ें/घटाएँ',
    hintEn: 'Shift Lahiri baseline by custom arc',
  },
];

interface AstroEngineSettingsCardProps {
  languageMode: AppLanguageMode;
}

export const AstroEngineSettingsCard: React.FC<AstroEngineSettingsCardProps> = ({
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const {
    ayanamsaSystem,
    setAyanamsaSystem,
    customAyanamsaOffsetDeg,
    setCustomAyanamsaOffsetDeg,
    lunarNodeMode,
    setLunarNodeMode,
    jaiminiSchool,
    setJaiminiSchool,
    topocentricMoonEnabled,
    setTopocentricMoonEnabled,
    panchangRuleset,
    updatePanchangRuleset,
  } = useAppSettings();

  return (
    <article
      id="astro-engine-settings"
      className="lg:col-span-12 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-5"
    >
      {/* Card Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'How it is calculated' : 'गणना कैसे हो'}
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-3xl leading-relaxed">
            {isEn
              ? 'Every planet position is worked out on your device, offline, with one engine: astronomy-engine (VSOP87, MIT licence).'
              : 'हर ग्रह की जगह आपके फ़ोन पर ही, बिना इंटरनेट, एक ही इंजन से निकलती है: astronomy-engine (VSOP87, MIT लाइसेंस)।'}
          </p>
        </div>
      </div>

      {/* Astronomical Precision, Ayanamsa, Parallax & Regional Panchang Ruleset */}
      <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Ayanamsa, Custom Offset, Node Mode & Topocentric Moon */}
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Ayanamsa, Rahu-Ketu & Lunar Parallax'
                  : 'अयनांश, राहु-केतु एवं चन्द्र लम्बन (Parallax)'}
              </h3>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn
                  ? 'Applies across Kundali, Dasha, Panchang, KP, and 3D Observatory workers.'
                  : 'कुंडली, दशा, पंचांग, के.पी. तथा ३D वेधशाला वर्कर में तुरंत लागू होता है।'}
              </p>
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Sidereal Ayanamsa System' : 'निरयण अयनांश पद्धति'}
            </span>
            <select
              value={ayanamsaSystem}
              onChange={(e) => setAyanamsaSystem(e.target.value as AyanamsaSystem)}
              className="min-h-[44px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface"
            >
              {AYANAMSA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isEn ? `${opt.labelEn} — ${opt.hintEn}` : `${opt.labelHi} — ${opt.hintHi}`}
                </option>
              ))}
            </select>
          </label>

          {ayanamsaSystem === 'custom' && (
            <div className="p-3 rounded-lg border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Custom Offset from Lahiri (deg)' : 'लाहिड़ी से कस्टम अंतर (अंश / °)'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                  {customAyanamsaOffsetDeg >= 0 ? '+' : ''}
                  {customAyanamsaOffsetDeg.toFixed(3)}° (
                  {Math.round(customAyanamsaOffsetDeg * 60)}′)
                </span>
              </div>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.01}
                value={customAyanamsaOffsetDeg}
                aria-label={isEn ? 'Custom ayanamsa offset degrees' : 'कस्टम अयनांश ऑफ़सेट'}
                onChange={(e) => setCustomAyanamsaOffsetDeg(Number(e.target.value))}
                className="w-full accent-[#6E091C] min-h-[32px]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLunarNodeMode('mean')}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                lunarNodeMode === 'mean'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'Mean Node (Rahu)' : 'माध्य राहु-केतु (Mean)'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Traditional Parashari' : 'पारंपरिक पाराशरी मानक'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setLunarNodeMode('true')}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                lunarNodeMode === 'true'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'True Node (Osculating)' : 'स्पष्ट राहु-केतु (True)'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Instantaneous lunar orbit' : 'तात्कालिक कक्षीय स्थिति'}
              </div>
            </button>
          </div>

          <div className="flex flex-col gap-1.5" role="group" aria-label={isEn ? 'Jaimini Chara Dasha method' : 'जैमिनी चर दशा की पद्धति'}>
            <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Jaimini Chara Dasha method' : 'जैमिनी चर दशा की पद्धति'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {([
                ['kn-rao', 'के. एन. राव', 'K.N. Rao', 'गिनती जैसी है वैसी', 'Plain count of years'],
                ['uchcha-neecha', 'पाराशर और जैमिनि', 'Parashara and Jaimini', 'उच्च स्वामी +1, नीच -1 वर्ष', 'Exalted lord +1, debilitated -1'],
              ] as const).map(([id, hi, en, noteHi, noteEn]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={jaiminiSchool === id}
                  onClick={() => setJaiminiSchool(id)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                    jaiminiSchool === id
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                      : 'border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <div>{isEn ? en : hi}</div>
                  <div className="text-[11px] opacity-75">{isEn ? noteEn : noteHi}</div>
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low cursor-pointer min-h-[44px]">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Topocentric Lunar Parallax Correction' : 'भूपृष्ठीय चन्द्र लम्बन (Topocentric Moon)'}
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Applies local observer parallax (~0.95°) for sensitive Tithi/Nakshatra cusps.'
                  : 'संवेदनशील तिथि/नक्षत्र संधि पर स्थानीय अक्षांश-देशांतर के अनुसार चन्द्र सुधार।'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={topocentricMoonEnabled}
              onChange={(e) => setTopocentricMoonEnabled(e.target.checked)}
              aria-label={isEn ? 'Enable topocentric lunar correction' : 'टॉपॉसेंट्रिक चन्द्र सुधार'}
              className="w-4 h-4 accent-[#6E091C] shrink-0"
            />
          </label>
        </div>

        {/* Regional Panchang Ruleset (Sampradaya, Month System & Elevation) */}
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Regional Panchang Ruleset & Elevation'
                : 'क्षेत्रीय पंचांग परंपरा एवं ऊँचाई समायोजन'}
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {isEn
                ? 'Select Purnimanta vs. Amanta month naming, Ekadashi Vrat school, and city altitude.'
                : 'पूर्णिमांत/अमांत मास परंपरा, स्मार्त/वैष्णव एकादशी पारणा और पर्वतीय ऊँचाई चुनें।'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updatePanchangRuleset({ monthSystem: 'purnimanta' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                panchangRuleset.monthSystem === 'purnimanta'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'Purnimanta (North India)' : 'पूर्णिमांत (उत्तर भारत)'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Month ends on Purnima' : 'पूर्णिमा पर मास समाप्ति'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => updatePanchangRuleset({ monthSystem: 'amanta' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                panchangRuleset.monthSystem === 'amanta'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'Amanta (South / West)' : 'अमांत (दक्षिण / महाराष्ट्र / गुजरात)'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Month ends on Amavasya' : 'अमावस्या पर मास समाप्ति'}
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updatePanchangRuleset({ ekadashiSchool: 'smarta' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                panchangRuleset.ekadashiSchool === 'smarta'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'Smarta Ekadashi' : 'स्मार्त एकादशी नियम'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Sunrise Dashami rules' : 'सामान्य गृहस्थ पंचांग'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => updatePanchangRuleset({ ekadashiSchool: 'vaishnava' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                panchangRuleset.ekadashiSchool === 'vaishnava'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div>{isEn ? 'Vaishnava / ISKCON' : 'वैष्णव / गौड़ीय एकादशी'}</div>
              <div className="text-[11px] opacity-75">
                {isEn ? 'Arunodaya Dashami Viddha shift' : 'अरुणोदय दशमी वेध त्याग'}
              </div>
            </button>
          </div>

          <div className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Observer Elevation (Mountain Horizon Dip)' : 'स्थान की ऊँचाई (पर्वतीय सूर्योदय समायोजन)'}
              </span>
              <span className="font-mono font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                {panchangRuleset.elevationMeters} m
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={4000}
              step={50}
              value={panchangRuleset.elevationMeters}
              aria-label={isEn ? 'Observer elevation in meters' : 'स्थान की ऊँचाई मीटर में'}
              onChange={(e) =>
                updatePanchangRuleset({ elevationMeters: Number(e.target.value) })
              }
              className="w-full accent-[#6E091C] min-h-[32px]"
            />
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? '0 m = Sea level plains · 1500–2500 m = Shimla / Nainital / Gangtok (~2–4 min earlier sunrise).'
                : '0 m = मैदानी शहर · 1500–2500 m = शिमला / नैनीताल / गंगटोक (सूर्योदय 2–4 मिनट पूर्व)।'}
            </div>
          </div>
        </div>
      </div>

    </article>
  );
};
