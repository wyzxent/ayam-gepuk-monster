/**
 * Analytic particles (SPEC §3.2, §4.2 "analytic particles", §9.8 #2, #11).
 * No simulation state: every position is a closed-form function of the
 * seed, story vh (scroll-driven parts) and idle t (drift only).
 *
 *   fireflies: loops around the reban and along the lorong; fade to 0 during
 *              the smoke burst (305–340vh) and near the kitchen fire
 *   embers:    rise from the blast 330–420vh, height a pure function of vh
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, ShaderMaterial } from 'three';
import { keyed, range, seeded, toVh } from '../core/story';
import { LORONG } from '../world/layout';
import type { Stage } from './stage';

const vert = /* glsl */ `
  attribute vec4 seed; // xyz base position, w random
  uniform float uTime, uVh, uMode, uSize;
  varying float vA;
  void main() {
    vec3 p = seed.xyz;
    float r = seed.w;
    if (uMode < 0.5) {
      // Firefly: slow Lissajous drift around its base (idle time only), soft blink.
      float t = uTime * (0.25 + r * 0.25) + r * 40.0;
      p += vec3(sin(t) * 0.8, sin(t * 1.7) * 0.35 + 0.2, cos(t * 0.8) * 0.8);
      vA = 0.35 + 0.65 * smoothstep(-0.2, 1.0, sin(uTime * (1.5 + r * 2.0) + r * 20.0));
    } else {
      // Ember: launched at 330vh, rises and drifts as a function of vh (reversible).
      float k = clamp((uVh - 330.0 - r * 25.0) / 90.0, 0.0, 1.0);
      p += vec3(sin(r * 30.0) * k * 2.5, k * (2.0 + r * 4.0), cos(r * 30.0) * k * 2.5);
      p.x += sin(uTime * 2.0 + r * 9.0) * 0.05;
      vA = k > 0.0 ? (1.0 - k) : 0.0;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = min(uSize * (0.6 + r * 0.8) * 300.0 / -mv.z, 48.0);
    gl_Position = projectionMatrix * mv;
  }`;

const frag = /* glsl */ `
  uniform vec3 uColor; uniform float uFade;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * vA * uFade);
  }`;

function cloud(count: number, mode: number, color: [number, number, number], size: number, place: (r: () => number) => [number, number, number]) {
  const rand = seeded(mode * 1000 + count);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seeds.set([...place(rand), rand()], i * 4);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('seed', new BufferAttribute(seeds, 4));
  const m = new ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uVh: { value: 0 },
      uMode: { value: mode },
      uSize: { value: size },
      uColor: { value: color },
      uFade: { value: 1 },
    },
  });
  const pts = new Points(g, m);
  pts.frustumCulled = false;
  return { pts, m };
}

export class ParticlesStage implements Stage {
  readonly name = 'particles';
  readonly group = new Group();
  readonly range = range(0);
  private readonly flies;
  private readonly embers;

  constructor(fireflies: number) {
    this.group.name = 'particles';
    this.flies = cloud(fireflies, 0, [0.85, 1.0, 0.45], 0.09, (r) => {
      // Two thirds around the reban yard, the rest along the lorong.
      if (r() < 0.66) return [(r() - 0.5) * 16, 0.4 + r() * 2.2, (r() - 0.5) * 12];
      const p = LORONG.getPointAt(r());
      return [p.x + (r() - 0.5) * 10, 0.4 + r() * 2.5, p.z + (r() - 0.5) * 6];
    });
    this.embers = cloud(Math.round(fireflies * 0.8), 1, [1.0, 0.55, 0.15], 0.07, (r) => [(r() - 0.5) * 2.4, 0.4 + r() * 1.2, (r() - 0.5) * 1.6]);
    this.group.add(this.flies.pts, this.embers.pts);
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    this.flies.m.uniforms.uTime!.value = t;
    // Fade out for the smoke burst and before the kitchen fire (§3.2).
    this.flies.m.uniforms.uFade!.value = keyed(vh, [
      [300, 1],
      [312, 0],
      [340, 0],
      [370, 1],
      [700, 1],
      [780, 0],
    ]);
    this.embers.m.uniforms.uVh!.value = vh;
    this.embers.m.uniforms.uTime!.value = t;
    this.embers.pts.visible = vh > 325 && vh < 440;
  }
}
