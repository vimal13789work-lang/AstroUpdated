import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3AshtakootaRadarBreakdownProps {
  languageMode: AppLanguageMode;
}

export const D3AshtakootaRadarBreakdown: React.FC<D3AshtakootaRadarBreakdownProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 360;
    const height = 360;
    const radius = Math.min(width, height) / 2 - 40;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const criteria = [
      { axis: 'Varna (1)', score: 1 },
      { axis: 'Vashya (2)', score: 2 },
      { axis: 'Tara (3)', score: 3 },
      { axis: 'Yoni (4)', score: 4 },
      { axis: 'Maitri (5)', score: 5 },
      { axis: 'Gana (6)', score: 6 },
      { axis: 'Bhakoot (7)', score: 7 },
      { axis: 'Nadi (8)', score: 8 },
    ];

    const angleSlice = (Math.PI * 2) / criteria.length;

    criteria.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x2 = radius * Math.cos(angle);
      const y2 = radius * Math.sin(angle);
      g.append('line').attr('x1', 0).attr('y1', 0).attr('x2', x2).attr('y2', y2).attr('stroke', '#cbd5e1').attr('stroke-opacity', 0.5);

      const labelX = (radius + 24) * Math.cos(angle);
      const labelY = (radius + 24) * Math.sin(angle);
      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[9px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(d.axis);
    });

    const radarLine = d3
      .lineRadial<{ axis: string; score: number }>()
      .radius((d) => (d.score / 8.0) * radius)
      .angle((_, i) => i * angleSlice)
      .curve(d3.curveLinearClosed);

    g.append('path')
      .datum(criteria)
      .attr('d', radarLine)
      .attr('fill', '#10b981')
      .attr('fill-opacity', 0.3)
      .attr('stroke', '#059669')
      .attr('stroke-width', 2);
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'अष्टकूट ३६-गुण राडार ब्रेकडाउन (D3 Radar)', 'Ashtakoota 36-Point Radial Breakdown (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'विवाह मिलान के आठ घटकों का आनुपातिक संतुलन ग्राफ', 'Proportional radar balance across the 8 matchmaking criteria')}
        </p>
      </div>

      <div className="flex items-center justify-center">
        <svg ref={svgRef} className="w-full max-w-[360px] h-auto" />
      </div>
    </div>
  );
};
