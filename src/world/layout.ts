/**
 * World layout (metres, Y up). The reban is at the origin (§3).
 *
 * Shared by stages and the camera rig so that "camera by formula of the
 * Monster's spline position" (§3.1 scene 3) reads the exact same numbers the
 * Monster stage uses. Everything here is pure: same vh in, same pose out.
 *
 * Facing convention: characters face +Z at rest (what Blender's −Y "front"
 * becomes after glTF export). Yaw 0 = facing +Z, toward the hero camera.
 */
import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, keyed, ramp, smooth, walkDistance } from '../core/story';

export const REBAN_POS = new Vector3(0, 0, 0);
/** Height of the coop floor (it stands on short stilts). */
export const REBAN_FLOOR_Y = 0.4;
export const ROOSTER_POS = new Vector3(0, REBAN_FLOOR_Y, 0);

/** Monster height after Blender cleanup (§9.10 step 3). */
export const MONSTER_HEIGHT = 2.2;
/** Rooster height after Blender cleanup (§9.10 step 3). */
export const ROOSTER_HEIGHT = 0.5;

/** The lorong kampung, reban → stall, ~65 m (§3.1 scene 3). Ends behind the counter. */
export const LORONG = new CatmullRomCurve3(
  [
    new Vector3(0, 0, 0),
    new Vector3(0.4, 0, -4),
    new Vector3(-2.5, 0, -14),
    new Vector3(-3, 0, -26),
    new Vector3(0, 0, -38),
    new Vector3(3.5, 0, -48),
    new Vector3(4.6, 0, -56),
    new Vector3(4.2, 0, -60.6),
    new Vector3(2, 0, -62),
  ],
  false,
  'centripetal',
);
export const LORONG_LENGTH = LORONG.getLength();

/** Stall (dapur) anchor: centre of the counter front edge. */
export const DAPUR_POS = new Vector3(2, 0, -60.6);

/** Walk window in story vh: leaves the reban after the flex, stops behind the counter (§3.1). */
export const WALK_START_VH = 430;
export const WALK_END_VH = 760;
/** Metres per full stomp_walk cycle (two steps), measured from the clip (art/3d/CLEANUP.md). */
export const STRIDE_LENGTH = 0.8;

export interface MonsterPose {
  position: Vector3;
  /** Rotation about Y. 0 = facing +Z. */
  yaw: number;
  /** Metres walked along the lorong. Drives walk-clip time (§4.2 rule 16). */
  distance: number;
  /** 0–1 walk-cycle phase, from distance (feet stay planted both ways). */
  phase: number;
}

const _tangent = new Vector3();

/** Pure: Monster pose at story vh. Writes into `out` (no allocation per frame). */
export function monsterPoseAt(vh: number, out: MonsterPose): MonsterPose {
  const u = ramp(vh, WALK_START_VH, WALK_END_VH);
  const s = walkDistance(u);
  LORONG.getPointAt(s, out.position);
  LORONG.getTangentAt(clamp(s, 0.001, 0.999), _tangent);
  const pathYaw = Math.atan2(_tangent.x, _tangent.z);

  // Faces the camera (+Z) at the reban, turns onto the path 400–440,
  // turns back to face the counter/customer 740–775.
  const toPath = smooth(vh, 400, 440);
  const toFront = smooth(vh, 740, 775);
  out.yaw = lerpAngle(lerpAngle(0, pathYaw, toPath), 0, toFront);

  out.distance = s * LORONG_LENGTH;
  out.phase = (out.distance / STRIDE_LENGTH) % 1;
  return out;
}

export function makeMonsterPose(): MonsterPose {
  return { position: new Vector3(), yaw: 0, distance: 0, phase: 0 };
}

export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * Kampung follow camera (§3.1 scene 3): offset angle around the Monster,
 * measured from its forward direction. 180° = behind, 135° = behind-left,
 * 90° = left side, ~15° = in front (walks toward a camera that backs up).
 */
export function followAngleAt(vh: number): number {
  const deg = keyed(vh, [
    [440, 140],
    [470, 135],
    [500, 90],
    [590, 90],
    [630, 18],
  ]);
  return (deg * Math.PI) / 180;
}

/**
 * Kitchen framing K0 (§3.1 scene 4): a customer standing at the counter,
 * eye level ~1.65 m, ~2.7 m from the plate, so the nasi + protein read.
 * Desktop: Monster + counter left of centre (right 40% for the menu panel).
 */
export const K0 = {
  desktop: {
    pos: new Vector3(3.0, 1.65, -58.2),
    target: new Vector3(2.75, 1.3, -61.2),
    fov: 42,
  },
  /** Mobile: Monster centred in the top half (§5.4). Refined in M6. */
  mobile: {
    pos: new Vector3(1.95, 1.75, -57.6),
    target: new Vector3(1.95, 1.05, -61.2),
    fov: 50,
  },
} as const;
