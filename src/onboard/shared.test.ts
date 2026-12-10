import { describe, expect, it } from 'vitest';
import { mintFromShare } from './shared';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

describe('mintFromShare', () => {
  it('reads a Petto pet link', () => {
    expect(mintFromShare({ url: `https://playpetto.xyz/pet/${BONK}` })).toBe(BONK);
    expect(mintFromShare({ url: `https://playpetto.xyz/s/${BONK}?v=2` })).toBe(BONK);
  });

  it('reads a Blink link, wrapped or not', () => {
    const blink = `https://playpetto.xyz/api/actions/pet/${BONK}`;
    expect(mintFromShare({ url: blink })).toBe(BONK);
    expect(mintFromShare({ url: `solana-action:${encodeURIComponent(blink)}` })).toBe(BONK);
  });

  it('reads token pages on sites the extension knows', () => {
    expect(mintFromShare({ url: `https://pump.fun/coin/${WIF}` })).toBe(WIF);
    expect(mintFromShare({ url: `https://solscan.io/token/${WIF}` })).toBe(WIF);
    expect(mintFromShare({ url: `https://birdeye.so/token/${WIF}?chain=solana` })).toBe(WIF);
  });

  it('finds the link inside shared text, as X and Telegram send it', () => {
    expect(mintFromShare({ text: `look at this pet https://playpetto.xyz/pet/${BONK} lol` })).toBe(BONK);
  });

  it('falls back to a bare address in the text', () => {
    expect(mintFromShare({ title: 'CA', text: `CA: ${WIF}` })).toBe(WIF);
  });

  it('prefers the link over an address in the text', () => {
    expect(mintFromShare({ text: `${WIF} is mid, see https://pump.fun/coin/${BONK}` })).toBe(BONK);
  });

  it('does not mistake a DEX pair in a link for a mint', () => {
    expect(mintFromShare({ url: 'https://dexscreener.com/solana/7qbrf6ysyguluvs6y1q64bdvrfe4zcuuz1jrdovnujnm' })).toBeNull();
  });

  it('skips SOL and stablecoins', () => {
    expect(mintFromShare({ text: 'So11111111111111111111111111111111111111112' })).toBeNull();
  });

  it('returns null when nothing looks like a token', () => {
    expect(mintFromShare({})).toBeNull();
    expect(mintFromShare({ title: 'hello', text: 'gm', url: 'https://example.com/' })).toBeNull();
    expect(mintFromShare({ url: '%E0%A4%A' })).toBeNull();
  });
});
