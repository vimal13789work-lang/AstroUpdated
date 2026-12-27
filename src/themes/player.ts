import { defineLook } from './types';

export const player = defineLook({
  id: 'player',
  hi: 'प्लेयर',
  en: 'Player',
  noteHi: 'अभी का समय बज रहा है, आगे के मुहूर्त कतार में',
  noteEn: 'The present is now playing, the next muhurats are queued',
  colors: { page: '#0B0B0E', card: '#18181D', raised: '#27272F', line: '#484853', text: '#FFFFFF', dim: '#BEBECA', accent: '#C4AEFF', onAccent: '#170B38', good: '#7FE3A5', bad: '#FF9391' },
  radius: 10,
  box: 'track',
  home: 'player',
});
