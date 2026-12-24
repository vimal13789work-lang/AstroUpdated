import { KundaliLinkStrip } from '../common/KundaliLinkStrip';
import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import {
  CHINESE_ANIMALS,
  calculateChineseAstrology,
} from '../../lib/bhavishyaVidyaEngine';
import {
  DrawnTarotCard,
  MYSTIC_TAROT_11_DECK,
  MysticTarotCard,
  synthesizeTarotSpread,
} from '../../lib/ramalAndOraclesEngine';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

interface GlobalAndCardProps {
  subView: 'chinese' | 'tarot';
  languageMode: AppLanguageMode;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
}

export function TarotSymbolSvg({ symbolKey, color }: { symbolKey: MysticTarotCard['symbolKey']; color: string }) {
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14 mx-auto" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="3 3" opacity="0.6" />
      {symbolKey === 'sun' && (
        <g stroke={color} strokeWidth="2" fill="none">
          <circle cx="40" cy="40" r="12" fill={color} fillOpacity="0.18" />
          <path d="M40,14 V22 M40,58 V66 M14,40 H22 M58,40 H66 M22,22 L28,28 M52,52 L58,58 M58,22 L52,28 M28,52 L22,58" />
        </g>
      )}
      {symbolKey === 'wheel' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <circle cx="40" cy="40" r="22" />
          <circle cx="40" cy="40" r="7" />
          <path d="M40,18 V62 M18,40 H62 M24,24 L56,56 M56,24 L24,56" />
        </g>
      )}
      {symbolKey === 'chariot' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <rect x="24" y="24" width="32" height="24" rx="3" />
          <circle cx="26" cy="54" r="6" />
          <circle cx="54" cy="54" r="6" />
          <path d="M32,24 L40,14 L48,24" />
        </g>
      )}
      {symbolKey === 'hermit' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <path d="M40,16 L54,58 H26 Z" />
          <circle cx="40" cy="36" r="5" fill={color} fillOpacity="0.25" />
          <path d="M40,26 V31 M40,41 V46 M30,36 H35 M45,36 H50" />
        </g>
      )}
      {symbolKey === 'empress' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <path d="M22,54 C22,34 40,20 40,20 C40,20 58,34 58,54 Z" fill={color} fillOpacity="0.12" />
          <circle cx="40" cy="38" r="7" />
          <path d="M30,58 H50" />
        </g>
      )}
      {symbolKey === 'star' && (
        <path
          d="M40,14 L45,33 L64,33 L49,44 L54,62 L40,51 L26,62 L31,44 L16,33 L35,33 Z"
          fill={color}
          fillOpacity="0.18"
          stroke={color}
          strokeWidth="1.8"
        />
      )}
      {symbolKey === 'strength' && (
        <g stroke={color} strokeWidth="2" fill="none">
          <path d="M22,40 C22,28 34,28 40,40 C46,52 58,52 58,40 C58,28 46,28 40,40 C34,52 22,52 22,40 Z" />
        </g>
      )}
      {symbolKey === 'justice' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <path d="M40,18 V60 M28,60 H52 M22,28 H58" />
          <path d="M22,28 L16,44 H28 Z M58,28 L52,44 H64 Z" />
        </g>
      )}
      {symbolKey === 'moon' && (
        <path
          d="M48,20 A20,20 0 1,0 48,60 A15,15 0 1,1 48,20 Z"
          fill={color}
          fillOpacity="0.2"
          stroke={color}
          strokeWidth="1.8"
        />
      )}
      {symbolKey === 'magician' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <polygon points="40,16 60,54 20,54" />
          <polygon points="40,64 60,26 20,26" opacity="0.65" />
        </g>
      )}
      {symbolKey === 'world' && (
        <g stroke={color} strokeWidth="1.8" fill="none">
          <circle cx="40" cy="40" r="22" />
          <ellipse cx="40" cy="40" rx="11" ry="22" />
          <path d="M18,40 H62 M23,29 H57 M23,51 H57" />
        </g>
      )}
    </svg>
  );
}

export const GlobalAndCardOraclesView: React.FC<GlobalAndCardProps> = ({
  subView,
  languageMode,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { kundali, profile } = useUserProfile();

  // Chinese Astrology interactive states (defaults to active user birth date & syncs)
  const [customChineseDob, setCustomChineseDob] = useState(() => kundali.birthDateStr);
  const [partnerAnimalIdx, setPartnerAnimalIdx] = useState<number>(4); // Dragon default

  useEffect(() => {
    setCustomChineseDob(kundali.birthDateStr);
  }, [kundali.birthDateStr]);

  // Tarot 11-Card interactive states
  const [tarotQuestion, setTarotQuestion] = useState('');
  const [deckOrder, setDeckOrder] = useState<MysticTarotCard[]>(() => [...MYSTIC_TAROT_11_DECK]);
  const [drawnCards, setDrawnCards] = useState<DrawnTarotCard[]>([]);
  const [parrotPicking, setParrotPicking] = useState(false);

  const chineseReport = useMemo(
    () => calculateChineseAstrology(customChineseDob.trim() || kundali.birthDateStr),
    [customChineseDob, kundali.birthDateStr]
  );

  const tarotVerdict = useMemo(
    () => (drawnCards.length === 3 ? synthesizeTarotSpread(drawnCards, tarotQuestion) : null),
    [drawnCards, tarotQuestion]
  );

  /* -------------------------------------------------------------------------
   * 10. चीनी ज्योतिष (CHINESE ASTROLOGY — 12 ANIMAL YEARS + COMPATIBILITY)
   * ----------------------------------------------------------------------- */
  if (subView === 'chinese') {
    const partnerAnimal = CHINESE_ANIMALS[partnerAnimalIdx];
    const isBestMatch = chineseReport.animal.bestMatchIndices.includes(partnerAnimalIdx);
    const isCautionMatch = chineseReport.animal.cautionMatchIndices.includes(partnerAnimalIdx);

    return (
      <div className="flex flex-col gap-5">
        <KundaliLinkStrip />
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1 max-w-3xl">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Chinese 12-Animal Zodiac · Aligned with ${profile.name || 'My Kundali'} (${kundali.birthDateStr})`
                  : `पशु-नामांकित १२-वर्षीय राशि-चक्र · ${profile.name || 'मेरी कुंडली'} (${kundali.birthDateStr}) अनुसार फलादेश`}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Chinese Astrology — ${chineseReport.yearElement.en} ${chineseReport.animal.nameEn} (${chineseReport.animal.hanzi})`
                  : `चीनी ज्योतिष — ${chineseReport.yearElement.hi} ${chineseReport.animal.nameHi} (${chineseReport.animal.hanzi})`}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {customChineseDob !== kundali.birthDateStr && (
                <button
                  type="button"
                  onClick={() => setCustomChineseDob(kundali.birthDateStr)}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                >
                  {isEn ? '↺ My Kundali Date' : '↺ मेरी कुंडली तिथि'}
                </button>
              )}
              <label className="flex items-center gap-2 text-xs">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                  {isEn ? 'Check Any Date:' : 'अन्य जन्म-तिथि जाँचें:'}
                </span>
                <input aria-label="Select date"
                  type="date"
                  value={customChineseDob || kundali.birthDateStr}
                  onChange={(e) => setCustomChineseDob(e.target.value)}
                  className="h-9 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums text-xs"
                />
              </label>
            </div>
          </div>

          {/* 12 Animal Wheel Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
            {CHINESE_ANIMALS.map((animal) => {
              const isMine = animal.index === chineseReport.animal.index;
              const isSelectedPartner = animal.index === partnerAnimalIdx;
              return (
                <button
                  key={animal.index}
                  type="button"
                  onClick={() => setPartnerAnimalIdx(animal.index)}
                  className={`p-3 rounded-md border text-left transition-colors flex flex-col gap-1 ${
                    isMine
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : isSelectedPartner
                        ? 'border-amber-700 dark:border-amber-400 bg-amber-700/8 dark:bg-amber-400/10'
                        : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 hover:border-light-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-light-primary dark:text-dark-primary">
                      {animal.hanzi}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isMine
                        ? isEn
                          ? 'Your Sign'
                          : 'आपकी राशि'
                        : isSelectedPartner
                          ? isEn
                            ? 'Compare'
                            : 'मिलान'
                          : fmt(animal.index + 1)}
                    </span>
                  </div>
                  <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? animal.nameEn : animal.nameHi}
                  </div>
                  <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? animal.fixedElementEn : animal.fixedElementHi}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Compatibility Readout */}
          <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-col gap-0.5">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Compatibility: ${chineseReport.animal.nameEn} (${chineseReport.animal.hanzi}) × ${partnerAnimal.nameEn} (${partnerAnimal.hanzi})`
                  : `पशु-वर्ष सामंजस्य: ${chineseReport.animal.nameHi} (${chineseReport.animal.hanzi}) × ${partnerAnimal.nameHi} (${partnerAnimal.hanzi})`}
              </span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isBestMatch
                  ? isEn
                    ? 'Natural Ally Trio — Effortless mutual understanding, loyalty, and shared momentum.'
                    : 'श्रेष्ठ मित्र-युग्म — स्वाभाविक तालमेल, विश्वास और साझेदारी में उच्च सफलता।'
                  : isCautionMatch
                    ? isEn
                      ? 'Contrasting Rhythms — Requires patient communication and clear role boundaries.'
                      : 'भिन्न स्वभाव-लय — धैर्यपूर्ण संवाद और स्पष्ट भूमिका से ही संबंध मधुर रहते हैं।'
                    : isEn
                      ? 'Balanced Partnership — Steady harmony built through mutual respect and shared routines.'
                      : 'संतुलित संबंध — आपसी सम्मान व व्यावहारिक समझ से स्थायी मित्रता बनती है।'}
              </span>
            </div>
            <span
              className={`font-semibold whitespace-nowrap ${
                isBestMatch
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : isCautionMatch
                    ? 'text-rose-800 dark:text-rose-300'
                    : 'text-amber-800 dark:text-amber-300'
              }`}
            >
              {isBestMatch
                ? isEn
                  ? '● High Harmony (90%)'
                  : '● उत्तम तालमेल (९०%)'
                : isCautionMatch
                  ? isEn
                    ? '▲ Mindful Care (58%)'
                    : '▲ सावधानी आवश्यक (५८%)'
                  : isEn
                    ? '◆ Balanced (76%)'
                    : '◆ संतुलित (७६%)'}
            </span>
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={chineseReport.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 11. टैरो कार्ड (11-CARD MYSTIC DECK · 3-CARD DRAW + TOTA / PARROT PICK)
   * ----------------------------------------------------------------------- */
  const shuffleDeck = () => {
    const copy = [...MYSTIC_TAROT_11_DECK];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeckOrder(copy);
    setDrawnCards([]);
  };

  const handlePickCard = (card: MysticTarotCard) => {
    if (drawnCards.length >= 3) return;
    if (drawnCards.some((d) => d.card.id === card.id)) return;
    const positions: ('past' | 'present' | 'future')[] = ['past', 'present', 'future'];
    const pos = positions[drawnCards.length];
    const isReversed = Math.random() < 0.28;
    setDrawnCards((prev) => [...prev, { position: pos, card, isReversed }]);
  };

  const handleParrotAutoPick = () => {
    if (parrotPicking) return;
    setParrotPicking(true);
    const copy = [...MYSTIC_TAROT_11_DECK];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeckOrder(copy);
    setDrawnCards([]);
    const picked: DrawnTarotCard[] = [
      { position: 'past', card: copy[0], isReversed: Math.random() < 0.25 },
      { position: 'present', card: copy[3], isReversed: Math.random() < 0.25 },
      { position: 'future', card: copy[7], isReversed: Math.random() < 0.25 },
    ];
    window.setTimeout(() => {
      setDrawnCards(picked);
      setParrotPicking(false);
    }, 450);
  };

  return (
    <div className="flex flex-col gap-5">
        <KundaliLinkStrip />
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1 max-w-3xl">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? '11-Card Mystic Tarot Deck · Draw 3 Cards (Past · Present · Future) Manually or via Parrot-Pick (Tota Vidhi)'
                : '११-पत्तों की पारंपरिक टैरो प्रणाली · मन में प्रश्न सोचकर कुल ३ कार्ड चुनें (या पारंपरिक तोता-चयन विधि)'}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Tarot Card 3-Card Destiny Spread' : 'टैरो कार्ड भविष्यवाणी (३-पत्ता भूत · वर्तमान · भविष्य)'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={shuffleDeck}
              className="px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              {isEn ? 'Shuffle 11 Cards' : '११ पत्ते फेंटें'}
            </button>
            <button
              type="button"
              onClick={handleParrotAutoPick}
              disabled={parrotPicking}
              className="px-3.5 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {parrotPicking
                ? isEn
                  ? 'Drawing 3 Cards...'
                  : 'कार्ड निकाले जा रहे हैं...'
                : isEn
                  ? 'Parrot-Pick 3 Cards (Tota Vidhi)'
                  : 'तोता-चयन (३ कार्ड स्वतः निकालें)'}
            </button>
          </div>
        </div>

        {/* Question Input */}
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <input aria-label="Input in Global And Card Oracles View"
            type="text"
            value={tarotQuestion}
            onChange={(e) => setTarotQuestion(e.target.value)}
            placeholder={
              isEn
                ? 'Optional: Type your question silently in mind (e.g., Career change, marriage, new venture)...'
                : 'ऐच्छिक: अपना प्रश्न लिखें (जैसे—करियर बदलाव, नया कार्य, रिश्ता या यात्रा)...'
            }
            className="flex-1 h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
          />
          <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
            {isEn ? `Selected: ${drawnCards.length} / 3` : `चयनित कार्ड: ${fmt(drawnCards.length)} / ३`}
          </span>
        </div>

        {/* 11 Face-Down / Pickable Mystic Cards */}
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2">
          {deckOrder.map((card, idx) => {
            const alreadyDrawn = drawnCards.some((d) => d.card.id === card.id);
            const disabled = alreadyDrawn || drawnCards.length >= 3;
            return (
              <button
                key={card.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePickCard(card)}
                className={`aspect-[2/3] rounded-md border flex flex-col items-center justify-center p-2 transition-transform duration-150 ${
                  alreadyDrawn
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/18 opacity-65'
                    : disabled
                      ? 'border-light-outline-variant/50 dark:border-dark-outline-variant/50 opacity-45 cursor-not-allowed'
                      : 'border-amber-800/40 dark:border-amber-400/40 bg-gradient-to-b from-[#6E091C] to-[#3B0812] text-amber-100 hover:-translate-y-1 cursor-pointer shadow-xs'
                } motion-reduce:transition-none`}
                aria-label={`${isEn ? 'Select Tarot Card' : 'टैरो कार्ड चुनें'} ${idx + 1}`}
              >
                {alreadyDrawn ? (
                  <span className="font-headline text-xs font-bold text-light-primary dark:text-dark-primary">
                    {card.numeral}
                  </span>
                ) : (
                  <>
                    <span className="text-amber-300 text-base">✦</span>
                    <span className="font-mono tabular-nums text-[10px] mt-1 text-amber-100/90">
                      {fmt(idx + 1)}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* 3-Card Reveal Area */}
        {drawnCards.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {drawnCards.map((item) => {
              const posLabel =
                item.position === 'past'
                  ? isEn
                    ? '1. Past (Bhoot)'
                    : '१. भूतकाल (पृष्ठभूमि)'
                  : item.position === 'present'
                    ? isEn
                      ? '2. Present (Vartaman)'
                      : '२. वर्तमान (सक्रिय स्थिति)'
                    : isEn
                      ? '3. Future (Bhavishya)'
                      : '३. भविष्य (आगामी परिणाम)';

              return (
                <div
                  key={item.position}
                  className="rounded-md border border-amber-800/30 dark:border-amber-500/30 bg-[#FBF6EA] dark:bg-[#231D15] p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#734C2F] dark:text-amber-300">
                    <span>{posLabel}</span>
                    <span>
                      {item.isReversed
                        ? isEn
                          ? 'Reversed (Caution)'
                          : 'विपरीत (सावधानी)'
                        : isEn
                          ? 'Upright (Direct)'
                          : 'सीधा (शुभ)'}
                    </span>
                  </div>
                  <div className={item.isReversed ? 'rotate-180 transition-transform' : ''}>
                    <TarotSymbolSvg symbolKey={item.card.symbolKey} color={item.card.accentHex} />
                  </div>
                  <div className="text-center">
                    <div className="font-mono tabular-nums text-xs text-[#734C2F] dark:text-amber-300">
                      {item.card.numeral} · {isEn ? item.card.elementEn : item.card.elementHi}
                    </div>
                    <h3 className="font-headline text-base font-bold text-[#2F1B10] dark:text-amber-100">
                      {isEn ? item.card.nameEn : item.card.nameHi}
                    </h3>
                    <p className="text-[11px] text-[#734C2F] dark:text-amber-200/80">
                      {isEn ? item.card.archetypeEn : item.card.archetypeHi}
                    </p>
                  </div>
                  <p className="text-xs text-[#2F1B10] dark:text-amber-50/90 leading-relaxed border-t border-amber-800/20 dark:border-amber-500/20 pt-2.5">
                    {item.isReversed
                      ? isEn
                        ? item.card.reversedEn
                        : item.card.reversedHi
                      : isEn
                        ? item.card.uprightEn
                        : item.card.uprightHi}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Hold your question calmly in mind and click any 3 cards above—or press “Parrot-Pick 3 Cards” for an instant traditional spread.'
              : 'मन में अपना प्रश्न शांत भाव से सोचें और ऊपर से कोई भी ३ कार्ड चुनें—या तुरंत परिणाम हेतु “तोता-चयन” दबाएँ।'}
          </div>
        )}
      </section>

      {tarotVerdict && (
        <LaymanAnalysisVerdictStrip
          bundle={tarotVerdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      )}
    </div>
  );
};
