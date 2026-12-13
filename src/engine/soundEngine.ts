export type PenSoundTimbre = 'chisel' | 'plush' | 'quill' | 'draft' | 'smooth';

const TIMBRE_PROFILES: Record<
  PenSoundTimbre,
  { baseFreq: number; speedFreq: number; q: number; gainMul: number }
> = {
  chisel: { baseFreq: 1600, speedFreq: 1350, q: 1.2, gainMul: 1.05 },
  plush: { baseFreq: 1450, speedFreq: 1100, q: 1.0, gainMul: 0.82 },
  quill: { baseFreq: 2650, speedFreq: 2100, q: 2.1, gainMul: 0.95 },
  draft: { baseFreq: 3100, speedFreq: 1800, q: 2.4, gainMul: 0.78 },
  smooth: { baseFreq: 1900, speedFreq: 1450, q: 1.4, gainMul: 0.9 },
};

/**
 * Subtle Web Audio synthesizer for realistic pen-nib-on-cotton-paper sound,
 * acoustically voiced per writing instrument (feather quill scratch, gothic chisel
 * glide, plush 18k fountain flow, or crisp architectural needlepoint).
 */
export class PenSoundEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private enabled = false;
  private initialized = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled && !this.initialized) {
      this.init();
    }
    if (!enabled && this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
  }

  private init(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      // Smooth pink-ish cotton paper grain noise
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.09) * 0.55;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 2100;
      bandpass.Q.value = 1.4;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 850;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(bandpass);
      bandpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.ctx = ctx;
      this.filterNode = bandpass;
      this.gainNode = gain;
      this.initialized = true;
    } catch {
      // Silently ignore if browser blocks audio
    }
  }

  /**
   * Called each animation frame with instantaneous pen speed (px/sec),
   * paper contact state, and active instrument timbre.
   */
  public update(
    speedPxPerSec: number,
    isTouchingPaper: boolean,
    timbre: PenSoundTimbre = 'smooth'
  ): void {
    if (!this.enabled || !this.ctx || !this.gainNode || !this.filterNode) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    if (!isTouchingPaper || speedPxPerSec < 6) {
      this.gainNode.gain.setTargetAtTime(0, now, 0.028);
      return;
    }

    const profile = TIMBRE_PROFILES[timbre] ?? TIMBRE_PROFILES.smooth;
    const normSpeed = Math.min(1, speedPxPerSec / 340);
    const targetGain = (0.015 + normSpeed * 0.042) * profile.gainMul;
    const targetFreq = profile.baseFreq + normSpeed * profile.speedFreq;

    this.filterNode.Q.setTargetAtTime(profile.q, now, 0.05);
    this.gainNode.gain.setTargetAtTime(targetGain, now, 0.02);
    this.filterNode.frequency.setTargetAtTime(targetFreq, now, 0.025);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.gainNode = null;
      this.filterNode = null;
      this.initialized = false;
    }
  }
}
