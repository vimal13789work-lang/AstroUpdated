import { defineLook } from './types';

export const mausam = defineLook({
  id: 'mausam',
  hi: 'मौसम',
  en: 'Forecast',
  noteHi: 'घंटे-घंटे का हाल और अगले 5 दिन का पूर्वानुमान',
  noteEn: 'Hour by hour, and the outlook for the next 5 days',
  colors: { page: '#101A35', card: '#1A284C', raised: '#273762', line: '#5A719F', text: '#F7FAFF', dim: '#C6D3EC', accent: '#FFCB78', onAccent: '#2A1800', good: '#83E8B0', bad: '#FFA79C' },
  radius: 20,
  box: 'pane',
  home: 'forecast',
});
