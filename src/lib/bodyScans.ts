/**
 * हथेली, अंगूठे और चेहरे के सेव स्कैन, जिस व्यक्ति के हैं उसी के नाम से।
 * सारी स्क्रीनें और ‘सब मिलाकर नतीजा’ यहीं से पढ़ते हैं, इसलिए हर जगह एक ही स्कैन लगता है।
 */
import type { KundaliData } from './vedicKundali';
import { loadHandPhotoReadings, type HandPhotoAnalysisResponse } from './handPhotoEngine';
import { loadAngoothaReadings, type AngoothaAnalysisResult } from './angoothaPhotoEngine';
import { loadSamudrikaReadings, type SamudrikaPhotoAnalysisResult } from './samudrikaPhotoEngine';
import {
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
