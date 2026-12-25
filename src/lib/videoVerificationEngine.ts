/**
 * वीडियो वेरिफिकेशन इंजन: हथेली, अंगूठा और चेहरा, तीनों की जाँच का एक ही दरवाज़ा।
 *
 * बताना होता है कि क्या जाँचना है (`slot`), और फ़ोटो, वीडियो या दोनों देने होते हैं। वीडियो को वक़्त के हिस्सों में
 * बाँटकर हर हिस्से का सबसे साफ़ फ़्रेम चुना जाता है, फिर हर फ़्रेम की जाँच ठीक वैसे ही होती है जैसे फ़ोटो की:
 * वही सूची, और सब कुछ मिले बिना नतीजा नहीं। सब इसी डिवाइस पर होता है।
 */
import type { AppLanguageMode } from './i18n';
import type { KundaliData } from './vedicKundali';
import { checkPhotos, type CheckedPhoto, type PhotoSlot, type SlotResult } from './scanPhoto';

export const VIDEO_ENGINE_NAME = { hi: 'वीडियो वेरिफिकेशन इंजन', en: 'Video Verification Engine' } as const;

export interface VerifyProgress {
  phase: 'extracting-video' | 'analyzing-image';
  current: number;
  total: number;
  media: 'video' | 'image';
}

/** एक वीडियो से ज़्यादा से ज़्यादा इतने फ़्रेम; ये एक-दूसरे से अलग वक़्त के होते हैं */
export const VIDEO_FRAMES = 6;
/** सबसे साफ़ फ़्रेम के मुक़ाबले इससे धुंधला फ़्रेम नहीं लिया जाता */
const MIN_SHARE = 0.45;
const MAX_SECONDS = 20;

export const isVideo = (f: { type: string; name?: string }) => f.type.startsWith('video/') || (!f.type && /\.(mp4|mov|webm|3gp|m4v)$/i.test(f.name ?? ''));

/** धुंधली तस्वीर में पड़ोसी पिक्सेल लगभग बराबर होते हैं; साफ़ में बारीक फ़र्क़ बना रहता है। बीच के हिस्से पर नापते हैं। */
export function sharpnessOf(gray: ArrayLike<number>, w: number, h: number): number {
  let sum = 0;
  let sq = 0;
  let n = 0;
  for (let y = Math.max(1, Math.round(h * 0.15)); y < Math.min(h - 1, h * 0.85); y++) {
    for (let x = Math.max(1, Math.round(w * 0.15)); x < Math.min(w - 1, w * 0.85); x++) {
      const i = y * w + x;
      const v = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      sum += v;
      sq += v * v;
      n++;
    }
  }
  return n ? sq / n - (sum / n) ** 2 : 0;
}

/** वक़्त के बराबर हिस्से, हर हिस्से का सबसे साफ़ फ़्रेम; बहुत धुंधले छोड़ दिए जाते हैं */
export function chooseFrames<T extends { t: number; sharp: number }>(frames: T[], want = VIDEO_FRAMES): T[] {
  if (frames.length === 0) return [];
  const from = Math.min(...frames.map((f) => f.t));
  const span = Math.max(...frames.map((f) => f.t)) - from || 1;
  const best = new Map<number, T>();
  for (const f of frames) {
    const part = Math.min(want - 1, Math.floor(((f.t - from) / span) * want));
    const now = best.get(part);
    if (!now || f.sharp > now.sharp) best.set(part, f);
  }
  const top = Math.max(...frames.map((f) => f.sharp));
  return [...best.values()].filter((f) => f.sharp >= top * MIN_SHARE).sort((a, b) => a.t - b.t);
}

const PROBE = 480;

/** चलते वीडियो या कैमरे से फ़्रेम जमा करता है; हर हिस्से का सिर्फ़ सबसे साफ़ फ़्रेम याद रखता है ताकि मेमोरी न भरे */
export class FrameCollector {
  private kept = new Map<number, { t: number; sharp: number; canvas: HTMLCanvasElement }>();
  private probe = document.createElement('canvas');
  /** partSeconds: एक हिस्सा कितने सेकंड का */
  constructor(private partSeconds: number) {}

  offer(video: HTMLVideoElement, t: number): void {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;
    // बीच का हिस्सा असली बारीकी पर नापें; पूरा फ़्रेम छोटा करने से धुंध छिप जाती है
    const side = Math.min(PROBE, vw, vh);
    this.probe.width = side;
    this.probe.height = side;
    const ctx = this.probe.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, side, side);
    const { data } = ctx.getImageData(0, 0, side, side);
    const gray = new Float32Array(side * side);
    for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    const sharp = sharpnessOf(gray, side, side);
    const part = Math.floor(t / this.partSeconds);
    const now = this.kept.get(part);
    if (now && now.sharp >= sharp) return;
    const canvas = now?.canvas ?? document.createElement('canvas');
    const scale = Math.min(1, 1920 / Math.max(vw, vh));
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    this.kept.set(part, { t, sharp, canvas });
  }

  async files(): Promise<File[]> {
    const out: File[] = [];
    for (const f of chooseFrames([...this.kept.values()])) {
      const blob = await new Promise<Blob | null>((ok) => f.canvas.toBlob(ok, 'image/jpeg', 0.93));
      if (blob) out.push(new File([blob], `frame-${f.t.toFixed(1)}.jpg`, { type: 'image/jpeg' }));
    }
    return out;
  }
}

const once = (el: HTMLVideoElement, event: string, ms: number) =>
  new Promise<void>((ok, fail) => {
    const done = (err?: Error) => {
      clearTimeout(timer);
      el.removeEventListener(event, good);
      el.removeEventListener('error', bad);
      if (err) fail(err);
      else ok();
    };
    const good = () => done();
    const bad = () => done(new Error('video'));
    const timer = setTimeout(() => done(new Error('video timeout')), ms);
    el.addEventListener(event, good);
    el.addEventListener('error', bad);
  });

/** रिकॉर्ड किया हुआ वीडियो → साफ़ फ़्रेम। वीडियो न खुले तो error */
export async function framesFromVideo(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<File[]> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    onProgress?.(0, 1);
    const ready = once(video, 'loadeddata', 20000);
    video.src = url;
    video.load();
    await ready;
    if (!Number.isFinite(video.duration)) {
      // कुछ कैमरे अवधि नहीं लिखते; आख़िर तक जाने पर पता चलती है
      const seen = once(video, 'seeked', 8000);
      video.currentTime = 1e6;
      await seen;
    }
    const length = Math.min(MAX_SECONDS, Number.isFinite(video.duration) ? video.duration : video.currentTime);
    const collector = new FrameCollector(Math.max(0.05, length / VIDEO_FRAMES + 0.001));
    const steps = Math.min(48, Math.max(6, Math.round(length * 5)));
    for (let i = 0; i < steps; i++) {
      onProgress?.(i + 1, steps);
      const t = ((i + 0.5) / steps) * length;
      const at = once(video, 'seeked', 8000);
      video.currentTime = t;
      await at;
      collector.offer(video, t);
    }
    return await collector.files();
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

/**
 * जो जाँचना है वह `slot` में: बाईं/दाईं हथेली, बायाँ/दायाँ अंगूठा या चेहरा।
 * `earlier` = यहीं पहले दी हुई फ़ोटो या वीडियो, जिनमें नई मिलानी हैं।
 */
export async function verify(
  slot: PhotoSlot,
  files: File[],
  kundali: KundaliData,
  languageMode: AppLanguageMode,
  earlier?: { result: SlotResult; thumbnail: string },
  onProgress?: (progress: VerifyProgress) => void
): Promise<CheckedPhoto> {
  const pictures: File[] = [];
  let fromVideo = 0;
  const hasVideo = files.some(isVideo);
  for (const f of files) {
    if (isVideo(f)) {
      const frames = await framesFromVideo(f, (current, total) =>
        onProgress?.({ phase: 'extracting-video', current, total, media: 'video' })
      );
      fromVideo += frames.length;
      pictures.push(...frames);
    } else pictures.push(f);
  }
  const checked = await checkPhotos(slot, pictures, kundali, languageMode, earlier, (current, total) =>
    onProgress?.({
      phase: 'analyzing-image',
      current,
      total,
      media: hasVideo ? 'video' : 'image',
    })
  );
  // वीडियो के कुछ फ़्रेम छूटना आम बात है; उसकी सूचना से उलझन होगी
  return fromVideo > 0 && checked.ok ? { ...checked, unclear: 0, skippedOther: 0 } : checked;
}
