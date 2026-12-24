import React from 'react';
import type { TarotSuit } from '../../lib/easyTarotDeck';

export const SKIN = '#E8B98F';
export const INK = '#3B2416';
export const GOLD = '#F2B632';

export const star = (cx: number, cy: number, r: number, n = 8, inner = 0.42) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    return `${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`;
  }).join(' ');

/** निशान, 20x30 के डिब्बे में, बीच 0,0 पर */
export const SuitMark: React.FC<{ suit: TarotSuit }> = ({ suit }) => {
  if (suit === 'wands')
    return (
      <>
        <path d="M0,14 V-13" stroke="#7A4A1E" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M0,-6 q8,-1 8,-8 q-8,0 -8,8 M0,3 q-8,-1 -8,-8 q8,0 8,8" fill="#2F8F3D" />
      </>
    );
  if (suit === 'cups')
    return (
      <>
        <path d="M-9,-11 H9 Q9,3 1.5,4 V10 H7 V13 H-7 V10 H-1.5 V4 Q-9,3 -9,-11 Z" fill={GOLD} stroke={INK} strokeWidth="1" />
        <ellipse cy="-11" rx="9" ry="2.6" fill="#2563EB" stroke={INK} strokeWidth="0.8" />
      </>
    );
  if (suit === 'swords')
    return (
      <>
        <path d="M-2.4,6 V-10 L0,-15 L2.4,-10 V6 Z" fill="#F8FAFC" stroke={INK} strokeWidth="0.9" />
        <path d="M-7,6 H7" stroke={GOLD} strokeWidth="3" strokeLinecap="round" /><path d="M0,7 V13" stroke="#7C2D12" strokeWidth="3.2" strokeLinecap="round" />
      </>
    );
  return (
    <>
      <circle r="10" fill={GOLD} stroke={INK} strokeWidth="1.1" /><circle r="7.6" fill="none" stroke="#B45309" strokeWidth="0.9" /><polygon points={star(0, 0, 6.6, 5)} fill="#B45309" />
    </>
  );
};
