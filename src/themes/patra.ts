import type { Look } from './types';

export const patra: Look = {
  id: 'patra',
  hi: 'पत्रा',
  en: 'Almanac',
  noteHi: 'छपे पंचांग जैसा उजला पन्ना, तालिकाएँ, टैब किनारे पर',
  noteEn: 'A light printed almanac with tables and side tabs',
  colors: { page: '#FFFDF6', card: '#FFFEFA', raised: '#F6EED9', line: '#CDBB95', text: '#2A1A12', dim: '#5E4B3B', accent: '#A81E22', onAccent: '#FFFFFF', good: '#126B45', bad: '#A81E22' },
  radius: 2,
  heading: 'serif',
  space: 'tight',
  light: true,
  header: 'paper',
  menu: 'side',
  home: 'leaf',
  box: 'ruled',
  tile: 'ruled',
  time: 'table',
  facts: 'table',
  result: 'rows',
  stage: 'frame',
};
