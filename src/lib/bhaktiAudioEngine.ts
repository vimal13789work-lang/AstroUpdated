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

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function base64WavToObjectUrl(base64: string, mimeType = 'audio/wav'): string {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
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

  const objectUrl = base64WavToObjectUrl(
    data.audioBase64,
    data.mimeType || 'audio/wav'
  );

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
