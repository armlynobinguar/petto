import { describe, expect, it } from 'vitest';
import manifest from '../manifest.json';
import { pageTokenFor, SITES, siteFor } from './sites';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const POOL = '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2';

describe('siteFor', () => {
  it.each([
    ['https://x.com/home', 'x'],
    ['https://mobile.twitter.com/someone/status/1', 'x'],
    ['https://dexscreener.com/solana/abc', 'dexscreener'],
    ['https://birdeye.so/token/x', 'birdeye'],
    ['https://solscan.io/token/x', 'solscan'],
    ['https://pump.fun/coin/x', 'pumpfun'],
    ['https://www.coingecko.com/en/coins/bonk', 'coingecko'],
    ['https://www.geckoterminal.com/solana/pools/x', 'geckoterminal'],
  ])('%s is %s', (href, id) => {
    expect(siteFor(href)?.id).toBe(id);
  });

  it('ignores other sites, look-alike hosts and plain http', () => {
    expect(siteFor('https://example.com/')).toBeNull();
    expect(siteFor('https://notx.com/')).toBeNull();
    expect(siteFor('https://x.com.evil.io/')).toBeNull();
    expect(siteFor('http://x.com/')).toBeNull();
    expect(siteFor('not a url')).toBeNull();
  });

  it('has a content script match for every site, and no others', () => {
    const matches = manifest.content_scripts[0].matches;
    for (const s of SITES) expect(matches.some((m) => s.hosts.some((h) => new URL(m.replace('/*', '/')).hostname.endsWith(h)))).toBe(true);
    expect(matches.every((m) => siteFor(m.replace('/*', '/')) !== null)).toBe(true);
  });
});

describe('pageTokenFor', () => {
  it('reads mints from token pages', () => {
    expect(pageTokenFor(`https://birdeye.so/token/${BONK}?chain=solana`)).toEqual({ kind: 'mint', address: BONK });
    expect(pageTokenFor(`https://solscan.io/token/${BONK}`)).toEqual({ kind: 'mint', address: BONK });
    expect(pageTokenFor(`https://pump.fun/coin/${BONK}`)).toEqual({ kind: 'mint', address: BONK });
    expect(pageTokenFor(`https://pump.fun/${BONK}`)).toEqual({ kind: 'mint', address: BONK });
  });

  it('reads pools from pair pages', () => {
    expect(pageTokenFor(`https://dexscreener.com/solana/${POOL.toLowerCase()}`)).toBeNull();
    expect(pageTokenFor(`https://dexscreener.com/solana/${POOL}`)).toEqual({ kind: 'pool', address: POOL });
    expect(pageTokenFor(`https://www.geckoterminal.com/solana/pools/${POOL}`)).toEqual({ kind: 'pool', address: POOL });
  });

  it('skips other chains, devnet and pages without a token', () => {
    expect(pageTokenFor(`https://birdeye.so/token/${BONK}?chain=ethereum`)).toBeNull();
    expect(pageTokenFor(`https://solscan.io/token/${BONK}?cluster=devnet`)).toBeNull();
    expect(pageTokenFor(`https://dexscreener.com/ethereum/0xabc`)).toBeNull();
    expect(pageTokenFor('https://pump.fun/board')).toBeNull();
    expect(pageTokenFor(`https://x.com/${BONK}`)).toBeNull();
    expect(pageTokenFor('https://www.coingecko.com/en/coins/bonk')).toBeNull();
    expect(pageTokenFor(`https://solscan.io/account/${BONK}`)).toBeNull();
  });
});
