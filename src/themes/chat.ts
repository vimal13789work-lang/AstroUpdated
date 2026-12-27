import { defineLook } from './types';

export const chat = defineLook({
  id: 'chat',
  hi: 'बातचीत',
  en: 'Chat',
  noteHi: 'ऐप बात करके बताए: अभी क्या करें, आगे क्या आएगा',
  noteEn: 'The app tells you in messages: what to do now, what comes next',
  colors: { page: '#0A151E', card: '#162530', raised: '#22353F', line: '#3B5162', text: '#F2F8FB', dim: '#B4C5CF', accent: '#FFAA85', onAccent: '#2A0F02', good: '#6FDDA8', bad: '#FF9292' },
  radius: 18,
  box: 'bubble',
  home: 'chat',
});
