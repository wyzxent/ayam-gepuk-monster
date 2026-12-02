/**
 * Night: sky dome, moon, moonlight and the ground the whole journey stands on
 * (§3.2 "always present"). Clouds and fireflies arrive in M2.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { keyed, range, toVh } from '../core/story';
import { LORONG } from '../world/layout';
import type { Stage } from './stage';

const MOON_DIR = new Vector3(-0.32, 0.2, -1).normalize();

export class NightStage implements Stage {
  readonly name = 'night';
  readonly group = new Group();
  readonly range = range(0);
  private readonly moonLight: DirectionalLight;
  private readonly moonGlow: MeshBasicMaterial;

  constructor() {
    this.group.name = 'night';

    const sky = new Mesh(
      new SphereGeometry(400, 32, 16),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new Color(0x03060d) },
          uHorizon: { value: new Color(0x1b2c4a) },
          uMoonDir: { value: MOON_DIR },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww; // always at the far plane
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop, uHorizon, uMoonDir;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(uHorizon, uTop, pow(h, 0.45));
            float halo = pow(max(dot(normalize(vDir), uMoonDir), 0.0), 40.0);
            c += vec3(0.35, 0.42, 0.6) * halo * 0.5;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    );
    sky.name = 'sky';
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    this.group.add(sky);

    const moon = new Mesh(new SphereGeometry(9, 24, 12), new MeshBasicMaterial({ color: 0xfff6dc, fog: false }));
    moon.position.copy(MOON_DIR).multiplyScalar(300);
    moon.name = 'moon';
    this.group.add(moon);
    this.moonGlow = new MeshBasicMaterial({ color: 0x9fb6ff, transparent: true, opacity: 0.12, fog: false, depthWrite: false });
    const glow = new Mesh(new SphereGeometry(16, 24, 12), this.moonGlow);
    glow.position.copy(moon.position);
    this.group.add(glow);

    this.group.add(new HemisphereLight(0x3a4f80, 0x0e0b0a, 0.9));
    this.moonLight = new DirectionalLight(0xb4c6ff, 1.6);
    this.moonLight.name = 'moonlight';
    this.group.add(this.moonLight, this.moonLight.target);
    // Soft cool fill from the camera side: the moon is a backlight in most shots.
    const fill = new DirectionalLight(0x8fa6d8, 0.7);
    fill.position.set(10, 12, 40);
    this.group.add(fill);

    // Ground: large dark plane. Noise displacement + Poly Haven textures in M2 (§9.8 #7).
    const ground = new Mesh(new PlaneGeometry(400, 400), new MeshStandardMaterial({ color: 0x1d2416, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.name = 'ground';
    this.group.add(ground);

    const path = new Mesh(lorongRibbon(2.6), new MeshStandardMaterial({ color: 0x4a3c2c, roughness: 1 }));
    path.position.y = 0.01;
    path.name = 'lorong';
    this.group.add(path);
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    // Moonlight rakes across the yard during the hero (§3.1 scene 1): a pure function of p.
    const sweep = keyed(vh, [
      [0, -0.6],
      [120, -0.2],
      [860, 0.4],
    ]);
    this.moonLight.position.set(MOON_DIR.x * 50 + sweep * 20, 40, MOON_DIR.z * 50);
    // Idle: slow moon-glow breathing (additive, t only).
    this.moonGlow.opacity = 0.12 + Math.sin(t * 0.7) * 0.02;
  }
}

/** Flat ribbon along the lorong spline, `width` metres wide, extended back past the reban. */
function lorongRibbon(width: number): BufferGeometry {
  const n = 160;
  const pos = new Float32Array((n + 1) * 2 * 3);
  const idx: number[] = [];
  const pt = new Vector3();
  const tan = new Vector3();
  const side = new Vector3();
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    LORONG.getPointAt(u, pt);
    LORONG.getTangentAt(u, tan);
    side.crossVectors(up, tan).normalize().multiplyScalar(width / 2);
    pos.set([pt.x - side.x, 0, pt.z - side.z, pt.x + side.x, 0, pt.z + side.z], i * 6);
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
