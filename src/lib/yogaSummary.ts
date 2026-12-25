/**
 * कई योग एक साथ बनें और उलटी बात कहें, तो किसकी पहले सुनें: पहले शक्ति, फिर दशा, फिर गोचर।
 * इसी क्रम से छोटा सार भी बनता है। यह क्रम पाराशरी सोच से है; तीनों को इस तरह मिलाना ऐप का अपना नियम है।
 */
import type { AnalyzedKundaliYoga, KundaliYogasReport } from './kundaliYogas';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import type { KundaliData, PlanetKey } from './vedicKundali';

export interface RankedYoga {
  yoga: AnalyzedKundaliYoga;
  /** योग के सब ग्रह बली: षड्बल पूरा, अस्त नहीं, युद्ध में हारे नहीं */
  strong: boolean;
  /** योग के किसी ग्रह की महादशा या अन्तर्दशा चल रही है */
  dashaNow: boolean;
  /** योग के किसी ग्रह का गोचर अभी सहयोगी है */
  gocharNow: boolean;
  whyHi: string;
  whyEn: string;
}

export interface YogaSummary {
  top: RankedYoga[];
  lineHi: string;
  lineEn: string;
}

export function summarizeYogas(
  report: KundaliYogasReport, k: KundaliData,
  now: { dashaLords: PlanetKey[]; goodTransit: PlanetKey[] }, limit = 3
): YogaSummary {
  const norm = buildNormalizedPlanetMap(k);
  const ranked = [...report.activeAuspicious, ...report.activeChallenging].map((yoga): RankedYoga => {
    const keys = k.planets.filter((p) => yoga.planetsInvolvedHi.includes(p.nameHi)).map((p) => p.key);
    const strong = keys.length > 0 && keys.every((x) => norm[x].meetsShadbalaThreshold && !norm[x].isCombust && !(norm[x].inGrahaYuddha && !norm[x].grahaYuddhaWinner));
    const dashaNow = keys.some((x) => now.dashaLords.includes(x));
    const gocharNow = keys.some((x) => now.goodTransit.includes(x));
    return {
      yoga, strong, dashaNow, gocharNow,
      whyHi: [strong ? 'ग्रह बली' : 'ग्रहों का बल अधूरा', dashaNow ? 'दशा चल रही है' : 'दशा अभी नहीं', gocharNow ? 'गोचर साथ है' : ''].filter(Boolean).join(', '),
      whyEn: [strong ? 'planets strong' : 'planets not fully strong', dashaNow ? 'dasha running' : 'dasha not running', gocharNow ? 'transit supports' : ''].filter(Boolean).join(', '),
    };
  });
  const order = (r: RankedYoga) => (r.strong ? 4 : 0) + (r.dashaNow ? 2 : 0) + (r.gocharNow ? 1 : 0);
  ranked.sort((a, b) => order(b) - order(a));
  const first = ranked[0];
  if (!first)
    return { top: [], lineHi: 'इस कुंडली में कोई पूरा योग नहीं बन रहा, इसलिए भाव और दशा से फल देखें।', lineEn: 'No full yoga is formed here, so read the houses and the dasha instead.' };
  const good = (r: RankedYoga) => r.yoga.nature === 'auspicious';
  // उलटा योग बराबर वज़न का हो तो किसी एक को भारी नहीं कहा जाता
  const other = ranked.find((r) => good(r) !== good(first));
  const tie = other !== undefined && order(other) === order(first);
  const sideHi = tie ? 'अच्छे और सावधानी वाले योग बराबर हैं।' : good(first) ? 'अच्छा योग सबसे भारी है।' : 'सावधानी वाला योग सबसे भारी है।';
  const sideEn = tie ? 'Good and cautionary yogas weigh the same.' : good(first) ? 'A good yoga weighs most.' : 'A cautionary yoga weighs most.';
  return {
    top: ranked.slice(0, limit),
    lineHi: `${sideHi}${first.dashaNow ? '' : ' उसका असर अपनी दशा में ज़्यादा दिखेगा।'}`,
    lineEn: `${sideEn}${first.dashaNow ? '' : ' It will show more in its own dasha.'}`,
  };
}
