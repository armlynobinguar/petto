/**
 * Shared plumbing for the Blink endpoints: the headers every Action answer
 * needs, errors in the spec's shape, reading the fan's account from a POST
 * and the server's devnet connection.
 */
import { Connection, PublicKey } from '../../src/lib/web3';
import { isSolanaAddress } from '../../src/nft/address';
import { ACTION_VERSION, DEVNET_BLOCKCHAIN_ID, type ActionError } from '../../src/actions/spec';

declare const process: { env: Record<string, string | undefined> };

/** Blink clients call from other sites, so every answer (errors and preflights too) is open to them. */
export const ACTION_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids',
  'access-control-expose-headers': 'X-Action-Version, X-Blockchain-Ids',
  'x-action-version': ACTION_VERSION,
  'x-blockchain-ids': DEVNET_BLOCKCHAIN_ID,
};

/** A failure with the status and message a Blink shows. */
export class ActionFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function actionJson(body: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...ACTION_HEADERS, 'content-type': 'application/json', 'cache-control': cacheControl } });
}

export function actionError(e: unknown): Response {
  const err = e instanceof ActionFailure ? e : new ActionFailure(500, 'Something went wrong. Try again in a moment.');
  return actionJson({ message: err.message } satisfies ActionError, err.status);
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: ACTION_HEADERS });
}

/** The fan's wallet from a POST body: `{ "account": "<base58>" }`. */
export async function readAccount(req: Request): Promise<PublicKey> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ActionFailure(400, 'Send JSON with your wallet address as "account".');
  }
  const account = (body as { account?: unknown } | null)?.account;
  if (!isSolanaAddress(account)) throw new ActionFailure(400, 'That wallet address is not valid.');
  return new PublicKey(account);
}

let connection: Connection | undefined;

/** Devnet RPC for blockhashes and the jar's history. SOLANA_DEVNET_RPC overrides the public one. */
export function devnet(): Connection {
  return (connection ??= new Connection(process.env.SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com', 'confirmed'));
}
