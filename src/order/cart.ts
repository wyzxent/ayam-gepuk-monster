/**
 * Cart + selection state (SPEC §5.3 rule 1, §6.8, §4.2 rule 13).
 *
 * The DOM is the source of truth for the selection; the Kitchen Director
 * subscribes and catches up. Nothing here touches storage: the site keeps
 * no personal data (A15). State lives for the page's lifetime, so scrolling
 * anywhere never resets it.
 */
import { DEFAULT_SELECTION, getSet, type MenuSet, type Protein, type SetCode } from '../data/menu';

type Listener = () => void;

class Store {
  private listeners = new Set<Listener>();
  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  protected emit(): void {
    for (const fn of this.listeners) fn();
  }
}

export class Selection extends Store {
  protein: Protein = DEFAULT_SELECTION.protein;
  code: SetCode = DEFAULT_SELECTION.code;
  qty = 1;

  get set(): MenuSet {
    return getSet(this.protein, this.code);
  }
  /** Switching protein keeps the set letter (§5.1). */
  setProtein(p: Protein): void {
    if (p === this.protein) return;
    this.protein = p;
    this.emit();
  }
  setCode(c: SetCode): void {
    if (c === this.code) return;
    this.code = c;
    this.emit();
  }
  setQty(n: number): void {
    const q = Math.max(1, Math.min(20, Math.round(n)));
    if (q === this.qty) return;
    this.qty = q;
    this.emit();
  }
  /** Far jumps land on the default kitchen state (§4.4). */
  reset(): void {
    this.protein = DEFAULT_SELECTION.protein;
    this.code = DEFAULT_SELECTION.code;
    this.qty = 1;
    this.emit();
  }
}

export interface CartLine {
  set: MenuSet;
  qty: number;
}

export class Cart extends Store {
  private lines = new Map<string, CartLine>();

  add(set: MenuSet, qty = 1): void {
    const line = this.lines.get(set.id);
    if (line) line.qty = Math.min(99, line.qty + qty);
    else this.lines.set(set.id, { set, qty });
    this.emit();
  }
  remove(id: string): void {
    if (this.lines.delete(id)) this.emit();
  }
  setQty(id: string, qty: number): void {
    const line = this.lines.get(id);
    if (!line) return;
    if (qty <= 0) this.lines.delete(id);
    else line.qty = Math.min(99, Math.round(qty));
    this.emit();
  }
  clear(): void {
    this.lines.clear();
    this.emit();
  }
  get items(): CartLine[] {
    return [...this.lines.values()];
  }
  /** Number of sets (sum of quantities). */
  get count(): number {
    let n = 0;
    for (const l of this.lines.values()) n += l.qty;
    return n;
  }
  get totalRM(): number {
    let t = 0;
    for (const l of this.lines.values()) t += l.qty * l.set.priceRM;
    return t;
  }
}
