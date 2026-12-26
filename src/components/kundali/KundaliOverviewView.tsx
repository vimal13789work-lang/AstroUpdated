import { BookTodayCard } from '../common/BookTodayCard';
import { RuleSourcesList } from '../common/RuleSourcesList';
import { isHidden } from '../../data/unverifiedFeatures';
import { SampleChartNotice } from '../common/ReverseChartCard';
import { CombinedVerdictCard } from '../common/CombinedVerdictCard';
import { PlainMeaning } from '../common/PlainMeaning';
import { TimeSensitivityBanner } from '../common/TimeSensitivityBanner';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { BRIHAT_SAMHITA, janmaNakshatraFal, moonRashiFal } from '../../lib/bookRules';
import { pickLang } from '../../lib/i18n';
import { buildOfflineKundaliReading, type OfflineKundaliReading } from '../../lib/offlineContentGenerators';
import { downloadCompleteJanamPatrikaPdf } from '../../lib/janamPatrikaPdfExporter';
import { downloadKundaliStrengthPdf } from '../../lib/kundaliStrengthPdfExporter';
import { ElementalDonutSvg, RASHI_SHORT_EN, SkyRashiChakraSvg } from './KundaliChartVisuals';
import { BhaveshFalCard } from './BhaveshFalCard';
import { GrahaBhavaCard } from './GrahaBhavaCard';
import { AshtakavargaBenchmarkReport } from './AshtakavargaBenchmarkReport';
import { AntardashaPratyantardashaTimelineCard } from './AntardashaPratyantardashaTimelineCard';
import { DashaForecastRemediesCard } from './DashaForecastRemediesCard';
import { MasterAstrologerDeskCard } from './MasterAstrologerDeskCard';
import { SixtySecondChartStoryCard } from './SixtySecondChartStoryCard';
import { MorningBriefAndRemedyPlannerCard } from './MorningBriefAndRemedyPlannerCard';
import { LifeTopicsAndRoadmapCard } from './LifeTopicsAndRoadmapCard';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import { JyotishTermTooltip } from '../common/JyotishTermTooltip';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { buildLalKitabDeepSuite } from '../../lib/lalKitabDeepEngine';
import type { KundaliSubViewId } from '../../types/navigation';

interface KundaliOverviewViewProps {
  onNavigateSubView: (sub: KundaliSubViewId) => void;
  /** सेटिंग के पॉपअप में सिर्फ़ कुंडली सार */
  only?: 'reading';
}

export const KundaliOverviewView: React.FC<KundaliOverviewViewProps> = ({
  onNavigateSubView,
  only,
}) => {
  const { languageMode } = useAppSettings();
  const { showToast } = useToast();
  const {
    activeProfileId,
    birthCity,
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
    selectedDate,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const rashiFal = moonRashiFal(kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0);
  const janmaFal = janmaNakshatraFal(kundali.planets.find((p) => p.key === 'moon')!.nakshatraIndex);

  // PDF Export state
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);

  // AI Reading state (offline reading instant by default)
  const offlineReading = useMemo(() => buildOfflineKundaliReading(kundali), [kundali]);
  const [aiReading, setAiReading] = useState<OfflineKundaliReading | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const activeReading = aiReading ?? offlineReading;

  const lalKitabDeep = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate),
    [kundali, ashtakavargaReport, selectedDate]
  );

  const readingAbortRef = useRef<AbortController | null>(null);

  useOnChartChange(() => {
    readingAbortRef.current?.abort();
    setAiReading(null);
    setAiError(null);
  });

  // Reset AI reading when primary profile changes from the top dropdown & abort on unmount
  useEffect(() => {
    readingAbortRef.current?.abort();
    setAiReading(null);
    return () => {
      readingAbortRef.current?.abort();
    };
  }, [activeProfileId]);

  const handleDownloadPdf = async () => {
    if (pdfExporting) return;
    setPdfExporting(true);
    setPdfStatus(isEn ? 'Preparing Janam Patrika PDF…' : 'जन्म पत्रिका PDF तैयार हो रही है…');
    try {
      const result = await downloadCompleteJanamPatrikaPdf({
        kundali,
        chartStyle: 'north',
        doshReport,
        yogasReport,
        dasha,
        ashtakavarga: ashtakavargaReport,
        selectedDate,
        onProgress: (cur, total, labelHi) => {
          setPdfStatus(
            isEn
              ? `Rendering page ${cur}/${total}…`
              : `पृष्ठ ${cur}/${total}: ${labelHi}`
          );
        },
      });
      const msg = isEn
        ? `Downloaded ${result.pageCount}-page Janam Patrika (${result.filename})`
        : `${result.pageCount}-पृष्ठ जन्म पत्रिका डाउनलोड हुई`;
      setPdfStatus(msg);
      showToast(msg, 'success');
    } catch {
      const errMsg = isEn ? 'Could not generate PDF.' : 'PDF निर्माण में त्रुटि आई।';
      setPdfStatus(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setPdfExporting(false);
    }
  };

  const handleDownloadRemedialPdf = async () => {
    if (pdfExporting) return;
    setPdfExporting(true);
    setPdfStatus(
      isEn
        ? 'Preparing Multi-Page Remedial & Lal Kitab Dossier PDF…'
        : 'उपाय एवं लाल किताब रिपोर्ट तैयार हो रही है…'
    );
    try {
      const result = await downloadKundaliStrengthPdf({
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
        chartStyle: 'north',
        isEn,
        selectedDate,
        selectedPages: ['precautionsGemsUpaay', 'lalKitab', 'dashaTransitions'],
        onProgress: (cur, total, label) => {
          setPdfStatus(
            isEn ? `Page ${cur}/${total}: ${label}` : `पृष्ठ ${cur}/${total}: ${label}`
          );
        },
      });
      setPdfStatus(
        isEn
          ? `Downloaded ${result.pageCount}-page Remedial Dossier (${result.filename})`
          : `${result.pageCount}-पृष्ठ उपाय व लाल किताब रिपोर्ट डाउनलोड हुई`
      );
      window.setTimeout(() => setPdfStatus(null), 5000);
    } catch {
      setPdfStatus(isEn ? 'Could not generate Remedial PDF.' : 'उपाय PDF निर्माण में त्रुटि आई।');
    } finally {
      setPdfExporting(false);
    }
  };

  const handleFetchAiReading = async () => {
    setAiLoading(true);
    setAiError(null);

    // Instant offline computation on static hosting or offline networks
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAiReading(buildOfflineKundaliReading(kundali));
      setAiLoading(false);
      return;
    }

    readingAbortRef.current?.abort();
    const timeoutCtrl = new AbortController();
    readingAbortRef.current = timeoutCtrl;
    const timer = window.setTimeout(() => timeoutCtrl.abort(), 12000);

    try {
      const planetSummary = kundali.planets
        .map((p) => `${p.nameHi} भाव ${p.house} (${p.rashiNameHi}, ${p.degreeFormatted}, ${p.dignityLabelHi})`)
        .join('; ');
      const activeYogas = yogasReport.activeAuspicious.map((y) => y.nameHi).join(', ');
      const res = await fetch('/api/kundali-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutCtrl.signal,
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
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || !data?.analysis) {
        throw new Error('Analysis unavailable');
      }
      setAiReading(data.analysis as OfflineKundaliReading);
    } catch {
      // Seamlessly set local Parashari reading
      setAiReading(buildOfflineKundaliReading(kundali));
    } finally {
      window.clearTimeout(timer);
      setAiLoading(false);
    }
  };

  // अपना लिखा कुंडली सार
  const reading = (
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
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-60 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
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
        <PlainMeaning reading={activeReading.plain} />
      </section>
  );
  if (only === 'reading') return reading;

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

      {/* Quick Archival PDF Download Strip */}
      <section className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-[#6E091C] dark:text-[#E0A899]" aria-hidden="true">
            menu_book
          </span>
          <div className="text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Archival PDF Reports' : 'प्रामाणिक PDF प्रतिवेदन'}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1.5 hidden sm:inline">
              {isEn ? '• 100% Offline A4 Print-Ready' : '• १००% ऑफलाइन पारम्परिक A4 स्वरूप'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={pdfExporting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            title={isEn ? 'Download 7-Chapter Janam Patrika PDF' : '७-अध्याय जन्म पत्रिका PDF डाउनलोड करें'}
          >
            <span className="material-symbols-outlined text-[15px] text-rose-600" aria-hidden="true">picture_as_pdf</span>
            <span>{isEn ? 'Janam Patrika' : 'जन्म पत्रिका'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadRemedialPdf}
            disabled={pdfExporting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/20 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:border-amber-500 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            title={isEn ? 'Download Complete Multi-Page Remedial Report PDF (Lal Kitab)' : 'संपूर्ण उपाय रिपोर्ट (लाल किताब) PDF डाउनलोड करें'}
          >
            <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400" aria-hidden="true">diamond</span>
            <span>{isEn ? 'Remedial Report' : 'उपाय रिपोर्ट'}</span>
          </button>
        </div>
      </section>

      <SampleChartNotice />
      <TimeSensitivityBanner
        kundali={kundali}
        onOpenRectification={isHidden('rectification') ? undefined : () => onNavigateSubView('rectification')}
      />
      <CombinedVerdictCard />
      {isHidden('all-shastra') && <BookTodayCard city={birthCity} date={selectedDate} />}

      {/* 60-Second Interactive Chart Story + Offline Audio & PNG Share Card */}
      {!isHidden('acharya-desk') && <SixtySecondChartStoryCard />}

      {/* Plain-Spoken Layman General-Life Verdict + Good / Bad / Remedy & Lal Kitab Summary */}
      <LaymanAnalysisVerdictStrip
        bundle={lalKitabDeep.overallLaymanVerdict}
        onOpenLalKitabStudio={() => onNavigateSubView('lal-kitab')}
      />

      {/* Daily 30-Second Personal Morning Brief + 7-Day Weekday Remedy Planner & Streak */}
      {!isHidden('weekday-plan') && <MorningBriefAndRemedyPlannerCard />}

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
              <span className="font-mono tabular-nums text-mono-sm text-light-secondary dark:text-dark-secondary">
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
                <dd data-moon-rashi className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? rashiFal.en : rashiFal.hi} <span className="text-label-sm">({isEn ? rashiFal.sourceEn : rashiFal.sourceHi})</span>
                </dd>
              </div>
              <div className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5">
                <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Nakshatra & Pada' : 'नक्षत्र व चरण'}
                </dt>
                <dd className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                  {kundali.avakahada.janmaNakshatraHi} · {kundali.avakahada.janmaPada}
                </dd>
                <dd data-janma-nakshatra className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? janmaFal.en : janmaFal.hi}{' '}
                  <span className="text-label-sm">({isEn ? BRIHAT_SAMHITA(54, janmaFal.verse).en : BRIHAT_SAMHITA(54, janmaFal.verse).hi})</span>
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

          {!isHidden('element-guna') && (
          <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Pancha-Tattva Elemental Balance' : 'पंचतत्व ग्रह संतुलन'}
            </h3>
            <ElementalDonutSvg kundali={kundali} useEnglish={isEn} />
          </div>
          )}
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
            <div className="text-left group flex flex-col gap-1.5 rounded p-1.5 -m-1.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <JyotishTermTooltip term="mahadasha">
                    {isEn ? 'Active Dasha' : 'सक्रिय महादशा'}
                  </JyotishTermTooltip>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateSubView('gochar-dasha')}
                  className="font-mono text-[11px] tabular-nums text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  {isEn ? 'Details →' : 'विस्तार →'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSubView('gochar-dasha')}
                className="text-left flex flex-col gap-1.5 w-full cursor-pointer"
              >
                <span className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                  {dasha.activeMahadasha.planet.nameHi} / {dasha.activeAntardasha.planet.nameHi}
                </span>
                <span className="flex flex-col gap-1 pt-0.5 w-full">
                  <span className="flex items-center gap-2 w-full">
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-6 shrink-0">
                      MD
                    </span>
                    <span
                      role="progressbar"
                      aria-label={isEn ? 'Mahadasha progress' : 'महादशा प्रगति'}
                      aria-valuenow={Math.round(dasha.mahaElapsed.elapsedPctExact)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden block"
                    >
                      <span
                        className="block h-full rounded-full bg-light-primary dark:bg-dark-primary"
                        style={{
                          width: `${Math.max(2, Math.min(100, dasha.mahaElapsed.elapsedPctExact))}%`,
                        }}
                      />
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-light-primary dark:text-dark-primary w-10 text-right shrink-0">
                      {dasha.mahaElapsed.elapsedPctExact.toFixed(0)}%
                    </span>
                  </span>
                  <span className="flex items-center gap-2 w-full">
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-6 shrink-0">
                      AD
                    </span>
                    <span
                      role="progressbar"
                      aria-label={isEn ? 'Antardasha progress' : 'अन्तर्दशा प्रगति'}
                      aria-valuenow={Math.round(dasha.antarElapsed.elapsedPctExact)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="flex-1 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden block"
                    >
                      <span
                        className="block h-full rounded-full bg-light-secondary dark:bg-dark-secondary"
                        style={{
                          width: `${Math.max(2, Math.min(100, dasha.antarElapsed.elapsedPctExact))}%`,
                        }}
                      />
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-light-secondary dark:text-dark-secondary w-10 text-right shrink-0">
                      {dasha.antarElapsed.elapsedPctExact.toFixed(0)}%
                    </span>
                  </span>
                </span>
              </button>
            </div>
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

      {/* Detailed Mahadasha & Antardasha Forecast Breakdown + Psychological Planetary Remedies */}
      {!isHidden('dasha-remedies') && <DashaForecastRemediesCard onNavigateSubView={onNavigateSubView} />}

      {/* Detailed Antardasha & Pratyantardasha Transition Timeline + Spiritual Sandhi Remedies */}
      {!isHidden('sandhi-remedies') && <AntardashaPratyantardashaTimelineCard />}

      {/* 30-Year Veteran Astrologer Layman Consultation Desk (Planets, Nakshatra, Houses, Drishti & Malefic Precautions) */}
      {!isHidden('acharya-desk') && <MasterAstrologerDeskCard />}

      {/* 6 Life-Topic Explorer + 12-Month Opportunity Roadmap + Past Event Matcher */}
      {!isHidden('life-topics') && <LifeTopicsAndRoadmapCard />}

      {/* Quick Launch Banner: Timing & Gochar Decision Hub */}
      {!isHidden('timing-navigator') && (
      <section className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-amber-50/60 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-amber-950/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">alarm_on</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600/10 dark:bg-indigo-400/20 text-indigo-700 dark:text-indigo-300">
                {isEn ? 'Personal Timing Hub' : 'कुंडली व गोचर समय निर्णय'}
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">bolt</span>
                {isEn ? '9 Life Activities' : '९ प्रमुख कार्य'}
              </span>
            </div>
            <h3 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Is current time auspicious for land, vehicle, career or finance?' : 'क्या वर्तमान समय भूमि, वाहन, नया व्यवसाय या निवेश के लिए शुभ है?'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1 sm:line-clamp-none">
              {isEn
                ? 'Check real-time Gochar, 9-fold Tarabala, Chandrabala & partner synergy for 9 key life milestones.'
                : 'अपनी जन्म-कुंडली, गोचर ग्रह, ताराबल, चन्द्रबल व साझीदार समन्वय से जानें श्रेष्ठ समय।'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateSubView('timing-muhurat')}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-all hover:scale-[1.02] active:scale-95 cursor-pointer motion-reduce:transition-none"
        >
          <span>{isEn ? 'Open Timing Navigator' : 'मुहूर्त निर्णय देखें'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </button>
      </section>
      )}

      {/* Interactive 337-Bindu Ashtakavarga 12-House Benchmark Report + Recharts + Check-ins */}
      <AshtakavargaBenchmarkReport />

      {/* 5-Tab Classical Deep Analysis for Overview */}
      {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId="overview" defaultExpanded />}

      {!isHidden('deep-analysis') && reading}

      <GrahaBhavaCard />
      <BhaveshFalCard />
      <RuleSourcesList />
    </div>
  );
};
