import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3MahadashaCircularGaugeProps {
  planetName: string;
  completionPct: number;
  yearsRemaining: string;
  languageMode: AppLanguageMode;
}

export const D3MahadashaCircularGauge: React.FC<D3MahadashaCircularGaugeProps> = ({
  planetName,
  completionPct,
  yearsRemaining,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 160;
    const height = 160;
    const radius = Math.min(width, height) / 2 - 10;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    // Background track
    const arcBg = d3
      .arc<any>()
      .innerRadius(radius - 12)
      .outerRadius(radius)
      .startAngle(0)
      .endAngle(Math.PI * 2);

    g.append('path').attr('d', arcBg).attr('fill', '#e2e8f0').attr('opacity', 0.4);

    // Animated progress arc
    const endAngle = (completionPct / 100) * Math.PI * 2;
    const arcProg = d3
      .arc<any>()
      .innerRadius(radius - 12)
      .outerRadius(radius)
      .startAngle(0)
      .endAngle(endAngle)
      .cornerRadius(6);

    g.append('path').attr('d', arcProg).attr('fill', '#f59e0b');
  }, [completionPct]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="space-y-1 text-center sm:text-left">
        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
          {pickLang(languageMode, 'सक्रिय महादशा पूर्णता', 'Active Mahadasha Completion')}
        </span>
        <h3 className="font-headline font-bold text-lg text-light-on-surface dark:text-dark-on-surface">
          {planetName} {isEn ? 'Mahadasha' : 'महादशा'}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
          {isEn ? 'Remaining:' : 'शेष अवधि:'} {yearsRemaining}
        </p>
      </div>

      <div className="relative flex items-center justify-center shrink-0">
        <svg
          ref={svgRef}
          className="w-32 h-32"
          role="img"
          aria-label={isEn ? `${planetName} Mahadasha ${completionPct} percent complete` : `${planetName} महादशा ${completionPct} प्रतिशत पूर्ण`}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center font-mono tabular-nums pointer-events-none">
          <span className="text-lg font-extrabold text-amber-600 dark:text-amber-400">{completionPct}%</span>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Completed' : 'पूर्ण'}</span>
        </div>
      </div>
    </div>
  );
};
