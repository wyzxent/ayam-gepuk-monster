/**
 * Full menu as a plain HTML table (SPEC §8.3 no-JS requirement, §7.4 "menu
 * works before 3D"). The build pre-renders it into index.html; this is the
 * runtime fallback when the placeholder is still empty (e.g. dev server).
 * Same markup source as the pre-render, so the two can't drift.
 */
import { menuTableHtml } from '../data/static';

export function renderMenuTable(host: HTMLElement): void {
  host.innerHTML = menuTableHtml(); // built from our own escaped copy + menu data
}
