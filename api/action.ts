/**
 * A pet's Solana Action, the thing behind its Blink (Vercel Function, Node).
 *
 * `/api/actions/pet/<mint>` is rewritten (see vercel.json) to
 * `/api/action?mint=<mint>`, and public/actions.json points the pet's
 * profile and share links here, so posting a pet is posting its Blink.
 *
 * GET answers the card and its buttons from the pet's live data. Blink
 * clients call from other origins, so every answer carries the Action
 * headers. Runs on Node because the transactions use @solana/web3.js.
 */
import { describePet, unavailable } from '../src/actions/describe';
import { cacheControl } from './_lib/coingecko';
import { ActionFailure, actionError, actionJson, preflight } from './_lib/actions';
import { loadPet, PetError, petTtl } from './_lib/pet';

export const config = { runtime: 'nodejs' };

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

export function OPTIONS(): Response {
  return preflight();
}
