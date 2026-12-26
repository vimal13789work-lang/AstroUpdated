import { isHidden } from '../../data/unverifiedFeatures';
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { computeVargaChart, VARGA_CHART_LIST, type VargaChartId } from '../../lib/vargaAndChalit';
import {
  NorthIndianChartSvg,
  PLANET_NAME_EN,
  RASHI_SHORT_EN,
  SouthIndianChartSvg,
  type SimpleHouseCell,
} from './KundaliChartVisuals';
import { DrishtiWheelAndSkyAnalyzer } from './DrishtiWheelAndSkyAnalyzer';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import { DualTransitNatalChartCard } from './DualTransitNatalChartCard';
import { buildMasterAstrologerConsultation } from '../../lib/masterAstrologerReading';
import { JyotishTermTooltip } from '../common/JyotishTermTooltip';
import { TimeSensitivityBanner } from '../common/TimeSensitivityBanner';
import { KundaliPrintSheetModal } from './KundaliPrintSheetModal';

interface PersonalChartsViewProps {
  onOpenRectification?: () => void;
}

export const PersonalChartsView: React.FC<PersonalChartsViewProps> = ({
  onOpenRectification,
}) => {
  const { languageMode } = useAppSettings();
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [selectedVarga, setSelectedVarga] = useState<VargaChartId>('D9');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);
  const [isPrintSheetOpen, setIsPrintSheetOpen] = useState<boolean>(false);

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

  const vargaChart = useMemo(
    () => computeVargaChart(kundali, selectedVarga),
    [kundali, selectedVarga]
  );

  const vargaHouses: SimpleHouseCell[] = useMemo(
    () =>
      vargaChart.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        rashiNumber: h.rashiNumber,
        rashiNameHi: h.rashiNameHi,
        planets: h.planets.map((vp) => ({
          key: vp.planet.key,
          shortHi: vp.planet.shortHi,
          nameHi: vp.planet.nameHi,
          symbol: vp.planet.symbol,
          degree: vp.planet.degreeInRashi,
          isRetrograde: vp.planet.isRetrograde,
          badge: vp.isVargottama && selectedVarga === 'D9' ? '★' : undefined,
        })),
      })),
    [vargaChart, selectedVarga]
  );

  const activeHouseDetail =
    kundali.houses.find((h) => h.houseNumber === selectedHouse) ?? kundali.houses[0];
  const activeHouseLayman =
    consultation.houses.find((h) => h.houseNumber === selectedHouse) ?? consultation.houses[0];

  return (
    <div className="flex flex-col gap-gutter-xl">
      <BirthTimeNotice />
      {/* Header & Style / Varga Controls */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Divisional Charts, Bhava Chalit & Planetary Aspects' : 'लग्न, नवांश, वर्ग चक्र एवं ग्रह दृष्टि'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Personal Kundali Charts' : 'व्यक्तिगत कुंडली चक्र (D1 / D9 / वर्ग)'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {/* North / South Indian Segmented Control */}
          <div
            className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-0.5"
            role="group"
            aria-label="Chart tradition style"
          >
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-gutter-md py-1.5 rounded text-label-md transition-colors ${
                chartStyle === 'north'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'North Indian' : 'उत्तर भारतीय'}
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-gutter-md py-1.5 rounded text-label-md transition-colors ${
                chartStyle === 'south'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'South Indian' : 'दक्षिण भारतीय'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPrintSheetOpen(true)}
            className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              print
            </span>
            <span>{isEn ? 'Full Print & PDF' : 'संपूर्ण प्रिंट व PDF'}</span>
          </button>
        </div>
      </section>

      <TimeSensitivityBanner
        kundali={kundali}
        onOpenRectification={onOpenRectification}
        compact
      />

      {/* Varga Selector Strip */}
      <section className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Divisional chart selection">
        {VARGA_CHART_LIST.filter((v) => v.id !== 'D1').map((varga) => {
          const isActive = selectedVarga === varga.id;
          return (
            <button
              key={varga.id}
              type="button"
              onClick={() => setSelectedVarga(varga.id)}
              className={`px-gutter-md py-1.5 rounded text-label-md transition-colors ${
                isActive
                  ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
              }`}
            >
              {isEn ? varga.subtitleEn : varga.shortLabelHi}
            </button>
          );
        })}
      </section>

      {/* Side-by-Side D1 Lagna & Selected Varga Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-stretch">
        {/* Left: D1 Lagna Chart */}
        <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lagna Chart (D1)' : 'लग्न कुंडली (D1)'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `${RASHI_SHORT_EN[kundali.lagnaRashiIndex]} Ascendant · ${kundali.avakahada.lagnaDegreeFormatted}`
                  : `${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.lagnaDegreeFormatted}`}
              </p>
            </div>
            <span className="font-mono tabular-nums text-mono-sm text-light-secondary dark:text-dark-secondary">
              {isEn ? 'Click house' : 'भाव चुनें'}
            </span>
          </header>

          <div className="py-gutter-xs">
            {chartStyle === 'north' ? (
              <NorthIndianChartSvg
                houses={d1Houses}
                centerLabel="D1"
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                useEnglish={isEn}
                ariaLabel="D1 Lagna Chart"
                lagnaDegree={kundali.lagnaDegreeInRashi}
              />
            ) : (
              <SouthIndianChartSvg
                houses={d1Houses}
                lagnaRashiIndex={kundali.lagnaRashiIndex}
                centerTitle={isEn ? 'D1 Lagna' : 'लग्न (D1)'}
                centerSubtitle={kundali.avakahada.lagnaDegreeFormatted}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                useEnglish={isEn}
              />
            )}
          </div>

          {/* Selected House Reading Strip (30-Year Layman Insight + Action + Precaution) */}
          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm">
              <span className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                {isEn
                  ? `House ${activeHouseLayman.houseNumber}: ${activeHouseLayman.titleEn} · ${activeHouseLayman.rashiEn} (Lord ${activeHouseLayman.lordNameEn} → H${activeHouseLayman.lordPlacedHouse})`
                  : `${activeHouseDetail.titleHi} · ${activeHouseDetail.rashiNameHi} (भावेश ${activeHouseDetail.lordHi} → ${activeHouseLayman.lordPlacedHouse}वाँ भाव)`}
              </span>
              <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <JyotishTermTooltip
                  term="sav-bindu"
                  chartContextEn={`House ${activeHouseLayman.houseNumber} has ${activeHouseLayman.savBindus} SAV points (30+ = abundant support).`}
                  chartContextHi={`${activeHouseLayman.houseNumber}वें भाव में ${activeHouseLayman.savBindus} बिंदु हैं (३०+ = प्रबल सहयोग)।`}
                >
                  SAV {activeHouseLayman.savBindus}
                </JyotishTermTooltip>
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? activeHouseLayman.bhaveshInsightEn : activeHouseLayman.bhaveshInsightHi}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-body-sm">
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <strong className="text-light-tertiary dark:text-dark-tertiary font-medium">
                  ● {isEn ? 'Do: ' : 'व्यावहारिक उपयोग: '}
                </strong>
                {isEn ? activeHouseLayman.realLifeImplementationEn : activeHouseLayman.realLifeImplementationHi}
              </p>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <strong className="text-light-error dark:text-dark-error font-medium">
                  ▲ {isEn ? 'Precaution: ' : 'सावधानी: '}
                </strong>
                {isEn ? activeHouseLayman.precautionEn : activeHouseLayman.precautionHi}
              </p>
            </div>
          </div>
        </article>

        {/* Right: Selected Varga / D9 / Chalit Chart */}
        <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? vargaChart.meta.subtitleEn : vargaChart.meta.titleHi}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {vargaChart.meta.domainHi}
              </p>
            </div>
            <span className="font-mono tabular-nums text-mono-sm text-light-tertiary dark:text-dark-tertiary">
              {isEn ? RASHI_SHORT_EN[vargaChart.lagnaRashiIndex] : vargaChart.lagnaRashiNameHi}
            </span>
          </header>

          <div className="py-gutter-xs">
            {chartStyle === 'north' ? (
              <NorthIndianChartSvg
                houses={vargaHouses}
                centerLabel={selectedVarga === 'chalit' ? 'Chalit' : selectedVarga}
                useEnglish={isEn}
                ariaLabel={vargaChart.meta.subtitleEn}
              />
            ) : (
              <SouthIndianChartSvg
                houses={vargaHouses}
                lagnaRashiIndex={vargaChart.lagnaRashiIndex}
                centerTitle={vargaChart.meta.shortLabelHi}
                centerSubtitle={vargaChart.lagnaRashiNameHi}
                useEnglish={isEn}
              />
            )}
          </div>

          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
            <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {vargaChart.insightHeadlineHi}
            </span>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedVarga === 'D1' || selectedVarga === 'chalit' ? (isEn ? 'Each planet is shown with its degree. * Retrograde' : 'ग्रह के साथ उसका अंश लिखा है। * वक्री') : isEn ? 'Degrees are from the birth chart (D1). * Retrograde' : 'अंश जन्म कुंडली (D1) के हैं। * वक्री'}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {vargaChart.insightBodyHi}
            </p>
            <PlainMeaning reading={vargaChart.plain} />
            {vargaChart.vargottamaPlanets.length > 0 && (
              <span className="font-mono tabular-nums text-mono-sm text-light-tertiary dark:text-dark-tertiary mt-1">
                {isEn ? 'Vargottama:' : 'वर्गोत्तम ग्रह:'}{' '}
                {vargaChart.vargottamaPlanets.map((p) => (isEn ? PLANET_NAME_EN[p.key] : p.nameHi)).join(', ')}
              </span>
            )}
          </div>
        </article>
      </section>

      {/* 5-Tab Classical Deep Analysis for Lagna / Navamsha */}
      {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId={chartStyle === 'south' ? 'rashi-chakra' : 'lagna-main'} />}

      {/* Complete Sidereal Planetary Degrees Table */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Navagraha Sidereal Longitudes & Dignity' : 'नवग्रह स्पष्ट अंश, नक्षत्र एवं बल तालिका'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Lahiri Chitrapaksha Ayanamsa ${kundali.ayanamsaFormatted} · * denotes retrograde`
                : `लाहिड़ी चित्रपक्ष अयनांश ${kundali.ayanamsaFormatted} · * वक्री ग्रह सूचक`}
            </p>
          </div>
        </header>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Personal Charts View data table" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                <th scope="col" className="py-2 pr-gutter-md font-medium">{isEn ? 'Planet' : 'ग्रह'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'Sign (D1)' : 'राशि (D1)'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'Degree' : 'अंश'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'House' : 'भाव'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'Nakshatra / Pada' : 'नक्षत्र / चरण'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">{isEn ? 'D9 Sign' : 'नवांश (D9)'}</th>
                <th scope="col" className="py-2 px-gutter-sm font-medium">
                  <JyotishTermTooltip term="baladi-avastha">
                    {isEn ? 'Avastha (Age)' : 'बलादि अवस्था'}
                  </JyotishTermTooltip>
                </th>
                <th scope="col" className="py-2 pl-gutter-sm font-medium">{isEn ? 'Dignity & State' : 'अवस्था व बल'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-sm">
              {kundali.planets.map((p) => {
                const isVargottama = p.rashiIndex === p.navamshaRashiIndex;
                return (
                  <tr
                    key={p.key}
                    className="hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container/60 transition-colors"
                  >
                    <td className="py-2.5 pr-gutter-md font-title font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                      <span className="mr-1.5 text-light-primary dark:text-dark-primary">{p.symbol}</span>
                      {isEn ? PLANET_NAME_EN[p.key] : p.nameHi}
                      {p.isRetrograde && (
                        <span className="ml-1 font-mono tabular-nums text-label-sm text-light-secondary dark:text-dark-secondary">
                          <JyotishTermTooltip
                            term="retrograde"
                            chartContextEn={`${PLANET_NAME_EN[p.key]} is retrograde in House ${p.house}, giving deeper inner focus.`}
                            chartContextHi={`${p.nameHi} ${p.house}वें भाव में वक्री होकर गहन आंतरिक ऊर्जा दे रहा है।`}
                          >
                            (R)
                          </JyotishTermTooltip>
                        </span>
                      )}
                      {p.isCombust && (
                        <span className="ml-1 font-mono tabular-nums text-label-sm text-light-error dark:text-dark-error">
                          <JyotishTermTooltip
                            term="combust"
                            chartContextEn={`${PLANET_NAME_EN[p.key]} sits very close to the Sun; practice quiet patience in House ${p.house} matters.`}
                            chartContextHi={`${p.nameHi} सूर्य के अत्यंत निकट (अस्त) है; ${p.house}वें भाव के विषयों में विनम्र धैर्य रखें।`}
                          >
                            {isEn ? 'Combust' : 'अस्त'}
                          </JyotishTermTooltip>
                        </span>
                      )}
                      {p.inGrahaYuddha && (
                        <span className="ml-1 font-mono tabular-nums text-label-sm text-light-error dark:text-dark-error">
                          <JyotishTermTooltip
                            term="graha-yuddha"
                            chartContextEn={
                              p.grahaYuddhaWinner
                                ? `${PLANET_NAME_EN[p.key]} wins this close planetary war.`
                                : `${PLANET_NAME_EN[p.key]} is under pressure in this planetary war — move patiently.`
                            }
                            chartContextHi={
                              p.grahaYuddhaWinner
                                ? `${p.nameHi} इस ग्रह युद्ध में विजयी स्थिति में है।`
                                : `${p.nameHi} ग्रह युद्ध के दबाव में है — इसके विषयों में सावधानी रखें।`
                            }
                          >
                            {isEn
                              ? p.grahaYuddhaWinner ? 'War (Won)' : 'War (Strain)'
                              : p.grahaYuddhaWinner ? 'युद्ध-विजयी' : 'ग्रह युद्ध'}
                          </JyotishTermTooltip>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-gutter-sm whitespace-nowrap">
                      {isEn ? RASHI_SHORT_EN[p.rashiIndex] : p.rashiNameHi}
                    </td>
                    <td className="py-2.5 px-gutter-sm font-mono tabular-nums whitespace-nowrap">
                      {p.degreeFormatted}
                    </td>
                    <td className="py-2.5 px-gutter-sm font-mono tabular-nums whitespace-nowrap">
                      H{p.house}
                    </td>
                    <td className="py-2.5 px-gutter-sm whitespace-nowrap">
                      {p.nakshatraNameHi} · {p.nakshatraPada}
                    </td>
                    <td className="py-2.5 px-gutter-sm whitespace-nowrap">
                      {isEn ? RASHI_SHORT_EN[p.navamshaRashiIndex] : p.navamshaRashiNameHi}
                      {isVargottama && (
                        <span className="ml-1.5 text-label-sm text-light-tertiary dark:text-dark-tertiary">
                          ·{' '}
                          <JyotishTermTooltip
                            term="vargottama"
                            chartContextEn={`${PLANET_NAME_EN[p.key]} occupies ${RASHI_SHORT_EN[p.rashiIndex]} in both D1 and D9 — doubly reliable!`}
                            chartContextHi={`${p.nameHi} लग्न (D1) और नवांश (D9) दोनों में ${p.rashiNameHi} राशि में है — अत्यंत स्थिर फल!`}
                          >
                            {isEn ? 'Vargottama' : 'वर्गोत्तम'}
                          </JyotishTermTooltip>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-gutter-sm font-mono tabular-nums whitespace-nowrap text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? p.baladiAvasthaLabelEn : p.baladiAvasthaLabelHi}
                    </td>
                    <td
                      className={`py-2.5 pl-gutter-sm whitespace-nowrap text-label-md ${
                        p.hasNeechaBhanga
                          ? 'text-light-secondary dark:text-dark-secondary'
                          : p.dignity === 'exalted' || p.dignity === 'own'
                            ? 'text-light-tertiary dark:text-dark-tertiary'
                            : p.dignity === 'debilitated' || p.dignity === 'enemy'
                              ? 'text-light-error dark:text-dark-error'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {p.hasNeechaBhanga ? (
                        <JyotishTermTooltip
                          term="neecha-bhanga"
                          chartContextEn={p.neechaBhangaReasonEn}
                          chartContextHi={p.neechaBhangaReasonHi}
                        >
                          {isEn ? 'Neecha Bhanga (Cancelled)' : p.dignityLabelHi}
                        </JyotishTermTooltip>
                      ) : (
                        p.dignityLabelHi
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dual Transit-over-Natal Interactive Chart Overlay */}
      <DualTransitNatalChartCard />

      {/* Interactive SVG Drishti Wheel, 360° Sky & Graha Yuddha Analyzer */}
      <DrishtiWheelAndSkyAnalyzer />

      {/* 5-Tab Classical Deep Analysis for Graha Sthiti */}
      {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId="graha-sthiti" />}

      {/* Formatted 2-Page A4 Print & Strength PDF Modal */}
      <KundaliPrintSheetModal
        isOpen={isPrintSheetOpen}
        onClose={() => setIsPrintSheetOpen(false)}
        initialChartStyle={chartStyle}
      />
    </div>
  );
};
