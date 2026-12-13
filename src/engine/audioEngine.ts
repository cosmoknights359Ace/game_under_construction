import type { ToastTone } from './storyTypes';

/**
 * Procedural Web Audio API Tension Engine
 * ============================================================================
 * Synthesizes:
 * - Subtle dual-pulse heartbeat ("lub-dub") + damped stopwatch tick during timed choices
 *   whose cadence accelerates as remaining time drops.
 * - Soft tactile selection clicks and dialogue advance ticks.
 * - Low cinematic tension sting on `screenShake` impact lines.
 * - Muted resolution chord on ending reveal.
 */
class NarrativeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private heartbeatTimerId: number | null = null;
  private getRemainingRatio: (() => number) | null = null;

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.75;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.initContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0 : 0.75, this.ctx.currentTime, 0.03);
    }
    if (nextMuted) {
      this.stopTimerTension();
    }
  }

  public playSelectionClick(): void {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playAdvanceTick(): void {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playTensionSting(): void {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Low dramatic sub-hit
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(76, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.42);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + 0.42);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playEndingChord(tone: ToastTone): void {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const freqs =
      tone === 'trust'
        ? [196, 246.94, 293.66] // G3, B3, D4 warm minor-to-open fifth resolution
        : tone === 'tension'
          ? [130.81, 155.56, 185.0] // C3 diminished noir dissonance
          : [146.83, 174.61, 220.0]; // D3 moody minor

    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.55);
    }
  }

  private playHeartbeatPulse(urgency: number): void {
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    const pulse = (offset: number, startFreq: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.13);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peakGain, now + offset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    };

    // Lub-dub heartbeat scaled by urgency
    const baseGain = 0.16 + urgency * 0.14;
    pulse(0, 68 + urgency * 12, baseGain);
    pulse(0.15, 58 + urgency * 8, baseGain * 0.68);

    // Subtle crisp stopwatch tick layered on beat
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'square';
    tickOsc.frequency.setValueAtTime(980 + urgency * 240, now);
    tickGain.gain.setValueAtTime(0.0001, now);
    tickGain.gain.linearRampToValueAtTime(0.022 + urgency * 0.02, now + 0.003);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    tickOsc.connect(tickGain);
    tickGain.connect(this.masterGain);
    tickOsc.start(now);
    tickOsc.stop(now + 0.028);
  }

  public startTimerTension(getRemainingRatio: () => number): void {
    this.stopTimerTension();
    this.getRemainingRatio = getRemainingRatio;

    const scheduleNext = () => {
      if (!this.getRemainingRatio) return;
      const ratio = Math.max(0, Math.min(1, this.getRemainingRatio()));
      const urgency = 1 - ratio;
      this.playHeartbeatPulse(urgency);

      // Cadence tightens from 780ms down to 390ms as timer runs out
      const nextDelayMs = Math.round(780 - urgency * 390);
      this.heartbeatTimerId = window.setTimeout(scheduleNext, nextDelayMs);
    };

    scheduleNext();
  }

  public stopTimerTension(): void {
    this.getRemainingRatio = null;
    if (this.heartbeatTimerId !== null) {
      window.clearTimeout(this.heartbeatTimerId);
      this.heartbeatTimerId = null;
    }
  }
}

export const audioEngine = new NarrativeAudioEngine();
