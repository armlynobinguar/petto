import { Buffer } from 'buffer';
import { PublicKey, TransactionInstruction } from '@solana/web3.js';
import { isSolanaAddress } from '../nft/address';

/**
 * Every Petto action carries a short memo saying what it was and for which
 * pet: `petto:1:tip:<mint>`. The memo is how the fan wall finds a pet's
 * cheers and tips among everything sent to the tip jar.
 */
export const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

export const ACTION_KINDS = ['cheer', 'tip', 'collect'] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

export interface PettoMemo {
  kind: ActionKind;
  mint: string;
}

const PREFIX = 'petto:1:';

export function encodeMemo({ kind, mint }: PettoMemo): string {
  return `${PREFIX}${kind}:${mint}`;
}

/**
 * Reads a Petto memo out of a memo field, or null if it isn't one.
 *
 * RPCs report memos as `[<length>] <text>`, several joined by `; `, so both
 * that form and the bare text are accepted.
 */
export function parseMemo(field: string | null | undefined): PettoMemo | null {
  if (!field) return null;
  for (const part of field.split('; ')) {
    const text = part.replace(/^\[\d+\]\s*/, '').trim();
    if (!text.startsWith(PREFIX)) continue;
    const [kind, mint, ...rest] = text.slice(PREFIX.length).split(':');
    if (rest.length || !(ACTION_KINDS as readonly string[]).includes(kind) || !isSolanaAddress(mint)) continue;
    return { kind: kind as ActionKind, mint };
  }
  return null;
}

/** A memo instruction signed by the fan, so the memo is tied to who sent it. */
export function memoInstruction(memo: PettoMemo, signer: PublicKey): TransactionInstruction {
  return new TransactionInstruction({
    programId: MEMO_PROGRAM_ID,
    keys: [{ pubkey: signer, isSigner: true, isWritable: false }],
    data: Buffer.from(encodeMemo(memo), 'utf8'),
  });
}
