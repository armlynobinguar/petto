/**
 * The whole loop, end to end with only the network faked: a Blink client
 * reads a pet's Action, presses "Tip 0.05 SOL", the fan signs, the chain
 * records it, and the pet's fan wall shows the tip.
 */
import { Keypair, SystemInstruction, SystemProgram, type Transaction } from '@solana/web3.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getAction, POST as postAction } from '../action';
import { GET as getFans } from '../fans';
import { MEMO_PROGRAM_ID } from '../../src/actions/memo';
import { decodeFromAction } from '../../src/actions/transactions';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const BLOCKHASH = 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k';

/** A tiny devnet: it keeps landed transactions and answers the two history calls the fan wall makes. */
const chain: { signature: string; tx: Transaction }[] = [];
const memoOf = (tx: Transaction) => tx.instructions.find((i) => i.programId.equals(MEMO_PROGRAM_ID))?.data.toString('utf8') ?? null;
const rpc = {
  getLatestBlockhash: async () => ({ blockhash: BLOCKHASH, lastValidBlockHeight: 99 }),
  getSignaturesForAddress: async () =>
    [...chain].reverse().map(({ signature, tx }) => ({ signature, err: null, memo: `[${memoOf(tx)?.length}] ${memoOf(tx)}` })),
  getParsedTransactions: async (sigs: string[]) =>
    sigs.map((s) => {
      const { tx } = chain.find((c) => c.signature === s)!;
      return {
        blockTime: Math.floor(Date.now() / 1000),
        meta: { err: null },
        transaction: {
          message: {
            instructions: tx.instructions.map((ix) => {
              if (ix.programId.equals(SystemProgram.programId)) {
                const t = SystemInstruction.decodeTransfer(ix);
                return {
                  program: 'system',
                  parsed: { type: 'transfer', info: { source: t.fromPubkey.toBase58(), destination: t.toPubkey.toBase58(), lamports: Number(t.lamports) } },
                };
              }
              return { program: 'spl-memo', parsed: ix.data.toString('utf8') };
            }),
          },
        },
      };
    }),
};
vi.mock('../_lib/actions', async (original) => ({ ...(await original<typeof import('../_lib/actions')>()), devnet: () => rpc }));

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
beforeEach(() => {
  vi.stubGlobal('fetch', async (url: string) => (url.includes('/info') ? json(info) : json(token)));
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  chain.length = 0;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** vercel.json's rewrite, as the platform applies it. */
const rewrite = (href: string) => {
  const url = new URL(href);
  const mint = url.pathname.split('/').pop()!;
  url.pathname = '/api/action';
  url.searchParams.set('mint', mint);
  return url.href;
};

describe('a tip from a Blink', () => {
  it('goes from the post to the fan wall', async () => {
    const fan = Keypair.generate();

    // 1. The Blink client reads the Action and finds the button.
    const card = await (await getAction(new Request(`https://playpetto.xyz/api/action?mint=${BONK}`))).json();
    const button = card.links.actions.find((a: { label: string }) => a.label === 'Tip 0.05 SOL');

    // 2. It posts the fan's wallet and gets a transaction back.
    const res = await postAction(new Request(rewrite(button.href), { method: 'POST', body: JSON.stringify({ account: fan.publicKey.toBase58() }) }));
    const answer = await res.json();
    expect(answer.links.next.action.type).toBe('completed');

    // 3. The fan's wallet signs it, and it lands.
    const tx = decodeFromAction(answer.transaction);
    tx.sign(fan);
    expect(tx.verifySignatures()).toBe(true);
    chain.push({ signature: 'landed-1', tx });

    // 4. The pet's fan wall shows it.
    const wall = await (await getFans(new Request(`https://playpetto.xyz/api/fans?mint=${BONK}`))).json();
    expect(wall).toMatchObject({ tips: 1, tippedLamports: 50_000_000, fans: 1, today: 1 });
    expect(wall.latest[0]).toMatchObject({ signature: 'landed-1', kind: 'tip', fan: fan.publicKey.toBase58() });
    expect(wall.topTipper).toEqual({ fan: fan.publicKey.toBase58(), lamports: 50_000_000 });
  });
});
