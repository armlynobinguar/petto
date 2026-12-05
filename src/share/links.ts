import { isSolanaAddress } from '../nft/address';

/**
 * Where a pet's share page and share card live, and the X link that opens a
 * ready-written post.
 *
 * The share page (`/s/{mint}`) is what gets posted: crawlers read its
 * per-pet preview tags, and people who click it land on the pet's profile.
 */
export class ShareLinkError extends Error {}

export interface ShareUrls {
  /** Posted link: preview tags for crawlers, then a redirect to `profile`. */
  page: string;
  /** 1200×630 PNG card shown in the post's preview. */
  image: string;
  /** The pet's profile in the app. */
  profile: string;
}

export function shareUrls(origin: string, mint: string): ShareUrls {
  if (!isSolanaAddress(mint)) throw new ShareLinkError(`Not a Solana mint address: ${String(mint)}`);
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    throw new ShareLinkError(`Not a valid origin: ${origin}`);
  }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') throw new ShareLinkError(`Origin must be http(s): ${origin}`);
  const root = base.origin;
  return {
    page: `${root}/s/${mint}`,
    image: `${root}/api/share/${mint}/card.png`,
    profile: `${root}/pet/${mint}`,
  };
}

/** X's web intent: opens the composer with the text and link filled in, nothing posted until the person presses Post. */
export function xIntentUrl(text: string, url?: string): string {
  const q = new URLSearchParams({ text });
  if (url) q.set('url', url);
  return `https://x.com/intent/post?${q.toString()}`;
}
