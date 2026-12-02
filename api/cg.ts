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

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'application/json',
      // Market data changes quickly but not per-request; share it briefly at the edge.
      'cache-control': 'public, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
