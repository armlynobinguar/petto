/**
 * A pet's fan wall (Vercel Function, Node).
 *
 * `/api/pet/<mint>/fans` is rewritten (see vercel.json) to
 * `/api/fans?mint=<mint>`. Reads the tip jar's recent devnet history, keeps
 * the transactions whose memo names this pet, and checks each one on chain
 * before it counts (see src/actions/feed.ts). Shared at the edge for a few
 * seconds, so a fresh cheer shows up almost at once. An Edge Function, so
 * Vercel bundles it with its imports from src/.
 */
import { PublicKey } from '../src/lib/web3';
import { buildWall, eventFromParsed, type FanEvent, type ParsedLike } from '../src/actions/feed';
import { tipJar } from '../src/actions/jar';
import { parseMemo } from '../src/actions/memo';
import { isSolanaAddress } from '../src/nft/address';
import { devnet } from './_lib/actions';
import { cacheControl } from './_lib/coingecko';
import { PUBLIC } from './_lib/pet';

declare const process: { env: Record<string, string | undefined> };

export const config = { runtime: 'edge' };

/** How far back the jar's history is read, and how many of the pet's actions are checked. */
export const HISTORY_LIMIT = 300;
export const CHECK_LIMIT = 25;
export const FANS_TTL = 15;

const json = (body: unknown, status: number, ttl = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...PUBLIC, 'content-type': 'application/json', 'cache-control': cacheControl(status === 200, ttl) },
  });

export async function GET(req: Request): Promise<Response> {
  const mint = new URL(req.url).searchParams.get('mint') ?? '';
  if (!isSolanaAddress(mint)) return json({ error: 'Not a Solana mint address' }, 400);

  const jar = tipJar(process.env);
  try {
    const rpc = devnet();
    const history = await rpc.getSignaturesForAddress(new PublicKey(jar), { limit: HISTORY_LIMIT });
    const mine = history.filter((s) => !s.err && parseMemo(s.memo)?.mint === mint).slice(0, CHECK_LIMIT);
    const txs = mine.length
      ? await rpc.getParsedTransactions(
          mine.map((s) => s.signature),
          { maxSupportedTransactionVersion: 0, commitment: 'confirmed' },
        )
      : [];
    const events = txs.map((tx, i) => eventFromParsed(mine[i].signature, tx as ParsedLike | null, jar, mint)).filter((e): e is FanEvent => e !== null);
    return json({ ...buildWall(mint, events), jar }, 200, FANS_TTL);
  } catch {
    return json({ error: 'Solana devnet is busy. Try again in a minute.' }, 503);
  }
}

/** Vercel calls the default export; GET stays exported for the tests and the dev server. */
export default function handler(req: Request): Promise<Response> {
  return GET(req);
}
