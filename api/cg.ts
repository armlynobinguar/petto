/**
 * Production proxy for CoinGecko (Vercel Edge Function).
 *
 * `/api/cg/<path>?<query>` is rewritten (see vercel.json) to
 * `/api/cg?path=<path>&<query>`, forwarded to CoinGecko with the API key
 * added server-side. Only read-only GET requests to an allow-list of paths
 * are forwarded.
 */
export const config = { runtime: 'edge' };

const ALLOWED = [/^onchain\/networks\/solana\//, /^simple\/price$/];

declare const process: { env: Record<string, string | undefined> };

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });

  const url = new URL(req.url);
  const path = (url.searchParams.get('path') ?? '').replace(/^\/+/, '');
  url.searchParams.delete('path');

  if (!ALLOWED.some((re) => re.test(path))) return new Response('Not found', { status: 404 });

  const key = process.env.COINGECKO_API_KEY;
  if (!key) return new Response('COINGECKO_API_KEY is not set', { status: 500 });

  const demo = process.env.COINGECKO_PLAN === 'demo';
  const origin = demo ? 'https://api.coingecko.com' : 'https://pro-api.coingecko.com';
  const upstream = await fetch(`${origin}/api/v3/${path}?${url.searchParams.toString()}`, {
    headers: { accept: 'application/json', [demo ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key']: key },
  });

  const headers: Record<string, string> = {
    'content-type': upstream.headers.get('content-type') ?? 'application/json',
    // Share successful responses at the edge for as long as the data stays meaningful;
    // never cache errors so a rate-limit blip doesn't stick.
    'cache-control': upstream.ok ? `public, s-maxage=${edgeTtl(path)}, stale-while-revalidate=${edgeTtl(path) * 2}` : 'no-store',
  };
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) headers['retry-after'] = retryAfter;

  return new Response(upstream.body, { status: upstream.status, headers });
}

/** Seconds a response may be shared at the edge, by endpoint. Mirrors the client cache. */
export function edgeTtl(path: string): number {
  if (path.includes('/ohlcv/')) return 300;
  if (path.endsWith('/info')) return 600;
  if (path.includes('trending_pools') || path.includes('new_pools')) return 60;
  if (path.startsWith('simple/')) return 60;
  return 30;
}
