import { Why } from '../common/Why';
import { toneWord } from '../../lib/bookReport';
import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import {
  ANK_PLANET_TABLE,
  NUMBER_MATCH_WORD,
  calculateDetailedNameAnalysis,
  calculateGanitiyaNumerology,
  calculateLoShuGrid,
  calculatePersonalCycle,
  checkVibrationCompatibility,
} from '../../lib/bhavishyaVidyaEngine';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { SmallResultPill } from '../common/SmallResultPill';

interface NumerologyCalculatorProps {
  panchang?: unknown;
  selectedDate: Date;
  nowMinutes?: number;
  languageMode: AppLanguageMode;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
  /** अनवेरिफ़ाइड पॉपअप: सिर्फ़ लो-शू, निजी साल, मोबाइल और गाड़ी */
  extraOnly?: boolean;
}

type NumerologySectionTab = 'core' | 'letters' | 'loshu' | 'cycle' | 'vibration';

export const NumerologyCalculatorWorkspaceView: React.FC<NumerologyCalculatorProps> = ({
  selectedDate,
  languageMode,
  onJumpToKundaliSubView,
  extraOnly = false,
}) => {
  const hideExtra = !extraOnly && isHidden('number-extra');
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { kundali, profile } = useUserProfile();

  // Active section inside the Numerology Calculator
  const [activeSection, setActiveSection] = useState<NumerologySectionTab>(extraOnly ? 'loshu' : 'core');

  // Input states (initialized to logged-in user's profile and auto-synced)
  const [calcDob, setCalcDob] = useState<string>(() => kundali.birthDateStr);
  const [calcName, setCalcName] = useState<string>(() => profile.name);
  const [calcSystem, setCalcSystem] = useState<'chaldean' | 'pythagorean'>('chaldean');

  // Interactive Name Tuning Sandbox state
  const [tuningName, setTuningName] = useState<string>('');

  // Vibration quick checker state
  const [vibrationInput, setVibrationInput] = useState<string>(hideExtra ? '402' : '9876543210');
  const [vibrationCategory, setVibrationCategory] = useState<'phone' | 'vehicle' | 'house'>(hideExtra ? 'house' : 'phone');

  // Re-sync with active user profile whenever it changes
  useEffect(() => {
    setCalcDob(kundali.birthDateStr);
    setCalcName(profile.name);
  }, [kundali.birthDateStr, profile.name]);

  const effectiveDob = calcDob.trim() || kundali.birthDateStr;
  const effectiveName = calcName.trim() || profile.name.trim() || (isEn ? 'Vedic Seeker' : 'साधक');

  // Primary Numerology Report
  const numerologyReport = useMemo(
    () => calculateGanitiyaNumerology(effectiveDob, effectiveName, selectedDate.getFullYear()),
    [effectiveDob, effectiveName, selectedDate]
  );

  // Detailed Letter Analysis for Primary Name
  const detailedName = useMemo(
    () =>
      calculateDetailedNameAnalysis(
        effectiveName,
        calcSystem,
        numerologyReport.mulank,
        numerologyReport.bhagyank
      ),
    [effectiveName, calcSystem, numerologyReport.mulank, numerologyReport.bhagyank]
  );

  // Name Tuning Analysis (if user enters alternative spelling)
  const tunedAnalysis = useMemo(() => {
    if (!tuningName.trim()) return null;
    return calculateDetailedNameAnalysis(
      tuningName.trim(),
      calcSystem,
      numerologyReport.mulank,
      numerologyReport.bhagyank
    );
  }, [tuningName, calcSystem, numerologyReport.mulank, numerologyReport.bhagyank]);

  // Lo Shu 3x3 Grid
  const loShuResult = useMemo(() => calculateLoShuGrid(effectiveDob), [effectiveDob]);

  // 9-Year Personal Cycle
  const personalCycle = useMemo(
    () => calculatePersonalCycle(effectiveDob, selectedDate),
    [effectiveDob, selectedDate]
  );

  // Quick Vibration Check
  const vibrationResult = useMemo(
    () =>
      checkVibrationCompatibility(
        vibrationInput,
        numerologyReport.mulank,
        numerologyReport.bhagyank
      ),
    [vibrationInput, numerologyReport.mulank, numerologyReport.bhagyank]
  );

  const isCustomized =
    calcDob !== kundali.birthDateStr || (profile.name && calcName !== profile.name);

  return (
    <div className="flex flex-col gap-5">
      {/* Interactive Numerology Calculator Masthead */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{isEn ? 'Indian & Global Ank Shastra' : 'भारतीय व वैदिक अंक शास्त्र'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-light-primary dark:text-dark-primary">
                {isEn ? `Seeker: ${effectiveName}` : `साधक: ${effectiveName}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {effectiveDob}
              </span>
            </div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Interactive Numerology Calculator (DOB & Name Numbers)'
                : 'इंटरैक्टिव अंक विद्या कैलकुलेटर (जन्म तिथि व नामांक फलादेश)'}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Explore your Driver (Mulank), Destiny (Bhagyank), Expression (Name Number), Soul Urge, Personality and house number, with live letter tuning.'
                : 'मूलांक, भाग्यांक, नामांक, आत्म अंक, व्यक्तित्व अंक, घर का नंबर और अक्षरवार नाम संशोधन, आपकी जन्म तिथि और नाम से।'}
            </p>
          </div>

          {isCustomized && (
            <button
              type="button"
              onClick={() => {
                setCalcDob(kundali.birthDateStr);
                setCalcName(profile.name);
              }}
              className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
            >
              {isEn ? '↺ Reset to My Kundali' : '↺ मेरी कुंडली पर लौटें'}
            </button>
          )}
        </div>

        {/* Live Interactive Inputs Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40">
          <label className="lg:col-span-4 flex flex-col gap-1 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center justify-between">
              <span>{isEn ? 'Date of Birth (DOB)' : 'जन्म तिथि (DOB)'}</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Mulank + Bhagyank' : 'मूलांक + भाग्यांक'}
              </span>
            </span>
            <input aria-label="Select date"
              type="date"
              value={calcDob}
              onChange={(e) => setCalcDob(e.target.value)}
              className="h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums text-xs"
            />
          </label>

          <label className="lg:col-span-5 flex flex-col gap-1 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center justify-between">
              <span>{isEn ? 'Full Name (English or Hindi)' : 'पूरा नाम (अंग्रेजी या हिंदी)'}</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Expression Number' : 'नामांक गणना'}
              </span>
            </span>
            <input aria-label="Enter name"
              type="text"
              value={calcName}
              onChange={(e) => setCalcName(e.target.value)}
              placeholder={isEn ? 'Enter your name...' : 'अपना नाम लिखें...'}
              className="h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-xs"
            />
          </label>

          <div className="lg:col-span-3 flex flex-col gap-1 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Calculation System' : 'अंक प्रणाली'}
            </span>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface h-10">
              <button
                type="button"
                onClick={() => setCalcSystem('chaldean')}
                className={`rounded text-xs font-semibold transition-colors ${
                  calcSystem === 'chaldean'
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'Chaldean' : 'चैल्डियन'}
              </button>
              <button
                type="button"
                onClick={() => setCalcSystem('pythagorean')}
                className={`rounded text-xs font-semibold transition-colors ${
                  calcSystem === 'pythagorean'
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'Pythagorean' : 'पाइथागोरियन'}
              </button>
            </div>
          </div>
        </div>

        {/* 5 Inner Feature Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
          {[
            { id: 'core', hi: '१. मूलांक, भाग्यांक व नामांक', en: '1. Core Numbers', icon: 'pin' },
            { id: 'letters', hi: '२. अक्षरवार नाम संशोधन', en: '2. Name Letter Tuning', icon: 'spellcheck' },
            { id: 'loshu', hi: '३. ३×३ लो-शू ग्रिड व उपाय', en: '3. 3×3 Lo Shu Grid', icon: 'grid_on' },
            { id: 'cycle', hi: '४. व्यक्तिगत वर्ष व महाचक्र', en: '4. Personal Cycles', icon: 'event_repeat' },
            hideExtra
              ? { id: 'vibration', hi: '३. घर का नंबर', en: '3. House Number', icon: 'home' }
              : { id: 'vibration', hi: '५. मोबाइल व वाहन परीक्षक', en: '5. Phone & Vehicle', icon: 'phone_iphone' },
          ].filter((t) => (extraOnly ? t.id !== 'core' && t.id !== 'letters' : !hideExtra || (t.id !== 'loshu' && t.id !== 'cycle'))).map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id as NumerologySectionTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{isEn ? tab.en : tab.hi}</span>
              </button>
            );
          })}
        </div>

        {/* ====================================================================
         * SECTION 1: CORE DOB & NAME NUMBERS
         * ================================================================== */}
        {activeSection === 'core' && (
          <div className="flex flex-col gap-4">
            {/* 5 Core Number Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                {
                  labelHi: 'मूलांक (Driver)',
                  labelEn: 'Mulank (Driver)',
                  num: numerologyReport.mulank,
                  planetHi: numerologyReport.mulankProfile.planetHi,
                  planetEn: numerologyReport.mulankProfile.planetEn,
                  descHi: 'जन्म दिवस का अंक · आंतरिक स्वभाव',
                  descEn: 'Day of birth · Inner nature',
                },
                {
                  labelHi: 'भाग्यांक (Destiny)',
                  labelEn: 'Bhagyank (Destiny)',
                  num: numerologyReport.bhagyank,
                  planetHi: numerologyReport.bhagyankProfile.planetHi,
                  planetEn: numerologyReport.bhagyankProfile.planetEn,
                  descHi: 'संपूर्ण तिथि योग · जीवन का लक्ष्य',
                  descEn: 'Full DOB sum · Life path',
                },
                {
                  labelHi: `नामांक (${calcSystem === 'chaldean' ? 'चैल्डियन' : 'पाइथागो.'})`,
                  labelEn: `Name No. (${calcSystem === 'chaldean' ? 'Chaldean' : 'Pythagorean'})`,
                  num: detailedName.singleNumber,
                  compound: detailedName.totalCompound,
                  planetHi: ANK_PLANET_TABLE[detailedName.singleNumber].planetHi,
                  planetEn: ANK_PLANET_TABLE[detailedName.singleNumber].planetEn,
                  descHi: 'नाम की अभिव्यक्ति · सामाजिक ऊर्जा',
                  descEn: 'Expression number · Outer impact',
                },
                {
                  labelHi: 'हृदयांक (Soul Urge)',
                  labelEn: 'Soul Urge (Vowels)',
                  num: detailedName.soulUrgeNumber,
                  compound: detailedName.soulUrgeCompound,
                  planetHi: ANK_PLANET_TABLE[detailedName.soulUrgeNumber].planetHi,
                  planetEn: ANK_PLANET_TABLE[detailedName.soulUrgeNumber].planetEn,
                  descHi: 'स्वरों का योग · आंतरिक इच्छा',
                  descEn: 'Vowel sum · True desire',
                },
                {
                  labelHi: 'व्यक्तित्व अंक (Personality)',
                  labelEn: 'Personality (Consonants)',
                  num: detailedName.personalityNumber,
                  compound: detailedName.personalityCompound,
                  planetHi: ANK_PLANET_TABLE[detailedName.personalityNumber].planetHi,
                  planetEn: ANK_PLANET_TABLE[detailedName.personalityNumber].planetEn,
                  descHi: 'व्यंजनों का योग · प्रथम प्रभाव',
                  descEn: 'Consonant sum · Social impression',
                },
              ].map((card) => (
                <div
                  key={card.labelEn}
                  className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col justify-between gap-2 bg-light-surface-container-low/30 dark:bg-dark-surface-container/30"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                      {isEn ? card.labelEn : card.labelHi}
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="font-mono tabular-nums text-3xl font-bold text-light-primary dark:text-dark-primary">
                        {fmt(card.num)}
                      </span>
                      {card.compound !== undefined && card.compound !== card.num && (
                        <span className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          ({fmt(card.compound)})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-0.5">
                    <span className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? card.planetEn : card.planetHi}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                      {isEn ? card.descEn : card.descHi}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Harmony Status & Planetary Synergy Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Driver & Destiny Alignment' : 'मूलांक व भाग्यांक सामंजस्य'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                      {NUMBER_MATCH_WORD[numerologyReport.match.destiny][isEn ? 1 : 0]}
                    </span>
                  </div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? numerologyReport.verdict.lifeStoryEn : numerologyReport.verdict.lifeStoryHi}
                  </p>
                </div>
                <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {isEn ? 'Friendly: ' : 'मित्र अंक: '}
                    {numerologyReport.mulankProfile.friendlyNumbers.map(fmt).join(', ')}
                  </span>
                  <span className="text-rose-700 dark:text-rose-300">
                    {isEn ? 'Caution: ' : 'सावधानी अंक: '}
                    {numerologyReport.mulankProfile.cautionNumbers.map(fmt).join(', ') || (isEn ? 'none' : 'कोई नहीं')}
                  </span>
                </div>
              </div>

              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Name Number Resonance' : 'नामांक व जन्म अंक अनुकूलता'}
                    </span>
                    <SmallResultPill
                      percentage={0}
                      valueText={toneWord(detailedName.plain?.tone ?? 'mixed', isEn)}
                      tone={detailedName.plain?.tone === 'care' ? 'caution' : detailedName.plain?.tone ?? 'mixed'}
                      label={isEn ? 'Match with birth numbers' : 'जन्म के अंकों से मेल'}
                      contextTitleHi="नामांक व जन्म अंक अनुकूलता"
                      contextTitleEn="Name Expression & Natal Resonance"
                      showProgressBar={false}
                    />
                  </div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? detailedName.compoundDescEn : detailedName.compoundDescHi}
                  </p>
                </div>
                <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? detailedName.compoundTitleEn : detailedName.compoundTitleHi}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('letters')}
                    className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
                  >
                    {isEn ? 'Tune Spelling →' : 'नाम संशोधन करें →'}
                  </button>
                </div>
              </div>
            </div>

            {/* 1-9 Planet-Rashi-Nakshatra Master Reference Table */}
            <div className="overflow-x-auto pt-1 overscroll-x-contain">
              <table aria-label="Vedic Numerology matrix table" className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'No.' : 'अंक'}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Planet' : 'स्वामी ग्रह'}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Rashi' : 'राशि'}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Nakshatras' : 'संबद्ध नक्षत्र'}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Lucky Days' : 'शुभ वार'}</th>
                    {!isHidden('number-colors') && <th scope="col" className="py-2 font-semibold">{isEn ? 'Lucky Colors' : 'शुभ रंग'}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                  {Object.values(ANK_PLANET_TABLE).map((row) => {
                    const isMulank = row.num === numerologyReport.mulank;
                    const isBhagyank = row.num === numerologyReport.bhagyank;
                    const isName = row.num === detailedName.singleNumber;
                    const isHighlighted = isMulank || isBhagyank || isName;
                    return (
                      <tr
                        key={row.num}
                        className={
                          isHighlighted
                            ? 'bg-light-primary/8 dark:bg-dark-primary/12 font-medium'
                            : ''
                        }
                      >
                        <td className="py-2 pr-3 font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                          {fmt(row.num)}
                        </td>
                        <td className="py-2 pr-3 text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                          {isEn ? row.planetEn : row.planetHi}
                          {isMulank && (
                            <span className="ml-1.5 text-[10px] text-light-primary dark:text-dark-primary font-bold">
                              ({isEn ? 'Driver' : 'मूलांक'})
                            </span>
                          )}
                          {isBhagyank && (
                            <span className="ml-1 text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                              ({isEn ? 'Destiny' : 'भाग्यांक'})
                            </span>
                          )}
                          {isName && (
                            <span className="ml-1 text-[10px] text-amber-700 dark:text-amber-300 font-bold">
                              ({isEn ? 'Name' : 'नामांक'})
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {row.rashiHi}
                        </td>
                        <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {row.nakshatraHi}
                        </td>
                        <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? row.luckyDaysEn : row.luckyDaysHi}
                        </td>
                        {!isHidden('number-colors') && (
                        <td className="py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? row.luckyColorsEn : row.luckyColorsHi}
                        </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
         * SECTION 2: LETTER BREAKDOWN & NAME TUNING SANDBOX
         * ================================================================== */}
        {activeSection === 'letters' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `Live Letter Breakdown for “${effectiveName}” (${calcSystem === 'chaldean' ? 'Chaldean' : 'Pythagorean'})`
                    : `“${effectiveName}” का अक्षरवार अंक विश्लेषण (${calcSystem === 'chaldean' ? 'चैल्डियन' : 'पाइथागोरियन'})`}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Vowels determine Soul Urge (inner desire), consonants determine Personality (outer impression).'
                    : 'स्वर (Vowels) हृदयांक तय करते हैं और व्यंजन (Consonants) व्यक्तित्व अंक।'}
                </p>
              </div>
              <div className="font-mono tabular-nums text-xs font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? 'Compound Total: ' : 'संयुक्त योग: '}
                {fmt(detailedName.totalCompound)} → {fmt(detailedName.singleNumber)}
              </div>
            </div>

            {/* Letter Tiles Strip */}
            <div className="flex flex-wrap gap-2 py-1">
              {detailedName.letters.map((l, idx) => (
                <div
                  key={`${l.char}-${idx}`}
                  className={`w-12 h-14 rounded-md border flex flex-col items-center justify-center p-1 shadow-2xs ${
                    l.isVowel
                      ? 'border-amber-700/40 dark:border-amber-400/40 bg-amber-700/10 dark:bg-amber-400/15'
                      : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container'
                  }`}
                >
                  <span className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                    {l.upper}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-bold text-light-primary dark:text-dark-primary">
                    {fmt(calcSystem === 'chaldean' ? l.chaldeanVal : l.pythagoreanVal)}
                  </span>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75">
                    {l.isVowel ? (isEn ? 'Vowel' : 'स्वर') : (isEn ? 'Cons.' : 'व्यंजन')}
                  </span>
                </div>
              ))}
            </div>

            {/* Compound Number Meaning Box */}
            <div className="rounded-md border border-amber-800/30 dark:border-amber-500/30 bg-[#FBF6EA] dark:bg-[#231D15] p-4 flex flex-col gap-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-headline text-base font-bold text-[#4A2511] dark:text-amber-200">
                  {isEn ? detailedName.compoundTitleEn : detailedName.compoundTitleHi}
                </span>
                <SmallResultPill
                  percentage={0}
                  valueText={toneWord(detailedName.plain?.tone ?? 'mixed', isEn)}
                  tone={detailedName.plain?.tone === 'care' ? 'caution' : detailedName.plain?.tone ?? 'mixed'}
                  label={isEn ? 'Match with birth numbers' : 'जन्म के अंकों से मेल'}
                  contextTitleHi={detailedName.compoundTitleHi}
                  contextTitleEn={detailedName.compoundTitleEn}
                  showProgressBar={false}
                />
              </div>
              <p className="text-[#3A1F0D] dark:text-amber-100/90 leading-relaxed">
                {isEn ? detailedName.compoundDescEn : detailedName.compoundDescHi}
              </p>
              <PlainMeaning reading={detailedName.plain} />
            </div>

            {/* Interactive Name Tuning Sandbox */}
            <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <h4 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Interactive Spelling Optimization Sandbox' : 'इंटरैक्टिव नाम संशोधन व वर्तनी ट्यूनर'}
                </h4>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Try adding or altering letters (e.g., Vimal → Vimmall or adding initials) to find a high-harmonic name vibration for your birth date:'
                    : 'वैकल्पिक वर्तनी या उपनाम टाइप कर देखें कि कौन सा रूप आपके मूलांक व भाग्यांक से १००% अनुकूल बैठता है:'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input aria-label="Enter name"
                  type="text"
                  value={tuningName}
                  onChange={(e) => setTuningName(e.target.value)}
                  placeholder={isEn ? 'Type alternate spelling (e.g. Vimaal Kumar)...' : 'वैकल्पिक नाम लिखकर जाँचें...'}
                  className="flex-1 h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
                />
                {tuningName && (
                  <button
                    type="button"
                    onClick={() => {
                      setCalcName(tuningName.trim());
                      setTuningName('');
                    }}
                    className="h-10 px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap"
                  >
                    {isEn ? 'Apply This Spelling' : 'यह नाम लागू करें'}
                  </button>
                )}
              </div>

              {tunedAnalysis && (
                <div className="p-3 rounded-md border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      “{tunedAnalysis.cleanName}” → {isEn ? 'Compound ' : 'संयुक्त योग '}
                      <span className="font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                        {fmt(tunedAnalysis.totalCompound)}
                      </span>{' '}
                      ({isEn ? 'Root ' : 'मूलांक '}
                      <span className="font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                        {fmt(tunedAnalysis.singleNumber)}
                      </span>
                      ) · {ANK_PLANET_TABLE[tunedAnalysis.singleNumber].planetHi}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? tunedAnalysis.compoundDescEn : tunedAnalysis.compoundDescHi}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <SmallResultPill
                      percentage={0}
                      valueText={toneWord(tunedAnalysis.plain?.tone ?? 'mixed', isEn)}
                      tone={tunedAnalysis.plain?.tone === 'care' ? 'caution' : tunedAnalysis.plain?.tone ?? 'mixed'}
                      label={isEn ? 'Match with birth numbers' : 'जन्म के अंकों से मेल'}
                      contextTitleHi="संशोधित नाम सामंजस्य"
                      contextTitleEn="Tuned Name Resonance"
                      showProgressBar={false}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
         * SECTION 3: 3x3 LO SHU GRID & VEDIC YANTRA
         * ================================================================== */}
        {activeSection === 'loshu' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2 text-xs">
              <div>
                <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `3×3 Lo Shu Magic Grid & Vedic Number Yantra (${effectiveDob})`
                    : `३×३ लो-शू ग्रिड एवं वैदिक अंक यंत्र (${effectiveDob})`}
                </h3>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Arranges all birth date digits into the classical 3×3 square to identify active strength planes and missing number remedies.'
                    : 'जन्म तिथि के अंकों को ३×३ वर्ग में सजाकर शक्ति तलों (Planes) व अनुपस्थित अंकों का विश्लेषण।'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* 3x3 Grid Visualizer */}
              <div className="lg:col-span-5 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-[#FAF4E8] dark:bg-[#1E1A15] p-4 flex flex-col items-center justify-center gap-3">
                <div className="grid grid-cols-3 gap-2 w-full max-w-[280px]">
                  {[
                    { num: 4, label: 'Wood / SE' },
                    { num: 9, label: 'Fire / S' },
                    { num: 2, label: 'Earth / SW' },
                    { num: 3, label: 'Wood / E' },
                    { num: 5, label: 'Earth / Center' },
                    { num: 7, label: 'Metal / W' },
                    { num: 8, label: 'Earth / NE' },
                    { num: 1, label: 'Water / N' },
                    { num: 6, label: 'Metal / NW' },
                  ].map((cell) => {
                    const count = loShuResult.counts[cell.num] || 0;
                    const isPresent = count > 0;
                    return (
                      <div
                        key={cell.num}
                        className={`aspect-square rounded-md border-2 flex flex-col items-center justify-center p-2 text-center transition-transform ${
                          isPresent
                            ? 'border-amber-700 dark:border-amber-400 bg-white dark:bg-[#28221B] shadow-xs'
                            : 'border-dashed border-stone-300 dark:border-stone-700 bg-stone-100/60 dark:bg-stone-900/40 opacity-45'
                        } motion-reduce:transition-none`}
                      >
                        <span className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                          {fmt(cell.num)}
                        </span>
                        <span
                          className={`text-[10px] font-semibold mt-0.5 ${
                            isPresent
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-stone-400 dark:text-stone-500'
                          }`}
                        >
                          {isPresent ? (isEn ? `×${count}` : `(×${fmt(count)})`) : '—'}
                        </span>
                        <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate w-full text-center">
                          {cell.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? loShuResult.verdictEn : loShuResult.verdictHi}
                </div>
                <PlainMeaning reading={loShuResult.plain} />
              </div>

              {/* Planes Analysis List */}
              <div className="lg:col-span-7 flex flex-col gap-2.5 text-xs">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Planes & Arrows of Strength (8 Classic Yogas)' : '८ शास्त्रीय शक्ति तल व योग'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {loShuResult.planes.map((p) => (
                    <div
                      key={p.id}
                      className={`p-2.5 rounded-md border flex flex-col justify-between gap-1 ${
                        p.status === 'complete'
                          ? 'border-emerald-700/40 dark:border-emerald-400/40 bg-emerald-700/8 dark:bg-emerald-400/10'
                          : p.status === 'partial'
                            ? 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/30 dark:bg-dark-surface-container/30'
                            : 'border-light-outline-variant/40 dark:border-dark-outline-variant/40 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? p.nameEn : p.nameHi}
                        </span>
                        <span
                          className={`font-mono tabular-nums text-[11px] font-bold ${
                            p.status === 'complete'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : p.status === 'partial'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-stone-400'
                          }`}
                        >
                          {p.status === 'complete'
                            ? isEn
                              ? 'All three'
                              : 'तीनों अंक'
                            : p.status === 'partial'
                              ? isEn ? 'Some' : 'कुछ अंक'
                              : isEn
                                ? 'Missing'
                                : 'अनुपस्थित'}
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {isEn ? p.meaningEn : p.meaningHi}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Missing Numbers & Practical Remedies */}
            {loShuResult.missingNumbers.length > 0 && (
              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col gap-2.5 text-xs">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-amber-600" aria-hidden="true">
                    healing
                  </span>
                  <span>{isEn ? 'Remedies for Missing Numbers' : 'अनुपस्थित अंकों के सरल संतुलन उपाय'}</span>
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {loShuResult.missingRemedies.map((rem) => (
                    <div
                      key={rem.num}
                      className="p-2.5 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between font-bold text-light-primary dark:text-dark-primary">
                        <span>
                          {isEn ? `Missing Number ${rem.num}` : `अनुपस्थित अंक ${fmt(rem.num)}`}
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {rem.planetHi}
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                        {isEn ? rem.remedyEn : rem.remedyHi}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
         * SECTION 4: 9-YEAR PERSONAL CYCLE & MONTHLY FORECAST
         * ================================================================== */}
        {activeSection === 'cycle' && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? `Personal Year (${selectedDate.getFullYear()})` : `व्यक्तिगत वर्ष (${fmt(selectedDate.getFullYear())})`}
                </span>
                <span className="font-mono tabular-nums text-3xl font-bold text-light-primary dark:text-dark-primary">
                  {fmt(personalCycle.personalYear)}
                </span>
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? personalCycle.personalYearThemeEn : personalCycle.personalYearThemeHi}
                </span>
                <PlainMeaning reading={personalCycle.plain} />
              </div>

              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Current Personal Month' : 'वर्तमान व्यक्तिगत मास'}
                </span>
                <span className="font-mono tabular-nums text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                  {fmt(personalCycle.personalMonth)}
                </span>
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? personalCycle.personalMonthThemeEn : personalCycle.personalMonthThemeHi}
                </span>
              </div>

              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Today’s Personal Day' : 'आज का व्यक्तिगत दिन'}
                </span>
                <span className="font-mono tabular-nums text-3xl font-bold text-amber-700 dark:text-amber-300">
                  {fmt(personalCycle.personalDay)}
                </span>
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `Vibrates to ${ANK_PLANET_TABLE[personalCycle.personalDay].planetEn}`
                    : `${ANK_PLANET_TABLE[personalCycle.personalDay].planetHi} का दैनिक प्रभाव`}
                </span>
              </div>
            </div>

            {/* 9-Year Cycle Timeline Cards */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Your Complete 9-Year Epicycle Path (Year 1 to Year 9)' : 'संपूर्ण ९-वर्षीय महाचक्र यात्रा (वर्ष १ से ९)'}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {personalCycle.nineYearCycle.map((stage) => (
                  <div
                    key={stage.year}
                    className={`p-3 rounded-md border flex flex-col justify-between gap-1.5 transition-colors ${
                      stage.isCurrent
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 shadow-2xs'
                        : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
                        <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                          {fmt(stage.year)}.
                        </span>
                        <span>{isEn ? `Stage ${stage.year}` : `चरण ${fmt(stage.year)}`}</span>
                        <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                          ({stage.planetHi})
                        </span>
                      </span>
                      {stage.isCurrent && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
                          {isEn ? 'Active Now' : 'सक्रिय'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {isEn ? stage.themeEn : stage.themeHi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * SECTION 5: PHONE & VEHICLE VIBRATION QUICK CHECKER
         * ================================================================== */}
        {activeSection === 'vibration' && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex flex-col gap-1 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
              <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? hideExtra ? 'House number check' : 'Phone Number, Vehicle Plate & House Number Vibration Checker'
                  : hideExtra ? 'घर के नंबर की जाँच' : 'मोबाइल नंबर, वाहन नंबर व मकान संख्या अंक परीक्षक'}
              </h3>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Check any number sequence to calculate its root vibration and verify alignment with your Driver ${numerologyReport.mulank} and Destiny ${numerologyReport.bhagyank}.`
                  : `${hideExtra ? 'घर के नंबर' : 'किसी भी मोबाइल, वाहन या गृह संख्या'} का एकल अंक निकालकर अपने मूलांक ${fmt(numerologyReport.mulank)} व भाग्यांक ${fmt(numerologyReport.bhagyank)} से तालमेल परखें।`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'phone', hi: 'मोबाइल नंबर', en: 'Mobile Phone', example: '9876543210' },
                  { id: 'vehicle', hi: 'वाहन / कार नंबर', en: 'Vehicle Plate', example: 'DL 01 AB 1234' },
                  { id: 'house', hi: 'मकान / फ्लैट नंबर', en: 'Flat / House No.', example: '402' },
                ] as const
              ).filter((cat) => !hideExtra || cat.id === 'house').map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setVibrationCategory(cat.id);
                    setVibrationInput(cat.example);
                  }}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                    vibrationCategory === cat.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? cat.en : cat.hi}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input aria-label="Input in Numerology Calculator Workspace View"
                type="text"
                value={vibrationInput}
                onChange={(e) => setVibrationInput(e.target.value)}
                placeholder={isEn ? 'Type the number' : 'नंबर लिखें'}
                className="w-full sm:flex-1 min-h-[44px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums"
              />
            </div>

            {/* Vibration Output Card */}
            <div className="p-4 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                    “{vibrationResult.input}” → {isEn ? 'Root Number ' : 'एकल अंक '}
                    <span className="font-mono tabular-nums text-lg text-light-primary dark:text-dark-primary font-bold">
                      {fmt(vibrationResult.reducedDigit)}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    ({isEn ? 'Sum ' : 'योग '}{fmt(vibrationResult.compoundSum)})
                  </span>
                </div>
                <SmallResultPill
                  percentage={0}
                  valueText={isEn ? { best: 'Best match', friendly: 'Match', neutral: 'Neutral', caution: 'No match' }[vibrationResult.compatibility] : { best: 'सबसे अच्छा मेल', friendly: 'मेल है', neutral: 'न मेल, न मनाही', caution: 'मेल नहीं' }[vibrationResult.compatibility]}
                  label={
                    isEn
                      ? vibrationResult.compatibility.toUpperCase()
                      : vibrationResult.compatibility === 'best'
                        ? 'सर्वोत्तम मेल'
                        : vibrationResult.compatibility === 'friendly'
                          ? 'अनुकूल'
                          : vibrationResult.compatibility === 'caution'
                            ? 'सावधानी आवश्यक'
                            : 'सामान्य'
                  }
                  tone={
                    vibrationResult.compatibility === 'best' || vibrationResult.compatibility === 'friendly'
                      ? 'good'
                      : vibrationResult.compatibility === 'caution'
                        ? 'caution'
                        : 'mixed'
                  }
                  calculationReasonHi={vibrationResult.calculationReasonHi}
                  calculationReasonEn={vibrationResult.calculationReasonEn}
                  contextTitleHi="संख्या कंपन अनुकूलता"
                  contextTitleEn="Number Vibration Resonance"
                  showProgressBar={false}
                />
              </div>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? vibrationResult.verdictEn : vibrationResult.verdictHi}
              </p>
              <PlainMeaning reading={vibrationResult.plain} />
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                {isEn ? 'Ruler: ' : 'ग्रह स्वामी: '}
                <strong>{vibrationResult.planetHi}</strong> · {ANK_PLANET_TABLE[vibrationResult.reducedDigit].coreTraitHi}
              </div>
            </div>
          </div>
        )}
      </section>

      <Why of="numerology" chart={isEn ? `Birth ${numerologyReport.mulank}, destiny ${numerologyReport.bhagyank}, name ${numerologyReport.nameNumber}: birth and destiny ${NUMBER_MATCH_WORD[numerologyReport.match.destiny][1]}, birth and name ${NUMBER_MATCH_WORD[numerologyReport.match.name][1]}.` : `मूलांक ${numerologyReport.mulank}, भाग्यांक ${numerologyReport.bhagyank}, नामांक ${numerologyReport.nameNumber}। मूलांक-भाग्यांक: ${NUMBER_MATCH_WORD[numerologyReport.match.destiny][0]}; मूलांक-नामांक: ${NUMBER_MATCH_WORD[numerologyReport.match.name][0]}।`} />
      {/* Layman Analysis Verdict Strip */}
      <LaymanAnalysisVerdictStrip
        bundle={numerologyReport.verdict}
        onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
      />
    </div>
  );
};
