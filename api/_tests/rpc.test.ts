import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../rpc';
import { DEFAULT_MAINNET_RPC, isAllowedCall, upstreams } from '../_lib/rpc';

const OWNER = '5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9';
const SPL = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const T22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

/** The body Connection.getParsedTokenAccountsByOwner sends. */
const read = (programId = SPL, owner = OWNER) => ({
  jsonrpc: '2.0',
  id: '3c0b7d4e-1f7c-4b0e-9a55-3f5b0f0f6b1a',
  method: 'getTokenAccountsByOwner',
  params: [owner, { programId }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
});

describe('isAllowedCall', () => {
  it('allows token balance reads for both token programs', () => {
    expect(isAllowedCall(read(SPL))).toBe(true);
    expect(isAllowedCall(read(T22))).toBe(true);
    expect(isAllowedCall({ ...read(), params: [OWNER, { programId: SPL }] })).toBe(true);
  });

  it.each([
    ['another method', { ...read(), method: 'getProgramAccounts' }],
    ['sendTransaction', { ...read(), method: 'sendTransaction', params: ['AAAA'] }],
    ['a batch', [read()]],
    ['another program', read('11111111111111111111111111111111')],
    ['a bad owner', read(SPL, 'not-an-address')],
    ['a mint filter', { ...read(), params: [OWNER, { mint: SPL }, { encoding: 'jsonParsed' }] }],
    ['extra config', { ...read(), params: [OWNER, { programId: SPL }, { encoding: 'jsonParsed', filters: [] }] }],
    ['no jsonrpc', { ...read(), jsonrpc: undefined }],
  ])('blocks %s', (_label, body) => expect(isAllowedCall(body)).toBe(false));
});

describe('upstreams', () => {
  it('defaults to the public mainnet RPC and accepts a list', () => {
    expect(upstreams({})).toEqual([DEFAULT_MAINNET_RPC]);
    expect(upstreams({ SOLANA_RPC: 'https://a.example/?api-key=k, ftp://x, https://b.example' })).toEqual([
      'https://a.example/?api-key=k',
      'https://b.example',
    ]);
  });
});

describe('/api/rpc proxy', () => {
  const fetchMock = vi.fn();

  beforeEach(() => vi.stubGlobal('fetch', fetchMock));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
  });

  const post = (body: unknown) =>
    handler(
      new Request('https://playpetto.xyz/api/rpc', {
        method: 'POST',
        headers: { origin: 'https://playpetto.xyz' },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      }),
    );

  it('forwards a token read to the RPC without the browser Origin', async () => {
    const answer = { jsonrpc: '2.0', result: { context: { slot: 1 }, value: [] }, id: read().id };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(answer), { status: 200 }));
    const res = await post(read());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(answer);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(DEFAULT_MAINNET_RPC);
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
    expect(JSON.parse(String(init.body))).toEqual(read());
  });

  it('tries the next SOLANA_RPC when one refuses or fails', async () => {
    vi.stubEnv('SOLANA_RPC', 'https://a.example,https://b.example,https://c.example');
    fetchMock
      .mockResolvedValueOnce(new Response('{"error":{"code":429}}', { status: 429, headers: { 'retry-after': '2' } }))
      .mockRejectedValueOnce(new Error('ECONNRESET'))
      .mockResolvedValueOnce(new Response('{"result":{}}', { status: 200 }));
    const res = await post(read());
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual(['https://a.example', 'https://b.example', 'https://c.example']);
  });

  it('passes the last refusal through when every RPC refuses', async () => {
    fetchMock.mockResolvedValue(new Response('{"error":{"code":429}}', { status: 429, headers: { 'retry-after': '2' } }));
    const res = await post(read());
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('2');
  });

  it('answers 502 when no RPC can be reached', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    expect((await post(read())).status).toBe(502);
  });

  it('refuses anything else without calling the RPC', async () => {
    expect((await handler(new Request('https://playpetto.xyz/api/rpc'))).status).toBe(405);
    expect((await post('{nope')).status).toBe(400);
    expect((await post({ ...read(), method: 'requestAirdrop' })).status).toBe(403);
    expect((await post('x'.repeat(5000))).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
