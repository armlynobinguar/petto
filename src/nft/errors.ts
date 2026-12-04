/** Why a mint failed, in terms the Collect card can explain. */
export type MintErrorKind = 'no-wallet' | 'rejected' | 'insufficient-sol' | 'network' | 'unknown';

export class MintError extends Error {
  constructor(
    public kind: MintErrorKind,
    message: string,
    /** For insufficient-sol: lamports the mint needs in total. */
    public needLamports?: number,
  ) {
    super(message);
    this.name = 'MintError';
  }
}

const REJECTED = /user rejected|rejected the request|user denied|denied transaction|cancell?ed|declined/i;
const INSUFFICIENT = /insufficient (funds|lamports)|debit an account but found no record of a prior credit|custom program error: 0x1\b/i;
const NETWORK = /failed to fetch|network|timed? ?out|timeout|\b(429|502|503|504)\b|too many requests|blockhash not found|block height exceeded|expired/i;

/**
 * Sorts any error from the wallet adapter, the RPC or the Core program into
 * a MintErrorKind. Wallets word rejections differently, so the patterns are
 * deliberately loose; anything unrecognised is "unknown".
 */
export function classifyMintError(e: unknown): MintErrorKind {
  if (e instanceof MintError) return e.kind;
  const err = e as { name?: string; message?: string; code?: number; error?: { code?: number; message?: string }; logs?: string[] } | null;
  if (!err) return 'unknown';
  // EIP-1193-style code some wallets use for "user rejected".
  if (err.code === 4001 || err.error?.code === 4001) return 'rejected';
  const text = [err.name, err.message, err.error?.message, ...(err.logs ?? [])].filter(Boolean).join(' ');
  if (err.name === 'WalletNotConnectedError') return 'no-wallet';
  if (REJECTED.test(text)) return 'rejected';
  if (INSUFFICIENT.test(text)) return 'insufficient-sol';
  if (NETWORK.test(text)) return 'network';
  return 'unknown';
}

export const lamportsToSol = (lamports: number) => lamports / 1e9;
