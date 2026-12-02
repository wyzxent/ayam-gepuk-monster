/**
 * Scrubbed story text (SPEC §3.1 Text column, Halo rule 11).
 *
 * Any element with data-vh="inStart inEnd outStart outEnd" (story vh) fades
 * and rises in over [inStart, inEnd] and drifts up and out over
 * [outStart, outEnd]. inStart = inEnd = 0 means "visible on load".
 * data-blur adds a 0 → 8px blur on the way out (hero H1).
 *
 * All tweens are fromTo with explicit start values on the master timeline,
 * so the text is a pure function of p, in both directions.
 * Line-mask reveals (SplitText) and the load intro land in M2.
 */

const RISE = 24;
const DRIFT = 30;

/** reduced: fade-only text, no movement, blur or scale (§8.2). */
export function addStoryText(tl: gsap.core.Timeline, root: ParentNode, reduced = false): void {
  const RISE_PX = reduced ? 0 : RISE;
  const DRIFT_PX = reduced ? 0 : DRIFT;
  for (const el of root.querySelectorAll<HTMLElement>('[data-vh]')) {
    const parts = el.dataset.vh!.trim().split(/\s+/).map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
      throw new Error(`data-vh needs 4 numbers: "${el.dataset.vh}"`);
    }
    const [a, b, c, d] = parts as [number, number, number, number];
    const blur = !reduced && el.hasAttribute('data-blur');
    const visibleOnLoad = b <= 0;

    if (visibleOnLoad) {
      tl.set(el, { autoAlpha: 1, y: 0, ...(blur ? { filter: 'blur(0px)' } : {}) }, 0);
    } else {
      tl.fromTo(
        el,
        { autoAlpha: 0, y: RISE_PX },
        { autoAlpha: 1, y: 0, duration: b - a, ease: 'power3.out', immediateRender: true },
        a,
      );
    }
    tl.fromTo(
      el,
      { autoAlpha: 1, y: 0, ...(blur ? { filter: 'blur(0px)' } : {}) },
      {
        autoAlpha: 0,
        y: -DRIFT_PX,
        ...(blur ? { filter: 'blur(8px)' } : {}),
        duration: d - c,
        ease: 'power2.in',
        immediateRender: false,
      },
      c,
    );
  }

  // Hero H1 scales 1 → 1.06 over 0–80vh (§3.1 scene 1).
  const h1 = root.querySelector<HTMLElement>('#hero-h1');
  if (h1 && !reduced) tl.fromTo(h1, { scale: 1 }, { scale: 1.06, duration: 80, ease: 'none', immediateRender: true }, 0);
}
