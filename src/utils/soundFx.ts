class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  public init(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private pulseHaptic(pattern: number | number[]): void {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol = 0.14,
    slideTo: number | null = null,
    delaySec = 0
  ): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  public typeCorrect(combo = 0): void {
    const pitchBoost = Math.min(240, combo * 24);
    this.playTone(580 + pitchBoost, 'sine', 0.075, 0.13, 840 + pitchBoost);
  }

  public typeWrong(): void {
    this.playTone(190, 'sawtooth', 0.14, 0.12, 120);
    this.pulseHaptic(25);
  }

  public shootHarpoon(): void {
    this.playTone(460, 'triangle', 0.18, 0.16, 170);
    this.playTone(140, 'sine', 0.22, 0.14, 65, 0.03);
    this.pulseHaptic(18);
  }

  public shootLaser(): void {
    this.playTone(1120, 'sawtooth', 0.16, 0.13, 210);
    this.playTone(620, 'triangle', 0.14, 0.1, 140, 0.02);
    this.pulseHaptic(18);
  }

  public chainConnect(chainCombo: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, chainCombo - 1))];
    this.playTone(base, 'triangle', 0.16, 0.15, base * 1.25);
    this.playTone(base * 1.5, 'sine', 0.2, 0.1, null, 0.06);
  }

  public enemyFall(): void {
    this.playTone(320, 'sine', 0.34, 0.16, 88);
  }

  public hitPlayer(): void {
    this.playTone(150, 'square', 0.35, 0.2, 58);
    this.playTone(92, 'sine', 0.38, 0.18, 42);
    this.pulseHaptic([45, 30, 55]);
  }

  public levelUp(): void {
    this.playTone(523.25, 'triangle', 0.12, 0.15, null, 0);
    this.playTone(659.25, 'triangle', 0.12, 0.15, null, 0.1);
    this.playTone(783.99, 'triangle', 0.14, 0.16, null, 0.2);
    this.playTone(1046.5, 'sine', 0.26, 0.16, null, 0.3);
    this.pulseHaptic([20, 40, 35]);
  }
}

export const SoundFX = new SoundEngine();
