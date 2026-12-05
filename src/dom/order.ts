/**
 * Order section (SPEC §6.8, A9, A15): cart list, form, validation, WhatsApp
 * hand-off, delivery links, the fixed order tray button and the nav badge.
 * Form fields are never stored; they only go into the WhatsApp text.
 */
import { copy } from '../copy';
import { business, isPlaceholder } from '../data/business';
import type { Cart } from '../order/cart';
import { buildMessage, type OrderForm, type OrderMethod, type SpiceLevel, validateOrder, whatsappUrl } from '../order/whatsapp';
import { h } from './menuPanel';

export function mountOrder(host: HTMLElement, cart: Cart, toast: (msg: string) => void): void {
  const f = copy.order.fields;
  const list = h('ul', { className: 'cart-lines' });
  const empty = h('p', { className: 'empty' }, copy.order.empty);
  const total = h('p', { className: 'cart-total' });
  const emptyErr = h('p', { className: 'field-error', id: 'err-empty', hidden: true }, copy.order.errorEmpty);

  const nameInput = h('input', {
    id: 'order-name',
    name: 'name',
    type: 'text',
    autocomplete: 'name',
    placeholder: f.namePlaceholder,
    maxLength: 60,
    enterKeyHint: 'send',
  });
  const nameErr = h('p', { className: 'field-error', id: 'err-name', hidden: true }, copy.order.errorName);
  const radio = (value: OrderMethod, label: string, checked: boolean) =>
    h('label', { className: 'radio' }, h('input', { type: 'radio', name: 'method', value, checked }), h('span', {}, label));
  const spiceRadio = (value: SpiceLevel, checked: boolean) =>
    h('label', { className: 'radio' }, h('input', { type: 'radio', name: 'spice', value, checked }), h('span', {}, f.spice[value]));
  const noteInput = h('input', { id: 'order-note', name: 'note', type: 'text', placeholder: f.notePlaceholder, maxLength: 200, enterKeyHint: 'send' });
  const submit = h('button', { type: 'submit', className: 'btn btn-primary btn-wa' }, copy.order.submit);

  const form = h(
    'form',
    { className: 'order-form', noValidate: true },
    h('div', { className: 'field' }, h('label', { htmlFor: 'order-name' }, f.nameLabel), nameInput, nameErr),
    h('fieldset', { className: 'field' }, h('legend', {}, f.methodLabel), radio('takeaway', f.methodTakeaway, true), radio('dineIn', f.methodDineIn, false)),
    h('fieldset', { className: 'field' }, h('legend', {}, f.spiceLabel), spiceRadio('biasa', false), spiceRadio('pedas', true), spiceRadio('extra', false)),
    h('div', { className: 'field' }, h('label', { htmlFor: 'order-note' }, f.noteLabel), noteInput),
    emptyErr,
    submit,
    h('p', { className: 'fine' }, copy.order.helper),
  );

  const link = (href: string, label: string, brand: 'grab' | 'foodpanda') => {
    const logo = h('img', { className: 'btn-logo', src: `${import.meta.env.BASE_URL}brand/delivery/${brand}.svg`, alt: '', width: brand === 'grab' ? 56 : 22, height: 22 });
    const a = h('a', { className: `btn btn-delivery btn-${brand}`, href, target: '_blank', rel: 'noopener' }, logo, label);
    if (isPlaceholder(href)) a.setAttribute('aria-disabled', 'true');
    return a;
  };
  const delivery = h(
    'div',
    { className: 'delivery' },
    h('h3', {}, copy.order.deliveryHeading),
    h('div', { className: 'delivery-links' }, link(business.grabFoodUrl, copy.order.grabFood, 'grab'), link(business.foodpandaUrl, copy.order.foodpanda, 'foodpanda')),
  );

  host.replaceChildren(
    h('div', { className: 'tray' }, h('h3', { className: 'tray-heading' }, copy.order.trayHeading), empty, list, total),
    form,
    delivery,
  );

  // Fixed tray button + nav badge (§3.2).
  const trayBtn = document.querySelector<HTMLAnchorElement>('#tray-button')!;
  const badge = document.querySelector<HTMLElement>('#nav-badge')!;

  const render = () => {
    const items = cart.items;
    list.replaceChildren(
      ...items.map((l) => {
        const rm = h('button', { type: 'button', className: 'link-btn' }, copy.order.remove);
        rm.addEventListener('click', () => cart.remove(l.set.id));
        return h('li', {}, h('span', {}, copy.order.lineItem(l.qty, l.set.code, l.set.name, l.qty * l.set.priceRM)), rm);
      }),
    );
    empty.hidden = items.length > 0;
    total.hidden = items.length === 0;
    total.textContent = copy.order.total(cart.totalRM);
    if (items.length) emptyErr.hidden = true;
    trayBtn.hidden = items.length === 0;
    trayBtn.textContent = copy.order.trayButton(cart.count, cart.totalRM);
    badge.hidden = items.length === 0;
    badge.textContent = String(cart.count);
  };
  cart.subscribe(render);
  render();

  nameInput.addEventListener('input', () => {
    if (nameInput.value.trim()) setError(nameInput, nameErr, false);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data: OrderForm = {
      name: nameInput.value,
      method: (form.querySelector<HTMLInputElement>('input[name=method]:checked')?.value as OrderMethod) ?? 'takeaway',
      note: noteInput.value,
      spice: (form.querySelector<HTMLInputElement>('input[name=spice]:checked')?.value as SpiceLevel) ?? undefined,
    };
    const errors = validateOrder(cart.items, data);
    emptyErr.hidden = !errors.includes('empty');
    setError(nameInput, nameErr, errors.includes('name'));
    if (errors.length) {
      (errors.includes('name') ? nameInput : submit).focus();
      return;
    }
    const url = whatsappUrl(business.whatsappNumber, buildMessage(cart.items, data));
    const win = window.open(url, '_blank', 'noopener');
    if (!win) location.href = url;
    toast(copy.order.whatsappOpened);
  });
}

function setError(input: HTMLInputElement, msg: HTMLElement, on: boolean): void {
  msg.hidden = !on;
  input.setAttribute('aria-invalid', String(on));
  if (on) input.setAttribute('aria-describedby', msg.id);
  else input.removeAttribute('aria-describedby');
}
