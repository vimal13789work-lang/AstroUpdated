import { PlainMeaning } from '../common/PlainMeaning';
import { analyzeLagnaFunctionalNature } from '../../lib/advancedParashariEngine';
import { buildLagnaGemstoneAndRudrakshaSummary } from '../../lib/kundaliFullPdfExtraPages';
import { plainGemstone, plainRudraksha } from '../../lib/plainReading';
import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useToast } from '../../context/ToastContext';

export const GemstoneRemedyView: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { kundali } = useUserProfile();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';

  const lagnaRashi = kundali.lagnaRashiNameHi;
  // कौन-सा रत्न इस कुंडली के लिए है, यह रत्न वाला इंजन तय करता है
  const gemSlots = useMemo(
    () => buildLagnaGemstoneAndRudrakshaSummary(kundali, analyzeLagnaFunctionalNature(kundali)),
    [kundali]
  );

  const handleShareReport = async () => {
    const text = isEn
      ? `AstroPI Vedic Gemstone & Rudraksha Guide: Native ${kundali.name || 'Primary Profile'}, Lagna: ${lagnaRashi}. ${gemSlots.map((g) => `${g.roleEn}: ${g.gemEn}`).join('; ')}.`
      : `AstroPI वैदिक रत्न व रुद्राक्ष संदर्शिका: जातक ${kundali.name || 'मुख्य जातक'}, लग्न राशि: ${lagnaRashi}. ${gemSlots.map((g) => `${g.roleHi}: ${g.gemHi}`).join('; ')}।`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'AstroPI Gemstone & Remedies', text });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(
        isEn
          ? 'Gemstone & remedies report copied to clipboard!'
          : 'रत्न व उपाय रिपोर्ट क्लिपबोर्ड पर कॉपी हो गई है!',
        'success'
      );
    } catch {
      showToast(
        isEn
          ? 'Unable to access clipboard on this device.'
          : 'इस डिवाइस पर क्लिपबोर्ड उपलब्ध नहीं है।',
        'error'
      );
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Gemstone, Rudraksha & Remedy Prescription' : 'रत्न, रुद्राक्ष और उपाय संदर्शिका'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Personalized Astrological Remedies' : 'लग्न एवं कुंडली आधारित वैदिक रत्न व उपाय'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? `Lagna: ${lagnaRashi}` : `लग्न राशि: ${lagnaRashi} (${kundali.name || 'जातक'})`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleShareReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-90 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">share</span>
          <span>{isEn ? 'Share Report' : 'रिपोर्ट शेयर करें'}</span>
        </button>
      </section>

      {/* Gemstones Section */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {isEn ? 'Gemstones for your chart' : 'आपकी कुंडली के हिसाब से रत्न'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {gemSlots.map((item) => (
            <article
              key={item.planetKey}
              className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                  {isEn ? item.planetEn : item.planetHi}
                </span>
                <span className="material-symbols-outlined text-light-primary dark:text-dark-primary text-[20px]" aria-hidden="true">
                  diamond
                </span>
              </div>
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? item.gemEn : item.gemHi}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-body-sm pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">धातु (Metal)</span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? item.metalEn : item.metalHi}</strong>
                </div>
                <div>
                  <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">धारण दिन</span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? item.dayEn : item.dayHi}</strong>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                {isEn ? item.roleEn : item.roleHi} · {isEn ? item.fingerEn : item.fingerHi}
              </p>
              <PlainMeaning reading={plainGemstone(item.planetKey, gemSlots)} />
            </article>
          ))}
        </div>
      </section>

      {/* Rudraksha Section */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {isEn ? 'Rudraksha Mala Prescription' : 'रुद्राक्ष धारण एवं महत्व'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {gemSlots.filter((g) => g.tone === 'benefic').map((r) => (
            <article
              key={r.planetKey}
              className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                  {isEn ? `Lord: ${r.planetEn}` : `स्वामी: ${r.planetHi}`}
                </span>
                <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[20px]" aria-hidden="true">
                  eco
                </span>
              </div>
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? r.rudrakshaEn : `${r.rudrakshaHi} रुद्राक्ष`}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                {isEn ? r.roleEn : r.roleHi}
              </p>
              <PlainMeaning reading={plainRudraksha(r.planetKey)} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
