import { defineLook } from './types';

export const akhbar = defineLook({
  id: 'akhbar',
  hi: 'अख़बार',
  en: 'Newspaper',
  noteHi: 'आज का नतीजा मुख्य ख़बर, बाकी सब कॉलम में',
  noteEn: 'Today is the headline, the rest runs in columns',
  colors: { page: '#F1F1EC', card: '#FAFAF7', raised: '#DFDFD8', line: '#92928A', text: '#121212', dim: '#44443F', accent: '#1B1B1B', onAccent: '#FFFFFF', good: '#0D5733', bad: '#96160F' },
  radius: 0,
  box: 'column',
  home: 'news',
  light: true,
  heading: 'serif',
});
