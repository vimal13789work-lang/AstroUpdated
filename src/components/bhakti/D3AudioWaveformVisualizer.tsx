import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';

interface D3AudioWaveformVisualizerProps {
  isPlaying: boolean;
  languageMode: AppLanguageMode;
}

export const D3AudioWaveformVisualizer: React.FC<D3AudioWaveformVisualizerProps> = ({
  isPlaying,
  languageMode,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { reducedMotion } = useAppSettings();

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 500;
    const height = 120;
    const barCount = 32;
    const barWidth = width / barCount - 3;

    const g = svg.attr('viewBox', `0 0 ${width} ${height}`).append('g');

    const bars = g
      .selectAll('rect')
      .data(d3.range(barCount))
      .enter()
      .append('rect')
      .attr('x', (d) => d * (barWidth + 3))
      .attr('y', height / 2 - 2)
      .attr('width', barWidth)
      .attr('height', 4)
      .attr('rx', 3)
      .attr('fill', (d) => {
        const ratio = d / (barCount - 1);
        return d3.interpolateRgb('#f97316', '#facc15')(ratio);
      });

    let timer: d3.Timer | null = null;
    if (isPlaying && !reducedMotion) {
      timer = d3.timer((elapsed) => {
        const t = elapsed * 0.004;
        bars.each(function (d) {
          const centerWeight = 1 - Math.abs((d / (barCount - 1)) * 2 - 1) * 0.55;
          const wave =
            Math.sin(t + d * 0.45) * 0.45 +
            Math.cos(t * 1.35 - d * 0.25) * 0.35 +
            0.5;
          const barHeight = Math.max(8, Math.min(92, wave * 76 * centerWeight));
          d3.select(this)
            .attr('height', barHeight)
            .attr('y', (height - barHeight) / 2);
        });
      });
    } else if (isPlaying && reducedMotion) {
      bars.each(function (d) {
        const centerWeight = 1 - Math.abs((d / (barCount - 1)) * 2 - 1) * 0.55;
        const barHeight = Math.max(12, 48 * centerWeight);
        d3.select(this)
          .attr('height', barHeight)
          .attr('y', (height - barHeight) / 2);
      });
    } else {
      bars.attr('height', 4).attr('y', height / 2 - 2);
    }

    return () => {
      if (timer) timer.stop();
    };
  }, [isPlaying, reducedMotion]);

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] via-light-surface-container-lowest to-orange-500/[0.04] dark:from-amber-950/35 dark:via-dark-surface-container-low dark:to-orange-950/25 p-4 sm:p-5 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'मंत्र ऑडियो वेवफॉर्म स्पेक्ट्रम (D3 Visualizer)', 'Mantra Audio Waveform Spectrum (D3)')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'साधना के दौरान मंत्र जाप व ध्वनि तरंगों का जीवंत प्रदर्शन', 'Real-time meditative audio frequency visualization')}
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-mono tabular-nums font-bold shrink-0 ${isPlaying ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
          {isPlaying
            ? pickLang(languageMode, 'चालू है', 'Playing')
            : pickLang(languageMode, 'विराम', 'Paused')}
        </span>
      </div>

      <div className="w-full overflow-x-auto bg-slate-950 rounded-xl p-3 shadow-inner overscroll-x-contain">
        <svg ref={svgRef} className="w-full h-auto" role="img" aria-label={pickLang(languageMode, 'मंत्र ध्वनि तरंग प्रदर्शन', 'Mantra audio waveform')} />
      </div>
    </div>
  );
};
