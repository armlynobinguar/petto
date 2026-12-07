import { Keypair, SystemInstruction, SystemProgram } from '@solana/web3.js';
import { describe, expect, it } from 'vitest';
import { MEMO_PROGRAM_ID } from './memo';
import { cheerTransaction, decodeFromAction, encodeForWallet, tipTransaction, type ActionTxArgs } from './transactions';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const fan = Keypair.generate();
const jar = Keypair.generate().publicKey;
const args: ActionTxArgs = { fan: fan.publicKey, jar, mint: BONK, blockhash: 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k', lastValidBlockHeight: 100 };

function shape(tx: ReturnType<typeof cheerTransaction>) {
  const [transfer, memo] = tx.instructions;
  expect(tx.instructions).toHaveLength(2);
  expect(transfer.programId.equals(SystemProgram.programId)).toBe(true);
  expect(memo.programId.equals(MEMO_PROGRAM_ID)).toBe(true);
  return { transfer: SystemInstruction.decodeTransfer(transfer), memo: memo.data.toString('utf8') };
}

describe('cheerTransaction', () => {
  it('sends nothing but still lists the jar, with the cheer memo', () => {
    const tx = cheerTransaction(args);
    expect(tx.feePayer?.equals(fan.publicKey)).toBe(true);
    const { transfer, memo } = shape(tx);
    expect(transfer.fromPubkey.equals(fan.publicKey)).toBe(true);
    expect(transfer.toPubkey.equals(jar)).toBe(true);
    expect(transfer.lamports).toBe(0n);
    expect(memo).toBe(`petto:1:cheer:${BONK}`);
  });
});

describe('tipTransaction', () => {
  it('sends the tip to the jar with the tip memo', () => {
    const { transfer, memo } = shape(tipTransaction(args, 50_000_000));
    expect(transfer.lamports).toBe(50_000_000n);
    expect(transfer.toPubkey.equals(jar)).toBe(true);
    expect(memo).toBe(`petto:1:tip:${BONK}`);
  });

  it('refuses zero, negative and fractional lamports', () => {
    for (const bad of [0, -1, 1.5, Number.NaN]) expect(() => tipTransaction(args, bad)).toThrow();
  });
});

describe('encodeForWallet', () => {
  it('round-trips unsigned, and the fan alone can complete it', () => {
    const b64 = encodeForWallet(tipTransaction(args, 10_000_000));
    const tx = decodeFromAction(b64);
    expect(tx.recentBlockhash).toBe(args.blockhash);
    expect(tx.signatures.map((s) => s.publicKey.toBase58())).toEqual([fan.publicKey.toBase58()]);
    tx.sign(fan);
    expect(tx.verifySignatures()).toBe(true);
  });
});
