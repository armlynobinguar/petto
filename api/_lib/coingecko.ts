/**
 * Server-side CoinGecko access shared by every function under `api/`.
 *
 * Holds the allow-list, the per-endpoint edge cache lifetimes and the one
 * place the API key is attached. Files under `api/_lib` are not deployed as
 * functions of their own.
 */

/** Read-only CoinGecko paths the server may call. Everything else is a 404. */
export const ALLOWED = [/^onchain\/networks\/solana\//, /^simple\/price$/];

declare const process: { env: Record<string, string | undefined> };

export function isAllowedPath(path: string): boolean {
  return ALLOWED.some((re) => re.test(path));
}

/** Seconds a response may be shared at the edge, by endpoint. Mirrors the client cache. */
export function edgeTtl(path: string): number {
  if (path.endsWith('/holders_chart')) return 3600;
  if (path.includes('/ohlcv/')) return 300;
  if (path.endsWith('/info')) return 600;
  if (path.includes('trending_pools') || path.includes('new_pools')) return 60;
  if (path.startsWith('simple/')) return 60;
  return 30;
}

/** Cache-Control for a response: shared at the edge when it succeeded, never stored when it failed. */
export function cacheControl(ok: boolean, ttl: number): string {
  // Never cache errors so a rate-limit blip doesn't stick.
  return ok ? `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 2}` : 'no-store';
}

export class MissingKeyError extends Error {
  constructor() {
    super('COINGECKO_API_KEY is not set');
  }
}

/**
 * Calls CoinGecko with the server's key. Throws for paths outside the
 * allow-list, so new callers can't widen what the key is used for.
 */
export async function fetchCoinGecko(path: string, query: URLSearchParams | Record<string, string> = {}): Promise<Response> {
  const clean = path.replace(/^\/+/, '');
  if (!isAllowedPath(clean)) throw new Error(`CoinGecko path not allowed: ${clean}`);

  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new MissingKeyError();

  const demo = process.env.COINGECKO_PLAN === 'demo';
  const origin = demo ? 'https://api.coingecko.com' : 'https://pro-api.coingecko.com';
  const qs = new URLSearchParams(query).toString();
  return fetch(`${origin}/api/v3/${clean}${qs ? `?${qs}` : ''}`, {
    headers: { accept: 'application/json', [demo ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key']: key },
  });
}
