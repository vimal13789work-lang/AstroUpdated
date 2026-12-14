import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3KaalchakraWheelProps {
  languageMode: AppLanguageMode;
}

export const D3KaalchakraWheel: React.FC<D3KaalchakraWheelProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 360;
    const height = 360;
    const radius = Math.min(width, height) / 2 - 25;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y}) rotate(${rotationDeg})`);

    // Outer Zodiac Wheel
    g.append('circle')
      .attr('r', radius)
      .attr('fill', 'none')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', 3);

    // Inner Horizon Line
    g.append('line')
      .attr('x1', -radius)
      .attr('y1', 0)
      .attr('x2', radius)
      .attr('y2', 0)
      .attr('stroke', '#38bdf8')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5');

    // Cardinal points
    const cardinalLabels = [
      { label: 'East (उदय)', angle: 0 },
      { label: 'South (मध्याह्न)', angle: Math.PI / 2 },
      { label: 'West (अस्त)', angle: Math.PI },
      { label: 'North (मध्यरात्रि)', angle: (Math.PI * 3) / 2 },
    ];

    cardinalLabels.forEach((c) => {
      const r = radius - 15;
      const x = r * Math.cos(c.angle - Math.PI / 2);
      const y = r * Math.sin(c.angle - Math.PI / 2);

      g.append('text')
        .attr('x', x)
        .attr('y', y)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-mono tabular-nums font-bold fill-current text-amber-700 dark:text-amber-300')
        .text(c.label);
    });

    // Planetary nodes
    const planets = [
      { name: 'Surya', angle: 0.5 },
      { name: 'Chandra', angle: 1.8 },
      { name: 'Guru', angle: 3.1 },
      { name: 'Shani', angle: 4.5 },
    ];

    planets.forEach((p) => {
      const pr = radius * 0.6;
      const px = pr * Math.cos(p.angle);
      const py = pr * Math.sin(p.angle);

      g.append('circle').attr('cx', px).attr('cy', py).attr('r', 12).attr('fill', '#f59e0b').attr('stroke', '#ffffff').attr('stroke-width', 1.5);
      g.append('text')
        .attr('x', px)
        .attr('y', py)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-white')
        .text(p.name.slice(0, 2));
    });
  }, [rotationDeg]);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.05] via-light-surface-container-lowest dark:via-dark-surface-container-low to-orange-500/[0.04] p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'कालचक्र सूर्य क्षितिज मण्डला (D3 Wheel)', 'Kaalchakra Horizon Time Wheel (D3)')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'क्षैतिज रेखा के सापेक्ष ग्रहों की स्थिति व चक्र घूर्णन', 'Interactive horizon wheel rotation for sunrise/sunset alignment')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRotationDeg((d) => (d + 30) % 360)}
          className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 border border-amber-500/20 transition-all motion-reduce:transition-none whitespace-nowrap shrink-0 tabular-nums"
        >
          {isEn ? 'Rotate 30°' : '३०° घुमाएं'}
        </button>
      </div>

      <div className="flex items-center justify-center">
        <svg
          ref={svgRef}
          className="w-full max-w-[360px] h-auto cursor-pointer"
          role="img"
          aria-label={pickLang(languageMode, 'कालचक्र सूर्य क्षितिज मण्डला चक्र', 'Kaalchakra horizon time wheel visualization')}
        />
      </div>
    </div>
  );
};
