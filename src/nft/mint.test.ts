import { Keypair, type Connection, type Transaction } from '@solana/web3.js';
import { describe, expect, it, vi } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { MPL_CORE_PROGRAM_ID } from './core';
import { MintError } from './errors';
import { mintArgs, mintPet } from './mint';

const token: TokenMarket = {
  address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  symbol: 'BONK',
  name: 'Bonk',
  priceUsd: 1,
  change1h: 0,
  change24h: 5,
  volume24h: 1e5,
  liquidityUsd: 5e5,
  marketCapUsd: 2e7,
  buys24h: 10,
  sells24h: 5,
};
const pet = makePet(token, 'Ember');
const ORIGIN = 'https://playpetto.xyz';
const user = Keypair.generate();

function fakeConnection(balance = 1e9) {
  return {
    getMinimumBalanceForRentExemption: vi.fn().mockResolvedValue(2_246_750),
    getBalance: vi.fn().mockResolvedValue(balance),
    getLatestBlockhash: vi.fn().mockResolvedValue({ blockhash: Keypair.generate().publicKey.toBase58(), lastValidBlockHeight: 100 }),
    sendRawTransaction: vi.fn().mockResolvedValue('sig123'),
    confirmTransaction: vi.fn().mockResolvedValue({ value: { err: null } }),
  };
}
const asConn = (c: ReturnType<typeof fakeConnection>) => c as unknown as Connection;
const signer = () =>
  vi.fn(async (tx: Transaction) => {
    tx.partialSign(user);
    return tx;
  });

const kindOf = (p: Promise<unknown>) =>
  p.then(
    () => 'ok',
    (e: MintError) => e.kind,
  );

describe('mintArgs', () => {
  it('stores the pet name and the live metadata URI', () => {
    expect(mintArgs(pet, ORIGIN)).toEqual({ name: 'Ember ($BONK)', uri: `${ORIGIN}/api/pet/${token.address}` });
  });
});

describe('mintPet', () => {
  it('needs a connected wallet that can sign', async () => {
    expect(await kindOf(mintPet(asConn(fakeConnection()), { publicKey: null }, pet, ORIGIN))).toBe('no-wallet');
    expect(await kindOf(mintPet(asConn(fakeConnection()), { publicKey: user.publicKey }, pet, ORIGIN))).toBe('no-wallet');
  });

  it('stops before asking to sign when devnet SOL is short', async () => {
    const conn = fakeConnection(1_000);
    const signTransaction = signer();
    const err = await mintPet(asConn(conn), { publicKey: user.publicKey, signTransaction }, pet, ORIGIN).catch((e: MintError) => e);
    expect(err).toBeInstanceOf(MintError);
    expect((err as MintError).kind).toBe('insufficient-sol');
    expect((err as MintError).needLamports).toBe(2_256_750);
    expect(signTransaction).not.toHaveBeenCalled();
  });

  it('reports a rejected signature', async () => {
    const signTransaction = vi.fn().mockRejectedValue(Object.assign(new Error('User rejected the request.'), { name: 'WalletSignTransactionError' }));
    expect(await kindOf(mintPet(asConn(fakeConnection()), { publicKey: user.publicKey, signTransaction }, pet, ORIGIN))).toBe('rejected');
  });

  it('reports network failures', async () => {
    const conn = fakeConnection();
    conn.sendRawTransaction.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await kindOf(mintPet(asConn(conn), { publicKey: user.publicKey, signTransaction: signer() }, pet, ORIGIN))).toBe('network');
  });

  it('reports a transaction that landed but failed', async () => {
    const conn = fakeConnection();
    conn.confirmTransaction.mockResolvedValue({ value: { err: { InstructionError: [0, { Custom: 1 }] } } });
    expect(await kindOf(mintPet(asConn(conn), { publicKey: user.publicKey, signTransaction: signer() }, pet, ORIGIN))).toBe('unknown');
  });

  it('sends one Core create signed by the new asset and the wallet', async () => {
    const conn = fakeConnection();
    const signTransaction = signer();
    const res = await mintPet(asConn(conn), { publicKey: user.publicKey, signTransaction }, pet, ORIGIN);

    expect(res.signature).toBe('sig123');
    const tx = signTransaction.mock.calls[0][0] as Transaction;
    expect(tx.instructions).toHaveLength(1);
    expect(tx.instructions[0].programId.equals(MPL_CORE_PROGRAM_ID)).toBe(true);
    expect(tx.feePayer?.equals(user.publicKey)).toBe(true);
    expect(tx.signatures.map((s) => s.publicKey.toBase58()).sort()).toEqual([res.asset, user.publicKey.toBase58()].sort());
    expect(tx.verifySignatures()).toBe(true);
    expect(conn.sendRawTransaction).toHaveBeenCalledOnce();
  });
});
