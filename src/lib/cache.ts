/**
 * Tiny request cache: keeps results for a TTL and shares in-flight promises,
 * so ten pet cards asking for the same token make one network call.
 */
interface Entry {
  value: unknown;
  expires: number;
}

const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

export function readCache<T>(key: string): T | undefined {
  const hit = memory.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  return undefined;
}

export function writeCache(key: string, value: unknown, ttlMs: number) {
  memory.set(key, { value, expires: Date.now() + ttlMs });
}

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = readCache<T>(key);
  if (hit !== undefined) return hit;
  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const p = load()
    .then((value) => {
      writeCache(key, value, ttlMs);
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export function clearCache() {
  memory.clear();
  inflight.clear();
}

/** How long each kind of CoinGecko response stays fresh. */
export function ttlFor(path: string): number {
  if (path.includes('/ohlcv/')) return 5 * 60_000;
  if (path.endsWith('/info')) return 10 * 60_000;
  if (path.includes('trending_pools') || path.includes('new_pools')) return 60_000;
  if (path.startsWith('/simple/')) return 60_000;
  return 30_000;
}
