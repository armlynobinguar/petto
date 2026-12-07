import { isSolanaAddress } from '../../src/nft/address';

/**
 * Server side of the wallet read. Public mainnet RPCs refuse this call from
 * browsers: api.mainnet-beta.solana.com answers 403 to any request that
 * carries an Origin header, and publicnode blocks getTokenAccountsByOwner
 * outright. Sent from the server, without an Origin, the public endpoint
 * answers. Only the one read the zoo needs is forwarded, so this is not an
 * open relay.
 */
export const DEFAULT_MAINNET_RPC = 'https://api.mainnet-beta.solana.com';

export const TOKEN_PROGRAMS = new Set(['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb']);

const CONFIG_KEYS = new Set(['encoding', 'commitment', 'minContextSlot']);

/** Largest request body accepted; a real wallet read is about 250 bytes. */
export const MAX_BODY = 2048;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * True for a single JSON-RPC `getTokenAccountsByOwner` call on a wallet,
 * filtered by the SPL Token or Token-2022 program, as
 * `Connection.getParsedTokenAccountsByOwner` sends it.
 */
export function isAllowedCall(body: unknown): boolean {
  if (!isRecord(body) || body.jsonrpc !== '2.0' || body.method !== 'getTokenAccountsByOwner') return false;
  const params = body.params;
  if (!Array.isArray(params) || params.length < 2 || params.length > 3) return false;
  const [owner, filter, config] = params as unknown[];
  if (typeof owner !== 'string' || !isSolanaAddress(owner)) return false;
  if (!isRecord(filter) || Object.keys(filter).join() !== 'programId' || typeof filter.programId !== 'string') return false;
  if (!TOKEN_PROGRAMS.has(filter.programId)) return false;
  if (config === undefined) return true;
  return isRecord(config) && Object.keys(config).every((k) => CONFIG_KEYS.has(k));
}

/** Upstream RPCs in order: SOLANA_RPC (comma-separated) or the public mainnet endpoint. */
export function upstreams(env: Record<string, string | undefined>): string[] {
  const list = (env.SOLANA_RPC ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//.test(u));
  return list.length ? list : [DEFAULT_MAINNET_RPC];
}

/** Sends the call to each upstream in turn and returns the first answer that isn't an HTTP error. */
export async function forward(body: string, urls: string[]): Promise<Response> {
  let last: Response | undefined;
  for (const url of urls) {
    try {
      // No Origin header: the public endpoint only refuses browser-originated calls.
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
      if (res.ok) return res;
      last = res;
    } catch {
      // Network failure: try the next upstream.
    }
  }
  return last ?? new Response(JSON.stringify({ error: 'Solana RPC unreachable' }), { status: 502, headers: { 'content-type': 'application/json' } });
}
