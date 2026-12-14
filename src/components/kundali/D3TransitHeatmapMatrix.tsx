import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';

interface D3TransitHeatmapMatrixProps {
  languageMode: AppLanguageMode;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLANETS = [
  { key: 'jupiter', nameHi: 'गुरु (Jupiter)', nameEn: 'Jupiter', goodHouses: [2, 5, 7, 9, 11] },
  { key: 'saturn', nameHi: 'शनि (Saturn)', nameEn: 'Saturn', goodHouses: [3, 6, 11] },
  { key: 'mars', nameHi: 'मंगल (Mars)', nameEn: 'Mars', goodHouses: [3, 6, 11] },
  { key: 'sun', nameHi: 'सूर्य (Sun)', nameEn: 'Sun', goodHouses: [3, 6, 10, 11] },
  { key: 'moon', nameHi: 'चन्द्र (Moon)', nameEn: 'Moon', goodHouses: [1, 3, 6, 7, 10, 11] },
];

export const D3TransitHeatmapMatrix: React.FC<D3TransitHeatmapMatrixProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { kundali, ashtakavargaReport, transitKundali } = useUserProfile();

  const dataset = useMemo(() => {
    const moon = kundali.planets.find((p) => p.key === 'moon');
    const natalMoonRashi = moon?.rashiIndex ?? 0;
    const currentMonth = new Date().getMonth();

    const data: { planetIdx: number; monthIdx: number; intensity: number; transitHouse: number }[] = [];

    PLANETS.forEach((planetMeta, pIdx) => {
      const transitP = transitKundali?.planets?.find((p) => p.key === planetMeta.key);
      const curTransitRashi = transitP ? transitP.rashiIndex : 0;
      const bavRow = ashtakavargaReport.planetRows.find((r) => r.key === planetMeta.key);

      MONTHS.forEach((_, mIdx) => {
        const monthOffset = (mIdx - currentMonth + 12) % 12;
        // Project transit rashi based on typical planetary speeds
        let projectedRashiOffset = 0;
        if (planetMeta.key === 'sun') {
          projectedRashiOffset = monthOffset; // ~1 sign per month
        } else if (planetMeta.key === 'moon') {
          projectedRashiOffset = (monthOffset * 2) % 12;
        } else if (planetMeta.key === 'mars') {
          projectedRashiOffset = Math.floor(monthOffset * 0.67); // ~45 days per sign
        } else if (planetMeta.key === 'jupiter') {
          projectedRashiOffset = Math.floor(monthOffset / 12); // ~1 sign per year
        } else if (planetMeta.key === 'saturn') {
          projectedRashiOffset = 0; // ~2.5 years per sign
        }

        const projectedRashi = (curTransitRashi + projectedRashiOffset) % 12;
        const transitHouseFromMoon = ((projectedRashi - natalMoonRashi + 12) % 12) + 1;
        const isGoodHouse = planetMeta.goodHouses.includes(transitHouseFromMoon);

        // Bindus in that transit house from BAV
        const bavBindus = bavRow?.bindusByHouse[transitHouseFromMoon - 1] ?? 4;

        // Classical scoring: Gochar house base (6 for good, 3 for challenging) + BAV modifier
        let score = isGoodHouse ? 6 : 3;
        if (bavBindus >= 5) score += 3;
        else if (bavBindus >= 4) score += 2;
        else if (bavBindus <= 2) score -= 1;

        const intensity = Math.max(1, Math.min(10, score));
        data.push({ planetIdx: pIdx, monthIdx: mIdx, intensity, transitHouse: transitHouseFromMoon });
      });
    });

    return data;
  }, [kundali, transitKundali, ashtakavargaReport]);

  useEffect(() => {
    if (!svgRef.current || !dataset.length) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 240;
    const margin = { top: 30, right: 20, bottom: 30, left: 90 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleBand().domain(MONTHS).range([0, innerWidth]).padding(0.1);
    const yScale = d3.scaleBand().domain(PLANETS.map((p) => (isEn ? p.nameEn : p.nameHi))).range([0, innerHeight]).padding(0.15);

    const colorScale = d3
      .scaleSequential()
      .interpolator(d3.interpolateYlOrRd)
      .domain([1, 10]);

    // Cells
    g.selectAll('rect')
      .data(dataset)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(MONTHS[d.monthIdx])!)
      .attr('y', (d) => yScale(isEn ? PLANETS[d.planetIdx].nameEn : PLANETS[d.planetIdx].nameHi)!)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('fill', (d) => colorScale(d.intensity))
      .attr('opacity', 0.85)
      .append('title')
      .text((d) => `${PLANETS[d.planetIdx].nameEn} in ${MONTHS[d.monthIdx]}: Intensity ${d.intensity}/10`);

    // X Axis
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant');

    // Y Axis
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface');

    g.select('.domain').remove();
    g.selectAll('.domain').remove();
  }, [dataset, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'वार्षिक ग्रह गोचर प्रभाव हीटमैप (D3 Matrix)', 'Yearly Planetary Transit Impact Heatmap (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'आगामी वर्ष में प्रमुख ग्रहों के गोचर की तीव्रता व अनुकूलता', 'Intensity of planetary transits across the upcoming year')}
        </p>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'वार्षिक ग्रह गोचर प्रभाव हीटमैप', 'Yearly planetary transit impact heatmap')}
        />
      </div>
    </div>
  );
};
