import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3RashiCompatibilityMatrixProps {
  languageMode: AppLanguageMode;
}

const RASHIS_SHORT = ['Mesha', 'Vrish', 'Mith', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishch', 'Dhanu', 'Makara', 'Kumbh', 'Meena'];

export const D3RashiCompatibilityMatrix: React.FC<D3RashiCompatibilityMatrixProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 400;
    const margin = { top: 40, right: 20, bottom: 40, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const dataset: { r1: number; r2: number; score: number }[] = [];
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 12; j++) {
        const diff = Math.abs(i - j);
        let score = 75 - diff * 4 + ((i * 3 + j * 5) % 15);
        if (diff === 0 || diff === 4 || diff === 6) score += 12; // Trine / Opposition harmony
        dataset.push({ r1: i, r2: j, score: Math.max(40, Math.min(98, score)) });
      }
    }

    const xScale = d3.scaleBand().domain(RASHIS_SHORT).range([0, innerWidth]).padding(0.08);
    const yScale = d3.scaleBand().domain(RASHIS_SHORT).range([0, innerHeight]).padding(0.08);

    const colorScale = d3.scaleSequential().interpolator(d3.interpolateYlGn).domain([40, 100]);

    g.selectAll('rect')
      .data(dataset)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(RASHIS_SHORT[d.r2])!)
      .attr('y', (d) => yScale(RASHIS_SHORT[d.r1])!)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('fill', (d) => colorScale(d.score))
      .attr('opacity', 0.85)
      .append('title')
      .text((d) => `${RASHIS_SHORT[d.r1]} & ${RASHIS_SHORT[d.r2]}: ${d.score}% Match`);

    // X Axis
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[9px] font-mono fill-current text-light-on-surface-variant')
      .attr('transform', 'rotate(-30)')
      .style('text-anchor', 'end');

    // Y Axis
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[9px] font-bold fill-current text-light-on-surface');

    g.selectAll('.domain').remove();
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'राशि अनुकूलता मैट्रिक्स (D3 Matrix)', 'Rashi Compatibility Matrix (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'विभिन्न राशियों के मध्य प्राकृतिक सामंजस्य व मैत्री स्कोर', 'Cross-referencing natural affinity scores across zodiac signs')}
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg ref={svgRef} className="w-full h-auto min-w-[450px]" />
      </div>
    </div>
  );
};
