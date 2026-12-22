import { PlainMeaning } from '../common/PlainMeaning';
import { computeNatalBehaviourProfile } from '../../lib/vedicBehaviour';
import React, { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface RashiPsychologyViewProps {
  languageMode: AppLanguageMode;
}

export const RashiPsychologyView: React.FC<RashiPsychologyViewProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const { kundali } = useUserProfile();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const nature = useMemo(() => computeNatalBehaviourProfile(kundali), [kundali]);
  const rashiName = kundali.lagnaRashiNameHi || 'मेष';

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 340;
    const height = 340;
    const radius = Math.min(width, height) / 2 - 40;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const traits = [
      { axis: isEn ? 'Emotional Depth' : 'भावनात्मक गहराई', value: 0.85 },
      { axis: isEn ? 'Intuition' : 'अन्तर्ज्ञान', value: 0.90 },
      { axis: isEn ? 'Resilience' : 'दृढ़ता व सहनशक्ति', value: 0.75 },
      { axis: isEn ? 'Creativity' : 'रचनात्मकता', value: 0.80 },
      { axis: isEn ? 'Leadership' : 'नेतृत्व क्षमता', value: 0.70 },
      { axis: isEn ? 'Empathy' : 'सहानुभूति', value: 0.88 },
    ];

    const levels = 4;
    const angleSlice = (Math.PI * 2) / traits.length;

    for (let level = 1; level <= levels; level++) {
      const r = (radius / levels) * level;
      const points: [number, number][] = [];
      for (let i = 0; i < traits.length; i++) {
        const angle = angleSlice * i - Math.PI / 2;
        points.push([r * Math.cos(angle), r * Math.sin(angle)]);
      }
      g.append('polygon')
        .attr('points', points.map((p) => p.join(',')).join(' '))
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-opacity', 0.4)
        .attr('stroke-width', 1);
    }

    traits.forEach((d, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const x2 = radius * Math.cos(angle);
      const y2 = radius * Math.sin(angle);
      g.append('line').attr('x1', 0).attr('y1', 0).attr('x2', x2).attr('y2', y2).attr('stroke', '#cbd5e1').attr('stroke-opacity', 0.5);

      const labelX = (radius + 24) * Math.cos(angle);
      const labelY = (radius + 24) * Math.sin(angle);
      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'central')
        .attr('class', 'text-[10px] font-bold fill-current text-light-on-surface dark:text-dark-on-surface')
        .text(d.axis);
    });

    const radarLine = d3
      .lineRadial<{ axis: string; value: number }>()
      .radius((d) => d.value * radius)
      .angle((_, i) => i * angleSlice)
      .curve(d3.curveLinearClosed);

    g.append('path')
      .datum(traits)
      .attr('d', radarLine)
      .attr('fill', '#a855f7')
      .attr('fill-opacity', 0.3)
      .attr('stroke', '#9333ea')
      .attr('stroke-width', 2);
  }, [isEn]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
        <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
          {pickLang(languageMode, 'चन्द्र राशि एवं मानसिक स्वभाव विज्ञान', 'Chandra Rashi Psychological Archetype')}
        </span>
        <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, `${rashiName} राशि मनोविज्ञान विश्लेषण`, `${rashiName} Rashi Psychology Profile`)}
        </h1>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/[0.06] via-light-surface-container-lowest dark:via-dark-surface-container-low to-indigo-500/[0.04] p-6 flex flex-col items-center justify-center shadow-sm">
          <svg
            ref={svgRef}
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label={pickLang(languageMode, `${rashiName} राशि मनोविज्ञान राडार`, `${rashiName} Rashi psychological traits radar chart`)}
          />
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="p-5 rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-sm space-y-3">
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'व्यवहारगत विशेषताएं व मानसिक प्रवृत्ति', 'Behavioral Traits & Inner Archetype')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? `Moon in ${rashiName} indicates strong intuitive intelligence, empathetic resonance with surroundings, and high sensitivity to emotional environments. The personality balances profound reflective introspection with decisive leadership energy.`
                : `${rashiName} राशि में चन्द्रमा का होना तीव्र अन्तर्ज्ञान, गहरी संवेदनशीलता और आसपास के वातावरण से भावनात्मक जुड़ाव को दर्शाता है। यह व्यक्तित्व विचारशीलता और दृढ़ निर्णय क्षमता का अनूठा संगम है।`}
            </p>
            <PlainMeaning reading={nature.plain} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 block uppercase">
                {isEn ? 'Core Strengths' : 'प्रमुख शक्तियां'}
              </span>
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface mt-1 block">
                {isEn ? 'High Empathy, Strategic Vision' : 'उच्च सहानुभूति, दूरदर्शिता'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 block uppercase">
                {isEn ? 'Growth Focus' : 'सुधार के बिंदु'}
              </span>
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface mt-1 block">
                {isEn ? 'Emotional Detachment, Patience' : 'अतिसंवेदनशीलता नियंत्रण, धैर्य'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
