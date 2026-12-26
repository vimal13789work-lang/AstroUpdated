import { isHidden } from '../../data/unverifiedFeatures';
import { BOOK_REPORT, HIDE_LIFE_TOPICS, houseCells, nakshatraCell, planetCells, yutiCells } from '../../lib/bookReport';
import { BookCells } from './BookCells';
import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  SevenGrahaKey,
} from '../../lib/advancedParashariEngine';
import {
  build12MonthOpportunityRoadmap,
  buildDailyMorningBriefAndWeekdayPlan,
  buildLifeTopicExplorer,
} from '../../lib/engagementInsightsEngine';
import { downloadKundaliStrengthPdf } from '../../lib/kundaliStrengthPdfExporter';
import {
  buildMasterAstrologerConsultation,
  type ReadingTone,
} from '../../lib/masterAstrologerReading';
import {
  NorthIndianChartSvg,
  PLANET_NAME_EN,
  RASHI_SHORT_EN,
  SouthIndianChartSvg,
  type SimpleHouseCell,
} from './KundaliChartVisuals';
import {
  buildLalKitabDeepSuite,
  PLANET_NAMES_EN,
} from '../../lib/lalKitabDeepEngine';
import { isPushkaraNavamsha } from '../../lib/kundaliDeepSuiteEngine';
import {
  ALL_KUNDALI_REPORT_PAGE_IDS,
  buildLagnaGemstoneAndRudrakshaSummary,
  KUNDALI_REPORT_PAGES,
  KundaliReportPageId,
} from '../../lib/kundaliFullPdfExtraPages';
import {
  PrintDashaTransitionsPage,
  PrintLifeEventsSpousePage,
  PrintPlainSummaryPage,
  PrintVargaJaiminiPage,
} from './KundaliPrintExtraPages';

interface KundaliPrintSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialChartStyle?: 'north' | 'south';
}

const SEVEN_ORDER: SevenGrahaKey[] = [
  'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn',
];

function toneBadgeGlyph(tone: ReadingTone): string {
  if (tone === 'benefic') return '●';
  if (tone === 'malefic') return '▲';
  return '◆';
}

function toneTextClass(tone: ReadingTone): string {
  if (tone === 'benefic') return 'text-[#1B6B46]';
  if (tone === 'malefic') return 'text-[#9F2B2B]';
  return 'text-[#B45309]';
}

function toneBorderBgClass(tone: ReadingTone): string {
  if (tone === 'benefic') return 'border-[#BDD8C9] bg-[#FAFDFB]';
  if (tone === 'malefic') return 'border-[#DFB8B8] bg-[#FFFDFC]';
  return 'border-[#DFCFAF] bg-[#FFFDF9]';
}

export const KundaliPrintSheetModal: React.FC<KundaliPrintSheetModalProps> = ({
  isOpen,
  onClose,
  initialChartStyle = 'north',
}) => {
  const { languageMode } = useAppSettings();
  const { showToast } = useToast();
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
    selectedDate,
  } = useUserProfile();

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>(initialChartStyle);
  const [sheetLang, setSheetLang] = useState<'en' | 'hi'>(languageMode === 'en' ? 'en' : 'hi');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedPageIds, setSelectedPageIds] = useState<KundaliReportPageId[]>(
    ALL_KUNDALI_REPORT_PAGE_IDS
  );
  const [showCustomizePages, setShowCustomizePages] = useState(false);

  useEffect(() => {
    setChartStyle(initialChartStyle);
  }, [initialChartStyle]);

  useEffect(() => {
    setSheetLang(languageMode === 'en' ? 'en' : 'hi');
  }, [languageMode]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('astropi-printing-sheet');
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.classList.remove('astropi-printing-sheet');
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const isEn = sheetLang === 'en';

  const d1Houses: SimpleHouseCell[] = useMemo(
    () =>
      kundali.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        rashiNumber: h.rashiNumber,
        rashiNameHi: h.rashiNameHi,
        planets: h.planets.map((p) => ({
          key: p.key,
          shortHi: p.shortHi,
          nameHi: p.nameHi,
          symbol: p.symbol,
          degree: p.degreeInRashi,
          isRetrograde: p.isRetrograde,
          isCombust: p.isCombust,
        })),
      })),
    [kundali]
  );

  const d9Houses: SimpleHouseCell[] = useMemo(
    () =>
      kundali.navamshaHouses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        rashiNumber: h.rashiNumber,
        rashiNameHi: h.rashiNameHi,
        planets: h.planets.map((p) => ({
          key: p.key,
          shortHi: p.shortHi,
          nameHi: p.nameHi,
          symbol: p.symbol,
          degree: p.degreeInRashi,
          isRetrograde: p.isRetrograde,
          badge: p.rashiIndex === p.navamshaRashiIndex ? '★' : undefined,
        })),
      })),
    [kundali]
  );

  const shadbala = useMemo(() => calculateFullShadbala(kundali), [kundali]);
  const functional = useMemo(() => analyzeLagnaFunctionalNature(kundali), [kundali]);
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

  const topics = useMemo(
    () =>
      buildLifeTopicExplorer({
        kundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
      }),
    [kundali, doshReport, yogasReport, ashtakavargaReport, dasha]
  );

  const lalKitabDeep = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate),
    [kundali, ashtakavargaReport, selectedDate]
  );

  const roadmap = useMemo(
    () =>
      build12MonthOpportunityRoadmap({
        kundali,
        ashtakavargaReport,
        birthDateStr: kundali.birthDateStr,
        birthTimeStr: kundali.birthTimeStr,
        birthCity: kundali.city,
        startDate: selectedDate,
      }),
    [kundali, ashtakavargaReport, selectedDate]
  );

  const { weekdayPlan } = useMemo(
    () =>
      buildDailyMorningBriefAndWeekdayPlan({
        kundali,
        transitKundali,
        dasha,
        selectedDate,
      }),
    [kundali, transitKundali, dasha, selectedDate]
  );

  const gemstoneSlots = useMemo(
    () => buildLagnaGemstoneAndRudrakshaSummary(kundali, functional),
    [kundali, functional]
  );

  const orderedSelectedPages = useMemo(
    () => KUNDALI_REPORT_PAGES.filter((p) => selectedPageIds.includes(p.id)),
    [selectedPageIds]
  );

  const pageNumberMap = useMemo(() => {
    const map = new Map<KundaliReportPageId, number>();
    orderedSelectedPages.forEach((p, idx) => map.set(p.id, idx + 1));
    return map;
  }, [orderedSelectedPages]);

  const totalVisiblePages = orderedSelectedPages.length;
  const lastPageId = orderedSelectedPages[orderedSelectedPages.length - 1]?.id;

  const isPageIncluded = (id: KundaliReportPageId) => pageNumberMap.has(id);
  const getPageNum = (id: KundaliReportPageId) => pageNumberMap.get(id) ?? 1;

  const togglePageSelection = (id: KundaliReportPageId) => {
    setSelectedPageIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least 1 page selected
        return prev.filter((x) => x !== id);
      }
      return ALL_KUNDALI_REPORT_PAGE_IDS.filter(
        (pid) => pid === id || prev.includes(pid)
      );
    });
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const handlePrint = () => {
    window.print();
  };

  const handleJumpToPage = (pageId: KundaliReportPageId) => {
    const el = document.getElementById(`kundali-print-${pageId}`);
    if (el) {
      el.scrollIntoView({ behavior: getPreferredScrollBehavior(), block: 'start' });
    }
  };

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setStatusMessage(
      isEn
        ? `Preparing ${totalVisiblePages}-page complete Kundali analysis PDF…`
        : `${totalVisiblePages}-पृष्ठ संपूर्ण जन्म कुंडली विश्लेषण PDF तैयार हो रही है…`
    );
    try {
      const res = await downloadKundaliStrengthPdf({
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
        chartStyle,
        isEn,
        selectedDate,
        selectedPages: orderedSelectedPages.map((p) => p.id),
        onProgress: (page, total, label) => {
          setStatusMessage(
            isEn
              ? `Rendering Page ${page}/${total}: ${label}`
              : `पृष्ठ ${page}/${total} तैयार हो रहा है: ${label}`
          );
        },
      });
      const doneMsg = isEn
        ? `Downloaded ${res.filename}`
        : `PDF डाउनलोड हुई: ${res.filename}`;
      setStatusMessage(doneMsg);
      showToast(doneMsg, 'success');
      window.setTimeout(() => setStatusMessage(null), 5000);
    } catch {
      const errMsg = isEn ? 'Could not generate PDF.' : 'PDF बनाने में त्रुटि आई।';
      setStatusMessage(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const yogakarakaNames =
    functional.yogakarakaKeys.length > 0
      ? functional.yogakarakaKeys
          .map((k) => (isEn ? PLANET_NAME_EN[k] : shadbala.planets[k]?.nameHi || k))
          .join(', ')
      : isEn
        ? 'Combined Benefics'
        : 'संयुक्त शुभ ग्रह';

  const moonPos = kundali.planets.find((p) => p.key === 'moon')!;
  const bestMonth = [...roadmap].sort((a, b) => b.score - a.score)[0];
  const cautionMonth = [...roadmap].sort((a, b) => a.score - b.score)[0];
  const activeYogas = yogasReport.activeAuspicious.slice(0, 6);
  const topDrishtis = consultation.drishtis.slice(0, 6);
  const nakshatra = consultation.nakshatra;

  return createPortal(
    <div
      className="kundali-print-portal fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={
        isEn
          ? `Complete ${totalVisiblePages}-Page Print and PDF Kundali Analysis Dossier`
          : `${totalVisiblePages}-पृष्ठ संपूर्ण जन्म कुंडली विश्लेषण प्रिंट व PDF पूर्वावलोकन`
      }
    >
      {/* Floating Control Toolbar (Hidden when printing) */}
      <div className="no-print sticky top-0 z-20 mx-auto mb-5 max-w-[960px] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-4 py-3 shadow-lg flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-title text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {isEn
                ? `Full Kundali Report (${totalVisiblePages} A4 Pages)`
                : `संपूर्ण कुंडली रिपोर्ट (${totalVisiblePages} A4 पृष्ठ)`}
            </span>

            {/* Chart Style Switch */}
            <div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 text-label-sm">
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-2.5 py-1 rounded whitespace-nowrap ${
                  chartStyle === 'north'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'North' : 'उत्तर'}
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-2.5 py-1 rounded whitespace-nowrap ${
                  chartStyle === 'south'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? 'South' : 'दक्षिण'}
              </button>
            </div>

            {/* Language Switch */}
            <div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 text-label-sm">
              <button
                type="button"
                onClick={() => setSheetLang('en')}
                className={`px-2.5 py-1 rounded whitespace-nowrap ${
                  sheetLang === 'en'
                    ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setSheetLang('hi')}
                className={`px-2.5 py-1 rounded whitespace-nowrap ${
                  sheetLang === 'hi'
                    ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCustomizePages((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-label-sm whitespace-nowrap ${
                showCustomizePages
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                tune
              </span>
              <span>{isEn ? 'Customize Sections' : 'अध्याय चुनें'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                print
              </span>
              <span>
                {isEn
                  ? `Print (${totalVisiblePages} Pages)`
                  : `${totalVisiblePages} पृष्ठ प्रिंट`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                {exportingPdf ? 'hourglass_top' : 'picture_as_pdf'}
              </span>
              <span>
                {exportingPdf
                  ? isEn
                    ? 'Generating…'
                    : 'बन रहा है…'
                  : isEn
                    ? `Download ${totalVisiblePages}-Page PDF`
                    : `${totalVisiblePages}-पृष्ठ PDF डाउनलोड`}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close print preview' : 'बंद करें'}
              className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
          </div>
        </div>

        {/* Optional Section Customization Panel */}
        {showCustomizePages && (
          <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Select sections to include in Print & PDF export:'
                  : 'प्रिंट एवं PDF में शामिल करने के लिए अध्याय चुनें:'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedPageIds(ALL_KUNDALI_REPORT_PAGE_IDS)}
                  className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium hover:border-light-primary"
                >
                  {isEn ? 'All 11 Pages (Full)' : 'सभी ११ पृष्ठ (संपूर्ण)'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPageIds(
                      KUNDALI_REPORT_PAGES.filter((p) => p.coreIncluded).map((p) => p.id)
                    )
                  }
                  className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium hover:border-light-primary"
                >
                  {isEn ? 'Core 6 Summary' : 'मुख्य ६ सार'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPageIds(['precautionsGemsUpaay', 'lalKitab', 'dashaTransitions'])
                  }
                  className="px-2 py-0.5 rounded border border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/20 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:border-rose-500"
                >
                  {isEn ? '💎 Remedies & Lal Kitab (3P)' : '💎 उपाय व लाल किताब रिपोर्ट'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {KUNDALI_REPORT_PAGES.map((pg) => {
                const checked = selectedPageIds.includes(pg.id);
                return (
                  <label
                    key={pg.id}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      checked
                        ? 'border-light-primary/60 dark:border-dark-primary/60 bg-light-primary/5 dark:bg-dark-primary/10 text-light-on-surface dark:text-dark-on-surface font-medium'
                        : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePageSelection(pg.id)}
                      className="accent-[#6E091C]"
                    />
                    <span className="truncate">{isEn ? pg.shortEn : pg.shortHi}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Page Jump Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
            {isEn ? 'Jump to:' : 'पृष्ठ देखें:'}
          </span>
          {orderedSelectedPages.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => handleJumpToPage(pg.id)}
              className="px-2 py-0.5 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap"
            >
              {idx + 1}. {isEn ? pg.shortEn.replace(/^P\d+\s*/, '') : pg.shortHi.replace(/^[०-९\d]+\s*/, '')}
            </button>
          ))}
        </div>

        {statusMessage && (
          <div className="w-full text-label-sm text-light-primary dark:text-dark-primary pt-1.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            {statusMessage}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* PAGE 1: BIRTH CHART (D1 / D9) & SIDEREAL NAVAGRAHA TABLE            */}
      {/* =================================================================== */}
      {isPageIncluded('charts') && (
      <article
        id="kundali-print-charts"
        className={`kundali-print-page ${lastPageId === 'charts' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-5 scroll-mt-36`}
      >
        {/* Archival Header */}
        <header className="border-t-4 border-[#6E091C] pt-4 pb-3 border-b border-[#D4C5B3] flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#B83B1D] block">
              {isEn
                ? `Complete Vedic Birth Chart, Analysis, Dasha & Lal Kitab Dossier (${totalVisiblePages} Pages)`
                : `संपूर्ण वैदिक जन्म कुंडली, ग्रह-बल, दशा, लाल किताब एवं उपाय विवरणिका (${totalVisiblePages} पृष्ठ)`}
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#1C1814] mt-0.5">
              {kundali.name.trim() || (isEn ? 'Personal Janam Kundali' : 'व्यक्तिगत जन्म कुंडली')}
            </h1>
          </div>

          <div className="text-right text-xs text-[#645B50] font-mono tabular-nums">
            <div>
              {isEn ? 'Lahiri Ayanamsa' : 'लाहिड़ी अयनांश'}: {kundali.ayanamsaFormatted}
            </div>
            <div className="font-sans font-semibold text-[#6E091C] mt-0.5">
              {isEn
                ? `Active Dasha: ${PLANET_NAME_EN[dasha.activeMahadasha.planet.key]} / ${PLANET_NAME_EN[dasha.activeAntardasha.planet.key]}`
                : `वर्तमान दशा: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`}
            </div>
          </div>
        </header>

        {/* Birth Details Strip */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded border border-[#DDD1C0] bg-[#F7F1E5] p-3 text-xs">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6F62]">
              {isEn ? 'Birth Date & Time' : 'जन्म तिथि व समय'}
            </dt>
            <dd className="font-mono font-semibold text-[#1C1814] mt-0.5 tabular-nums">
              {kundali.birthDateStr} · {kundali.birthTimeStr}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6F62]">
              {isEn ? 'Birth Place' : 'जन्म स्थान'}
            </dt>
            <dd className="font-semibold text-[#1C1814] mt-0.5">
              {isEn ? kundali.city.nameEn ?? kundali.city.nameHi : kundali.city.nameHi} (
              {kundali.city.lat.toFixed(2)}°N, {kundali.city.lon.toFixed(2)}°E)
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6F62]">
              {isEn ? 'Lagna (Ascendant)' : 'लग्न व अंश'}
            </dt>
            <dd className="font-semibold text-[#1C1814] mt-0.5">
              {isEn
                ? `${RASHI_SHORT_EN[kundali.lagnaRashiIndex]} · ${kundali.avakahada.lagnaDegreeFormatted}`
                : `${kundali.lagnaRashiNameHi} · ${kundali.avakahada.lagnaDegreeFormatted}`}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6F62]">
              {isEn ? 'Moon Rashi & Nakshatra' : 'जन्म राशि व नक्षत्र'}
            </dt>
            <dd className="font-semibold text-[#1C1814] mt-0.5">
              {isEn
                ? `${RASHI_SHORT_EN[moonPos.rashiIndex]} · ${kundali.avakahada.janmaNakshatraHi} P${kundali.avakahada.janmaPada}`
                : `${kundali.avakahada.janmaRashiHi} · ${kundali.avakahada.janmaNakshatraHi} (${kundali.avakahada.janmaPada})`}
            </dd>
          </div>
        </dl>

        {/* Side-by-Side D1 Lagna & D9 Navamsha Charts */}
        <section className="grid grid-cols-2 gap-6 items-start">
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-base font-bold text-[#6E091C] text-center">
              {isEn
                ? `Lagna Chart (D1) — ${RASHI_SHORT_EN[kundali.lagnaRashiIndex]}`
                : `लग्न कुंडली (D1) — ${kundali.lagnaRashiNameHi}`}
            </h2>
            <div className="max-w-[330px] mx-auto w-full">
              {chartStyle === 'north' ? (
                <NorthIndianChartSvg
                  houses={d1Houses}
                  centerLabel="D1"
                  useEnglish={isEn}
                  ariaLabel="Printable D1 Lagna Chart"
                  lagnaDegree={kundali.lagnaDegreeInRashi}
                />
              ) : (
                <SouthIndianChartSvg
                  houses={d1Houses}
                  lagnaRashiIndex={kundali.lagnaRashiIndex}
                  centerTitle={isEn ? 'D1 Lagna' : 'लग्न (D1)'}
                  centerSubtitle={kundali.avakahada.lagnaDegreeFormatted}
                  useEnglish={isEn}
                />
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-base font-bold text-[#6E091C] text-center">
              {isEn
                ? `Navamsha Chart (D9) — ${RASHI_SHORT_EN[kundali.navamshaLagnaRashiIndex]}`
                : `नवांश कुंडली (D9) — ${kundali.navamshaLagnaRashiNameHi}`}
            </h2>
            <div className="max-w-[330px] mx-auto w-full">
              {chartStyle === 'north' ? (
                <NorthIndianChartSvg
                  houses={d9Houses}
                  centerLabel="D9"
                  useEnglish={isEn}
                  ariaLabel="Printable D9 Navamsha Chart"
                />
              ) : (
                <SouthIndianChartSvg
                  houses={d9Houses}
                  lagnaRashiIndex={kundali.navamshaLagnaRashiIndex}
                  centerTitle={isEn ? 'D9 Navamsha' : 'नवांश (D9)'}
                  centerSubtitle={kundali.navamshaLagnaRashiNameHi}
                  useEnglish={isEn}
                />
              )}
            </div>
          </div>
        </section>

        {/* Avakahada One-Line Strip */}
        <div className="rounded border border-[#DDD1C0] bg-[#F7F1E5] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2A221C]">
          <span>
            <strong>{isEn ? 'Syllable:' : 'नामाक्षर:'}</strong> {kundali.avakahada.nameSyllableHi}
          </span>
          <span>
            <strong>{isEn ? 'Gana:' : 'गण:'}</strong> {kundali.avakahada.ganaHi}
          </span>
          <span>
            <strong>{isEn ? 'Nadi:' : 'नाड़ी:'}</strong> {kundali.avakahada.nadiHi}
          </span>
          <span>
            <strong>{isEn ? 'Yoni:' : 'योनि:'}</strong> {kundali.avakahada.yoniHi}
          </span>
          <span>
            <strong>{isEn ? 'Paya:' : 'पाया:'}</strong> {kundali.avakahada.payaHi}
          </span>
          <span>
            <strong>{isEn ? 'Element:' : 'तत्व:'}</strong> {kundali.avakahada.tattvaHi}
          </span>
        </div>

        {/* Full Navagraha Longitudes, Baladi Avastha & Dignity Table */}
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between border-b border-[#D4C5B3] pb-1">
            <h2 className="font-headline text-base font-bold text-[#6E091C]">
              {isEn
                ? 'Navagraha Sidereal Longitudes, Baladi Avastha & Dignity'
                : 'नवग्रह स्पष्ट अंश, नक्षत्र, बलादि अवस्था एवं बल तालिका'}
            </h2>
            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
              {isEn
                ? '(R) Retrograde · (C) Combust · ★ Vargottama · ✦ Pushkara'
                : '(व) वक्री · (अ) अस्त · ★ वर्गोत्तम · ✦ पुष्कर'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[11px] text-[#4A4035]">
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Sign (D1)' : 'राशि (D1)'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Degree' : 'अंश'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'House' : 'भाव'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Nakshatra / Pada' : 'नक्षत्र / चरण'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'D9 Sign' : 'नवांश (D9)'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Baladi Avastha' : 'बलादि अवस्था'}</th>
                  <th className="py-1.5 px-2 font-semibold">{isEn ? 'Dignity' : 'अवस्था व बल'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8]">
                {kundali.planets.map((p, idx) => {
                  const isVarg = p.rashiIndex === p.navamshaRashiIndex;
                  const isPushkara = isPushkaraNavamsha(p.siderealLon);
                  return (
                    <tr key={p.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6EE]'}>
                      <td className="py-1.5 px-2 font-semibold whitespace-nowrap">
                        {p.symbol} {isEn ? PLANET_NAME_EN[p.key] : p.nameHi}
                        {p.isRetrograde ? (isEn ? ' (R)' : ' (व)') : ''}
                        {p.isCombust ? (isEn ? ' (C)' : ' (अ)') : ''}
                        {p.inGrahaYuddha ? (isEn ? ' War' : ' युद्ध') : ''}
                      </td>
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        {isEn ? RASHI_SHORT_EN[p.rashiIndex] : p.rashiNameHi}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums whitespace-nowrap">
                        {p.degreeFormatted}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums">H{p.house}</td>
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        {p.nakshatraNameHi} · {p.nakshatraPada}
                      </td>
                      <td className={`py-1.5 px-2 whitespace-nowrap ${isVarg || isPushkara ? 'font-semibold text-[#1B6B46]' : ''}`}>
                        {isEn ? RASHI_SHORT_EN[p.navamshaRashiIndex] : p.navamshaRashiNameHi}
                        {isVarg ? ' ★' : ''}
                        {isPushkara ? ' ✦' : ''}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums text-[11px] whitespace-nowrap">
                        {isEn ? p.baladiAvasthaLabelEn ?? '—' : p.baladiAvasthaLabelHi ?? '—'}
                      </td>
                      <td
                        className={`py-1.5 px-2 font-semibold whitespace-nowrap ${
                          p.hasNeechaBhanga
                            ? 'text-[#B83B1D]'
                            : p.dignity === 'exalted' || p.dignity === 'own'
                              ? 'text-[#1B6B46]'
                              : p.dignity === 'debilitated' || p.dignity === 'enemy'
                                ? 'text-[#9F2B2B]'
                                : 'text-[#645B50]'
                        }`}
                      >
                        {p.hasNeechaBhanga
                          ? isEn
                            ? 'Neecha Bhanga'
                            : 'नीच भंग'
                          : p.dignityLabelHi}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} · {isEn ? 'Birth Chart D1 / D9 & Navagraha' : 'जन्म कुंडली एवं नवग्रह'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('charts')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('charts')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 2: DIVISIONAL CHARTS (D10, CHALIT, D2, D7), JAIMINI & ELEMENTS */}
      {/* =================================================================== */}
      {isPageIncluded('vargaJaimini') && (
        <PrintVargaJaiminiPage
          kundali={kundali}
          chartStyle={chartStyle}
          isEn={isEn}
          pageNumber={getPageNum('vargaJaimini')}
          totalPages={totalVisiblePages}
          isLastPage={lastPageId === 'vargaJaimini'}
        />
      )}

      {/* =================================================================== */}
      {/* PAGE 3: SHADBALA, SAV (337) & BIRTH NAKSHATRA DEEP PROFILE          */}
      {/* =================================================================== */}
      {isPageIncluded('shadbala') && (
      <article
        id="kundali-print-shadbala"
        className={`kundali-print-page ${lastPageId === 'shadbala' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? 'Planetary Strength (Shadbala & SAV) + Birth Nakshatra Deep Profile'
              : 'ग्रह-बल (षड्बल व सर्वाष्टकवर्ग) एवं जन्म नक्षत्र गहन विश्लेषण'}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn ? '60 Virupas = 1 Rupa · Classical BPHS Standard' : '६० विरूप = १ रूप · बृहत् पाराशर मानक'}
          </span>
        </header>

        {/* 6-Fold Shadbala Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[11px] text-[#4A4035]">
                <th className="py-1.5 px-2 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Sthana' : 'स्थान'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Dig' : 'दिग'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Kala' : 'काल'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Cheshta' : 'चेष्टा'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Naisarg.' : 'नैसर्गिक'}</th>
                <th className="py-1.5 px-1.5 font-semibold text-right">{isEn ? 'Drik' : 'दृष्टि'}</th>
                <th className="py-1.5 px-2 font-semibold text-right">{isEn ? 'Rupas / Req' : 'रूप / मानक'}</th>
                <th className="py-1.5 px-2 font-semibold text-right">{isEn ? 'Ratio' : 'अनुपात'}</th>
                <th className="py-1.5 px-2 font-semibold text-right">{isEn ? 'Ishta / Kashta' : 'इष्ट / कष्ट'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8] font-mono tabular-nums">
              {SEVEN_ORDER.map((key, idx) => {
                const sb = shadbala.planets[key];
                const pct = Math.round(sb.strengthRatio * 100);
                return (
                  <tr key={key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6EE]'}>
                    <td className="py-1 px-2 font-sans font-semibold whitespace-nowrap">
                      {sb.symbol} {isEn ? sb.nameEn : sb.nameHi}{' '}
                      <span className="font-mono tabular-nums text-[10px] text-[#645B50]">#{sb.rank}</span>
                    </td>
                    <td className="py-1 px-1.5 text-right">{sb.sthanaBala.toFixed(1)}</td>
                    <td className="py-1 px-1.5 text-right">{sb.digBala.toFixed(1)}</td>
                    <td className="py-1 px-1.5 text-right">{sb.kalaBala.toFixed(1)}</td>
                    <td className="py-1 px-1.5 text-right">{sb.cheshtaBala.toFixed(1)}</td>
                    <td className="py-1 px-1.5 text-right">{sb.naisargikaBala.toFixed(1)}</td>
                    <td className="py-1 px-1.5 text-right">
                      {sb.drikBala >= 0 ? '+' : ''}
                      {sb.drikBala.toFixed(1)}
                    </td>
                    <td className="py-1 px-2 text-right font-semibold">
                      {sb.totalRupas.toFixed(2)} / {sb.requiredRupas.toFixed(1)}
                    </td>
                    <td
                      className={`py-1 px-2 text-right font-bold ${
                        sb.strengthRatio >= 1.1
                          ? 'text-[#1B6B46]'
                          : sb.strengthRatio >= 0.95
                            ? 'text-[#B45309]'
                            : 'text-[#9F2B2B]'
                      }`}
                    >
                      {pct}%
                    </td>
                    <td className="py-1 px-2 text-right text-[#4A4035]">
                      {sb.ishtaPhala.toFixed(0)} / {sb.kashtaPhala.toFixed(0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Visual Shadbala Benchmark Bars */}
        <section className="rounded border border-[#DDD1C0] bg-white p-3.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#6E091C]">
              {isEn
                ? 'Ranked Strength vs. 100% Classical Minimum'
                : 'न्यूनतम शास्त्रीय मानक (१००%) की तुलना में ग्रह बल'}
            </span>
            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
              {isEn
                ? `Strongest: ${shadbala.strongestPlanet.nameEn} · Weakest: ${shadbala.weakestPlanet.nameEn}`
                : `सर्वाधिक बली: ${shadbala.strongestPlanet.nameHi} · न्यून बल: ${shadbala.weakestPlanet.nameHi}`}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            {shadbala.rankedList.map((sb) => {
              const pct = Math.round(sb.strengthRatio * 100);
              const barPct = Math.min(100, Math.round((pct / 160) * 100));
              const fillColor =
                sb.strengthRatio >= 1.1
                  ? 'bg-[#1B6B46]'
                  : sb.strengthRatio >= 0.95
                    ? 'bg-[#C26D1F]'
                    : 'bg-[#9F2B2B]';
              return (
                <div key={sb.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-3 sm:col-span-2 font-semibold truncate">
                    {sb.symbol} {isEn ? sb.nameEn : sb.nameHi}
                  </span>
                  <div className="col-span-6 sm:col-span-8 relative h-3 rounded bg-[#F2EBE0] overflow-hidden">
                    <span
                      className="absolute top-0 bottom-0 w-[1.5px] bg-[#6E091C]/70 z-10"
                      style={{ left: '62.5%' }}
                      aria-hidden="true"
                    />
                    <div
                      className={`h-full rounded ${fillColor}`}
                      style={{ width: `${Math.max(6, barPct)}%` }}
                    />
                  </div>
                  <span className="col-span-3 sm:col-span-2 text-right font-mono tabular-nums font-semibold">
                    {pct}% ({sb.totalRupas.toFixed(1)}R)
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 12-House Sarvashtakavarga (337 Bindus) Grid + Functional Nature */}
        <section className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D4C5B3] pb-1">
            <h3 className="font-headline text-sm font-bold text-[#6E091C]">
              {isEn
                ? '12-House Sarvashtakavarga (337 Bindus) & Lagna Roles'
                : '१२-भाव सर्वाष्टकवर्ग (३३७ बिंदु) व लग्न भूमिका'}
            </h3>
            <span className="font-mono tabular-nums text-[10px] text-[#645B50]">
              {isEn ? 'Over 30 strong · 25–30 medium · under 25 weak' : '30 से ज़्यादा प्रबल · 25–30 मध्यम · 25 से कम कमज़ोर'}
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
            {ashtakavargaReport.houses.map((h) => (
              <div
                key={h.houseNumber}
                className={`rounded border border-[#D4C5B3] py-1.5 px-1 text-center ${
                  h.savBindus > 30
                    ? 'bg-[#EDF7F1]'
                    : h.savBindus <= 24
                      ? 'bg-[#FCEEEE]'
                      : 'bg-[#FAF6EE]'
                }`}
              >
                <div className="font-mono tabular-nums text-[10px] text-[#645B50]">H{h.houseNumber}</div>
                <div
                  className={`font-mono text-sm font-bold tabular-nums ${
                    h.savBindus > 30
                      ? 'text-[#1B6B46]'
                      : h.savBindus <= 24
                        ? 'text-[#9F2B2B]'
                        : 'text-[#9A6314]'
                  }`}
                >
                  {h.savBindus}
                </div>
                <div className="text-[9px] text-[#4A4035] truncate">
                  {isEn ? RASHI_SHORT_EN[h.rashiIndex] : h.rashiNameHi}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded border border-[#DDD1C0] bg-[#F7F1E5] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1B6B46]">
              ● {isEn ? 'Yogakaraka:' : 'योगकारक:'} {yogakarakaNames}
            </span>
            <span className="font-semibold text-[#9F2B2B]">
              ▲ {isEn ? 'Badhakesh (Watch Point):' : 'बाधकेश (सावधानी बिंदु):'}{' '}
              {isEn
                ? `${PLANET_NAME_EN[functional.badhakeshKey]} (H${functional.badhakaHouse})`
                : `${functional.badhakeshNameHi} (${functional.badhakaHouse}वाँ भाव)`}
            </span>
          </div>
        </section>

        {/* Birth Nakshatra & Pada Deep Analysis (Pros, Cons & Upaay) */}
        {BOOK_REPORT ? <BookCells cells={[nakshatraCell(kundali, isEn)]} isEn={isEn} /> : (
        <section className="rounded border border-[#C8BCA8] bg-white p-3.5 flex flex-col gap-2 text-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DAC8] pb-1.5">
            <h3 className="font-headline text-sm font-bold text-[#6E091C]">
              {isEn
                ? `Birth Nakshatra & Pada Profile: ${nakshatra.nameEn} (Pada ${nakshatra.pada}) — ${nakshatra.archetypeEn}`
                : `जन्म नक्षत्र एवं चरण विशेष: ${nakshatra.nameHi} (चरण ${nakshatra.pada}) — ${nakshatra.archetypeHi}`}
            </h3>
            <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
              {isEn ? `Lord: ${nakshatra.lordEn}` : `स्वामी: ${nakshatra.lordHi}`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 leading-relaxed">
            <div className="flex flex-col gap-1.5">
              <p className="text-[#1C1814]">
                <strong className="text-[#1B6B46]">
                  ● {isEn ? 'Core Strengths & Pros: ' : 'स्वाभाविक शक्ति व लाभ (Pros): '}
                </strong>
                {isEn ? nakshatra.everydayPersonalityEn : nakshatra.everydayPersonalityHi}
              </p>
              <p className="text-[#4A4035]">
                <strong>{isEn ? 'Career, Money & Bonds: ' : 'करियर, धन व रिश्ते: '}</strong>
                {isEn
                  ? `${nakshatra.careerAndMoneyEdgeEn} ${nakshatra.relationshipStyleEn}`
                  : `${nakshatra.careerAndMoneyEdgeHi} ${nakshatra.relationshipStyleHi}`}
              </p>
            </div>
            <div className="flex flex-col gap-1.5 border-t sm:border-t-0 sm:border-l border-[#E5DAC8] pt-2 sm:pt-0 sm:pl-3">
              <p className="text-[#9F2B2B]">
                <strong>
                  ▲ {isEn ? 'Blind-Spots & Cons: ' : 'कमज़ोरी व सावधानी (Cons): '}
                </strong>
                {isEn ? nakshatra.blindSpotPrecautionEn : nakshatra.blindSpotPrecautionHi}
              </p>
              <p className="text-[#1B6B46]">
                <strong>
                  ● {isEn ? 'Practical Action & Upaay: ' : 'व्यावहारिक समाधान (Upaay): '}
                </strong>
                {isEn
                  ? `${nakshatra.realLifeImplementationEn} (${nakshatra.padaNuanceEn})`
                  : `${nakshatra.realLifeImplementationHi} (${nakshatra.padaNuanceHi})`}
              </p>
            </div>
          </div>
        </section>
        )}

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} ·{' '}
            {isEn ? 'Shadbala, SAV & Birth Nakshatra Deep Profile' : 'षड्बल, सर्वाष्टकवर्ग एवं जन्म नक्षत्र'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('shadbala')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('shadbala')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 4: ALL 9 PLANETS (NAVAGRAHA) — REAL-LIFE PROS, CONS & UPAAY    */}
      {/* =================================================================== */}
      {isPageIncluded('planets') && (
      <article
        id="kundali-print-planets"
        className={`kundali-print-page ${lastPageId === 'planets' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? 'What each planet gives in its house'
              : 'नौ ग्रह अपने भाव में क्या देते हैं'}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn ? '● Benefic · ◆ Balanced · ▲ Needs Care' : '● शुभ · ◆ संतुलित · ▲ सावधानी'}
          </span>
        </header>

        {BOOK_REPORT ? <BookCells cells={planetCells(kundali, isEn)} isEn={isEn} /> : (
        <div className="flex flex-col gap-2.5">
          {consultation.planets.map((pl) => (
            <section
              key={pl.key}
              className={`rounded border p-2.5 text-[11.5px] leading-snug ${toneBorderBgClass(pl.tone)}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1 mb-1 border-b border-[#E5DAC8]">
                <div className="font-bold text-[#1C1814] flex flex-wrap items-center gap-1.5">
                  <span className={toneTextClass(pl.tone)}>{toneBadgeGlyph(pl.tone)}</span>
                  <span>
                    {pl.symbol} {isEn ? pl.nameEn : pl.nameHi} —{' '}
                    {isEn ? `H${pl.house} (${pl.rashiEn})` : `${pl.house}वाँ भाव (${pl.rashiHi})`}
                  </span>
                  <span className="font-mono tabular-nums font-normal text-[10.5px] text-[#645B50]">
                    {pl.degreeFormatted} · {pl.nakshatraNameHi} P{pl.nakshatraPada}
                  </span>
                </div>
                <span className={`font-semibold text-[11px] ${toneTextClass(pl.tone)}`}>
                  {isEn
                    ? `${pl.verdictLabelEn} · ${pl.functionalRoleEn}`
                    : `${pl.verdictLabelHi} · ${pl.functionalRoleHi}`}
                </span>
              </div>

              <p className="text-[#2C241D] mb-1">
                <strong>{isEn ? 'Everyday Life Effect: ' : 'दैनिक जीवन पर प्रभाव: '}</strong>
                {isEn ? pl.plainMeaningEn : pl.plainMeaningHi}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[#E5DAC8]/70">
                <p className="text-[#1B6B46]">
                  <strong>
                    ● {isEn ? 'Benefits (Pros) & Action: ' : 'लाभ (Pros) व व्यावहारिक कदम: '}
                  </strong>
                  {isEn ? pl.realLifeImplementationEn : pl.realLifeImplementationHi}
                </p>
                <p className="text-[#9F2B2B]">
                  <strong>
                    ▲ {isEn ? 'Cons / Precaution & Upaay: ' : 'सावधानी (Cons) व उपाय: '}
                  </strong>
                  {isEn ? pl.precautionEn : pl.precautionHi}
                </p>
              </div>
            </section>
          ))}
        </div>
        )}

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} ·{' '}
            {isEn ? 'All 9 planets' : 'नवग्रह फल'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('planets')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('planets')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 5: ALL 12 HOUSES (BHAAV & BHAVESH) — REAL-LIFE BLUEPRINT       */}
      {/* =================================================================== */}
      {isPageIncluded('houses') && (
      <article
        id="kundali-print-houses"
        className={`kundali-print-page ${lastPageId === 'houses' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? 'Where each house’s lord sits'
              : 'हर भाव का स्वामी कहाँ बैठा है'}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn ? 'Parashara, chapter 24' : 'पाराशर, अध्याय 24'}
          </span>
        </header>

        {BOOK_REPORT ? <BookCells cells={houseCells(kundali, isEn)} isEn={isEn} cols={2} /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {consultation.houses.map((hs) => (
            <section
              key={hs.houseNumber}
              className={`rounded border p-2.5 text-[11px] leading-snug flex flex-col gap-1 ${toneBorderBgClass(hs.tone)}`}
            >
              <div className="flex items-baseline justify-between gap-1.5 border-b border-[#E5DAC8] pb-1">
                <div className="font-bold text-[#1C1814]">
                  <span className={`mr-1 ${toneTextClass(hs.tone)}`}>{toneBadgeGlyph(hs.tone)}</span>
                  H{hs.houseNumber}: {isEn ? hs.titleEn : hs.titleHi}
                </div>
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#645B50] shrink-0">
                  {isEn
                    ? `Lord ${hs.lordNameEn}→H${hs.lordPlacedHouse} · SAV ${hs.savBindus}`
                    : `स्वामी ${hs.lordNameHi}→${hs.lordPlacedHouse} · SAV ${hs.savBindus}`}
                </span>
              </div>

              <p className="text-[#2C241D]">
                {isEn ? hs.bhaveshInsightEn : hs.bhaveshInsightHi}
              </p>

              <p className="text-[#1B6B46]">
                <strong>● {isEn ? 'Benefit / Do: ' : 'लाभ / करें: '}</strong>
                {isEn ? hs.realLifeImplementationEn : hs.realLifeImplementationHi}
              </p>

              <p className="text-[#9F2B2B]">
                <strong>▲ {isEn ? 'Caution / Upaay: ' : 'सावधानी / उपाय: '}</strong>
                {isEn ? hs.precautionEn : hs.precautionHi}
              </p>
            </section>
          ))}
        </div>
        )}

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} · {isEn ? '12 houses' : '१२ भाव'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('houses')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('houses')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 6: 6 REAL-LIFE DOMAINS + 6-DOSHA AUDIT + YOGAS & DRISHTI       */}
      {/* =================================================================== */}
      {isPageIncluded('domainsYogasDoshas') && (
      <article
        id="kundali-print-domainsYogasDoshas"
        className={`kundali-print-page ${lastPageId === 'domainsYogasDoshas' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? 'Yogas, doshas and planets sitting together'
              : 'योग, दोष और साथ बैठे ग्रह'}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn ? '' : ''}
          </span>
        </header>

        {/* 6 Real-Life Topics Grid */}
        {!HIDE_LIFE_TOPICS && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className={`rounded border p-3 text-[11.5px] leading-snug flex flex-col gap-1.5 ${toneBorderBgClass(topic.tone)}`}
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-[#E5DAC8] pb-1">
                <h3 className="font-bold text-[#1C1814]">
                  <span className={`mr-1 ${toneTextClass(topic.tone)}`}>
                    {toneBadgeGlyph(topic.tone)}
                  </span>
                  {isEn ? topic.titleEn : topic.titleHi}
                </h3>
                <span className={`font-mono font-bold text-xs tabular-nums ${toneTextClass(topic.tone)}`}>
                  {topic.score}/100 · {isEn ? topic.verdictLabelEn : topic.verdictLabelHi}
                </span>
              </div>

              <div className="text-[10.5px] font-mono tabular-nums text-[#645B50]">
                {isEn ? topic.keyFactorsEn : topic.keyFactorsHi}
              </div>

              <p className="text-[#2C241D]">
                {isEn ? topic.plainAnswerEn : topic.plainAnswerHi}
              </p>

              <p className="text-[#1B6B46]">
                <strong>● {isEn ? 'Pros / Action: ' : 'लाभ / व्यावहारिक कदम: '}</strong>
                {isEn ? topic.actionStepEn : topic.actionStepHi}
              </p>

              <p className="text-[#9F2B2B]">
                <strong>▲ {isEn ? 'Cons / Precaution: ' : 'सावधानी / क्या टालें: '}</strong>
                {isEn ? topic.precautionEn : topic.precautionHi}
              </p>
            </div>
          ))}
        </section>
        )}

        {/* Complete 6-Dosha Audit Strip */}
        <section className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D4C5B3] pb-1">
            <h3 className="font-headline text-sm font-bold text-[#6E091C]">
              {isEn
                ? `Dosha check (${doshReport.presentCount} Active / ${doshReport.clearCount} Clear)`
                : `दोष परीक्षण (${doshReport.presentCount} सक्रिय / ${doshReport.clearCount} दोष-मुक्त)`}
            </h3>
            <span className="font-mono tabular-nums text-[10px] text-[#645B50]">{doshReport.overallStatusHi}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-center text-[10.5px]">
            {doshReport.items.slice(0, 6).map((d) => (
              <div
                key={d.id}
                className={`rounded border p-1.5 ${
                  d.present
                    ? 'border-[#DFB8B8] bg-[#FCEEEE]'
                    : 'border-[#BDD8C9] bg-[#EDF7F1]'
                }`}
              >
                <div className="font-bold text-[#1C1814] truncate">{d.nameHi}</div>
                <div className={`font-semibold mt-0.5 ${d.present ? 'text-[#9F2B2B]' : 'text-[#1B6B46]'}`}>
                  {d.present ? `▲ ${d.severityLabelHi}` : isEn ? '● Clear' : '● दोष-मुक्त'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Row: Active Auspicious Yogas + Top Parashari Drishti */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded border border-[#C8BCA8] bg-white p-3.5 text-[11.5px] flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-[#1B6B46] border-b border-[#E5DAC8] pb-1">
              ● {isEn ? 'Yogas formed in full' : 'पूरे बने शुभ योग'}
            </h3>
            {activeYogas.length === 0 ? (
              <p className="text-[#4A4035] leading-relaxed">
                {isEn
                  ? 'No good yoga is formed in full.'
                  : 'कोई शुभ योग पूरा नहीं बना।'}
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {activeYogas.map((yg) => (
                  <li key={yg.id} className="leading-snug">
                    <div className="font-semibold text-[#1C1814]">
                      • {yg.nameHi}{' '}
                      <span className="font-mono tabular-nums text-[10px] text-[#1B6B46]">
                        ({yg.statusLabelHi})
                      </span>
                    </div>
                    <p className="text-[#4A4035] text-[11px]">{yg.significanceHi}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded border border-[#C8BCA8] bg-white p-3.5 text-[11.5px] flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#E5DAC8] pb-1">
              ◆ {BOOK_REPORT ? (isEn ? 'Planets sitting together' : 'साथ बैठे ग्रह') : isEn ? 'Major Planetary Aspects' : 'प्रमुख ग्रह दृष्टियाँ'}
            </h3>
            {BOOK_REPORT ? <BookCells cells={yutiCells(kundali, isEn)} isEn={isEn} empty={isEn ? 'No two planets share a sign.' : 'कोई दो ग्रह एक राशि में नहीं हैं।'} /> : topDrishtis.length === 0 ? (
              <p className="text-[#4A4035] leading-relaxed">
                {isEn
                  ? 'Planets act cleanly in their respective houses without intense cross-aspect friction.'
                  : 'आपकी कुंडली में ग्रह बिना तीव्र दृष्टि-टकराव के स्वतंत्र और स्पष्ट परिणाम देते हैं।'}
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {topDrishtis.map((d) => (
                  <li key={d.id} className="leading-snug">
                    <div className={`font-semibold ${toneTextClass(d.tone)}`}>
                      {toneBadgeGlyph(d.tone)} {d.fromSymbol}{' '}
                      {isEn ? d.fromNameEn : d.fromNameHi} (H{d.fromHouse}) → {d.toSymbol}{' '}
                      {isEn ? d.toNameEn : d.toNameHi} (H{d.toHouse})
                    </div>
                    <p className="text-[#4A4035] text-[11px]">
                      {isEn
                        ? `${d.plainLifeEffectEn} Caution: ${d.precautionEn}`
                        : `${d.plainLifeEffectHi} सावधानी: ${d.precautionHi}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} · {isEn ? 'Yogas and doshas' : 'योग व दोष'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('domainsYogasDoshas')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('domainsYogasDoshas')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 7: 120-YEAR VIMSHOTTARI DASHA & SANDHI REMEDIES                */}
      {/* =================================================================== */}
      {isPageIncluded('dashaTransitions') && (
        <PrintDashaTransitionsPage
          kundali={kundali}
          dasha={dasha}
          selectedDate={selectedDate}
          isEn={isEn}
          pageNumber={getPageNum('dashaTransitions')}
          totalPages={totalVisiblePages}
          isLastPage={lastPageId === 'dashaTransitions'}
        />
      )}

      {/* =================================================================== */}
      {/* PAGE 8: MAJOR LIFE EVENTS TIMELINE & SPOUSE PROFILE                 */}
      {/* =================================================================== */}
      {isPageIncluded('lifeEventsSpouse') && (
        <PrintLifeEventsSpousePage
          kundali={kundali}
          dasha={dasha}
          selectedDate={selectedDate}
          isEn={isEn}
          pageNumber={getPageNum('lifeEventsSpouse')}
          totalPages={totalVisiblePages}
          isLastPage={lastPageId === 'lifeEventsSpouse'}
        />
      )}

      {/* =================================================================== */}
      {/* PAGE 9: MALEFIC PRECAUTIONS, 12-MONTH ROADMAP, GEMS & 7-DAY UPAAY   */}
      {/* =================================================================== */}
      {isPageIncluded('precautionsGemsUpaay') && (
      <article
        id="kundali-print-precautionsGemsUpaay"
        className={`kundali-print-page ${lastPageId === 'precautionsGemsUpaay' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? 'Malefic Precautions, 12-Month Roadmap, Gemstones & 7-Day Upaay'
              : 'अशुभ सावधानियाँ, १२-माह अवसर, रत्न-रुद्राक्ष एवं ७-दिवसीय उपाय'}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn ? 'Calm, Actionable Safeguards — Zero Fear' : 'शांत व व्यावहारिक समाधान — बिना किसी भय के'}
          </span>
        </header>

        {/* Prioritized Malefic & Dosha Precautions Radar */}
        <section className="flex flex-col gap-2">
          <h3 className="font-headline text-sm font-bold text-[#9F2B2B]">
            ▲{' '}
            {isEn
              ? `Prioritized Malefic / Dosha Precautions & Solutions (${consultation.precautions.length} Points)`
              : `प्रमुख अशुभ प्रभाव, सावधानियाँ एवं सरल उपाय (${consultation.precautions.length} बिंदु)`}
          </h3>

          {consultation.precautions.length === 0 ? (
            <div className="rounded border border-[#1B6B46] bg-[#EDF7F1] p-3 text-xs font-semibold text-[#1B6B46]">
              ●{' '}
              {isEn
                ? 'No severe malefic red flags detected — maintain steady daily discipline, gratitude, and calm habits.'
                : 'कुंडली में कोई तीव्र अशुभ दोष नहीं मिला — नियमित अनुशासन और सात्त्विक जीवनशैली बनाए रखें।'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {consultation.precautions.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className={`rounded border p-2.5 text-[11px] leading-snug flex flex-col gap-1 ${
                    item.severity === 'high'
                      ? 'border-[#C98989] bg-[#FFFDFB]'
                      : 'border-[#D4C5B3] bg-white'
                  }`}
                >
                  <div
                    className={`font-bold pb-1 border-b border-[#E5DAC8] ${
                      item.severity === 'high' ? 'text-[#9F2B2B]' : 'text-[#B45309]'
                    }`}
                  >
                    {item.severity === 'high' ? '▲' : '◆'} {isEn ? item.titleEn : item.titleHi}
                  </div>
                  <p className="text-[#2C241D]">
                    {isEn ? item.whyItMattersInRealLifeEn : item.whyItMattersInRealLifeHi}
                  </p>
                  <p className="text-[#9F2B2B]">
                    <strong>{isEn ? 'Avoid: ' : 'टालें: '}</strong>
                    {isEn ? item.whatToAvoidEn : item.whatToAvoidHi}
                  </p>
                  <p className="text-[#1B6B46]">
                    <strong>{isEn ? 'Solution / Upaay: ' : 'उपाय / समाधान: '}</strong>
                    {isEn ? item.whatToDoInsteadEn : item.whatToDoInsteadHi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Dasha Golden Rule Strip */}
        <section className="rounded border border-[#C8BCA8] bg-[#F7F1E5] p-3 text-xs leading-relaxed">
          <div className="font-bold text-[#6E091C] mb-1">
            ★{' '}
            {isEn
              ? `Active Dasha Golden Rule (${PLANET_NAME_EN[dasha.activeMahadasha.planet.key]} / ${PLANET_NAME_EN[dasha.activeAntardasha.planet.key]})`
              : `वर्तमान दशा का स्वर्ण नियम (${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi})`}
          </div>
          <p className="text-[#1C1814]">
            {isEn
              ? consultation.executiveBrief.goldenRuleNowEn
              : consultation.executiveBrief.goldenRuleNowHi}
          </p>
          <p className="text-[#4A4035] mt-1">
            <strong>{isEn ? 'Primary Strength Engine: ' : 'मुख्य शक्ति स्रोत: '}</strong>
            {isEn
              ? consultation.executiveBrief.strongestEngineEn
              : consultation.executiveBrief.strongestEngineHi}
          </p>
        </section>

        {/* Next 12-Month Opportunity Roadmap (Green vs. Caution Windows) */}
        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D4C5B3] pb-1">
            <h3 className="font-headline text-sm font-bold text-[#6E091C]">
              {isEn
                ? 'Next 12-Month Opportunity Roadmap (Dasha + Gochar + SAV)'
                : 'आगामी १२ माह अवसर व सावधानी सारणी (दशा + गोचर + SAV)'}
            </h3>
            <span className="font-mono tabular-nums text-[10px] text-[#645B50]">
              {isEn ? '● Green Window · ◆ Steady · ▲ Caution' : '● शुभ अवसर · ◆ संतुलित · ▲ सावधानी'}
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-12 gap-1">
            {roadmap.map((m) => (
              <div
                key={m.isoMonth}
                className={`rounded border py-1.5 px-1 text-center ${
                  m.tier === 'green'
                    ? 'border-[#1B6B46]/50 bg-[#EDF7F1]'
                    : m.tier === 'caution'
                      ? 'border-[#9F2B2B]/50 bg-[#FCEEEE]'
                      : 'border-[#D4C5B3] bg-[#FAF6EE]'
                }`}
              >
                <div className="font-mono tabular-nums text-[10px] text-[#4A4035]">
                  {isEn ? m.shortLabelEn : m.shortLabelHi}
                </div>
                <div
                  className={`font-mono text-sm font-bold tabular-nums ${
                    m.tier === 'green'
                      ? 'text-[#1B6B46]'
                      : m.tier === 'caution'
                        ? 'text-[#9F2B2B]'
                        : 'text-[#9A6314]'
                  }`}
                >
                  {m.score}
                </div>
                <div className="text-[9px] font-semibold">
                  {m.tier === 'green' ? '●' : m.tier === 'caution' ? '▲' : '◆'}
                </div>
              </div>
            ))}
          </div>

          {bestMonth && cautionMonth && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="rounded border border-[#BDD8C9] bg-[#FAFDFB] p-2 text-[#1B6B46]">
                <strong>
                  ● {isEn ? `Peak Window (${bestMonth.labelEn}, ${bestMonth.score}/100): ` : `श्रेष्ठ माह (${bestMonth.labelHi}, ${bestMonth.score}/100): `}
                </strong>
                {isEn ? bestMonth.bestForEn : bestMonth.bestForHi}
              </div>
              <div className="rounded border border-[#DFB8B8] bg-[#FFFDFC] p-2 text-[#9F2B2B]">
                <strong>
                  ▲ {isEn ? `Caution Window (${cautionMonth.labelEn}, ${cautionMonth.score}/100): ` : `सावधानी माह (${cautionMonth.labelHi}, ${cautionMonth.score}/100): `}
                </strong>
                {isEn ? cautionMonth.cautionEn : cautionMonth.cautionHi}
              </div>
            </div>
          )}
        </section>

        {/* Personalized Lagna-Safe Gemstone (Ratna) & Rudraksha Guide */}
        <section className="flex flex-col gap-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#D4C5B3] pb-1">
            {isEn
              ? 'Lagna-Based Gemstone (Ratna) & Rudraksha Prescription'
              : 'लग्न आधारित अनुकूल रत्न (Ratna) एवं रुद्राक्ष संदर्शिका'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[10.5px]">
            {gemstoneSlots.map((g) => (
              <div
                key={g.planetKey + g.tone}
                className={`rounded border p-2 space-y-0.5 ${
                  g.tone === 'avoid'
                    ? 'border-[#DFB8B8] bg-[#FFFDFC]'
                    : 'border-[#BDD8C9] bg-[#FAFDFB]'
                }`}
              >
                <div className={`font-bold ${g.tone === 'avoid' ? 'text-[#9F2B2B]' : 'text-[#1B6B46]'}`}>
                  {g.tone === 'avoid' ? '▲' : '●'} {isEn ? g.roleEn : g.roleHi}
                </div>
                <div className="font-bold text-xs text-[#1C1814]">{isEn ? g.gemEn : g.gemHi}</div>
                <div className="text-[#4A4035]">
                  {isEn ? `${g.metalEn} · ${g.fingerEn}` : `${g.metalHi} · ${g.fingerHi}`}
                </div>
                <div className="text-[#6E091C] font-semibold">
                  {isEn ? `${g.dayEn} · Rudraksha: ${g.rudrakshaEn}` : `${g.dayHi} · रुद्राक्ष: ${g.rudrakshaHi}`}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Personalized 7-Day Weekday Practical Upaay Schedule */}
        <section className="flex flex-col gap-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#D4C5B3] pb-1">
            {isEn
              ? 'Personalized 7-Day Practical Upaay & Lifestyle Routine (Zero Superstition)'
              : 'व्यक्तिगत ७-दिवसीय व्यावहारिक उपाय व दिनचर्या (सरल एवं वैज्ञानिक)'}
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[10.5px] text-[#4A4035]">
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Day' : 'वार'}</th>
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Planet & Focus' : 'ग्रह व प्राथमिकता'}</th>
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Practical Upaay & Daily Habit' : 'सरल उपाय व व्यावहारिक अभ्यास'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8]">
                {weekdayPlan.map((item, idx) => (
                  <tr
                    key={item.weekdayIndex}
                    className={
                      item.isPriorityPlanet
                        ? 'bg-[#FDF6EC]'
                        : idx % 2 === 0
                          ? 'bg-white'
                          : 'bg-[#FAF6EE]'
                    }
                  >
                    <td className="py-1.5 px-2 font-semibold whitespace-nowrap">
                      {isEn ? item.dayFullEn : item.dayFullHi}
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap">
                      <span className="font-semibold">
                        {item.planetSymbol} {isEn ? item.planetNameEn : item.planetNameHi}
                      </span>
                      <span
                        className={`block text-[10px] ${
                          item.isPriorityPlanet ? 'font-semibold text-[#B83B1D]' : 'text-[#645B50]'
                        }`}
                      >
                        {item.isPriorityPlanet ? '★ ' : ''}
                        {isEn ? item.priorityTagEn : item.priorityTagHi}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 leading-snug">
                      <span className="font-semibold text-[#1C1814]">
                        {isEn ? item.habitTitleEn : item.habitTitleHi}:{' '}
                      </span>
                      <span className="text-[#4A4035]">
                        {isEn ? item.habitDetailEn : item.habitDetailHi}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} ·{' '}
            {isEn
              ? 'Precautions, 12-Month Windows & 7-Day Upaay Schedule'
              : 'सावधानियाँ, १२-माह अवसर एवं ७-दिवसीय उपाय'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('precautionsGemsUpaay')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('precautionsGemsUpaay')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {/* =================================================================== */}
      {/* PAGE 10: LAL KITAB ANALYSIS, VARSHAPHAL, RINS & LAYMAN GUIDE        */}
      {/* =================================================================== */}
      {isPageIncluded('lalKitab') && (
      <article
        id="kundali-print-lalKitab"
        className={`kundali-print-page ${lastPageId === 'lalKitab' ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
      >
        <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-headline text-xl font-bold text-[#6E091C]">
            {isEn
              ? `Lal Kitab Analysis, Annual Varshaphal (Age ${lalKitabDeep.runningAge}) & Layman Guide`
              : `लाल किताब विश्लेषण, वार्षिक वर्षफल (आयु ${lalKitabDeep.runningAge}) एवं सरल जीवन उपाय`}
          </h2>
          <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
            {isEn
              ? `${isHidden('own-scores') ? '' : `Nek Balance: ${lalKitabDeep.nekScorePct}% `}(${lalKitabDeep.nekCount} Nek · ${lalKitabDeep.badCount} Needs Upaay)`
              : `${isHidden('own-scores') ? '' : `नेक संतुलन: ${lalKitabDeep.nekScorePct}% `}(${lalKitabDeep.nekCount} नेक · ${lalKitabDeep.badCount} उपाय योग्य)`}
          </span>
        </header>

        {/* Plain-Spoken Layman General-Life Verdict */}
        <section className="rounded border border-[#C8BCA8] bg-white p-3.5 text-xs space-y-2">
          <p className="leading-relaxed text-[#1C1814]">
            <strong className="text-[#6E091C]">
              {isEn ? 'General Life Narration: ' : 'सरल जीवन-सार: '}
            </strong>
            {isEn
              ? lalKitabDeep.overallLaymanVerdict.lifeStoryEn
              : lalKitabDeep.overallLaymanVerdict.lifeStoryHi}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="rounded border border-[#BDD8C9] bg-[#FAFDFB] p-2">
              <strong className="text-[#1B6B46] block mb-0.5">
                ● {isEn ? 'Good / Strengths' : 'शुभ / नेक पक्ष'}
              </strong>
              <span>
                {isEn
                  ? lalKitabDeep.overallLaymanVerdict.goodEn
                  : lalKitabDeep.overallLaymanVerdict.goodHi}
              </span>
            </div>
            <div className="rounded border border-[#DFB8B8] bg-[#FFFDFC] p-2">
              <strong className="text-[#9F2B2B] block mb-0.5">
                ▲ {isEn ? 'Bad / Watch-Out' : 'सावधानी / अशुभ'}
              </strong>
              <span>
                {isEn
                  ? lalKitabDeep.overallLaymanVerdict.badEn
                  : lalKitabDeep.overallLaymanVerdict.badHi}
              </span>
            </div>
            <div className="rounded border border-[#C8D8E8] bg-[#F7FAFD] p-2">
              <strong className="text-[#1D4ED8] block mb-0.5">
                ◆ {isEn ? 'Everyday Layman Remedy' : 'सरल व्यावहारिक उपाय'}
              </strong>
              <span>
                {isEn
                  ? lalKitabDeep.overallLaymanVerdict.laymanRemedyEn
                  : lalKitabDeep.overallLaymanVerdict.laymanRemedyHi}
              </span>
            </div>
            <div className="rounded border border-[#DFCFAF] bg-[#FFFDF9] p-2">
              <strong className="text-[#B45309] block mb-0.5">
                ★ {isEn ? 'Lal Kitab Household Upaay' : 'लाल किताब घरेलू उपाय'}
              </strong>
              <span>
                {isEn
                  ? lalKitabDeep.overallLaymanVerdict.lalKitabRemedyEn
                  : lalKitabDeep.overallLaymanVerdict.lalKitabRemedyHi}
              </span>
            </div>
          </div>
        </section>

        {/* Running Age Varshaphal Rotation Table */}
        <section className="flex flex-col gap-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#D4C5B3] pb-1">
            {isEn
              ? `Annual Varshaphal House Shifts (Running Year ${lalKitabDeep.runningAge} · 35-Yr Cycle: ${lalKitabDeep.activeCycle35.planetEn})`
              : `वार्षिक वर्षफल भाव-परिवर्तन (चलित आयु ${lalKitabDeep.runningAge} · ३५-वर्ष चक्र: ${lalKitabDeep.activeCycle35.planetHi})`}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[10.5px] text-[#4A4035]">
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Shift' : 'भाव परिवर्तन'}</th>
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Status' : 'स्थिति'}</th>
                  <th className="py-1 px-2 font-semibold">{isEn ? 'Annual Lal Kitab Upaay' : 'वार्षिक लाल किताब उपाय'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8]">
                {lalKitabDeep.varshaphalShifts.map((s, idx) => (
                  <tr key={s.planet.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6EE]'}>
                    <td className="py-1 px-2 font-semibold whitespace-nowrap">
                      {isEn ? PLANET_NAMES_EN[s.planet.key] : s.planet.nameHi}
                    </td>
                    <td className="py-1 px-2 font-mono tabular-nums whitespace-nowrap">
                      H{s.natalHouse} → H{s.annualHouse}
                    </td>
                    <td
                      className={`py-1 px-2 font-semibold whitespace-nowrap ${
                        s.annualVerdict === 'good'
                          ? 'text-[#1B6B46]'
                          : s.annualVerdict === 'challenging'
                            ? 'text-[#9F2B2B]'
                            : 'text-[#B45309]'
                      }`}
                    >
                      {s.annualVerdict === 'good'
                        ? isEn
                          ? '● Nek'
                          : '● नेक'
                        : s.annualVerdict === 'challenging'
                          ? isEn
                            ? '▲ Upaay'
                            : '▲ उपाय'
                          : isEn
                            ? '◆ Mixed'
                            : '◆ मिश्रित'}
                    </td>
                    <td className="py-1 px-2 text-[#4A4035]">
                      {isEn ? s.remedyEn : s.remedyHi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Active Karmic Rins & Do-Not-Donate Caution */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded border border-[#C8BCA8] bg-white p-2.5 space-y-1.5">
            <h4 className="font-bold text-[#6E091C]">
              {isEn
                ? `Active Karmic Rins (${lalKitabDeep.activeExtendedRinCount}/9)`
                : `सक्रिय कर्मिक ऋण (${lalKitabDeep.activeExtendedRinCount}/९)`}
            </h4>
            {lalKitabDeep.extendedRins.filter((r) => r.present).length === 0 ? (
              <p className="text-[#1B6B46]">
                {isEn
                  ? 'Clear — no major Lal Kitab Karmic Rin pressure active.'
                  : 'शुभ — कोई प्रमुख कर्मिक ऋण सक्रिय नहीं है।'}
              </p>
            ) : (
              lalKitabDeep.extendedRins
                .filter((r) => r.present)
                .slice(0, 4)
                .map((r) => (
                  <p key={r.id} className="leading-snug">
                    <strong className="text-[#9F2B2B]">▲ {isEn ? r.nameEn : r.nameHi}: </strong>
                    {isEn ? r.remedyEn : r.remedyHi}
                  </p>
                ))
            )}
          </div>
          <div className="rounded border border-[#C8BCA8] bg-[#FAF6EE] p-2.5 space-y-1.5">
            <h4 className="font-bold text-[#6E091C]">
              {isEn
                ? 'Do-Not-Donate Safety Table & Golden Rules'
                : 'दान सावधानी सारणी एवं स्वर्ण नियम'}
            </h4>
            {lalKitabDeep.donationCautions
              .filter((c) => c.status !== 'safe-to-donate')
              .slice(0, 4)
              .map((c) => (
                <p key={c.planetKey} className="leading-snug">
                  <strong className="text-[#9F2B2B]">
                    {isEn ? `${c.planetEn} (H${c.house})` : `${c.planetHi} (भाव ${c.house})`} —{' '}
                    {isEn ? c.ruleTitleEn : c.ruleTitleHi}:{' '}
                  </strong>
                  {isEn ? c.itemsEn : c.itemsHi}
                </p>
              ))}
            <p className="text-[#1B6B46] pt-1 border-t border-[#E5DAC8]">
              {isEn
                ? 'Golden Rule: Do Lal Kitab Upaay only between Sunrise & Sunset, one primary remedy at a time for 43 days.'
                : 'स्वर्ण नियम: सभी लाल किताब उपाय सूर्योदय से सूर्यास्त के बीच, एक समय में एक ही प्रमुख उपाय ४३ दिन करें।'}
            </p>
          </div>
        </section>

        <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
          <span>
            {kundali.name} ·{' '}
            {isEn
              ? 'Lal Kitab Analysis, Annual Varshaphal & Layman Remedies'
              : 'लाल किताब विश्लेषण, वार्षिक वर्षफल एवं सरल जीवन उपाय'}
          </span>
          <span className="font-mono tabular-nums">
            {isEn
              ? `Page ${getPageNum('lalKitab')} / ${totalVisiblePages}`
              : `पृष्ठ ${getPageNum('lalKitab')} / ${totalVisiblePages}`}
          </span>
        </footer>
      </article>
      )}

      {isPageIncluded('plainSummary') && (
        <PrintPlainSummaryPage
          kundali={kundali}
          dasha={dasha}
          doshReport={doshReport}
          yogasReport={yogasReport}
          selectedDate={selectedDate}
          isEn={isEn}
          pageNumber={getPageNum('plainSummary')}
          totalPages={totalVisiblePages}
          isLastPage={lastPageId === 'plainSummary'}
        />
      )}
    </div>,
    document.body
  );
};
