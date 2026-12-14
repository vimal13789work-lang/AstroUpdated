import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3ZodiacRashiMandalaProps {
  planets: { key: string; nameHi: string; nameEn: string; rashiNameHi: string; house: number; degreeFormatted: string }[];
  languageMode: AppLanguageMode;
}

export const D3ZodiacRashiMandala: React.FC<D3ZodiacRashiMandalaProps> = ({ planets, languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedPlanet, setSelectedPlanet] = useState<typeof planets[0] | null>(null);

  const rashiList = [
    { id: 1, nameHi: 'मेष', nameEn: 'Mesha' },
    { id: 2, nameHi: 'वृषभ', nameEn: 'Vrishabha' },
    { id: 3, nameHi: 'मिथुन', nameEn: 'Mithuna' },
    { id: 4, nameHi: 'कर्क', nameEn: 'Karka' },
    { id: 5, nameHi: 'सिंह', nameEn: 'Simha' },
    { id: 6, nameHi: 'कन्या', nameEn: 'Kanya' },
    { id: 7, nameHi: 'तुला', nameEn: 'Tula' },
    { id: 8, nameHi: 'वृश्चिक', nameEn: 'Vrishchika' },
    { id: 9, nameHi: 'धनु', nameEn: 'Dhanu' },
    { id: 10, nameHi: 'मकर', nameEn: 'Makara' },
    { id: 11, nameHi: 'कुंभ', nameEn: 'Kumbha' },
    { id: 12, nameHi: 'मीन', nameEn: 'Meena' },
  ];

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 400;
    const height = 400;
    const radius = Math.min(width, height) / 2 - 20;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const arcGenerator = d3
      .arc<any>()
      .innerRadius(radius * 0.55)
      .outerRadius(radius * 0.85);

    const pieGenerator = d3
      .pie<any>()
      .value(() => 1)
      .sort(null);

    const arcs = g
      .selectAll('.rashi-arc')
      .data(pieGenerator(rashiList))
      .enter()
      .append('g')
      .attr('class', 'rashi-arc');

    arcs
      .append('path')
      .attr('d', arcGenerator)
      .attr('fill', (_, i) => (i % 2 === 0 ? '#f59e0b' : '#d97706'))
      .attr('fill-opacity', 0.2)
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', 1.5);

    // Rashi Labels
    const textArc = d3
      .arc<any>()
      .innerRadius(radius * 0.7)
      .outerRadius(radius * 0.7);

    arcs
      .append('text')
      .attr('transform', (d) => `translate(${textArc.centroid(d)})`)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
      .text((d) => (isEn ? d.data.nameEn : d.data.nameHi));

    // Planets Nodes
    const planetAngleStep = (Math.PI * 2) / Math.max(1, planets.length);
    planets.forEach((p, idx) => {
      const angle = planetAngleStep * idx - Math.PI / 2;
      const r = radius * 0.38;
      const x = r * Math.cos(angle);
      const y = r * Math.sin(angle);

      const pGroup = g.append('g').attr('transform', `translate(${x},${y})`).style('cursor', 'pointer');

      pGroup
        .append('circle')
        .attr('r', 16)
        .attr('fill', '#f59e0b')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2)
        .on('click', () => setSelectedPlanet(p));

      pGroup
        .append('text')
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-white')
        .text(p.nameHi.slice(0, 2))
        .on('click', () => setSelectedPlanet(p));
    });
  }, [planets, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'इंटरैक्टिव D3 राशि चक्र मण्डला', 'Interactive D3 Zodiac Rashi Mandala')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'किसी भी ग्रह पर क्लिक करके दशा व गोचर प्रभाव देखें', 'Tap any planet node to inspect its Dasha effects')}
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-6">
        <svg
          ref={svgRef}
          className="w-full max-w-[360px] h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'इंटरैक्टिव राशि चक्र मण्डला', 'Interactive Zodiac Rashi Mandala chart')}
        />

        {selectedPlanet && (
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/40 space-y-2 w-full md:w-auto md:min-w-[240px]">
            <div className="flex items-center justify-between">
              <span className="font-headline font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn ? selectedPlanet.nameEn : selectedPlanet.nameHi}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPlanet(null)}
                className="text-xs text-amber-700 dark:text-amber-300 hover:underline"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1 text-xs font-mono tabular-nums">
              <div>{isEn ? 'Rashi:' : 'राशि:'} <strong className="font-bold">{selectedPlanet.rashiNameHi}</strong></div>
              <div>{isEn ? 'House:' : 'भाव:'} <strong className="font-bold">{selectedPlanet.house}st House</strong></div>
              <div>{isEn ? 'Degree:' : 'अंश:'} <strong className="font-bold">{selectedPlanet.degreeFormatted}</strong></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
