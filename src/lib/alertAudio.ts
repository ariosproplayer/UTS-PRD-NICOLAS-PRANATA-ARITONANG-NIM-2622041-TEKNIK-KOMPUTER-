// Procedural Web Audio synthesizer for coastal danger & wall proximity alerts

export type AlertToneKind = 'danger' | 'proximity' | 'fault';

class AlertAudioEngine {
  private ctx: AudioContext | null = null;
  private lastPlayedAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay policies may keep context suspended until user gesture
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playAlert(kind: AlertToneKind, force = false): boolean {
    const nowMs = Date.now();
    if (!force && nowMs - this.lastPlayedAt < 3800) {
      return false;
    }

    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') {
      return false;
    }

    this.lastPlayedAt = nowMs;
    const t0 = ctx.currentTime + 0.02;

    if (kind === 'danger') {
      // Dual-tone high-authority coastal danger siren pulse (2 cycles)
      for (let i = 0; i < 2; i++) {
        const start = t0 + i * 0.42;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(760, start);
        osc.frequency.linearRampToValueAtTime(520, start + 0.34);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      }
      return true;
    }

    if (kind === 'proximity') {
      // Crisp triple radar proximity chirp for human wall detector
      for (let i = 0; i < 3; i++) {
        const start = t0 + i * 0.17;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1180, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.13, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.13);
      }
      return true;
    }

    // Power supply fault double-chime
    for (let i = 0; i < 2; i++) {
      const start = t0 + i * 0.25;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 640 : 480, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.21);
    }
    return true;
  }
}

export const alertAudio = new AlertAudioEngine();
