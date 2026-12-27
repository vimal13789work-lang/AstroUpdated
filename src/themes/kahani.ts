import { defineLook } from './types';

export const kahani = defineLook({
  id: 'kahani',
  hi: 'कहानी',
  en: 'Stories',
  noteHi: 'एक बार में एक बड़ी बात, पूरी स्क्रीन पर। ऊपर खींचो तो अगली',
  noteEn: 'One big thing at a time, full screen. Swipe up for the next',
  colors: { page: '#FFF6E2', card: '#FFE9BF', raised: '#FFDC9A', line: '#E0B565', text: '#241300', dim: '#573A10', accent: '#7A4600', onAccent: '#FFFFFF', good: '#0C5A3A', bad: '#8E1420' },
  radius: 20,
  light: true,
  home: 'story',
  box: 'poster',
});
