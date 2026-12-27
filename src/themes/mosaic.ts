import { defineLook } from './types';

export const mosaic = defineLook({
  id: 'mosaic',
  hi: 'मोज़ेक',
  en: 'Mosaic',
  noteHi: 'छोटे-बड़े रंगीन खाने, सबसे ज़रूरी बात सबसे बड़े में',
  noteEn: 'Tiles of every size, the most important one the biggest',
  colors: { page: '#F0EDF8', card: '#FFFFFF', raised: '#E0DAF1', line: '#B7AED3', text: '#170F2E', dim: '#4A4166', accent: '#5320B0', onAccent: '#FFFFFF', good: '#0C5A3A', bad: '#9B1230' },
  radius: 22,
  box: 'soft',
  home: 'mosaic',
  light: true,
});
