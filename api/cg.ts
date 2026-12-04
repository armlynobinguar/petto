/**
 * Production proxy for CoinGecko (Vercel Edge Function).
 *
 * `/api/cg/<path>?<query>` is rewritten (see vercel.json) to
 * `/api/cg?path=<path>&<query>`, forwarded to CoinGecko with the API key
 * added server-side. Only read-only GET requests to an allow-list of paths
 * are forwarded.
 */
import { cacheControl, edgeTtl, fetchCoinGecko, isAllowedPath, MissingKeyError } from './_lib/coingecko';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });

  const url = new URL(req.url);
  const path = (url.searchParams.get('path') ?? '').replace(/^\/+/, '');
  url.searchParams.delete('path');

  if (!isAllowedPath(path)) return new Response('Not found', { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetchCoinGecko(path, url.searchParams);
  } catch (e) {
    if (e instanceof MissingKeyError) return new Response(e.message, { status: 500, headers: { 'cache-control': 'no-store' } });
    throw e;
  }

  const headers: Record<string, string> = {
    'content-type': upstream.headers.get('content-type') ?? 'application/json',
    // Share successful responses at the edge for as long as the data stays meaningful.
    'cache-control': cacheControl(upstream.ok, edgeTtl(path)),
  };
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) headers['retry-after'] = retryAfter;

  return new Response(upstream.body, { status: upstream.status, headers });
}
