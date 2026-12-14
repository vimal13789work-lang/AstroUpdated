import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { AshtakootaMilanReport, calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { INDIAN_CITIES } from '../../data/indianCities';

interface D3AshtakootaRadarBreakdownProps {
  languageMode: AppLanguageMode;
  milanReport?: AshtakootaMilanReport;
}

export const D3AshtakootaRadarBreakdown: React.FC<D3AshtakootaRadarBreakdownProps> = ({
  languageMode,
  milanReport: passedReport,
}) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { profile, birthCity, savedProfiles } = useUserProfile();

  const criteria = useMemo(() => {
    let report = passedReport;
    if (!report) {
      const partner = savedProfiles[1];
      const partnerCity = partner
        ? INDIAN_CITIES.find((c) => c.id === partner.cityId) ?? birthCity
        : birthCity;

      report = calculateAshtakootaMilan(
        {
          name: profile.name,
          birthDateStr: profile.birthDateStr,
          birthTimeStr: profile.birthTimeStr,
          city: birthCity,
        },
        {
          name: partner ? partner.name : isEn ? 'Partner' : 'साथी',
          birthDateStr: partner ? partner.birthDateStr : '1996-07-20',
          birthTimeStr: partner ? partner.birthTimeStr : '09:15',
          city: partnerCity,
        }
      );
    }

    return report.kootas.map((item) => ({
      axis: `${isEn ? item.id.toUpperCase() : item.nameHi} (${item.obtained}/${item.maxPoints})`,
      normalizedScore: item.maxPoints > 0 ? item.obtained / item.maxPoints : 0,
      obtained: item.obtained,
      max: item.maxPoints,
    }));
  }, [passedReport, profile, birthCity, savedProfiles, isEn]);

  useEffect(() => {
    if (!svgRef.current || !criteria.length) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 360;
    const height = 360;
    const radius = Math.min(width, height) / 2 - 40;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    const angleSlice = (Math.PI * 2) / criteria.length;

    criteria.forEach((d, i) => {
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
      .lineRadial<typeof criteria[0]>()
      .radius((d) => Math.max(0.08, d.normalizedScore) * radius)
      .angle((_, i) => i * angleSlice)
      .curve(d3.curveLinearClosed);

    g.append('path')
      .datum(criteria)
      .attr('d', radarLine)
      .attr('fill', '#10b981')
      .attr('fill-opacity', 0.3)
      .attr('stroke', '#059669')
      .attr('stroke-width', 2);
  }, [criteria, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'अष्टकूट ३६-गुण राडार ब्रेकडाउन (D3 Radar)', 'Ashtakoota 36-Point Radial Breakdown (D3)')}
        </h3>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(languageMode, 'विवाह मिलान के आठ घटकों का आनुपातिक संतुलन ग्राफ', 'Proportional radar balance across the 8 matchmaking criteria')}
        </p>
      </div>

      <div className="flex items-center justify-center">
        <svg
          ref={svgRef}
          className="w-full max-w-[360px] h-auto"
          role="img"
          aria-label={pickLang(languageMode, 'अष्टकूट ३६-गुण राडार ग्राफ', 'Ashtakoota 36-point compatibility radar chart')}
        />
      </div>
    </div>
  );
};
