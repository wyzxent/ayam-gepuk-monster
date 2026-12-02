/**
 * Runtime frame-time monitor (SPEC §7.1, §7.3 "Boot guess and runtime
 * monitor"). Averages frame time over a window; if it stays slow the tier
 * steps down (DPR first, it is the biggest lever); if Low still cannot hold
 * 30 fps, it asks for the static fallback (§7.1 budget phones).
 */
import { TIERS, type Tier, type TierName } from './tier';

const ORDER: TierName[] = ['high', 'medium', 'low'];

export class FrameMonitor {
  private sum = 0;
  private n = 0;
  private slowWindows = 0;
  private warmup = 2; // seconds ignored after start/resume (shader compiles, loads)

  constructor(
    public tier: Tier,
    private readonly onTier: (t: Tier) => void,
    private readonly onFallback: () => void,
  ) {}

  /** Call once per rendered frame with the real frame delta (s). */
  sample(dt: number): void {
    if (dt <= 0 || dt > 0.5) return; // tab switches, breakpoints
    if (this.warmup > 0) {
      this.warmup -= dt;
      return;
    }
    this.sum += dt;
    this.n++;
    if (this.sum < 2) return;
    const avgMs = (this.sum / this.n) * 1000;
    this.sum = this.n = 0;
    const budget = this.tier.name === 'low' ? 33.4 : 21; // ≥ 30 fps on Low, ~50+ fps otherwise
    this.slowWindows = avgMs > budget ? this.slowWindows + 1 : 0;
    if (this.slowWindows < 2) return;
    this.slowWindows = 0;
    const i = ORDER.indexOf(this.tier.name);
    if (i < ORDER.length - 1) {
      this.tier = TIERS[ORDER[i + 1]!];
      this.warmup = 1;
      this.onTier(this.tier);
    } else {
      this.onFallback();
    }
  }

  /** After a pause (hidden tab, canvas covered) ignore the first frames again. */
  resume(): void {
    this.warmup = 1;
    this.sum = this.n = 0;
  }
}
