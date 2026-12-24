/**
 * हथेली, अंगूठे और चेहरे के सेव स्कैन, जिस व्यक्ति के हैं उसी के नाम से।
 * सारी स्क्रीनें और ‘सब मिलाकर नतीजा’ यहीं से पढ़ते हैं, इसलिए हर जगह एक ही स्कैन लगता है।
 */
import type { KundaliData } from './vedicKundali';
import { savedPalms, type HandPhotoAnalysisResponse } from './handPhotoEngine';
import { savedThumbs, type AngoothaAnalysisResult } from './angoothaPhotoEngine';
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
import { faceCompleteness, palmCompleteness, thumbCompleteness } from './photoCompleteness';

export interface BodyScans {
  /** मुख्य हथेली: दायाँ (कर्म वाला) हाथ हो तो वही, नहीं तो बायाँ */
  palm?: HandPhotoAnalysisResponse;
  leftPalm?: HandPhotoAnalysisResponse;
  rightPalm?: HandPhotoAnalysisResponse;
  thumb?: AngoothaAnalysisResult;
  face?: SamudrikaPhotoAnalysisResult;
  /** फ़ोटो दी है पर सूची पूरी नहीं हुई, इसलिए नतीजे में अभी नहीं गिनी */
  partial?: { palm: boolean; thumb: boolean; face: boolean };
}

/** इस व्यक्ति के वे स्कैन जिनकी सूची पूरी है। अधूरी फ़ोटो से कोई नतीजा नहीं बनता। */
export function loadBodyScans(profileId: string = readActiveProfileId()): BodyScans {
  const hands = savedPalms(profileId);
  const thumbs = savedThumbs(profileId);
  const latestFace = loadSamudrikaReadings(profileId)[0]?.result;
  const ready = (a?: HandPhotoAnalysisResponse) => (a && palmCompleteness(a).complete ? a : undefined);
  const readyThumb = (a?: AngoothaAnalysisResult) => (a && thumbCompleteness(a).complete ? a : undefined);
  const leftPalm = ready(hands.left?.analysis);
  const rightPalm = ready(hands.right?.analysis);
  const palm = rightPalm ?? leftPalm;
  const thumb = readyThumb(thumbs.right?.result) ?? readyThumb(thumbs.left?.result);
  const face = latestFace && faceCompleteness(latestFace).complete ? latestFace : undefined;
  return {
    palm, leftPalm, rightPalm, thumb, face,
    partial: { palm: !palm && Boolean(hands.left || hands.right), thumb: !thumb && Boolean(thumbs.left || thumbs.right), face: !face && Boolean(latestFace) },
  };
}

/** असली स्कैन हो तो वही, नहीं तो कुंडली से अनुमान। */
export const palmSelectionFor = (kundali: KundaliData, s: BodyScans): PalmSelection =>
  s.palm?.lineMappings ?? getRecommendedPalmSelection(kundali);
export const thumbPatternFor = (kundali: KundaliData, s: BodyScans): ThumbPatternId =>
  s.thumb?.primaryPattern ?? getRecommendedThumbPattern(kundali);
export const faceSelectionFor = (kundali: KundaliData, s: BodyScans): SamudrikaSelection =>
  s.face?.recommendedSelection ?? getRecommendedSamudrika(kundali);
