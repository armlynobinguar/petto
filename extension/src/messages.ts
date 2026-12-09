import { isSolanaAddress } from '../../src/nft/address';
import type { Lookup, PetClient, TrendingToken } from './pet/client';

/**
 * Messages from content scripts and the popup to the service worker, which
 * makes every request. Pages never see these: only Petto's own scripts can
 * send them, and each one is still checked before it is answered.
 */
export type Message = { type: 'pet'; mint: string } | { type: 'pool'; pool: string } | { type: 'trending' };

export interface Answers {
  pet: Lookup;
  pool: string | null;
  trending: TrendingToken[];
}

export function isMessage(m: unknown): m is Message {
  if (!m || typeof m !== 'object') return false;
  const msg = m as Record<string, unknown>;
  switch (msg.type) {
    case 'pet':
      return isSolanaAddress(msg.mint);
    case 'pool':
      return isSolanaAddress(msg.pool);
    case 'trending':
      return true;
    default:
      return false;
  }
}

/** Answers one message with the shared client. Unknown messages get null. */
export async function handle(client: PetClient, m: unknown): Promise<Answers[Message['type']] | null> {
  if (!isMessage(m)) return null;
  switch (m.type) {
    case 'pet':
      return client.pet(m.mint);
    case 'pool':
      return client.poolMint(m.pool);
    case 'trending':
      return client.trending();
  }
}

/** Sends a message to the service worker. Resolves null if the worker can't be reached (e.g. the extension was just updated). */
export async function ask<T extends Message>(m: T): Promise<Answers[T['type']] | null> {
  try {
    return ((await chrome.runtime.sendMessage(m)) ?? null) as Answers[T['type']] | null;
  } catch {
    return null;
  }
}
