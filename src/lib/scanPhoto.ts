/**
 * कुंडली सेव करने वाले पॉपअप से दी गई फ़ोटो की जाँच। जाँच इसी डिवाइस पर होती है;
 * नतीजा उसी व्यक्ति के नाम से सेव होता है जिसकी कुंडली सेव हो रही है।
 */
import type { AppLanguageMode } from './i18n';
import type { KundaliData } from './vedicKundali';
import { attachFacePlain, attachHandPlain, attachThumbPlain, withPlain } from './plainReading';
import {
  analyzeHandPhotoOfflineAsync,
  compressHandImage,
  getOfflineEngineState,
  deleteHandPhotoReading,
  loadHandPhotoReadings,
  loadImageElement,
  mergePalmPhotos,
  palmSideOf,
  runMediaPipeHandDetection,
  saveHandPhotoReading,
  savedPalms,
  type HandGeometryResult,
  type HandPhotoAnalysisResponse,
  type SavedHandPhotoReading,
} from './handPhotoEngine';
import {
  analyzeThumbprintOfflineAsync, deleteAngoothaReading, loadAngoothaReadings, mergeThumbPhotos, saveAngoothaReading, savedThumbs, thumbSideOf,
  type AngoothaAnalysisResult,
} from './angoothaPhotoEngine';
import {
  analyzeSamudrikaPhotoOffline, deleteSamudrikaReading, loadSamudrikaReadings, mergeFacePhotos, saveSamudrikaReading, type SamudrikaPhotoAnalysisResult,
} from './samudrikaPhotoEngine';
import { imageFault, type PhotoFault } from './cvCalibration';
import { faceCompleteness, palmCompleteness, thumbCompleteness, type PhotoCompleteness } from './photoCompleteness';

export type BodyPhotoKind = 'palm' | 'thumb' | 'face';

/** फ़ोटो की जगहें: हथेली और अंगूठे के लिए बायाँ और दायाँ अलग */
export type PhotoSlot = 'palm-left' | 'palm-right' | 'thumb-left' | 'thumb-right' | 'face';
export const slotKind = (slot: PhotoSlot): BodyPhotoKind => slot.split('-')[0] as BodyPhotoKind;
const sideOf = (slot: PhotoSlot): 'left' | 'right' => (slot.endsWith('left') ? 'left' : 'right');

/** मिलाया हुआ नतीजा, जिस तरह का भी हो */
export type SlotResult = HandPhotoAnalysisResponse | AngoothaAnalysisResult | SamudrikaPhotoAnalysisResult;

export function completenessOf(slot: PhotoSlot, r?: SlotResult | null): PhotoCompleteness {
  const kind = slotKind(slot);
  if (kind === 'palm') return palmCompleteness(r as HandPhotoAnalysisResponse | undefined);
  if (kind === 'thumb') return thumbCompleteness(r as AngoothaAnalysisResult | undefined);
  return faceCompleteness(r as SamudrikaPhotoAnalysisResult | undefined);
}

/** इस बार खुली ऐप में दी गई फ़ोटो बड़े आकार में, ताकि पेज पर साफ़ दिखे; सेव सिर्फ़ छोटी तस्वीर होती है */
const fullPhotos = new Map<string, { dataUrl: string; geometry: HandGeometryResult | null }>();
export const fullPhotoOf = (thumbnail: string) => fullPhotos.get(thumbnail);
const keepFull = (thumbnail: string, dataUrl: string, geometry: HandGeometryResult | null = null) => {
  fullPhotos.set(thumbnail, { dataUrl, geometry });
  if (fullPhotos.size > 12) fullPhotos.delete(fullPhotos.keys().next().value!);
};

export interface CheckedPhoto {
  kind: PhotoSlot;
  thumbnail: string;
  /** फ़ोटो में हाथ/अंगूठा/चेहरा साफ़ मिला या नहीं */
  ok: boolean;
  /** हथेली साफ़ है, पर दूसरे हाथ की लगती है */
  otherHand?: boolean;
  /** कितनी फ़ोटो में हाथ/अंगूठा/चेहरा नहीं मिला, कितनी दूसरे हाथ की लगीं */
  unclear: number;
  /** धुंधली, अँधेरी या बहुत चमकीली फ़ोटो जिसे पढ़ा ही नहीं गया */
  fault?: PhotoFault;
  skippedOther: number;
  /** पढ़ी गई फ़ोटो में से जो दोहराव या बेकार निकलीं और हटा दी गईं */
  dropped?: number;
  result?: SlotResult;
  save: (profileId: string) => void;
}

const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export interface PalmPhoto {
  analysis: HandPhotoAnalysisResponse;
  geometry: HandGeometryResult | null;
  dataUrl: string;
  thumbnail: string;
  otherHand: boolean;
}

const palmSummary = (geo: HandGeometryResult | null): SavedHandPhotoReading['geometrySummary'] =>
  geo
    ? {
        element: geo.element, elementLabelHi: geo.elementLabelHi, elementLabelEn: geo.elementLabelEn,
        palmAspectRatio: geo.palmAspectRatio, digitRatio2D4D: geo.digitRatio2D4D, thumbSpreadDeg: geo.thumbSpreadDeg, handedness: geo.handedness,
      }
    : undefined;

/** फ़ोटो की लंबी भुजा में हथेली का हिस्सा; बहुत छोटी हो तो वह हथेली की फ़ोटो नहीं है */
const palmShare = (img: HTMLImageElement, g: HandGeometryResult) => {
  const [a, b] = [g.landmarks[0], g.landmarks[9]];
  return Math.hypot((a.x - b.x) * img.naturalWidth, (a.y - b.y) * img.naturalHeight) / Math.max(img.naturalWidth, img.naturalHeight);
};
const FAR = 0.15;

/** हथेली की एक या कई फ़ोटो पढ़ें; जिनमें हथेली साफ़ न हो वे छोड़ दी जाती हैं */
export async function readPalmPhotos(
  files: File[],
  side: 'auto' | 'left' | 'right',
  kundali: KundaliData,
  languageMode: AppLanguageMode,
  onProgress?: (current: number, total: number) => void
): Promise<{ photos: PalmPhoto[]; unclear: number; fault?: PhotoFault }> {
  const photos: PalmPhoto[] = [];
  let unclear = 0;
  let fault: PhotoFault | undefined;
  const batch = files.slice(0, 20);
  for (let i = 0; i < batch.length; i++) {
    onProgress?.(i + 1, batch.length);
    const file = batch[i];
    try {
      const payload = await compressHandImage(file, 1024, 0.86);
      const img = await loadImageElement(payload.dataUrl);
      const bad = imageFault(img);
      if (bad) {
        fault ??= bad;
        unclear++;
        continue;
      }
      const geometry = await runMediaPipeHandDetection(img);
      const analysis = await analyzeHandPhotoOfflineAsync({ img, geometry, handNote: side, languageMode, kundali });
      // पहचानने वाला मॉडल चल रहा हो और हाथ न मिले (जैसे चेहरे की फ़ोटो), तो न मानें
      if (!analysis.isValidHand || (geometry === null && getOfflineEngineState() === 'ready') || (geometry && palmShare(img, geometry) < FAR)) unclear++;
      else {
        keepFull(payload.thumbnailDataUrl, payload.dataUrl, geometry);
        photos.push({
          analysis, geometry, dataUrl: payload.dataUrl, thumbnail: payload.thumbnailDataUrl,
          otherHand: side !== 'auto' && geometry !== null && geometry.handedness !== 'Unknown' && geometry.handedness.toLowerCase() !== side,
        });
      }
    } catch {
      unclear++;
    }
  }
  return { photos, unclear, fault };
}

/** मिलाई हुई हथेली किस फ़ोटो पर दिखाई जाए: वही जिससे नतीजे का आधार बना */
export function combinePalm(photos: PalmPhoto[], earlier: HandPhotoAnalysisResponse | undefined, languageMode: AppLanguageMode) {
  // पुराने इंजन के स्कैन में फ़ोटो का सार नहीं है, वे नए नतीजे में नहीं मिलाए जाते
  const all = [...photos.map((p) => p.analysis), ...(earlier?.samples ? [earlier] : [])];
  const analysis = withPlain(attachHandPlain, mergePalmPhotos(all, languageMode));
  const shown = photos.find((p) => p.analysis.linePaths === analysis.linePaths) ?? null;
  return { analysis, shown };
}

export function savePalm(profileId: string, side: 'auto' | 'left' | 'right', languageMode: AppLanguageMode, analysis: HandPhotoAnalysisResponse, photo: Pick<PalmPhoto, 'geometry' | 'thumbnail'>) {
  return saveHandPhotoReading({
    id: newId('palm'), profileId, createdAt: new Date().toISOString(), handNote: side, languageMode,
    thumbnailDataUrl: photo.thumbnail, analysis, geometrySummary: palmSummary(photo.geometry),
  });
}

/** पूरी हथेली की फ़ोटो अंगूठे की जगह न गिनी जाए */
async function showsWholeHand(img: HTMLImageElement): Promise<boolean> {
  const g = await runMediaPipeHandDetection(img);
  return g !== null && palmShare(img, g) >= FAR && [0, 5, 9, 17, 8, 12].every((i) => { const q = g.landmarks[i]; return q.x > 0 && q.x < 1 && q.y > 0 && q.y < 1; });
}

type Earlier = { result: SlotResult; thumbnail: string } | undefined;

/** कितनी हटीं; और इस बार की जो फ़ोटो दिखाई नहीं जा रही, वह मेमोरी से भी हटे */
function tidy(given: string[], shown: string, before: number, kept: number): number {
  for (const t of given) if (t !== shown) fullPhotos.delete(t);
  return Math.max(0, given.length + before - kept);
}

/** नया सेव होते ही उसी जगह के पुराने स्कैन हटें; उनकी काम की बातें नए में मिल चुकी हैं */
function replaceSaved(slot: PhotoSlot, profileId: string, save: () => void): void {
  removePhotosOf(slot, profileId);
  save();
}

/** एक जगह की एक या कई फ़ोटो। `earlier` = यहीं पहले दी हुई, जिनमें नई मिलानी हैं */
export async function checkPhotos(
  slot: PhotoSlot,
  files: File[],
  kundali: KundaliData,
  languageMode: AppLanguageMode,
  earlier?: Earlier,
  onProgress?: (current: number, total: number) => void
): Promise<CheckedPhoto> {
  const kind = slotKind(slot);
  if (kind === 'palm') return checkPalm(slot, files, kundali, languageMode, earlier, onProgress);
  const none = { kind: slot, thumbnail: '', ok: false, skippedOther: 0, save: () => undefined };
  let unclear = 0;
  let fault: PhotoFault | undefined;
  const seen: { result: AngoothaAnalysisResult | SamudrikaPhotoAnalysisResult; thumbnail: string }[] = [];
  const batch = files.slice(0, 20);
  for (let i = 0; i < batch.length; i++) {
    onProgress?.(i + 1, batch.length);
    const file = batch[i];
    try {
      const payload = await compressHandImage(file, kind === 'thumb' ? 900 : 960, 0.86);
      const img = await loadImageElement(payload.dataUrl);
      const bad = imageFault(img);
      if (bad) {
        fault ??= bad;
        unclear++;
        continue;
      }
      const face = await analyzeSamudrikaPhotoOffline({ img, scanMode: 'auto', languageMode, kundali, dismissedMoleLocations: [] }).catch(() => null);
      let result: AngoothaAnalysisResult | SamudrikaPhotoAnalysisResult | null = null;
      // चेहरा न दिखे तो पूरे शरीर की फ़ोटो भी चलती है, पर हथेली को शरीर न समझ लें
      if (kind === 'face') result = face && (face.facial.faceDetected || (face.samples?.[0].body && !(await showsWholeHand(img)))) ? face : null;
      else if (!face?.facial.faceDetected && !(await showsWholeHand(img))) {
        const thumb = await analyzeThumbprintOfflineAsync({ img, sourceMode: 'auto', thumbSide: sideOf(slot), flexibility: 'unspecified', languageMode, kundali });
        // महीन रेखाएँ न दिखें तब भी जोड़ वाली फ़ोटो काम की है
        if (thumb.isValidThumb || thumb.samples?.[0].joint) result = thumb;
      }
      if (!result) unclear++;
      else {
        keepFull(payload.thumbnailDataUrl, payload.dataUrl);
        seen.push({ result, thumbnail: payload.thumbnailDataUrl });
      }
    } catch {
      unclear++;
    }
  }
  if (seen.length === 0) return { ...none, unclear, fault };
  const before = earlier?.result.samples ? [earlier.result] : [];
  if (kind === 'thumb') {
    const list = [...seen.map((x) => x.result), ...before] as AngoothaAnalysisResult[];
    const merged = mergeThumbPhotos(list);
    const result = withPlain(attachThumbPlain, { ...merged });
    const thumbnail = seen.find((x) => (x.result as AngoothaAnalysisResult).headline === merged.headline)?.thumbnail ?? (earlier?.thumbnail || seen[0].thumbnail);
    return {
      ...none, thumbnail, ok: true, unclear, fault, result,
      dropped: tidy(seen.map((x) => x.thumbnail), thumbnail, earlier?.result.samples?.length ?? 0, result.samples?.length ?? 1),
      save: (profileId) =>
        replaceSaved(slot, profileId, () => saveAngoothaReading({ id: newId('angootha'), profileId, createdAt: new Date().toISOString(), sourceMode: 'auto', thumbSide: sideOf(slot), languageMode, thumbnailDataUrl: thumbnail, result })),
    };
  }
  const list = [...seen.map((x) => x.result), ...before] as SamudrikaPhotoAnalysisResult[];
  const merged = mergeFacePhotos(list);
  const result = withPlain(attachFacePlain, { ...merged });
  const thumbnail = seen.find((x) => (x.result as SamudrikaPhotoAnalysisResult).facial.validity === merged.facial.validity)?.thumbnail ?? (earlier?.thumbnail || seen[0].thumbnail);
  return {
    ...none, thumbnail, ok: true, unclear, fault, result,
    dropped: tidy(seen.map((x) => x.thumbnail), thumbnail, earlier?.result.samples?.length ?? 0, result.samples?.length ?? 1),
    save: (profileId) => replaceSaved(slot, profileId, () => saveSamudrikaReading({ profileId, scanMode: 'auto', languageMode, thumbnailDataUrl: thumbnail, result })),
  };
}

async function checkPalm(
  slot: PhotoSlot,
  files: File[],
  kundali: KundaliData,
  languageMode: AppLanguageMode,
  earlier: Earlier,
  onProgress?: (current: number, total: number) => void
): Promise<CheckedPhoto> {
  const side = sideOf(slot);
  const { photos, unclear, fault } = await readPalmPhotos(files, side, kundali, languageMode, onProgress);
  const mine = photos.filter((p) => !p.otherHand);
  const use = mine.length ? mine : photos;
  if (use.length === 0) return { kind: slot, thumbnail: '', ok: false, unclear, fault, skippedOther: 0, save: () => undefined };
  const { analysis, shown } = combinePalm(use, earlier?.result as HandPhotoAnalysisResponse | undefined, languageMode);
  const thumbnail = shown?.thumbnail ?? (earlier?.thumbnail || use[0].thumbnail);
  return {
    kind: slot, thumbnail, ok: true, otherHand: mine.length === 0, unclear, fault, skippedOther: photos.length - use.length, result: analysis,
    dropped: tidy(photos.map((p) => p.thumbnail), thumbnail, earlier?.result.samples?.length ?? 0, analysis.samples?.length ?? 1) - (photos.length - use.length),
    save: (profileId) => replaceSaved(slot, profileId, () => savePalm(profileId, side, languageMode, analysis, { geometry: (shown ?? use[0]).geometry, thumbnail })),
  };
}

/** इस व्यक्ति की इस जगह की सेव फ़ोटो (सबसे नई), पूरी हो या अधूरी */
export function savedPhotoOf(slot: PhotoSlot, profileId: string): { id: string; thumbnail: string; result: SlotResult } | null {
  const kind = slotKind(slot);
  if (kind === 'palm') {
    const r = savedPalms(profileId)[sideOf(slot)];
    return r ? { id: r.id, thumbnail: r.thumbnailDataUrl, result: r.analysis } : null;
  }
  const r = kind === 'thumb' ? savedThumbs(profileId)[sideOf(slot)] : loadSamudrikaReadings(profileId)[0];
  return r ? { id: r.id, thumbnail: r.thumbnailDataUrl, result: r.result } : null;
}

/** इस व्यक्ति के इस जगह के सारे स्कैन हटाएँ, ताकि कोई पुराना स्कैन वापस न लग जाए। */
export function removePhotosOf(slot: PhotoSlot, profileId: string): void {
  const kind = slotKind(slot);
  const side = sideOf(slot);
  if (kind === 'palm') loadHandPhotoReadings(profileId).filter((r) => palmSideOf(r) === side).forEach((r) => deleteHandPhotoReading(r.id, profileId));
  else if (kind === 'thumb') loadAngoothaReadings(profileId).filter((r) => thumbSideOf(r) === side).forEach((r) => deleteAngoothaReading(r.id, profileId));
  else loadSamudrikaReadings(profileId).forEach((r) => deleteSamudrikaReading(r.id, profileId));
}

export const ALL_SLOTS: PhotoSlot[] = ['palm-left', 'palm-right', 'thumb-left', 'thumb-right', 'face'];
export const hasAnyPhoto = (profileId: string) => ALL_SLOTS.some((slot) => savedPhotoOf(slot, profileId) !== null);

export function removeAllPhotosOf(profileId: string): void {
  ALL_SLOTS.forEach((slot) => removePhotosOf(slot, profileId));
}
