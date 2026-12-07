import { describe, expect, it } from 'vitest';
import { Connection, PublicKey } from '@solana/web3.js';
import { getWalletMints, parseRpcList, proxyRpcUrl, rpcEndpoints } from './solana';

const OWNER = new PublicKey('5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9');
const SPL = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const T22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const PROXY = 'https://playpetto.xyz/api/rpc';

/** A parsed token account as api.mainnet-beta returns it (recorded, trimmed). */
function account(program: string, mint: string, uiAmount: number, decimals: number) {
  return {
    pubkey: '1GBCYei68HwbDnVGTSLkYoRfzsEyA8AaRaPQ3uQ6NKv',
    account: {
      lamports: 2039280,
      data: {
        program: program === SPL ? 'spl-token' : 'spl-token-2022',
        parsed: {
          info: {
            isNative: false,
            mint,
            owner: OWNER.toBase58(),
            state: 'initialized',
            tokenAmount: { amount: String(uiAmount * 10 ** decimals), decimals, uiAmount, uiAmountString: String(uiAmount) },
          },
          type: 'account',
        },
        space: 165,
      },
      owner: program,
      executable: false,
      rentEpoch: 0,
      space: 165,
    },
  };
}

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const PUMP = 'ApTTcoYTEVxfZxc8TiYCyJ36f7ShSdyL6pooL6Xrpump';
const NFT = 'FhMxWnZts95ViF8hgzwvomydAiLP9qfgZHyGRnvkNia5';
const EMPTY = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

const HOLDINGS: Record<string, unknown[]> = {
  [SPL]: [account(SPL, BONK, 1000, 5), account(SPL, NFT, 1, 0), account(SPL, EMPTY, 0, 6)],
  [T22]: [account(T22, PUMP, 77777, 6)],
};

/** Refusals recorded from the public RPCs when called with Origin: https://playpetto.xyz. */
const REFUSALS = {
  mainnetBeta: { status: 403, statusText: 'Forbidden', body: (id: unknown) => ({ jsonrpc: '2.0', error: { code: 403, message: 'Access forbidden' }, id }) },
  publicnode: { status: 403, statusText: 'Forbidden', body: (id: unknown) => ({ jsonrpc: '2.0', error: { code: -32602, message: 'Request blocked' }, id }) },
};

type Rpc = 'ok' | keyof typeof REFUSALS | 't22-unsupported';

/** A Connection whose HTTP layer is a fake RPC, so web3.js's own error handling runs. */
function fakeConnection(url: string, behaviour: Rpc, calls: string[]): Connection {
  const fetch = async (_input: unknown, init?: { body?: unknown }) => {
    const req = JSON.parse(String(init?.body)) as { id: unknown; method: string; params: [string, { programId: string }] };
    calls.push(`${url} ${req.params[1].programId === SPL ? 'spl' : 't22'}`);
    if (behaviour === 'mainnetBeta' || behaviour === 'publicnode') {
      const r = REFUSALS[behaviour];
      return new Response(JSON.stringify(r.body(req.id)), { status: r.status, statusText: r.statusText });
    }
    if (behaviour === 't22-unsupported' && req.params[1].programId === T22) {
      return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32602, message: 'Invalid param' }, id: req.id }));
    }
    return new Response(JSON.stringify({ jsonrpc: '2.0', result: { context: { slot: 1 }, value: HOLDINGS[req.params[1].programId] }, id: req.id }));
  };
  return new Connection(url, { commitment: 'confirmed', fetch: fetch as unknown as typeof globalThis.fetch, disableRetryOnRateLimit: true });
}

describe('rpcEndpoints', () => {
  it('uses the site proxy when nothing is configured', () => {
    expect(rpcEndpoints({}, PROXY)).toEqual({ primary: PROXY, fallbacks: [] });
    expect(rpcEndpoints({ VITE_SOLANA_RPC: ' ', VITE_SOLANA_RPC_FALLBACKS: '' }, PROXY)).toEqual({ primary: PROXY, fallbacks: [] });
  });

  it('keeps the proxy as the last resort behind configured RPCs', () => {
    expect(
      rpcEndpoints(
        {
          VITE_SOLANA_RPC: 'https://api.mainnet-beta.solana.com',
          VITE_SOLANA_RPC_FALLBACKS: 'https://solana-rpc.publicnode.com, https://api.mainnet-beta.solana.com',
        },
        PROXY,
      ),
    ).toEqual({ primary: 'https://api.mainnet-beta.solana.com', fallbacks: ['https://solana-rpc.publicnode.com', PROXY] });
  });

  it('builds the proxy URL from the page origin', () => {
    expect(proxyRpcUrl('https://playpetto.xyz/')).toBe(PROXY);
    expect(parseRpcList(' a , ,b ')).toEqual(['a', 'b']);
  });
});

describe('getWalletMints', () => {
  it('reads SPL Token and Token-2022 balances, skipping NFTs and empty accounts', async () => {
    const calls: string[] = [];
    const mints = await getWalletMints(fakeConnection(PROXY, 'ok', calls), OWNER, []);
    expect(mints.sort()).toEqual([PUMP, BONK].sort());
    expect(calls.sort()).toEqual([`${PROXY} spl`, `${PROXY} t22`]);
  });

  it('falls through 403s from the public RPCs to the proxy', async () => {
    const calls: string[] = [];
    const connect = (url: string) => fakeConnection(url, url === PROXY ? 'ok' : 'publicnode', calls);
    const mints = await getWalletMints(
      fakeConnection('https://api.mainnet-beta.solana.com', 'mainnetBeta', calls),
      OWNER,
      ['https://solana-rpc.publicnode.com', PROXY],
      connect,
    );
    expect(mints.sort()).toEqual([PUMP, BONK].sort());
    expect(calls.filter((c) => c.endsWith('spl'))).toEqual([
      'https://api.mainnet-beta.solana.com spl',
      'https://solana-rpc.publicnode.com spl',
      `${PROXY} spl`,
    ]);
  });

  it('still loads classic tokens when an RPC rejects Token-2022', async () => {
    expect(await getWalletMints(fakeConnection(PROXY, 't22-unsupported', []), OWNER, [])).toEqual([BONK]);
  });

  it('reports the last refusal when every RPC fails, as production did before the proxy', async () => {
    const connect = (url: string) => fakeConnection(url, 'publicnode', []);
    await expect(
      getWalletMints(fakeConnection('https://api.mainnet-beta.solana.com', 'mainnetBeta', []), OWNER, ['https://solana-rpc.publicnode.com'], connect),
    ).rejects.toThrow(/403 Forbidden.*Request blocked/);
  });
});
