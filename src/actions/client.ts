import type { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { classifyMintError, MintError } from '../nft/errors';
import type { FanWall } from './feed';
import type { ActionGetResponse, ActionPostResponse } from './spec';
import { decodeFromAction } from './transactions';

/**
 * The app's own buttons go through the same Action endpoint as a Blink in a
 * post: POST the wallet, sign what comes back, send it to devnet. One code
 * path for both means the app tests the Blink every time someone uses it.
 */
export interface ActionWallet {
  publicKey: PublicKey | null;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
}

export interface ActionResult {
  signature: string;
  message?: string;
  /** The thank-you card the Blink would show next. */
  next?: ActionGetResponse;
}

/** Fired after an action lands so the fan wall reloads. */
export const FANS_EVENT = 'petto:fans';

/** Runs one Action button. Errors are MintErrors, so the UI can explain them like a mint. */
export async function runAction(href: string, wallet: ActionWallet, connection: Connection, fetcher: typeof fetch = fetch): Promise<ActionResult> {
  const account = wallet.publicKey;
  if (!account || !wallet.signTransaction) throw new MintError('no-wallet', 'Connect a wallet that can sign transactions.');

  let answer: ActionPostResponse;
  try {
    const res = await fetcher(href, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ account: account.toBase58() }) });
    const body = (await res.json()) as ActionPostResponse | { message?: string };
    if (!res.ok || !('transaction' in body))
      throw new MintError(res.status >= 500 ? 'network' : 'unknown', body.message ?? `The action answered ${res.status}`);
    answer = body;
  } catch (e) {
    if (e instanceof MintError) throw e;
    throw new MintError('network', e instanceof Error ? e.message : String(e));
  }

  try {
    const tx = decodeFromAction(answer.transaction);
    // The wire format drops lastValidBlockHeight; a blockhash lives for 150 blocks, so wait at most that long from now.
    const lastValidBlockHeight = (await connection.getBlockHeight('confirmed')) + 150;
    const signed = await wallet.signTransaction(tx);
    const signature = await connection.sendRawTransaction(signed.serialize(), { preflightCommitment: 'confirmed' });
    const res = await connection.confirmTransaction({ signature, blockhash: tx.recentBlockhash ?? '', lastValidBlockHeight }, 'confirmed');
    if (res.value.err) throw new Error(`Transaction failed: ${JSON.stringify(res.value.err)}`);
    return { signature, message: answer.message, next: answer.links?.next.action };
  } catch (e) {
    throw new MintError(classifyMintError(e), e instanceof Error ? e.message : String(e));
  }
}

/** A pet's fan wall from the app's own endpoint. */
export async function fetchFanWall(mint: string, fetcher: typeof fetch = fetch): Promise<FanWall & { jar: string }> {
  const res = await fetcher(`/api/pet/${mint}/fans`);
  if (!res.ok) throw new Error(`Fan wall answered ${res.status}`);
  return (await res.json()) as FanWall & { jar: string };
}
