/**
 * The season leaderboards (Vercel Edge Function).
 *
 * `/api/season` answers the current season's board: pets ranked by their season points and
 * trainers ranked by what they gave (see api/_lib/season.ts). Shared at the edge for ten
 * minutes, so CoinGecko sees one roster's worth of requests per ten minutes, however many
 * people open the Arena.
 */
import { seasonAt } from '../src/season/calendar';
import { cacheControl, MissingKeyError } from './_lib/coingecko';
import { PUBLIC } from './_lib/pet';
import { buildBoard, SEASON_TTL } from './_lib/season';

export const config = { runtime: 'edge' };

const json = (body: unknown, status: number, ttl = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...PUBLIC, 'content-type': 'application/json', 'cache-control': cacheControl(status === 200, ttl) },
  });

export async function GET(): Promise<Response> {
  try {
    return json(await buildBoard(seasonAt()), 200, SEASON_TTL);
  } catch (e) {
    if (e instanceof MissingKeyError) return json({ error: e.message }, 500);
    return json({ error: 'CoinGecko is busy. The board will be back in a minute.' }, 503);
  }
}

/** Vercel calls the default export; GET stays exported for the tests and the dev server. */
export default function handler(): Promise<Response> {
  return GET();
}
