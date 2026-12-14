import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3DashaCircularRingProps {
  mahadashaName: string;
  antardashaName: string;
  mahaPct: number;
  antarPct: number;
  languageMode: AppLanguageMode;
}

export const D3DashaCircularRing: React.FC<D3DashaCircularRingProps> = ({
  mahadashaName,
  antardashaName,
  mahaPct,
  antarPct,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 200;
    const height = 200;
    const radius = Math.min(width, height) / 2 - 10;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    // Outer ring: Mahadasha
    const outerBg = d3.arc<any>().innerRadius(radius - 12).outerRadius(radius).startAngle(0).endAngle(Math.PI * 2);
    g.append('path').attr('d', outerBg).attr('fill', '#e2e8f0').attr('opacity', 0.3);

    const outerProg = d3
      .arc<any>()
      .innerRadius(radius - 12)
      .outerRadius(radius)
      .startAngle(0)
      .endAngle((mahaPct / 100) * Math.PI * 2)
      .cornerRadius(6);
    g.append('path').attr('d', outerProg).attr('fill', '#f59e0b');

    // Inner ring: Antardasha
    const innerRadius = radius - 18;
    const innerBg = d3.arc<any>().innerRadius(innerRadius - 12).outerRadius(innerRadius).startAngle(0).endAngle(Math.PI * 2);
    g.append('path').attr('d', innerBg).attr('fill', '#e2e8f0').attr('opacity', 0.3);

    const innerProg = d3
      .arc<any>()
      .innerRadius(innerRadius - 12)
      .outerRadius(innerRadius)
      .startAngle(0)
      .endAngle((antarPct / 100) * Math.PI * 2)
      .cornerRadius(6);
    g.append('path').attr('d', innerProg).attr('fill', '#38bdf8');
  }, [mahaPct, antarPct]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="space-y-2 text-center sm:text-left">
        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
          {pickLang(languageMode, 'दशा प्रगति चक्र', 'Dasha Completion Circular Ring')}
        </span>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-xs bg-amber-500 shrink-0" />
            <span className="font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Mahadasha' : 'महादशा'}: {mahadashaName} ({mahaPct}%)
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-xs bg-sky-400 shrink-0" />
            <span className="font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Antardasha' : 'अंतर्दशा'}: {antardashaName} ({antarPct}%)
            </span>
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-center shrink-0">
        <svg
          ref={svgRef}
          className="w-40 h-40"
          role="img"
          aria-label={isEn ? `Active Dasha ring: ${mahadashaName} ${mahaPct} percent` : `सक्रिय दशा चक्र: ${mahadashaName} ${mahaPct} प्रतिशत`}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center font-mono tabular-nums pointer-events-none">
          <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">{mahaPct}%</span>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Active Dasha' : 'सक्रिय दशा'}</span>
        </div>
      </div>
    </div>
  );
};
