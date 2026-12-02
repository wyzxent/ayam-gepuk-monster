/**
 * Still layer behind the canvas. Before 3D is ready it is the hero poster
 * (the LCP-safe first paint, §7.4) and then whichever scene still matches the
 * scroll position; in the static fallback (§8.3) it is the whole journey,
 * cross-fading between stills with a slow Ken Burns drift.
 */
import { stillFor, STILL_WIDTHS } from '../core/stills';
import { toVh } from '../core/story';

export interface StillLayer {
  update(p: number): void;
  hide(): void;
  show(): void;
}

const src = (id: string, ext: string) =>
  STILL_WIDTHS.map((w) => `${import.meta.env.BASE_URL}stills/${id}-${w}.${ext} ${w}w`).join(', ');

export function mountStills(layer: HTMLElement): StillLayer {
  const frames = [layer.querySelector<HTMLElement>('.still')!, document.createElement('div')];
  frames[1]!.className = 'still';
  frames[1]!.innerHTML = frames[0]!.innerHTML;
  layer.append(frames[1]!);
  let front = 0;
  let current = 'hero';
  let hidden = false;

  const set = (frame: HTMLElement, id: string) => {
    const [avif, webp] = frame.querySelectorAll('source');
    const img = frame.querySelector('img')!;
    avif!.srcset = src(id, 'avif');
    webp!.srcset = src(id, 'webp');
    img.src = `${import.meta.env.BASE_URL}stills/${id}-1600.webp`;
  };

  return {
    update(p) {
      if (hidden) return;
      const id = stillFor(toVh(p)).id;
      if (id === current) return;
      current = id;
      const back = 1 - front;
      set(frames[back]!, id);
      frames[back]!.classList.add('is-front');
      frames[front]!.classList.remove('is-front');
      front = back;
    },
    hide() {
      hidden = true;
      layer.classList.add('is-hidden');
    },
    show() {
      hidden = false;
      layer.classList.remove('is-hidden');
    },
  };
}
