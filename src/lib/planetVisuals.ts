/** ग्रहों के रंग-चिह्न और राशियों के अंग्रेज़ी नाम */
import type { PlanetKey } from './vedicKundali';

export const RASHI_NAMES_EN = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

export const RASHI_SHORT_EN_SYMBOLS = [
  { sym: '♈', code: 'Ari' },
  { sym: '♉', code: 'Tau' },
  { sym: '♊', code: 'Gem' },
  { sym: '♋', code: 'Can' },
  { sym: '♌', code: 'Leo' },
  { sym: '♍', code: 'Vir' },
  { sym: '♎', code: 'Lib' },
  { sym: '♏', code: 'Sco' },
  { sym: '♐', code: 'Sag' },
  { sym: '♑', code: 'Cap' },
  { sym: '♒', code: 'Aqu' },
  { sym: '♓', code: 'Pis' },
];

export const PLANET_VISUAL_META: Record<
  PlanetKey,
  {
    nameEn: string;
    color: string;
    glowColor: string;
    orbitRadius: number;
    latDeg: number;
    nodeRadius: number;
  }
> = {
  sun: {
    nameEn: 'Surya (Sun)',
    color: '#C2410C',
    glowColor: '#FFA93A',
    orbitRadius: 0.78,
    latDeg: 0.5,
    nodeRadius: 11,
  },
  moon: {
    nameEn: 'Chandra (Moon)',
    color: '#004541',
    glowColor: '#7DD3FC',
    orbitRadius: 0.66,
    latDeg: 4.8,
    nodeRadius: 9.5,
  },
  mars: {
    nameEn: 'Mangal (Mars)',
    color: '#AC3400',
    glowColor: '#FF5E45',
    orbitRadius: 0.98,
    latDeg: -2.4,
    nodeRadius: 8.5,
  },
  mercury: {
    nameEn: 'Budha (Mercury)',
    color: '#0F766E',
    glowColor: '#34D399',
    orbitRadius: 0.56,
    latDeg: -3.6,
    nodeRadius: 7.5,
  },
  jupiter: {
    nameEn: 'Guru (Jupiter)',
    color: '#B45309',
    glowColor: '#FACC15',
    orbitRadius: 1.12,
    latDeg: 1.9,
    nodeRadius: 10.5,
  },
  venus: {
    nameEn: 'Shukra (Venus)',
    color: '#115E59',
    glowColor: '#F472B6',
    orbitRadius: 0.88,
    latDeg: 3.1,
    nodeRadius: 9,
  },
  saturn: {
    nameEn: 'Shani (Saturn)',
    color: '#3F4947',
    glowColor: '#818CF8',
    orbitRadius: 1.24,
    latDeg: -3.0,
    nodeRadius: 9.5,
  },
  rahu: {
    nameEn: 'Rahu (N. Node)',
    color: '#612F1A',
    glowColor: '#C084FC',
    orbitRadius: 1.32,
    latDeg: 5.1,
    nodeRadius: 8,
  },
  ketu: {
    nameEn: 'Ketu (S. Node)',
    color: '#8C4A27',
    glowColor: '#FB923C',
    orbitRadius: 1.32,
    latDeg: -5.1,
    nodeRadius: 8,
  },
};
