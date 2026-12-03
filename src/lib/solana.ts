import { Connection, PublicKey } from '@solana/web3.js';

/**
 * Primary RPC plus fallbacks. Public endpoints rate-limit or reject browser
 * traffic now and then, so wallet reads retry down the list.
 * Override with VITE_SOLANA_RPC and VITE_SOLANA_RPC_FALLBACKS (comma-separated).
 */
export const RPC_URL = import.meta.env.VITE_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
export const RPC_FALLBACKS = (import.meta.env.VITE_SOLANA_RPC_FALLBACKS || 'https://solana-rpc.publicnode.com')
  .split(',')
  .map((u) => u.trim())
  .filter((u) => u && u !== RPC_URL);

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
export async function getWalletMints(connection: Connection, owner: PublicKey): Promise<string[]> {
  let lastError: unknown;
  for (const conn of [connection, ...RPC_FALLBACKS.map((url) => new Connection(url, 'confirmed'))]) {
    try {
      return await readMints(conn, owner);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Solana RPC endpoints failed');
}
