import { toDom, type El } from '../ui/h';
import { shadowWithStyles } from './shadow';

const CARD_W = 300;
const GAP = 8;
const HIDE_DELAY = 250;

/** Where a card goes next to its badge: below it if it fits, else above, always inside the window. */
export function placeCard(anchor: { top: number; bottom: number; left: number }, cardH: number, view: { w: number; h: number }) {
  const left = Math.max(GAP, Math.min(anchor.left, view.w - CARD_W - GAP));
  const below = anchor.bottom + GAP;
  const top = below + cardH <= view.h - GAP ? below : Math.max(GAP, anchor.top - GAP - cardH);
  return { left, top };
}

/**
 * Petto's layer on top of the page: the pet card that opens from a badge, and
 * the pet in the corner of token pages. One fixed element with a closed
 * shadow root, so the page can't restyle or read it.
 */
export class Overlay {
  private readonly host: HTMLElement;
  private readonly cardBox: HTMLElement;
  private readonly cornerBox: HTMLElement;
  private anchor: Element | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private rebuild: (() => El | null) | null = null;

  constructor(
    private readonly doc: Document,
    private readonly onAction: (action: string) => void,
  ) {
    this.host = doc.createElement('petto-overlay');
    this.host.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
    const root = shadowWithStyles(this.host);
    this.cardBox = doc.createElement('div');
    this.cardBox.style.cssText = 'position:fixed;display:none;';
    this.cornerBox = doc.createElement('div');
    this.cornerBox.style.cssText = 'position:fixed;right:20px;bottom:20px;display:none;';
    root.append(this.cornerBox, this.cardBox);

    root.addEventListener('click', (e) => {
      const target = (e.target as Element | null)?.closest?.('[data-action]');
      const action = target?.getAttribute('data-action');
      if (action) this.onAction(action);
    });
    this.cardBox.addEventListener('mouseenter', () => clearTimeout(this.hideTimer));
    this.cardBox.addEventListener('mouseleave', () => this.hideSoon());
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.hideCard();
    });
    doc.addEventListener(
      'pointerdown',
      (e) => {
        if (this.anchor && !e.composedPath().some((n) => n === this.host || n === this.anchor)) this.hideCard();
      },
      true,
    );
  }

  private mount() {
    if (!this.host.isConnected) this.doc.documentElement.appendChild(this.host);
  }

  /** Opens a card next to `anchor`. `build` is called again by refresh(), e.g. after WATCH. */
  showCard(anchor: Element, build: () => El | null) {
    clearTimeout(this.hideTimer);
    this.anchor = anchor;
    this.rebuild = build;
    this.mount();
    this.refresh();
  }

  refresh() {
    if (!this.anchor || !this.rebuild) return;
    const view = this.rebuild();
    if (!view) return this.hideCard();
    this.cardBox.replaceChildren(toDom(view, this.doc)!);
    this.cardBox.style.display = 'block';
    const r = this.anchor.getBoundingClientRect();
    const { left, top } = placeCard(r, this.cardBox.offsetHeight, { w: innerWidth, h: innerHeight });
    this.cardBox.style.left = `${left}px`;
    this.cardBox.style.top = `${top}px`;
  }

  get cardAnchor(): Element | null {
    return this.anchor;
  }

  hideSoon() {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hideCard(), HIDE_DELAY);
  }

  hideCard() {
    clearTimeout(this.hideTimer);
    this.anchor = null;
    this.rebuild = null;
    this.cardBox.style.display = 'none';
    this.cardBox.replaceChildren();
  }

  /** Shows (or with null, removes) the corner pet. */
  corner(view: El | null) {
    if (!view) {
      this.cornerBox.style.display = 'none';
      this.cornerBox.replaceChildren();
      return;
    }
    this.mount();
    this.cornerBox.replaceChildren(toDom(view, this.doc)!);
    this.cornerBox.style.display = 'block';
  }

  /** The corner pet's button, to anchor its card to. */
  get cornerAnchor(): Element | null {
    return this.cornerBox.querySelector('.corner-pet');
  }
}
