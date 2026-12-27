import { defineLook } from './types';

export const score = defineLook({
  id: 'score',
  hi: 'स्कोर',
  en: 'Scorecard',
  noteHi: 'दिन एक मैच: हर होरा एक ओवर, हर गेंद का हाल',
  noteEn: 'The day as a match: every hora an over, every ball marked',
  colors: { page: '#0A1130', card: '#141D46', raised: '#202B5F', line: '#4A5796', text: '#F4F6FF', dim: '#BBC4EA', accent: '#66DDF5', onAccent: '#001D26', good: '#77E6A0', bad: '#FF9A93' },
  radius: 8,
  box: 'band',
  home: 'score',
});
