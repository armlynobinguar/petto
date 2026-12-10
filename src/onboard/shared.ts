import { findMints, mintFromHref } from '../../extension/src/detect/mints';
import { isSolanaAddress } from '../nft/address';

/** What the system share sheet hands Petto (the manifest's share_target params). */
export interface Shared {
  title?: string | null;
  text?: string | null;
  url?: string | null;
}

/** Petto's own links: /pet/{mint}, /s/{mint} (share pages) and the Blink URL. */
const PETTO_PATH = /\/(?:pet|s|api\/actions\/pet)\/([1-9A-HJ-NP-Za-km-z]{32,44})(?:[/?#]|$)/;

function fromUrl(raw: string): string | null {
  let href = raw.trim();
  // X and some apps send Blink links wrapped as solana-action:<url>.
  href = href.replace(/^solana-action:/, '');
  try {
    href = decodeURIComponent(href);
  } catch {
    // Keep it as it is.
  }
  const own = PETTO_PATH.exec(href);
  if (own && isSolanaAddress(own[1])) return own[1];
  if (!/^https?:\/\//i.test(href)) return null;
  try {
    return mintFromHref(href);
  } catch {
    return null;
  }
}

/** Every link-looking piece of a shared text, since apps often put the URL in `text`. */
function urlsIn(text: string): string[] {
  return text.match(/(?:https?:\/\/|solana-action:)\S+/gi) ?? [];
}

/**
 * The token a share is about: a link to a token page Petto knows (pump.fun,
 * Solscan, Birdeye, a Petto pet), or else the first bare address in the text.
 * Returns null when nothing in it looks like a token.
 */
export function mintFromShare(s: Shared): string | null {
  const links = [s.url ?? '', ...urlsIn(s.text ?? ''), ...urlsIn(s.title ?? '')].filter(Boolean);
  for (const l of links) {
    const m = fromUrl(l);
    if (m) return m;
  }
  // Bare addresses only: an address inside a link we couldn't read (a DEX pair, a wallet page) isn't a mint.
  for (const part of [s.text, s.title]) {
    const found = part ? findMints(part.replace(/(?:https?:\/\/|solana-action:)\S+/gi, ' ')) : [];
    if (found.length) return found[0].address;
  }
  return null;
}
