import { defineLook } from './types';

export const board = defineLook({
  id: 'board',
  hi: 'बोर्ड',
  en: 'Departures',
  noteHi: 'स्टेशन के बोर्ड जैसा: समय, मुहूर्त और स्थिति एक पंक्ति में',
  noteEn: 'Like a station board: time, muhurat and status on one line',
  colors: { page: '#0B0C0B', card: '#171915', raised: '#24271F', line: '#434738', text: '#FFF6D8', dim: '#C9C09E', accent: '#FFC21A', onAccent: '#1E1500', good: '#7FE08A', bad: '#FF8470' },
  radius: 3,
  box: 'slat',
  home: 'board',
});
