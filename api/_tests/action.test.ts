import { Keypair, SystemInstruction } from '@solana/web3.js';
import { MPL_CORE_PROGRAM_ID } from '../../src/nft/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, OPTIONS, POST } from '../action';
import { decodeFromAction } from '../../src/actions/transactions';
import { DEFAULT_TIP_JAR } from '../../src/actions/jar';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BLOCKHASH = 'EETubP5AKHgjPAhzPAFcb8BAY1hMH639CWCFTqi3hq1k';
const getLatestBlockhash = vi.fn(async () => ({ blockhash: BLOCKHASH, lastValidBlockHeight: 123 }));
vi.mock('../_lib/actions', async (original) => ({ ...(await original<typeof import('../_lib/actions')>()), devnet: () => ({ getLatestBlockhash }) }));

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json(info) : json(token)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
});

const get = (mint: string) => GET(new Request(`https://playpetto.xyz/api/action?mint=${encodeURIComponent(mint)}`));

describe('GET /api/actions/pet/{mint}', () => {
  it('answers the pet Blink with Action headers, cached like the token', async () => {
    const res = await get(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-action-version')).toBe('2.4');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=30, stale-while-revalidate=60');
    const body = await res.json();
    expect(body.type).toBe('action');
    expect(body.icon).toBe(`https://playpetto.xyz/api/share/${BONK}/card.png`);
    expect(body.links.actions.length).toBeGreaterThanOrEqual(2);
    for (const a of body.links.actions) expect(a.href.startsWith(`https://playpetto.xyz/api/actions/pet/${BONK}?do=`)).toBe(true);
  });

  it('refuses something that is not a mint', async () => {
    const res = await get('not-a-mint');
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/mint/);
  });

  it('keeps the card with its buttons off when CoinGecko has no data', async () => {
    fetchMock.mockImplementation(async () => json({ errors: [] }, 404));
    const res = await get(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.disabled).toBe(true);
    expect(body.error.message).toMatch(/No market data/);
  });

  it('says the pet is napping when CoinGecko is rate limited', async () => {
    fetchMock.mockImplementation(async () => json({}, 429));
    const body = await (await get(BONK)).json();
    expect(body.disabled).toBe(true);
    expect(body.error.message).toMatch(/napping/);
  });
});

describe('OPTIONS /api/actions/pet/{mint}', () => {
  it('answers the CORS preflight', () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-methods')).toContain('POST');
  });
});

const fan = Keypair.generate();
const post = (query: string, body: unknown = { account: fan.publicKey.toBase58() }) =>
  POST(
    new Request(`https://playpetto.xyz/api/action?mint=${BONK}&${query}`, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json' },
    }),
  );

async function transactionOf(res: Response) {
  expect(res.status).toBe(200);
  expect(res.headers.get('x-action-version')).toBe('2.4');
  const body = await res.json();
  expect(body.type).toBe('transaction');
  return { body, tx: decodeFromAction(body.transaction) };
}

describe('POST /api/actions/pet/{mint}', () => {
  it('builds a cheer for the fan to sign, on a fresh devnet blockhash', async () => {
    const { body, tx } = await transactionOf(await post('do=cheer'));
    expect(tx.feePayer?.equals(fan.publicKey)).toBe(true);
    expect(tx.recentBlockhash).toBe(BLOCKHASH);
    const transfer = SystemInstruction.decodeTransfer(tx.instructions[0]);
    expect(transfer.toPubkey.toBase58()).toBe(DEFAULT_TIP_JAR);
    expect(transfer.lamports).toBe(0n);
    expect(tx.instructions[1].data.toString('utf8')).toBe(`petto:1:cheer:${BONK}`);
    expect(body.message).toMatch(/Cheering/);
    expect(body.links.next.type).toBe('inline');
    expect(body.links.next.action).toMatchObject({ type: 'completed', label: 'Done' });
  });

  it('builds a tip of the chosen amount to the jar', async () => {
    const { tx } = await transactionOf(await post('do=tip&amount=0.05'));
    expect(SystemInstruction.decodeTransfer(tx.instructions[0]).lamports).toBe(50_000_000n);
    expect(tx.instructions[1].data.toString('utf8')).toBe(`petto:1:tip:${BONK}`);
  });

  it('thanks the fan for the amount they tipped once it lands', async () => {
    const { body } = await transactionOf(await post('do=tip&amount=0.1'));
    expect(body.links.next.action.description).toContain('0.1 SOL');
  });

  it('builds a collect that mints the pet NFT to the fan, pointing at live metadata', async () => {
    const { body, tx } = await transactionOf(await post('do=collect'));
    const [create, transfer, memo] = tx.instructions;
    expect(create.programId.equals(MPL_CORE_PROGRAM_ID)).toBe(true);
    expect(create.data.toString('utf8')).toContain(`https://playpetto.xyz/api/pet/${BONK}`);
    expect(create.keys[4].pubkey.equals(fan.publicKey)).toBe(true);
    expect(SystemInstruction.decodeTransfer(transfer).lamports).toBe(0n);
    expect(memo.data.toString('utf8')).toBe(`petto:1:collect:${BONK}`);
    // The asset has signed; only the fan is left.
    expect(tx.signatures.filter((s) => !s.signature).map((s) => s.publicKey.toBase58())).toEqual([fan.publicKey.toBase58()]);
    expect(body.message).toContain(create.keys[0].pubkey.toBase58());
  });

  it('points NFTs minted from a dev server at production', async () => {
    const res = await POST(
      new Request(`http://localhost:5173/api/action?mint=${BONK}&do=collect`, { method: 'POST', body: JSON.stringify({ account: fan.publicKey.toBase58() }) }),
    );
    const { tx } = await transactionOf(res);
    expect(tx.instructions[0].data.toString('utf8')).toContain(`https://playpetto.xyz/api/pet/${BONK}`);
  });

  it('sends tips to PETTO_TIP_JAR when it is set', async () => {
    const jar = Keypair.generate().publicKey.toBase58();
    vi.stubEnv('PETTO_TIP_JAR', jar);
    const { tx } = await transactionOf(await post('do=tip&amount=0.01'));
    expect(SystemInstruction.decodeTransfer(tx.instructions[0]).toPubkey.toBase58()).toBe(jar);
  });

  it('explains a bad tip amount', async () => {
    for (const amount of ['', 'lots', '0', '99']) {
      const res = await post(`do=tip&amount=${amount}`);
      expect(res.status).toBe(400);
      expect((await res.json()).message).toMatch(/SOL/);
    }
  });

  it('refuses a missing wallet and an unknown button', async () => {
    expect((await post('do=cheer', {})).status).toBe(400);
    const res = await post('do=rug');
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/cheer, tip or collect/);
  });

  it('turns away tips for a ghost, but still takes a flower', async () => {
    const ghost = structuredClone(token);
    ghost.data.attributes.total_reserve_in_usd = '100';
    fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json(info) : json(ghost)));
    const tip = await post('do=tip&amount=0.01');
    expect(tip.status).toBe(400);
    expect((await tip.json()).message).toMatch(/ghost/);
    await transactionOf(await post('do=cheer'));
  });

  it('says the pet is napping when CoinGecko or devnet is down', async () => {
    fetchMock.mockImplementation(async () => json({}, 429));
    const res = await post('do=cheer');
    expect(res.status).toBe(503);
    expect((await res.json()).message).toMatch(/napping/);

    fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json(info) : json(token)));
    getLatestBlockhash.mockRejectedValueOnce(new Error('fetch failed'));
    const down = await post('do=cheer');
    expect(down.status).toBe(503);
    expect((await down.json()).message).toMatch(/devnet/i);
  });
});
