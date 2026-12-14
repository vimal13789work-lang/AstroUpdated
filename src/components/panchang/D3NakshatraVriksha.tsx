import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3NakshatraVrikshaProps {
  languageMode: AppLanguageMode;
}

const NAKSHATRAS_SAMPLE = [
  { name: 'अश्विनी (Ashwini)', lord: 'केतु (Ketu)', deity: 'अश्विनी कुमार' },
  { name: 'भरणी (Bharani)', lord: 'शुक्र (Venus)', deity: 'यम' },
  { name: 'कृत्तिका (Krittika)', lord: 'सूर्य (Sun)', deity: 'अग्नि' },
  { name: 'रोहिणी (Rohini)', lord: 'चन्द्र (Moon)', deity: 'ब्रह्मा' },
  { name: 'मृगशिरा (Mrigashira)', lord: 'मंगल (Mars)', deity: 'सोम' },
  { name: 'आर्द्रा (Ardra)', lord: 'राहु (Rahu)', deity: 'रुद्र' },
  { name: 'पुनर्वसू (Punarvasu)', lord: 'गुरु (Jupiter)', deity: 'दिति' },
  { name: 'पुष्य (Pushya)', lord: 'शनि (Saturn)', deity: 'बृहस्पति' },
  { name: 'आश्लेषा (Ashlesha)', lord: 'बुध (Mercury)', deity: 'सर्प' },
];

export const D3NakshatraVriksha: React.FC<D3NakshatraVrikshaProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 300;
    const margin = { top: 20, right: 40, bottom: 20, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const rootData = {
      name: isEn ? '27 Nakshatras (Cosmic Tree)' : '२७ नक्षत्र वृक्ष (ब्रह्माण्ड)',
      children: NAKSHATRAS_SAMPLE.map((n) => ({
        name: n.name,
        children: [
          { name: `${isEn ? 'Lord' : 'स्वामी'}: ${n.lord}` },
          { name: `${isEn ? 'Deity' : 'देवता'}: ${n.deity}` },
        ],
      })),
    };

    const root = d3.hierarchy(rootData);
    const treeLayout = d3.tree<any>().size([innerHeight, innerWidth - 100]);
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
      .attr('r', 5)
      .attr('fill', (d) => (d.depth === 0 ? '#d97706' : d.depth === 1 ? '#f59e0b' : '#38bdf8'));

    nodes
      .append('text')
      .attr('dy', 3)
      .attr('dx', (d) => (d.children ? -8 : 8))
      .attr('text-anchor', (d) => (d.children ? 'end' : 'start'))
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
      .text((d) => d.data.name);
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'नक्षत्र वृक्ष व पदानुक्रम (D3 Hierarchy Tree)', 'Nakshatra Vriksha Hierarchy Tree (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'नक्षत्रों, उनके स्वामियों व देवताओं का वृक्ष प्रारूप', 'Hierarchical tree of Nakshatras, Lords & Deities')}
        </p>
      </div>

      <p className="text-[11px] sm:hidden text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {pickLang(languageMode, 'वृक्ष देखने के लिए बाएँ-दाएँ स्क्रॉल करें →', 'Swipe horizontally to inspect the tree →')}
      </p>

      <div className="w-full overflow-x-auto no-scrollbar overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto min-w-[380px] sm:min-w-0"
          role="img"
          aria-label={pickLang(languageMode, 'नक्षत्र वृक्ष व पदानुक्रम आरेख', 'Nakshatra Vriksha hierarchy tree visualization')}
        />
      </div>
    </div>
  );
};
