import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3RashiTransitAlertProps {
  languageMode: AppLanguageMode;
}

export const D3RashiTransitAlert: React.FC<D3RashiTransitAlertProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 120;
    const margin = { top: 15, right: 20, bottom: 25, left: 20 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const transits = [
      { planet: 'Guru (Jupiter)', date: '15 May 2026', sign: 'Mithuna', impact: 'High' },
      { planet: 'Shani (Saturn)', date: '03 Jun 2026', sign: 'Mesha', impact: 'High' },
      { planet: 'Rahu', date: '18 Jul 2026', sign: 'Kumbha', impact: 'Medium' },
    ];

    const xScale = d3.scalePoint().domain(transits.map((t) => t.date)).range([20, innerWidth - 20]);

    // Horizontal line
    g.append('line')
      .attr('x1', 10)
      .attr('y1', 40)
      .attr('x2', innerWidth - 10)
      .attr('y2', 40)
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 2);

    // Nodes
    transits.forEach((t) => {
      const cx = xScale(t.date)!;
      const isHigh = t.impact === 'High';

      g.append('circle')
        .attr('cx', cx)
        .attr('cy', 40)
        .attr('r', isHigh ? 8 : 6)
        .attr('fill', isHigh ? '#f43f5e' : '#f59e0b')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2);

      g.append('text')
        .attr('x', cx)
        .attr('y', 70)
        .attr('text-anchor', 'middle')
        .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(`${t.planet} → ${t.sign}`);

      g.append('text')
        .attr('x', cx)
        .attr('y', 18)
        .attr('text-anchor', 'middle')
        .attr('class', 'text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant')
        .text(t.date);
    });
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'राशि गोचर प्रवेश अलर्ट (D3 Timeline)', 'Rashi Transit Ingress Alert Timeline (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'आगामी गोचर प्रवेश व उच्च-प्रभाव संकेतक', 'Upcoming planetary ingress events and high-impact indicators')}
        </p>
      </div>

      <div className="w-full overflow-x-auto no-scrollbar overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto min-w-[340px] sm:min-w-0"
          role="img"
          aria-label={pickLang(languageMode, 'राशि गोचर प्रवेश अलर्ट समयरेखा', 'Rashi transit ingress alert timeline')}
        />
      </div>
    </div>
  );
};
