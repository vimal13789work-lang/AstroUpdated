import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildMasterAstrologerConsultation,
  type MaleficPrecautionItem,
  type ReadingTone,
} from '../../lib/masterAstrologerReading';
import { AcharyaAudioButton } from '../common/AcharyaAudioButton';
import { JyotishTermTooltip } from '../common/JyotishTermTooltip';

type DeskTabId = 'overview' | 'planets' | 'nakshatra' | 'houses' | 'drishti-precautions';

function getToneGlyph(tone: ReadingTone): string {
  if (tone === 'benefic') return '●';
  if (tone === 'malefic') return '▲';
  return '◆';
}

function getToneTextClass(tone: ReadingTone): string {
  if (tone === 'benefic') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tone === 'malefic') return 'text-light-error dark:text-dark-error';
  return 'text-light-secondary dark:text-dark-secondary';
}

function getSeverityMeta(severity: MaleficPrecautionItem['severity'], isEn: boolean) {
  if (severity === 'high') {
    return {
      glyph: '▲',
      label: isEn ? 'High Attention' : 'विशेष सावधानी',
      textClass: 'text-light-error dark:text-dark-error',
      borderClass: 'border-light-error/40 dark:border-dark-error/40',
    };
  }
  if (severity === 'moderate') {
    return {
      glyph: '◆',
      label: isEn ? 'Moderate Watch' : 'मध्यम सतर्कता',
      textClass: 'text-light-secondary dark:text-dark-secondary',
      borderClass: 'border-light-secondary/40 dark:border-dark-secondary/40',
    };
  }
  return {
    glyph: '●',
    label: isEn ? 'Gentle Care' : 'सामान्य सजगता',
    textClass: 'text-light-primary dark:text-dark-primary',
    borderClass: 'border-light-outline-variant dark:border-dark-outline-variant',
  };
}

export const MasterAstrologerDeskCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
    completedRemedyIds,
    toggleCompletedRemedyId,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const [activeTab, setActiveTab] = useState<DeskTabId>('overview');
  const [selectedPlanetIdx, setSelectedPlanetIdx] = useState<number>(0);
  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const consultation = useMemo(
    () =>
      buildMasterAstrologerConsultation({
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
      }),
    [kundali, transitKundali, doshReport, yogasReport, ashtakavargaReport, dasha]
  );

  const selectedPlanet = consultation.planets[selectedPlanetIdx] ?? consultation.planets[0];
  const selectedHouse =
    consultation.houses.find((h) => h.houseNumber === selectedHouseNum) ?? consultation.houses[0];

  const handleCopyBrief = async () => {
    const b = consultation.executiveBrief;
    const text = isEn
      ? `${b.headlineEn}\n\n${b.openingEn}\n\nLife Blueprint: ${b.lifeBlueprintEn}\n\nGolden Rule Now: ${b.goldenRuleNowEn}\n\nStrongest Engine: ${b.strongestEngineEn}\nPrimary Watch-Point: ${b.primaryWatchPointEn}`
      : `${b.headlineHi}\n\n${b.openingHi}\n\nजीवन सूत्र: ${b.lifeBlueprintHi}\n\nवर्तमान स्वर्ण नियम: ${b.goldenRuleNowHi}\n\nमुख्य शक्ति: ${b.strongestEngineHi}\nप्रमुख सावधानी: ${b.primaryWatchPointHi}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId('brief');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  const tabs: { id: DeskTabId; label: string; count?: string }[] = [
    {
      id: 'overview',
      label: isEn ? 'Acharya Counsel' : 'आचार्य सारांश',
    },
    {
      id: 'planets',
      label: isEn ? '9 Planets (Graha)' : 'नवग्रह सरल फल',
      count: '9',
    },
    {
      id: 'nakshatra',
      label: isEn ? 'Nakshatra & Nature' : 'नक्षत्र व स्वभाव',
    },
    {
      id: 'houses',
      label: isEn ? '12 Houses (Bhaav)' : '१२ भाव व भावेश',
      count: '12',
    },
    {
      id: 'drishti-precautions',
      label: isEn ? 'Drishti & Precautions' : 'दृष्टि व सावधानियाँ',
      count: String(consultation.precautions.length),
    },
  ];

  const { executiveBrief, nakshatra } = consultation;

  const activeTabAudioText = useMemo(() => {
    if (activeTab === 'overview') {
      return isEn
        ? `${executiveBrief.headlineEn}. ${executiveBrief.openingEn}. ${executiveBrief.goldenRuleNowEn}`
        : `${executiveBrief.headlineHi}। ${executiveBrief.openingHi}। ${executiveBrief.goldenRuleNowHi}`;
    }
    if (activeTab === 'planets' && selectedPlanet) {
      return isEn
        ? `${selectedPlanet.nameEn} in House ${selectedPlanet.house}. ${selectedPlanet.plainMeaningEn}. Real life step: ${selectedPlanet.realLifeImplementationEn}. Precaution: ${selectedPlanet.precautionEn}`
        : `${selectedPlanet.nameHi} ${selectedPlanet.house}वें भाव में। ${selectedPlanet.plainMeaningHi}। व्यावहारिक उपयोग: ${selectedPlanet.realLifeImplementationHi}। सावधानी: ${selectedPlanet.precautionHi}`;
    }
    if (activeTab === 'nakshatra') {
      return isEn
        ? `${nakshatra.nameEn} Nakshatra Pada ${nakshatra.pada}. ${nakshatra.everydayPersonalityEn}. ${nakshatra.realLifeImplementationEn}. Precaution: ${nakshatra.blindSpotPrecautionEn}`
        : `${nakshatra.nameHi} नक्षत्र चरण ${nakshatra.pada}। ${nakshatra.everydayPersonalityHi}। ${nakshatra.realLifeImplementationHi}। सावधानी: ${nakshatra.blindSpotPrecautionHi}`;
    }
    if (activeTab === 'houses' && selectedHouse) {
      return isEn
        ? `House ${selectedHouse.houseNumber}, ${selectedHouse.titleEn}. ${selectedHouse.bhaveshInsightEn}. Practical action: ${selectedHouse.realLifeImplementationEn}. Precaution: ${selectedHouse.precautionEn}`
        : `${selectedHouse.houseNumber}वाँ भाव, ${selectedHouse.titleHi}। ${selectedHouse.bhaveshInsightHi}। व्यावहारिक उपयोग: ${selectedHouse.realLifeImplementationHi}। सावधानी: ${selectedHouse.precautionHi}`;
    }
    const firstP = consultation.precautions[0];
    if (firstP) {
      return isEn
        ? `Top precaution: ${firstP.titleEn}. ${firstP.whyItMattersInRealLifeEn}. Avoid: ${firstP.whatToAvoidEn}. Do instead: ${firstP.whatToDoInsteadEn}`
        : `प्रमुख सावधानी: ${firstP.titleHi}। ${firstP.whyItMattersInRealLifeHi}। क्या न करें: ${firstP.whatToAvoidHi}। सरल उपाय: ${firstP.whatToDoInsteadHi}`;
    }
    return isEn
      ? 'Your natal chart shows balanced planetary harmony with no severe red flags.'
      : 'आपकी कुंडली संतुलित है और कोई तीव्र अशुभ दोष नहीं है।';
  }, [activeTab, executiveBrief, selectedPlanet, nakshatra, selectedHouse, consultation.precautions, isEn]);

  return (
    <section
      aria-label={
        isEn
          ? 'Master Astrologer Plain-Language Consultation'
          : '३०-वर्षीय अनुभवी ज्योतिषाचार्य सरल फलादेश'
      }
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* Masthead */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label-sm">
            <span className="font-body uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
              {isEn
                ? '30-Year Jyotish Consultation · Plain-Language Desk'
                : '३०-वर्षीय अनुभवी ज्योतिषाचार्य · सरल व्यावहारिक परामर्श'}
            </span>
            <span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">
              |
            </span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {consultation.highAlertCount > 0
                ? isEn
                  ? `▲ ${consultation.highAlertCount} Key Precaution${consultation.highAlertCount > 1 ? 's' : ''}`
                  : `▲ ${consultation.highAlertCount} मुख्य सावधानी`
                : isEn
                  ? '● Balanced Chart'
                  : '● संतुलित कुंडली'}
            </span>
          </div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? executiveBrief.headlineEn : executiveBrief.headlineHi}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            {isEn
              ? 'Every Graha, Nakshatra, Bhaav, and Drishti translated from classical Parashari math into everyday human terms — with real-life actions and calm precautions where malefic strain exists.'
              : 'पाराशरी गणित (षड्बल, बलादि अवस्था, नीच भंग, भावेश, दृष्टि व गोचर) का सामान्य व्यक्ति के लिए सरल हिंदी में जीवन-उपयोगी फलादेश, व्यावहारिक क्रियान्वयन व अशुभ ग्रह सावधानियाँ।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
          <AcharyaAudioButton
            text={activeTabAudioText}
            lang={isEn ? 'en' : 'hi'}
            labelEn="Listen Tab"
            labelHi="ऑडियो सुनें"
          />
          <button
            type="button"
            onClick={() => setActiveTab('drishti-precautions')}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded border border-light-error/50 dark:border-dark-error/50 text-label-md text-light-error dark:text-dark-error hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
          >
            <span aria-hidden="true">▲</span>
            <span>
              {isEn
                ? `Precautions (${consultation.precautions.length})`
                : `सावधानियाँ (${consultation.precautions.length})`}
            </span>
          </button>
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {copiedId === 'brief' ? 'check' : 'content_copy'}
            </span>
            <span>
              {copiedId === 'brief'
                ? isEn ? 'Copied' : 'कॉपी हुआ'
                : isEn ? 'Copy Counsel' : 'सारांश कॉपी'}
            </span>
          </button>
        </div>
      </header>

      {/* Primary 5-Tab Bar */}
      <div
        role="tablist"
        aria-label={isEn ? 'Astrologer consultation sections' : 'परामर्श विभाग'}
        className="flex flex-wrap items-center gap-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-gutter-md py-1.5 rounded text-label-md whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                isActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'text-light-on-primary/80 dark:text-dark-on-primary/80'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ACHARYA COUNSEL OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Warm Opening Consultation Note */}
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-body text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
              {isEn ? 'Personal Desk Note — From the Astrologer' : 'आचार्य की सीधी बात — बिना कठिन शब्दों के'}
            </span>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? executiveBrief.openingEn : executiveBrief.openingHi}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-gutter-sm">
              {isEn ? executiveBrief.lifeBlueprintEn : executiveBrief.lifeBlueprintHi}
            </p>
          </div>

          {/* Golden Rule Now + Strongest Engine + Watch Point */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2">
              <span className="font-body text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
                ● {isEn ? 'Golden Rule for Right Now' : 'वर्तमान समय का स्वर्ण नियम'}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? executiveBrief.goldenRuleNowEn : executiveBrief.goldenRuleNowHi}
              </p>
            </article>

            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2">
              <span className="font-body text-label-sm uppercase tracking-wider text-light-tertiary dark:text-dark-tertiary">
                ● {isEn ? 'Your Strongest Life Engine' : 'कुंडली की सबसे बड़ी ताकत'}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? executiveBrief.strongestEngineEn : executiveBrief.strongestEngineHi}
              </p>
            </article>

            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2">
              <span className="font-body text-label-sm uppercase tracking-wider text-light-error dark:text-dark-error">
                ▲ {isEn ? 'Primary Area Needing Care' : 'प्रमुख सावधानी व संतुलन बिंदु'}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? executiveBrief.primaryWatchPointEn : executiveBrief.primaryWatchPointHi}
              </p>
            </article>
          </div>

          {/* Quick Preview of Top Precautions */}
          {consultation.precautions.length > 0 && (
            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Priority Malefic Precautions & Everyday Safeguards'
                    : 'प्रमुख अशुभ ग्रह सावधानियाँ एवं सरल दैनिक बचाव'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('drishti-precautions')}
                  className="text-label-md text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                >
                  {isEn ? 'View all precautions & aspects →' : 'सभी सावधानियाँ व दृष्टि देखें →'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {consultation.precautions.slice(0, 2).map((item, i, shown) => {
                  // पिछले डिब्बे वाली ही सलाह हो तो दोबारा न लिखें
                  const repeated = shown.slice(0, i).some((x) => x.whatToAvoidHi === item.whatToAvoidHi);
                  const sev = getSeverityMeta(item.severity, isEn);
                  return (
                    <div
                      key={item.id}
                      className={`rounded border ${sev.borderClass} bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 p-gutter-md flex flex-col gap-2`}
                    >
                      <div className="flex items-center justify-between gap-2 text-label-sm">
                        <span className={`font-medium ${sev.textClass}`}>
                          {sev.glyph} {sev.label}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? item.categoryEn : item.categoryHi}
                        </span>
                      </div>
                      <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? item.titleEn : item.titleHi}
                      </h4>
                      {!repeated && (
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        <strong className="text-light-on-surface dark:text-dark-on-surface font-medium">
                          {isEn ? 'Avoid: ' : 'क्या टालें: '}
                        </strong>
                        {isEn ? item.whatToAvoidEn : item.whatToAvoidHi}
                      </p>
                      )}
                      <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                        <strong className="text-light-tertiary dark:text-dark-tertiary font-medium">
                          {isEn ? 'Do Instead: ' : 'इसके बदले क्या करें: '}
                        </strong>
                        {isEn ? item.whatToDoInsteadEn : item.whatToDoInsteadHi}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 9 PLANETS (GRAHA) LAYMAN DESK */}
      {activeTab === 'planets' && selectedPlanet && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Interactive 9-Planet Strip */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-gutter-xs" role="group" aria-label="Select planet">
            {consultation.planets.map((p, idx) => {
              const isSelected = idx === selectedPlanetIdx;
              const toneGlyph = getToneGlyph(p.tone);
              const toneClass = getToneTextClass(p.tone);
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedPlanetIdx(idx)}
                  className={`p-2 rounded border text-left transition-colors flex flex-col gap-0.5 ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                      {p.symbol}
                    </span>
                    <span className={`text-[11px] font-mono tabular-nums ${toneClass}`} aria-hidden="true">
                      {toneGlyph}
                    </span>
                  </div>
                  <span className="font-title text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? p.nameEn : p.nameHi}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    H{p.house} · {p.degreeFormatted.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Planet Deep Layman Card */}
          <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
                    {selectedPlanet.symbol} {isEn ? selectedPlanet.nameEn : selectedPlanet.nameHi}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? `House ${selectedPlanet.house} · ${selectedPlanet.rashiEn} ${selectedPlanet.degreeFormatted}`
                      : `${selectedPlanet.house}वाँ भाव · ${selectedPlanet.rashiHi} ${selectedPlanet.degreeFormatted}`}
                  </span>
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? selectedPlanet.functionalRoleEn : selectedPlanet.functionalRoleHi} ·{' '}
                  {selectedPlanet.nakshatraNameHi} ({isEn ? 'Pada' : 'चरण'} {selectedPlanet.nakshatraPada})
                </span>
              </div>
              <span className={`font-title text-title-sm whitespace-nowrap ${getToneTextClass(selectedPlanet.tone)}`}>
                {getToneGlyph(selectedPlanet.tone)}{' '}
                {isEn ? selectedPlanet.verdictLabelEn : selectedPlanet.verdictLabelHi}
              </span>
            </header>

            {/* Technical-to-Layman Strength Telemetry */}
            <div className="font-mono tabular-nums text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-gutter-sm">
              {isEn ? selectedPlanet.strengthSummaryEn : selectedPlanet.strengthSummaryHi}
            </div>

            {/* 3-Part Veteran Reading: Plain Meaning, Real-Life Implementation, Precaution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'What This Means in Everyday Life' : 'सामान्य जीवन में इसका सीधा अर्थ'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedPlanet.plainMeaningEn : selectedPlanet.plainMeaningHi}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h4 className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  ● {isEn ? 'Real-Life Implementation' : 'व्यावहारिक जीवन में उपयोग (क्या करें)'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn
                    ? selectedPlanet.realLifeImplementationEn
                    : selectedPlanet.realLifeImplementationHi}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h4
                  className={`font-title text-title-sm ${
                    selectedPlanet.isMaleficAlert
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  {selectedPlanet.isMaleficAlert ? '▲' : '◆'}{' '}
                  {isEn ? 'Precaution & Remedy' : 'अशुभ प्रभाव से बचाव व उपाय'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedPlanet.precautionEn : selectedPlanet.precautionHi}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 3: BIRTH NAKSHATRA & NATURE */}
      {activeTab === 'nakshatra' && (
        <div className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div>
              <span className="font-body text-label-sm uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                {isEn
                  ? `Janma Nakshatra · Pada ${nakshatra.pada} · Ruled by ${nakshatra.lordEn}`
                  : `जन्म नक्षत्र · चरण ${nakshatra.pada} · स्वामी ${nakshatra.lordHi}`}
              </span>
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {isEn ? nakshatra.nameEn : nakshatra.nameHi} —{' '}
                <span className="text-light-primary dark:text-dark-primary">
                  {isEn ? nakshatra.archetypeEn : nakshatra.archetypeHi}
                </span>
              </h3>
            </div>
            <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              #{nakshatra.nakshatraIndex + 1} / 27
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Everyday Personality & Inner Wiring' : 'स्वाभाविक व्यक्तित्व और मन की बनावट'}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.everydayPersonalityEn : nakshatra.everydayPersonalityHi}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                {isEn ? 'Career & Money Natural Edge' : 'करियर और धन में स्वाभाविक बढ़त'}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.careerAndMoneyEdgeEn : nakshatra.careerAndMoneyEdgeHi}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Relationships & Emotional Needs' : 'रिश्ते, परिवार और भावनात्मक स्वभाव'}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.relationshipStyleEn : nakshatra.relationshipStyleHi}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn ? `Pada ${nakshatra.pada} Specific Flavor` : `चरण ${nakshatra.pada} का विशेष प्रभाव`}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.padaNuanceEn : nakshatra.padaNuanceHi}
              </p>
            </div>
          </div>

          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-2">
            <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Gana, Nadi & Paya Explained Simply' : 'गण, नाड़ी और पाया का सरल अर्थ'}
            </h4>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? nakshatra.ganaNadiPlainEn : nakshatra.ganaNadiPlainHi}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                ● {isEn ? 'Real-Life Implementation' : 'नक्षत्र के अनुसार व्यावहारिक जीवन-सूत्र'}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.realLifeImplementationEn : nakshatra.realLifeImplementationHi}
              </p>
            </div>

            <div className="rounded border border-light-error/40 dark:border-dark-error/40 p-gutter-md flex flex-col gap-1.5">
              <h4 className="font-title text-title-sm text-light-error dark:text-dark-error">
                ▲ {isEn ? 'Nakshatra Blind-Spot & Precaution' : 'नक्षत्र की कमजोरी व आवश्यक सावधानी'}
              </h4>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? nakshatra.blindSpotPrecautionEn : nakshatra.blindSpotPrecautionHi}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 12 HOUSES (BHAAV & BHAVESH) */}
      {activeTab === 'houses' && selectedHouse && (
        <div className="flex flex-col gap-gutter-lg">
          {/* 12-House Interactive Selector Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-gutter-xs" role="group" aria-label="Select house">
            {consultation.houses.map((h) => {
              const isSelected = h.houseNumber === selectedHouseNum;
              return (
                <button
                  key={h.houseNumber}
                  type="button"
                  onClick={() => setSelectedHouseNum(h.houseNumber)}
                  className={`p-2 rounded border text-left transition-colors flex flex-col gap-0.5 ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-label-md font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                      H{h.houseNumber}
                    </span>
                    <span className={`text-[11px] font-mono tabular-nums ${getToneTextClass(h.tone)}`}>
                      {getToneGlyph(h.tone)} {h.savBindus}
                    </span>
                  </div>
                  <span className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                    {isEn ? h.titleEn : h.titleHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected House Detail Card */}
          <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `House ${selectedHouse.houseNumber}: ${selectedHouse.titleEn}`
                    : `${selectedHouse.houseNumber}वाँ भाव: ${selectedHouse.titleHi}`}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? selectedHouse.everydayTopicEn : selectedHouse.everydayTopicHi}
                </p>
              </div>
              <div className="flex flex-col md:items-end gap-0.5 shrink-0">
                <span className={`font-title text-title-sm ${getToneTextClass(selectedHouse.tone)}`}>
                  {getToneGlyph(selectedHouse.tone)}{' '}
                  {isEn ? selectedHouse.verdictLabelEn : selectedHouse.verdictLabelHi}
                </span>
                <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <JyotishTermTooltip
                    term="sav-bindu"
                    chartContextEn={`House ${selectedHouse.houseNumber} holds ${selectedHouse.savBindus} SAV bindus (28 is average).`}
                    chartContextHi={`${selectedHouse.houseNumber}वें भाव में ${selectedHouse.savBindus} SAV बिंदु हैं (२८ सामान्य स्तर है)।`}
                  >
                    SAV {selectedHouse.savBindus} {isEn ? 'Bindus' : 'बिंदु'}
                  </JyotishTermTooltip>{' '}
                  ·{' '}
                  {isEn
                    ? `${selectedHouse.rashiEn} (Lord ${selectedHouse.lordNameEn} → H${selectedHouse.lordPlacedHouse})`
                    : `${selectedHouse.rashiHi} (भावेश ${selectedHouse.lordNameHi} → ${selectedHouse.lordPlacedHouse}वाँ भाव)`}
                </span>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm text-body-sm border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-gutter-sm">
              <div>
                <span className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Planets Inside This House' : 'इस भाव में विराजमान ग्रह'}
                </span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? selectedHouse.occupantsSummaryEn : selectedHouse.occupantsSummaryHi}
                </span>
              </div>
              <div>
                <span className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Planets Looking Here (Drishti)' : 'इस भाव पर पड़ने वाली ग्रह दृष्टियाँ'}
                </span>
                <span className="font-body text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? selectedHouse.aspectedBySummaryEn : selectedHouse.aspectedBySummaryHi}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'House-Lord (Bhavesh) Practical Meaning' : 'भावेश स्थिति का सरल फलादेश'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedHouse.bhaveshInsightEn : selectedHouse.bhaveshInsightHi}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h4 className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  ● {isEn ? 'Real-Life Implementation' : 'व्यावहारिक जीवन में उपयोग'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn
                    ? selectedHouse.realLifeImplementationEn
                    : selectedHouse.realLifeImplementationHi}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h4
                  className={`font-title text-title-sm ${
                    selectedHouse.tone === 'malefic'
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  {selectedHouse.tone === 'malefic' ? '▲' : '◆'}{' '}
                  {isEn ? 'Precaution for This Life Area' : 'इस जीवन क्षेत्र की सावधानी'}
                </h4>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedHouse.precautionEn : selectedHouse.precautionHi}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 5: MALEFIC PRECAUTIONS RADAR + ACTIVE DRISHTI */}
      {activeTab === 'drishti-precautions' && (
        <div className="flex flex-col gap-gutter-xl">
          {/* Part A: Prioritized Malefic & Affliction Precautions */}
          <div className="flex flex-col gap-gutter-md">
            <header className="flex flex-col gap-0.5">
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Malefic Strain & Red-Flag Precautions Radar'
                  : 'अशुभ ग्रह, दोष एवं कमज़ोर भाव — प्रमुख सावधानियाँ व सरल उपाय'}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'In Vedic astrology, a difficult placement is never a curse — it is a weather warning. Follow these everyday precautions to neutralize friction.'
                  : 'ज्योतिष में कोई भी अशुभ योग अभिशाप नहीं, बल्कि मौसम की चेतावनी है। नीचे दी गई व्यावहारिक सावधानियाँ अपनाने से अशुभ फल अत्यंत शांत हो जाता है।'}
              </p>
            </header>

            {consultation.precautions.length === 0 ? (
              <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-sm text-light-tertiary dark:text-dark-tertiary">
                ●{' '}
                {isEn
                  ? 'No severe malefic red flags detected in your natal chart. Maintain steady discipline and gratitude.'
                  : 'आपकी कुंडली में कोई तीव्र अशुभ दोष नहीं मिला। नियमित अनुशासन और सात्त्विक दिनचर्या बनाए रखें।'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {consultation.precautions.map((item) => {
                  const sev = getSeverityMeta(item.severity, isEn);
                  const trackId = `acharya-precaution-${item.id}`;
                  const isPracticed = completedRemedyIds.includes(trackId);
                  return (
                    <article
                      key={item.id}
                      className={`rounded border ${sev.borderClass} bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-gutter-md flex flex-col justify-between gap-gutter-sm`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 text-label-sm">
                          <span className={`font-medium ${sev.textClass}`}>
                            {sev.glyph} {sev.label}
                          </span>
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {isEn ? item.categoryEn : item.categoryHi}
                          </span>
                        </div>

                        <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? item.titleEn : item.titleHi}
                        </h4>

                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {isEn ? item.whyItMattersInRealLifeEn : item.whyItMattersInRealLifeHi}
                        </p>

                        <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2 flex flex-col gap-1.5 text-body-sm">
                          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                            <span className="font-medium text-light-error dark:text-dark-error">
                              {isEn ? 'What to Avoid: ' : 'क्या न करें: '}
                            </span>
                            {isEn ? item.whatToAvoidEn : item.whatToAvoidHi}
                          </p>
                          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                            <span className="font-medium text-light-tertiary dark:text-dark-tertiary">
                              {isEn ? 'What to Do Instead: ' : 'सरल व्यावहारिक उपाय: '}
                            </span>
                            {isEn ? item.whatToDoInsteadEn : item.whatToDoInsteadHi}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => toggleCompletedRemedyId(trackId)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border text-label-sm whitespace-nowrap transition-colors ${
                            isPracticed
                              ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary/10 dark:bg-dark-tertiary/15 text-light-tertiary dark:text-dark-tertiary'
                              : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            {isPracticed ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <span>
                            {isPracticed
                              ? isEn ? 'Practicing' : 'अभ्यास में शामिल'
                              : isEn ? 'Mark as Practicing' : 'अभ्यास सूची में जोड़ें'}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Part B: Active Parashari Drishti (Planetary Aspects) in Plain English/Hindi */}
          <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <header className="flex flex-col gap-0.5">
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Active Planetary Aspects (Drishti) — ${consultation.drishtis.length} Key Influences`
                  : `सक्रिय ग्रह दृष्टियाँ (Drishti) — ${consultation.drishtis.length} प्रमुख प्रभाव`}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'A Drishti is like a spotlight cast by one planet onto another — Jupiter’s gaze protects, Saturn’s gaze tests patience, Mars’s gaze adds heat and urgency.'
                  : 'दृष्टि का अर्थ है एक ग्रह द्वारा दूसरे ग्रह पर डाली जाने वाली सीधी ऊर्जा — गुरु की दृष्टि रक्षा करती है, शनि की दृष्टि धैर्य व अनुशासन की परीक्षा लेती है, और मंगल की दृष्टि ऊर्जा व आवेश बढ़ाती है।'}
              </p>
            </header>

            {consultation.drishtis.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Your planets operate largely independently without tight inter-planetary aspects, giving clear, unmixed results per house.'
                  : 'आपकी कुंडली में ग्रह परस्पर तीव्र दृष्टि-टकराव के बिना स्वतंत्र रूप से अपने भाव का स्पष्ट फल दे रहे हैं।'}
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                {consultation.drishtis.map((d) => (
                  <article
                    key={d.id}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
                      <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {d.fromSymbol} {isEn ? d.fromNameEn : d.fromNameHi} (H{d.fromHouse}) →{' '}
                        {d.toSymbol} {isEn ? d.toNameEn : d.toNameHi} (H{d.toHouse})
                      </span>
                      <span className={`font-mono text-label-sm tabular-nums ${getToneTextClass(d.tone)}`}>
                        {getToneGlyph(d.tone)} {isEn ? d.aspectLabelEn : d.aspectLabelHi} ·{' '}
                        {d.strengthPct}%
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {isEn ? d.plainLifeEffectEn : d.plainLifeEffectHi}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-1 text-body-sm">
                      <div>
                        <span className="font-medium text-light-tertiary dark:text-dark-tertiary block text-label-sm">
                          ● {isEn ? 'Use It Well' : 'सही उपयोग'}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? d.realLifeImplementationEn : d.realLifeImplementationHi}
                        </span>
                      </div>
                      <div>
                        <span
                          className={`font-medium block text-label-sm ${
                            d.tone === 'malefic'
                              ? 'text-light-error dark:text-dark-error'
                              : 'text-light-secondary dark:text-dark-secondary'
                          }`}
                        >
                          {d.tone === 'malefic' ? '▲' : '◆'} {isEn ? 'Precaution' : 'सावधानी'}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? d.precautionEn : d.precautionHi}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
