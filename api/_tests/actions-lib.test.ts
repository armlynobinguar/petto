import { Keypair } from '@solana/web3.js';
import { describe, expect, it } from 'vitest';
import { ACTION_HEADERS, ActionFailure, actionError, actionJson, preflight, readAccount } from '../_lib/actions';

const post = (body: string) =>
  new Request('https://playpetto.xyz/api/actions/pet/x', { method: 'POST', body, headers: { 'content-type': 'application/json' } });

describe('action responses', () => {
  it('carry the spec headers and open CORS', async () => {
    const res = actionJson({ ok: true });
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('x-action-version')).toBe('2.4');
    expect(res.headers.get('x-blockchain-ids')).toBe('solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: true });
  });

  it('answer preflights with no body', () => {
    const res = preflight();
    expect(res.status).toBe(204);
    for (const [k, v] of Object.entries(ACTION_HEADERS)) expect(res.headers.get(k)).toBe(v);
  });

  it('turn failures into { message } with their status, and hide unexpected errors', async () => {
    const known = actionError(new ActionFailure(422, 'The smallest tip is 0.001 SOL.'));
    expect(known.status).toBe(422);
    expect(await known.json()).toEqual({ message: 'The smallest tip is 0.001 SOL.' });

    const unknown = actionError(new Error('ECONNRESET at 10.0.0.1'));
    expect(unknown.status).toBe(500);
    expect((await unknown.json()).message).not.toContain('10.0.0.1');
  });
});

describe('readAccount', () => {
  it('reads the fan wallet', async () => {
    const fan = Keypair.generate().publicKey;
    expect((await readAccount(post(JSON.stringify({ account: fan.toBase58() })))).equals(fan)).toBe(true);
  });

  it('refuses bad JSON and bad addresses', async () => {
    for (const body of ['nope', '{}', '{"account":"abc"}', '{"account":42}', 'null']) {
      await expect(readAccount(post(body))).rejects.toMatchObject({ status: 400 });
    }
  });
});
