import { isSolanaAddress } from '../../src/nft/address';

/**
 * The sites the extension runs on, and how to read a token from a page's URL.
 *
 * Each site can be switched off from the popup. The manifest only asks for
 * these hosts, so the content script never runs anywhere else.
 */
export type SiteId = 'x' | 'dexscreener' | 'birdeye' | 'solscan' | 'pumpfun' | 'coingecko' | 'geckoterminal';

/** A token named by the page's URL: a mint, or a pool whose base token is the pet. */
export interface PageToken {
  kind: 'mint' | 'pool';
  address: string;
}

export interface Site {
  id: SiteId;
  name: string;
  hosts: string[];
  /** The token this page is about, when its URL says. */
  pageToken: (url: URL) => PageToken | null;
}

const none = () => null;

/** The path segment after `prefix` (e.g. `/token/<here>`), if it is a Solana address. */
function after(url: URL, prefix: string[], kind: PageToken['kind']): PageToken | null {
  const parts = url.pathname.split('/').filter(Boolean);
  for (let i = 0; i + prefix.length < parts.length; i++) {
    if (prefix.every((p, j) => parts[i + j].toLowerCase() === p)) {
      const address = decodeURIComponent(parts[i + prefix.length]);
      return isSolanaAddress(address) ? { kind, address } : null;
    }
  }
  return null;
}

export const SITES: Site[] = [
  { id: 'x', name: 'X', hosts: ['x.com', 'twitter.com'], pageToken: none },
  // DexScreener names pairs in its URLs; the pair's base token is the pet. It often lowercases them,
  // which base58 can't survive: those pages are covered by the explorer links on the page instead.
  { id: 'dexscreener', name: 'DEX Screener', hosts: ['dexscreener.com'], pageToken: (u) => after(u, ['solana'], 'pool') },
  {
    id: 'birdeye',
    name: 'Birdeye',
    hosts: ['birdeye.so'],
    pageToken: (u) => {
      const chain = u.searchParams.get('chain');
      return chain && chain !== 'solana' ? null : after(u, ['token'], 'mint');
    },
  },
  {
    id: 'solscan',
    name: 'Solscan',
    hosts: ['solscan.io'],
    pageToken: (u) => (u.searchParams.get('cluster') ? null : after(u, ['token'], 'mint')),
  },
  {
    id: 'pumpfun',
    name: 'pump.fun',
    hosts: ['pump.fun'],
    pageToken: (u) => {
      const coin = after(u, ['coin'], 'mint');
      if (coin) return coin;
      // Older links put the mint straight after the host.
      const first = u.pathname.split('/').filter(Boolean);
      return first.length === 1 && isSolanaAddress(first[0]) ? { kind: 'mint', address: first[0] } : null;
    },
  },
  // CoinGecko's coin pages use slugs; the mint shown on the page is found in its text.
  { id: 'coingecko', name: 'CoinGecko', hosts: ['coingecko.com'], pageToken: none },
  { id: 'geckoterminal', name: 'GeckoTerminal', hosts: ['geckoterminal.com'], pageToken: (u) => after(u, ['solana', 'pools'], 'pool') },
];

const hostIs = (host: string, h: string) => host === h || host.endsWith(`.${h}`);

/** The site a URL belongs to, or null when the extension shouldn't run there. */
export function siteFor(href: string): Site | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  return SITES.find((s) => s.hosts.some((h) => hostIs(host, h))) ?? null;
}

/** The token a page's URL is about, if any. */
export function pageTokenFor(href: string): PageToken | null {
  const site = siteFor(href);
  return site ? site.pageToken(new URL(href)) : null;
}
