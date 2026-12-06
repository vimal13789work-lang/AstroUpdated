import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { pickLang } from '../../lib/i18n';
import { buildOfflineKundaliReading, type OfflineKundaliReading } from '../../lib/offlineContentGenerators';
import { downloadCompleteJanamPatrikaPdf } from '../../lib/janamPatrikaPdfExporter';
import { ElementalDonutSvg, RASHI_SHORT_EN, SkyRashiChakraSvg } from './KundaliChartVisuals';
import { AshtakavargaBenchmarkReport } from './AshtakavargaBenchmarkReport';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import type { KundaliSubViewId } from '../../types/navigation';

interface KundaliOverviewViewProps {
  onNavigateSubView: (sub: KundaliSubViewId) => void;
}

export const KundaliOverviewView: React.FC<KundaliOverviewViewProps> = ({
  onNavigateSubView,
}) => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    birthCity,
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();

  const isEn = languageMode === 'en';

  // PDF Export state
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);

  // AI Reading state (offline reading instant by default)
  const offlineReading = useMemo(() => buildOfflineKundaliReading(kundali), [kundali]);
  const [aiReading, setAiReading] = useState<OfflineKundaliReading | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const activeReading = aiReading ?? offlineReading;

  // Reset AI reading when primary profile changes from the top dropdown
  useEffect(() => {
    setAiReading(null);
  }, [activeProfileId]);

  const handleDownloadPdf = async () => {
    if (pdfExporting) return;
    setPdfExporting(true);
    setPdfStatus(isEn ? 'Preparing 6-chapter Janam Patrika PDF…' : '६-अध्याय जन्म पत्रिका PDF तैयार हो रही है…');
    try {
      const result = await downloadCompleteJanamPatrikaPdf({
        kundali,
        chartStyle: 'north',
        doshReport,
        yogasReport,
        dasha,
        ashtakavarga: ashtakavargaReport,
        onProgress: (cur, total, labelHi) => {
          setPdfStatus(
            isEn
              ? `Rendering page ${cur}/${total}…`
              : `पृष्ठ ${cur}/${total}: ${labelHi}`
          );
        },
      });
      setPdfStatus(
        isEn
          ? `Downloaded ${result.pageCount}-page Janam Patrika (${result.filename})`
          : `${result.pageCount}-पृष्ठ जन्म पत्रिका डाउनलोड हुई`
      );
    } catch {
      setPdfStatus(isEn ? 'Could not generate PDF.' : 'PDF निर्माण में त्रुटि आई।');
    } finally {
      setPdfExporting(false);
    }
  };

  const handleFetchAiReading = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const planetSummary = kundali.planets
        .map((p) => `${p.nameHi} भाव ${p.house} (${p.rashiNameHi}, ${p.degreeFormatted}, ${p.dignityLabelHi})`)
        .join('; ');
      const activeYogas = yogasReport.activeAuspicious.map((y) => y.nameHi).join(', ');
      const res = await fetch('/api/kundali-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: kundali.name,
          birthDateStr: kundali.birthDateStr,
          birthTimeStr: kundali.birthTimeStr,
          cityNameHi: birthCity.nameHi,
          lagnaRashiHi: kundali.lagnaRashiNameHi,
          lagnaLordHi: kundali.avakahada.lagnaLordHi,
          janmaRashiHi: kundali.avakahada.janmaRashiHi,
          janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
          janmaPada: kundali.avakahada.janmaPada,
          planetSummary,
          activeYogas,
          manglikStatus: kundali.manglik.statusLabelHi,
          sadeSatiStatus: kundali.sadeSati.statusLabelHi,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.analysis) {
        throw new Error(data?.error || 'Analysis unavailable');
      }
      setAiReading(data.analysis as OfflineKundaliReading);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Showing classical offline analysis.'
            : 'ऑफ़लाइन शास्त्रीय विश्लेषण प्रदर्शित है।'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">


      {pdfStatus && (
        <div className="px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-gutter-sm">
          <span>{pdfStatus}</span>
          <button
            type="button"
            onClick={() => setPdfStatus(null)}
            className="text-label-sm text-light-primary dark:text-dark-primary"
          >
            {isEn ? 'Dismiss' : 'बंद करें'}
          </button>
        </div>
      )}

      {/* Main 12-Col Grid: Avakahada + Elemental Donut (5) & 360° Sky Rashi Chakra (7) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        <article className="lg:col-span-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Avakahada Chakra' : 'अवकाहड़ा चक्र'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Classical birth attributes & temperament' : 'जन्मकालीन शास्त्रीय तत्व एवं गुण'}
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
                {kundali.avakahada.nameSyllableHi}
              </span>
            </header>

            <dl className="grid grid-cols-2 gap-x-gutter-md gap-y-gutter-sm text-body-sm">
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Lagna (Ascendant)' : 'लग्न एवं लग्नेश'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.lagnaRashiHi} ({kundali.avakahada.lagnaLordHi})
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Janma Rashi (Moon)' : 'जन्म राशि (चन्द्र)'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.janmaRashiHi} ({kundali.avakahada.janmaRashiLordHi})
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Nakshatra & Pada' : 'नक्षत्र व चरण'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.janmaNakshatraHi} · {kundali.avakahada.janmaPada}
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Gana · Nadi' : 'गण · नाड़ी'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.ganaHi} · {kundali.avakahada.nadiHi}
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Yoni · Varna' : 'योनि · वर्ण'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.yoniHi} · {kundali.avakahada.varnaHi}
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Paya · Tattva' : 'पाया · तत्व'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.payaHi} · {kundali.avakahada.tattvaHi}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Pancha-Tattva Elemental Balance' : 'पंचतत्व ग्रह संतुलन'}
            </h3>
            <ElementalDonutSvg kundali={kundali} useEnglish={isEn} />
          </div>
        </article>

        {/* 360° Sidereal Sky Rashi Chakra */}
        <article className="lg:col-span-7 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '360° Sidereal Sky Rashi Chakra' : '३६०° निरयण आकाश राशि चक्र'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'True Lahiri longitudes of Natal Navagraha (outer) with live Gochar dots (inner)'
                  : 'जन्म नवग्रह स्पष्ट अंश (बाह्य) एवं आज के गोचर बिंदु (आंतरिक)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSubView('charts')}
              className="text-label-md text-light-primary dark:text-dark-primary hover:underline inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Open D1 / D9 / Varga Charts' : 'D1 / D9 व वर्ग चक्र देखें'}</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
            </button>
          </header>

          <div className="py-gutter-xs">
            <SkyRashiChakraSvg
              kundali={kundali}
              transitPlanets={transitKundali.planets}
              useEnglish={isEn}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant text-body-sm">
            <button
              type="button"
              onClick={() => onNavigateSubView('gochar-dasha')}
              className="text-left group flex flex-col gap-1.5 rounded p-1.5 -m-1.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Active Dasha' : 'सक्रिय महादशा'}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-light-primary dark:text-dark-primary group-hover:underline">
                  {isEn ? 'Details →' : 'विस्तार →'}
                </span>
              </div>
              <span className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                {dasha.activeMahadasha.planet.nameHi} / {dasha.activeAntardasha.planet.nameHi}
              </span>
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-6 shrink-0">
                    MD
                  </span>
                  <div
                    role="progressbar"
                    aria-label={isEn ? 'Mahadasha progress' : 'महादशा प्रगति'}
                    aria-valuenow={Math.round(dasha.mahaElapsed.elapsedPctExact)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                      style={{
                        width: `${Math.max(2, Math.min(100, dasha.mahaElapsed.elapsedPctExact))}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-light-primary dark:text-dark-primary w-10 text-right shrink-0">
                    {dasha.mahaElapsed.elapsedPctExact.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-6 shrink-0">
                    AD
                  </span>
                  <div
                    role="progressbar"
                    aria-label={isEn ? 'Antardasha progress' : 'अन्तर्दशा प्रगति'}
                    aria-valuenow={Math.round(dasha.antarElapsed.elapsedPctExact)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary"
                      style={{
                        width: `${Math.max(2, Math.min(100, dasha.antarElapsed.elapsedPctExact))}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-light-secondary dark:text-dark-secondary w-10 text-right shrink-0">
                    {dasha.antarElapsed.elapsedPctExact.toFixed(0)}%
                  </span>
                </div>
              </div>
            </button>
            <div>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {isEn ? 'Auspicious Yogas' : 'शुभ राजयोग'}
              </span>
              <span className="font-mono text-title-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {yogasReport.activeAuspicious.length} {isEn ? 'Active' : 'सक्रिय'}
              </span>
            </div>
            <div>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {isEn ? 'Dosha Status' : 'दोष परीक्षण'}
              </span>
              <span className="font-title text-title-sm text-light-secondary dark:text-dark-secondary">
                {doshReport.presentCount === 0
                  ? isEn ? 'All Clear' : 'पूर्णतः संतुलित'
                  : `${doshReport.presentCount} ${isEn ? 'Noted' : 'प्रभाव'}`}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Interactive 337-Bindu Ashtakavarga 12-House Benchmark Report + Recharts + Check-ins */}
      <AshtakavargaBenchmarkReport />

      {/* 5-Tab Classical Deep Analysis for Overview */}
      <VedicDeepAnalysisPanel sectionId="overview" defaultExpanded />

      {/* Personalized Synthesis (Offline Instant + On-Demand AI Deepening) */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
          <div>
            <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
              {aiReading
                ? isEn ? 'Deep Parashari Synthesis' : 'विस्तृत पाराशरी कुंडली फल'
                : isEn ? 'Classical Kundali Summary' : 'शास्त्रीय जन्म कुंडली सार'}
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {activeReading.headlineHi}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleFetchAiReading}
            disabled={aiLoading}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-60 shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_awesome</span>
            <span className="font-body text-label-md">
              {aiLoading
                ? isEn ? 'Synthesizing…' : 'विश्लेषण जारी…'
                : aiReading
                  ? isEn ? 'Refresh Deep Reading' : 'विश्लेषण ताज़ा करें'
                  : isEn ? 'Deepen Reading' : 'विस्तृत फलादेश प्राप्त करें'}
            </span>
          </button>
        </header>

        {aiError && (
          <p className="text-body-sm text-light-error dark:text-dark-error">{aiError}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-title-sm text-light-primary dark:text-dark-primary">
              {isEn ? 'Personality & Temperament' : 'व्यक्तित्व एवं स्वभाव'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {activeReading.personalityHi}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-title-sm text-light-secondary dark:text-dark-secondary">
              {isEn ? 'Career & Wealth' : 'करियर एवं आर्थिक संतुलन'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {activeReading.careerWealthHi}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
              {isEn ? 'Relationships & Family' : 'परिवार एवं संबंध'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {activeReading.relationshipsHi}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Health & Daily Rhythm' : 'स्वास्थ्य एवं मानसिक संतुलन'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {activeReading.wellnessBalanceHi}
            </p>
          </div>
        </div>

        <p className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant font-headline text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
          “{activeReading.closingGuidanceHi}”
        </p>
      </section>
    </div>
  );
};
