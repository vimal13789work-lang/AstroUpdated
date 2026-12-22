import { PLAIN_TONE_HEX, collectKundaliPlainItems } from '../../lib/plainReport';
import type { KundaliYogasReport } from '../../lib/kundaliYogas';
import React, { useMemo } from 'react';
import { buildUpcomingTransitionsCalendar } from '../../lib/dashaTransitionEngine';
import {
  calculateElementAndGunaBalance,
  calculateJaiminiProfile,
  RASHI_NAMES_EN,
} from '../../lib/kundaliDeepSuiteEngine';
import { PLANET_NAMES_EN } from '../../lib/lalKitabDeepEngine';
import { generateLifeEventsPrediction } from '../../lib/lifeEventsPrediction';
import { computeVargaChart } from '../../lib/vargaAndChalit';
import { KundaliData, KundaliDoshReport, PlanetKey, RASHI_NAMES_HI } from '../../lib/vedicKundali';
import { VimshottariResult } from '../../lib/vimshottariDasha';
import {
  NorthIndianChartSvg,
  SouthIndianChartSvg,
  type SimpleHouseCell,
} from './KundaliChartVisuals';

interface ExtraPageBaseProps {
  kundali: KundaliData;
  isEn: boolean;
  pageNumber: number;
  totalPages: number;
  isLastPage: boolean;
}

export const PrintVargaJaiminiPage: React.FC<
  ExtraPageBaseProps & { chartStyle: 'north' | 'south' }
> = ({ kundali, chartStyle, isEn, pageNumber, totalPages, isLastPage }) => {
  const d10 = useMemo(() => computeVargaChart(kundali, 'D10'), [kundali]);
  const chalit = useMemo(() => computeVargaChart(kundali, 'chalit'), [kundali]);
  const d2 = useMemo(() => computeVargaChart(kundali, 'D2'), [kundali]);
  const d7 = useMemo(() => computeVargaChart(kundali, 'D7'), [kundali]);
  const jaimini = useMemo(() => calculateJaiminiProfile(kundali), [kundali]);
  const elGuna = useMemo(() => calculateElementAndGunaBalance(kundali), [kundali]);

  const toSimpleCells = (v: ReturnType<typeof computeVargaChart>): SimpleHouseCell[] =>
    v.houses.map((h) => ({
      houseNumber: h.houseNumber,
      rashiIndex: h.rashiIndex,
      rashiNumber: h.rashiNumber,
      rashiNameHi: h.rashiNameHi,
      planets: h.planets.map((p) => ({
        key: p.planet.key,
        shortHi: p.planet.shortHi,
        nameHi: p.planet.nameHi,
        symbol: p.planet.symbol,
        isRetrograde: p.planet.isRetrograde,
        isCombust: p.planet.isCombust,
        badge: p.shiftedFromD1House !== null ? '⇄' : undefined,
      })),
    }));

  const d10Cells = useMemo(() => toSimpleCells(d10), [d10]);
  const chalitCells = useMemo(() => toSimpleCells(chalit), [chalit]);

  const sunHoraCount = d2.horaBalance?.sunHoraPlanets.length ?? 0;
  const moonHoraCount = d2.horaBalance?.moonHoraPlanets.length ?? 0;

  return (
    <article
      id="kundali-print-vargaJaimini"
      className={`kundali-print-page ${isLastPage ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
    >
      <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-headline text-xl font-bold text-[#6E091C]">
          {isEn
            ? 'Divisional Charts (D10, Chalit, D2, D7), Jaimini Karakas & Elements'
            : 'वर्ग कुंडली (D10, चलित, D2, D7), जैमिनी चरकारक एवं तत्व संतुलन'}
        </h2>
        <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
          {isEn
            ? `Chalit Shifts: ${chalit.shiftedPlanets.length} · Karakamsa: ${RASHI_NAMES_EN[jaimini.karakamsaRashiIndex]}`
            : `चलित परिवर्तन: ${chalit.shiftedPlanets.length} · कारकांश: ${RASHI_NAMES_HI[jaimini.karakamsaRashiIndex]}`}
        </span>
      </header>

      {/* Side-by-Side D10 Dashamsha & Bhava Chalit */}
      <section className="grid grid-cols-2 gap-6 items-start">
        <div className="flex flex-col gap-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] text-center">
            {isEn
              ? `Dashamsha (D10 Career) — ${RASHI_NAMES_EN[d10.lagnaRashiIndex]}`
              : `दशमांश कुंडली (D10 करियर) — ${d10.lagnaRashiNameHi}`}
          </h3>
          <div className="max-w-[270px] mx-auto w-full">
            {chartStyle === 'north' ? (
              <NorthIndianChartSvg houses={d10Cells} centerLabel="D10" useEnglish={isEn} ariaLabel="D10 Chart" />
            ) : (
              <SouthIndianChartSvg
                houses={d10Cells}
                lagnaRashiIndex={d10.lagnaRashiIndex}
                centerTitle="D10"
                centerSubtitle={isEn ? 'Career' : 'दशमांश'}
                useEnglish={isEn}
              />
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] text-center">
            {isEn
              ? `Bhava Chalit (Cuspal Shifts) — ${RASHI_NAMES_EN[chalit.lagnaRashiIndex]}`
              : `भाव चलित चक्र (संधि परिवर्तन) — ${chalit.lagnaRashiNameHi}`}
          </h3>
          <div className="max-w-[270px] mx-auto w-full">
            {chartStyle === 'north' ? (
              <NorthIndianChartSvg houses={chalitCells} centerLabel="Chalit" useEnglish={isEn} ariaLabel="Bhava Chalit Chart" />
            ) : (
              <SouthIndianChartSvg
                houses={chalitCells}
                lagnaRashiIndex={chalit.lagnaRashiIndex}
                centerTitle={isEn ? 'Chalit' : 'भाव चलित'}
                centerSubtitle={chalit.lagnaRashiNameHi}
                useEnglish={isEn}
              />
            )}
          </div>
        </div>
      </section>

      {/* Chalit & D2 Hora Summary Strip */}
      <div className="rounded border border-[#DDD1C0] bg-[#F7F1E5] px-3 py-2 text-[11px] leading-snug space-y-1">
        <div>
          <strong className="text-[#6E091C]">{isEn ? 'Bhava Chalit Shifts: ' : 'भाव चलित परिवर्तन: '}</strong>
          {chalit.shiftedPlanets.length === 0
            ? isEn
              ? 'None — all planets remain in their D1 houses.'
              : 'कोई नहीं — सभी ग्रह लग्न कुंडली के भाव में ही स्थिर हैं।'
            : chalit.shiftedPlanets
                .map((s) =>
                  isEn
                    ? `${PLANET_NAMES_EN[s.planet.key]} (H${s.fromHouse}→H${s.toHouse})`
                    : `${s.planet.nameHi} (${s.fromHouse}→${s.toHouse})`
                )
                .join(' · ')}
        </div>
        <div className="text-[#4A4035]">
          <strong>{isEn ? 'D2 Hora Wealth Balance: ' : 'D2 होरा धन संतुलन: '}</strong>
          {isEn
            ? `${sunHoraCount} in Sun Hora (self-earned wealth) · ${moonHoraCount} in Moon Hora (family/partnership wealth)`
            : `${sunHoraCount} ग्रह सूर्य होरा (स्व-परिश्रम धन) · ${moonHoraCount} ग्रह चन्द्र होरा (पारिवारिक/सहयोग धन)`}
        </div>
      </div>

      {/* Multi-Varga Table */}
      <section className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[#4A4035]">
              <th className="py-1 px-2 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'D1 Lagna' : 'D1 लग्न'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'Chalit' : 'चलित'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'D2 Hora' : 'D2 होरा'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'D7 Saptamsha' : 'D7 सप्तांश'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'D9 Navamsha' : 'D9 नवांश'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'D10 Dashamsha' : 'D10 दशमांश'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8]">
            {kundali.planets.map((p, idx) => {
              const pD2 = d2.placements.find((x) => x.planet.key === p.key);
              const pD7 = d7.placements.find((x) => x.planet.key === p.key);
              const pD10 = d10.placements.find((x) => x.planet.key === p.key);
              const pCh = chalit.placements.find((x) => x.planet.key === p.key);
              const shifted = pCh && pCh.shiftedFromD1House !== null;
              const isVarg = p.rashiIndex === p.navamshaRashiIndex;
              return (
                <tr key={p.key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6EE]'}>
                  <td className="py-1 px-2 font-semibold whitespace-nowrap">
                    {p.symbol} {isEn ? PLANET_NAMES_EN[p.key] : p.nameHi}
                  </td>
                  <td className="py-1 px-2 whitespace-nowrap">
                    {isEn ? RASHI_NAMES_EN[p.rashiIndex] : p.rashiNameHi} (H{p.house})
                  </td>
                  <td className={`py-1 px-2 font-mono tabular-nums whitespace-nowrap ${shifted ? 'font-bold text-[#B83B1D]' : ''}`}>
                    H{pCh?.house ?? p.house}{shifted ? '*' : ''}
                  </td>
                  <td className="py-1 px-2 whitespace-nowrap">
                    {pD2?.rashiIndex === 4
                      ? isEn ? 'Leo (Sun)' : 'सिंह (सूर्य)'
                      : isEn ? 'Cancer (Moon)' : 'कर्क (चन्द्र)'}
                  </td>
                  <td className="py-1 px-2 whitespace-nowrap">
                    {pD7 ? `${isEn ? RASHI_NAMES_EN[pD7.rashiIndex] : pD7.rashiNameHi} (H${pD7.house})` : '—'}
                  </td>
                  <td className={`py-1 px-2 whitespace-nowrap ${isVarg ? 'font-semibold text-[#1B6B46]' : ''}`}>
                    {isEn ? RASHI_NAMES_EN[p.navamshaRashiIndex] : p.navamshaRashiNameHi}{isVarg ? ' ★' : ''}
                  </td>
                  <td className="py-1 px-2 whitespace-nowrap">
                    {pD10 ? `${isEn ? RASHI_NAMES_EN[pD10.rashiIndex] : pD10.rashiNameHi} (H${pD10.house})` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Jaimini 7-Charakaraka & Panchatatva/Triguna */}
      <section className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-[11px]">
        <div className="sm:col-span-7 rounded border border-[#C8BCA8] bg-white p-3 space-y-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#E5DAC8] pb-1">
            {isEn ? 'Jaimini 7-Charakarakas & Ishta Devata' : 'जैमिनी ७-चरकारक एवं इष्ट देव'}
          </h3>
          <div className="divide-y divide-[#EFE5D5]">
            {jaimini.karakas.map((k, idx) => (
              <div key={k.code} className="py-1 flex items-center justify-between gap-2">
                <span>
                  <strong className={`font-mono tabular-nums mr-1.5 ${idx === 0 ? 'text-[#6E091C]' : ''}`}>{k.code}</strong>
                  <span className="font-semibold">{isEn ? k.titleEn : k.titleHi}:</span>{' '}
                  {isEn ? PLANET_NAMES_EN[k.planetKey] : k.planetNameHi} ({k.degreeInSign.toFixed(1)}°)
                </span>
                <span className="text-[10px] text-[#645B50] text-right">{isEn ? k.domainEn : k.domainHi}</span>
              </div>
            ))}
          </div>
          <div className="rounded border border-[#DDD1C0] bg-[#F7F1E5] p-2 mt-1.5 space-y-0.5">
            <div className="font-bold text-[#B83B1D]">
              ★ {isEn ? 'Ishta Devata:' : 'इष्ट देव:'} {isEn ? jaimini.ishtaDevataEn : jaimini.ishtaDevataHi}
            </div>
            <div className="text-[#1B6B46] font-semibold">
              {isEn ? 'Mantra:' : 'मंत्र:'} {isEn ? jaimini.ishtaMantraEn : jaimini.ishtaMantraHi}
            </div>
            <div className="text-[#4A4035]">
              {isEn ? jaimini.soulLessonEn : jaimini.soulLessonHi}
            </div>
          </div>
        </div>

        <div className="sm:col-span-5 rounded border border-[#C8BCA8] bg-white p-3 space-y-2">
          <h3 className="font-headline text-sm font-bold text-[#6E091C] border-b border-[#E5DAC8] pb-1">
            {isEn ? 'Panchatatva & Triguna Balance' : 'पंचतत्व एवं त्रिगुण संतुलन'}
          </h3>
          <div className="space-y-1.5">
            {elGuna.elements.map((el) => (
              <div key={el.key} className="space-y-0.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-semibold">{isEn ? el.labelEn : el.labelHi}</span>
                  <span className="font-mono tabular-nums font-bold">{el.pct}% ({el.count})</span>
                </div>
                <div className="h-2 rounded bg-[#F2EBE0] overflow-hidden">
                  <div
                    className="h-full rounded bg-[#B83B1D]"
                    style={{ width: `${Math.max(6, el.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-1 border-t border-[#E5DAC8] space-y-1.5">
            {elGuna.gunas.map((g) => (
              <div key={g.key} className="space-y-0.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-semibold">{isEn ? g.labelEn : g.labelHi}</span>
                  <span className="font-mono tabular-nums font-bold">{g.pct}% ({g.count})</span>
                </div>
                <div className="h-2 rounded bg-[#F2EBE0] overflow-hidden">
                  <div
                    className="h-full rounded bg-[#1B6B46]"
                    style={{ width: `${Math.max(6, g.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="rounded border border-[#BDD8C9] bg-[#FAFDFB] p-2 text-[10.5px] text-[#1B6B46]">
            <strong>{isEn ? elGuna.dominantElementEn : elGuna.dominantElementHi}: </strong>
            {isEn ? elGuna.balanceTipEn : elGuna.balanceTipHi}
          </p>
        </div>
      </section>

      <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
        <span>
          {kundali.name} · {isEn ? 'Divisional Charts, Jaimini & Elements' : 'वर्ग कुंडली, जैमिनी एवं तत्व'}
        </span>
        <span className="font-mono tabular-nums">
          {isEn ? `Page ${pageNumber} / ${totalPages}` : `पृष्ठ ${pageNumber} / ${totalPages}`}
        </span>
      </footer>
    </article>
  );
};

export const PrintDashaTransitionsPage: React.FC<
  ExtraPageBaseProps & { dasha: VimshottariResult; selectedDate: Date }
> = ({ kundali, dasha, selectedDate, isEn, pageNumber, totalPages, isLastPage }) => {
  const upcomingTransitions = useMemo(
    () =>
      buildUpcomingTransitionsCalendar({
        kundali,
        dasha,
        referenceDate: selectedDate,
        horizonMonths: 24,
      }),
    [kundali, dasha, selectedDate]
  );

  return (
    <article
      id="kundali-print-dashaTransitions"
      className={`kundali-print-page ${isLastPage ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
    >
      <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-headline text-xl font-bold text-[#6E091C]">
          {isEn
            ? '120-Year Vimshottari Dasha, Active Antardashas & Sandhi Remedies'
            : '१२० वर्षीय विंशोत्तरी दशा, अन्तर्दशा एवं ग्रह-संधि आध्यात्मिक उपाय'}
        </h2>
        <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
          {isEn ? `Birth Balance: ${dasha.birthBalanceLabelHi}` : `जन्म दशा शेष: ${dasha.birthBalanceLabelHi}`}
        </span>
      </header>

      {/* Active Dasha Triad */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded border border-[#DFC4B4] bg-[#FBF5F0] p-3 text-xs">
        <div>
          <div className="text-[10px] font-bold uppercase text-[#6E091C]">
            {isEn ? 'Active Mahadasha' : 'वर्तमान महादशा'}
          </div>
          <div className="font-headline text-base font-bold mt-0.5">
            {dasha.activeMahadasha.planet.symbol}{' '}
            {isEn ? PLANET_NAMES_EN[dasha.activeMahadasha.planet.key as PlanetKey] : dasha.activeMahadasha.planet.nameHi}
          </div>
          <div className="font-mono tabular-nums text-[10.5px] text-[#4A4035]">
            {dasha.activeMahadasha.startStrHi} – {dasha.activeMahadasha.endStrHi}
          </div>
          <div className="text-[10.5px] text-[#645B50]">
            {dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% · {dasha.remainingMahaHi}
          </div>
        </div>
        <div className="sm:border-l border-[#E5D3C7] sm:pl-3">
          <div className="text-[10px] font-bold uppercase text-[#6E091C]">
            {isEn ? 'Active Antardasha' : 'वर्तमान अन्तर्दशा'}
          </div>
          <div className="font-headline text-base font-bold mt-0.5">
            {dasha.activeAntardasha.planet.symbol}{' '}
            {isEn ? PLANET_NAMES_EN[dasha.activeAntardasha.planet.key as PlanetKey] : dasha.activeAntardasha.planet.nameHi}
          </div>
          <div className="font-mono tabular-nums text-[10.5px] text-[#4A4035]">
            {dasha.activeAntardasha.startStrHi} – {dasha.activeAntardasha.endStrHi}
          </div>
          <div className="text-[10.5px] text-[#645B50]">
            {dasha.antarElapsed.elapsedPctExact.toFixed(1)}% · {dasha.remainingAntarHi}
          </div>
        </div>
        <div className="sm:border-l border-[#E5D3C7] sm:pl-3">
          <div className="text-[10px] font-bold uppercase text-[#6E091C]">
            {isEn ? 'Active Pratyantardasha' : 'वर्तमान प्रत्यन्तर्दशा'}
          </div>
          <div className="font-headline text-base font-bold mt-0.5">
            {dasha.activePratyantardasha.planet.symbol}{' '}
            {isEn ? PLANET_NAMES_EN[dasha.activePratyantardasha.planet.key as PlanetKey] : dasha.activePratyantardasha.planet.nameHi}
          </div>
          <div className="font-mono tabular-nums text-[10.5px] text-[#4A4035]">
            {dasha.activePratyantardasha.startStrHi} – {dasha.activePratyantardasha.endStrHi}
          </div>
          <div className="text-[10.5px] text-[#645B50]">
            {dasha.activeAntardasha.planet.elementHi}
          </div>
        </div>
      </section>

      {/* Complete 120-Year Mahadasha Table */}
      <section className="overflow-x-auto">
        <h3 className="font-headline text-sm font-bold text-[#6E091C] mb-1.5">
          {isEn ? 'Complete 120-Year Mahadasha Cycle' : 'संपूर्ण १२० वर्षीय महादशा सारणी'}
        </h3>
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#EFE5D5] border border-[#C8BCA8] text-[#4A4035]">
              <th className="py-1 px-2 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'Years' : 'अवधि'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'Start' : 'प्रारंभ'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'End' : 'समाप्ति'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'Status' : 'स्थिति'}</th>
              <th className="py-1 px-2 font-semibold">{isEn ? 'Core Theme' : 'मुख्य विषय'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8] border-x border-b border-[#C8BCA8]">
            {dasha.mahadashas.map((m, idx) => (
              <tr
                key={m.planet.key + m.startDate.getTime()}
                className={m.isActive ? 'bg-[#FBF2EC]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6EE]'}
              >
                <td className={`py-1 px-2 font-semibold whitespace-nowrap ${m.isActive ? 'text-[#B83B1D]' : ''}`}>
                  {m.planet.symbol} {isEn ? PLANET_NAMES_EN[m.planet.key as PlanetKey] : m.planet.nameHi}
                  {m.isBirthBalance ? (isEn ? ' (Bal)' : ' (शेष)') : ''}
                </td>
                <td className="py-1 px-2 font-mono tabular-nums">{m.durationYears.toFixed(1)}y</td>
                <td className="py-1 px-2 whitespace-nowrap">{m.startStrHi}</td>
                <td className="py-1 px-2 whitespace-nowrap">{m.endStrHi}</td>
                <td
                  className={`py-1 px-2 font-semibold whitespace-nowrap ${
                    m.isActive ? 'text-[#B83B1D]' : m.progressPct >= 100 ? 'text-[#1B6B46]' : 'text-[#645B50]'
                  }`}
                >
                  {m.isActive ? (isEn ? '● Active' : '● सक्रिय') : m.progressPct >= 100 ? (isEn ? 'Done' : 'पूर्ण') : (isEn ? 'Upcoming' : 'आगामी')}
                </td>
                <td className="py-1 px-2 text-[#4A4035]">{m.planet.mahadashaThemeHi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Current Mahadasha's 9 Antardashas */}
      <section>
        <h3 className="font-headline text-sm font-bold text-[#6E091C] mb-1.5">
          {isEn
            ? `All 9 Antardashas in Current ${PLANET_NAMES_EN[dasha.activeMahadasha.planet.key as PlanetKey]} Mahadasha`
            : `वर्तमान ${dasha.activeMahadasha.planet.nameHi} महादशा की ९ अन्तर्दशाएँ`}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
          {dasha.activeMahadasha.antardashas.map((ad) => (
            <div
              key={ad.planet.key + ad.startDate.getTime()}
              className={`rounded border p-2 ${
                ad.isActive ? 'border-[#B83B1D] bg-[#FBF2EC]' : 'border-[#D4C5B3] bg-white'
              }`}
            >
              <div className="flex justify-between font-bold">
                <span className={ad.isActive ? 'text-[#B83B1D]' : ''}>
                  {ad.planet.symbol} {isEn ? PLANET_NAMES_EN[ad.planet.key as PlanetKey] : ad.planet.nameHi}
                  {ad.isActive ? ' ●' : ''}
                </span>
                <span className="font-mono tabular-nums text-[10px] text-[#645B50]">
                  {((ad.endDate.getTime() - ad.startDate.getTime()) / (30.437 * 86400000)).toFixed(1)}m
                </span>
              </div>
              <div className="text-[10.5px] text-[#4A4035] mt-0.5">
                {ad.startStrHi} – {ad.endStrHi}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Upcoming 24-Month Sandhi Transitions & Remedies */}
      <section>
        <h3 className="font-headline text-sm font-bold text-[#6E091C] mb-1.5">
          {isEn
            ? 'Upcoming Planetary Transitions (Next 24 Months) & Spiritual Sandhi Remedies'
            : 'आगामी २४ माह के ग्रह-संधि परिवर्तन एवं आध्यात्मिक उपाय'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          {upcomingTransitions.slice(0, 6).map((tr) => (
            <div
              key={tr.id}
              className={`rounded border p-2.5 leading-snug space-y-1 ${
                tr.severity === 'sandhi-caution'
                  ? 'border-[#C98989] bg-[#FFFDFB]'
                  : 'border-[#D4C5B3] bg-white'
              }`}
            >
              <div className="flex justify-between items-baseline border-b border-[#E5DAC8] pb-1">
                <span className="font-bold text-[#6E091C]">
                  {tr.level === 'antardasha' ? 'AD' : 'PD'}: {tr.fromPlanet.symbol}{' '}
                  {isEn ? PLANET_NAMES_EN[tr.fromPlanet.key as PlanetKey] : tr.fromPlanet.nameHi} → {tr.toPlanet.symbol}{' '}
                  {isEn ? PLANET_NAMES_EN[tr.toPlanet.key as PlanetKey] : tr.toPlanet.nameHi}
                </span>
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#1B6B46]">
                  {isEn ? tr.transitionDateStrEn : tr.transitionDateStrHi}
                </span>
              </div>
              <p className="text-[#2C241D]">{isEn ? tr.shiftMeaningEn : tr.shiftMeaningHi}</p>
              <p className="text-[#1B6B46] font-medium">
                <strong>{isEn ? 'Upaay: ' : 'उपाय: '}</strong>
                {isEn ? tr.remedy.deityEn : tr.remedy.deityHi} ·{' '}
                {isEn ? tr.remedy.mantraTranslit : tr.remedy.mantraDevanagari} ·{' '}
                {isEn ? tr.remedy.daanEn : tr.remedy.daanHi}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
        <span>
          {kundali.name} · {isEn ? '120-Year Dasha & Sandhi Remedies' : '१२०-वर्षीय दशा एवं संधि उपाय'}
        </span>
        <span className="font-mono tabular-nums">
          {isEn ? `Page ${pageNumber} / ${totalPages}` : `पृष्ठ ${pageNumber} / ${totalPages}`}
        </span>
      </footer>
    </article>
  );
};

export const PrintLifeEventsSpousePage: React.FC<
  ExtraPageBaseProps & { dasha: VimshottariResult; selectedDate: Date }
> = ({ kundali, dasha, selectedDate, isEn, pageNumber, totalPages, isLastPage }) => {
  const lifeReport = useMemo(
    () => generateLifeEventsPrediction(kundali, dasha, selectedDate),
    [kundali, dasha, selectedDate]
  );
  const { turningPoints, spouseProfile, sensitiveYogas } = lifeReport;

  return (
    <article
      id="kundali-print-lifeEventsSpouse"
      className={`kundali-print-page ${isLastPage ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
    >
      <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3] flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-headline text-xl font-bold text-[#6E091C]">
          {isEn
            ? `Life Turning Points (Age ${lifeReport.currentAge}), Spouse Profile & Classical Checks`
            : `जीवन के प्रमुख मोड़ (आयु ${lifeReport.currentAge}), जीवनसाथी विश्लेषण एवं संवेदनशील योग`}
        </h2>
        <span className="font-mono tabular-nums text-[11px] text-[#645B50]">
          {isEn
            ? `Marriage Harmony: ${spouseProfile.harmonyIndexPct}%`
            : `दांपत्य सौहार्द सूचकांक: ${spouseProfile.harmonyIndexPct}%`}
        </span>
      </header>

      {/* Chronological Turning Points */}
      <section>
        <h3 className="font-headline text-sm font-bold text-[#6E091C] mb-1.5">
          {isEn ? 'Major Life Turning Points (Dasha + Planetary Maturity)' : 'जीवन के प्रमुख मोड़ व महत्वपूर्ण कालखंड'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          {turningPoints.slice(0, 6).map((tp) => (
            <div
              key={tp.id}
              className={`rounded border p-2.5 leading-snug space-y-1 ${
                tp.status === 'active'
                  ? 'border-[#B83B1D] bg-[#FBF5F0]'
                  : 'border-[#D4C5B3] bg-white'
              }`}
            >
              <div className="flex justify-between items-baseline border-b border-[#E5DAC8] pb-1">
                <span className="font-bold text-[#6E091C]">
                  {tp.categoryLabelHi} · {tp.titleHi}
                </span>
                <span className="font-mono tabular-nums text-[10px] font-semibold text-[#4A4035]">
                  {tp.ageRangeHi} ({tp.yearRangeHi})
                </span>
              </div>
              <div className="text-[10px] font-semibold text-[#645B50]">{tp.triggerLabelHi}</div>
              <p className="text-[#1C1814]">{tp.predictionHi}</p>
              <p className="text-[#1B6B46] font-medium">● {tp.actionAdviceHi}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Spouse & Marriage Profile */}
      <section className="rounded border border-[#C8BCA8] bg-white p-3.5 text-[11px] space-y-2">
        <div className="flex flex-wrap justify-between items-baseline gap-2 border-b border-[#E5DAC8] pb-1.5">
          <h3 className="font-headline text-sm font-bold text-[#6E091C]">
            {isEn
              ? 'Marriage & Spouse Profile (7th House · Darakaraka · Navamsha D9)'
              : 'विवाह एवं जीवनसाथी विश्लेषण (सप्तम भाव · दारकारक · नवांश D9)'}
          </h3>
          <span className="font-mono tabular-nums text-[10.5px] font-semibold text-[#1B6B46]">
            {spouseProfile.seventhRashiHi} · {spouseProfile.seventhLordHi} (H{spouseProfile.seventhLordHouse}) · DK: {spouseProfile.darakarakaHi}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 leading-snug">
          <div className="space-y-1.5">
            <p>
              <strong className="text-[#6E091C]">{isEn ? 'Aura & Personality: ' : 'आभा व व्यक्तित्व: '}</strong>
              {spouseProfile.appearanceAndAuraHi}
            </p>
            <p className="text-[#1B6B46]">
              <strong>● {isEn ? 'Key Traits: ' : 'प्रमुख गुण: '}</strong>
              {spouseProfile.personalityTraitsHi.join(' · ')}
            </p>
            <p className="text-[#4A4035]">
              <strong>{isEn ? 'D9 Support: ' : 'नवांश सहयोग: '}</strong>
              {spouseProfile.navamshaSupportHi}
            </p>
          </div>
          <div className="space-y-1.5 sm:border-l border-[#E5DAC8] sm:pl-3">
            <p>
              <strong className="text-[#6E091C]">{isEn ? 'Career Background: ' : 'कार्यक्षेत्र: '}</strong>
              {spouseProfile.careerBackgroundHi}
            </p>
            <p className="text-[#4A4035]">
              <strong>{isEn ? 'Meeting Dynamic: ' : 'मिलन का माध्यम: '}</strong>
              {spouseProfile.meetingAndDynamicHi}
            </p>
            <p className="text-[#1B6B46]">
              <strong>● {isEn ? 'Favorable Windows: ' : 'शुभ विवाह काल: '}</strong>
              {spouseProfile.marriageTimingWindowsHi.join(' | ')}
            </p>
          </div>
        </div>
      </section>

      {/* Classical Sensitivity Checks */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
        {sensitiveYogas.slice(0, 3).map((sy) => (
          <div
            key={sy.id}
            className={`rounded border p-2.5 leading-snug space-y-1 ${
              sy.level === 'strong'
                ? 'border-[#C98989] bg-[#FFFDFB]'
                : sy.level === 'clear'
                  ? 'border-[#BDD8C9] bg-[#FAFDFB]'
                  : 'border-[#D4C5B3] bg-white'
            }`}
          >
            <div className="font-bold text-[#6E091C]">{sy.titleHi}</div>
            <div className="font-mono tabular-nums text-[10px] font-semibold text-[#4A4035]">
              {sy.statusLabelHi} · {sy.scoreLabelHi}
            </div>
            <p className="text-[#2C241D]">{sy.classicalInterpretationHi}</p>
            <p className="text-[#1B6B46] font-medium">
              ● {sy.remediesAndGuidanceHi.slice(0, 2).join(' ')}
            </p>
          </div>
        ))}
      </section>

      <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
        <span>
          {kundali.name} · {isEn ? 'Life Events, Spouse Profile & Classical Checks' : 'जीवन मोड़, जीवनसाथी व संवेदनशील योग'}
        </span>
        <span className="font-mono tabular-nums">
          {isEn ? `Page ${pageNumber} / ${totalPages}` : `पृष्ठ ${pageNumber} / ${totalPages}`}
        </span>
      </footer>
    </article>
  );
};

/** पूरी रिपोर्ट का आसान मतलब; हर बॉक्स इंजन के `plain` से आता है। */
export const PrintPlainSummaryPage: React.FC<
  ExtraPageBaseProps & {
    dasha: VimshottariResult;
    doshReport: KundaliDoshReport;
    yogasReport: KundaliYogasReport;
    selectedDate: Date;
  }
> = ({ kundali, dasha, doshReport, yogasReport, selectedDate, isEn, pageNumber, totalPages, isLastPage }) => {
  const items = useMemo(
    () => collectKundaliPlainItems({ kundali, dasha, doshReport, yogasReport, date: selectedDate }),
    [kundali, dasha, doshReport, yogasReport, selectedDate]
  );
  return (
    <article
      id="kundali-print-plainSummary"
      className={`kundali-print-page ${isLastPage ? '' : 'kundali-print-page-break'} mx-auto mb-6 max-w-[960px] rounded-sm border border-[#D4C5B3] bg-[#FDFBF7] text-[#1C1814] p-6 sm:p-8 shadow-xl flex flex-col gap-4 scroll-mt-36`}
    >
      <header className="border-t-4 border-[#6E091C] pt-3 pb-2 border-b border-[#D4C5B3]">
        <h2 className="font-headline text-xl font-bold text-[#6E091C]">
          {isEn ? 'The Whole Report in Simple Words' : 'पूरी रिपोर्ट आसान भाषा में'}
        </h2>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px] leading-snug">
        {items.map(({ id, titleHi, titleEn, reading }) => (
          <div
            key={id}
            className="rounded border border-[#D4C5B3] border-l-4 bg-white p-2.5 space-y-1"
            style={{ borderLeftColor: PLAIN_TONE_HEX[reading.tone] }}
          >
            <div className="font-bold" style={{ color: PLAIN_TONE_HEX[reading.tone] }}>
              {isEn ? titleEn : titleHi}
            </div>
            <p>{isEn ? reading.meaningEn : reading.meaningHi}</p>
            <p>
              <strong>{isEn ? 'Effect on you: ' : 'आप पर असर: '}</strong>
              {isEn ? reading.effectEn : reading.effectHi}
            </p>
            <p>
              <strong>{isEn ? 'What to do: ' : 'क्या करें: '}</strong>
              {isEn ? reading.actionEn : reading.actionHi}
            </p>
          </div>
        ))}
      </div>
      <footer className="mt-auto pt-2 border-t border-[#DDD1C0] flex items-center justify-between text-[11px] text-[#645B50]">
        <span>{kundali.name}</span>
        <span className="font-mono tabular-nums">
          {isEn ? `Page ${pageNumber} / ${totalPages}` : `पृष्ठ ${pageNumber} / ${totalPages}`}
        </span>
      </footer>
    </article>
  );
};
