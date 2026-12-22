/**
 * हथेली, अंगूठे और चेहरे के सेव स्कैन, जिस व्यक्ति के हैं उसी के नाम से।
 * सारी स्क्रीनें और ‘सब मिलाकर नतीजा’ यहीं से पढ़ते हैं, इसलिए हर जगह एक ही स्कैन लगता है।
 */
import type { KundaliData } from './vedicKundali';
import { loadHandPhotoReadings, type HandPhotoAnalysisResponse } from './handPhotoEngine';
import { loadAngoothaReadings, type AngoothaAnalysisResult } from './angoothaPhotoEngine';
import { loadSamudrikaReadings, type SamudrikaPhotoAnalysisResult } from './samudrikaPhotoEngine';
import {
  THUMB_PATTERNS,
  getRecommendedPalmSelection,
  getRecommendedSamudrika,
  getRecommendedThumbPattern,
  type PalmSelection,
  type SamudrikaSelection,
  type ThumbPatternId,
} from './bhavishyaVidyaEngine';
import { readActiveProfileId } from './scanOwner';

export interface BodyScans {
  palm?: HandPhotoAnalysisResponse;
  thumb?: AngoothaAnalysisResult;
  face?: SamudrikaPhotoAnalysisResult;
}

/** इस व्यक्ति का सबसे नया सही स्कैन; स्कैन न हो तो खाली। */
export function loadBodyScans(profileId: string = readActiveProfileId()): BodyScans {
  return {
    palm: loadHandPhotoReadings(profileId).find((r) => r.analysis?.isValidHand)?.analysis,
    thumb: loadAngoothaReadings(profileId).find((r) => r.result?.isValidThumb)?.result,
    face: loadSamudrikaReadings(profileId).find((r) => r.result?.isValidSubject)?.result,
  };
}

/** असली स्कैन हो तो वही, नहीं तो कुंडली से अनुमान। */
export const palmSelectionFor = (kundali: KundaliData, s: BodyScans): PalmSelection =>
  s.palm?.lineMappings ?? getRecommendedPalmSelection(kundali);
export const thumbPatternFor = (kundali: KundaliData, s: BodyScans): ThumbPatternId =>
  s.thumb?.primaryPattern ?? getRecommendedThumbPattern(kundali);
export const faceSelectionFor = (kundali: KundaliData, s: BodyScans): SamudrikaSelection =>
  s.face?.recommendedSelection ?? getRecommendedSamudrika(kundali);

/** स्कैन और कुंडली का मेल हमेशा अभी वाली कुंडली से; सेव किया पुराना वाक्य नहीं। */
export function palmChartMatch(a: HandPhotoAnalysisResponse, kundali: KundaliData, isEn: boolean): string {
  const k = getRecommendedPalmSelection(kundali);
  const m = a.lineMappings;
  const n = (['lifeLine', 'headLine', 'heartLine', 'fateLine'] as const).filter((x) => k[x] === m[x]).length;
  const { lagnaRashiHi, janmaNakshatraHi } = kundali.avakahada;
  return isEn
    ? `${n} of the 4 main palm lines match your chart (${lagnaRashiHi} Lagna · ${janmaNakshatraHi}).`
    : `आपकी कुंडली (${lagnaRashiHi} लग्न · ${janmaNakshatraHi} नक्षत्र) से 4 मुख्य रेखाओं में से ${n} मेल खाती हैं।`;
}

export function thumbChartMatch(r: AngoothaAnalysisResult, kundali: KundaliData, isEn: boolean): string {
  const byChart = getRecommendedThumbPattern(kundali);
  const same = byChart === r.primaryPattern || byChart === r.secondaryPattern;
  const lagna = kundali.avakahada.lagnaRashiHi;
  const t = THUMB_PATTERNS[byChart];
  if (isEn) return same ? `Your thumb print matches your chart (${lagna} Lagna).` : `Your chart (${lagna} Lagna) suggests ${t.nameEn}; your thumb shows ${r.patternSubTypeEn}.`;
  return same
    ? `अंगूठे का निशान आपकी कुंडली (${lagna} लग्न) से मेल खाता है।`
    : `कुंडली (${lagna} लग्न) के हिसाब से ${t.nameHi} बनता है, जबकि अंगूठे में ${r.patternSubTypeHi} है।`;
}

export function faceChartMatch(r: SamudrikaPhotoAnalysisResult, kundali: KundaliData, isEn: boolean): string {
  const k = getRecommendedSamudrika(kundali);
  const f = r.recommendedSelection;
  const n = (['foreheadLines', 'faceShape', 'eyes', 'nose'] as const).filter((x) => k[x] === f[x]).length;
  const { lagnaRashiHi, lagnaLordHi } = kundali.avakahada;
  return isEn
    ? `${n} of 4 face features match your chart (${lagnaRashiHi} Lagna, lord ${lagnaLordHi}).`
    : `जन्म लग्न ${lagnaRashiHi} (स्वामी ${lagnaLordHi}) के हिसाब से चेहरे की 4 में से ${n} बातें मेल खाती हैं।`;
}
