import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3InteractiveDrishtiNetworkProps {
  languageMode: AppLanguageMode;
}

export const D3InteractiveDrishtiNetwork: React.FC<D3InteractiveDrishtiNetworkProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activePlanet, setActivePlanet] = useState<string | null>('Guru');

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 450;
    const height = 450;
    const radius = Math.min(width, height) / 2 - 40;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const rashiNames = ['Mesha', 'Vrish', 'Mith', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishch', 'Dhanu', 'Makara', 'Kumbh', 'Meena'];
    const angleStep = (Math.PI * 2) / 12;

    g.append('circle')
      .attr('r', radius)
      .attr('fill', 'none')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 2);

    rashiNames.forEach((name, i) => {
      const angle = angleStep * i - Math.PI / 2;
      const x = (radius + 18) * Math.cos(angle);
      const y = (radius + 18) * Math.sin(angle);
      g.append('text')
        .attr('x', x)
        .attr('y', y)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(name);
    });

    const planets = [
      { id: 'Surya', nameHi: 'सूर्य', house: 1, angle: 0 },
      { id: 'Chandra', nameHi: 'चन्द्र', house: 4, angle: angleStep * 3 },
      { id: 'Guru', nameHi: 'गुरु', house: 5, angle: angleStep * 4 },
      { id: 'Shani', nameHi: 'शनि', house: 10, angle: angleStep * 9 },
      { id: 'Mangal', nameHi: 'मंगल', house: 7, angle: angleStep * 6 },
    ];

    if (activePlanet) {
      const source = planets.find((p) => p.id === activePlanet);
      if (source) {
        planets.forEach((target, idx) => {
          if (target.id !== source.id) {
            const x1 = (radius * 0.75) * Math.cos(source.angle);
            const y1 = (radius * 0.75) * Math.sin(source.angle);
            const x2 = (radius * 0.75) * Math.cos(target.angle);
            const y2 = (radius * 0.75) * Math.sin(target.angle);

            g.append('line')
              .attr('x1', x1)
              .attr('y1', y1)
              .attr('x2', x2)
              .attr('y2', y2)
              .attr('stroke', idx % 2 === 0 ? '#f59e0b' : '#38bdf8')
              .attr('stroke-width', 3)
              .attr('stroke-dasharray', '5,5')
              .attr('filter', 'drop-shadow(0 0 6px rgba(245,158,11,0.6))');
          }
        });
      }
    }

    planets.forEach((p) => {
      const x = (radius * 0.75) * Math.cos(p.angle);
      const y = (radius * 0.75) * Math.sin(p.angle);
      const isSelected = p.id === activePlanet;

      const pGroup = g.append('g').attr('transform', `translate(${x},${y})`).style('cursor', 'pointer');

      pGroup
        .append('circle')
        .attr('r', isSelected ? 22 : 16)
        .attr('fill', isSelected ? '#d97706' : '#f59e0b')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2)
        .on('mouseenter', () => setActivePlanet(p.id));

      pGroup
        .append('text')
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-white')
        .text(p.nameHi)
        .on('mouseenter', () => setActivePlanet(p.id));
    });
  }, [activePlanet, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'इंटरेक्टिव ग्रह दृष्टि नेटवर्क (Animated D3 Net)', 'Interactive Graha Drishti Network Graph (Animated D3)')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
            {pickLang(languageMode, 'किसी भी ग्रह पर होवर करने पर दृष्टि रेखाएं एनीमेशन के साथ चमकती हैं', 'Hover over any planet to animate glowing aspect transition lines')}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center">
        <svg ref={svgRef} className="w-full max-w-[450px] h-auto" />
      </div>
    </div>
  );
};
