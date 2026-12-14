import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';

interface D3GrahGatiMotionMapProps {
  languageMode: AppLanguageMode;
}

export const D3GrahGatiMotionMap: React.FC<D3GrahGatiMotionMapProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { kundali, transitKundali } = useUserProfile();

  const conjunctionData = useMemo(() => {
    const planets = transitKundali?.planets?.length ? transitKundali.planets : kundali.planets;
    let minDiff = 360;
    let pair = { p1: planets[0], p2: planets[1], lon: planets[0]?.siderealLon ?? 0, diff: 360 };

    for (let i = 0; i < planets.length; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const diff = Math.abs(planets[i].siderealLon - planets[j].siderealLon);
        const arc = diff > 180 ? 360 - diff : diff;
        if (arc < minDiff) {
          minDiff = arc;
          pair = {
            p1: planets[i],
            p2: planets[j],
            lon: (planets[i].siderealLon + planets[j].siderealLon) / 2,
            diff: arc,
          };
        }
      }
    }
    return pair;
  }, [kundali, transitKundali]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 600;
    const height = 220;
    const margin = { top: 20, right: 30, bottom: 30, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([0, 360]).range([0, innerWidth]);

    // Ecliptic band background
    g.append('rect')
      .attr('x', 0)
      .attr('y', 40)
      .attr('width', innerWidth)
      .attr('height', 80)
      .attr('rx', 8)
      .attr('fill', '#f59e0b')
      .attr('opacity', 0.08);

    // Planet sine paths across zodiac degrees (0-360)
    const planets = [
      { name: 'Surya (Sun)', color: '#f59e0b', freq: 1, phase: 0 },
      { name: 'Chandra (Moon)', color: '#38bdf8', freq: 4, phase: 1.5 },
      { name: 'Shani (Saturn)', color: '#a855f7', freq: 0.3, phase: 2.2 },
    ];

    const lineGen = d3
      .line<number>()
      .x((d) => xScale(d))
      .y((d, i) => 80 + Math.sin(d * 0.03 + i * 0.2) * 25)
      .curve(d3.curveNatural);

    planets.forEach((p, idx) => {
      const degrees = d3.range(0, 360, 5);
      g.append('path')
        .datum(degrees)
        .attr('d', (d) => lineGen(d.map((deg) => (deg + idx * 45) % 360)))
        .attr('fill', 'none')
        .attr('stroke', p.color)
        .attr('stroke-width', 2.5)
        .attr('opacity', 0.85);
    });

    // Real Conjunction marker highlight based on actual planetary separation
    const conjLon = conjunctionData.lon % 360;
    const p1 = conjunctionData.p1;
    const p2 = conjunctionData.p2;
    const p1Name = isEn ? (p1 ? p1.key.charAt(0).toUpperCase() + p1.key.slice(1) : '') : p1?.nameHi;
    const p2Name = isEn ? (p2 ? p2.key.charAt(0).toUpperCase() + p2.key.slice(1) : '') : p2?.nameHi;
    const label = `${p1Name} + ${p2Name} (${conjunctionData.diff.toFixed(1)}° sep at ${Math.round(conjLon)}°)`;

    g.append('circle')
      .attr('cx', xScale(conjLon))
      .attr('cy', 80)
      .attr('r', 8)
      .attr('fill', '#ef4444')
      .attr('opacity', 0.9)
      .append('title')
      .text(label);

    g.append('text')
      .attr('x', xScale(conjLon))
      .attr('y', 60)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-[10px] font-bold fill-red-500 dark:fill-red-400')
      .text(`${p1Name} ☌ ${p2Name}`);

    // Axis
    const xAxis = d3.axisBottom(xScale).ticks(8);
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant');
  }, [conjunctionData, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'ग्रह गति एवं युति पथ मानचित्र (D3 Map)', 'Grah Gati & Conjunction Path Map (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'सूर्य, चन्द्र व शनि के गोचर पथ तथा आगामी युति बिंदु', 'Planetary trajectories and upcoming conjunction points')}
        </p>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'ग्रह गति एवं युति पथ मानचित्र', 'Planetary motion and conjunction path map')}
        />
      </div>
    </div>
  );
};
