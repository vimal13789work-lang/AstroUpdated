import React from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { PLANET_NAME_EN, RASHI_SHORT_EN } from './KundaliChartVisuals';
import { RASHI_NAMES_HI, type PlanetKey } from '../../lib/vedicKundali';

interface LiveOrreryTransitViewProps {
  panchang: PanchangData;
  selectedDate: Date;
}

const PLANET_ICON_MAP: Record<PlanetKey, string> = {
  sun: 'wb_sunny',
  moon: 'nightlight',
  mars: 'local_fire_department',
  mercury: 'psychology',
  jupiter: 'auto_awesome',
  venus: 'diamond',
  saturn: 'hourglass_top',
  rahu: 'eclipse',
  ketu: 'blur_on',
};

const PLANET_COLOR_MAP: Record<PlanetKey, string> = {
  sun: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
  moon: 'text-slate-400 bg-slate-500/10 border-slate-400/30',
  mars: 'text-red-500 bg-red-500/10 border-red-500/30',
  mercury: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
  jupiter: 'text-yellow-600 bg-yellow-500/10 border-yellow-500/30',
  venus: 'text-pink-500 bg-pink-500/10 border-pink-500/30',
  saturn: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/30',
  rahu: 'text-purple-500 bg-purple-500/10 border-purple-500/30',
  ketu: 'text-orange-500 bg-orange-500/10 border-orange-500/30',
};

export const LiveOrreryTransitView: React.FC<LiveOrreryTransitViewProps> = ({
  panchang,
  selectedDate,
}) => {
  const { languageMode } = useAppSettings();
  const { transitKundali } = useUserProfile();
  const isEn = languageMode === 'en';

  const formattedDateStr = selectedDate.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Live Celestial Orrery & Planetary Gochar' : 'लाइव ग्रह गोचर और आकाशीय चक्र'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Planetary Transit & Zodiac Orrery' : 'सभी ९ ग्रहों की वर्तमान स्थिति एवं गोचर चक्र'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {formattedDateStr} · {panchang.city.nameHi} ({panchang.city.stateHi})
          </p>
        </div>
      </section>

      {/* Onboarding Info Card */}
      <div className="p-4 rounded-xl border border-light-primary/30 dark:border-dark-primary/30 bg-light-primary/5 dark:bg-dark-primary/10 flex items-start gap-3">
        <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5">
          info
        </span>
        <div className="flex flex-col gap-1 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface">
          <strong className="font-semibold">
            {isEn ? 'How to use this Transit Orrery:' : 'गोचर चक्र उपयोग मार्गदर्शिका:'}
          </strong>
          <span>
            {isEn
              ? 'This interactive zodiac map displays real-time planetary longitudes, retrograde (R) statuses, and nakshatras. Use it to understand current cosmic influences on your chart.'
              : 'यह आकाशीय मानचित्र सभी 9 ग्रहों की वर्तमान राशि, अंश और वक्री (Retrograde) स्थिति को दर्शाता है। इससे आप जान सकते हैं कि वर्तमान ग्रह गोचर आपके जीवन को कैसे प्रभावित कर रहा है।'}
          </span>
        </div>
      </div>

      {/* Visual Celestial Orrery Graphic Card */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-xl flex flex-col items-center gap-gutter-lg shadow-sm">
        <div className="text-center">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Zodiac Celestial Orrery (360°)' : 'राशिचक्र आकाशीय मानचित्र'}
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Showing real-time degrees, nakshatras, and retrograde movements across 12 signs'
              : 'सभी १२ राशियों में ग्रहों के वर्तमान अंश, नक्षत्र और वक्री चाल का विजुअल नक्शा'}
          </p>
        </div>

        {/* Circular Orrery SVG Container */}
        <div className="relative w-full max-w-md aspect-square flex items-center justify-center p-4">
          <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-md" aria-label="Celestial Orrery">
            {/* Outer Zodiac Circle */}
            <circle cx="200" cy="200" r="185" className="stroke-light-outline/40 dark:stroke-dark-outline/40 fill-none stroke-[2]" />
            <circle cx="200" cy="200" r="135" className="stroke-light-outline/30 dark:stroke-dark-outline/30 fill-none stroke-[1.5] stroke-dasharray-[4,4]" />
            <circle cx="200" cy="200" r="85" className="stroke-light-outline/25 dark:stroke-dark-outline/25 fill-none stroke-[1]" />
            <circle cx="200" cy="200" r="25" className="stroke-light-primary/40 dark:stroke-dark-primary/40 fill-light-surface-container-high dark:fill-dark-surface-container stroke-[1.5]" />
            <text x="200" y="205" textAnchor="middle" className="text-[10px] font-bold fill-light-primary dark:fill-dark-primary">सूर्य</text>

            {/* 12 Rashi Sectors */}
            {Array.from({ length: 12 }).map((_, i: number) => {
              const angle = (i * 30 - 90) * (Math.PI / 180);
              const x1 = 200 + 135 * Math.cos(angle);
              const y1 = 200 + 135 * Math.sin(angle);
              const x2 = 200 + 185 * Math.cos(angle);
              const y2 = 200 + 185 * Math.sin(angle);
              const labelAngle = ((i * 30 + 15 - 90) * Math.PI) / 180;
              const lx = 200 + 160 * Math.cos(labelAngle);
              const ly = 200 + 160 * Math.sin(labelAngle);
              return (
                <g key={i}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-light-outline-variant/60 dark:stroke-dark-outline-variant/60 stroke-[1]" />
                  <text x={lx} y={ly + 4} textAnchor="middle" className="text-[11px] font-semibold fill-light-on-surface dark:fill-dark-on-surface">
                    {RASHI_SHORT_EN[i]}
                  </text>
                </g>
              );
            })}

            {/* Planet Orbits */}
            {transitKundali.planets.map((planet: { key: PlanetKey; rashiIndex: number; degreeInRashi: number; shortHi: string }, idx: number) => {
              const totalDeg = planet.rashiIndex * 30 + planet.degreeInRashi;
              const angle = (totalDeg - 90) * (Math.PI / 180);
              const radius = 60 + (idx % 4) * 20;
              const px = 200 + radius * Math.cos(angle);
              const py = 200 + radius * Math.sin(angle);
              return (
                <g key={planet.key}>
                  <line x1="200" y1="200" x2={px} y2={py} className="stroke-light-primary/20 dark:stroke-dark-primary/20 stroke-[1] stroke-dasharray-[2,2]" />
                  <circle cx={px} cy={py} r="12" className="fill-light-surface-container-highest dark:fill-dark-surface-container-high stroke-light-primary dark:stroke-dark-primary stroke-[1.5]" />
                  <text x={px} y={py + 4} textAnchor="middle" className="text-[10px] font-bold fill-light-on-surface dark:fill-dark-on-surface">
                    {planet.shortHi}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Planetary Transit Grid Table */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {isEn ? 'All 9 Planets Transit Table' : 'सभी ९ ग्रहों की विस्तृत गोचर स्थिति तालिका'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {transitKundali.planets.map((planet: { key: PlanetKey; nameHi: string; isRetrograde: boolean; rashiIndex: number; degreeInRashi: number; nakshatraNameHi: string; nakshatraPada: number; nakshatraLordHi: string }) => {
            const rashiName = RASHI_NAMES_HI[planet.rashiIndex];
            const colorClass = PLANET_COLOR_MAP[planet.key] ?? 'text-primary bg-primary/10 border-primary/30';
            const iconName = PLANET_ICON_MAP[planet.key] ?? 'star';

            return (
              <article
                key={planet.key}
                className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-gutter-sm">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center border ${colorClass}`}>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {iconName}
                      </span>
                    </span>
                    <div>
                      <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {planet.nameHi}
                      </h3>
                      <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
                        {PLANET_NAME_EN[planet.key]}
                      </span>
                    </div>
                  </div>

                  {planet.isRetrograde && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                      वक्री (R)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-body-sm">
                  <div>
                    <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">राशि (Sign)</span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{rashiName}</strong>
                  </div>
                  <div>
                    <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">अंश (Degree)</span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{planet.degreeInRashi.toFixed(2)}°</strong>
                  </div>
                  <div>
                    <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">नक्षत्र (Nakshatra)</span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{planet.nakshatraNameHi} (चरण {planet.nakshatraPada})</strong>
                  </div>
                  <div>
                    <span className="text-light-secondary dark:text-dark-secondary block text-[11px]">नक्षत्र स्वामी</span>
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{planet.nakshatraLordHi}</strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
