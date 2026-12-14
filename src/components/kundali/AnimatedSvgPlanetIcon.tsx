import React from 'react';

interface AnimatedSvgPlanetIconProps {
  planetKey: string;
  nameHi: string;
  symbol: string;
  isActiveDasha?: boolean;
  size?: number;
}

const PLANET_COLORS: Record<string, { bg: string; border: string; glow: string }> = {
  surya: { bg: 'from-amber-500 to-orange-500', border: 'border-amber-400', glow: 'shadow-amber-500/50' },
  chandra: { bg: 'from-sky-300 to-blue-400', border: 'border-sky-300', glow: 'shadow-sky-400/50' },
  mangal: { bg: 'from-rose-500 to-red-600', border: 'border-rose-400', glow: 'shadow-rose-500/50' },
  budha: { bg: 'from-emerald-500 to-teal-600', border: 'border-emerald-400', glow: 'shadow-emerald-500/50' },
  guru: { bg: 'from-yellow-400 to-amber-500', border: 'border-yellow-300', glow: 'shadow-yellow-400/50' },
  shukra: { bg: 'from-pink-400 to-rose-400', border: 'border-pink-300', glow: 'shadow-pink-400/50' },
  shani: { bg: 'from-indigo-600 to-slate-800', border: 'border-indigo-400', glow: 'shadow-indigo-500/50' },
  rahu: { bg: 'from-purple-600 to-indigo-900', border: 'border-purple-400', glow: 'shadow-purple-500/50' },
  ketu: { bg: 'from-orange-700 to-amber-900', border: 'border-orange-500', glow: 'shadow-orange-700/50' },
};

export const AnimatedSvgPlanetIcon: React.FC<AnimatedSvgPlanetIconProps> = ({
  planetKey,
  nameHi,
  symbol,
  isActiveDasha = false,
  size = 28,
}) => {
  const normKey = planetKey.toLowerCase();
  const style = PLANET_COLORS[normKey] || PLANET_COLORS['guru'];

  return (
    <div className="relative inline-flex items-center justify-center">
      {isActiveDasha && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full animate-ping motion-reduce:animate-none bg-amber-400/40 opacity-75"
        />
      )}
      <div
        style={{ width: size, height: size }}
        className={`relative rounded-full bg-gradient-to-br ${style.bg} border ${style.border} ${style.glow} shadow-md flex items-center justify-center text-white font-bold text-[11px] transition-transform motion-reduce:transition-none hover:scale-110`}
        title={nameHi}
      >
        <span>{symbol || nameHi.slice(0, 2)}</span>
      </div>
    </div>
  );
};
