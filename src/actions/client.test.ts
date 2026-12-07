import { Keypair, type Connection, type Transaction } from '@solana/web3.js';
import { describe, expect, it, vi } from 'vitest';
import { MintError } from '../nft/errors';
import { fetchFanWall, runAction } from './client';
import { cheerTransaction, encodeForWallet } from './transactions';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const fan = Keypair.generate();
const jar = Keypair.generate().publicKey;
const HREF = `https://playpetto.xyz/api/actions/pet/${BONK}?do=cheer`;
const BLOCKHASH = 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k';

const answer = () => ({
  type: 'transaction',
  transaction: encodeForWallet(cheerTransaction({ fan: fan.publicKey, jar, mint: BONK, blockhash: BLOCKHASH, lastValidBlockHeight: 1 })),
  message: 'Cheering Ember on.',
  links: { next: { type: 'inline', action: { type: 'completed', title: 'Ember says thanks' } } },
});
const respond = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

function setup() {
  const connection = {
    getBlockHeight: vi.fn(async () => 1000),
    sendRawTransaction: vi.fn(async () => 'SIG'),
    confirmTransaction: vi.fn(async () => ({ value: { err: null } })),
  };
  const wallet = {
    publicKey: fan.publicKey,
    signTransaction: vi.fn(async (tx: Transaction) => {
      tx.partialSign(fan);
      return tx;
    }),
  };
  return { connection, wallet, conn: connection as unknown as Connection };
}

describe('runAction', () => {
  it('posts the wallet, signs what comes back and sends it to devnet', async () => {
    const { connection, wallet, conn } = setup();
    const fetcher = respond(answer());
    const result = await runAction(HREF, wallet, conn, fetcher);
    expect(fetcher).toHaveBeenCalledWith(HREF, expect.objectContaining({ method: 'POST', body: JSON.stringify({ account: fan.publicKey.toBase58() }) }));
    expect(wallet.signTransaction).toHaveBeenCalledOnce();
    expect(connection.confirmTransaction).toHaveBeenCalledWith({ signature: 'SIG', blockhash: BLOCKHASH, lastValidBlockHeight: 1150 }, 'confirmed');
    expect(result).toEqual({ signature: 'SIG', message: 'Cheering Ember on.', next: { type: 'completed', title: 'Ember says thanks' } });
  });

  it('needs a wallet that can sign', async () => {
    const { conn } = setup();
    await expect(runAction(HREF, { publicKey: null }, conn, respond(answer()))).rejects.toMatchObject({ kind: 'no-wallet' });
  });

  it("passes on the action's own message when it refuses", async () => {
    const { wallet, conn } = setup();
    const err = await runAction(HREF, wallet, conn, respond({ message: 'The smallest tip is 0.001 SOL.' }, 400)).catch((e: MintError) => e);
    expect(err).toBeInstanceOf(MintError);
    expect(err).toMatchObject({ kind: 'unknown', message: 'The smallest tip is 0.001 SOL.' });
  });

  it('calls a busy server or a dropped connection a network problem', async () => {
    const { wallet, conn } = setup();
    await expect(runAction(HREF, wallet, conn, respond({ message: 'devnet is busy' }, 503))).rejects.toMatchObject({ kind: 'network' });
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    await expect(runAction(HREF, wallet, conn, offline)).rejects.toMatchObject({ kind: 'network' });
  });

  it('explains a declined signature and a failed transaction', async () => {
    const { wallet, connection, conn } = setup();
    wallet.signTransaction.mockRejectedValueOnce(new Error('User rejected the request.'));
    await expect(runAction(HREF, wallet, conn, respond(answer()))).rejects.toMatchObject({ kind: 'rejected' });

    connection.sendRawTransaction.mockRejectedValueOnce(new Error('Attempt to debit an account but found no record of a prior credit.'));
    await expect(runAction(HREF, wallet, conn, respond(answer()))).rejects.toMatchObject({ kind: 'insufficient-sol' });
  });
});

describe('fetchFanWall', () => {
  it("reads the pet's wall from the app's endpoint", async () => {
    const fetcher = respond({ mint: BONK, cheers: 2 });
    expect(await fetchFanWall(BONK, fetcher)).toEqual({ mint: BONK, cheers: 2 });
    expect(fetcher).toHaveBeenCalledWith(`/api/pet/${BONK}/fans`);
    await expect(fetchFanWall(BONK, respond({}, 503))).rejects.toThrow(/503/);
  });
});
