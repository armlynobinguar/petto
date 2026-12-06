import { afterEach, describe, expect, it, vi } from 'vitest';
import { cached, clearCache, ttlFor } from './cache';

afterEach(() => {
  clearCache();
  vi.useRealTimers();
});

describe('cached', () => {
  it('shares one in-flight request between callers', async () => {
    const load = vi.fn(async () => 42);
    const [a, b] = await Promise.all([cached('k', 1000, load), cached('k', 1000, load)]);
    expect(a).toBe(42);
    expect(b).toBe(42);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('serves from cache until the TTL passes', async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => 'v');
    await cached('k', 1000, load);
    await cached('k', 1000, load);
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1001);
    await cached('k', 1000, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not cache failures', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('ok');
    await expect(cached('k', 1000, load)).rejects.toThrow('boom');
    await expect(cached('k', 1000, load)).resolves.toBe('ok');
  });
});

describe('session persistence', () => {
  it('restores a fresh entry from sessionStorage after memory is lost', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    });
    await cached('persist', 60_000, async () => ({ n: 1 }));
    expect([...store.keys()]).toContain('petto.cg:persist');

    // Simulate a page reload: memory gone, storage kept.
    const saved = new Map(store);
    clearCache();
    saved.forEach((v, k) => store.set(k, v));
    const load = vi.fn(async () => ({ n: 2 }));
    await expect(cached('persist', 60_000, load)).resolves.toEqual({ n: 1 });
    expect(load).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('ttlFor', () => {
  it('keeps slow-moving data longer', () => {
    expect(ttlFor('/onchain/networks/solana/tokens/x/info')).toBeGreaterThan(ttlFor('/onchain/networks/solana/tokens/x'));
    expect(ttlFor('/onchain/networks/solana/pools/p/ohlcv/hour')).toBe(300_000);
    expect(ttlFor('/onchain/networks/solana/tokens/x/holders_chart')).toBe(3_600_000);
  });
});
