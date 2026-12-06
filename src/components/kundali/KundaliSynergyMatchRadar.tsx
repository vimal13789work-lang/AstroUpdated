import React, { useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface KundaliSynergyMatchRadarProps {
  languageMode: AppLanguageMode;
}

const KAKOOTA_CHECKPOINTS = [
  { nameHi: 'वर्ण (Varna)', max: 1, score: 1, descHi: 'आध्यात्मिक व मानसिक विकास का समन्वय' },
  { nameHi: 'वश्य (Vashya)', max: 2, score: 2, descHi: 'पारस्परिक आकर्षण व प्रभाव' },
  { nameHi: 'तारा (Tara)', max: 3, score: 2.5, descHi: 'जन्म नक्षत्र अनुकूलता व भाग्य' },
  { nameHi: 'योनि (Yoni)', max: 4, score: 3, descHi: 'शारीरिक व जैविक स्वभाव मेल' },
  { nameHi: 'ग्रह मैत्री (Graha Maitri)', max: 5, score: 4, descHi: 'मानसिक दृष्टिकोण व मित्रता' },
  { nameHi: 'गण (Gana)', max: 6, score: 5, descHi: 'स्वभाव (देव, मनुष्य, राक्षस) सामंजस्य' },
  { nameHi: 'भकूट (Bhakoot)', max: 7, score: 7, descHi: 'प्रेम, परिवार व आर्थिक सुख' },
  { nameHi: 'नाड़ी (Nadi)', max: 8, score: 8, descHi: 'स्वास्थ्य, संतान सुख व ऊर्जा चक्र' },
];

export const KundaliSynergyMatchRadar: React.FC<KundaliSynergyMatchRadarProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [partnerName, setPartnerName] = useState(isEn ? 'Ananya' : 'अनन्या');
  const [partnerRashi, setPartnerRashi] = useState(isEn ? 'Vrishabha (Taurus)' : 'वृषभ राशि');

  const totalScore = KAKOOTA_CHECKPOINTS.reduce((acc, c) => acc + c.score, 0);
  const maxScore = 36;
  const matchPercentage = Math.round((totalScore / maxScore) * 100);

  return (
    <section className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 sm:p-6 shadow-sm space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {pickLang(languageMode, 'अष्टकूट गुण मिलान रडार', 'Ashtakoota Synergy Match Radar')}
          </span>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Kundali Synergy & 36-Point Compatibility' : 'कुण्डली मिलान व ३६ गुण समन्वय रडार'}
          </h2>
        </div>
        <div className="font-mono text-base font-extrabold px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md">
          {totalScore} / 36 ({matchPercentage}%)
        </div>
      </header>

      {/* Partner Config inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/80 dark:bg-dark-surface-container">
        <div className="space-y-1">
          <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'साथी का नाम', "Partner's Name")}
          </label>
          <input
            type="text"
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'साथी की चन्द्र राशि', "Partner's Moon Sign")}
          </label>
          <input
            type="text"
            value={partnerRashi}
            onChange={(e) => setPartnerRashi(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold"
          />
        </div>
      </div>

      {/* 8 Ashtakoota Checkpoints Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {KAKOOTA_CHECKPOINTS.map((item) => {
          const pct = Math.round((item.score / item.max) * 100);
          return (
            <article
              key={item.nameHi}
              className="p-4 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {item.nameHi}
                </h3>
                <span className="font-mono text-xs font-bold text-pink-600 dark:text-pink-400">
                  {item.score} / {item.max}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {item.descHi}
              </p>
              <div className="w-full h-1.5 rounded-full bg-light-outline-variant/60 dark:bg-dark-outline-variant/60 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-pink-500 to-purple-600" style={{ width: `${pct}%` }} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
