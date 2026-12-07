import { Buffer } from 'buffer';
import { Keypair, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { createAssetInstruction } from '../nft/core';
import { memoInstruction, type ActionKind } from './memo';

/**
 * Transactions behind a pet's Blink buttons. Each one is paid and signed by
 * the fan, sends lamports to the tip jar (zero for a cheer) and carries the
 * Petto memo, so it shows up in the jar's history for the fan wall.
 */
export interface ActionTxArgs {
  fan: PublicKey;
  jar: PublicKey;
  mint: string;
  blockhash: string;
  lastValidBlockHeight: number;
}

/** The fan pays the fee; the wallet signs; nothing here holds a key of its own. */
function base({ fan, blockhash, lastValidBlockHeight }: ActionTxArgs): Transaction {
  return new Transaction({ feePayer: fan, blockhash, lastValidBlockHeight });
}

/** Transfer to the jar plus the memo. A zero transfer still lists the jar, which is what files it under the jar's history. */
function toJar(tx: Transaction, args: ActionTxArgs, kind: ActionKind, lamports: number): Transaction {
  return tx.add(SystemProgram.transfer({ fromPubkey: args.fan, toPubkey: args.jar, lamports }), memoInstruction({ kind, mint: args.mint }, args.fan));
}

/** A free cheer: only the network fee. */
export function cheerTransaction(args: ActionTxArgs): Transaction {
  return toJar(base(args), args, 'cheer', 0);
}

/** A tip of `lamports` to the jar. */
export function tipTransaction(args: ActionTxArgs, lamports: number): Transaction {
  if (!Number.isSafeInteger(lamports) || lamports <= 0) throw new Error(`Tip must be a positive whole number of lamports, got ${lamports}`);
  return toJar(base(args), args, 'tip', lamports);
}

/**
 * Collects the pet as a Metaplex Core NFT owned by the fan, exactly like the
 * app's mint, plus the collect memo. The asset's fresh keypair signs here and
 * is thrown away, so the transaction leaves needing only the fan's signature.
 */
export function collectTransaction(
  args: ActionTxArgs,
  nft: { name: string; uri: string },
  asset: Keypair = Keypair.generate(),
): { tx: Transaction; asset: string } {
  const tx = base(args).add(createAssetInstruction({ asset: asset.publicKey, payer: args.fan, ...nft }));
  toJar(tx, args, 'collect', 0);
  tx.partialSign(asset);
  return { tx, asset: asset.publicKey.toBase58() };
}

/** Base64 of a transaction still waiting for the fan's signature, as Actions answer it. */
export function encodeForWallet(tx: Transaction): string {
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
}

/** Reads back what encodeForWallet wrote; used by the app and the tests. */
export function decodeFromAction(base64: string): Transaction {
  return Transaction.from(Buffer.from(base64, 'base64'));
}

export const toKey = (address: string) => new PublicKey(address);
