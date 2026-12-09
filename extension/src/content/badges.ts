import { hitsIn, LIMITS, skipElement, type Hit } from '../detect/scan';
import { mintFromHref } from '../detect/mints';
import type { PetSummary } from '../pet/summary';
import { toDom } from '../ui/h';
import { badgeView } from '../ui/views';
import type { PagePets } from './pets';
import { shadowWithStyles } from './shadow';

export interface BadgeEvents {
  /** Hover or focus: preview the card. */
  hover(host: HTMLElement, pet: PetSummary, stale: boolean): void;
  leave(): void;
  /** Click or Enter: open the card. */
  open(host: HTMLElement, pet: PetSummary, stale: boolean): void;
}

const HOVER_DELAY = 200;
/** Events a page could act on (X opens the post on click); badges keep them to themselves. */
const SWALLOW = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart'] as const;

/**
 * Puts a small pet next to every mint and $TICKER on the page that turns
 * out to be a live token. Text is only read; the page changes only where a
 * badge is added, and nothing is added for addresses that aren't pets.
 */
export class Badges {
  private seen = new WeakSet<Node>();
  /** Links that already have a badge after them. */
  private linked = new WeakSet<Element>();
  private readonly hosts = new Set<HTMLElement>();

  constructor(
    private readonly doc: Document,
    private readonly pets: PagePets,
    private readonly events: BadgeEvents,
  ) {}

  get count() {
    return this.hosts.size;
  }

  /** Looks for mints and tickers under `root`. Safe to call again: each text node and link is read once. */
  scan(root: Node) {
    if (this.hosts.size >= LIMITS.badges) return;
    const texts: Text[] = [];
    const walker = this.doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        this.seen.has(n) || (n as Text).data.length < 3 || skipElement(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
    for (const t of texts) {
      this.seen.add(t);
      const hits = hitsIn(t.data);
      if (hits.length) void this.placeInText(t, hits);
    }

    const el = root.nodeType === Node.ELEMENT_NODE ? (root as Element) : root.parentElement;
    const links = el ? [...(el.matches?.('a[href]') ? [el] : []), ...el.querySelectorAll('a[href]')] : [];
    for (const a of links) {
      if (this.seen.has(a) || skipElement(a)) continue;
      this.seen.add(a);
      const mint = mintFromHref((a as HTMLAnchorElement).href);
      // A link that shows the whole mint is already covered by its text.
      if (mint && !(a.textContent ?? '').includes(mint)) void this.placeAfterLink(a, mint);
    }
  }

  /** Removes every badge (Petto was switched off for this site). */
  clear() {
    for (const h of this.hosts) h.remove();
    this.hosts.clear();
    this.seen = new WeakSet();
    this.linked = new WeakSet();
  }

  private async mintFor(hit: Hit): Promise<string | null> {
    return hit.kind === 'mint' ? hit.mint : this.pets.resolveTicker(hit.symbol);
  }

  private async petFor(hit: Hit): Promise<{ pet: PetSummary; stale: boolean } | null> {
    const mint = await this.mintFor(hit);
    if (!mint) return null;
    const r = await this.pets.get(mint);
    return r?.status === 'ok' ? { pet: r.pet, stale: !!r.stale } : null;
  }

  private async placeInText(node: Text, hits: Hit[]) {
    const original = node.data;
    const pets = await Promise.all(hits.map((h) => this.petFor(h)));
    // The page may have re-rendered while we waited; only touch text that is still exactly what was read.
    if (!node.isConnected || node.data !== original) return;
    const link = node.parentElement?.closest('a');
    if (link) {
      const first = pets.find(Boolean);
      if (first) this.insertAfter(link, first.pet, first.stale);
      return;
    }
    // Right to left, so earlier offsets stay valid as the text is split.
    for (let i = hits.length - 1; i >= 0; i--) {
      const found = pets[i];
      if (!found || this.hosts.size >= LIMITS.badges) continue;
      const rest = node.splitText(hits[i].end);
      rest.parentNode?.insertBefore(this.badge(found.pet, found.stale), rest);
    }
  }

  private async placeAfterLink(a: Element, mint: string) {
    const r = await this.pets.get(mint);
    if (r?.status === 'ok' && a.isConnected) this.insertAfter(a, r.pet, !!r.stale);
  }

  private insertAfter(el: Element, pet: PetSummary, stale: boolean) {
    if (this.linked.has(el) || this.hosts.size >= LIMITS.badges) return;
    this.linked.add(el);
    el.after(this.badge(pet, stale));
  }

  private badge(pet: PetSummary, stale: boolean): HTMLElement {
    const host = this.doc.createElement('petto-badge');
    host.style.cssText = 'all:initial;display:inline-block;vertical-align:middle;line-height:0;';
    const root = shadowWithStyles(host);
    root.appendChild(toDom(badgeView(pet, stale), this.doc)!);

    let timer: ReturnType<typeof setTimeout> | undefined;
    for (const type of SWALLOW) host.addEventListener(type, (e) => e.stopPropagation());
    host.addEventListener('click', (e) => {
      e.preventDefault();
      clearTimeout(timer);
      this.events.open(host, pet, stale);
    });
    host.addEventListener('mouseenter', () => {
      timer = setTimeout(() => this.events.hover(host, pet, stale), HOVER_DELAY);
    });
    host.addEventListener('mouseleave', () => {
      clearTimeout(timer);
      this.events.leave();
    });
    host.addEventListener('focusin', () => this.events.hover(host, pet, stale));
    this.hosts.add(host);
    return host;
  }
}
