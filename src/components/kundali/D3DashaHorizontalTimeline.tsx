import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3DashaHorizontalTimelineProps {
  mahadashaList: { planetNameHi: string; planetNameEn: string; startYear: number; endYear: number }[];
  activePlanetKey: string;
  languageMode: AppLanguageMode;
}

export const D3DashaHorizontalTimeline: React.FC<D3DashaHorizontalTimelineProps> = ({
  mahadashaList,
  activePlanetKey,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !mahadashaList.length) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 140;
    const margin = { top: 20, right: 20, bottom: 30, left: 20 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const minYear = d3.min(mahadashaList, (d) => d.startYear) ?? 1990;
    const maxYear = d3.max(mahadashaList, (d) => d.endYear) ?? 2050;

    const xScale = d3.scaleLinear().domain([minYear, maxYear]).range([0, innerWidth]);

    // Background track
    g.append('rect')
      .attr('x', 0)
      .attr('y', 20)
      .attr('width', innerWidth)
      .attr('height', 24)
      .attr('rx', 12)
      .attr('fill', '#e2e8f0')
      .attr('opacity', 0.4);

    // Dasha segments
    mahadashaList.forEach((d) => {
      const x1 = xScale(d.startYear);
      const x2 = xScale(d.endYear);
      const w = Math.max(10, x2 - x1);
      const isActive = d.planetNameEn.toLowerCase().includes(activePlanetKey.toLowerCase());

      const group = g.append('g').style('cursor', 'pointer');

      group
        .append('rect')
        .attr('x', x1)
        .attr('y', 20)
        .attr('width', w)
        .attr('height', 24)
        .attr('rx', 6)
        .attr('fill', isActive ? '#f59e0b' : '#38bdf8')
        .attr('opacity', isActive ? 0.9 : 0.65)
        .attr('stroke', isActive ? '#d97706' : 'none')
        .attr('stroke-width', 2)
        .append('title')
        .text(`${isEn ? d.planetNameEn : d.planetNameHi}: ${d.startYear} – ${d.endYear}`);

      group
        .append('text')
        .attr('x', x1 + w / 2)
        .attr('y', 35)
        .attr('text-anchor', 'middle')
        .attr('class', 'text-[10px] font-bold fill-white pointer-events-none')
        .text(isEn ? d.planetNameEn.slice(0, 3) : d.planetNameHi.slice(0, 3));
    });

    // Axis
    const xAxis = d3.axisBottom(xScale).tickFormat(d3.format('d')).ticks(6);
    g.append('g')
      .attr('transform', `translate(0, 60)`)
      .call(xAxis)
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant');
  }, [mahadashaList, activePlanetKey, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'विंशोत्तरी महादशा क्षैतिज समयरेखा (D3 Timeline)', 'Vimshottari Mahadasha Horizontal Timeline (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'जीवनकाल के सभी महादशा चक्रों का क्रमिक ग्राफ', 'Chronological lifespan dasha sequence')}
        </p>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'विंशोत्तरी महादशा क्षैतिज समयरेखा', 'Vimshottari Mahadasha horizontal timeline')}
        />
      </div>
    </div>
  );
};
