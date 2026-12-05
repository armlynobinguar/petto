/**
 * A pet's share card as a 1200×630 PNG (Vercel Edge Function), the image X
 * shows under a shared pet's link. X doesn't show SVG previews, hence PNG.
 *
 * `/api/share/<mint>/card.png` is rewritten (see vercel.json) to
 * `/api/share-image?mint=<mint>`. Same data, allow-list and cache rules as
 * the NFT endpoints.
 */
import type { ReactElement } from 'react';
import { ImageResponse } from '@vercel/og';
import { SHARE_CARD, shareCardTree } from '../src/share/card';
import { cacheControl } from './_lib/coingecko';
import { errorResponse, loadPet, PUBLIC, petTtl } from './_lib/pet';
import { loadShareFonts, siteLabel } from './_lib/share';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  try {
    const [pet, fonts] = await Promise.all([loadPet(mint), loadShareFonts(url.origin)]);
    const tree = shareCardTree(pet, { site: siteLabel(url.origin) }) as unknown as ReactElement;
    const png = new ImageResponse(tree, {
      ...SHARE_CARD,
      fonts,
      // Replaces the renderer's default year-long cache: the card follows the token.
      headers: { ...PUBLIC, 'cache-control': cacheControl(true, petTtl(mint)) },
    });
    if (req.method === 'HEAD') return new Response(null, { headers: png.headers });
    return png;
  } catch (e) {
    return fallback(e, url.origin);
  }
}

/**
 * When a card can't be drawn (unknown token, CoinGecko down, a font failed),
 * send the site's own preview image instead of an error, so a shared post
 * still shows a picture. Never cached, so the real card shows up as soon as
 * it can be drawn. The reason stays readable in a header.
 */
function fallback(e: unknown, origin: string): Response {
  const err = errorResponse(e);
  const headers = new Headers({ ...PUBLIC, location: new URL('/og.png', origin).href, 'cache-control': 'no-store' });
  headers.set('x-petto-card-error', String(err.status));
  return new Response(null, { status: 302, headers });
}
