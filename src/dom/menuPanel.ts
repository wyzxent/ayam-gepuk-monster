/**
 * Menu panel (SPEC §5.4, §6.6, §8.4). Built from copy + menu.ts.
 *   - protein tabs: ARIA tabs pattern, arrow keys move + select
 *   - set chips A–H: radio group, roving tabindex, arrow keys
 *   - set card: food image (avif/webp srcset), name, included line, price,
 *     quantity stepper, "Tambah ke order · RMn"
 * The DOM updates instantly; the 3D kitchen catches up (§5.3 rule 1).
 */
import { copy } from '../copy';
import { getSet, PROTEINS, SET_CODES, type MenuSet, type Protein, type SetCode } from '../data/menu';
import type { Cart, Selection } from '../order/cart';

const WIDTHS = [480, 800, 1200] as const;

/** URL of one food image size; ?v= changes with the files so a new photo is never hidden by cache. */
const foodUrl = (set: MenuSet, w: number, ext: 'avif' | 'webp') => `${import.meta.env.BASE_URL}${set.image}-${w}.${ext}?v=${__FOOD_VERSION__}`;

export function srcset(set: MenuSet, ext: 'avif' | 'webp'): string {
  return WIDTHS.map((w) => `${foodUrl(set, w, ext)} ${w}w`).join(', ');
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('data-') || k.startsWith('aria-') || k === 'role') el.setAttribute(k, String(v));
    else (el as unknown as Record<string, unknown>)[k] = v;
  }
  el.append(...kids);
  return el;
};
export { h };

export interface MenuPanel {
  /** Flash the CSS "GEPUK!" punch on the image (fallback / no-WebGL, §5.5). */
  punch(): void;
}

export function mountMenuPanel(host: HTMLElement, sel: Selection, cart: Cart, toast: (msg: string) => void, onAdd: () => void): MenuPanel {
  // Tabs
  const tablist = h('div', { role: 'tablist', 'aria-label': copy.menu.tabsLabel, className: 'tabs' });
  const tabs = PROTEINS.map((p) =>
    h('button', { type: 'button', role: 'tab', id: `tab-${p}`, 'aria-controls': 'set-card', 'data-protein': p, className: 'tab' }, copy.menu.proteins[p].tab),
  );
  tablist.append(...tabs);

  // Chips
  const chips = SET_CODES.map((c) =>
    h('button', { type: 'button', role: 'radio', 'data-code': c, className: 'chip' }, copy.menu.setChip(c)),
  );
  const group = h('div', { role: 'radiogroup', 'aria-label': copy.menu.chipsLabel, className: 'chips' }, ...chips);

  // Card
  const avif = h('source', { type: 'image/avif', sizes: '(max-width: 768px) 44vw, (orientation: portrait) 44vw, 400px' });
  const webp = h('source', { type: 'image/webp', sizes: '(max-width: 768px) 44vw, (orientation: portrait) 44vw, 400px' });
  const img = h('img', { width: 1200, height: 896, decoding: 'async', loading: 'lazy', className: 'set-img' });
  const picture = h('picture', { className: 'set-picture' }, avif, webp, img);
  const name = h('h3', { className: 'set-name' });
  const addon = h('p', { className: 'set-addon' });
  const price = h('p', { className: 'set-price' });
  const qtyOut = h('output', { className: 'qty-value', 'aria-live': 'polite' });
  const minus = h('button', { type: 'button', className: 'qty-btn', 'aria-label': copy.menu.qtyDecrease }, '−');
  const plus = h('button', { type: 'button', className: 'qty-btn', 'aria-label': copy.menu.qtyIncrease }, '+');
  const qty = h('div', { className: 'qty' }, h('span', { className: 'qty-label' }, copy.menu.quantityLabel), minus, qtyOut, plus);
  const add = h('button', { type: 'button', className: 'btn btn-primary add-btn' });
  const card = h(
    'div',
    { id: 'set-card', role: 'tabpanel', className: 'set-card' },
    picture,
    name,
    addon,
    h('p', { className: 'included' }, copy.menu.included),
    price,
    h('div', { className: 'set-actions' }, qty, add),
  );
  host.replaceChildren(tablist, group, card);

  const render = () => {
    const set = sel.set;
    tabs.forEach((t) => {
      const on = t.dataset.protein === sel.protein;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    card.setAttribute('aria-labelledby', `tab-${sel.protein}`);
    host.dataset.protein = sel.protein;
    chips.forEach((c) => {
      const on = c.dataset.code === sel.code;
      c.setAttribute('aria-checked', String(on));
      c.tabIndex = on ? 0 : -1;
      c.title = getSet(sel.protein, c.dataset.code as SetCode).name;
    });
    avif.srcset = srcset(set, 'avif');
    webp.srcset = srcset(set, 'webp');
    img.src = foodUrl(set, 800, 'webp');
    img.alt = copy.menu.imageAlt(set.name);
    name.textContent = set.name;
    addon.textContent = set.addon ? `${copy.menu.setChip(set.code)} · ${copy.menu.addons[set.addon]}` : `${copy.menu.setChip(set.code)} · ${copy.menu.addonNone}`;
    price.textContent = copy.menu.price(set.priceRM);
    qtyOut.textContent = String(sel.qty);
    minus.disabled = sel.qty <= 1;
    add.textContent = copy.menu.addButton(set.priceRM * sel.qty);
  };
  sel.subscribe(render);
  render();

  // Interaction
  tablist.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[role=tab]');
    if (t) sel.setProtein(t.dataset.protein as Protein);
  });
  group.addEventListener('click', (e) => {
    const c = (e.target as Element).closest<HTMLElement>('[role=radio]');
    if (c) sel.setCode(c.dataset.code as SetCode);
  });
  arrowKeys(tablist, tabs, (el) => sel.setProtein(el.dataset.protein as Protein));
  arrowKeys(group, chips, (el) => sel.setCode(el.dataset.code as SetCode));
  minus.addEventListener('click', () => sel.setQty(sel.qty - 1));
  plus.addEventListener('click', () => sel.setQty(sel.qty + 1));
  add.addEventListener('click', () => {
    cart.add(sel.set, sel.qty);
    toast(copy.menu.addedToast(cart.count));
    onAdd();
    sel.setQty(1);
  });

  return {
    punch() {
      picture.classList.remove('is-punch');
      void picture.offsetWidth;
      picture.classList.add('is-punch');
    },
  };
}

/** Arrow keys / Home / End move focus and select (tabs + radio group patterns). */
function arrowKeys(container: HTMLElement, items: HTMLElement[], select: (el: HTMLElement) => void): void {
  container.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    let j = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % items.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = items.length - 1;
    else return;
    e.preventDefault();
    select(items[j]!);
    items[j]!.focus();
  });
}
