import { describe, expect, it } from 'vitest';
import { isSolanaAddress } from '../../../src/nft/address';
import { findMints, mintFromHref, SKIP } from './mints';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const PUMP = '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump';

describe('findMints', () => {
  it('finds mints in a post with their positions', () => {
    const text = `CA: ${BONK} and also ${WIF}.`;
    expect(findMints(text)).toEqual([
      { address: BONK, index: 4, length: BONK.length },
      { address: WIF, index: text.indexOf(WIF), length: WIF.length },
    ]);
  });

  it('finds pump.fun style mints and mints next to punctuation', () => {
    expect(findMints(`(${PUMP})`).map((f) => f.address)).toEqual([PUMP]);
    expect(findMints(`ca:${BONK}!`).map((f) => f.address)).toEqual([BONK]);
  });

  it('ignores words, strings that are not mints and too-short strings', () => {
    expect(findMints('Bonk is going up today, gm everyone')).toEqual([]);
    expect(findMints('DezXAZ8z7PnrnRJjz3wXBoRg')).toEqual([]);
    // Base58-looking but decodes to 33 bytes.
    expect(findMints('zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz')).toEqual([]);
  });

  it('never takes a mint out of the middle of a longer string such as a signature', () => {
    const sig = `${BONK}${WIF}`;
    expect(findMints(sig)).toEqual([]);
  });

  it('skips programs and quote tokens', () => {
    expect(findMints('So11111111111111111111111111111111111111112 / EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).toEqual([]);
  });

  it('skip-list entries are real addresses', () => {
    for (const a of SKIP) expect(isSolanaAddress(a)).toBe(true);
  });
});

describe('mintFromHref', () => {
  it('reads token links to explorers and launchpads', () => {
    expect(mintFromHref(`https://solscan.io/token/${BONK}`)).toBe(BONK);
    expect(mintFromHref(`https://birdeye.so/token/${WIF}?chain=solana`)).toBe(WIF);
    expect(mintFromHref(`https://pump.fun/coin/${PUMP}`)).toBe(PUMP);
  });

  it('ignores pools, accounts, quote tokens and other sites', () => {
    expect(mintFromHref('https://www.geckoterminal.com/solana/pools/58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2')).toBeNull();
    expect(mintFromHref(`https://solscan.io/account/${BONK}`)).toBeNull();
    expect(mintFromHref('https://solscan.io/token/So11111111111111111111111111111111111111112')).toBeNull();
    expect(mintFromHref(`https://example.com/token/${BONK}`)).toBeNull();
    expect(mintFromHref('/relative/link')).toBeNull();
  });
});
