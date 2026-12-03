import { describe, expect, it } from 'vitest';
import { hash, speciesFor, type TokenMarket } from './engine';
import { SPECIES, SPECIES_LIST } from './species';

const tok = (name: string, symbol: string, over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: `Addr${name}${symbol}`.padEnd(44, '1'),
  name,
  symbol,
  priceUsd: 1,
  change1h: 0,
  change24h: 0,
  volume24h: 1,
  liquidityUsd: 1,
  marketCapUsd: 1,
  buys24h: 0,
  sells24h: 0,
  poolCreatedAt: new Date(Date.now() - 48 * 36e5).toISOString(),
  ...over,
});

describe('speciesFor', () => {
  it.each([
    ['Bonk', 'BONK', 'puppo'],
    ['dogwifhat', 'WIF', 'puppo'],
    ['Shiba Inu', 'SHIB', 'puppo'],
    ['Popcat', 'POPCAT', 'kitto'],
    ['Meow Coin', 'MEOW', 'kitto'],
    ['Pepe', 'PEPE', 'froggo'],
    ['Lilypad Frog', 'LILY', 'froggo'],
    ['Hoppy Bunny', 'HOPPY', 'bunbun'],
    ['Dragon Fire', 'DRGN', 'draggo'],
    ['Jupiter', 'JUP', 'blobby'],
    ['USD Coin', 'USDC', 'blobby'],
  ])('%s ($%s) → %s', (name, symbol, species) => {
    expect(speciesFor(tok(name, symbol))).toBe(species);
  });

  it('is stable for the same token', () => {
    const t = tok('Random Thing', 'RND');
    expect(speciesFor(t)).toBe(speciesFor(t));
  });

  it('only rolls Draggo for pools under an hour old', () => {
    // Find an address whose hash hits the 1% roll.
    let address = '';
    for (let i = 0; i < 10_000 && !address; i++) {
      const a = `Lucky${i}`.padEnd(44, '1');
      if (hash(a) % 100 === 0) address = a;
    }
    const fresh = tok('Plain', 'PLN', { address, poolCreatedAt: new Date(Date.now() - 10 * 60e3).toISOString() });
    const old = { ...fresh, poolCreatedAt: new Date(Date.now() - 5 * 36e5).toISOString() };
    expect(speciesFor(fresh)).toBe('draggo');
    expect(speciesFor(old)).toBe('blobby');
  });
});

describe('species definitions', () => {
  it('has six species with unique names', () => {
    expect(SPECIES_LIST).toHaveLength(6);
    expect(new Set(SPECIES_LIST.map((s) => s.name)).size).toBe(6);
  });

  it('keeps Draggo as the only Legendary', () => {
    expect(SPECIES_LIST.filter((s) => s.rarity === 'Legendary').map((s) => s.id)).toEqual(['draggo']);
    expect(SPECIES.draggo.rarity).toBe('Legendary');
  });
});
