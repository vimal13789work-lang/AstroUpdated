import { defineLook } from './types';

export const ticket = defineLook({
  id: 'ticket',
  hi: 'टिकट',
  en: 'Ticket',
  noteHi: 'हर बात एक कटे टिकट पर: कब से कब तक, साफ़ और बड़ा',
  noteEn: 'Every answer on a torn ticket, with the hours in big type',
  colors: { page: '#E4EBF3', card: '#FFFFFF', raised: '#D6E0EC', line: '#9FB1C5', text: '#0C1A2B', dim: '#3D5068', accent: '#1438B8', onAccent: '#FFFFFF', good: '#0B5C3E', bad: '#A3121F' },
  radius: 12,
  box: 'ticket',
  home: 'ticket',
  light: true,
});
