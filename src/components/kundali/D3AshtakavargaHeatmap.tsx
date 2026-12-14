import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3AshtakavargaHeatmapProps {
  ashtakavarga: {
    totalBindus: Record<string, number>;
    sarvaTotal: number;
  };
  languageMode: AppLanguageMode;
}

const RASHIS = [
  { id: 'mesha', nameHi: 'मेष', nameEn: 'Mesha (Aries)', num: 1 },
  { id: 'vrishabha', nameHi: 'वृषभ', nameEn: 'Vrishabha (Taurus)', num: 2 },
  { id: 'mithuna', nameHi: 'मिथुन', nameEn: 'Mithuna (Gemini)', num: 3 },
  { id: 'karka', nameHi: 'कर्क', nameEn: 'Karka (Cancer)', num: 4 },
  { id: 'simha', nameHi: 'सिंह', nameEn: 'Simha (Leo)', num: 5 },
  { id: 'kanya', nameHi: 'कन्या', nameEn: 'Kanya (Virgo)', num: 6 },
  { id: 'tula', nameHi: 'तुला', nameEn: 'Tula (Libra)', num: 7 },
  { id: 'vrishchika', nameHi: 'वृश्चिक', nameEn: 'Vrishchika (Scorpio)', num: 8 },
  { id: 'dhanu', nameHi: 'धनु', nameEn: 'Dhanu (Sagittarius)', num: 9 },
  { id: 'makara', nameHi: 'मकर', nameEn: 'Makara (Capricorn)', num: 10 },
  { id: 'kumbha', nameHi: 'कुंभ', nameEn: 'Kumbha (Aquarius)', num: 11 },
  { id: 'meena', nameHi: 'मीन', nameEn: 'Meena (Pisces)', num: 12 },
];

export const D3AshtakavargaHeatmap: React.FC<D3AshtakavargaHeatmapProps> = ({
  ashtakavarga,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 180;
    const margin = { top: 20, right: 20, bottom: 30, left: 20 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const data = RASHIS.map((r, idx) => {
      const val = ashtakavarga.totalBindus[String(idx + 1)] ?? ashtakavarga.totalBindus[String(r.num)] ?? 0;
      return { ...r, bindus: val };
    });

    const xScale = d3
      .scaleBand()
      .domain(data.map((d) => d.id))
      .range([0, innerWidth])
      .padding(0.15);

    const yScale = d3.scaleLinear().domain([0, 36]).range([innerHeight, 0]);

    // Color scale: Amber / Emerald gradient based on bindus (>28 is auspicious)
    const colorScale = (bindus: number) => {
      if (bindus >= 30) return '#059669'; // Emerald strong
      if (bindus >= 28) return '#10b981'; // Good
      if (bindus >= 25) return '#f59e0b'; // Neutral amber
      return '#f43f5e'; // Weak rose
    };

    // Bars
    g.selectAll('rect')
      .data(data)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(d.id)!)
      .attr('y', (d) => yScale(d.bindus))
      .attr('width', xScale.bandwidth())
      .attr('height', (d) => innerHeight - yScale(d.bindus))
      .attr('rx', 6)
      .attr('fill', (d) => colorScale(d.bindus))
      .attr('opacity', 0.85)
      .append('title')
      .text((d) => `${isEn ? d.nameEn : d.nameHi}: ${d.bindus} Bindus`);

    // Values on top of bars
    g.selectAll('.text-bindu')
      .data(data)
      .enter()
      .append('text')
      .attr('x', (d) => xScale(d.id)! + xScale.bandwidth() / 2)
      .attr('y', (d) => yScale(d.bindus) - 5)
      .attr('text-anchor', 'middle')
      .attr('class', 'font-mono tabular-nums text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
      .text((d) => d.bindus);

    // X Axis labels
    g.selectAll('.text-label')
      .data(data)
      .enter()
      .append('text')
      .attr('x', (d) => xScale(d.id)! + xScale.bandwidth() / 2)
      .attr('y', innerHeight + 18)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-[10px] font-medium fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant')
      .text((d) => (isEn ? d.nameEn.split(' ')[0] : d.nameHi));

    // Average benchmark line at 28 bindus
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', yScale(28))
      .attr('y2', yScale(28))
      .attr('stroke', '#f59e0b')
      .attr('stroke-dasharray', '4,4')
      .attr('stroke-width', 1.5);
  }, [ashtakavarga, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'सर्वषष्टकवर्ग बिन्दु विश्लेषण (D3 Heatmap)', 'Sarvashtakavarga Bindu Heatmap (D3)')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, '२८+ बिन्दु वाले भाव शुभ व शक्तिशाली माने जाते हैं', 'Houses with 28+ bindus indicate stellar strength')}
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
          {pickLang(languageMode, `कुल: ${ashtakavarga.sarvaTotal || 337} बिन्दु`, `Total: ${ashtakavarga.sarvaTotal || 337} Bindus`)}
        </span>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'सर्वषष्टकवर्ग बिन्दु हीटमैप', 'Sarvashtakavarga bindu strength heatmap')}
        />
      </div>
    </div>
  );
};
