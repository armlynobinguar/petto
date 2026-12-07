import { actionUrl } from './describe';

/**
 * Links that open a pet's Blink. Wallets and X extensions that know Blinks
 * unfold the pet's own links (see public/actions.json); everyone else can use
 * the dial.to link, which shows the same Blink on a plain web page.
 */

/** `solana-action:` URL of a pet's Action, as Blink clients pass them around. */
export function solanaActionUrl(origin: string, mint: string): string {
  return `solana-action:${actionUrl(origin, mint)}`;
}

/** A dial.to page showing the pet's Blink on devnet, which works in any browser. */
export function blinkUrl(origin: string, mint: string): string {
  const q = new URLSearchParams({ action: solanaActionUrl(origin, mint), cluster: 'devnet' });
  return `https://dial.to/?${q.toString()}`;
}
