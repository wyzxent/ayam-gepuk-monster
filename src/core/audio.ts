/**
 * Optional sound (SPEC A14): muted by default, toggled in the nav. All sounds
 * are synthesised with Web Audio (own code, no licences): kampung night
 * crickets, gepuk thud, oil sizzle, crunch, plate slam. Swap for recordings
 * from the stall later by replacing `play`. Rate-limited so beats never stack
 * (§5.3 rule 9).
 */
export type Sound = 'thud' | 'sizzle' | 'crunch' | 'slam';

const MIN_GAP = 0.08;

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambience: { stop(): void } | null = null;
  private last: Partial<Record<Sound, number>> = {};
  on = false;

  toggle(): boolean {
    this.on = !this.on;
    if (this.on) {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
      if (!this.master) {
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      }
      this.ambience = this.crickets();
    } else {
      this.ambience?.stop();
      this.ambience = null;
      void this.ctx?.suspend();
    }
    return this.on;
  }

  play(s: Sound): void {
    const ctx = this.ctx;
    if (!this.on || !ctx || !this.master) return;
    const now = ctx.currentTime;
    if (now - (this.last[s] ?? -1) < MIN_GAP) return;
    this.last[s] = now;
    if (s === 'thud' || s === 'slam') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(s === 'thud' ? 120 : 180, now);
      o.frequency.exponentialRampToValueAtTime(40, now + 0.18);
      g.gain.setValueAtTime(0.9, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.3);
      this.noise(now, 0.05, 2500, 0.4);
    } else if (s === 'sizzle') {
      this.noise(now, 0.8, 6000, 0.25, 'highpass');
    } else {
      for (let i = 0; i < 3; i++) this.noise(now + i * 0.07, 0.05, 1800, 0.35);
    }
  }

  private noise(at: number, dur: number, freq: number, gain: number, type: BiquadFilterType = 'bandpass'): void {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.master!);
    src.start(at);
  }

  /** Night ambience: soft cricket chirps at random intervals. */
  private crickets(): { stop(): void } {
    let alive = true;
    const chirp = () => {
      if (!alive || !this.ctx || !this.master) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 4200 + Math.random() * 600;
      g.gain.value = 0;
      for (let i = 0; i < 3; i++) {
        g.gain.setValueAtTime(0.03, t + i * 0.06);
        g.gain.setValueAtTime(0, t + i * 0.06 + 0.03);
      }
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.2);
      setTimeout(chirp, 600 + Math.random() * 1800);
    };
    chirp();
    return { stop: () => void (alive = false) };
  }
}
