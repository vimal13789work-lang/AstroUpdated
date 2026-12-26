import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { INDIAN_CITIES } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { calculateCouplePowerDominanceReport } from '../../lib/grahaPowerAndDominance';
import { AshtakootaRadarSvg } from './KundaliChartVisuals';
import { KundaliSynergyMatchRadar } from './KundaliSynergyMatchRadar';
import { NakshatraQuickChecker } from './NakshatraQuickChecker';
import { SmallResultPill } from '../common/SmallResultPill';
import { getGunaMilanDailyGuide } from '../../lib/plainLanguageGuidance';

interface GunaMilanViewProps {
  selectedDate: Date;
  onOpenShareCard?: () => void;
  onOpenAddPartnerModal?: () => void;
  onOpen3DSynastry?: () => void;
}

export const GunaMilanView: React.FC<GunaMilanViewProps> = ({
  selectedDate,
  onOpenShareCard,
  onOpenAddPartnerModal,
  onOpen3DSynastry,
}) => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    selectedPartnerId,
    selectedPartnerProfile,
    selectFamilyProfile,
    selectPartnerProfile,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const hasPartnerSelected = Boolean(selectedPartnerProfile);
  const [milanMode, setMilanMode] = useState<'full' | 'nakshatra'>('full');

  const city1 =
    INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson1.cityId) ?? INDIAN_CITIES[0];
  const city2 =
    INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson2.cityId) ?? INDIAN_CITIES[0];

  const milanReport = useMemo(
    () =>
      calculateAshtakootaMilan(
        {
          name: effectiveMilanPerson1.name,
          birthDateStr: effectiveMilanPerson1.birthDateStr,
          birthTimeStr: effectiveMilanPerson1.birthTimeStr,
          city: city1,
        },
        {
          name: effectiveMilanPerson2.name,
          birthDateStr: effectiveMilanPerson2.birthDateStr,
          birthTimeStr: effectiveMilanPerson2.birthTimeStr,
          city: city2,
        },
        selectedDate
      ),
    [effectiveMilanPerson1, effectiveMilanPerson2, city1, city2, selectedDate]
  );

  const dominanceReport = useMemo(
    () => calculateCouplePowerDominanceReport(milanReport.person1, milanReport.person2),
    [milanReport]
  );

  const handleSwapPartners = () => {
    if (!selectedPartnerId) return;
    const prevPrimary = activeProfileId;
    const prevPartner = selectedPartnerId;
    selectFamilyProfile(prevPartner);
    selectPartnerProfile(prevPrimary);
  };

  // Circular 36-point gauge geometry
  const gaugeR = 54;
  const gaugeCirc = 2 * Math.PI * gaugeR;
  const gaugeFill = (milanReport.totalObtained / 36) * gaugeCirc;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
              {isEn
                ? 'Ashtakoota 36-Guna Compatibility, Detailed Dosha Analysis & Graha Balance'
                : 'अष्टकूट ३६-गुण मिलान, विस्तृत दोष विश्लेषण एवं ग्रह बल संतुलन'}
            </span>
            <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn ? '36-Guna Ashtakoota Milan' : 'कुंडली मिलान (३६-गुण अष्टकूट)'}
            </h1>
          </div>

          {milanMode === 'full' && hasPartnerSelected && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpen3DSynastry && (
                <button
                  type="button"
                  onClick={onOpen3DSynastry}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary dark:bg-dark-primary text-label-md text-light-on-primary dark:text-dark-on-primary hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    layers
                  </span>
                  <span>{isEn ? 'Overlay in 3D' : '३D मिलान देखें'}</span>
                </button>
              )}
              {onOpenShareCard && (
                <button
                  type="button"
                  onClick={onOpenShareCard}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-label-md text-light-primary dark:text-dark-primary hover:bg-light-primary/15 dark:hover:bg-dark-primary/25 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    auto_awesome_mosaic
                  </span>
                  <span>{isEn ? 'Share Milan Card' : 'गुण मिलान कार्ड'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSwapPartners}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">swap_horiz</span>
                <span>{isEn ? 'Swap Var / Vadhu' : 'वर / वधू अदला-बदली'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Mode Switcher: Full Birth Chart Milan vs Quick Nakshatra Checker */}
        <div
          role="tablist"
          aria-label={isEn ? 'Compatibility mode' : 'मिलान विधि'}
          className="inline-flex flex-wrap items-center gap-1.5 self-start p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
        >
          <button
            type="button"
            role="tab"
            aria-selected={milanMode === 'full'}
            onClick={() => setMilanMode('full')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-label-md font-medium transition-colors whitespace-nowrap shrink-0 ${
              milanMode === 'full'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              favorite
            </span>
            <span>{isEn ? 'Full Birth Chart Milan' : 'पूर्ण कुंडली मिलान'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={milanMode === 'nakshatra'}
            onClick={() => setMilanMode('nakshatra')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded text-label-md font-medium transition-colors whitespace-nowrap shrink-0 ${
              milanMode === 'nakshatra'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              stars
            </span>
            <span>
              {isEn ? 'Quick Nakshatra & Dosha Checker' : 'त्वरित नक्षत्र व दोष परीक्षक'}
            </span>
          </button>
        </div>
      </section>

      {milanMode === 'nakshatra' ? (
        <NakshatraQuickChecker onSwitchToFullMilan={() => setMilanMode('full')} />
      ) : !hasPartnerSelected ? (
        /* Empty State when Partner Dropdown is Blank ("Select Partner") */
        <section className="rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-8 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              favorite
            </span>
          </div>
          <div className="max-w-md flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Select a Partner to Match Kundali' : 'कुंडली मिलान के लिए साथी चुनें'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Primary User is set to "${effectiveMilanPerson1.name}". Choose a saved horoscope from the "Select Partner" dropdown in the top bar, add a new partner, or run a quick Nakshatra check without exact birth time.`
                : `प्राथमिक कुंडली "${effectiveMilanPerson1.name}" चुनी गई है। कृपया ऊपर दिए गए "साथी चुनें" ड्रॉपडाउन से सहेजी गई कुंडली चुनें, नया साथी जोड़ें, या बिना जन्म समय के त्वरित नक्षत्र मिलान करें।`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onOpenAddPartnerModal && (
              <button
                type="button"
                onClick={onOpenAddPartnerModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span>{isEn ? 'Add Partner Horoscope' : 'नया मिलान साथी जोड़ें'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMilanMode('nakshatra')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-light-primary/50 dark:border-dark-primary/50 bg-light-primary/8 dark:bg-dark-primary/14 text-light-primary dark:text-dark-primary text-label-md font-medium hover:bg-light-primary/15 dark:hover:bg-dark-primary/20 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                stars
              </span>
              <span>
                {isEn
                  ? 'Quick Nakshatra Checker (No Birth Time)'
                  : 'त्वरित नक्षत्र मिलान (बिना जन्म समय)'}
              </span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Compact Matched Couple Summary Strip (Synced with Top Dropdowns) */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-1.5">
              <span className="text-label-sm text-light-primary dark:text-dark-primary uppercase font-semibold">
                {isEn ? 'One (Primary Account / Var)' : 'पहला (प्राथमिक खाता / वर)'}
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {effectiveMilanPerson1.name}
              </h2>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {effectiveMilanPerson1.birthDateStr} · {effectiveMilanPerson1.birthTimeStr} ·{' '}
                {isEn ? city1.nameEn : city1.nameHi}
              </p>
              <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary">
                {milanReport.person1.avakahada.janmaRashiHi} ·{' '}
                {milanReport.person1.avakahada.janmaNakshatraHi} ·{' '}
                {milanReport.person1.avakahada.nadiHi} · {milanReport.person1.avakahada.ganaHi}
              </p>
            </article>

            <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-1.5">
              <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase font-semibold">
                {isEn ? 'Second (Partner / Vadhu)' : 'दूसरा (जीवनसाथी / वधू)'}
              </span>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {effectiveMilanPerson2.name}
              </h2>
              <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {effectiveMilanPerson2.birthDateStr} · {effectiveMilanPerson2.birthTimeStr} ·{' '}
                {isEn ? city2.nameEn : city2.nameHi}
              </p>
              <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary">
                {milanReport.person2.avakahada.janmaRashiHi} ·{' '}
                {milanReport.person2.avakahada.janmaNakshatraHi} ·{' '}
                {milanReport.person2.avakahada.nadiHi} · {milanReport.person2.avakahada.ganaHi}
              </p>
            </article>
          </section>

      {/* Score Gauge + Radar Chart (12-Col Split) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        <article className="lg:col-span-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            <svg viewBox="0 0 140 140" className="w-36 h-36 shrink-0" role="img" aria-label="36-Guna score gauge">
              <circle
                cx="70"
                cy="70"
                r={gaugeR}
                fill="none"
                className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
                strokeWidth="12"
              />
              <circle
                cx="70"
                cy="70"
                r={gaugeR}
                fill="none"
                className="stroke-light-primary dark:stroke-dark-primary"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${gaugeFill} ${gaugeCirc}`}
                transform="rotate(-90 70 70)"
              />
              <text
                x="70"
                y="66"
                textAnchor="middle"
                className="fill-light-on-surface dark:fill-dark-on-surface font-mono tabular-nums text-[22px] font-bold"
              >
                {milanReport.totalObtained}
              </text>
              <text
                x="70"
                y="84"
                textAnchor="middle"
                className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-mono tabular-nums text-[11px]"
              >
                / 36 {isEn ? 'Gunas' : 'गुण'}
              </text>
            </svg>

            <div className="flex flex-col gap-gutter-xs items-start">
              <SmallResultPill
                measured
                percentage={milanReport.percentage}
                label={isEn ? 'Compatibility' : 'अनुकूलता'}
                calculationReasonHi={`अष्टकूट गुण मिलान: ३६ गुणों में से ${milanReport.totalObtained} गुण प्राप्त हुए। शास्त्रीय अनुपात (${milanReport.totalObtained} / ३६ × १००) = ${milanReport.percentage}% अनुकूलता।`}
                calculationReasonEn={`Ashtakoota Guna Milan: Obtained ${milanReport.totalObtained} of 36 gunas. Classical ratio (${milanReport.totalObtained} / 36 × 100) = ${milanReport.percentage}% compatibility.`}
                calculationFormula={`(${milanReport.totalObtained} / 36) × 100 = ${milanReport.percentage}%`}
                contextTitleHi="अष्टकूट गुण मिलान (३६ गुण)"
                contextTitleEn="Ashtakoota Milan (36 Gunas)"
                showProgressBar={false}
              />
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {milanReport.verdictTitleHi}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {milanReport.verdictSummaryHi}
              </p>
              {(() => {
                const milanGuide = getGunaMilanDailyGuide(
                  milanReport.totalObtained,
                  milanReport.manglikComparison.compatible
                );
                return (
                  <div className="mt-1 rounded border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-2.5 text-xs leading-snug flex flex-col gap-1">
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? milanGuide.plainMeaningEn : milanGuide.plainMeaningHi}
                    </span>
                    <span className="text-light-tertiary dark:text-dark-tertiary font-medium">
                      <strong>{isEn ? 'Daily Harmony Tip: ' : 'दैनिक सामंजस्य सूत्र: '}</strong>
                      {isEn ? milanGuide.dailyLifeStepEn : milanGuide.dailyLifeStepHi}
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Manglik Comparison Strip */}
          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {milanReport.manglikComparison.verdictTitleHi}
              </span>
              <span
                className={`font-mono tabular-nums text-label-sm font-semibold ${
                  milanReport.manglikComparison.compatible
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : 'text-light-secondary dark:text-dark-secondary'
                }`}
              >
                {milanReport.manglikComparison.compatible
                  ? isEn ? 'Compatible' : 'अनुकूल'
                  : isEn ? 'Review' : 'विचारणीय'}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {milanReport.manglikComparison.explanationHi}
            </p>
            <PlainMeaning reading={milanReport.manglikComparison.plain} />
          </div>
        </article>

        <article className="lg:col-span-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '8-Koota Compatibility Radar' : 'अष्टकूट संतुलन रडार'}
            </h2>
            <span className="font-mono tabular-nums text-mono-sm text-light-secondary dark:text-dark-secondary">
              {isEn ? '8 Dimensions' : '८ कूट'}
            </span>
          </header>
          <AshtakootaRadarSvg kootas={milanReport.kootas} useEnglish={isEn} />
        </article>
      </section>

      {/* 8-Koota Breakdown & Parihar Table */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <header className="border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Ashtakoota Breakdown & Dosha Parihar Notes' : 'अष्टकूट विस्तृत तालिका एवं परिहार विश्लेषण'}
          </h2>
        </header>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Ashtakoota Guna Milan compatibility table" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                <th scope="col" className="py-2 pr-gutter-sm font-medium">{isEn ? 'Koota' : 'कूट'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{milanReport.person1.name}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{milanReport.person2.name}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'Score' : 'अंक'}</th>
                <th scope="col" className="py-2 pl-gutter-sm font-medium">{isEn ? 'Status & Parihar' : 'स्थिति व परिहार'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-sm">
              {milanReport.kootas.map((k) => (
                <tr key={k.id}>
                  <td className="py-2.5 pr-gutter-sm align-top whitespace-nowrap">
                    <span className="font-title font-medium text-light-on-surface dark:text-dark-on-surface block">
                      {k.nameHi}
                    </span>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {k.domainHi}
                    </span>
                  </td>
                  <td className="py-2.5 px-gutter-sm align-top whitespace-nowrap">{k.person1ValueHi}</td>
                  <td className="py-2.5 px-gutter-sm align-top whitespace-nowrap">{k.person2ValueHi}</td>
                  <td className="py-2.5 px-gutter-sm align-top font-mono tabular-nums whitespace-nowrap font-semibold">
                    {k.obtained} / {k.maxPoints}
                  </td>
                  <td className="py-2.5 pl-gutter-sm align-top">
                    <span
                      className={`text-label-md font-medium block ${
                        k.status === 'uttam' || k.status === 'parihar'
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : k.status === 'dosh'
                            ? 'text-light-error dark:text-dark-error'
                            : 'text-light-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {k.statusLabelHi}
                    </span>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {k.pariharNoteHi ?? k.explanationHi}
                    </p>
                    <PlainMeaning reading={k.plain} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Graha Power & Life-Field Dominance Balance */}
      {!isHidden('graha-power') && (
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Graha Power & Partnership Dynamics' : 'ग्रह बल एवं दांपत्य ऊर्जा संतुलन'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dominanceReport.householdBossHeadlineHi}
            </p>
          </div>
          <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
            {dominanceReport.energyMatchPct}% {isEn ? 'Energy Sync' : 'ऊर्जा तालमेल'}
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {dominanceReport.lifeFields.map((field) => (
            <div
              key={field.id}
              className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {field.titleHi}
                </span>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary">
                  {field.leaderLabelHi}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm text-mono-sm font-mono tabular-nums">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="truncate">{dominanceReport.person1Name}</span>
                    <span>{field.person1Score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${field.person1Score}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="truncate">{dominanceReport.person2Name}</span>
                    <span>{field.person2Score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-tertiary dark:bg-dark-tertiary"
                      style={{ width: `${field.person2Score}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {field.effectHi}
              </p>
            </div>
          ))}
        </div>
      </section>

      )}

      {/* Interactive Kundali Synergy Match Radar */}
      <KundaliSynergyMatchRadar languageMode={languageMode} milanReport={milanReport} />
        </>
      )}
    </div>
  );
};
