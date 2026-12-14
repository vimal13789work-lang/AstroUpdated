import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3RashiCompatibilityMatrixProps {
  languageMode: AppLanguageMode;
}

const RASHIS_SHORT = ['Mesha', 'Vrish', 'Mith', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishch', 'Dhanu', 'Makara', 'Kumbh', 'Meena'];

export const D3RashiCompatibilityMatrix: React.FC<D3RashiCompatibilityMatrixProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 400;
    const margin = { top: 40, right: 20, bottom: 40, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Authentic Vedic Rashi-to-Rashi compatibility: Rashi Lord Maitri + Bhakoot + Tatva
    const RASHI_LORDS = [
      'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
      'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter',
    ];

    const GRAHA_FRIENDS: Record<string, { friends: string[]; neutrals: string[]; enemies: string[] }> = {
      sun: { friends: ['moon', 'mars', 'jupiter'], neutrals: ['mercury'], enemies: ['venus', 'saturn'] },
      moon: { friends: ['sun', 'mercury'], neutrals: ['mars', 'jupiter', 'venus', 'saturn'], enemies: [] },
      mars: { friends: ['sun', 'moon', 'jupiter'], neutrals: ['venus', 'saturn'], enemies: ['mercury'] },
      mercury: { friends: ['sun', 'venus'], neutrals: ['mars', 'jupiter', 'saturn'], enemies: ['moon'] },
      jupiter: { friends: ['sun', 'moon', 'mars'], neutrals: ['saturn'], enemies: ['mercury', 'venus'] },
      venus: { friends: ['mercury', 'saturn'], neutrals: ['mars', 'jupiter'], enemies: ['sun', 'moon'] },
      saturn: { friends: ['mercury', 'venus'], neutrals: ['jupiter'], enemies: ['sun', 'moon', 'mars'] },
    };

    const getMaitriScore = (l1: string, l2: string) => {
      if (l1 === l2) return 32;
      const f1 = GRAHA_FRIENDS[l1];
      const f2 = GRAHA_FRIENDS[l2];
      const rel1 = f1?.friends.includes(l2) ? 1 : f1?.enemies.includes(l2) ? -1 : 0;
      const rel2 = f2?.friends.includes(l1) ? 1 : f2?.enemies.includes(l1) ? -1 : 0;
      const sum = rel1 + rel2;
      if (sum === 2) return 30; // Mutual friends
      if (sum === 1) return 24; // One-way friend
      if (sum === 0) return 18; // Neutral
      if (sum === -1) return 10;
      return 4; // Mutual enemies
    };

    const dataset: { r1: number; r2: number; score: number }[] = [];
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 12; j++) {
        const lord1 = RASHI_LORDS[i];
        const lord2 = RASHI_LORDS[j];
        const maitri = getMaitriScore(lord1, lord2);

        // Bhakoot mutual house disposition from Rashi i to Rashi j
        const houseDist = ((j - i + 12) % 12) + 1; // 1..12
        let bhakoot = 20;
        if (houseDist === 1) bhakoot = 28;
        else if (houseDist === 5 || houseDist === 9) bhakoot = 34; // Trikona (Navapanchama)
        else if (houseDist === 3 || houseDist === 11) bhakoot = 30; // Labha / Upachaya
        else if (houseDist === 4 || houseDist === 10) bhakoot = 24; // Kendra
        else if (houseDist === 7) bhakoot = 26; // Saptama
        else if (houseDist === 6 || houseDist === 8) bhakoot = 6; // Shadashtaka Dosha
        else if (houseDist === 2 || houseDist === 12) bhakoot = 10; // Dvidvadasha

        // Tatva (Element) Harmony
        const elem1 = i % 4; // 0=Fire, 1=Earth, 2=Air, 3=Water
        const elem2 = j % 4;
        let tatva = 16;
        if (elem1 === elem2) tatva = 24; // Same element
        else if ((elem1 === 0 && elem2 === 2) || (elem1 === 2 && elem2 === 0)) tatva = 20; // Fire & Air
        else if ((elem1 === 1 && elem2 === 3) || (elem1 === 3 && elem2 === 1)) tatva = 20; // Earth & Water
        else if ((elem1 === 0 && elem2 === 3) || (elem1 === 3 && elem2 === 0)) tatva = 6; // Fire & Water clash

        const totalScore = Math.max(38, Math.min(98, Math.round(maitri * 0.38 + bhakoot * 0.38 + tatva * 0.24 + 10)));
        dataset.push({ r1: i, r2: j, score: totalScore });
      }
    }

    const xScale = d3.scaleBand().domain(RASHIS_SHORT).range([0, innerWidth]).padding(0.08);
    const yScale = d3.scaleBand().domain(RASHIS_SHORT).range([0, innerHeight]).padding(0.08);

    const colorScale = d3.scaleSequential().interpolator(d3.interpolateYlGn).domain([40, 100]);

    g.selectAll('rect')
      .data(dataset)
      .enter()
      .append('rect')
      .attr('x', (d) => xScale(RASHIS_SHORT[d.r2])!)
      .attr('y', (d) => yScale(RASHIS_SHORT[d.r1])!)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 4)
      .attr('fill', (d) => colorScale(d.score))
      .attr('opacity', 0.85)
      .append('title')
      .text((d) => `${RASHIS_SHORT[d.r1]} & ${RASHIS_SHORT[d.r2]}: ${d.score}% Match`);

    // X Axis
    g.append('g')
      .attr('transform', `translate(0, ${innerHeight})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-mono tabular-nums fill-current text-light-on-surface-variant dark:text-dark-on-surface-variant')
      .attr('transform', 'rotate(-30)')
      .style('text-anchor', 'end');

    // Y Axis
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(0))
      .selectAll('text')
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface');

    g.selectAll('.domain').remove();
  }, [isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'राशि अनुकूलता मैट्रिक्स (D3 Matrix)', 'Rashi Compatibility Matrix (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'विभिन्न राशियों के मध्य प्राकृतिक सामंजस्य व मैत्री स्कोर', 'Cross-referencing natural affinity scores across zodiac signs')}
        </p>
      </div>

      <div className="w-full overflow-x-auto overscroll-x-contain">
        <svg
          ref={svgRef}
          className="w-full h-auto min-w-[360px] sm:min-w-0"
          role="img"
          aria-label={pickLang(languageMode, 'राशि अनुकूलता मैट्रिक्स ग्राफ', 'Rashi compatibility matrix heatmap')}
        />
      </div>
    </div>
  );
};
