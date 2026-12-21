/**
 * Self-contained Web Audio API Dhyana Soundscape synthesizer.
 * Generates warm, offline-capable ambient audio for:
 * - 'om-chanting': 136.1 Hz breathing resonant Om chorus & tanpura drone
 * - 'temple-bell': Quiet sanctum resonance with periodic soft brass temple bells
 * - 'river-flow': Filtered pink/brown noise modulated like a calm flowing river
 */

export type SoundscapeId = 'off' | 'om-chanting' | 'temple-bell' | 'river-flow';

export interface SoundscapeOption {
  id: SoundscapeId;
  labelHi: string;
  shortDescHi: string;
}

export const DHYANA_SOUNDSCAPE_OPTIONS: SoundscapeOption[] = [
  { id: 'off', labelHi: 'मौन', shortDescHi: 'बिना पृष्ठभूमि ध्वनि' },
  { id: 'om-chanting', labelHi: 'ॐ नाद', shortDescHi: '१३६.१ Hz सजीव ॐ गुंजन' },
  { id: 'temple-bell', labelHi: 'मंदिर घंटानाद', shortDescHi: 'सौम्य मंदिर घंटी व गूँज' },
  { id: 'river-flow', labelHi: 'सरिता प्रवाह', shortDescHi: 'शांत बहती नदी ध्वनि' },
];

export class DhyanaSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private stoppables: { stop: (when?: number) => void }[] = [];
  private intervalIds: number[] = [];
  private activeMode: SoundscapeId = 'off';
  private volume = 0.55;

  private getOrCreateContext(): AudioContext | null {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.42,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public start(mode: SoundscapeId, volume?: number): void {
    if (typeof volume === 'number') {
      this.volume = Math.max(0, Math.min(1, volume));
    }
    this.stopImmediate();

    if (mode === 'off') {
      this.activeMode = 'off';
      return;
    }

    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    this.activeMode = mode;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(
      Math.max(0.0001, this.volume * 0.42),
      ctx.currentTime + 1.1
    );
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (mode === 'om-chanting') {
      this.buildOmChanting(ctx, master);
    } else if (mode === 'temple-bell') {
      this.buildTempleBellAmbience(ctx, master);
    } else if (mode === 'river-flow') {
      this.buildRiverFlow(ctx, master);
    }
  }

  public stop(): void {
    if (!this.ctx || !this.masterGain) {
      this.stopImmediate();
      return;
    }
    const ctx = this.ctx;
    const master = this.masterGain;
    const prevStoppables = [...this.stoppables];
    const prevNodes = [...this.activeNodes];
    const prevIntervals = [...this.intervalIds];

    this.stoppables = [];
    this.activeNodes = [];
    this.intervalIds = [];
    this.masterGain = null;
    this.activeMode = 'off';

    for (const id of prevIntervals) {
      window.clearInterval(id);
    }

    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    } catch {
      // ignore ramp error
    }

    window.setTimeout(() => {
      for (const s of prevStoppables) {
        try {
          s.stop();
        } catch {
          // already stopped
        }
      }
      for (const n of prevNodes) {
        try {
          n.disconnect();
        } catch {
          // already disconnected
        }
      }
    }, 520);
  }

  public dispose(): void {
    this.stopImmediate();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => undefined);
    }
    this.ctx = null;
  }

  public getActiveMode(): SoundscapeId {
    return this.activeMode;
  }

  private stopImmediate(): void {
    for (const id of this.intervalIds) {
      window.clearInterval(id);
    }
    this.intervalIds = [];

    for (const s of this.stoppables) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    this.stoppables = [];

    for (const n of this.activeNodes) {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
    this.masterGain = null;
    this.activeMode = 'off';
  }

  private buildOmChanting(ctx: AudioContext, destination: AudioNode): void {
    // Traditional 136.1 Hz Vedic Om pitch with rich warm harmonic chorus & breath LFO
    const formantFilter = ctx.createBiquadFilter();
    formantFilter.type = 'lowpass';
    formantFilter.frequency.setValueAtTime(380, ctx.currentTime);
    formantFilter.Q.setValueAtTime(2.4, ctx.currentTime);

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'peaking';
    warmthFilter.frequency.setValueAtTime(272.2, ctx.currentTime);
    warmthFilter.Q.setValueAtTime(1.8, ctx.currentTime);
    warmthFilter.gain.setValueAtTime(4.5, ctx.currentTime);

    formantFilter.connect(warmthFilter);
    warmthFilter.connect(destination);
    this.activeNodes.push(formantFilter, warmthFilter);

    // Slow breathing modulation (~12 sec meditative inhale/exhale cycle)
    const breathLfo = ctx.createOscillator();
    const breathDepth = ctx.createGain();
    breathLfo.type = 'sine';
    breathLfo.frequency.setValueAtTime(0.085, ctx.currentTime);
    breathDepth.gain.setValueAtTime(140, ctx.currentTime);
    breathLfo.connect(breathDepth);
    breathDepth.connect(formantFilter.frequency);
    breathLfo.start();
    this.stoppables.push(breathLfo);
    this.activeNodes.push(breathLfo, breathDepth);

    const voices: { freq: number; type: OscillatorType; gain: number; detune?: number }[] = [
      { freq: 68.05, type: 'sine', gain: 0.28 },
      { freq: 136.1, type: 'triangle', gain: 0.24, detune: -4 },
      { freq: 136.1, type: 'sine', gain: 0.26, detune: 3 },
      { freq: 204.15, type: 'sine', gain: 0.14 }, // Fifth (Pa)
      { freq: 272.2, type: 'sine', gain: 0.12, detune: -2 }, // Octave (Sa)
      { freq: 408.3, type: 'sine', gain: 0.045 },
    ];

    for (const v of voices) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, ctx.currentTime);
      if (v.detune) {
        osc.detune.setValueAtTime(v.detune, ctx.currentTime);
      }
      gain.gain.setValueAtTime(v.gain, ctx.currentTime);
      osc.connect(gain);
      gain.connect(formantFilter);
      osc.start();
      this.stoppables.push(osc);
      this.activeNodes.push(osc, gain);
    }
  }

  private createSanctumReverbImpulse(
    ctx: AudioContext,
    durationSec = 2.6,
    decayRate = 2.4
  ): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decayRate);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  private buildTempleBellAmbience(ctx: AudioContext, destination: AudioNode): void {
    // Procedural Sanctum Convolver Reverb Bus (wet + dry)
    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(0.74, ctx.currentTime);
    dryGain.connect(destination);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.38, ctx.currentTime);

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createSanctumReverbImpulse(ctx, 2.6, 2.4);
    convolver.connect(wetGain);
    wetGain.connect(destination);
    this.activeNodes.push(dryGain, wetGain, convolver);

    // Subtle sanctum low bronze shimmer drone
    const droneOsc = ctx.createOscillator();
    const droneGain = ctx.createGain();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(216, ctx.currentTime);
    droneGain.gain.setValueAtTime(0.052, ctx.currentTime);
    droneOsc.connect(droneGain);
    droneGain.connect(dryGain);
    droneGain.connect(convolver);
    droneOsc.start();
    this.stoppables.push(droneOsc);
    this.activeNodes.push(droneOsc, droneGain);

    // Authentic bronze temple bell inharmonic ratios (Chladni/Risset bell ratios)
    const triggerSoftBell = () => {
      if (!this.ctx || !this.masterGain || this.activeMode !== 'temple-bell') return;
      const now = ctx.currentTime;
      const f0 = 432;
      const partials = [
        { freq: f0 * 1.0, gain: 0.25, decay: 5.2 },      // Hum/Prime
        { freq: f0 * 1.005, gain: 0.09, decay: 4.9 },    // Warm organic bronze beating
        { freq: f0 * 2.0, gain: 0.13, decay: 3.8 },      // Nominal octave
        { freq: f0 * 2.756, gain: 0.068, decay: 2.6 },   // Tierce-quint inharmonic bronze overtone
        { freq: f0 * 5.404, gain: 0.024, decay: 1.5 },   // High shimmer strike
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(p.gain, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(gain);
        gain.connect(dryGain);
        gain.connect(convolver);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      }
    };

    // Initial welcoming bell strike + gentle periodic sanctum bell every 8.5s
    triggerSoftBell();
    const intervalId = window.setInterval(triggerSoftBell, 8500);
    this.intervalIds.push(intervalId);
  }

  private buildRiverFlow(ctx: AudioContext, destination: AudioNode): void {
    // Seamless 4-second pink-brown noise buffer for warm natural flowing river water
    const durationSec = 4;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
        data[i] = pink;
      }
      // Crossfade edges for clickless loop
      const fadeSamples = Math.floor(sampleRate * 0.12);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    // Deep river current path
    const deepFilter = ctx.createBiquadFilter();
    deepFilter.type = 'lowpass';
    deepFilter.frequency.setValueAtTime(360, ctx.currentTime);
    deepFilter.Q.setValueAtTime(0.7, ctx.currentTime);

    const deepGain = ctx.createGain();
    deepGain.gain.setValueAtTime(0.85, ctx.currentTime);

    // Gentle water surface ripple path
    const rippleFilter = ctx.createBiquadFilter();
    rippleFilter.type = 'bandpass';
    rippleFilter.frequency.setValueAtTime(1050, ctx.currentTime);
    rippleFilter.Q.setValueAtTime(0.9, ctx.currentTime);

    const rippleGain = ctx.createGain();
    rippleGain.gain.setValueAtTime(0.28, ctx.currentTime);

    // Slow asynchronous LFOs to simulate natural river eddies
    const lfo1 = ctx.createOscillator();
    const lfo1Gain = ctx.createGain();
    lfo1.type = 'sine';
    lfo1.frequency.setValueAtTime(0.11, ctx.currentTime);
    lfo1Gain.gain.setValueAtTime(110, ctx.currentTime);
    lfo1.connect(lfo1Gain);
    lfo1Gain.connect(deepFilter.frequency);

    const lfo2 = ctx.createOscillator();
    const lfo2Gain = ctx.createGain();
    lfo2.type = 'sine';
    lfo2.frequency.setValueAtTime(0.17, ctx.currentTime);
    lfo2Gain.gain.setValueAtTime(280, ctx.currentTime);
    lfo2.connect(lfo2Gain);
    lfo2Gain.connect(rippleFilter.frequency);

    noiseSrc.connect(deepFilter);
    deepFilter.connect(deepGain);
    deepGain.connect(destination);

    noiseSrc.connect(rippleFilter);
    rippleFilter.connect(rippleGain);
    rippleGain.connect(destination);

    noiseSrc.start();
    lfo1.start();
    lfo2.start();

    this.stoppables.push(noiseSrc, lfo1, lfo2);
    this.activeNodes.push(
      noiseSrc,
      deepFilter,
      deepGain,
      rippleFilter,
      rippleGain,
      lfo1,
      lfo1Gain,
      lfo2,
      lfo2Gain
    );
  }
}
