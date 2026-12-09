import { describe, expect, it } from 'vitest';
import { ORIGIN } from './config';
import { handle, isMessage } from './messages';
import { PetClient } from './pet/client';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('messages', () => {
  it('accepts only well-formed messages', () => {
    expect(isMessage({ type: 'pet', mint: BONK })).toBe(true);
    expect(isMessage({ type: 'pool', pool: BONK })).toBe(true);
    expect(isMessage({ type: 'trending' })).toBe(true);
    expect(isMessage({ type: 'pet', mint: 'nope' })).toBe(false);
    expect(isMessage({ type: 'fetch', url: 'https://evil.example' })).toBe(false);
    expect(isMessage(null)).toBe(false);
  });

  it('routes each message to the client and ignores the rest', async () => {
    const calls: string[] = [];
    const client = new PetClient({
      origin: ORIGIN,
      fetch: (async (u: string) => {
        calls.push(u);
        return new Response('{}', { status: 404 });
      }) as typeof fetch,
    });
    expect(await handle(client, { type: 'pet', mint: BONK })).toEqual({ status: 'none' });
    expect(await handle(client, { type: 'pool', pool: BONK })).toBeNull();
    expect(await handle(client, { type: 'trending' })).toEqual([]);
    expect(await handle(client, { type: 'fetch', url: 'https://evil.example' })).toBeNull();
    expect(calls.every((u) => u.startsWith('https://playpetto.xyz/api/'))).toBe(true);
    expect(calls).toHaveLength(3);
  });
});
