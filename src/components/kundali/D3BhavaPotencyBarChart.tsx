import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3BhavaPotencyBarChartProps {
  languageMode: AppLanguageMode;
}

const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const D3BhavaPotencyBarChart: React.FC<D3BhavaPotencyBarChartProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 220;
    const margin = { top: 20, right: 20, bottom: 30, left: 40 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const data = HOUSES.map((h) => ({
      house: `H${h}`,
      potency: Math.floor(20 + Math.sin(h * 0.8) * 15 + Math.cos(h * 1.2) * 10 + 25),
    }));

    const xScale = d3.scaleBand().domain(data.map((d) => d.house)).range([0, innerWidth]).padding(0.2);
    const yScale = d3.scaleLinear().domain([0, 60]).range([innerHeight, 0]);

    g.selectAll('rect')
      .data(data)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(d.house)!)
      .attr('y', (d) => yScale(d.potency))
      .attr('width', xScale.bandwidth())
      .attr('height', (d) => innerHeight - yScale(d.potency))
      .attr('rx', 4)
      .attr('fill', '#f59e0b')
      .attr('opacity', 0.85)
      .append('title')
      .text((d) => `${d.house} Potency: ${d.potency} Rupas`);

    // X Axis
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono font-bold fill-current text-light-on-surface');

    // Benchmark line at 30 rupas
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', yScale(30))
      .attr('y2', yScale(30))
      .attr('stroke', '#10b981')
      .attr('stroke-dasharray', '4,4')
      .attr('stroke-width', 1.5);
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'द्वादश भाव बल स्तंभ चार्ट (D3 Bhava Chart)', '12th House Potency Bar Chart (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'प्रत्येक भाव की आधिपत्य व ग्रह बल क्षमता', 'Relative strength potency of all 12 astrological houses')}
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg ref={svgRef} className="w-full h-auto min-w-[500px]" />
      </div>
    </div>
  );
};
