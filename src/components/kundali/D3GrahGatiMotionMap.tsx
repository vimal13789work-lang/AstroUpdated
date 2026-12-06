import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3GrahGatiMotionMapProps {
  languageMode: AppLanguageMode;
}

export const D3GrahGatiMotionMap: React.FC<D3GrahGatiMotionMapProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 220;
    const margin = { top: 20, right: 30, bottom: 30, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([0, 360]).range([0, innerWidth]);

    // Ecliptic band background
    g.append('rect')
      .attr('x', 0)
      .attr('y', 40)
      .attr('width', innerWidth)
      .attr('height', 80)
      .attr('rx', 8)
      .attr('fill', '#f59e0b')
      .attr('opacity', 0.08);

    // Planet sine paths across zodiac degrees (0-360)
    const planets = [
      { name: 'Surya (Sun)', color: '#f59e0b', freq: 1, phase: 0 },
      { name: 'Chandra (Moon)', color: '#38bdf8', freq: 4, phase: 1.5 },
      { name: 'Shani (Saturn)', color: '#a855f7', freq: 0.3, phase: 2.2 },
    ];

    const lineGen = d3
      .line<number>()
      .x((d) => xScale(d))
      .y((d, i) => 80 + Math.sin(d * 0.03 + i * 0.2) * 25)
      .curve(d3.curveNatural);

    planets.forEach((p, idx) => {
      const degrees = d3.range(0, 360, 5);
      g.append('path')
        .datum(degrees)
        .attr('d', (d) => lineGen(d.map((deg) => (deg + idx * 45) % 360)))
        .attr('fill', 'none')
        .attr('stroke', p.color)
        .attr('stroke-width', 2.5)
        .attr('opacity', 0.85);
    });

    // Conjunction marker highlight
    g.append('circle')
      .attr('cx', xScale(120))
      .attr('cy', 85)
      .attr('r', 8)
      .attr('fill', '#ef4444')
      .attr('opacity', 0.9)
      .append('title')
      .text('Upcoming Conjunction (Yuti) Point');

    // Axis
    const xAxis = d3.axisBottom(xScale).ticks(8);
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono fill-current text-light-on-surface-variant');
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'ग्रह गति एवं युति पथ मानचित्र (D3 Map)', 'Grah Gati & Conjunction Path Map (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'सूर्य, चन्द्र व शनि के गोचर पथ तथा आगामी युति बिंदु', 'Planetary trajectories and upcoming conjunction points')}
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg ref={svgRef} className="w-full h-auto min-w-[500px]" />
      </div>
    </div>
  );
};
