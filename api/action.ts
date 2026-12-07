/**
 * A pet's Solana Action, the thing behind its Blink (Vercel Function, Node).
 *
 * `/api/actions/pet/<mint>` is rewritten (see vercel.json) to
 * `/api/action?mint=<mint>`, and public/actions.json points the pet's
 * profile and share links here, so posting a pet is posting its Blink.
 *
 * GET answers the card and its buttons from the pet's live data. Blink
 * clients call from other origins, so every answer carries the Action
 * headers. An Edge Function, so Vercel bundles it with its imports from src/
 * (unbundled Node functions can't resolve them). Buffer is imported, never global.
 *
 * POST `?do=cheer`, `?do=tip&amount=<SOL>` or `?do=collect` with
 * `{ "account": "<wallet>" }` answers a devnet transaction for that wallet to
 * sign. The server holds no keys: the fan signs and pays, tips go to the tip
 * jar, and a collect mints the pet NFT to the fan exactly like the app does.
 */
import type { Pet } from '../src/pet/engine';
import { describePet, thanked, unavailable } from '../src/actions/describe';
import { tipJar } from '../src/actions/jar';
import type { ActionPostResponse } from '../src/actions/spec';
import { parseTipSol, TipAmountError } from '../src/actions/tips';
import { cheerTransaction, collectTransaction, encodeForWallet, tipTransaction, toKey, type ActionTxArgs } from '../src/actions/transactions';
import { onchainName, petUrls } from '../src/nft/metadata';
import { cacheControl } from './_lib/coingecko';
import { ActionFailure, actionError, actionJson, devnet, preflight, readAccount } from './_lib/actions';
import { loadPet, PetError, petTtl } from './_lib/pet';

declare const process: { env: Record<string, string | undefined> };

export const config = { runtime: 'edge' };

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  try {
    const pet = await loadPet(mint);
    return actionJson(describePet(pet, url.origin), 200, cacheControl(true, petTtl(mint)));
  } catch (e) {
    if (!(e instanceof PetError)) return actionError(e);
    if (e.status === 400) return actionError(new ActionFailure(400, e.message));
    // The token exists as a link but can't be loaded right now: keep the card, buttons off.
    return actionJson(unavailable(url.origin, e.status === 404 ? e.message : 'This pet is napping. Try again in a minute.'));
  }
}

export async function POST(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  const kind = url.searchParams.get('do');
  try {
    const fan = await readAccount(req);
    const pet = await loadForAction(mint);
    const { blockhash, lastValidBlockHeight } = await latestBlockhash();
    const args: ActionTxArgs = { fan, jar: toKey(tipJar(process.env)), mint, blockhash, lastValidBlockHeight };

    let answer: ActionPostResponse;
    if (kind === 'cheer') {
      answer = { type: 'transaction', transaction: encodeForWallet(cheerTransaction(args)), message: `Cheering ${pet.name} on. Only the network fee.` };
    } else if (kind === 'tip') {
      if (pet.mood === 'ghost') throw new ActionFailure(400, `${pet.name} is a ghost now and can't eat. Leave a flower instead.`);
      const lamports = parseTipSol(url.searchParams.get('amount'));
      answer = { type: 'transaction', transaction: encodeForWallet(tipTransaction(args, lamports)), message: `Tipping ${pet.name}.` };
    } else if (kind === 'collect') {
      const { tx, asset } = collectTransaction(args, { name: onchainName(pet), uri: petUrls(nftOrigin(url), mint).metadata });
      answer = { type: 'transaction', transaction: encodeForWallet(tx), message: `Collecting ${pet.name} as NFT ${asset}.` };
    } else {
      throw new ActionFailure(400, 'Pick cheer, tip or collect.');
    }
    // After the transaction lands, the Blink swaps to the pet saying thanks.
    const lamports = kind === 'tip' ? parseTipSol(url.searchParams.get('amount')) : 0;
    answer.links = { next: { type: 'inline', action: thanked(pet, url.origin, kind, lamports) } };
    return actionJson(answer);
  } catch (e) {
    if (e instanceof TipAmountError) return actionError(new ActionFailure(400, e.message));
    return actionError(e);
  }
}

/** The pet the button is for; a POST can't go ahead without it. */
async function loadForAction(mint: string): Promise<Pet> {
  try {
    return await loadPet(mint);
  } catch (e) {
    if (e instanceof PetError && (e.status === 400 || e.status === 404)) throw new ActionFailure(e.status, e.message);
    throw new ActionFailure(503, 'This pet is napping. Try again in a minute.');
  }
}

/** Wallets can't reach localhost, so NFTs minted from a dev server point at production, like the app's. */
function nftOrigin(url: URL): string {
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname) ? 'https://playpetto.xyz' : url.origin;
}

async function latestBlockhash() {
  try {
    return await devnet().getLatestBlockhash('confirmed');
  } catch {
    throw new ActionFailure(503, 'Solana devnet is busy. Try again in a minute.');
  }
}

export function OPTIONS(): Response {
  return preflight();
}

/** Vercel calls the default export; GET, POST and OPTIONS stay exported for the tests and the dev server. */
export default function handler(req: Request): Promise<Response> | Response {
  if (req.method === 'GET' || req.method === 'HEAD') return GET(req);
  if (req.method === 'POST') return POST(req);
  if (req.method === 'OPTIONS') return OPTIONS();
  return actionError(new ActionFailure(405, 'Use GET or POST.'));
}
