/**
 * The page behind a shared pet link (Vercel Edge Function).
 *
 * `/s/<mint>` is rewritten (see vercel.json) to `/api/share?mint=<mint>`.
 * Crawlers get the pet's own preview: title, mood and the PNG share card.
 * People are redirected to the pet's profile straight away.
 *
 * If the pet can't be loaded the link still works: it shows the site's
 * usual preview and redirects all the same, and that answer isn't cached.
 */
import { MOOD_LABEL, SPECIES } from '../src/pet/species';
import { petSays } from '../src/pet/engine';
import { isSolanaAddress } from '../src/nft/address';
import { shareUrls } from '../src/share/links';
import { petTitle } from '../src/share/text';
import { cacheControl } from './_lib/coingecko';
import { loadPet, petTtl } from './_lib/pet';
import { sharePageHtml, type SharePageMeta } from './_lib/share';

export const config = { runtime: 'edge' };

const SITE_DESCRIPTION = 'Any Solana token becomes a pet that lives off its live market data.';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });

  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  const site = {
    title: 'Petto — Your token, alive.',
    description: SITE_DESCRIPTION,
    image: new URL('/og.png', url.origin).href,
    imageAlt: 'Petto: an orange pet on a mint background with the words Your token, alive.',
  };

  if (!isSolanaAddress(mint)) return page({ ...site, redirect: new URL('/', url.origin).href }, 404, false, req);

  const urls = shareUrls(url.origin, mint);
  try {
    const pet = await loadPet(mint);
    const title = `${petTitle(pet)} is ${MOOD_LABEL[pet.mood]}`;
    const meta: SharePageMeta = {
      redirect: urls.profile,
      url: urls.page,
      title,
      description: `“${petSays(pet)}” Live on Petto. Data by CoinGecko API.`,
      image: urls.image,
      imageAlt: `${title}: a ${SPECIES[pet.species].name} on its Petto card with its five vital stats.`,
    };
    return page(meta, 200, true, req, petTtl(mint));
  } catch {
    return page({ ...site, redirect: urls.profile, url: urls.page }, 200, false, req);
  }
}

function page(meta: SharePageMeta, status: number, cache: boolean, req: Request, ttl = 0): Response {
  return new Response(req.method === 'HEAD' ? null : sharePageHtml(meta), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cacheControl(cache, ttl), 'x-content-type-options': 'nosniff' },
  });
}
