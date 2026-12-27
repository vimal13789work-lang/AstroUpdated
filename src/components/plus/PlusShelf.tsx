import React from 'react';
import { ChevronRight } from 'lucide-react';
import { FEATURES } from '../../lib/featureMap';
import { openPlus, type PlusId } from '../../lib/plus';
import { storyYear } from '../../lib/yearStory';
import { TileGrid, useSay } from '../app/kit';
import { useLook } from '../look/parts';

/** साल की कहानी का दरवाज़ा: नवंबर से फ़रवरी तक पहले पन्ने पर, बाकी समय "मैं" में */
export const YearBanner: React.FC<{ now: Date; always?: boolean }> = ({ now, always }) => {
  const { say, num } = useSay();
  const look = useLook() !== null;
  if (!always && now.getMonth() > 1 && now.getMonth() < 10) return null;
  const year = storyYear(now);
  if (look)
    return (
      <button type="button" data-year-banner onClick={() => openPlus('year')} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-line bg-sheet px-3 text-left text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun">
        <svg viewBox="0 0 48 48" className="h-9 w-9 shrink-0 text-sun" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M17 12l-9 3 7 24 5-1.500M31 12l9 3-7 24-5-1.500" /><rect x="16" y="8" width="16" height="28" rx="2" fill="var(--app-card)" /><circle cx="24" cy="19" r="4" /><path d="M20 29h8" /></svg>
        <span className="min-w-0 flex-1"><strong className="block text-lg font-semibold leading-snug">{num(say(`आपका ${year}`, `Your ${year}`))}</strong><span className="block text-[0.9375rem] leading-snug text-dim">{num(say('पूरा साल 6 कार्ड में, दोस्तों को भेजें', 'The whole year in 6 cards to share'))}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0 text-dim" aria-hidden="true" />
      </button>
    );
  return (
    <button type="button" data-year-banner onClick={() => openPlus('year')} className="relative flex min-h-[112px] w-full items-center gap-3 overflow-hidden rounded-2xl bg-[#1B1036] pl-4 pr-3 text-left text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
      <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_82%_40%,#6B3FA0_0,transparent_55%)]" />
      <span className="relative min-w-0 flex-1">
        <span className="block text-2xl font-extrabold leading-snug">{num(say(`आपका ${year}`, `Your ${year}`))}</span>
        <span className="block text-base leading-snug">{num(say('पूरा साल 6 कार्ड में, दोस्तों को भेजें', 'The whole year in 6 cards to share'))}</span>
      </span>
      <svg viewBox="-16 0 152 100" className="relative h-[84px] w-[126px] shrink-0" aria-hidden="true">
        {[[-16, '#33102E', 26], [0, '#0B2B2C', 60], [14, '#3A1408', 92]].map(([deg, fill, x]) => (
          <g key={String(deg)} transform={`rotate(${deg} ${x} 96)`}><rect x={Number(x) - 24} y="14" width="48" height="76" rx="7" fill={String(fill)} stroke="#E6CB88" strokeWidth="1.500" /><circle cx={Number(x)} cy="44" r="12" fill="none" stroke="#E6CB88" strokeWidth="1.500" /><path d={`M${Number(x) - 13} 68h26M${Number(x) - 9} 76h18`} stroke="#E6CB88" strokeWidth="2" strokeLinecap="round" /></g>
        ))}
      </svg>
      <ChevronRight className="relative h-6 w-6 shrink-0" aria-hidden="true" />
    </button>
  );
};

export const PlusShelf: React.FC<{ ids: readonly PlusId[] }> = ({ ids }) => {
  const { isEn } = useSay();
  const items = ids.flatMap((id) => FEATURES.find((f) => f.plus === id) ?? []);
  return <div data-plus-shelf><TileGrid cols={ids.length === 3 ? 3 : 2} items={items.map((f) => ({ id: f.id, label: isEn ? f.en : f.hi }))} onPick={(id) => openPlus(items.find((f) => f.id === id)!.plus!)} /></div>;
};
