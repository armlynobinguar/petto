import { Connection, PublicKey } from '@solana/web3.js';

/**
 * Petto's own RPC proxy (api/rpc.ts). Public mainnet RPCs refuse token reads
 * from browsers (api.mainnet-beta answers 403 to any request with an Origin,
 * publicnode blocks getTokenAccountsByOwner), so by default the browser asks
 * the site, which asks the RPC from the server.
 */
export function proxyRpcUrl(origin: string = typeof window === 'undefined' ? 'http://localhost' : window.location.origin): string {
  return `${origin.replace(/\/+$/, '')}/api/rpc`;
}

/** Splits a comma-separated list of RPC URLs. */
export function parseRpcList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
}

/**
 * Primary RPC plus fallbacks, tried in order for wallet reads. The primary is
 * VITE_SOLANA_RPC (one that allows browser calls) or the proxy; the proxy is
 * always the last resort.
 */
export function rpcEndpoints(
  env: { VITE_SOLANA_RPC?: string; VITE_SOLANA_RPC_FALLBACKS?: string },
  proxy = proxyRpcUrl(),
): { primary: string; fallbacks: string[] } {
  const primary = env.VITE_SOLANA_RPC?.trim() || proxy;
  const fallbacks = [...new Set([...parseRpcList(env.VITE_SOLANA_RPC_FALLBACKS), proxy])].filter((u) => u !== primary);
  return { primary, fallbacks };
}

const ENDPOINTS = rpcEndpoints(import.meta.env);
export const RPC_URL = ENDPOINTS.primary;
export const RPC_FALLBACKS = ENDPOINTS.fallbacks;

const TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const TOKEN_2022_PROGRAM = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

interface ParsedTokenInfo {
  mint: string;
  tokenAmount: { uiAmount: number | null; decimals: number };
}

type ParsedAccounts = Awaited<ReturnType<Connection['getParsedTokenAccountsByOwner']>>;

async function readMints(connection: Connection, owner: PublicKey): Promise<string[]> {
  // Classic SPL tokens must load; Token-2022 is a bonus and may be unsupported by some RPCs.
  const [classic, t22] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM }),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM }).catch((): ParsedAccounts | null => null),
  ]);
  const mints = new Set<string>();
  for (const r of [classic, t22]) {
    for (const acc of r?.value ?? []) {
      const info = (acc.account.data as { parsed?: { info?: ParsedTokenInfo } }).parsed?.info;
      if (!info) continue;
      const amount = info.tokenAmount.uiAmount ?? 0;
      if (amount <= 0) continue;
      // NFTs (decimals 0, amount 1) don't have markets.
      if (info.tokenAmount.decimals === 0 && amount === 1) continue;
      mints.add(info.mint);
    }
  }
  return [...mints];
}

/** Mints of every fungible token the wallet holds, trying fallback RPCs if the primary fails. */
export async function getWalletMints(
  connection: Connection,
  owner: PublicKey,
  fallbacks: string[] = RPC_FALLBACKS,
  connect: (url: string) => Connection = (url) => new Connection(url, 'confirmed'),
): Promise<string[]> {
  let lastError: unknown;
  for (const conn of [connection, ...fallbacks.map(connect)]) {
    try {
      return await readMints(conn, owner);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Solana RPC endpoints failed');
}
