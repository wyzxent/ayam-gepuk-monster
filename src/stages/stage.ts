/**
 * Stage contract (SPEC §2): each stage is a THREE.Group + update(p, t) +
 * a visibility range. Scroll-driven values depend only on p; t is only for
 * idle motion, added on top (§4.2 rules 1–14 via Halo).
 */
import type { Group } from 'three';
import { inRange, toVh, type VhRange } from '../core/story';

export interface Stage {
  readonly name: string;
  readonly group: Group;
  /** Visible while story vh is in [start, end). Range-based, never a toggled flag (rule 19). */
  readonly range: VhRange;
  /** p = story progress 0–1, t = idle seconds (0 under ?freeze). */
  update(p: number, t: number): void;
}

export class StageManager {
  readonly stages: Stage[] = [];

  add<S extends Stage>(stage: S): S {
    this.stages.push(stage);
    return stage;
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    for (const s of this.stages) {
      const on = inRange(vh, s.range);
      s.group.visible = on;
      if (on) s.update(p, t);
    }
  }

  visibleNames(): string[] {
    return this.stages.filter((s) => s.group.visible).map((s) => s.name);
  }
}
