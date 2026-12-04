/**
 * Live NFT metadata for a pet (Vercel Edge Function).
 *
 * `/api/pet/<mint>` is rewritten (see vercel.json) to `/api/pet?mint=<mint>`
 * and answers Metaplex-standard JSON built from the token's live CoinGecko
 * data. A pet NFT's URI points here, so the collectible changes as the token
 * changes without re-minting.
 *
 * Only the token and token-info endpoints are called, through the shared
 * allow-list. Successful answers are shared at the edge for as long as the
 * token data is; errors are never cached.
 */
import { buildMetadata } from '../src/nft/metadata';
import { cacheControl } from './_lib/coingecko';
import { loadPet, PetError, petTtl } from './_lib/pet';

export const config = { runtime: 'edge' };

/** Metadata is public and read by wallets, explorers and marketplaces on other origins. */
const PUBLIC = { 'access-control-allow-origin': '*' };

export function errorResponse(e: unknown): Response {
  const err = e instanceof PetError ? e : new PetError(500, 'Something went wrong');
  const headers: Record<string, string> = { ...PUBLIC, 'content-type': 'application/json', 'cache-control': cacheControl(false, 0) };
  if (err.retryAfter) headers['retry-after'] = err.retryAfter;
  return new Response(JSON.stringify({ error: err.message }), { status: err.status, headers });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  try {
    const pet = await loadPet(mint);
    // Absolute URLs follow the host that served the request, so previews point at themselves.
    const body = JSON.stringify(buildMetadata(pet, url.origin));
    return new Response(req.method === 'HEAD' ? null : body, {
      headers: { ...PUBLIC, 'content-type': 'application/json', 'cache-control': cacheControl(true, petTtl(mint)) },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
