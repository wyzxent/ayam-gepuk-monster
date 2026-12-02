/**
 * Kitchen FX (SPEC §5.3 rule 6): sambal splash, flame burst, crumbs. One
 * pooled Points object, allocated at load (size from the tier, §7.3); no
 * allocation per click. Time-based on purpose (rule 22).
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three';

export type FxKind = 'sambal' | 'flame' | 'crumbs' | 'oil';

const PRESETS: Record<FxKind, { color: number; count: number; speed: number; up: number; life: number; size: number; gravity: number }> = {
  sambal: { color: 0xe43a1f, count: 26, speed: 1.6, up: 1.8, life: 0.55, size: 0.05, gravity: -7 },
  flame: { color: 0xff7a1a, count: 40, speed: 0.6, up: 2.4, life: 0.5, size: 0.12, gravity: 1.5 },
  oil: { color: 0xffd27a, count: 18, speed: 1.0, up: 1.4, life: 0.35, size: 0.03, gravity: -6 },
  crumbs: { color: 0xc98a3a, count: 14, speed: 0.8, up: 0.6, life: 0.5, size: 0.03, gravity: -6 },
};

export class KitchenFx {
  readonly points: Points;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly size: Float32Array;
  private readonly alpha: Float32Array;
  private readonly vel: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly grav: Float32Array;
  private readonly baseSize: Float32Array;
  private next = 0;
  private readonly _c = new Color();

  constructor(readonly capacity: number) {
    const n = capacity;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1);
    this.life = new Float32Array(n).fill(1);
    this.grav = new Float32Array(n);
    this.baseSize = new Float32Array(n);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    g.setAttribute('color', new BufferAttribute(this.col, 3));
    g.setAttribute('size', new BufferAttribute(this.size, 1));
    g.setAttribute('alpha', new BufferAttribute(this.alpha, 1));
    this.points = new Points(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute float size; attribute float alpha; attribute vec3 color;
          varying float vA; varying vec3 vC;
          void main() {
            vA = alpha; vC = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = min(size * 900.0 / -mv.z, 64.0);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vA; varying vec3 vC;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.15, d));
          }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.name = 'kitchenFx';
  }

  emit(kind: FxKind, at: Vector3, scale = 1): void {
    const p = PRESETS[kind];
    this._c.setHex(p.color);
    for (let k = 0; k < p.count * scale; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const a = Math.random() * Math.PI * 2;
      const s = p.speed * (0.4 + Math.random() * 0.6);
      this.pos.set([at.x, at.y, at.z], i * 3);
      this.vel.set([Math.cos(a) * s, p.up * (0.5 + Math.random() * 0.5), Math.sin(a) * s], i * 3);
      this.col.set([this._c.r, this._c.g, this._c.b], i * 3);
      this.age[i] = 0;
      this.life[i] = p.life * (0.7 + Math.random() * 0.6);
      this.grav[i] = p.gravity;
      this.baseSize[i] = p.size * (0.6 + Math.random() * 0.8);
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.capacity; i++) {
      if (this.age[i]! >= this.life[i]!) {
        this.alpha[i] = 0;
        continue;
      }
      this.age[i]! += dt;
      const j = i * 3;
      this.vel[j + 1]! += this.grav[i]! * dt;
      this.pos[j]! += this.vel[j]! * dt;
      this.pos[j + 1]! += this.vel[j + 1]! * dt;
      this.pos[j + 2]! += this.vel[j + 2]! * dt;
      const k = this.age[i]! / this.life[i]!;
      this.alpha[i] = 1 - k;
      this.size[i] = this.baseSize[i]! * (1 - k * 0.5);
    }
    const g = this.points.geometry;
    g.attributes.position!.needsUpdate = true;
    g.attributes.alpha!.needsUpdate = true;
    g.attributes.size!.needsUpdate = true;
    g.attributes.color!.needsUpdate = true;
  }
}
