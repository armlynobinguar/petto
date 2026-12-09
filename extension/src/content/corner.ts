import type { Lookup } from '../pet/client';
import type { PetSummary } from '../pet/summary';
import { pageTokenFor, type PageToken } from '../sites';
import { cornerView, nappingView } from '../ui/views';
import type { Overlay } from './overlay';
import type { PagePets } from './pets';

export type CornerState =
  | { kind: 'hidden' }
  | { kind: 'pet'; pet: PetSummary; stale: boolean }
  | { kind: 'napping'; reason: 'busy' | 'error'; retryInMs: number };

/** Retries after an outage, slower than after a rate limit. */
export const ERROR_RETRY_MS = 60_000;

/** What the corner shows for a lookup. Nothing for addresses that aren't pets, a nap while Petto can't answer. */
export function cornerState(r: Lookup | null, now: number): CornerState {
  if (!r) return { kind: 'napping', reason: 'error', retryInMs: ERROR_RETRY_MS };
  switch (r.status) {
    case 'ok':
      return { kind: 'pet', pet: r.pet, stale: !!r.stale };
    case 'none':
      return { kind: 'hidden' };
    case 'busy':
      return { kind: 'napping', reason: 'busy', retryInMs: Math.max(1000, r.retryAt - now + 500) };
    case 'error':
      return { kind: 'napping', reason: 'error', retryInMs: ERROR_RETRY_MS };
  }
}

/**
 * The pet in the corner of a token's own page (a pump.fun coin, a Birdeye or
 * Solscan token, a DexScreener pair). Follows single-page navigation, and can
 * be closed for a token for the rest of the visit.
 */
export class Corner {
  private href = '';
  private mint: string | null = null;
  private state: CornerState = { kind: 'hidden' };
  private readonly closed = new Set<string>();
  private retry: ReturnType<typeof setTimeout> | undefined;
  private run = 0;

  constructor(
    private readonly overlay: Overlay,
    private readonly pets: PagePets,
    private readonly enabled: () => boolean,
  ) {}

  /** Call often (sites change pages without reloading); does nothing unless the URL changed. */
  check(href: string) {
    if (href === this.href) return;
    this.href = href;
    void this.update();
  }

  /** Re-reads the page's token, e.g. after the settings changed. */
  async update(force = false) {
    const run = ++this.run;
    clearTimeout(this.retry);
    const token = this.enabled() ? pageTokenFor(this.href) : null;
    const mint = token ? await this.mintOf(token) : null;
    if (run !== this.run) return;
    this.mint = mint;
    if (!mint || this.closed.has(mint)) return this.show({ kind: 'hidden' });
    const r = await (force ? this.pets.refresh(mint) : this.pets.get(mint));
    if (run !== this.run) return;
    const state = cornerState(r, Date.now());
    this.show(state);
    if (state.kind === 'napping') this.retry = setTimeout(() => void this.update(true), state.retryInMs);
  }

  /** The current corner pet, for its card. */
  get pet(): { pet: PetSummary; stale: boolean } | null {
    return this.state.kind === 'pet' ? { pet: this.state.pet, stale: this.state.stale } : null;
  }

  close() {
    if (this.mint) this.closed.add(this.mint);
    clearTimeout(this.retry);
    this.show({ kind: 'hidden' });
  }

  private async mintOf(token: PageToken): Promise<string | null> {
    if (token.kind === 'mint') return token.address;
    // Some pair pages are opened by the token's own address instead of the pair's.
    return (await this.pets.poolMint(token.address)) ?? token.address;
  }

  private show(state: CornerState) {
    this.state = state;
    if (state.kind === 'hidden') return this.overlay.corner(null);
    if (state.kind === 'pet') return this.overlay.corner(cornerView(state.pet, state.stale));
    this.overlay.corner(nappingView(state.reason, state.reason === 'busy' ? Math.ceil(state.retryInMs / 1000) : undefined));
  }
}
