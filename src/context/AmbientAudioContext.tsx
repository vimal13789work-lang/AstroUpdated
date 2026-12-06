import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { BehaviourCheckInEntry } from '../lib/vedicBehaviour';
import { formatDateParam } from '../lib/appRouter';

export type SoundscapePresetId =
  | 'vedic-chants'
  | 'temple-bells'
  | 'rain'
  | 'tanpura'
  | 'ganga-jal';

export interface SoundscapePresetMeta {
  id: SoundscapePresetId;
  nameHi: string;
  nameEn: string;
  descHi: string;
  descEn: string;
  icon: string;
  colorClass: string;
}

export const SADHANA_SOUNDSCAPES: SoundscapePresetMeta[] = [
  {
    id: 'vedic-chants',
    nameHi: 'वैदिक ॐ व मंत्र गूँज',
    nameEn: 'Subtle Vedic Chants',
    descHi: '136.1 Hz ॐ नाद व सौम्य स्वर-गुंजन — गहन एकाग्रता व मनःशांति हेतु',
    descEn: 'Soft 136.1 Hz Om choir & warm formant harmonics for centered focus',
    icon: 'self_improvement',
    colorClass: 'text-amber-700 dark:text-amber-300 bg-amber-500/12',
  },
  {
    id: 'temple-bells',
    nameHi: 'मन्दिर घण्टा व कांस्य नाद',
    nameEn: 'Temple Bells',
    descHi: 'सौम्य आधार स्वर के साथ मन्दिर घण्टे व कांस्य पात्र की शांत अनुगूँज',
    descEn: 'Spaced resonant bronze temple chimes over a quiet harmonic bed',
    icon: 'notifications_active',
    colorClass: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/12',
  },
  {
    id: 'rain',
    nameHi: 'पावन वर्षा ध्वनि',
    nameEn: 'Sacred Rain (Varsha)',
    descHi: 'संयमित वर्षा प्रवाह — गहन कार्य (Deep Work) व बाहरी शोर रोकने हेतु श्रेष्ठ',
    descEn: 'Soft steady rainfall & gentle mist masking distractions in deep work',
    icon: 'rainy',
    colorClass: 'text-sky-700 dark:text-sky-300 bg-sky-500/12',
  },
  {
    id: 'tanpura',
    nameHi: 'वैदिक तन्पूरा श्रुति',
    nameEn: 'Vedic Tanpura Drone',
    descHi: 'शास्त्रीय षड्ज-पंचम श्रुति — जप, स्वाध्याय व धीर कार्य-प्रवाह के लिए',
    descEn: 'Classical Sa-Pa acoustic drone ideal for study, japa, and flow',
    icon: 'music_note',
    colorClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12',
  },
  {
    id: 'ganga-jal',
    nameHi: 'भागीरथी गंगा प्रवाह',
    nameEn: 'Ganga Stream Flow',
    descHi: 'हिमालयी अविरल जल धारा — चित्त की चंचलता शांत करने वाला नाद',
    descEn: 'Gentle Himalayan river current to soothe an overactive mind',
    icon: 'water_drop',
    colorClass: 'text-teal-700 dark:text-teal-300 bg-teal-500/12',
  },
];

export interface FocusEnergyLinkState {
  focus: number; // 1..5
  energy: number; // 1..5
  hasUserLog: boolean;
  isTodayLog: boolean;
  sourceDateKey: string | null;
  adaptiveVolume: number; // 15..85
  recommendedPreset: SoundscapePresetId;
  modeLabelEn: string;
  modeLabelHi: string;
  rationaleEn: string;
  rationaleHi: string;
}

const STORAGE_SOUNDSCAPE_PREFS_KEY = 'astropi_sadhana_soundscapes_v1';

interface StoredSoundscapePrefs {
  activePreset: SoundscapePresetId;
  autoLinkEnabled: boolean;
  manualVolume: number;
}

function loadPrefs(): StoredSoundscapePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_SOUNDSCAPE_PREFS_KEY);
    if (!raw) {
      return {
        activePreset: 'vedic-chants',
        autoLinkEnabled: true,
        manualVolume: 48,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredSoundscapePrefs>;
    const validPreset = SADHANA_SOUNDSCAPES.some((p) => p.id === parsed.activePreset)
      ? (parsed.activePreset as SoundscapePresetId)
      : 'vedic-chants';
    return {
      activePreset: validPreset,
      autoLinkEnabled: typeof parsed.autoLinkEnabled === 'boolean' ? parsed.autoLinkEnabled : true,
      manualVolume:
        typeof parsed.manualVolume === 'number'
          ? Math.max(5, Math.min(100, Math.round(parsed.manualVolume)))
          : 48,
    };
  } catch {
    return {
      activePreset: 'vedic-chants',
      autoLinkEnabled: true,
      manualVolume: 48,
    };
  }
}

export function computeAdaptiveSoundscape(
  behaviourLogs: BehaviourCheckInEntry[],
  selectedDate: Date
): FocusEnergyLinkState {
  const targetKey = formatDateParam(selectedDate);
  const matchingToday = behaviourLogs.find((entry) => entry.dateKey === targetKey);
  const latestEntry = matchingToday ?? behaviourLogs[0] ?? null;

  const rawFocus = latestEntry ? (latestEntry.actualFocus ?? latestEntry.focus) : 4;
  const rawEnergy = latestEntry ? (latestEntry.actualEnergy ?? latestEntry.energy) : 4;
  const focus = Math.max(1, Math.min(5, Math.round(rawFocus)));
  const energy = Math.max(1, Math.min(5, Math.round(rawEnergy)));

  // Deep Work Audio Ergonomics:
  // - Higher Focus (4–5): softer acoustic whisper (28–42%) so cognitive flow stays clear.
  // - Lower Focus (1–2): stronger steady masking (55–74%) to shield external distractions.
  // - Lower Energy (1–2): gentle -8% softness cap so sound stays restorative rather than intense.
  const focusMaskingBase = 74 - (focus - 1) * 11;
  const energyShift = (energy - 3) * 4;
  const adaptiveVolume = Math.max(
    15,
    Math.min(85, Math.round(focusMaskingBase + energyShift))
  );

  let recommendedPreset: SoundscapePresetId = 'vedic-chants';
  let modeLabelEn = 'Balanced Deep Work';
  let modeLabelHi = 'संतुलित गहन एकाग्रता';
  let rationaleEn =
    'Steady Focus & Energy: balanced acoustic level supporting sustained contemplation.';
  let rationaleHi =
    'संतुलित एकाग्रता व ऊर्जा: निरंतर स्वाध्याय व गहन कार्य हेतु मध्यम संतुलित ध्वनि स्तर।';

  if (focus >= 4 && energy >= 4) {
    recommendedPreset = 'rain';
    modeLabelEn = 'Deep Flow Whisper';
    modeLabelHi = 'गहन प्रवाह (सूक्ष्म स्वर)';
    rationaleEn =
      'High Focus & Energy logged: lowered to a whisper-soft masking level so deep flow stays uninterrupted.';
    rationaleHi =
      'उच्च एकाग्रता व ऊर्जा दर्ज: गहन एकाग्रता में विघ्न न हो इसलिए नाद को सूक्ष्म व कोमल स्तर पर रखा गया है।';
  } else if (focus <= 2 && energy >= 3) {
    recommendedPreset = 'rain';
    modeLabelEn = 'Distraction Shield';
    modeLabelHi = 'विक्षेप सुरक्षा (स्थिर नाद)';
    rationaleEn =
      'Lower Focus with adequate Energy: raised steady sound masking to quiet scattered mental noise.';
    rationaleHi =
      'कम एकाग्रता व पर्याप्त ऊर्जा: चंचलता व बाहरी भटकाव रोकने हेतु ध्वनि-आवरण बढ़ाया गया है।';
  } else if (energy <= 2 && focus <= 3) {
    recommendedPreset = 'temple-bells';
    modeLabelEn = 'Gentle Restoration';
    modeLabelHi = 'सौम्य विश्राम व पुनःऊर्जा';
    rationaleEn =
      'Low Energy detected: softly attenuated calming chimes to restore vitality without sensory fatigue.';
    rationaleHi =
      'कम ऊर्जा दर्ज: थकान से बचाने हेतु ध्वनि को कोमल व विश्रामदायक स्तर पर संयोजित किया गया है।';
  } else if (energy <= 2 && focus >= 4) {
    recommendedPreset = 'vedic-chants';
    modeLabelEn = 'Quiet Preservation';
    modeLabelHi = 'शांत ऊर्जा संरक्षण';
    rationaleEn =
      'Focused yet low Energy: minimal Vedic harmonic bed preserves remaining mental stamina.';
    rationaleHi =
      'एकाग्र किंतु कम ऊर्जा: बची हुई मानसिक शक्ति बचाने हेतु अत्यंत मंद वैदिक नाद।';
  }

  return {
    focus,
    energy,
    hasUserLog: Boolean(latestEntry),
    isTodayLog: Boolean(matchingToday),
    sourceDateKey: latestEntry?.dateKey ?? null,
    adaptiveVolume,
    recommendedPreset,
    modeLabelEn,
    modeLabelHi,
    rationaleEn,
    rationaleHi,
  };
}

class SadhanaSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activePreset: SoundscapePresetId = 'vedic-chants';
  private nodes: AudioNode[] = [];
  private intervalId: number | null = null;
  private isPlaying = false;
  private volume = 0.48;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.ctx) return true;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volume * 0.28, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    return true;
  }

  setVolume(vol01: number): void {
    this.volume = Math.max(0, Math.min(1, vol01));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.28,
        this.ctx.currentTime,
        0.12
      );
    }
  }

  start(presetId: SoundscapePresetId, vol01: number): void {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.stopNodes();
    this.activePreset = presetId;
    this.isPlaying = true;
    this.setVolume(vol01);

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (presetId === 'vedic-chants') {
      // 136.1 Hz Om root + warm formant-filtered vocal choir harmonics with breath swell
      const choirFilter = ctx.createBiquadFilter();
      choirFilter.type = 'lowpass';
      choirFilter.frequency.setValueAtTime(540, now);
      choirFilter.Q.setValueAtTime(1.4, now);
      choirFilter.connect(this.masterGain);

      const voices: { freq: number; type: OscillatorType; gain: number; lfoRate: number }[] = [
        { freq: 136.1, type: 'sine', gain: 0.42, lfoRate: 0.08 },
        { freq: 204.15, type: 'triangle', gain: 0.2, lfoRate: 0.11 },
        { freq: 272.2, type: 'sine', gain: 0.18, lfoRate: 0.07 },
        { freq: 408.3, type: 'sine', gain: 0.07, lfoRate: 0.13 },
      ];

      voices.forEach((v) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();

        osc.type = v.type;
        osc.frequency.setValueAtTime(v.freq, now);
        g.gain.setValueAtTime(v.gain, now);

        lfo.frequency.setValueAtTime(v.lfoRate, now);
        lfoGain.gain.setValueAtTime(v.gain * 0.3, now);
        lfo.connect(lfoGain);
        lfoGain.connect(g.gain);

        osc.connect(g);
        g.connect(choirFilter);
        osc.start(now);
        lfo.start(now);
        this.nodes.push(osc, lfo);
      });
    } else if (presetId === 'temple-bells') {
      // Soft ambient drone bed + spaced resonant bronze temple bell chimes
      const bed = ctx.createOscillator();
      const bedGain = ctx.createGain();
      bed.type = 'sine';
      bed.frequency.setValueAtTime(174, now);
      bedGain.gain.setValueAtTime(0.09, now);
      bed.connect(bedGain);
      bedGain.connect(this.masterGain);
      bed.start(now);
      this.nodes.push(bed);

      const strikeBell = () => {
        if (!this.ctx || !this.isPlaying || !this.masterGain) return;
        const t = this.ctx.currentTime;
        const partials = [528, 1056, 1588, 2116];
        partials.forEach((freq, idx) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.32 / (idx + 1), t + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
          osc.connect(g);
          g.connect(this.masterGain!);
          osc.start(t);
          osc.stop(t + 4.6);
        });
      };

      strikeBell();
      this.intervalId = window.setInterval(strikeBell, 8500);
    } else if (presetId === 'rain') {
      // Two-layer acoustic rain: warm brown-noise body + soft high droplet band
      const bufferLen = ctx.sampleRate * 3;
      const rainBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const out = rainBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        out[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }

      const src = ctx.createBufferSource();
      src.buffer = rainBuf;
      src.loop = true;

      const bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(1150, now);

      const shimmerFilter = ctx.createBiquadFilter();
      shimmerFilter.type = 'bandpass';
      shimmerFilter.frequency.setValueAtTime(2600, now);
      shimmerFilter.Q.setValueAtTime(0.7, now);

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.55, now);
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(0.18, now);

      src.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(this.masterGain);

      src.connect(shimmerFilter);
      shimmerFilter.connect(shimmerGain);
      shimmerGain.connect(this.masterGain);

      src.start(now);
      this.nodes.push(src);
    } else if (presetId === 'tanpura') {
      const strings: { f: number; g: number; t: OscillatorType }[] = [
        { f: 136.1, g: 0.42, t: 'sine' },
        { f: 204.15, g: 0.24, t: 'triangle' },
        { f: 272.2, g: 0.18, t: 'sine' },
        { f: 408.3, g: 0.09, t: 'triangle' },
      ];
      strings.forEach((s) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = s.t;
        osc.frequency.setValueAtTime(s.f, now);
        g.gain.setValueAtTime(s.g, now);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now);
        this.nodes.push(osc);
      });
    } else if (presetId === 'ganga-jal') {
      const bufferLen = ctx.sampleRate * 2;
      const riverBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = riverBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.024 * white) / 1.024;
        last = data[i];
        data[i] *= 3.2;
      }

      const src = ctx.createBufferSource();
      src.buffer = riverBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.4, now);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      this.nodes.push(src);
    }
  }

  stop(): void {
    this.stopNodes();
    this.isPlaying = false;
  }

  private stopNodes(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    for (const node of this.nodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore stopped node errors
      }
    }
    this.nodes = [];
  }
}

const sharedEngine = new SadhanaSoundscapeEngine();

interface AmbientAudioContextValue {
  presets: SoundscapePresetMeta[];
  isPlaying: boolean;
  activePreset: SoundscapePresetId;
  activePresetMeta: SoundscapePresetMeta;
  autoLinkEnabled: boolean;
  effectiveVolume: number; // 0..100
  manualVolume: number; // 0..100
  focusEnergy: FocusEnergyLinkState;
  togglePlay: () => void;
  selectPreset: (presetId: SoundscapePresetId) => void;
  setAutoLinkEnabled: (enabled: boolean) => void;
  setManualVolume: (vol: number) => void;
  applyRecommendedPreset: () => void;
}

const AmbientAudioContext = createContext<AmbientAudioContextValue | null>(null);

interface AmbientAudioProviderProps {
  behaviourLogs: BehaviourCheckInEntry[];
  selectedDate: Date;
  children: React.ReactNode;
}

export const AmbientAudioProvider: React.FC<AmbientAudioProviderProps> = ({
  behaviourLogs,
  selectedDate,
  children,
}) => {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePreset, setActivePreset] = useState<SoundscapePresetId>(
    initialPrefs.activePreset
  );
  const [autoLinkEnabled, setAutoLinkEnabledState] = useState<boolean>(
    initialPrefs.autoLinkEnabled
  );
  const [manualVolume, setManualVolumeState] = useState<number>(initialPrefs.manualVolume);

  const focusEnergy = useMemo(
    () => computeAdaptiveSoundscape(behaviourLogs, selectedDate),
    [behaviourLogs, selectedDate]
  );

  const effectiveVolume = autoLinkEnabled ? focusEnergy.adaptiveVolume : manualVolume;

  // Persist user preferences
  useEffect(() => {
    try {
      const payload: StoredSoundscapePrefs = {
        activePreset,
        autoLinkEnabled,
        manualVolume,
      };
      localStorage.setItem(STORAGE_SOUNDSCAPE_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [activePreset, autoLinkEnabled, manualVolume]);

  // Live-update Web Audio volume whenever Focus/Energy logs or manual slider change
  useEffect(() => {
    if (isPlaying) {
      sharedEngine.setVolume(effectiveVolume / 100);
    }
  }, [isPlaying, effectiveVolume]);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (prev) {
        sharedEngine.stop();
        return false;
      }
      sharedEngine.start(activePreset, effectiveVolume / 100);
      return true;
    });
  }, [activePreset, effectiveVolume]);

  const selectPreset = useCallback(
    (presetId: SoundscapePresetId) => {
      setActivePreset(presetId);
      if (isPlaying) {
        sharedEngine.start(presetId, effectiveVolume / 100);
      }
    },
    [isPlaying, effectiveVolume]
  );

  const setAutoLinkEnabled = useCallback((enabled: boolean) => {
    setAutoLinkEnabledState(enabled);
  }, []);

  const setManualVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    setManualVolumeState(clamped);
    setAutoLinkEnabledState(false);
  }, []);

  const applyRecommendedPreset = useCallback(() => {
    const nextPreset = focusEnergy.recommendedPreset;
    setActivePreset(nextPreset);
    setAutoLinkEnabledState(true);
    if (isPlaying) {
      sharedEngine.start(nextPreset, focusEnergy.adaptiveVolume / 100);
    }
  }, [focusEnergy.recommendedPreset, focusEnergy.adaptiveVolume, isPlaying]);

  const activePresetMeta = useMemo(
    () => SADHANA_SOUNDSCAPES.find((p) => p.id === activePreset) ?? SADHANA_SOUNDSCAPES[0],
    [activePreset]
  );

  const value = useMemo<AmbientAudioContextValue>(
    () => ({
      presets: SADHANA_SOUNDSCAPES,
      isPlaying,
      activePreset,
      activePresetMeta,
      autoLinkEnabled,
      effectiveVolume,
      manualVolume,
      focusEnergy,
      togglePlay,
      selectPreset,
      setAutoLinkEnabled,
      setManualVolume,
      applyRecommendedPreset,
    }),
    [
      isPlaying,
      activePreset,
      activePresetMeta,
      autoLinkEnabled,
      effectiveVolume,
      manualVolume,
      focusEnergy,
      togglePlay,
      selectPreset,
      setAutoLinkEnabled,
      setManualVolume,
      applyRecommendedPreset,
    ]
  );

  return (
    <AmbientAudioContext.Provider value={value}>
      {children}
    </AmbientAudioContext.Provider>
  );
};

export function useAmbientAudio(): AmbientAudioContextValue {
  const ctx = useContext(AmbientAudioContext);
  if (!ctx) {
    throw new Error('useAmbientAudio must be used inside AmbientAudioProvider');
  }
  return ctx;
}
