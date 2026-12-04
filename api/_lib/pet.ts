import { makePet, type Pet } from '../../src/pet/engine';
import { parseHolders, parseToken, type Envelope, type Resource, type TokenAttrs, type TokenInfoResponse } from '../../src/lib/parse';
import { isSolanaAddress } from '../../src/nft/address';
import { cacheControl, edgeTtl, fetchCoinGecko, MissingKeyError } from './coingecko';

/** A failure with the HTTP status the pet endpoints should answer with. */
export class PetError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfter?: string,
  ) {
    super(message);
  }
}

/** Path of the token endpoint; also decides how long a pet may be cached. */
export const tokenPath = (mint: string) => `onchain/networks/solana/tokens/${mint}`;

/** Seconds a pet's metadata or card may be shared at the edge: as long as its token data. */
export const petTtl = (mint: string) => edgeTtl(tokenPath(mint));

/**
 * Loads a token's live market data and holder info from CoinGecko and turns
 * it into a pet, exactly as the app does. Holder info is optional, like in
 * the app: if it fails the pet is built without it.
 */
export async function loadPet(mint: string): Promise<Pet> {
  if (!isSolanaAddress(mint)) throw new PetError(400, 'Not a Solana mint address');

  let tokenRes: Response;
  let infoRes: Response | null;
  try {
    [tokenRes, infoRes] = await Promise.all([
      fetchCoinGecko(tokenPath(mint), { include: 'top_pools' }),
      fetchCoinGecko(`${tokenPath(mint)}/info`).catch(() => null),
    ]);
  } catch (e) {
    if (e instanceof MissingKeyError) throw new PetError(500, e.message);
    throw new PetError(502, 'CoinGecko is unreachable');
  }

  if (tokenRes.status === 404) throw new PetError(404, 'No market data for this token on CoinGecko');
  if (tokenRes.status === 429) throw new PetError(503, 'Rate limited, try again shortly', tokenRes.headers.get('retry-after') ?? '30');
  if (!tokenRes.ok) throw new PetError(502, `CoinGecko answered ${tokenRes.status}`);

  const token = parseToken((await tokenRes.json()) as Envelope<Resource<TokenAttrs>>);
  let holders: ReturnType<typeof parseHolders> = {};
  if (infoRes?.ok) {
    try {
      holders = parseHolders((await infoRes.json()) as TokenInfoResponse);
    } catch {
      // Holder info is a bonus; a malformed answer just leaves it out.
    }
  }
  return makePet({ ...token, holders: holders.count ?? token.holders, top10HolderPct: holders.top10Pct });
}

/** Metadata is public and read by wallets, explorers and marketplaces on other origins. */
export const PUBLIC = { 'access-control-allow-origin': '*' };

export function errorResponse(e: unknown): Response {
  const err = e instanceof PetError ? e : new PetError(500, 'Something went wrong');
  const headers: Record<string, string> = { ...PUBLIC, 'content-type': 'application/json', 'cache-control': cacheControl(false, 0) };
  if (err.retryAfter) headers['retry-after'] = err.retryAfter;
  return new Response(JSON.stringify({ error: err.message }), { status: err.status, headers });
}
