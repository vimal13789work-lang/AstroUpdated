/**
 * कुंडली सेव करने वाले पॉपअप से दी गई फ़ोटो की जाँच। जाँच इसी डिवाइस पर होती है;
 * नतीजा उसी व्यक्ति के नाम से सेव होता है जिसकी कुंडली सेव हो रही है।
 */
import type { AppLanguageMode } from './i18n';
import type { KundaliData } from './vedicKundali';
import {
  analyzeHandPhotoOfflineAsync,
  compressHandImage,
  getOfflineEngineState,
  deleteHandPhotoReading,
  loadHandPhotoReadings,
  loadImageElement,
  runMediaPipeHandDetection,
  saveHandPhotoReading,
} from './handPhotoEngine';
import { analyzeThumbprintOfflineAsync, deleteAngoothaReading, loadAngoothaReadings, saveAngoothaReading } from './angoothaPhotoEngine';
import { analyzeSamudrikaPhotoOffline, deleteSamudrikaReading, loadSamudrikaReadings, saveSamudrikaReading } from './samudrikaPhotoEngine';

export type BodyPhotoKind = 'palm' | 'thumb' | 'face';

export interface CheckedPhoto {
  kind: BodyPhotoKind;
  thumbnail: string;
  /** फ़ोटो में हाथ/अंगूठा/चेहरा साफ़ मिला या नहीं */
  ok: boolean;
  save: (profileId: string) => void;
}

const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export async function checkBodyPhoto(kind: BodyPhotoKind, file: File, kundali: KundaliData, languageMode: AppLanguageMode): Promise<CheckedPhoto> {
  const payload = await compressHandImage(file, kind === 'palm' ? 1024 : kind === 'thumb' ? 900 : 960, 0.86);
  const img = await loadImageElement(payload.dataUrl);
  const thumbnail = payload.thumbnailDataUrl;

  if (kind === 'palm') {
    const geo = await runMediaPipeHandDetection(img);
    const analysis = await analyzeHandPhotoOfflineAsync({ img, geometry: geo, handNote: 'auto', languageMode, kundali });
    return {
      kind, thumbnail,
      // पहचानने वाला मॉडल चल रहा हो और हाथ न मिले (जैसे चेहरे की फ़ोटो), तो न मानें
      ok: analysis.isValidHand && (geo !== null || getOfflineEngineState() !== 'ready'),
      save: (profileId) =>
        void saveHandPhotoReading({
          id: newId('palm'), profileId, createdAt: new Date().toISOString(), handNote: 'auto', languageMode, thumbnailDataUrl: thumbnail, analysis,
          geometrySummary: geo
            ? {
                element: geo.element, elementLabelHi: geo.elementLabelHi, elementLabelEn: geo.elementLabelEn,
                palmAspectRatio: geo.palmAspectRatio, digitRatio2D4D: geo.digitRatio2D4D, thumbSpreadDeg: geo.thumbSpreadDeg, handedness: geo.handedness,
              }
            : undefined,
        }),
    };
  }
  if (kind === 'thumb') {
    const other = await analyzeSamudrikaPhotoOffline({ img, scanMode: 'auto', languageMode, kundali, dismissedMoleLocations: [] }).catch(() => null);
    const result = await analyzeThumbprintOfflineAsync({ img, sourceMode: 'auto', thumbSide: 'auto', flexibility: 'unspecified', languageMode, kundali });
    return {
      kind, thumbnail, ok: result.isValidThumb && !other?.facial.faceDetected,
      save: (profileId) =>
        void saveAngoothaReading({ id: newId('angootha'), profileId, createdAt: new Date().toISOString(), sourceMode: 'auto', thumbSide: 'auto', languageMode, thumbnailDataUrl: thumbnail, result }),
    };
  }
  const result = await analyzeSamudrikaPhotoOffline({ img, scanMode: 'auto', languageMode, kundali, dismissedMoleLocations: [] });
  return {
    kind, thumbnail, ok: result.isValidSubject && result.facial.faceDetected,
    save: (profileId) => void saveSamudrikaReading({ profileId, scanMode: 'auto', languageMode, thumbnailDataUrl: thumbnail, result }),
  };
}

/** इस व्यक्ति की सेव फ़ोटो (सबसे नई), पॉपअप में दिखाने के लिए। */
export function savedPhotoOf(kind: BodyPhotoKind, profileId: string): { id: string; thumbnail: string } | null {
  const r = kind === 'palm' ? loadHandPhotoReadings(profileId)[0] : kind === 'thumb' ? loadAngoothaReadings(profileId)[0] : loadSamudrikaReadings(profileId)[0];
  return r ? { id: r.id, thumbnail: r.thumbnailDataUrl } : null;
}

/** इस व्यक्ति के इस तरह के सारे स्कैन हटाएँ, ताकि कोई पुराना स्कैन वापस न लग जाए। */
export function removePhotosOf(kind: BodyPhotoKind, profileId: string): void {
  if (kind === 'palm') loadHandPhotoReadings(profileId).forEach((r) => deleteHandPhotoReading(r.id, profileId));
  else if (kind === 'thumb') loadAngoothaReadings(profileId).forEach((r) => deleteAngoothaReading(r.id, profileId));
  else loadSamudrikaReadings(profileId).forEach((r) => deleteSamudrikaReading(r.id, profileId));
}

export function removeAllPhotosOf(profileId: string): void {
  (['palm', 'thumb', 'face'] as const).forEach((k) => removePhotosOf(k, profileId));
}
