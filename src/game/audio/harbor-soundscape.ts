import { WeatherId } from '../types';

/**
 * 100% offline Web Audio API procedural soundscape for Brine & Bobber.
 * Includes a soothing continuous ocean surf & squall-rain ambient bed plus
 * tactile event SFX: cast whoosh, plop, nibble, bite chime, mechanical reel clicks,
 * drag scream, counter-pull parry chord, release sparkle, and catch fanfare.
 */
export class HarborSoundscape {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastReelClickAt = 0;

  // Continuous ambient surf & rain nodes
  private ambientStarted = false;
  private surfGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private currentWeather: WeatherId = 'sunbreak';

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncAmbientVolumes();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setWeatherAmbience(weatherId: WeatherId): void {
    if (this.currentWeather === weatherId) return;
    this.currentWeather = weatherId;
    this.syncAmbientVolumes();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.ambientStarted) {
      this.startAmbientBed(this.ctx);
    }
    return this.ctx;
  }

  private startAmbientBed(ctx: AudioContext): void {
    this.ambientStarted = true;

    // 4-second seamless looped brown/pink surf noise buffer
    const durationSec = 4;
    const len = ctx.sampleRate * durationSec;
    const surfBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const surfData = surfBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      surfData[i] = lastOut * 3.4;
    }

    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = surfBuf;
    surfSrc.loop = true;

    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 310;

    // Gentle 0.14 Hz coastal swell LFO modulating filter & volume
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoFilterGain = ctx.createGain();
    lfoFilterGain.gain.value = 140;
    lfo.connect(lfoFilterGain).connect(surfFilter.frequency);
    lfo.start();

    this.surfGain = ctx.createGain();
    this.surfGain.gain.value = 0.0001;
    surfSrc.connect(surfFilter).connect(this.surfGain).connect(ctx.destination);
    surfSrc.start();

    // Soft squall rain high-band noise layer
    const rainBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const rainData = rainBuf.getChannelData(0);
    for (let i = 0; i < rainData.length; i++) {
      rainData[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2600;
    rainFilter.Q.value = 0.7;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(ctx.destination);
    rainSrc.start();

    this.syncAmbientVolumes();
  }

  private syncAmbientVolumes(): void {
    if (!this.ctx || !this.surfGain || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const targetSurf = this.muted
      ? 0.0001
      : this.currentWeather === 'brisk_squall'
      ? 0.065
      : 0.042;
    const targetRain = !this.muted && this.currentWeather === 'brisk_squall' ? 0.032 : 0.0001;

    this.surfGain.gain.cancelScheduledValues(now);
    this.surfGain.gain.setTargetAtTime(targetSurf, now, 0.35);

    this.rainGain.gain.cancelScheduledValues(now);
    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.35);
  }

  public unlockAmbience(): void {
    this.ensureContext();
  }

  public playCastWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  public playWaterPlop(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 / Math.sqrt(intensity), now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);

    gain.gain.setValueAtTime(0.16 * Math.min(1.4, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playNibblePing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playBiteStrikeBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [587.33, 880];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.18, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  public playReelTick(tensionNorm: number, isSurge = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const nowMs = performance.now();
    const interval = isSurge ? 42 : Math.max(48, 125 - tensionNorm * 72);
    if (nowMs - this.lastReelClickAt < interval) return;
    this.lastReelClickAt = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isSurge ? 'sawtooth' : 'square';
    const baseFreq = isSurge ? 760 + tensionNorm * 320 : 280 + tensionNorm * 240;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.025);

    gain.gain.setValueAtTime(isSurge ? 0.055 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playCounterPullParry(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 1046.5];
    notes.forEach((n, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + idx * 0.03);
      gain.gain.setValueAtTime(0.16, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.34);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.36);
    });
  }

  public playCatchFanfare(isRarePlus: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const melody = isRarePlus
      ? [392, 493.88, 587.33, 783.99, 987.77]
      : [392, 493.88, 587.33, 783.99];

    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playReleaseChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
    this.playWaterPlop(0.75);
  }

  public playLineSnap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.24);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }
}
