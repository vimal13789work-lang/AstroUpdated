import { Why } from '../common/Why';
import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import {
  PalmSelection,
  SamudrikaSelection,
  THUMB_PATTERNS,
  ThumbPatternId,
  analyzeHastarekha,
  analyzeSamudrikaVidya,
  buildNakshatraKpReport,
  getRecommendedPalmSelection,
  getRecommendedSamudrika,
  getRecommendedThumbPattern,
} from '../../lib/bhavishyaVidyaEngine';
import { faceSelectionFor, palmSelectionFor, thumbPatternFor } from '../../lib/bodyScans';
import { ChartOnlyNotice } from '../common/ChartOnlyNotice';
import { isHidden } from '../../data/unverifiedFeatures';
import { BodyChartCard } from '../common/BodyChartCard';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { savedPhotoOf, type PhotoSlot } from '../../lib/scanPhoto';
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { PhotoIntake } from '../common/PhotoIntake';
import { HandPhotoAnalyzerCard } from './HandPhotoAnalyzerCard';
import { AngoothaPhotoAnalyzerCard } from './AngoothaPhotoAnalyzerCard';
import { SamudrikaPhotoAnalyzerCard } from './SamudrikaPhotoAnalyzerCard';

interface BodyAndSignProps {
  subView: 'hastarekha' | 'nakshatra-kp' | 'angootha' | 'samudrika';
  languageMode: AppLanguageMode;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
}

const PALM_SIGN_OPTIONS: { id: PalmSelection['signs'][number]; hi: string; en: string }[] = [
  { id: 'chakra', hi: 'चक्र (Wheel)', en: 'Chakra (Wheel)' },
  { id: 'trishul', hi: 'त्रिशूल (Trident)', en: 'Trishul (Trident)' },
  { id: 'fish', hi: 'मत्स्य (Fish)', en: 'Fish (Matsya)' },
  { id: 'star', hi: 'तारा (Star)', en: 'Star (Tara)' },
  { id: 'cross', hi: 'क्रॉस (Cross)', en: 'Cross' },
  { id: 'island', hi: 'द्वीप (Island)', en: 'Island (Dweep)' },
];

export const BodyAndSignReadingView: React.FC<BodyAndSignProps> = ({
  subView,
  languageMode,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { kundali, profile, activeProfileId } = useUserProfile();
  const scans = useBodyScans();

  // Hastarekha interactive state (initialized to user's natal Kundali planetary configuration)
  const [palmSel, setPalmSel] = useState<PalmSelection>(() => palmSelectionFor(kundali, scans));
  const [highlightedLine, setHighlightedLine] = useState<'life' | 'head' | 'heart' | 'fate'>('life');
  const [hastarekhaMode, setHastarekhaMode] = useState<'diagram' | 'photo'>('photo');

  // Angootha Shastra state (initialized to user's natal Lagna element class)
  const [thumbPattern, setThumbPattern] = useState<ThumbPatternId>(() => thumbPatternFor(kundali, scans));
  const [angoothaMode, setAngoothaMode] = useState<'photo' | 'diagram'>('photo');

  // Samudrika Vidya state (initialized to user's natal Lagna rising traits)
  const [samudrikaSel, setSamudrikaSel] = useState<SamudrikaSelection>(() => faceSelectionFor(kundali, scans));

  // व्यक्ति या जन्म विवरण बदले तो उसी का स्कैन; स्कैन न हो तो नई कुंडली से अनुमान
  useOnChartChange(() => {
    setPalmSel(palmSelectionFor(kundali, scans));
    setThumbPattern(thumbPatternFor(kundali, scans));
    setSamudrikaSel(faceSelectionFor(kundali, scans));
  });

  // नई फ़ोटो पूरी होते ही नतीजा उसी से
  useEffect(() => {
    setPalmSel(palmSelectionFor(kundali, scans));
    setThumbPattern(thumbPatternFor(kundali, scans));
    setSamudrikaSel(faceSelectionFor(kundali, scans));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scans]);

  /** फ़ोटो वाला कार्ड हर नए स्कैन पर नए सिरे से खुले */
  const scanKey = (slots: PhotoSlot[]) => [activeProfileId, ...slots.map((s) => savedPhotoOf(s, activeProfileId)?.id ?? '')].join('|');
  // फ़ोटो पूरी न हों तो फ़ोटो वाला कार्ड नहीं, कुंडली वाला नक्शा दिखे
  const palmMode = scans.palm ? hastarekhaMode : 'diagram';
  const thumbMode = scans.thumb ? angoothaMode : 'diagram';

  const palmReport = useMemo(() => analyzeHastarekha(palmSel), [palmSel]);
  const nakshatraKpReport = useMemo(() => buildNakshatraKpReport(kundali), [kundali]);
  const samudrikaReport = useMemo(() => analyzeSamudrikaVidya(samudrikaSel), [samudrikaSel]);

  /* -------------------------------------------------------------------------
   * 6. हस्तरेखा ज्योतिष (HASTAREKHA / INTERACTIVE PALMISTRY)
   * ----------------------------------------------------------------------- */
  if (subView === 'hastarekha') {
    const toggleSign = (sign: PalmSelection['signs'][number]) => {
      setPalmSel((prev) => ({
        ...prev,
        signs: prev.signs.includes(sign)
          ? prev.signs.filter((s) => s !== sign)
          : [...prev.signs, sign],
      }));
    };

    return (
      <div className="flex flex-col gap-5">
        <PhotoIntake slots={['palm-left', 'palm-right']} />
        <ChartOnlyNotice kind="palm" />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Ancient Indian Palmistry · Aligned with ${profile.name || 'My Kundali'} (${kundali.avakahada.lagnaRashiHi} Lagna)`
                  : `प्राचीन भारतीय हस्तरेखा शास्त्र · ${profile.name || 'मेरी कुंडली'} (${kundali.avakahada.lagnaRashiHi} लग्न) अनुसार रेखा समन्वय`}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Hastarekha Jyotish — Interactive Palm Analyzer' : 'हस्तरेखा ज्योतिष — इंटरैक्टिव हथेली विश्लेषण'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {scans.palm && (
              <div
                className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
                role="tablist"
                aria-label={isEn ? 'Palmistry Mode' : 'हस्तरेखा मोड'}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={hastarekhaMode === 'photo'}
                  onClick={() => setHastarekhaMode('photo')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    hastarekhaMode === 'photo'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? 'Photo Scan (Offline)' : 'फ़ोटो स्कैन (ऑफ़लाइन)'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hastarekhaMode === 'diagram'}
                  onClick={() => setHastarekhaMode('diagram')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    hastarekhaMode === 'diagram'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? 'Interactive Diagram' : 'रेखा मानचित्र'}
                </button>
              </div>
              )}
              {!isHidden('body-chart') && (
<button
                type="button"
                onClick={() => setPalmSel(getRecommendedPalmSelection(kundali))}
                className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Sync with Natal Kundali' : 'कुंडली अनुसार सिंक करें'}
              </button>
)}
            </div>
          </div>

          {palmMode === 'photo' ? (
            <HandPhotoAnalyzerCard
              key={scanKey(['palm-left', 'palm-right'])}
              languageMode={languageMode}
              kundali={kundali}
              onApplyLineMappings={(mappings) => {
                setPalmSel(mappings);
                setHastarekhaMode('diagram');
              }}
            />
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Interactive Palm SVG Map */}
            <div className="lg:col-span-5 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-[#FAF4E8] dark:bg-[#1E1A15] p-4 flex flex-col items-center justify-between gap-3">
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                {(
                  [
                    { id: 'life', hi: 'जीवन रेखा', en: 'Life Line', color: '#15803D' },
                    { id: 'head', hi: 'मस्तिष्क रेखा', en: 'Head Line', color: '#1D4ED8' },
                    { id: 'heart', hi: 'हृदय रेखा', en: 'Heart Line', color: '#B91C1C' },
                    { id: 'fate', hi: 'भाग्य रेखा', en: 'Fate Line', color: '#9A3412' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setHighlightedLine(item.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      highlightedLine === item.id
                        ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? item.en : item.hi}
                  </button>
                ))}
              </div>

              <svg
                viewBox="0 0 260 320"
                className="w-full max-w-[250px] h-auto select-none"
                role="img"
                aria-label={isEn ? 'Interactive Vedic Palm Diagram' : 'हस्तरेखा मानचित्र'}
              >
                {/* Palm silhouette */}
                <path
                  d="M78,298 L72,222 C54,205 42,182 32,162 C25,148 36,136 47,145 L66,162 L66,88 C66,76 82,76 82,88 L85,142 L95,58 C96,46 114,46 114,58 L116,136 L130,48 C132,36 150,36 150,48 L149,138 L166,68 C169,56 186,58 184,70 L176,154 L196,104 C200,94 214,98 210,110 L189,192 C188,236 176,272 164,298 Z"
                  fill="#F3E5CE"
                  stroke="#9C7A54"
                  strokeWidth="2"
                />
                {/* Mount labels */}
                <text x="84" y="156" fontSize="8" fill="#6E4B2A" textAnchor="middle">गुरु</text>
                <text x="122" y="148" fontSize="8" fill="#6E4B2A" textAnchor="middle">शनि</text>
                <text x="154" y="152" fontSize="8" fill="#6E4B2A" textAnchor="middle">सूर्य</text>
                <text x="182" y="168" fontSize="8" fill="#6E4B2A" textAnchor="middle">बुध</text>
                <text x="92" y="255" fontSize="8" fill="#6E4B2A" textAnchor="middle">शुक्र</text>
                <text x="164" y="252" fontSize="8" fill="#6E4B2A" textAnchor="middle">चन्द्र</text>

                {/* Heart Line */}
                <path
                  d={
                    palmSel.heartLine === 'curved-up'
                      ? 'M186,184 Q146,180 96,160'
                      : palmSel.heartLine === 'branched'
                        ? 'M186,184 Q145,184 94,166 M115,174 L92,154'
                        : 'M186,186 L92,180'
                  }
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth={highlightedLine === 'heart' ? 3.8 : 2.2}
                  strokeLinecap="round"
                  opacity={highlightedLine === 'heart' ? 1 : 0.65}
                  className="cursor-pointer"
                  onClick={() => setHighlightedLine('heart')}
                />
                {/* Head Line */}
                <path
                  d={
                    palmSel.headLine === 'straight'
                      ? 'M78,194 Q128,198 176,204'
                      : palmSel.headLine === 'sloping'
                        ? 'M78,194 Q130,206 168,244'
                        : 'M78,194 Q114,196 144,200'
                  }
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth={highlightedLine === 'head' ? 3.8 : 2.2}
                  strokeLinecap="round"
                  opacity={highlightedLine === 'head' ? 1 : 0.65}
                  className="cursor-pointer"
                  onClick={() => setHighlightedLine('head')}
                />
                {/* Life Line */}
                <path
                  d={
                    palmSel.lifeLine === 'forked'
                      ? 'M78,194 Q118,224 114,284 M114,264 L132,286'
                      : 'M78,194 Q118,226 112,286'
                  }
                  fill="none"
                  stroke="#15803D"
                  strokeWidth={highlightedLine === 'life' ? 3.8 : 2.2}
                  strokeDasharray={palmSel.lifeLine === 'chained' ? '4 3' : undefined}
                  strokeLinecap="round"
                  opacity={highlightedLine === 'life' ? 1 : 0.65}
                  className="cursor-pointer"
                  onClick={() => setHighlightedLine('life')}
                />
                {/* Fate Line */}
                <path
                  d={
                    palmSel.fateLine === 'clear-saturn'
                      ? 'M126,288 Q128,226 125,152'
                      : palmSel.fateLine === 'broken-shift'
                        ? 'M126,288 L128,224 M134,218 L127,154'
                        : 'M128,266 L126,208'
                  }
                  fill="none"
                  stroke="#9A3412"
                  strokeWidth={highlightedLine === 'fate' ? 3.6 : 2}
                  strokeDasharray={palmSel.fateLine === 'subtle' ? '3 4' : undefined}
                  strokeLinecap="round"
                  opacity={highlightedLine === 'fate' ? 1 : 0.65}
                  className="cursor-pointer"
                  onClick={() => setHighlightedLine('fate')}
                />

                {/* Active special symbols rendered on palm */}
                {palmSel.signs.includes('chakra') && (
                  <g transform="translate(88,168)" stroke="#6E091C" fill="none" strokeWidth="1.2">
                    <circle r="6" />
                    <circle r="3" />
                  </g>
                )}
                {palmSel.signs.includes('trishul') && (
                  <path d="M152,174 L152,160 M147,165 L152,160 L157,165" stroke="#B45309" strokeWidth="1.4" fill="none" />
                )}
                {palmSel.signs.includes('fish') && (
                  <path d="M126,274 Q134,268 140,274 Q134,280 126,274 M140,274 L145,270 M140,274 L145,278" stroke="#047857" strokeWidth="1.3" fill="none" />
                )}
                {palmSel.signs.includes('cross') && (
                  <path d="M142,214 L150,222 M150,214 L142,222" stroke="#991B1B" strokeWidth="1.5" />
                )}
                {palmSel.signs.includes('island') && (
                  <ellipse cx="108" cy="238" rx="6" ry="3" fill="none" stroke="#7C2D12" strokeWidth="1.3" />
                )}
                {palmSel.signs.includes('star') && (
                  <text x="154" y="166" fontSize="11" fill="#D97706" textAnchor="middle">✦</text>
                )}
              </svg>

              <dl className="w-full flex flex-col gap-2 text-xs">
                {palmReport.lines.map((l) => (
                  <div key={l.labelEn} className="px-2.5 py-1.5 rounded border border-amber-800/20 dark:border-amber-500/20 bg-white/70 dark:bg-black/20">
                    <dt className="font-semibold text-light-on-surface dark:text-dark-on-surface">{isEn ? l.labelEn : l.labelHi}</dt>
                    <dd className="leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? l.readingEn : l.readingHi}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Interactive Controls */}
            <div className="lg:col-span-7 flex flex-col gap-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Life Line (Jeevan Rekha)' : 'जीवन रेखा (आयु व स्वास्थ्य)'}
                  </span>
                  <select aria-label="Select option"
                    value={palmSel.lifeLine}
                    onChange={(e) => {
                      setHighlightedLine('life');
                      setPalmSel((p) => ({ ...p, lifeLine: e.target.value as PalmSelection['lifeLine'] }));
                    }}
                    className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="deep-long">{isEn ? 'Deep, Clear & Long' : 'गहरी, स्पष्ट व लंबी'}</option>
                    <option value="forked">{isEn ? 'Forked at Base (Travel / Abroad)' : 'अंत में द्विशाखित (यात्रा/विदेश)'}</option>
                    <option value="chained">{isEn ? 'Chained / Delicate' : 'जंजीरदार / संवेदनशील'}</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Head Line (Mastishk Rekha)' : 'मस्तिष्क रेखा (बुद्धि व निर्णय)'}
                  </span>
                  <select aria-label="Select option"
                    value={palmSel.headLine}
                    onChange={(e) => {
                      setHighlightedLine('head');
                      setPalmSel((p) => ({ ...p, headLine: e.target.value as PalmSelection['headLine'] }));
                    }}
                    className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="straight">{isEn ? 'Straight & Practical' : 'सीधी व व्यावहारिक'}</option>
                    <option value="sloping">{isEn ? 'Sloping to Moon Mount (Creative)' : 'चन्द्र पर्वत की ओर झुकी (रचनात्मक)'}</option>
                    <option value="short-sharp">{isEn ? 'Crisp & Quick-Decisive' : 'छोटी पर तीक्ष्ण व स्पष्ट'}</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Heart Line (Hriday Rekha)' : 'हृदय रेखा (प्रेम व संवेदनशीलता)'}
                  </span>
                  <select aria-label="Select option"
                    value={palmSel.heartLine}
                    onChange={(e) => {
                      setHighlightedLine('heart');
                      setPalmSel((p) => ({ ...p, heartLine: e.target.value as PalmSelection['heartLine'] }));
                    }}
                    className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="curved-up">{isEn ? 'Curving toward Jupiter (Warm)' : 'गुरु पर्वत की ओर मुड़ी (आदर्शवादी)'}</option>
                    <option value="branched">{isEn ? 'Branched / Trident Tip' : 'शाखाओं व त्रिशूल युक्त'}</option>
                    <option value="straight-deep">{isEn ? 'Straight & Composed' : 'सीधी व संतुलित'}</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Fate Line (Bhagya Rekha)' : 'भाग्य रेखा (कर्म व समृद्धि)'}
                  </span>
                  <select aria-label="Select option"
                    value={palmSel.fateLine}
                    onChange={(e) => {
                      setHighlightedLine('fate');
                      setPalmSel((p) => ({ ...p, fateLine: e.target.value as PalmSelection['fateLine'] }));
                    }}
                    className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="clear-saturn">{isEn ? 'Clear Rising to Saturn Mount' : 'शनि पर्वत तक स्पष्ट सीधी'}</option>
                    <option value="broken-shift">{isEn ? 'Shifting / Career Pivot' : 'टूटकर आगे बढ़ती (करियर बदलाव)'}</option>
                    <option value="subtle">{isEn ? 'Faint / Self-Made Freedom' : 'हल्की / स्व-निर्मित मार्ग'}</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-col gap-1.5 pt-1">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Special Marks Observed on Palm (Toggle any)' : 'हथेली पर दिखाई देने वाले विशेष चिह्न चुनें'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PALM_SIGN_OPTIONS.map((opt) => {
                    const active = palmSel.signs.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleSign(opt.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {isEn ? opt.en : opt.hi}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                {isEn ? palmReport.summaryEn : palmReport.summaryHi}
              </div>
            </div>
          </div>
          )}
        </section>

        {!isHidden('body-chart') && <BodyChartCard group="palm" />}

        <LaymanAnalysisVerdictStrip
          bundle={palmReport.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 7. नक्षत्र ज्योतिष व कृष्णमूर्ति पद्धति (NAKSHATRA & KP SUB-LORDS)
   * ----------------------------------------------------------------------- */
  if (subView === 'nakshatra-kp') {
    const jn = nakshatraKpReport.janmaNakshatra;
    return (
      <div className="flex flex-col gap-5">
        <BirthTimeNotice kind="kp" />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1 max-w-3xl">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? '27 Vedic Lunar Mansions · Vimshottari Star Lord & Krishnamurti Paddhati (KP) 249 Sub-Lord Engine'
                  : '२७ वैदिक नक्षत्र विज्ञान · विंशोत्तरी दशा आधार एवं कृष्णमूर्ति पद्धति (KP) उप-स्वामी सारणी'}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Nakshatra Jyotish & KP System — ${jn.en} (Pada ${jn.pada})`
                  : `नक्षत्र ज्योतिष व कृष्णमूर्ति पद्धति — ${jn.hi} (पाद ${fmt(jn.pada)})`}
              </h2>
            </div>
            <div className="text-xs text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <div>{isEn ? `Star Lord: ${jn.starLordEn}` : `नक्षत्र स्वामी: ${jn.starLordHi}`}</div>
              <div>{jn.deityHi} · {jn.symbolHi}</div>
            </div>
          </div>

          {/* 10-Row KP Star Lord & Sub-Lord Table */}
          <div className="overflow-x-auto overscroll-x-contain">
            <table aria-label="Body And Sign Reading View data table" className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Body' : 'ग्रह / लग्न'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'House' : 'भाव'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Nakshatra & Pada' : 'नक्षत्र व पाद'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Sign Lord' : 'राशि स्वामी'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Star Lord' : 'नक्षत्र स्वामी'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'KP Sub-Lord' : 'KP उप-स्वामी'}</th>
                  <th scope="col" className="py-2 font-semibold">{isEn ? 'KP Ruling Signal' : 'कृष्णमूर्ति निष्कर्ष'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                {nakshatraKpReport.rows.map((r) => (
                  <tr key={r.labelEn}>
                    <td className="py-2 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                      {isEn ? r.labelEn : r.labelHi}{' '}
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {r.siderealDeg}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums">{fmt(r.house)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {isEn ? `${r.nakshatraEn} · P${r.pada}` : `${r.nakshatraHi} · पाद ${fmt(r.pada)}`}
                    </td>
                    <td className="py-2 pr-3">{isEn ? r.rashiLordEn : r.rashiLordHi}</td>
                    <td className="py-2 pr-3 font-medium text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? r.starLordEn : r.starLordHi}
                    </td>
                    <td className="py-2 pr-3 font-bold text-light-primary dark:text-dark-primary">
                      {isEn ? r.subLordEn : r.subLordHi}
                    </td>
                    <td className="py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant min-w-[220px]">
                      {isEn ? r.kpVerdictEn : r.kpVerdictHi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Why of="kp" chart={isEn ? `Moon star ${jn.en}, star lord ${jn.starLordEn}.` : `चन्द्र नक्षत्र ${jn.hi}, नक्षत्र स्वामी ${jn.starLordHi}।`} />
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={nakshatraKpReport.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 8. अंगूठा शास्त्र (ANGOOTHA SHASTRA — SOUTH INDIAN THUMB IMPRESSION)
   * ----------------------------------------------------------------------- */
  if (subView === 'angootha') {
    const activeThumb = THUMB_PATTERNS[thumbPattern];
    return (
      <div className="flex flex-col gap-5">
        <PhotoIntake slots={['thumb-left', 'thumb-right']} />
        <ChartOnlyNotice kind="thumb" />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `South Indian Thumbprint Oracle · Natal Class for ${profile.name || 'My Kundali'} (${kundali.avakahada.lagnaRashiHi} Lagna)`
                  : `दक्षिण भारतीय अंगूठा छाप विद्या · ${profile.name || 'मेरी कुंडली'} (${kundali.avakahada.lagnaRashiHi} लग्न) अनुसार नाड़ी वर्ग`}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Angootha Shastra — Thumb Ridge Pattern Decoder' : 'अंगूठा शास्त्र — अंगूठे की छाप व रेखाओं से भविष्य'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {scans.thumb && (
              <div
                className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
                role="tablist"
                aria-label={isEn ? 'Angootha Shastra mode' : 'अंगूठा शास्त्र मोड'}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={angoothaMode === 'photo'}
                  onClick={() => setAngoothaMode('photo')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    angoothaMode === 'photo'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? 'Photo / Ink Scan (Offline)' : 'फ़ोटो / स्याही स्कैन (ऑफ़लाइन)'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={angoothaMode === 'diagram'}
                  onClick={() => setAngoothaMode('diagram')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    angoothaMode === 'diagram'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? 'Pattern Guide' : 'छाप गाइड'}
                </button>
              </div>
              )}
              {!isHidden('body-chart') && (
<button
                type="button"
                onClick={() => setThumbPattern(getRecommendedThumbPattern(kundali))}
                className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Sync with Natal Lagna' : 'जन्म लग्न अनुसार सिंक करें'}
              </button>
)}
            </div>
          </div>

          {thumbMode === 'photo' ? (
            <AngoothaPhotoAnalyzerCard
              key={scanKey(['thumb-left', 'thumb-right'])}
              languageMode={languageMode}
              kundali={kundali}
              activePattern={thumbPattern}
              onDetectedPattern={(pat) => setThumbPattern(pat)}
              onApplyThumbPattern={(pat) => {
                setThumbPattern(pat);
                setAngoothaMode('diagram');
              }}
            />
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Thumbprint SVG Visual */}
            <div className="lg:col-span-4 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-[#FAF4E8] dark:bg-[#1E1A15] p-5 flex flex-col items-center justify-center gap-3">
              <svg viewBox="0 0 160 200" className="w-40 h-48" role="img" aria-label={activeThumb.nameEn}>
                <rect x="24" y="16" width="112" height="168" rx="56" fill="#F3E5CE" stroke="#8C6239" strokeWidth="2" />
                {thumbPattern === 'chakra' && (
                  <g fill="none" stroke="#6E091C" strokeWidth="2.2">
                    <ellipse cx="80" cy="94" rx="10" ry="13" />
                    <ellipse cx="80" cy="94" rx="20" ry="26" />
                    <ellipse cx="80" cy="94" rx="30" ry="40" />
                    <ellipse cx="80" cy="94" rx="40" ry="54" />
                  </g>
                )}
                {thumbPattern === 'shankh' && (
                  <g fill="none" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M44,148 C44,72 116,72 116,120 C116,144 62,144 62,112 C62,92 98,92 98,114" />
                    <path d="M36,158 C36,56 124,56 124,132" />
                    <path d="M52,140 C52,82 108,82 108,122" />
                  </g>
                )}
                {thumbPattern === 'seep' && (
                  <g fill="none" stroke="#475569" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M36,78 Q80,44 124,78" />
                    <path d="M34,98 Q80,62 126,98" />
                    <path d="M34,118 Q80,82 126,118" />
                    <path d="M38,138 Q80,104 122,138" />
                    <path d="M44,156 Q80,126 116,156" />
                  </g>
                )}
                {thumbPattern === 'yava' && (
                  <g fill="none" stroke="#B45309" strokeWidth="2.4">
                    <path d="M36,122 Q80,92 124,122 Q80,152 36,122 Z" fill="#FDE68A" fillOpacity="0.45" />
                    <path d="M44,72 Q80,50 116,72" />
                    <path d="M42,88 Q80,66 118,88" />
                    <circle cx="80" cy="122" r="5" fill="#B45309" />
                  </g>
                )}
                {thumbPattern === 'padma' && (
                  <g fill="none" stroke="#9A3412" strokeWidth="2.1">
                    <ellipse cx="80" cy="96" rx="14" ry="24" />
                    <path d="M80,52 C110,74 114,122 80,144 C46,122 50,74 80,52 Z" />
                    <path d="M42,136 C42,60 118,60 118,136" />
                    <circle cx="80" cy="96" r="4" fill="#9A3412" />
                  </g>
                )}
                {thumbPattern === 'dhwaj' && (
                  <g fill="none" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M80,46 L80,152" />
                    <path d="M42,144 L80,66 L118,144" />
                    <path d="M52,152 L80,92 L108,152" />
                    <path d="M36,122 L80,46 L124,122" />
                  </g>
                )}
              </svg>
              <div className="text-center">
                <div className="font-headline text-base font-bold text-[#4A2511] dark:text-amber-200">
                  {isEn ? activeThumb.nameEn : activeThumb.nameHi}
                </div>
                <div className="text-[11px] text-[#734C2F] dark:text-amber-300/80">
                  {isEn ? activeThumb.nadiGroupEn : activeThumb.nadiGroupHi}
                </div>
              </div>
            </div>

            {/* Pattern Picker + Interpretation */}
            <div className="lg:col-span-8 flex flex-col gap-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(THUMB_PATTERNS).map((pat) => {
                  const active = pat.id === thumbPattern;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => setThumbPattern(pat.id)}
                      className={`p-3 rounded-md border text-left transition-colors ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                          : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/50'
                      }`}
                    >
                      <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? pat.nameEn : pat.nameHi}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {isEn ? pat.nadiGroupEn : pat.nadiGroupHi}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? activeThumb.essenceEn : activeThumb.essenceHi}
              </div>
            </div>
          </div>
          )}
        </section>

        {!isHidden('body-chart') && <BodyChartCard group="thumb" />}

        <LaymanAnalysisVerdictStrip
          bundle={activeThumb.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 9. सामुद्रिक विद्या (SAMUDRIKA SHASTRA — FACE, FOREHEAD & BODY READING)
   * ----------------------------------------------------------------------- */
  return (
    <div className="flex flex-col gap-5">
        <PhotoIntake slots={['face']} />
        <ChartOnlyNotice kind="face" />
      {scans.face && (
      <SamudrikaPhotoAnalyzerCard
        key={scanKey(['face'])}
        languageMode={languageMode}
        kundali={kundali}
        onApplySamudrikaSelection={(sel) => setSamudrikaSel(sel)}
      />
      )}

      {!isHidden('body-chart') && <BodyChartCard group="face" />}

      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Ancient Indian Physiognomy · Natal Lagna Correlation for ${profile.name || 'My Kundali'} (${kundali.avakahada.lagnaRashiHi})`
                : `प्राचीन भारतीय सामुद्रिक शास्त्र · ${profile.name || 'मेरी कुंडली'} (${kundali.avakahada.lagnaRashiHi} लग्न) अनुसार लक्षण`}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Samudrika Vidya — Face & Body Structure Analyzer' : 'सामुद्रिक विद्या — मुख, ललाट व शरीर लक्षण फलित'}
            </h2>
          </div>
          {!isHidden('body-chart') && (
<button
            type="button"
            onClick={() => setSamudrikaSel(getRecommendedSamudrika(kundali))}
            className="px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
          >
            {isEn ? 'Sync with Natal Lagna' : 'जन्म लग्न अनुसार सिंक करें'}
          </button>
)}
        </div>

        {/* Interactive Feature Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Forehead Lines' : 'माथे की रेखा (ललाट)'}
            </span>
            <select aria-label="Select option"
              value={samudrikaSel.foreheadLines}
              onChange={(e) =>
                setSamudrikaSel((s) => ({
                  ...s,
                  foreheadLines: e.target.value as SamudrikaSelection['foreheadLines'],
                }))
              }
              className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="3-clear">{isEn ? '3 Clear Lines' : '३ स्पष्ट रेखाएँ'}</option>
              <option value="broad-smooth">{isEn ? 'Broad & Smooth' : 'चौड़ा व निर्मल ललाट'}</option>
              <option value="1-2-deep">{isEn ? '1–2 Deep Lines' : '१–२ गहरी रेखाएँ'}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Face Contour' : 'चेहरे की आकृति'}
            </span>
            <select aria-label="Select option"
              value={samudrikaSel.faceShape}
              onChange={(e) =>
                setSamudrikaSel((s) => ({
                  ...s,
                  faceShape: e.target.value as SamudrikaSelection['faceShape'],
                }))
              }
              className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="oval">{isEn ? 'Oval (Balanced)' : 'अंडाकार (संतुलित)'}</option>
              <option value="round">{isEn ? 'Round (Warm)' : 'गोलाकार (सौम्य)'}</option>
              <option value="square">{isEn ? 'Square (Resolute)' : 'चौकोर (दृढ़)'}</option>
              <option value="long">{isEn ? 'Long (Thoughtful)' : 'लंबा (दार्शनिक)'}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Eyes & Gaze' : 'नेत्र बनावट'}
            </span>
            <select aria-label="Select option"
              value={samudrikaSel.eyes}
              onChange={(e) =>
                setSamudrikaSel((s) => ({
                  ...s,
                  eyes: e.target.value as SamudrikaSelection['eyes'],
                }))
              }
              className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="large-bright">{isEn ? 'Large & Bright' : 'बड़े व तेजस्वी'}</option>
              <option value="deep-calm">{isEn ? 'Deep & Calm' : 'गहरे व शांत'}</option>
              <option value="almond-sharp">{isEn ? 'Almond & Sharp' : 'बादामी व पैने'}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Nose Structure' : 'नासिका (नाक)'}
            </span>
            <select aria-label="Select option"
              value={samudrikaSel.nose}
              onChange={(e) =>
                setSamudrikaSel((s) => ({
                  ...s,
                  nose: e.target.value as SamudrikaSelection['nose'],
                }))
              }
              className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="straight-high">{isEn ? 'Straight & High' : 'सीधी व उन्नत'}</option>
              <option value="rounded-full">{isEn ? 'Rounded & Full' : 'भरी हुई गोलाकार'}</option>
              <option value="sharp-refined">{isEn ? 'Sharp & Refined' : 'तीखी व सुडौल'}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Prominent Mole (Til)' : 'प्रमुख तिल स्थान'}
            </span>
            <select aria-label="Select option"
              value={samudrikaSel.moleLocation}
              onChange={(e) =>
                setSamudrikaSel((s) => ({
                  ...s,
                  moleLocation: e.target.value as SamudrikaSelection['moleLocation'],
                }))
              }
              className="h-10 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="forehead-right">{isEn ? 'Right Forehead' : 'दायाँ माथा'}</option>
              <option value="eyebrow-center">{isEn ? 'Between Eyebrows' : 'भौंहों के मध्य'}</option>
              <option value="cheek">{isEn ? 'Cheek' : 'गाल पर'}</option>
              <option value="palm">{isEn ? 'Inside Palm' : 'हथेली के भीतर'}</option>
              <option value="chin">{isEn ? 'Chin' : 'ठोड़ी पर'}</option>
              <option value="none">{isEn ? 'Clear / None' : 'कोई विशेष तिल नहीं'}</option>
            </select>
          </label>
        </div>

        {/* Trait Breakdown List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {samudrikaReport.traits.map((t) => (
            <div
              key={t.areaEn}
              className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-3 flex flex-col gap-1"
            >
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? t.areaEn : t.areaHi}
              </span>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? t.readingEn : t.readingHi}
              </p>
            </div>
          ))}
        </div>
      </section>

      <LaymanAnalysisVerdictStrip
        bundle={samudrikaReport.verdict}
        onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
      />
    </div>
  );
};
