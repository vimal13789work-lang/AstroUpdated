import React, { useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3RatnaVidyaConsultationProps {
  languageMode: AppLanguageMode;
}

export const D3RatnaVidyaConsultation: React.FC<D3RatnaVidyaConsultationProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [sensitivitySlider, setSensitivitySlider] = useState(85);

  const gems = [
    { nameHi: 'पुष्पराज (Yellow Sapphire)', planet: 'Guru (Jupiter)', score: Math.min(100, Math.round(92 * (sensitivitySlider / 100))), descHi: 'भाग्येश व धनेश गुरु हेतु सर्वोत्तम रत्न। धन व ज्ञान वृद्धि कारक।' },
    { nameHi: 'नीलम (Blue Sapphire)', planet: 'Shani (Saturn)', score: Math.min(100, Math.round(78 * (sensitivitySlider / 100))), descHi: 'कर्मेश व लाभेश शनि हेतु। (विशेष ज्योतिषीय परामर्श उपरांत धारण करें)।' },
    { nameHi: 'माणिक्य (Ruby)', planet: 'Surya (Sun)', score: Math.min(100, Math.round(85 * (sensitivitySlider / 100))), descHi: 'यश, मान-प्रतिष्ठा व प्रशासनिक बल हेतु सूर्य का रत्न।' },
  ];

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] via-light-surface-container-lowest dark:via-dark-surface-container-low to-yellow-500/[0.04] p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">verified_user</span>
          </span>
          <div>
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'रत्न-विद्या ज्योतिषीय परामर्श कार्ड', 'Ratna-Vidya Gemstone Consultation')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'लग्न व महादशा के आधार पर संस्तुत रत्न व अनुकूलता स्कोर', 'Gemstone recommendations with interactive suitability score')}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold mb-1">
            <span className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Consultation Sensitivity Index' : 'परामर्श संवेदनशीलता सूचकांक'}</span>
            <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">{sensitivitySlider}%</span>
          </div>
          <input
            type="range"
            min={40}
            max={100}
            value={sensitivitySlider}
            onChange={(e) => setSensitivitySlider(Number(e.target.value))}
            aria-label={isEn ? 'Consultation Sensitivity Index' : 'परामर्श संवेदनशीलता सूचकांक'}
            className="w-full accent-amber-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          {gems.map((g, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/30 space-y-2 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-800 dark:text-amber-300">{g.planet}</span>
                  <span className="font-mono tabular-nums font-extrabold text-amber-600 dark:text-amber-400">
                    {g.score}% {isEn ? 'Match' : 'अनुकूल'}
                  </span>
                </div>
                <h4 className="font-headline font-bold text-sm text-light-on-surface dark:text-dark-on-surface">{g.nameHi}</h4>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{g.descHi}</p>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${g.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
