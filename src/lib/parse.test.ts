import { describe, expect, it } from 'vitest';
import { parseHolders, parsePools, parseToken, type Envelope, type PoolAttrs, type Resource, type TokenAttrs } from './parse';
import pools from './__fixtures__/trending_pools.json';
import token from './__fixtures__/token.json';
import info from './__fixtures__/token_info.json';

// Recorded from the live API (Solana network, 3 Dec 2026).
const poolsRes = pools as unknown as Envelope<Resource<PoolAttrs>[]>;
const tokenRes = token as unknown as Envelope<Resource<TokenAttrs>>;

describe('parseToken (BONK with top pools)', () => {
  const t = parseToken(tokenRes);

  it('reads identity fields', () => {
    expect(t.address).toBe('DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
    expect(t.symbol).toBe('BONK');
    expect(t.imageUrl).toMatch(/^https:\/\//);
  });

  it('reads market numbers as finite values', () => {
    for (const k of ['priceUsd', 'volume24h', 'liquidityUsd', 'marketCapUsd'] as const) {
      expect(Number.isFinite(t[k])).toBe(true);
      expect(t[k]).toBeGreaterThan(0);
    }
  });

  it('takes 24h trades and price change from the top pool', () => {
    expect(t.buys24h + t.sells24h).toBeGreaterThan(0);
    expect(Number.isFinite(t.change24h)).toBe(true);
    expect(t.poolAddress).toBeTruthy();
    expect(t.poolCreatedAt).toBeTruthy();
  });
});

describe('parsePools (trending)', () => {
  const list = parsePools(poolsRes);

  it('returns one token per pool with names and pool data', () => {
    expect(list.length).toBeGreaterThan(0);
    for (const t of list) {
      expect(t.symbol).not.toBe('');
      expect(t.liquidityUsd).toBeGreaterThan(0);
      expect(t.poolCreatedAt).toBeTruthy();
    }
  });

  it('dedupes tokens that trade in several pools', () => {
    const doubled = { ...poolsRes, data: [...poolsRes.data, ...poolsRes.data] };
    expect(parsePools(doubled)).toHaveLength(list.length);
  });

  it('uses the quote side when SOL is listed as the base token', () => {
    const p = poolsRes.data[0];
    const sol = 'solana_So11111111111111111111111111111111111111112';
    const original = p.relationships!.base_token.data as { id: string };
    const flipped: Resource<PoolAttrs> = {
      ...p,
      relationships: {
        ...p.relationships,
        base_token: { data: { id: sol, type: 'token' } },
        quote_token: { data: { id: original.id, type: 'token' } },
      },
    };
    const [t] = parsePools({ data: [flipped], included: poolsRes.included });
    expect(`solana_${t.address}`).toBe(original.id);
  });

  it('uses the quote side when USDT is listed as the base token', () => {
    const p = poolsRes.data[0];
    const usdt = 'solana_Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
    const original = p.relationships!.base_token.data as { id: string };
    const flipped: Resource<PoolAttrs> = {
      ...p,
      relationships: {
        ...p.relationships,
        base_token: { data: { id: usdt, type: 'token' } },
        quote_token: { data: { id: original.id, type: 'token' } },
      },
    };
    const [t] = parsePools({ data: [flipped], included: poolsRes.included });
    expect(`solana_${t.address}`).toBe(original.id);
  });
});

describe('parseHolders', () => {
  it('reads holder count and top-10 share', () => {
    const h = parseHolders(info);
    expect(h.count).toBeGreaterThan(1_000_000);
    expect(h.top10Pct).toBeCloseTo(40.55, 1);
  });

  it('tolerates a missing holders block', () => {
    expect(parseHolders({ data: { attributes: {} } })).toEqual({ count: undefined, top10Pct: undefined });
  });
});
