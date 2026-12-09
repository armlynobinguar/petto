import { isSolanaAddress } from '../../../src/nft/address';
import { pageTokenFor } from '../sites';

/**
 * Finds Solana token mints in page text and links.
 *
 * A match is only a candidate: wallets and programs look just like mints.
 * The pet API answers 404 for anything that isn't a traded token, and the
 * badge only appears once a pet comes back.
 */
export interface Found {
  address: string;
  index: number;
  length: number;
}

const B58 = '1-9A-HJ-NP-Za-km-z';
// Whole words only, so a transaction signature (87+ chars) never yields a mint from its middle.
const MINT_RE = new RegExp(`(?<![${B58}])[${B58}]{32,44}(?![${B58}])`, 'g');

/**
 * Addresses that are everywhere and never a pet worth showing: programs, and
 * the quote tokens nearly every pair is priced in.
 */
export const SKIP = new Set([
  '11111111111111111111111111111111', // System Program
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // Token Program
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', // Token-2022
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', // Associated Token Account Program
  'So11111111111111111111111111111111111111112', // Wrapped SOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
]);

/** Every candidate mint in a piece of text, in order. */
export function findMints(text: string): Found[] {
  const out: Found[] = [];
  for (const m of text.matchAll(MINT_RE)) {
    if (SKIP.has(m[0]) || !isSolanaAddress(m[0])) continue;
    out.push({ address: m[0], index: m.index, length: m[0].length });
  }
  return out;
}

/** The mint a link points at, when it is a token page on a site Petto knows (explorers, DEXes, launchpads). */
export function mintFromHref(href: string): string | null {
  const t = pageTokenFor(href);
  return t?.kind === 'mint' && !SKIP.has(t.address) ? t.address : null;
}
