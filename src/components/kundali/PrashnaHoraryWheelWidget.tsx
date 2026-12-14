import React, { useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface PrashnaHoraryWheelWidgetProps {
  languageMode: AppLanguageMode;
}

const PRASHNA_SAMPLE_RESULTS: Record<number, { titleHi: string; titleEn: string; lordHi: string; verdictHi: string; auspicious: boolean }> = {
  1: { titleHi: 'अश्विनी नक्षत्र (प्रथम भाव)', titleEn: 'Ashwini (1st House)', lordHi: 'केतु', verdictHi: 'कार्य में शीघ्रता और नई शुरुआत के लिए अत्यंत शुभ संकेत।', auspicious: true },
  10: { titleHi: 'मघा नक्षत्र (दशम भाव)', titleEn: 'Magha (10th House)', lordHi: 'केतु', verdictHi: 'करियर, प्रतिष्ठा और नेतृत्व में बड़ी सफलता का योग।', auspicious: true },
  27: { titleHi: 'रेवती नक्षत्र (अंतिम चरण)', titleEn: 'Revati (27th House)', lordHi: 'बुध', verdictHi: 'यात्रा, व्यापार और आर्थिक मामलों में सुरक्षित व लाभप्रद परिणाम।', auspicious: true },
  54: { titleHi: 'मध्य चक्र संख्या', titleEn: 'Mid Cycle (54)', lordHi: 'शनि', verdictHi: 'धैर्य और निरंतर परिश्रम से ही सफलता मिलेगी। जल्दबाजी से बचें।', auspicious: false },
  108: { titleHi: 'पूर्ण चक्र संख्या (108)', titleEn: 'Sacred Full Circle (108)', lordHi: 'बृहस्पति', verdictHi: 'ईश्वरीय कृपा, पूर्ण सिद्धि और सभी मनोकामनाओं की पूर्ति।', auspicious: true },
};

export const PrashnaHoraryWheelWidget: React.FC<PrashnaHoraryWheelWidgetProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [seedNumber, setSeedNumber] = useState<number>(27);

  const getPrashnaResult = (num: number) => {
    if (PRASHNA_SAMPLE_RESULTS[num]) return PRASHNA_SAMPLE_RESULTS[num];
    const mod = num % 9;
    if (mod === 1 || mod === 5) {
      return {
        titleHi: `प्रश्न संख्या ${num} — शुभ संकेत`,
        titleEn: `Seed #${num} — Auspicious`,
        lordHi: 'सूर्य / बृहस्पति',
        verdictHi: 'प्रश्नकर्ता के अनुकूल परिणाम। सोचे गए कार्य में सफलता मिलेगी।',
        auspicious: true,
      };
    } else if (mod === 3 || mod === 7) {
      return {
        titleHi: `प्रश्न संख्या ${num} — मध्यम फल`,
        titleEn: `Seed #${num} — Moderate Result`,
        lordHi: 'मंगल / शनि',
        verdictHi: 'थोड़ा संघर्ष व विलंब हो सकता है, परंतु अंततः सफलता संभव है।',
        auspicious: true,
      };
    } else {
      return {
        titleHi: `प्रश्न संख्या ${num} — संयم रखें`,
        titleEn: `Seed #${num} — Exercise Caution`,
        lordHi: 'राहु / केतु',
        verdictHi: 'वर्तमान में निर्णय टालना उचित रहेगा। दान व साधना करें।',
        auspicious: false,
      };
    }
  };

  const currentResult = getPrashnaResult(seedNumber);

  return (
    <section className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 sm:p-6 shadow-sm space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {pickLang(languageMode, 'प्रश्न कुण्डली शकुन चक्र', 'Prashna Horary Seed Dial')}
          </span>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Instant Prashna Seed Number (1-108)' : '1 से 108 संख्या द्वारा तत्काल प्रश्न फल'}
          </h2>
        </div>
        <div className="font-mono tabular-nums text-sm font-bold px-3.5 py-1.5 rounded-lg bg-light-primary/15 text-light-primary dark:text-dark-primary">
          {pickLang(languageMode, 'चयनित संख्या:', 'Selected Seed:')} {seedNumber}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Number Picker Slider / Grid */}
        <div className="md:col-span-6 space-y-4 p-5 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/80 dark:bg-dark-surface-container">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>1</span>
              <span className="font-bold text-light-primary dark:text-dark-primary">{pickLang(languageMode, 'अपने मन में प्रश्न रखकर कोई संख्या चुनें', 'Pick any sacred number')}</span>
              <span>108</span>
            </div>
            <input aria-label="Adjust slider in Prashna Horary Wheel Widget"
              type="range"
              min="1"
              max="108"
              step="1"
              value={seedNumber}
              onChange={(e) => setSeedNumber(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer h-2 bg-light-outline-variant dark:bg-dark-outline-variant rounded-lg"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 justify-center pt-2">
            {[1, 9, 27, 45, 54, 72, 81, 108].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSeedNumber(n)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums font-bold transition-colors ${
                  seedNumber === n
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                }`}
              >
                #{n}
              </button>
            ))}
          </div>
        </div>

        {/* Prashna Oracle Result Card */}
        <div className="md:col-span-6 p-5 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/40 space-y-3">
          <div className="flex items-center justify-between border-b border-amber-500/25 pb-2">
            <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? currentResult.titleEn : currentResult.titleHi}
            </h3>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                currentResult.auspicious ? 'bg-emerald-500 text-white' : 'bg-amber-600 text-white'
              }`}
            >
              {currentResult.auspicious ? (isEn ? 'Auspicious' : 'शुभ') : (isEn ? 'Cautious' : 'संयम')}
            </span>
          </div>

          <div className="space-y-1 text-xs font-mono tabular-nums">
            <div>{pickLang(languageMode, 'स्वामी ग्रह / नक्षत्र:', 'Ruling Lord:')} <strong className="font-bold">{currentResult.lordHi}</strong></div>
          </div>

          <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface font-body">
            {currentResult.verdictHi}
          </p>
        </div>
      </div>
    </section>
  );
};
