/**
 * Reban (coop) + cili padi (scenes 1–2).
 *
 * Planks are the children of the `planks` node. They rattle during the
 * shudder and fly apart 322–380vh on closed-form arcs (§4.2 rule 18):
 * position = rest + v·τ + ½g·τ², ground clamp, one baked bounce. Same vh in,
 * same frame out, so scrolling back flies them home.
 */
import { Group, Mesh, MeshStandardMaterial, type Object3D, PointLight, Quaternion, Vector3 } from 'three';
import { type AssetLoader, AssetSlot } from '../core/assets';
import { lerp, range, ramp, seeded, smooth, toVh } from '../core/story';
import { ROOSTER_POS } from '../world/layout';
import type { Stage } from './stage';

const G = -9.8;
const DEBRIS_START_VH = 322;
/** Seconds of simulated flight mapped onto the 322–380vh scrub. */
const DEBRIS_SECONDS = 1.9;
const BLAST_CENTRE = new Vector3(0, 0.9, 0);

interface Plank {
  obj: Object3D;
  restPos: Vector3;
  restQuat: Quaternion;
  vel: Vector3;
  spinAxis: Vector3;
  spinRate: number;
  /** Half the plank's smallest extent, so it rests on the ground, not in it. */
  rest: number;
}

export class RebanStage implements Stage {
  readonly name = 'reban';
  readonly group = new Group();
  /** Wreckage stays behind and leaves frame by 440vh (§3.1 2→3). */
  readonly range = range(0, 440);
  private planks: Plank[] = [];
  private chili: Object3D | null = null;
  private chiliRest = new Vector3();
  private readonly lamp: PointLight;
  private readonly _q = new Quaternion();

  constructor(loader: AssetLoader) {
    this.group.name = 'reban';
    const slot = new AssetSlot(loader, 'reban');
    this.group.add(slot);
    slot.onReady((a) => {
      const planks = a.scene.getObjectByName('planks');
      const rand = seeded(1337);
      this.planks = (planks?.children ?? []).map((obj) => {
        const out = obj.position.clone().sub(BLAST_CENTRE).setY(0).normalize();
        const vel = out.multiplyScalar(4 + rand() * 6).setY(3 + rand() * 6);
        const spinAxis = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
        const ext = new Vector3(0.05, 0.05, 0.05);
        const geom = (obj as Mesh).isMesh ? (obj as Mesh).geometry : null;
        if (geom) {
          geom.computeBoundingBox();
          geom.boundingBox!.getSize(ext).multiply(obj.scale);
        }
        return {
          obj,
          restPos: obj.position.clone(),
          restQuat: obj.quaternion.clone(),
          vel,
          spinAxis,
          spinRate: 4 + rand() * 10,
          rest: Math.min(ext.x, ext.y, ext.z) / 2,
        };
      });
      this.chili = a.scene.getObjectByName('chili') ?? null;
      if (this.chili) this.chiliRest.copy(this.chili.position);
    });

    // Warm lamp light through the planks (§3.1 1→2).
    this.lamp = new PointLight(0xffa24a, 2.5, 5, 1.8);
    this.lamp.position.set(-0.8, 1.3, -0.4);
    this.group.add(this.lamp);
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    this.updateChili(vh, t);

    // Blows apart under full smoke cover (from 322vh), so the coop is already
    // gone when the smoke thins and the Monster is revealed.
    const debris = ramp(vh, DEBRIS_START_VH, 380);
    const tau = debris * DEBRIS_SECONDS;
    const rattle = smooth(vh, 260, 300) * (1 - ramp(vh, 310, 330));
    this.lamp.intensity = 2.5 * (1 - debris);

    for (let i = 0; i < this.planks.length; i++) {
      const pl = this.planks[i]!;
      if (tau <= 0) {
        // Rattle during the shudder: noise of vh, not of time (rule 20).
        const j = rattle * 0.012;
        pl.obj.position.set(
          pl.restPos.x + Math.sin(vh * 3.1 + i * 1.7) * j,
          pl.restPos.y + Math.sin(vh * 4.7 + i * 2.3) * j,
          pl.restPos.z,
        );
        pl.obj.quaternion.copy(pl.restQuat);
        continue;
      }
      ballistic(pl, tau, pl.obj.position);
      const spin = Math.min(tau, landTime(pl)) * pl.spinRate;
      this._q.setFromAxisAngle(pl.spinAxis, spin);
      pl.obj.quaternion.copy(pl.restQuat).premultiply(this._q);
    }
  }

  private updateChili(vh: number, t: number): void {
    const c = this.chili;
    if (!c) return;
    // Glow 0.2 → 1 while the rooster notices it (170–220vh).
    const glow = lerp(0.2, 1, smooth(vh, 170, 220));
    const m = (c as Mesh).material as MeshStandardMaterial | undefined;
    if (m && 'emissiveIntensity' in m) m.emissiveIntensity = glow * (1 + Math.sin(t * 3) * 0.08);
    // Rolls in under the wire to the rooster (200–235vh), swallowed by 250vh (peck_chili).
    const roll = smooth(vh, 200, 235);
    c.position.set(
      lerp(this.chiliRest.x, ROOSTER_POS.x + 0.05, roll),
      lerp(this.chiliRest.y, ROOSTER_POS.y + 0.03, roll),
      lerp(this.chiliRest.z, ROOSTER_POS.z + 0.25, roll),
    );
    c.rotation.y = roll * 12;
    c.visible = vh < 250;
  }
}

/** Time the plank first touches the ground (solves y(τ) = rest). */
function landTime(pl: Plank): number {
  const y0 = pl.restPos.y - pl.rest;
  const v = pl.vel.y;
  return (v + Math.sqrt(v * v - 2 * G * y0)) / -G;
}

/** Closed-form flight with one baked bounce, then slide to rest. */
function ballistic(pl: Plank, tau: number, out: Vector3): void {
  const t1 = landTime(pl);
  if (tau <= t1) {
    out.set(
      pl.restPos.x + pl.vel.x * tau,
      pl.restPos.y + pl.vel.y * tau + 0.5 * G * tau * tau,
      pl.restPos.z + pl.vel.z * tau,
    );
    return;
  }
  // Bounce: vertical speed × 0.3, horizontal × 0.5.
  const vyHit = pl.vel.y + G * t1;
  const vy = -vyHit * 0.3;
  const t2 = (2 * vy) / -G; // time of the second landing
  const dt = Math.min(tau - t1, t2);
  const hx = pl.restPos.x + pl.vel.x * t1;
  const hz = pl.restPos.z + pl.vel.z * t1;
  out.set(
    hx + pl.vel.x * 0.5 * dt,
    pl.rest + Math.max(0, vy * dt + 0.5 * G * dt * dt),
    hz + pl.vel.z * 0.5 * dt,
  );
}
