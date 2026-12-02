/**
 * WebGLRenderer setup: DPR cap per tier, resize, context loss (SPEC §2, §7.5).
 * Unrecoverable loss → static fallback arrives in M7; for now it logs and
 * stops rendering until the context is restored.
 */
import { ACESFilmicToneMapping, type PerspectiveCamera, SRGBColorSpace, WebGLRenderer } from 'three';
import type { Tier } from './tier';

export interface RendererHandle {
  renderer: WebGLRenderer;
  /** False while the WebGL context is lost. */
  readonly alive: boolean;
  resize(camera: PerspectiveCamera): void;
  /** Runtime tier drop (§7.3 monitor): new DPR cap takes effect immediately. */
  setTier(tier: Tier, camera: PerspectiveCamera): void;
}

export function createRenderer(canvas: HTMLCanvasElement, initialTier: Tier): RendererHandle {
  let tier = initialTier;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: tier.msaa,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x0f1a2b, 1);

  let alive = true;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // allow restore
    alive = false;
    console.warn('[renderer] WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    alive = true;
    console.info('[renderer] WebGL context restored');
  });

  return {
    renderer,
    get alive() {
      return alive;
    },
    resize(camera) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, tier.dprCap));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    setTier(t, camera) {
      tier = t;
      console.info(`[renderer] tier → ${t.name}`);
      this.resize(camera);
    },
  };
}
