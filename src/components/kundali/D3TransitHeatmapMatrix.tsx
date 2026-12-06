import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3TransitHeatmapMatrixProps {
  languageMode: AppLanguageMode;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLANETS = [
  { key: 'guru', nameHi: 'गुरु (Jupiter)', nameEn: 'Jupiter' },
  { key: 'shani', nameHi: 'शनि (Saturn)', nameEn: 'Saturn' },
  { key: 'mangal', nameHi: 'मंगल (Mars)', nameEn: 'Mars' },
  { key: 'surya', nameHi: 'सूर्य (Sun)', nameEn: 'Sun' },
  { key: 'chandra', nameHi: 'चन्द्र (Moon)', nameEn: 'Moon' },
];

export const D3TransitHeatmapMatrix: React.FC<D3TransitHeatmapMatrixProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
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

    // Generate matrix dataset: PLANETS x MONTHS intensity score (0 to 10)
    const dataset: { planetIdx: number; monthIdx: number; intensity: number }[] = [];
    PLANETS.forEach((_, pIdx) => {
      MONTHS.forEach((_, mIdx) => {
        const score = Math.floor(3 + Math.sin(pIdx + mIdx) * 3 + Math.cos(mIdx * 0.5) * 4);
        dataset.push({ planetIdx: pIdx, monthIdx: mIdx, intensity: Math.max(1, Math.min(10, score + 2)) });
      });
    });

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
      .attr('class', 'text-[10px] font-mono fill-current text-light-on-surface-variant');

    // Y Axis
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface');

    g.select('.domain').remove();
    g.selectAll('.domain').remove();
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'वार्षिक ग्रह गोचर प्रभाव हीटमैप (D3 Matrix)', 'Yearly Planetary Transit Impact Heatmap (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'आगामी वर्ष में प्रमुख ग्रहों के गोचर की तीव्रता व अनुकूलता', 'Intensity of planetary transits across the upcoming year')}
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg ref={svgRef} className="w-full h-auto min-w-[500px]" />
      </div>
    </div>
  );
};
