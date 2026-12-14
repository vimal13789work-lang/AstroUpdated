import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3TithiDevataCircleProps {
  languageMode: AppLanguageMode;
}

const TITHI_DEVATAS = [
  { tithi: 'प्रतिपदा', devata: 'अग्नि (Agni)' },
  { tithi: 'द्वितीया', devata: 'ब्रह्मा (Brahma)' },
  { tithi: 'तृतीया', devata: 'गौरी (Gauri)' },
  { tithi: 'चतुर्थी', devata: 'गणेश (Ganesha)' },
  { tithi: 'पंचमी', devata: 'नाग (Nag)' },
  { tithi: 'षष्ठी', devata: 'कार्तिकेय (Kartikeya)' },
  { tithi: 'सप्तमी', devata: 'सूर्य (Surya)' },
  { tithi: 'अष्टमी', devata: 'शिव (Shiva)' },
  { tithi: 'नवमी', devata: 'दुर्गा (Durga)' },
  { tithi: 'दशमी', devata: 'यम (Yama)' },
  { tithi: 'एकादशी', devata: 'विश्वेदेवा (Vishvedeva)' },
  { tithi: 'द्वादशी', devata: 'विष्णु (Vishnu)' },
  { tithi: 'त्रयोदशी', devata: 'कामदेव (Kama)' },
  { tithi: 'चतुर्दशी', devata: 'शिव (Shiva)' },
  { tithi: 'पूर्णिमा / अमावस्या', devata: 'चन्द्र / पितृ (Moon/Pitru)' },
];

export const D3TithiDevataCircle: React.FC<D3TithiDevataCircleProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 360;
    const height = 360;
    const radius = Math.min(width, height) / 2 - 30;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const angleStep = (Math.PI * 2) / TITHI_DEVATAS.length;

    TITHI_DEVATAS.forEach((item, idx) => {
      const angle = angleStep * idx - Math.PI / 2;
      const r1 = radius * 0.6;
      const r2 = radius * 0.92;

      const x1 = r1 * Math.cos(angle);
      const y1 = r1 * Math.sin(angle);
      const x2 = r2 * Math.cos(angle);
      const y2 = r2 * Math.sin(angle);

      // Connecting line
      g.append('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2);

      // Node circle
      g.append('circle')
        .attr('cx', x2)
        .attr('cy', y2)
        .attr('r', 14)
        .attr('fill', '#f59e0b')
        .attr('opacity', 0.85);

      // Label
      const labelR = radius + 15;
      const lx = labelR * Math.cos(angle);
      const ly = labelR * Math.sin(angle);

      g.append('text')
        .attr('x', lx)
        .attr('y', ly)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(item.tithi);
    });

    // Center hub
    g.append('circle').attr('r', 35).attr('fill', '#d97706').attr('opacity', 0.2);
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('class', 'text-[11px] font-extrabold fill-current text-amber-700 dark:text-amber-300')
      .text(isEn ? 'Tithi Devatas' : 'तिथि देवता');
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.05] via-light-surface-container-lowest dark:via-dark-surface-container-low to-orange-500/[0.04] p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'तिथि एवं आधिपत्य देवता मण्डला (D3 Flow)', 'Tithi & Ruling Devatas Circular Flow (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'प्रत्येक तिथि के आध्यात्मिक ऊर्जा स्वामी व देवता', 'Spiritual energy deities governing lunar tithis')}
        </p>
      </div>

      <div className="flex items-center justify-center">
        <svg
          ref={svgRef}
          className="w-full max-w-[360px] h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'तिथि एवं आधिपत्य देवता मण्डला', 'Tithi and ruling deities circular mandala')}
        />
      </div>
    </div>
  );
};
