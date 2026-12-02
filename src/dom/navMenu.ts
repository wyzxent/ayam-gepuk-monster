/**
 * Hamburger nav for the stacked (narrow / portrait) layout. On wide landscape
 * the CSS shows the links inline and the toggle is hidden, so this is inert.
 * Closes on link tap, Escape (focus back to the toggle) and a tap outside.
 */
import { copy } from '../copy';

export function mountNavMenu(): void {
  const header = document.querySelector<HTMLElement>('.nav')!;
  const toggle = document.querySelector<HTMLButtonElement>('#nav-toggle')!;
  const panel = document.querySelector<HTMLElement>('#nav-menu')!;

  const set = (open: boolean) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? copy.nav.menuClose : copy.nav.menuOpen);
  };
  const isOpen = () => header.classList.contains('is-open');

  toggle.addEventListener('click', () => set(!isOpen()));
  panel.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) set(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      set(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && !header.contains(e.target as Node)) set(false);
  });
  // Rotating to landscape shows the inline links again; don't leave it "open".
  matchMedia('(min-width: 901px) and (orientation: landscape)').addEventListener('change', (e) => e.matches && set(false));
}
