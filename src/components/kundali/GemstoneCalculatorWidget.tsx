import React from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface GemstoneCalculatorWidgetProps {
  languageMode: AppLanguageMode;
}

type GemPlanetKey = 'surya' | 'chandra' | 'mangal' | 'budha' | 'guru' | 'shukra' | 'shani';

export const GemstoneCalculatorWidget: React.FC<GemstoneCalculatorWidgetProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [weightKg, setWeightKg] = React.useState(65);
  const [selectedPlanet, setSelectedPlanet] = React.useState<GemPlanetKey>('guru');

  const gemData: Record<GemPlanetKey, { nameHi: string; gemEn: string; metal: string; finger: string; day: string; ratchat: number }> = {
    guru: { nameHi: 'पुष्पराज (Yellow Sapphire)', gemEn: 'Yellow Sapphire', metal: 'स्वर्ण (Gold)', finger: 'तर्जनी (Index Finger)', day: 'गुरुवार (Thursday)', ratchat: Math.max(2.5, Number((weightKg / 10).toFixed(1))) },
    shani: { nameHi: 'नीलम (Blue Sapphire)', gemEn: 'Blue Sapphire', metal: 'अष्टधातु / चाँदी (Silver/Iron)', finger: 'मध्यमा (Middle Finger)', day: 'शनिवार (Saturday)', ratchat: Math.max(3.0, Number((weightKg / 12).toFixed(1))) },
    surya: { nameHi: 'माणिक्य (Ruby)', gemEn: 'Ruby', metal: 'स्वर्ण (Gold)', finger: 'अनामिका (Ring Finger)', day: 'रविवार (Sunday)', ratchat: Math.max(3.0, Number((weightKg / 12).toFixed(1))) },
    chandra: { nameHi: 'मोती (Pearl)', gemEn: 'Natural Pearl', metal: 'चाँदी (Silver)', finger: 'कनिष्ठिका (Little Finger)', day: 'सोमवार (Monday)', ratchat: Math.max(4.0, Number((weightKg / 10).toFixed(1))) },
    mangal: { nameHi: 'मूंगा (Red Coral)', gemEn: 'Red Coral', metal: 'तांबा / स्वर्ण (Copper/Gold)', finger: 'अनामिका (Ring Finger)', day: 'मंगलवार (Tuesday)', ratchat: Math.max(4.0, Number((weightKg / 10).toFixed(1))) },
    budha: { nameHi: 'पन्ना (Emerald)', gemEn: 'Emerald', metal: 'स्वर्ण / चाँदी (Gold/Silver)', finger: 'कनिष्ठिका (Little Finger)', day: 'बुधवार (Wednesday)', ratchat: Math.max(3.0, Number((weightKg / 12).toFixed(1))) },
    shukra: { nameHi: 'हीरा / ओपल (Diamond)', gemEn: 'Diamond / Opal', metal: 'प्लैटिनम / चाँदी (Platinum/Silver)', finger: 'तर्जनी / अनामिका', day: 'शुक्रवार (Friday)', ratchat: Math.max(1.5, Number((weightKg / 15).toFixed(1))) },
  };

  const current = gemData[selectedPlanet];

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] via-light-surface-container-lowest to-yellow-500/[0.04] dark:from-amber-950/30 dark:via-dark-surface-container-low dark:to-yellow-950/20 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">diamond</span>
          </span>
          <div>
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'रत्न भार व धातु कैलकुलेटर', 'Gemstone Carat & Metal Calculator')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'शरीर के वजन और ग्रह के अनुसार सटीक रत्न वजन', 'Precise gemstone carat weight based on body weight')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label htmlFor="gem-planet-select" className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface block mb-1">
              {isEn ? 'Select Planetary Gemstone' : 'ग्रह रत्न चुनें'}
            </label>
            <select
              id="gem-planet-select"
              value={selectedPlanet}
              onChange={(e) => setSelectedPlanet(e.target.value as GemPlanetKey)}
              className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="guru">गुरु · पुष्पराज (Yellow Sapphire)</option>
              <option value="shani">शनि · नीलम (Blue Sapphire)</option>
              <option value="surya">सूर्य · माणिक्य (Ruby)</option>
              <option value="chandra">चन्द्र · मोती (Pearl)</option>
              <option value="mangal">मंगल · मूंगा (Red Coral)</option>
              <option value="budha">बुध · पन्ना (Emerald)</option>
              <option value="shukra">शुक्र · हीरा / ओपल (Diamond)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium mb-1">
              <label htmlFor="gem-body-weight" className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Body Weight (Kg)' : 'शरीर का वजन (किग्रा)'}</label>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">{weightKg} Kg</span>
            </div>
            <input
              id="gem-body-weight"
              type="range"
              min={40}
              max={120}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              aria-label={isEn ? 'Body weight in kilograms' : 'शरीर का वजन किलोग्राम में'}
              className="w-full accent-amber-500"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/40 flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              {isEn ? 'Recommended Gemstone' : 'संस्तुत रत्न विवरण'}
            </span>
            <div className="font-headline font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
              {current.nameHi}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <div className="p-2 rounded-lg bg-black/5 dark:bg-white/10">
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">{isEn ? 'Carat Weight' : 'रत्न वजन'}</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">{current.ratchat} Rati / Carats</span>
            </div>
            <div className="p-2 rounded-lg bg-black/5 dark:bg-white/10">
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">{isEn ? 'Metal' : 'धातु'}</span>
              <span className="font-bold">{current.metal}</span>
            </div>
            <div className="p-2 rounded-lg bg-black/5 dark:bg-white/10">
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">{isEn ? 'Finger' : 'धारण अंगुली'}</span>
              <span className="font-bold">{current.finger}</span>
            </div>
            <div className="p-2 rounded-lg bg-black/5 dark:bg-white/10">
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">{isEn ? 'Auspicious Day' : 'वार'}</span>
              <span className="font-bold">{current.day}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
