import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3NakshatraPhaseMapProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

interface NakshatraMeta {
  index: number;
  nameHi: string;
  nameEn: string;
  lordHi: string;
  lordEn: string;
  symbolHi: string;
  symbolEn: string;
}

const NAKSHATRA_FULL_LIST: NakshatraMeta[] = [
  { index: 0, nameHi: 'अश्विनी', nameEn: 'Ashwini', lordHi: 'केतु', lordEn: 'Ketu', symbolHi: 'घोड़े का मुख', symbolEn: 'Horse Head' },
  { index: 1, nameHi: 'भरणी', nameEn: 'Bharani', lordHi: 'शुक्र', lordEn: 'Venus', symbolHi: 'योनि / गर्भ', symbolEn: 'Yoni / Womb' },
  { index: 2, nameHi: 'कृत्तिका', nameEn: 'Krittika', lordHi: 'सूर्य', lordEn: 'Sun', symbolHi: 'छुरी / अग्नि', symbolEn: 'Razor / Fire' },
  { index: 3, nameHi: 'रोहिणी', nameEn: 'Rohini', lordHi: 'चन्द्र', lordEn: 'Moon', symbolHi: 'गाड़ी / रथ', symbolEn: 'Cart / Chariot' },
  { index: 4, nameHi: 'मृगशिरा', nameEn: 'Mrigashira', lordHi: 'मंगल', lordEn: 'Mars', symbolHi: 'हिरण का सिर', symbolEn: 'Deer Head' },
  { index: 5, nameHi: 'आर्द्रा', nameEn: 'Ardra', lordHi: 'राहु', lordEn: 'Rahu', symbolHi: 'आँसू / हीरा', symbolEn: 'Teardrop / Diamond' },
  { index: 6, nameHi: 'पुनर्वसु', nameEn: 'Punarvasu', lordHi: 'बृहस्पति', lordEn: 'Jupiter', symbolHi: 'धनुष / तरकस', symbolEn: 'Bow & Quiver' },
  { index: 7, nameHi: 'पुष्य', nameEn: 'Pushya', lordHi: 'शनि', lordEn: 'Saturn', symbolHi: 'गाय का थन / कमल', symbolEn: 'Cow Udder / Lotus' },
  { index: 8, nameHi: 'आश्लेषा', nameEn: 'Ashlesha', lordHi: 'बुध', lordEn: 'Mercury', symbolHi: 'कुंडलित सर्प', symbolEn: 'Coiled Serpent' },
  { index: 9, nameHi: 'मघा', nameEn: 'Magha', lordHi: 'केतु', lordEn: 'Ketu', symbolHi: 'शाही सिंहासन', symbolEn: 'Royal Throne' },
  { index: 10, nameHi: 'पूर्वा फाल्गुनी', nameEn: 'Purva Phalguni', lordHi: 'शुक्र', lordEn: 'Venus', symbolHi: 'पलंग का अगला भाग', symbolEn: 'Front Hammock' },
  { index: 11, nameHi: 'उत्तरा फाल्गुनी', nameEn: 'Uttara Phalguni', lordHi: 'सूर्य', lordEn: 'Sun', symbolHi: 'पलंग का पिछला भाग', symbolEn: 'Back Hammock' },
  { index: 12, nameHi: 'हस्त', nameEn: 'Hasta', lordHi: 'चन्द्र', lordEn: 'Moon', symbolHi: 'हाथ / हथेली', symbolEn: 'Hand / Palm' },
  { index: 13, nameHi: 'चित्रा', nameEn: 'Chitra', lordHi: 'मंगल', lordEn: 'Mars', symbolHi: 'चमकता मोती / रत्न', symbolEn: 'Bright Jewel' },
  { index: 14, nameHi: 'स्वाति', nameEn: 'Swati', lordHi: 'राहु', lordEn: 'Rahu', symbolHi: 'हवा में हिलता अंकुर', symbolEn: 'Shoot in Wind' },
  { index: 15, nameHi: 'विशाखा', nameEn: 'Vishakha', lordHi: 'बृहस्पति', lordEn: 'Jupiter', symbolHi: 'तोरण द्वार', symbolEn: 'Triumphal Arch' },
  { index: 16, nameHi: 'अनुराधा', nameEn: 'Anuradha', lordHi: 'शनि', lordEn: 'Saturn', symbolHi: 'विजय स्तंभ / कमल', symbolEn: 'Lotus / Gateway' },
  { index: 17, nameHi: 'ज्येष्ठा', nameEn: 'Jyeshtha', lordHi: 'बुध', lordEn: 'Mercury', symbolHi: 'कुंडल / छाता', symbolEn: 'Earring / Umbrella' },
  { index: 18, nameHi: 'मूल', nameEn: 'Mula', lordHi: 'केतु', lordEn: 'Ketu', symbolHi: 'जड़ें / गुच्छा', symbolEn: 'Root Bundle' },
  { index: 19, nameHi: 'पूर्वाषाढ़ा', nameEn: 'Purva Ashadha', lordHi: 'शुक्र', lordEn: 'Venus', symbolHi: 'पंख / सूप', symbolEn: 'Fan / Winnowing Basket' },
  { index: 20, nameHi: 'उत्तराषाढ़ा', nameEn: 'Uttara Ashadha', lordHi: 'सूर्य', lordEn: 'Sun', symbolHi: 'हाथी का दात', symbolEn: 'Elephant Tusk' },
  { index: 21, nameHi: 'श्रवण', nameEn: 'Shravana', lordHi: 'चन्द्र', lordEn: 'Moon', symbolHi: 'कान / तीन पद', symbolEn: 'Ear / Three Footprints' },
  { index: 22, nameHi: 'धनिष्ठा', nameEn: 'Dhanishta', lordHi: 'मंगल', lordEn: 'Mars', symbolHi: 'मृदंग / ड्रम', symbolEn: 'Drum / Flute' },
  { index: 23, nameHi: 'शतभिषा', nameEn: 'Shatabhisha', lordHi: 'राहु', lordEn: 'Rahu', symbolHi: 'सौ तारे / वृत्त', symbolEn: 'Hundred Stars' },
  { index: 24, nameHi: 'पूर्व भाद्रपद', nameEn: 'Purva Bhadrapada', lordHi: 'बृहस्पति', lordEn: 'Jupiter', symbolHi: 'चारपाई के दो मुख', symbolEn: 'Front of Cot' },
  { index: 25, nameHi: 'उत्तर भाद्रपद', nameEn: 'Uttar Bhadrapada', lordHi: 'शनि', lordEn: 'Saturn', symbolHi: 'चारपाई के पिछले मुख', symbolEn: 'Back of Cot' },
  { index: 26, nameHi: 'रेवती', nameEn: 'Revati', lordHi: 'बुध', lordEn: 'Mercury', symbolHi: 'मछली / जोड़ी', symbolEn: 'Fish / Drum' },
];

export const D3NakshatraPhaseMap: React.FC<D3NakshatraPhaseMapProps> = ({ panchang, languageMode }) => {
  const isEn = languageMode === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedNakIndex, setSelectedNakIndex] = useState<number>(0);

  const activeNakshatraName = panchang.limbs[2]?.nameHi || 'अश्विनी';
  
  // Find index of current active nakshatra from panchang
  const currentNakIdx = useMemo(() => {
    const found = NAKSHATRA_FULL_LIST.findIndex((n) => activeNakshatraName.includes(n.nameHi) || n.nameHi.includes(activeNakshatraName));
    return found >= 0 ? found : 0;
  }, [activeNakshatraName]);

  useEffect(() => {
    setSelectedNakIndex(currentNakIdx);
  }, [currentNakIdx]);

  const selectedNak = NAKSHATRA_FULL_LIST[selectedNakIndex] || NAKSHATRA_FULL_LIST[0];

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 440;
    const height = 440;
    const radius = Math.min(width, height) / 2 - 25;
    const center = { x: width / 2, y: height / 2 };

    const g = svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    // Add animated radial gradient definition for the active moon nakshatra
    const defs = svg.append('defs');
    const radialGrad = defs
      .append('radialGradient')
      .attr('id', 'moon-nak-glow')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '50%');

    radialGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.9);
    radialGrad.append('stop').attr('offset', '70%').attr('stop-color', '#0d9488').attr('stop-opacity', 0.5);
    radialGrad.append('stop').attr('offset', '100%').attr('stop-color', '#042f2e').attr('stop-opacity', 0.1);

    const arcGenerator = d3
      .arc<any>()
      .innerRadius(radius * 0.52)
      .outerRadius(radius * 0.85);

    const pieGenerator = d3
      .pie<NakshatraMeta>()
      .value(() => 1)
      .sort(null);

    const arcs = g
      .selectAll('.nak-arc')
      .data(pieGenerator(NAKSHATRA_FULL_LIST))
      .enter()
      .append('g')
      .attr('class', 'nak-arc')
      .style('cursor', 'pointer')
      .on('click', (_, d) => setSelectedNakIndex(d.data.index));

    // Append path segments
    arcs
      .append('path')
      .attr('d', arcGenerator)
      .attr('fill', (d) => (d.data.index === currentNakIdx ? 'url(#moon-nak-glow)' : d.data.index === selectedNakIndex ? '#0d9488' : '#e2e8f0'))
      .attr('fill-opacity', (d) => (d.data.index === currentNakIdx ? 0.95 : d.data.index === selectedNakIndex ? 0.5 : 0.2))
      .attr('stroke', (d) => (d.data.index === currentNakIdx ? '#34d399' : '#94a3b8'))
      .attr('stroke-width', (d) => (d.data.index === currentNakIdx ? 2.5 : 1));

    // Nakshatra Index Labels on outer perimeter
    const outerArc = d3
      .arc<any>()
      .innerRadius(radius * 0.92)
      .outerRadius(radius * 0.92);

    arcs
      .append('text')
      .attr('transform', (d) => `translate(${outerArc.centroid(d)})`)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('class', 'text-[10px] font-mono tabular-nums font-bold fill-light-on-surface-variant dark:fill-dark-on-surface-variant')
      .text((d) => (d.data.index === currentNakIdx ? '🌙' : d.data.index + 1));

    // Center Moon Orb representing the active transit
    const centerG = g.append('g').attr('class', 'center-moon');

    centerG
      .append('circle')
      .attr('r', radius * 0.44)
      .attr('fill', 'url(#moon-nak-glow)')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 2);

    centerG
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-8px')
      .attr('class', 'text-xs font-headline font-bold fill-light-on-surface dark:fill-dark-on-surface')
      .text(isEn ? 'Moon Nakshatra' : 'चन्द्र नक्षत्र गोचर');

    centerG
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '14px')
      .attr('class', 'text-sm font-headline font-extrabold fill-emerald-600 dark:fill-emerald-400')
      .text(activeNakshatraName);

  }, [currentNakIdx, selectedNakIndex, isEn, activeNakshatraName]);

  return (
    <section className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 lg:p-6 shadow-sm space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {pickLang(languageMode, '27 नक्षत्र मण्डल · चन्द्र कला गोचर', '27 Nakshatra Mandala · Moon Phase Map')}
          </div>
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'नक्षत्र फेज-मैप व चन्द्र स्थिति', 'Nakshatra Phase-Map & Moon Position')}
          </h2>
        </div>
        <div className="text-xs font-mono tabular-nums px-3 py-1.5 rounded-lg bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 self-start sm:self-auto">
          {pickLang(languageMode, 'सक्रिय चन्द्र नक्षत्र:', 'Active Moon Nakshatra:')} <strong className="font-bold">{activeNakshatraName}</strong>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 flex justify-center">
          <svg
            ref={svgRef}
            className="w-full max-w-[420px] h-auto"
            role="img"
            aria-label={pickLang(languageMode, `२७ नक्षत्र मण्डल — सक्रिय नक्षत्र ${activeNakshatraName}`, `27 Nakshatra phase mandala showing active Moon Nakshatra ${activeNakshatraName}`)}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="p-5 rounded-xl border border-emerald-500/30 bg-white/80 dark:bg-dark-surface-container space-y-3 shadow-sm">
            <div className="flex items-center justify-between border-b border-emerald-500/25 pb-2">
              <div>
                <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {pickLang(languageMode, `नक्षत्र #${selectedNak.index + 1}`, `Nakshatra #${selectedNak.index + 1}`)}
                </span>
                <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? selectedNak.nameEn : selectedNak.nameHi} ({selectedNak.nameHi})
                </h3>
              </div>
              {selectedNak.index === currentNakIdx && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                  {pickLang(languageMode, 'वर्तमान चन्द्र', 'Current Moon')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="p-2.5 rounded-lg bg-emerald-500/5 dark:bg-emerald-950/30">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[10px]">
                  {pickLang(languageMode, 'स्वामी ग्रह', 'Ruling Lord')}
                </span>
                <strong className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? selectedNak.lordEn : selectedNak.lordHi}
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-500/5 dark:bg-emerald-950/30">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[10px]">
                  {pickLang(languageMode, 'प्रतीक', 'Symbol')}
                </span>
                <strong className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? selectedNak.symbolEn : selectedNak.symbolHi}
                </strong>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                `चन्द्रमा इस नक्षत्र क्षेत्र में गोचर करते हुए जातक के मन, चेतना व मानसिक स्पंदन को ${selectedNak.lordHi} ग्रह के ऊर्जा स्वरूप में ढालते हैं।`,
                `As the Moon transits ${selectedNak.nameEn}, emotional energy and mental tide are attuned to the cosmic frequency of ${selectedNak.lordEn}.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'शीघ्र चयन:', 'Quick Select:')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedNakIndex(currentNakIdx)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
            >
              {pickLang(languageMode, 'वर्तमान चन्द्र नक्षत्र पर लौटें', 'Jump to Current Moon')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
