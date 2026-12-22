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
      ? `AstroPI Vedic Gemstone & Rudraksha Guide: Native ${kundali.name || 'Primary Profile'}, Lagna: ${lagnaRashi}. Recommended remedies: Ruby, Yellow Sapphire, Blue Sapphire, Pearl & Rudraksha.`
      : `AstroPI वैदिक रत्न व रुद्राक्ष संदर्शिका: जातक ${kundali.name || 'मुख्य जातक'}, लग्न राशि: ${lagnaRashi}. अनुकूल रत्न: माणिक्य, पुखराज, नीलम, मोती। रुद्राक्ष व वैदिक उपाय।`;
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

  const gemstoneRecommendations = [
    {
      planetKey: 'sun' as const,
      planetHi: 'सूर्य (Sun)',
      gemHi: 'माणिक्य (Ruby)',
      metalHi: 'स्वर्ण (Gold)',
      fingerHi: 'अनामिका (Ring Finger)',
      dayHi: 'रविवार (प्रातः काल)',
      descHi: 'आत्मा, आत्मविश्वास, नेतृत्व और यश की वृद्धि के लिए।',
    },
    {
      planetKey: 'moon' as const,
      planetHi: 'चन्द्रमा (Moon)',
      gemHi: 'मोती (Pearl) / चन्द्रमणि',
      metalHi: 'चांदी (Silver)',
      fingerHi: 'कनिष्ठिका (Little Finger)',
      dayHi: 'सोमवार (शुक्ल पक्ष)',
      descHi: 'मानसिक शांति, भावनात्मक स्थिरता और मनःस्वास्थ्य के लिए।',
    },
    {
      planetKey: 'jupiter' as const,
      planetHi: 'बृहस्पति (Jupiter)',
      gemHi: 'पुखराज (Yellow Sapphire)',
      metalHi: 'स्वर्ण (Gold)',
      fingerHi: 'तर्जनी (Index Finger)',
      dayHi: 'गुरुवार (प्रातः काल)',
      descHi: 'ज्ञान, विवेक, सौभाग्य, धन और संतान सुख के लिए।',
    },
    {
      planetKey: 'venus' as const,
      planetHi: 'शुक्र (Venus)',
      gemHi: 'हीरा (Diamond) / ओपल',
      metalHi: 'चांदी / प्लेटिनम',
      fingerHi: 'मध्यमा / तर्जनी',
      dayHi: 'शुक्रवार',
      descHi: 'कला, आकर्षण, सुख-सुविधा और वैवाहिक सौहार्द के लिए।',
    },
    {
      planetKey: 'saturn' as const,
      planetHi: 'शनि (Saturn)',
      gemHi: 'नीलम (Blue Sapphire - ज्योतिषी सलाह अनिवार्य)',
      metalHi: 'लोहा / अष्टधातु',
      fingerHi: 'मध्यमा (Middle Finger)',
      dayHi: 'शनिवार (सायंकाल)',
      descHi: 'कर्म निष्ठा, अनुशासन और दीर्घायु के लिए।',
    },
  ];

  const rudrakshaRecommendations = [
    {
      mukhiHi: 'एकामुखी रुद्राक्ष',
      planetKey: 'sun' as const,
      rulingPlanetHi: 'सूर्य',
      benefitHi: 'आध्यात्मिक चेतना, एकाग्रता और आत्म-साक्षात्कार के लिए।',
    },
    {
      mukhiHi: 'पंचमुखी रुद्राक्ष',
      planetKey: 'jupiter' as const,
      rulingPlanetHi: 'बृहस्पति',
      benefitHi: 'सर्वसामान्य स्वास्थ्य, मानसिक शांति और ज्ञान प्राप्ति के लिए।',
    },
    {
      mukhiHi: 'त्रिमुखी रुद्राक्ष',
      planetKey: 'mars' as const,
      rulingPlanetHi: 'मंगल',
      benefitHi: 'आत्मविश्वास, ऊर्जा, पराक्रम और भयमुक्ति के लिए।',
    },
  ];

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
          {isEn ? 'Recommended Gemstones (Ratna)' : 'अनुकूल रत्न संदर्शिका'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {gemstoneRecommendations.map((item, idx) => (
            <article
              key={idx}
              className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                  {item.planetHi}
                </span>
                <span className="material-symbols-outlined text-light-primary dark:text-dark-primary text-[20px]" aria-hidden="true">
                  diamond
                </span>
              </div>
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {item.gemHi}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-body-sm pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">धातु (Metal)</span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{item.metalHi}</strong>
                </div>
                <div>
                  <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">धारण दिन</span>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{item.dayHi}</strong>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                {item.descHi}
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
          {rudrakshaRecommendations.map((r, idx) => (
            <article
              key={idx}
              className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                  स्वामी: {r.rulingPlanetHi}
                </span>
                <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[20px]" aria-hidden="true">
                  eco
                </span>
              </div>
              <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {r.mukhiHi}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                {r.benefitHi}
              </p>
              <PlainMeaning reading={plainRudraksha(r.planetKey)} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
