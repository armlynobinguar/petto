/**
 * Builds the season board on the server: who competes, how each pet did this month and what
 * its fans gave it.
 *
 * The roster is today's trending Solana pools plus every pet that got a cheer, tip or collect
 * this season, so fans can put any pet on the board from its Blink. Each pet is scored from its
 * daily candles (the same history the pet remembers) and its devnet fan actions.
 */
import { actionFromParsed, type ParsedLike, type PetAction } from '../../src/actions/feed';
import { tipJar } from '../../src/actions/jar';
import { parseMemo } from '../../src/actions/memo';
import { PublicKey } from '../../src/lib/web3';
import {
  parseDailyCandles,
  parsePools,
  parseTokens,
  type Envelope,
  type OhlcvResponse,
  type PoolAttrs,
  type Resource,
  type TokenAttrs,
} from '../../src/lib/parse';
import { makePet, type TokenMarket } from '../../src/pet/engine';
import { buildHistory } from '../../src/pet/history';
import { petEntry, rankPets, type SeasonBoard } from '../../src/season/board';
import type { Season } from '../../src/season/calendar';
import { NO_FANS, scoreSeason } from '../../src/season/score';
import { fanCountsByPet, rankTrainers, seasonActions } from '../../src/season/trainers';
import { devnet } from './actions';
import { fetchCoinGecko } from './coingecko';

declare const process: { env: Record<string, string | undefined> };

/** Most pets scored per board: one candle request each. */
export const ROSTER_SIZE = 20;
/** How far back the jar's history is read, and how many of the season's actions are checked. */
export const JAR_HISTORY = 1000;
export const ACTION_LIMIT = 200;
/** Seconds the board is shared at the edge. Daily candles barely move inside ten minutes. */
export const SEASON_TTL = 600;

const SOLANA = 'onchain/networks/solana';

async function cg<T>(path: string, query: Record<string, string> = {}): Promise<T> {
  const res = await fetchCoinGecko(path, query);
  if (!res.ok) throw new Error(`CoinGecko answered ${res.status} on ${path}`);
  return (await res.json()) as T;
}

/** Today's trending pools, as tokens. */
export async function trendingTokens(): Promise<TokenMarket[]> {
  return parsePools(await cg<Envelope<Resource<PoolAttrs>[]>>(`${SOLANA}/trending_pools`, { include: 'base_token,quote_token' }));
}

/** Tokens by mint, 30 per request, with their top pool. */
export async function tokensFor(mints: string[]): Promise<TokenMarket[]> {
  const out: TokenMarket[] = [];
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    out.push(...parseTokens(await cg<Envelope<Resource<TokenAttrs>[]>>(`${SOLANA}/tokens/multi/${chunk.join(',')}`, { include: 'top_pools' })));
  }
  return out;
}

/**
 * Every Petto action this season, checked on chain like the fan wall checks them: a transaction
 * counts only if it succeeded, carries a Petto memo and sends to the jar.
 */
export async function loadSeasonActions(season: Season): Promise<PetAction[]> {
  const jar = tipJar(process.env);
  const rpc = devnet();
  const history = await rpc.getSignaturesForAddress(new PublicKey(jar), { limit: JAR_HISTORY });
  const picked = history
    .filter((s) => !s.err && (s.blockTime ?? 0) >= season.start && (s.blockTime ?? 0) < season.end && parseMemo(s.memo))
    .slice(0, ACTION_LIMIT);
  const actions: PetAction[] = [];
  for (let i = 0; i < picked.length; i += 50) {
    const chunk = picked.slice(i, i + 50);
    const txs = await rpc.getParsedTransactions(
      chunk.map((s) => s.signature),
      { maxSupportedTransactionVersion: 0, commitment: 'confirmed' },
    );
    txs.forEach((tx, j) => {
      const a = actionFromParsed(chunk[j].signature, tx as ParsedLike | null, jar);
      if (a) actions.push(a);
    });
  }
  return seasonActions(actions, season);
}

/** Trending pets first, then pets their fans brought in, up to the roster size. */
export function pickRoster(trending: TokenMarket[], cheered: TokenMarket[], size = ROSTER_SIZE): TokenMarket[] {
  const seen = new Set<string>();
  const out: TokenMarket[] = [];
  // Fans' pets go first so a cheer always gets a pet on the board, then trending fills the rest.
  for (const t of [...cheered, ...trending]) {
    if (out.length >= size) break;
    if (seen.has(t.address) || !t.poolAddress) continue;
    seen.add(t.address);
    out.push(t);
  }
  return out;
}

/** Builds the whole board. Devnet failing leaves the trainers off; CoinGecko failing is an error. */
export async function buildBoard(season: Season, now = Date.now()): Promise<SeasonBoard> {
  const [trending, actions] = await Promise.all([trendingTokens(), loadSeasonActions(season).catch(() => null)]);
  const fans = fanCountsByPet(actions ?? []);
  const known = new Set(trending.map((t) => t.address));
  const extra = [...fans.keys()].filter((m) => !known.has(m));
  const cheered = extra.length ? await tokensFor(extra.slice(0, ROSTER_SIZE)).catch(() => []) : [];
  const roster = pickRoster(trending, cheered);

  const rows = await Promise.all(
    roster.map(async (token) => {
      const pet = makePet(token);
      const candles = await cg<OhlcvResponse>(`${SOLANA}/pools/${token.poolAddress}/ohlcv/day`, { limit: '31' })
        .then(parseDailyCandles)
        .catch(() => []);
      const score = scoreSeason(buildHistory(pet, candles, []), season, fans.get(token.address) ?? NO_FANS);
      return petEntry(pet, score);
    }),
  );
  return { season, updatedAt: now, pets: rankPets(rows), trainers: actions ? rankTrainers(actions) : null };
}
