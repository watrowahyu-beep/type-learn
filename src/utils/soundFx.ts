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

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol = 0.15,
    slideTo: number | null = null
  ): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  public typeCorrect(): void {
    this.playTone(620, 'sine', 0.08, 0.14, 820);
  }

  public typeWrong(): void {
    this.playTone(190, 'sawtooth', 0.14, 0.12, 130);
  }

  public shootHarpoon(): void {
    this.playTone(420, 'triangle', 0.18, 0.18, 180);
  }

  public shootLaser(): void {
    this.playTone(980, 'sawtooth', 0.16, 0.15, 240);
  }

  public enemyFall(): void {
    this.playTone(340, 'sine', 0.35, 0.18, 95);
  }

  public hitPlayer(): void {
    this.playTone(150, 'square', 0.35, 0.22, 65);
  }

  public levelUp(): void {
    this.playTone(523.25, 'triangle', 0.12, 0.16);
    window.setTimeout(() => this.playTone(659.25, 'triangle', 0.12, 0.16), 110);
    window.setTimeout(() => this.playTone(783.99, 'triangle', 0.24, 0.18), 220);
  }
}

export const SoundFX = new SoundEngine();
