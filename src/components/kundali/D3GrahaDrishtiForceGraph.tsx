import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculatePlanetaryAspects, PlanetaryAspectLink } from '../../lib/vedicKundali';

interface D3GrahaDrishtiForceGraphProps {
  languageMode: AppLanguageMode;
}

interface GraphNode {
  id: string;
  nameHi: string;
  nameEn: string;
  x?: number;
  y?: number;
}

interface GraphLink {
  source: string;
  target: string;
  value: number;
  strengthPct: number;
}

export const D3GrahaDrishtiForceGraph: React.FC<D3GrahaDrishtiForceGraphProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { kundali } = useUserProfile();

  const graphData = useMemo(() => {
    const nodes: GraphNode[] = kundali.planets.map((p) => ({
      id: p.key,
      nameHi: p.nameHi,
      nameEn: p.key.charAt(0).toUpperCase() + p.key.slice(1),
    }));

    const aspectReport = calculatePlanetaryAspects(kundali);
    const rawLinks: GraphLink[] = aspectReport.aspects.map((link: PlanetaryAspectLink) => ({
      source: link.from.key,
      target: link.to.key,
      value: Math.max(2, Math.round(link.strengthPct / 14)),
      strengthPct: link.strengthPct,
    }));

    // Ensure links exist even if aspects are sparse
    const links: GraphLink[] = rawLinks.length > 0 ? rawLinks : [
      { source: nodes[0]?.id ?? 'sun', target: nodes[1]?.id ?? 'moon', value: 4, strengthPct: 60 }
    ];

    return { nodes, links };
  }, [kundali]);

  useEffect(() => {
    if (!svgRef.current || !graphData.nodes.length) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 360;

    // Deep copy nodes and links for D3 mutation
    const nodes = graphData.nodes.map((n) => ({ ...n }));
    const links = graphData.links.map((l) => ({ ...l }));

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
      .attr('stroke-width', (d: any) => Math.max(1.5, (d.value ?? 4) / 2))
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
      .text((d) => (isEn ? d.nameEn.slice(0, 3) : d.nameHi.slice(0, 2)));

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
  }, [graphData, isEn]);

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
