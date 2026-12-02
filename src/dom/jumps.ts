/**
 * Jumps (SPEC §4.4).
 *   [data-jump-vh="180"]   smooth Lenis scroll to a story position, 1.6 s
 *                          (data-jump-duration overrides: "Ulang cerita" rewinds in 3.5 s)
 *   [data-jump="menu"]     far jump: 300 ms fade to black, instant jump, 400 ms fade in
 *   a[href^="#"]           nav links: smooth scroll to the section
 * Chapter rail: ≤ 2 chapters away = smooth, further = fade jump.
 * A far jump lands with the kitchen settled, never half-cooked (onFar).
 */
import gsap from 'gsap';
import type Lenis from 'lenis';

export interface JumpTarget {
  vh?: number;
  id?: string;
}

export type Jump = (target: JumpTarget, far: boolean, duration?: number) => void;

/** Until when a jump owns the scroll (ms, performance.now): the menu stop lets it pass. */
let jumpingUntil = 0;
export const isJumping = (): boolean => performance.now() < jumpingUntil;

export function createJumps(lenis: Lenis, scrollForVh: (vh: number) => number, fade: HTMLElement, reduced: boolean, onFar: () => void): Jump {
  const resolve = (t: JumpTarget): number | HTMLElement | null =>
    t.vh !== undefined ? scrollForVh(t.vh) : t.id ? document.getElementById(t.id) : null;

  const jump: Jump = (target, far, duration = 1.6) => {
    const to = resolve(target);
    if (to === null) return;
    if (far || reduced) {
      gsap
        .timeline()
        .to(fade, { autoAlpha: 1, duration: reduced ? 0.15 : 0.3, ease: 'power2.in' })
        .add(() => {
          jumpingUntil = performance.now() + 150;
          lenis.scrollTo(to, { immediate: true, force: true });
          onFar();
        })
        .to(fade, { autoAlpha: 0, duration: reduced ? 0.2 : 0.4, ease: 'power2.out' });
    } else {
      // A time bound, not onComplete: a user scroll can cut the tween short.
      jumpingUntil = performance.now() + duration * 1000 + 150;
      lenis.scrollTo(to, { duration });
    }
    if (to instanceof HTMLElement) {
      if (!to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
      to.focus({ preventScroll: true });
    }
  };

  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-jump-vh], [data-jump], a[href^="#"]');
    if (!el) return;
    if (el.dataset.jumpVh) {
      e.preventDefault();
      jump({ vh: Number(el.dataset.jumpVh) }, false, Number(el.dataset.jumpDuration ?? 1.6));
      return;
    }
    const id = el.dataset.jump ?? el.getAttribute('href')?.slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    jump({ id }, !!el.dataset.jump);
  });

  return jump;
}
