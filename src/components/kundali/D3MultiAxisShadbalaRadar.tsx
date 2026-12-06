import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3MultiAxisShadbalaRadarProps {
  languageMode: AppLanguageMode;
}

export const D3MultiAxisShadbalaRadar: React.FC<D3MultiAxisShadbalaRadarProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 380;
    const height = 380;
    const radius = Math.min(width, height) / 2 - 45;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const axes = [
      { axis: isEn ? 'Sthana Bala (Positional)' : 'स्थान बल', natal: 1.3, transit: 1.1 },
      { axis: isEn ? 'Dig Bala (Directional)' : 'दिग् बल', natal: 1.2, transit: 1.4 },
      { axis: isEn ? 'Kaala Bala (Temporal)' : 'काल बल', natal: 1.4, transit: 1.2 },
      { axis: isEn ? 'Chesta Bala (Motional)' : 'चेष्टा बल', natal: 1.1, transit: 1.3 },
      { axis: isEn ? 'Naisargika (Natural)' : 'नैसर्गिक बल', natal: 1.5, transit: 1.5 },
      { axis: isEn ? 'Drik Bala (Aspectual)' : 'दृक् बल', natal: 1.2, transit: 1.0 },
    ];

    const levels = 4;
    const angleSlice = (Math.PI * 2) / axes.length;

    for (let level = 1; level <= levels; level++) {
      const r = (radius / levels) * level;
      const points: [number, number][] = [];
      for (let i = 0; i < axes.length; i++) {
        const angle = angleSlice * i - Math.PI / 2;
        points.push([r * Math.cos(angle), r * Math.sin(angle)]);
      }
      g.append('polygon')
        .attr('points', points.map((p) => p.join(',')).join(' '))
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-opacity', 0.4);
    }

    axes.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x2 = radius * Math.cos(angle);
      const y2 = radius * Math.sin(angle);
      g.append('line').attr('x1', 0).attr('y1', 0).attr('x2', x2).attr('y2', y2).attr('stroke', '#cbd5e1').attr('stroke-opacity', 0.5);

      const labelX = (radius + 26) * Math.cos(angle);
      const labelY = (radius + 26) * Math.sin(angle);
      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(d.axis);
    });

    const getPolygonPoints = (valAccessor: (d: typeof axes[0]) => number) => {
      return axes
        .map((d, i) => {
          const angle = angleSlice * i - Math.PI / 2;
          const r = (valAccessor(d) / 2.0) * radius;
          return [r * Math.cos(angle), r * Math.sin(angle)] as [number, number];
        })
        .map((p) => p.join(','))
        .join(' ');
    };

    // Natal Polygon
    g.append('polygon')
      .attr('points', getPolygonPoints((d) => d.natal))
      .attr('fill', '#f59e0b')
      .attr('fill-opacity', 0.25)
      .attr('stroke', '#d97706')
      .attr('stroke-width', 2);

    // Transit Polygon
    g.append('polygon')
      .attr('points', getPolygonPoints((d) => d.transit))
      .attr('fill', '#38bdf8')
      .attr('fill-opacity', 0.2)
      .attr('stroke', '#0284c7')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '3,3');
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'षडबल बहु-अक्षीय तुलनात्मक राडार (D3 Radar)', 'Multi-Axis Shadbala Comparison Radar (D3)')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
            {pickLang(languageMode, 'जन्म कुंडली बल (Natal) बनाम वर्तमान गोचर बल (Transit)', 'Comparing natal chart strength against current transit influence')}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center">
        <svg ref={svgRef} className="w-full max-w-[380px] h-auto" />
      </div>

      <div className="flex items-center justify-center gap-4 text-xs font-semibold pt-2 border-t border-light-outline-variant/60">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-amber-500/80" /> Natal Chart</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs bg-sky-400/80" /> Current Transit</span>
      </div>
    </div>
  );
};
