import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3DashaCollapsibleTreeProps {
  languageMode: AppLanguageMode;
}

export const D3DashaCollapsibleTree: React.FC<D3DashaCollapsibleTreeProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 400;
    const margin = { top: 30, right: 90, bottom: 30, left: 90 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const treeData = {
      name: isEn ? 'Vimshottari Dasha' : 'विंशोत्तरी दशा वृक्ष',
      children: [
        {
          name: 'गुरु Mahadasha',
          children: [
            { name: 'सूर्य Antardasha', children: [{ name: 'चन्द्र Pratyantar' }, { name: 'मंगल Pratyantar' }] },
            { name: 'चन्द्र Antardasha', children: [{ name: 'मंगल Pratyantar' }, { name: 'राहु Pratyantar' }] },
          ],
        },
        {
          name: 'शनि Mahadasha',
          children: [
            { name: 'बुध Antardasha', children: [{ name: 'शुक्र Pratyantar' }, { name: 'सूर्य Pratyantar' }] },
          ],
        },
      ],
    };

    const root = d3.hierarchy(treeData);
    const treeLayout = d3.tree<any>().size([innerHeight, innerWidth]);
    treeLayout(root);

    // Links
    g.selectAll('.link')
      .data(root.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('d', d3.linkHorizontal<any, any>().x((d) => d.y).y((d) => d.x))
      .attr('fill', 'none')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 1.5);

    // Nodes
    const nodes = g
      .selectAll('.node')
      .data(root.descendants())
      .enter()
      .append('g')
      .attr('transform', (d) => `translate(${d.y},${d.x})`);

    nodes
      .append('circle')
      .attr('r', 6)
      .attr('fill', (d) => (d.depth === 0 ? '#d97706' : d.depth === 1 ? '#f59e0b' : '#38bdf8'));

    nodes
      .append('text')
      .attr('dy', 3)
      .attr('dx', (d) => (d.children ? -10 : 10))
      .attr('text-anchor', (d) => (d.children ? 'end' : 'start'))
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
      .text((d) => d.data.name);
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'दशा पदानुक्रम वृक्ष (D3 Dasha Tree)', 'Vimshottari Dasha Hierarchy Tree (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'महादशा से अंतर्दशा व प्रत्यंतर्दशा का वृक्ष चार्ट', 'Interactive tree hierarchy from Mahadasha to Pratyantar')}
        </p>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto min-w-[420px] sm:min-w-0"
          role="img"
          aria-label={pickLang(languageMode, 'विंशोत्तरी दशा पदानुक्रम वृक्ष', 'Vimshottari Dasha hierarchy tree chart')}
        />
      </div>
    </div>
  );
};
