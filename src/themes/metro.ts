import { defineLook } from './types';

export const metro = defineLook({
  id: 'metro',
  hi: 'मेट्रो',
  en: 'Metro',
  noteHi: 'दिन एक मेट्रो लाइन, हर मुहूर्त एक स्टेशन, और आप यहाँ हैं',
  noteEn: 'The day as a metro line: every muhurat a station, and you are here',
  colors: { page: '#FFFFFF', card: '#F2F5F8', raised: '#DFE6ED', line: '#A6B2BF', text: '#0B1B2B', dim: '#42505D', accent: '#8A3000', onAccent: '#FFFFFF', good: '#0B5F38', bad: '#A3121F' },
  radius: 6,
  box: 'platform',
  home: 'metro',
  light: true,
});
