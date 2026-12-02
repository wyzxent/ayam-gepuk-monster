/**
 * Camera rig (SPEC §2, §3.1). A proxy {pos, target, fov, roll} written by the
 * master timeline, plus two blend weights the timeline also writes:
 *
 *   follow: 0 → 1 blends onto the kampung follow formula (scene 3), which is
 *           a function of the Monster's spline pose, never a lerp-chase.
 *   k0:     0 → 1 blends onto the kitchen framing K0 (scene 4 → kitchen).
 *
 * The final camera is a pure function of (vh, layout). Shake (M2), parallax
 * (M2) and kitchen moves (M4) are added on top later.
 */
import { type PerspectiveCamera, Vector3 } from 'three';
import { keyed, lerp } from './story';
import { followAngleAt, K0, makeMonsterPose, monsterPoseAt } from '../world/layout';

export type Layout = 'desktop' | 'mobile';

export interface RigState {
  pos: Vector3;
  target: Vector3;
  fov: number;
  /** Radians. */
  roll: number;
  follow: number;
  k0: number;
}

interface Key {
  vh: number;
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  rollDeg: number;
}

/** Keyed camera for scenes 1–2 (§3.1). Scene 3 is the follow formula; scene 4 ends on K0. */
const KEYS: readonly Key[] = [
  // Top of a pokok kelapa, looking at the reban.
  { vh: 0, pos: [0, 7, 22], target: [0, 1, 0], fov: 40, rollDeg: 0 },
  // Dollied down to eye level.
  { vh: 120, pos: [0, 1.6, 7], target: [0, 0.8, 0], fov: 40, rollDeg: 0 },
  // In through the door gap (x within ±0.28, between the front rails), inside the reban,
  // so no post or wire sits between the lens and the rooster.
  { vh: 170, pos: [0, 0.64, 0.7], target: [0, 0.64, 0], fov: 46, rollDeg: 0 },
  // Slow arc 20° to the rooster's left (+X, since it faces +Z), still inside the coop.
  { vh: 310, pos: [0.24, 0.64, 0.66], target: [0, 0.64, 0], fov: 46, rollDeg: 0 },
  { vh: 320, pos: [0.24, 0.64, 0.66], target: [0, 0.64, 0], fov: 46, rollDeg: 0 },
  // Fast pull-back to a low hero angle, starting under the smoke cover so the
  // coop's wire and posts are never between the lens and the new Monster.
  { vh: 380, pos: [0, 0.8, 6], target: [0, 1.3, 0], fov: 50, rollDeg: 3 },
  // Slow push-in on the flexing Monster.
  { vh: 420, pos: [0, 1.1, 4.8], target: [0, 1.5, 0], fov: 48, rollDeg: 0 },
];

const FOLLOW_FOV = 45;
/** Mobile framing: FOV +8° (§8.1). */
const MOBILE_FOV_OFFSET = 8;

export class CameraRig {
  readonly state: RigState;
  layout: Layout = 'desktop';
  /** Time-based kitchen offsets (§5.3 rule 7), applied only at K0 (p = 1). */
  kitchen: { fov: number; shakeX: number; shakeY: number; pan: number } | null = null;
  /** Damped mouse parallax offset (§3.1), metres; additive, set by core/parallax. */
  parallax = { x: 0, y: 0, weight: 1 };
  /** Camera shake amplitude (m) from the story, a pure function of p (rule 20). */
  shake = { x: 0, y: 0 };
  private readonly pose = makeMonsterPose();
  private readonly fPos = new Vector3();
  private readonly fTarget = new Vector3();
  private readonly outTarget = new Vector3();
  private lastFov = -1;

  constructor() {
    const k = KEYS[0]!;
    this.state = {
      pos: new Vector3(...k.pos),
      target: new Vector3(...k.target),
      fov: k.fov,
      roll: 0,
      follow: 0,
      k0: 0,
    };
  }

  /** Adds the rig's tweens to the master timeline (fromTo with explicit starts, Halo rule 3). */
  addTo(tl: gsap.core.Timeline): void {
    const ease = 'power2.inOut';
    for (let i = 1; i < KEYS.length; i++) {
      const a = KEYS[i - 1]!;
      const b = KEYS[i]!;
      const dur = b.vh - a.vh;
      const first = i === 1;
      tl.fromTo(this.state.pos, xyz(a.pos), { ...xyz(b.pos), duration: dur, ease, immediateRender: first }, a.vh);
      tl.fromTo(this.state.target, xyz(a.target), { ...xyz(b.target), duration: dur, ease, immediateRender: first }, a.vh);
      tl.fromTo(
        this.state,
        { fov: a.fov, roll: rad(a.rollDeg) },
        { fov: b.fov, roll: rad(b.rollDeg), duration: dur, ease, immediateRender: first },
        a.vh,
      );
    }
    // 2→3: swing behind-left of the Monster onto the follow formula (400–440vh).
    tl.fromTo(this.state, { follow: 0 }, { follow: 1, duration: 40, ease: 'power2.inOut', immediateRender: true }, 405);
    // 4: follow round behind the counter, then settle into K0 (730–840vh).
    tl.fromTo(this.state, { k0: 0 }, { k0: 1, duration: 110, ease: 'power2.inOut', immediateRender: true }, 730);
  }

  /** Writes the camera for story vh. Pure given (state, vh, layout). */
  apply(camera: PerspectiveCamera, vh: number): void {
    const s = this.state;
    camera.position.copy(s.pos);
    this.outTarget.copy(s.target);
    let fov = s.fov;
    let roll = s.roll;

    if (s.follow > 0) {
      this.followAt(vh);
      camera.position.lerp(this.fPos, s.follow);
      this.outTarget.lerp(this.fTarget, s.follow);
      fov = lerp(fov, FOLLOW_FOV, s.follow);
      roll = lerp(roll, 0, s.follow);
    }
    if (s.k0 > 0) {
      const k = K0[this.layout];
      camera.position.lerp(k.pos, s.k0);
      this.outTarget.lerp(k.target, s.k0);
      fov = lerp(fov, k.fov, s.k0);
    }

    // Additive layers: story shake (pure of p), parallax (damped), kitchen (time-based, K0 only).
    camera.position.x += this.shake.x + this.parallax.x * this.parallax.weight;
    camera.position.y += this.shake.y + this.parallax.y * this.parallax.weight;
    const k = vh >= 860 ? this.kitchen : null;
    if (k) {
      camera.position.x += k.shakeX - k.pan * 0.5;
      camera.position.y += k.shakeY;
      this.outTarget.x -= k.pan * 0.8;
      fov += k.fov;
    }

    camera.up.set(0, 1, 0);
    camera.lookAt(this.outTarget);
    if (roll !== 0) camera.rotateZ(roll);

    if (this.layout === 'mobile' && s.k0 < 1) fov += MOBILE_FOV_OFFSET * (1 - s.k0);
    if (fov !== this.lastFov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      this.lastFov = fov;
    }
  }

  /** Kampung follow (§3.1 scene 3): offset around the Monster by angle from its forward. */
  private followAt(vh: number): void {
    const pose = monsterPoseAt(vh, this.pose);
    const angle = pose.yaw + followAngleAt(vh);
    const dist = keyed(vh, [
      [440, 6.5],
      [500, 5.5],
      [600, 5.5],
      [640, 6.5],
    ]);
    this.fPos.set(Math.sin(angle) * dist, 2.0, Math.cos(angle) * dist).add(pose.position);
    this.fTarget.set(Math.sin(pose.yaw), 0, Math.cos(pose.yaw)).multiplyScalar(1.0).add(pose.position);
    this.fTarget.y += 1.3;
  }
}

const xyz = ([x, y, z]: [number, number, number]) => ({ x, y, z });
const rad = (deg: number) => (deg * Math.PI) / 180;
