/**
 * WhatsApp hand-off (SPEC A9, §6.8). Pure functions: build the message, the
 * wa.me link, and validate the form. Nothing is sent anywhere by the site;
 * the visitor's own WhatsApp opens with the text pre-written (A15).
 */
import { copy } from '../copy';
import type { CartLine } from './cart';

export type OrderMethod = 'takeaway' | 'dineIn';

export type SpiceLevel = 'biasa' | 'pedas' | 'extra';

export interface OrderForm {
  name: string;
  method: OrderMethod;
  note: string;
  /** Tahap pedas; the line is left out when not given. */
  spice?: SpiceLevel;
}

export type OrderError = 'empty' | 'name';

export function validateOrder(lines: readonly CartLine[], form: OrderForm): OrderError[] {
  const errors: OrderError[] = [];
  if (lines.length === 0) errors.push('empty');
  if (form.name.trim() === '') errors.push('name');
  return errors;
}

export function methodLabel(m: OrderMethod): string {
  return m === 'takeaway' ? copy.order.fields.methodTakeaway : copy.order.fields.methodDineIn;
}

/** Exactly the §6.8 layout. The Nota line is left out when empty. */
export function buildMessage(lines: readonly CartLine[], form: OrderForm): string {
  const w = copy.order.whatsapp;
  const total = lines.reduce((t, l) => t + l.qty * l.set.priceRM, 0);
  const out = [w.greeting, ''];
  for (const l of lines) out.push(w.line(l.qty, l.set.code, l.set.name, l.qty * l.set.priceRM));
  out.push('', w.total(total), w.method(methodLabel(form.method)));
  if (form.spice) out.push(w.spice(copy.order.fields.spice[form.spice]));
  out.push(w.name(oneLine(form.name)));
  const note = oneLine(form.note);
  if (note) out.push(w.note(note));
  out.push('', w.footer);
  return out.join('\n');
}

export function whatsappUrl(number: string, text?: string): string {
  const digits = number.replace(/\D/g, '');
  const base = `https://wa.me/${digits || number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Show a Malaysian number the way locals write it: "60139391839" → "013-939 1839",
 * "601112345678" → "011-1234 5678". Anything else comes back as plain digits.
 */
export function formatPhoneMY(number: string): string {
  const d = number.replace(/\D/g, '');
  const local = d.startsWith('60') ? `0${d.slice(2)}` : d;
  if (/^01\d{8}$/.test(local)) return `${local.slice(0, 3)}-${local.slice(3, 6)} ${local.slice(6)}`;
  if (/^01\d{9}$/.test(local)) return `${local.slice(0, 3)}-${local.slice(3, 7)} ${local.slice(7)}`;
  return local;
}

/** Collapse whitespace and cap length so a pasted essay can't bloat the URL. */
function oneLine(s: string, max = 200): string {
  return s.replace(/\s+/g, ' ').trim().slice(0, max);
}
