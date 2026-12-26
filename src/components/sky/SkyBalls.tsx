import React from 'react';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_COLOR } from './planetLook';

export const BallPaint: React.FC<{ id: string }> = ({ id }) => (
  <>
    {(Object.keys(PLANET_COLOR) as PlanetKey[]).map((k) => (
      <radialGradient key={k} id={`${id}-${k}`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.4" stopColor={PLANET_COLOR[k]} /><stop offset="1" stopColor={`color-mix(in srgb, ${PLANET_COLOR[k]} 45%, #000)`} /></radialGradient>
    ))}
  </>
);
