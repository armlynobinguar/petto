import { Connection, PublicKey } from '@solana/web3.js';

export const RPC_URL = import.meta.env.VITE_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';

const TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const TOKEN_2022_PROGRAM = new PublicKey('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

interface ParsedTokenInfo {
  mint: string;
  tokenAmount: { uiAmount: number | null; decimals: number };
}

/**
 * Mints of every fungible token the wallet holds (balance > 0).
 * NFTs (decimals 0, amount 1) are skipped — they don't have markets.
 */
export async function getWalletMints(connection: Connection, owner: PublicKey): Promise<string[]> {
  const results = await Promise.all(
    [TOKEN_PROGRAM, TOKEN_2022_PROGRAM].map((programId) =>
      connection.getParsedTokenAccountsByOwner(owner, { programId }).catch(() => ({ value: [] })),
    ),
  );
  const mints = new Set<string>();
  for (const r of results) {
    for (const acc of r.value) {
      const info = (acc.account.data as { parsed?: { info?: ParsedTokenInfo } }).parsed?.info;
      if (!info) continue;
      const amount = info.tokenAmount.uiAmount ?? 0;
      if (amount <= 0) continue;
      if (info.tokenAmount.decimals === 0 && amount === 1) continue;
      mints.add(info.mint);
    }
  }
  return [...mints];
}
