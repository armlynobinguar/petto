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

const PREFIX = 'petto.cg:';

/** sessionStorage survives reloads in the same tab, so refreshing the page doesn't refetch everything. */
function session(): Storage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
}

export function readCache<T>(key: string): T | undefined {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && hit.expires > now) return hit.value as T;

  const raw = session()?.getItem(PREFIX + key);
  if (!raw) return undefined;
  try {
    const stored = JSON.parse(raw) as Entry;
    if (stored.expires > now) {
      memory.set(key, stored);
      return stored.value as T;
    }
    session()?.removeItem(PREFIX + key);
  } catch {
    session()?.removeItem(PREFIX + key);
  }
  return undefined;
}

export function writeCache(key: string, value: unknown, ttlMs: number) {
  const entry = { value, expires: Date.now() + ttlMs };
  memory.set(key, entry);
  try {
    session()?.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Quota full or storage disabled: the in-memory copy is enough.
  }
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
  const s = session();
  if (!s) return;
  for (let i = s.length - 1; i >= 0; i--) {
    const k = s.key(i);
    if (k?.startsWith(PREFIX)) s.removeItem(k);
  }
}

/** How long each kind of CoinGecko response stays fresh. */
export function ttlFor(path: string): number {
  // Holder counts are daily snapshots: an hour is plenty.
  if (path.endsWith('/holders_chart')) return 60 * 60_000;
  if (path.includes('/ohlcv/')) return 5 * 60_000;
  if (path.endsWith('/info')) return 10 * 60_000;
  if (path.includes('trending_pools') || path.includes('new_pools')) return 60_000;
  if (path.startsWith('/simple/')) return 60_000;
  return 30_000;
}
