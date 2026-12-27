import { defineLook } from './types';

export const gaddi = defineLook({
  id: 'gaddi',
  hi: 'गड्डी',
  en: 'Card stack',
  noteHi: 'एक पर एक रखे कार्ड; जिसे छुओ वही सामने',
  noteEn: 'Cards in a stack; tap one to bring it forward',
  colors: { page: '#0F140F', card: '#1B221B', raised: '#293229', line: '#4D5A4C', text: '#F5FBF0', dim: '#BBC8B7', accent: '#D3F067', onAccent: '#1B2300', good: '#86E59B', bad: '#FF9683' },
  radius: 16,
  box: 'stack',
  home: 'deck',
});
