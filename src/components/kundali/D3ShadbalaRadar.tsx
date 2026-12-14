import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3ShadbalaRadarProps {
  planets: { nameHi: string; nameEn: string; shadbalaRupa: number; isBenefic: boolean }[];
  languageMode: AppLanguageMode;
}

export const D3ShadbalaRadar: React.FC<D3ShadbalaRadarProps> = ({ planets, languageMode }) => {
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

    const data = planets.slice(0, 7).map((p) => ({
      axis: isEn ? p.nameEn : p.nameHi,
      value: Math.max(0.5, Math.min(2.5, p.shadbalaRupa > 0 ? p.shadbalaRupa : 1.0)),
    }));

    const levels = 4;
    const angleSlice = (Math.PI * 2) / data.length;

    // Draw concentric polygon grid rings
    for (let level = 1; level <= levels; level++) {
      const r = (radius / levels) * level;
      const points: [number, number][] = [];
      for (let i = 0; i < data.length; i++) {
        const angle = angleSlice * i - Math.PI / 2;
        points.push([r * Math.cos(angle), r * Math.sin(angle)]);
      }
      g.append('polygon')
        .attr('points', points.map((p) => p.join(',')).join(' '))
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-opacity', 0.4)
        .attr('stroke-width', 1);
    }

    // Axis lines
    data.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x2 = radius * Math.cos(angle);
      const y2 = radius * Math.sin(angle);
      g.append('line').attr('x1', 0).attr('y1', 0).attr('x2', x2).attr('y2', y2).attr('stroke', '#cbd5e1').attr('stroke-opacity', 0.5);

      // Labels
      const labelX = (radius + 20) * Math.cos(angle);
      const labelY = (radius + 20) * Math.sin(angle);
      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[11px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(d.axis);
    });

    // Radar polygon path
    const radarLine = d3
      .lineRadial<{ axis: string; value: number }>()
      .radius((d) => (d.value / 2.0) * radius)
      .angle((_, i) => i * angleSlice)
      .curve(d3.curveLinearClosed);

    g.append('path')
      .datum(data)
      .attr('d', radarLine)
      .attr('fill', '#f59e0b')
      .attr('fill-opacity', 0.25)
      .attr('stroke', '#d97706')
      .attr('stroke-width', 2);

    // Data dots
    data.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const r = (d.value / 2.0) * radius;
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle);

      g.append('circle')
        .attr('cx', x)
        .attr('cy', y)
        .attr('r', 4)
        .attr('fill', '#d97706')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5)
        .append('title')
        .text(`${d.axis}: ${d.value.toFixed(2)} Rupas`);
    });
  }, [planets, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'षडबल ग्रह शक्ति राडार (D3 Radar)', 'Shadbala Planetary Potency Radar (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'ग्रहों की छह प्रकार की बल क्षमता (न्यूनतम 1.0 रूप आवश्यक)', 'Sixfold planetary strength potency polygon')}
        </p>
      </div>
      <div className="flex items-center justify-center">
        <svg
          ref={svgRef}
          className="w-full max-w-[360px] h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'षडबल ग्रह शक्ति राडार चार्ट', 'Shadbala sixfold planetary strength radar chart')}
        />
      </div>
    </div>
  );
};
