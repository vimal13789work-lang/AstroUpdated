import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculatePlanetaryAspects, PlanetaryAspectLink } from '../../lib/vedicKundali';

interface D3GrahaDrishtiForceGraphProps {
  languageMode: AppLanguageMode;
}

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  nameHi: string;
  nameEn: string;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  value: number;
  strengthPct: number;
}

const GRAHA_NODE_COLORS: Record<string, string> = {
  sun: '#ea580c',
  moon: '#0284c7',
  mars: '#dc2626',
  mercury: '#16a34a',
  jupiter: '#d97706',
  venus: '#db2777',
  saturn: '#4f46e5',
  rahu: '#7c3aed',
  ketu: '#64748b',
};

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

    const links: GraphLink[] =
      rawLinks.length > 0
        ? rawLinks
        : [{ source: nodes[0]?.id ?? 'sun', target: nodes[1]?.id ?? 'moon', value: 4, strengthPct: 60 }];

    return { nodes, links };
  }, [kundali]);

  useEffect(() => {
    if (!svgRef.current || !graphData.nodes.length) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 360;
    const pad = 26;

    const nodes: GraphNode[] = graphData.nodes.map((n) => ({ ...n }));
    const links: GraphLink[] = graphData.links.map((l) => ({ ...l }));

    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id((d) => d.id)
          .distance(88)
      )
      .force('charge', d3.forceManyBody<GraphNode>().strength(-180))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide<GraphNode>(26));

    const g = svg.attr('viewBox', `0 0 ${width} ${height}`);

    const link = g
      .append('g')
      .selectAll<SVGLineElement, GraphLink>('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', (d) => Math.max(1.5, (d.value ?? 4) / 2))
      .attr('stroke-opacity', 0.65);

    const node = g
      .append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(nodes)
      .enter()
      .append('g');

    node
      .append('circle')
      .attr('r', 19)
      .attr('fill', (d) => GRAHA_NODE_COLORS[d.id] ?? '#f59e0b')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    node
      .append('title')
      .text((d) => (isEn ? d.nameEn : d.nameHi));

    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('class', 'text-[10px] font-bold fill-white pointer-events-none')
      .text((d) => (isEn ? d.nameEn.slice(0, 3) : d.nameHi.slice(0, 2)));

    simulation.on('tick', () => {
      nodes.forEach((n) => {
        n.x = Math.max(pad, Math.min(width - pad, n.x ?? width / 2));
        n.y = Math.max(pad, Math.min(height - pad, n.y ?? height / 2));
      });

      link
        .attr('x1', (d) => (typeof d.source === 'object' ? (d.source.x ?? 0) : 0))
        .attr('y1', (d) => (typeof d.source === 'object' ? (d.source.y ?? 0) : 0))
        .attr('x2', (d) => (typeof d.target === 'object' ? (d.target.x ?? 0) : 0))
        .attr('y2', (d) => (typeof d.target === 'object' ? (d.target.y ?? 0) : 0));

      node.attr('transform', (d) => `translate(${d.x ?? width / 2},${d.y ?? height / 2})`);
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
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'नवग्रहों के मध्य पारस्परिक दृष्टि संबंध व प्रभाव तीव्रता', 'Planetary aspect network showing inter-graha influence')}
        </p>
      </div>

      <div className="w-full overflow-hidden bg-slate-950 rounded-xl p-2 shadow-inner flex items-center justify-center">
        <svg
          ref={svgRef}
          className="w-full max-w-[500px] h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'नवग्रह दृष्टि नेटवर्क आरेख', 'Navagraha planetary aspect graph')}
        />
      </div>
    </div>
  );
};
