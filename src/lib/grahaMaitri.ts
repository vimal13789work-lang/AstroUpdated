import type { PlanetKey } from './vedicKundali';

/**
 * नैसर्गिक मैत्री की एक ही तालिका (बृहत् पाराशर होरा शास्त्र), पूरी ऐप यहीं से पढ़ती है।
 * राहु-केतु शास्त्र की मूल तालिका में नहीं हैं; उनके संबंध परंपरा से: राहु शनि जैसा, केतु मंगल जैसा।
 */
export const NATURAL_FRIENDS: Record<PlanetKey, PlanetKey[]> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus', 'rahu'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn', 'rahu'],
  saturn: ['mercury', 'venus', 'rahu'],
  rahu: ['venus', 'saturn', 'mercury'],
  ketu: ['mars', 'jupiter', 'venus'],
};

export const NATURAL_ENEMIES: Record<PlanetKey, PlanetKey[]> = {
  sun: ['venus', 'saturn', 'rahu', 'ketu'],
  moon: ['rahu', 'ketu'],
  mars: ['mercury', 'rahu'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus', 'rahu'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
  rahu: ['sun', 'moon', 'mars', 'jupiter'],
  ketu: ['sun', 'moon'],
};
