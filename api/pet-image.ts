/**
 * The pet NFT's image: a live SVG card (Vercel Edge Function).
 *
 * `/api/pet/<mint>/image.svg` is rewritten (see vercel.json) to
 * `/api/pet-image?mint=<mint>`. Same data, allow-list and cache rules as
 * the metadata endpoint.
 */
import { renderPetCard } from '../src/nft/card';
import { cacheControl } from './_lib/coingecko';
import { errorResponse, loadPet, petTtl } from './_lib/pet';

export const config = { runtime: 'edge' };

const SVG_HEADERS = {
  'access-control-allow-origin': '*',
  'content-type': 'image/svg+xml; charset=utf-8',
  // The card never needs scripts or outside resources; this keeps an opened SVG inert.
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
  'x-content-type-options': 'nosniff',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

  const mint = new URL(req.url).searchParams.get('mint') ?? '';
  try {
    const svg = renderPetCard(await loadPet(mint));
    return new Response(req.method === 'HEAD' ? null : svg, { headers: { ...SVG_HEADERS, 'cache-control': cacheControl(true, petTtl(mint)) } });
  } catch (e) {
    return errorResponse(e);
  }
}
