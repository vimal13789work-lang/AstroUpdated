export type GeminiTtsVoiceId = 'Kore' | 'Charon' | 'Zephyr';
export type GeminiTtsMode = 'dasha' | 'bhakti' | 'sankalp' | 'acharya' | 'katha';

export interface WeightedTimelineSegment {
  index: number;
  startRatio: number; // 0..1
  endRatio: number; // 0..1
}

export interface AudioRecitationChunk {
  chunkIndex: number;
  scriptText: string;
  globalLineIndices: number[];
  lineTimeline: WeightedTimelineSegment[];
}

export const DEVOTIONAL_VOICE_OPTIONS: {
  id: GeminiTtsVoiceId;
  labelHi: string;
}[] = [
  { id: 'Kore', labelHi: 'सौम्य स्वर' },
  { id: 'Charon', labelHi: 'धीर पंडित स्वर' },
  { id: 'Zephyr', labelHi: 'मधुर स्वर' },
];

// Client-side session cache of generated WAV Object URLs (avoids redundant TTS requests)
const clientAudioUrlCache = new Map<string, string>();
const PERSISTENT_AUDIO_CACHE_NAME = 'astropi-bhakti-audio-v1';

function hashAudioKey(input: string): string {
  // Simple FNV-1a 64-bit style hex tag for valid CacheStorage URL keys
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

async function readPersistentAudioBlob(cacheKey: string): Promise<Blob | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(PERSISTENT_AUDIO_CACHE_NAME);
    const req = new Request(`https://astropi.local/audio-cache/${hashAudioKey(cacheKey)}`);
    const hit = await cache.match(req);
    if (!hit) return null;
    const blob = await hit.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

async function writePersistentAudioBlob(cacheKey: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(PERSISTENT_AUDIO_CACHE_NAME);
    const req = new Request(`https://astropi.local/audio-cache/${hashAudioKey(cacheKey)}`);
    const res = new Response(blob, {
      headers: {
        'Content-Type': blob.type || 'audio/wav',
        'X-Cached-At': String(Date.now()),
      },
    });
    await cache.put(req, res);
  } catch {
    // Quota or private browsing restrictions — safely ignore
  }
}

export async function clearPersistentBhaktiAudioCache(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    await window.caches.delete(PERSISTENT_AUDIO_CACHE_NAME);
  } catch {
    // ignore
  }
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function base64WavToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Estimates relative spoken duration weight for a Sanskrit/Hindi verse line
 * based on character count plus natural pause weights at danda / commas.
 */
function estimateSpokenWeight(line: string): number {
  const clean = line.trim();
  if (!clean) return 2;
  const doubleDandas = (clean.match(/॥/g) ?? []).length;
  const singleDandas = (clean.match(/।/g) ?? []).length;
  const commas = (clean.match(/[,;—–-]/g) ?? []).length;
  const charCount = clean.replace(/\s+/g, '').length;
  return Math.max(6, charCount + doubleDandas * 7 + singleDandas * 4 + commas * 2.5);
}

export function buildWeightedTimeline(lines: string[]): WeightedTimelineSegment[] {
  if (lines.length === 0) return [];
  const weights = lines.map(estimateSpokenWeight);
  const total = weights.reduce((acc, w) => acc + w, 0) || 1;
  let cursor = 0;

  return weights.map((w, idx) => {
    const startRatio = cursor / total;
    cursor += w;
    const endRatio = idx === weights.length - 1 ? 1 : cursor / total;
    return { index: idx, startRatio, endRatio };
  });
}

/**
 * Refines line timeline ratios using actual decoded audio RMS pause detection:
 * searches within +/- 18% around each weighted prior boundary for the deepest RMS energy valley.
 */
export function refineTimelineWithAudioBuffer(
  audioBuffer: { duration: number; sampleRate: number; getChannelData: (ch: number) => Float32Array },
  lines: string[]
): WeightedTimelineSegment[] {
  const prior = buildWeightedTimeline(lines);
  if (prior.length <= 1 || !audioBuffer || audioBuffer.duration <= 0) return prior;

  const pcm = audioBuffer.getChannelData(0);
  const frameLen = Math.max(1, Math.floor(audioBuffer.sampleRate * 0.04)); // 40ms frames
  const frameCount = Math.floor(pcm.length / frameLen);
  if (frameCount < prior.length * 2) return prior;

  const rms = new Float32Array(frameCount);
  let maxRms = 0;
  for (let f = 0; f < frameCount; f++) {
    const offset = f * frameLen;
    let sumSq = 0;
    for (let i = 0; i < frameLen; i++) {
      const s = pcm[offset + i];
      sumSq += s * s;
    }
    const r = Math.sqrt(sumSq / frameLen);
    rms[f] = r;
    if (r > maxRms) maxRms = r;
  }
  if (maxRms <= 1e-5) return prior;

  const refined: WeightedTimelineSegment[] = prior.map((s) => ({ ...s }));
  const silenceCutoff = maxRms * 0.14;

  for (let i = 0; i < prior.length - 1; i++) {
    const targetRatio = prior[i].endRatio;
    const prevGuard = i === 0 ? 0.02 : refined[i - 1].endRatio + 0.015;
    const nextGuard = (i + 1 < prior.length ? prior[i + 1].endRatio : 1) - 0.015;
    const loRatio = Math.max(prevGuard, targetRatio - 0.16);
    const hiRatio = Math.min(nextGuard, targetRatio + 0.16);
    const loFrame = Math.max(0, Math.floor(loRatio * frameCount));
    const hiFrame = Math.min(frameCount - 1, Math.floor(hiRatio * frameCount));

    let bestFrame = Math.round(targetRatio * frameCount);
    let bestScore = Infinity;

    for (let f = loFrame; f <= hiFrame; f++) {
      const r = rms[f];
      const distPenalty = Math.abs(f / frameCount - targetRatio) * maxRms * 0.45;
      const effectiveEnergy = (r <= silenceCutoff ? r * 0.4 : r) + distPenalty;
      if (effectiveEnergy < bestScore) {
        bestScore = effectiveEnergy;
        bestFrame = f;
      }
    }

    const snappedRatio = bestFrame / frameCount;
    refined[i].endRatio = snappedRatio;
    refined[i + 1].startRatio = snappedRatio;
  }
  refined[refined.length - 1].endRatio = 1;
  return refined;
}

/**
 * Splits a list of devotional lines into TTS-safe chunks (<= maxChars)
 * while maintaining exact global line indices and weighted timing per chunk.
 */
export function buildRecitationChunks(
  lines: string[],
  maxChars = 2800
): AudioRecitationChunk[] {
  if (lines.length === 0) return [];

  const chunks: AudioRecitationChunk[] = [];
  let bucketLines: string[] = [];
  let bucketIndices: number[] = [];
  let bucketCharCount = 0;

  const flush = () => {
    if (bucketLines.length === 0) return;
    const scriptText = bucketLines.join('\n');
    const lineTimeline = buildWeightedTimeline(bucketLines);
    chunks.push({
      chunkIndex: chunks.length,
      scriptText,
      globalLineIndices: [...bucketIndices],
      lineTimeline,
    });
    bucketLines = [];
    bucketIndices = [];
    bucketCharCount = 0;
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const nextLen = bucketCharCount + trimmed.length + 1;
    if (bucketLines.length > 0 && nextLen > maxChars) {
      flush();
    }
    bucketLines.push(trimmed);
    bucketIndices.push(idx);
    bucketCharCount += trimmed.length + 1;
  });

  flush();
  return chunks;
}

export async function fetchGeminiTtsAudioUrl(params: {
  scriptHi: string;
  voiceName: GeminiTtsVoiceId;
  mode: GeminiTtsMode;
  styleHint?: string;
  signal?: AbortSignal;
}): Promise<{ objectUrl: string; cached: boolean }> {
  const cleanScript = params.scriptHi.trim().slice(0, 3800);
  const cacheKey = `${params.voiceName}|${params.mode}|${cleanScript}`;
  const existing = clientAudioUrlCache.get(cacheKey);
  if (existing) {
    return { objectUrl: existing, cached: true };
  }

  // Check persistent Cache API before hitting network (supports offline replay across reloads)
  const persistentBlob = await readPersistentAudioBlob(cacheKey);
  if (persistentBlob) {
    const restoredUrl = URL.createObjectURL(persistentBlob);
    clientAudioUrlCache.set(cacheKey, restoredUrl);
    return { objectUrl: restoredUrl, cached: true };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('OFFLINE_MODE');
  }

  const timeoutController = new AbortController();
  const timer = window.setTimeout(() => timeoutController.abort(), 15000);
  const onCallerAbort = () => timeoutController.abort();
  if (params.signal) {
    if (params.signal.aborted) {
      window.clearTimeout(timer);
      throw new DOMException('Aborted', 'AbortError');
    }
    params.signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  let res: Response;
  try {
    res = await fetch('/api/dasha-phala-audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: timeoutController.signal,
      body: JSON.stringify({
        scriptHi: cleanScript,
        voiceName: params.voiceName,
        mode: params.mode,
        styleHint: params.styleHint,
      }),
    });
  } finally {
    window.clearTimeout(timer);
    if (params.signal) {
      params.signal.removeEventListener('abort', onCallerAbort);
    }
  }

  const rawText = await res.text();
  let data: {
    audioBase64?: string;
    mimeType?: string;
    cached?: boolean;
    error?: string;
  } = {};
  try {
    data = rawText ? (JSON.parse(rawText) as typeof data) : {};
  } catch {
    throw new Error(
      'ऑडियो सेवा अभी अस्थायी रूप से व्यस्त है। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
    );
  }

  if (!res.ok || !data.audioBase64) {
    throw new Error(
      data.error || 'ऑडियो पाठ तैयार करने में अस्थायी त्रुटि आई। कृपया पुनः प्रयास करें।'
    );
  }

  const audioBlob = base64WavToBlob(
    data.audioBase64,
    data.mimeType || 'audio/wav'
  );
  await writePersistentAudioBlob(cacheKey, audioBlob);
  const objectUrl = URL.createObjectURL(audioBlob);

  // Bound client session cache
  if (clientAudioUrlCache.size >= 24) {
    const oldestKey = clientAudioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = clientAudioUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      clientAudioUrlCache.delete(oldestKey);
    }
  }
  clientAudioUrlCache.set(cacheKey, objectUrl);

  return { objectUrl, cached: Boolean(data.cached) };
}

/**
 * Whisper-soft 136.1 Hz Om Tanpura harmonic drone (Sa-Pa-Sa) using browser Web Audio API.
 */
export class DevotionalTanpuraDrone {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private isStarted = false;

  start(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') void this.ctx.resume();

      if (!this.isStarted) {
        const ctx = this.ctx;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, ctx.currentTime);

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(650, ctx.currentTime);

        const partials: { freq: number; type: OscillatorType; gain: number }[] = [
          { freq: 136.1, type: 'sine', gain: 0.5 },
          { freq: 204.15, type: 'triangle', gain: 0.24 },
          { freq: 272.2, type: 'sine', gain: 0.18 },
        ];

        for (const p of partials) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = p.type;
          osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
          g.gain.setValueAtTime(p.gain, ctx.currentTime);
          osc.connect(g);
          g.connect(lowpass);
          osc.start();
          this.oscillators.push(osc);
        }

        lowpass.connect(master);
        master.connect(ctx.destination);
        this.masterGain = master;
        this.isStarted = true;
      }

      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.linearRampToValueAtTime(0.18, now + 0.8);
      }
    } catch {
      // ignore autoplay restriction
    }
  }

  fadeOut(): void {
    if (!this.masterGain || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    } catch {
      // ignore
    }
  }

  dispose(): void {
    try {
      for (const osc of this.oscillators) {
        osc.stop();
        osc.disconnect();
      }
      this.oscillators = [];
      if (this.ctx) {
        void this.ctx.close();
        this.ctx = null;
      }
      this.masterGain = null;
      this.isStarted = false;
    } catch {
      // ignore
    }
  }
}

/**
 * Standard browser-native SpeechSynthesis fallback for Sanskrit/Hindi text.
 * Automatically activates if Gemini TTS is unavailable (e.g. offline or no API key set).
 */
export function playDeviceSpeechFallback(params: {
  text: string;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err?: unknown) => void;
}): (() => void) | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  try {
    window.speechSynthesis.cancel();
    const cleanText = params.text.replace(/[\n\r]+/g, ' ').trim();
    if (!cleanText) return null;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = params.lang || 'hi-IN';
    utterance.rate = 0.88; // Reverent, clear cadence for Vedic recitation
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const match =
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
      voices.find((v) => v.lang.toLowerCase().includes('in'));
    if (match) {
      utterance.voice = match;
    }

    utterance.onstart = () => params.onStart?.();
    utterance.onend = () => params.onEnd?.();
    utterance.onerror = (e) => {
      if (e.error === 'canceled' || e.error === 'interrupted') return;
      params.onError?.(e);
    };

    window.speechSynthesis.speak(utterance);

    return () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    };
  } catch (err) {
    params.onError?.(err);
    return null;
  }
}
