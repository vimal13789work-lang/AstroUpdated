import { getPlanetApparentTropicalCoords, type OuterOrInnerPlanet } from './highPrecisionEphemeris';

export const YUDDHA_GRAHAS: readonly OuterOrInnerPlanet[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];

/**
 * ग्रह युद्ध (1 अंश के भीतर दो तारा ग्रह) में कौन जीता; पूरी ऐप का एक ही नियम।
 * शुक्र उत्तर हो या दक्षिण, जीतता है; बाकी में जो उत्तर (अधिक शर) में हो। (बृ.पा.हो.शा., प्रव्रज्या अध्याय)
 */
export function yuddhaFirstWins(a: OuterOrInnerPlanet, b: OuterOrInnerPlanet, jd: number): boolean {
  if (a === 'venus') return true;
  if (b === 'venus') return false;
  return getPlanetApparentTropicalCoords(a, jd).lat >= getPlanetApparentTropicalCoords(b, jd).lat;
}
