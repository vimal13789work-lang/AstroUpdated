import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3GrahaDrishtiForceGraphProps {
  languageMode: AppLanguageMode;
}

export const D3GrahaDrishtiForceGraph: React.FC<D3GrahaDrishtiForceGraphProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 360;

    const nodes = [
      { id: 'Surya', nameHi: 'सूर्य' },
      { id: 'Chandra', nameHi: 'चन्द्र' },
      { id: 'Mangal', nameHi: 'मंगल' },
      { id: 'Budha', nameHi: 'बुध' },
      { id: 'Guru', nameHi: 'गुरु' },
      { id: 'Shukra', nameHi: 'शुक्र' },
      { id: 'Shani', nameHi: 'शनि' },
      { id: 'Rahu', nameHi: 'राहु' },
      { id: 'Ketu', nameHi: 'केतु' },
    ];

    const links = [
      { source: 'Guru', target: 'Surya', value: 8 },
      { source: 'Guru', target: 'Chandra', value: 9 },
      { source: 'Shani', target: 'Mangal', value: 7 },
      { source: 'Mangal', target: 'Surya', value: 6 },
      { source: 'Shukra', target: 'Chandra', value: 8 },
      { source: 'Guru', target: 'Shani', value: 5 },
      { source: 'Rahu', target: 'Surya', value: 6 },
    ];

    const simulation = d3
      .forceSimulation(nodes as any)
      .force('link', d3.forceLink(links).id((d: any) => d.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-150))
      .force('center', d3.forceCenter(width / 2, height / 2));

    const g = svg.attr('viewBox', `0 0 ${width} ${height}`);

    const link = g
      .append('g')
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', (d) => d.value / 2)
      .attr('stroke-opacity', 0.6);

    const node = g
      .append('g')
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g');

    node
      .append('circle')
      .attr('r', 18)
      .attr('fill', '#f59e0b')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('class', 'text-[10px] font-bold fill-white')
      .text((d) => d.nameHi);

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'ग्रह दृष्टि बल नेटवर्क ग्राफ (D3 Graph)', 'Graha-Drishti Aspect Force-Directed Graph (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-light-on-surface-variant">
          {pickLang(languageMode, 'नवग्रहों के मध्य पारस्परिक दृष्टि संबंध व प्रभाव तीव्रता', 'Planetary aspect network showing inter-graha influence')}
        </p>
      </div>

      <div className="w-full overflow-hidden bg-slate-950 rounded-xl p-2 shadow-inner flex items-center justify-center">
        <svg ref={svgRef} className="w-full max-w-[500px] h-auto" />
      </div>
    </div>
  );
};
