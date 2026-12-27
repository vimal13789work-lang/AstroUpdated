/**
 * फ़ोटो पूरी हुईं या नहीं: हथेली, अंगूठे और चेहरे की पक्की सूची।
 * सूची का हर ज़रूरी हिस्सा साफ़ मिले तभी नतीजा माना जाता है; नहीं तो बताया जाता है कि अगली फ़ोटो कैसी चाहिए।
 */
import type { HandPhotoAnalysisResponse, PalmPart } from './handPhotoEngine';
import type { AngoothaAnalysisResult } from './angoothaPhotoEngine';
import type { SamudrikaPhotoAnalysisResult } from './samudrikaPhotoEngine';

export interface PhotoPart {
  id: string;
  hi: string;
  en: string;
  done: boolean;
  /** कई साफ़ फ़ोटो में भी न दिखी, इसलिए मान लिया कि यह हल्की है या है ही नहीं */
  faint?: boolean;
  /** ज़रूरी नहीं, हो तो और अच्छा */
  extra?: boolean;
  askHi: string;
  askEn: string;
}

export interface PhotoCompleteness {
  parts: PhotoPart[];
  complete: boolean;
  /** कितनी फ़ोटो मिल चुकी हैं */
  count: number;
  /** अगली फ़ोटो कैसी चाहिए */
  askHi: string | null;
  askEn: string | null;
}

const settle = (parts: PhotoPart[], count: number): PhotoCompleteness => {
  const next = parts.find((p) => !p.done && !p.extra);
  return { parts, count, complete: count > 0 && !next, askHi: next?.askHi ?? null, askEn: next?.askEn ?? null };
};

/** ये रेखाएँ हर हाथ में होती हैं (बहुत कम हाथों में नहीं); इतनी पास की साफ़ फ़ोटो में भी न दिखें तो हल्की मानें */
const TRIES: Partial<Record<PalmPart, number>> = { heart: 4, head: 4, life: 4, fate: 2, sun: 2 };
const PALM_PARTS: Omit<PhotoPart, 'done' | 'faint'>[] = [
  { id: 'fingers', hi: 'पाँचों उँगलियाँ', en: 'All fingers', askHi: 'पूरी हथेली उँगलियों के सिरे तक फ़ोटो में आए।', askEn: 'Get the whole palm in, up to the fingertips.' },
  { id: 'thumb', hi: 'अंगूठे वाला हिस्सा', en: 'Thumb side', askHi: 'अंगूठा खोलकर रखें, पूरा अंगूठा फ़ोटो में आए।', askEn: 'Open the thumb out and keep all of it in the photo.' },
  { id: 'heart', hi: 'हृदय रेखा', en: 'Heart line', askHi: 'उँगलियों के ठीक नीचे वाली रेखा साफ़ नहीं आई। हथेली सीधी रखकर, खिड़की की रोशनी में पास से लें।', askEn: 'The line just under the fingers is not clear. Hold the palm flat, near a window, and come closer.' },
  { id: 'head', hi: 'मस्तिष्क रेखा', en: 'Head line', askHi: 'हथेली के बीच की आड़ी रेखा साफ़ नहीं आई। हथेली पूरी खोलकर, पास से लें।', askEn: 'The line across the middle is not clear. Open the palm fully and come closer.' },
  { id: 'life', hi: 'जीवन रेखा', en: 'Life line', askHi: 'अंगूठे के चारों ओर वाली रेखा साफ़ नहीं आई। अंगूठा थोड़ा बाहर खोलकर लें।', askEn: 'The line around the thumb is not clear. Open the thumb out a little.' },
  { id: 'fate', hi: 'भाग्य रेखा', en: 'Fate line', askHi: 'हथेली के बीच की खड़ी रेखा नहीं मिली। रोशनी एक तरफ़ से आए, ऐसे एक फ़ोटो और दें।', askEn: 'The upright line in the middle was not found. Give one more photo with light from one side.' },
  { id: 'sun', hi: 'सूर्य रेखा', en: 'Sun line', askHi: 'अनामिका के नीचे वाली खड़ी रेखा नहीं मिली। रोशनी एक तरफ़ से आए, ऐसे एक फ़ोटो और दें।', askEn: 'The upright line under the ring finger was not found. Give one more photo with light from one side.' },
];

export function palmCompleteness(a?: Pick<HandPhotoAnalysisResponse, 'samples'> | null): PhotoCompleteness {
  const samples = a?.samples ?? [];
  const close = samples.filter((s) => s.close).length;
  const again: PhotoPart = {
    id: 'again', hi: 'दूसरी फ़ोटो से मिलान', en: 'Checked with a second photo', done: samples.length >= 2,
    askHi: 'इसी हाथ की एक और साफ़ फ़ोटो दें। नतीजा वही बताया जाता है जो सब फ़ोटो में हो।', askEn: 'Give one more clear photo of the same hand. Only what is in every photo is reported.',
  };
  return settle(
    [...PALM_PARTS.map((p) => {
      const seen = samples.some((s) => s.clear.includes(p.id as PalmPart));
      const tries = TRIES[p.id as PalmPart];
      const faint = !seen && tries !== undefined && close >= tries;
      return { ...p, done: seen || faint, faint };
    }), again],
    samples.length
  );
}

export function thumbCompleteness(a?: Pick<AngoothaAnalysisResult, 'samples'> | null): PhotoCompleteness {
  const samples = a?.samples ?? [];
  const clear = samples.filter((s) => s.ridges);
  const votes = new Map<string, number>();
  for (const s of clear) votes.set(s.pattern, (votes.get(s.pattern) ?? 0) + 1);
  const best = Math.max(0, ...votes.values());
  return settle(
    [
      { id: 'ridges', hi: 'महीन रेखाएँ', en: 'Fine ridges', done: clear.length > 0, askHi: 'अंगूठे के अंदर वाली तरफ़ (नाखून वाली नहीं) की महीन रेखाएँ नहीं दिखीं। बहुत पास से, साफ़ फ़ोकस में लें; या स्याही की छाप की फ़ोटो दें।', askEn: 'The fine ridges on the inner side (not the nail side) are not visible. Come very close with sharp focus, or give a photo of an ink print.' },
      { id: 'sure', hi: 'छाप का पैटर्न पक्का', en: 'Pattern confirmed', done: best >= 2 && best > clear.length / 2, askHi: 'छाप चक्र है, शंख है या सीप, यह पक्का करने के लिए उसी अंगूठे की एक और पास की फ़ोटो दें।', askEn: 'Give one more close-up of the same thumb to confirm the pattern.' },
      { id: 'tip', hi: 'अंगूठे का सिरा', en: 'Thumb tip', done: samples.some((s) => s.tip), askHi: 'अंगूठे का सिरा कट गया है। पूरा सिरा फ़ोटो में आए।', askEn: 'The tip is cut off. Keep the whole tip in the photo.' },
      { id: 'joint', hi: 'बीच का जोड़ और यव', en: 'Middle joint', done: samples.some((s) => s.joint), askHi: 'एक फ़ोटो थोड़ी दूर से दें, जिसमें अंगूठा बीच के जोड़ के नीचे तक दिखे।', askEn: 'Give one photo from a little further back, showing the thumb to below the middle joint.' },
    ],
    samples.length
  );
}

/** सामने की फ़ोटो: सीधा चेहरा, सहज भाव, ठीक रोशनी, काफ़ी पास */
export const isFrontFace = (s: NonNullable<SamudrikaPhotoAnalysisResult['samples']>[number]) =>
  Math.abs(s.yaw) <= 12 && Math.abs(s.pitch) <= 15 && s.neutral >= 60 && s.light >= 45 && !s.glare && s.width >= 110;

export function faceCompleteness(a?: Pick<SamudrikaPhotoAnalysisResult, 'samples'> | null): PhotoCompleteness {
  const samples = a?.samples ?? [];
  const front = samples.filter(isFrontFace);
  const turned = (dir: 1 | -1) => samples.some((s) => s.width >= 80 && s.yaw * dir >= 15 && s.yaw * dir <= 60);
  const hairline = front.some((s) => s.hairline);
  return settle(
    [
      { id: 'front', hi: 'सामने से', en: 'Front', done: front.length > 0, askHi: 'सीधे कैमरे में देखें, चश्मा उतारें, मुँह बंद और सहज रखें; रोशनी सामने से हो।', askEn: 'Look straight at the camera without glasses, relaxed, mouth closed, light from the front.' },
      { id: 'forehead', hi: 'पूरा माथा', en: 'Full forehead', done: hairline || front.length >= 3, faint: !hairline && front.length >= 3, askHi: 'माथे से बाल हटाकर सामने से एक फ़ोटो और दें।', askEn: 'Move the hair off your forehead and give one more front photo.' },
      { id: 'side1', hi: 'एक तरफ़ का गाल', en: 'One side', done: turned(1) || turned(-1), askHi: 'चेहरा थोड़ा एक तरफ़ घुमाएँ, ताकि एक गाल पूरा दिखे।', askEn: 'Turn a little to one side so that cheek shows fully.' },
      { id: 'side2', hi: 'दूसरी तरफ़ का गाल', en: 'Other side', done: turned(1) && turned(-1), askHi: 'अब चेहरा थोड़ा दूसरी तरफ़ घुमाएँ, ताकि दूसरा गाल दिखे।', askEn: 'Now turn a little to the other side.' },
      { id: 'body', hi: 'पूरा शरीर (चाहें तो)', en: 'Full body (optional)', extra: true, done: samples.some((s) => s.body), askHi: 'चाहें तो खड़े होकर पूरे शरीर की फ़ोटो भी दें।', askEn: 'You may also add a standing full-body photo.' },
    ],
    samples.length
  );
}

/** जो हिस्से अभी बाकी हैं, उनके लिए अब तक की कोशिशें भी गिनी जाती हैं; वरना हटाई फ़ोटो से गिनती पीछे चली जाए */
const progress = (c: PhotoCompleteness) => c.parts.map((p) => (p.done ? (p.faint ? 'f' : 'd') : '-')).join('');
export const palmProgress = (samples: NonNullable<HandPhotoAnalysisResponse['samples']>) => {
  const c = palmCompleteness({ samples });
  const waiting = c.parts.filter((p) => !p.done).map((p) => TRIES[p.id as PalmPart] ?? 0);
  return `${progress(c)}${Math.min(Math.max(0, ...waiting), samples.filter((s) => s.close).length)}`;
};
export const thumbProgress = (samples: NonNullable<AngoothaAnalysisResult['samples']>) => progress(thumbCompleteness({ samples }));
export const faceProgress = (samples: NonNullable<SamudrikaPhotoAnalysisResult['samples']>) => {
  const c = faceCompleteness({ samples });
  return `${progress(c)}${c.parts[1].done ? '' : samples.filter(isFrontFace).length}`;
};
