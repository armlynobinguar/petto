import { Connection } from '@solana/web3.js';

/**
 * Pet NFTs live on Solana devnet for now: free to try, nothing of value at
 * stake. Everything cluster-specific is here so a mainnet switch is one file.
 */
export const CLUSTER = 'devnet';

/** Override with VITE_SOLANA_DEVNET_RPC for a private devnet RPC. */
export const DEVNET_RPC = import.meta.env.VITE_SOLANA_DEVNET_RPC || 'https://api.devnet.solana.com';

/** The devnet RPC airdrop is closed, so point people at the web faucet. */
export const FAUCET_URL = 'https://faucet.solana.com';

export const explorerAddress = (address: string) => `https://explorer.solana.com/address/${address}?cluster=${CLUSTER}`;
export const explorerTx = (signature: string) => `https://explorer.solana.com/tx/${signature}?cluster=${CLUSTER}`;

/** Site that serves `/api/pet/*` and goes into each NFT's URI. */
export const PRODUCTION_ORIGIN = 'https://playpetto.xyz';

/**
 * Origin written into a new NFT's metadata URI. Deployments (production and
 * previews) use themselves; local dev uses production, since wallets and
 * explorers can't reach localhost. VITE_METADATA_ORIGIN overrides both.
 */
export function metadataOrigin(location: { origin: string; hostname: string } = window.location): string {
  const override = import.meta.env.VITE_METADATA_ORIGIN;
  if (override) return override.replace(/\/+$/, '');
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '[::1]';
  return local ? PRODUCTION_ORIGIN : location.origin;
}

/** Network fee for a two-signature transaction (5,000 lamports per signature). */
export const MINT_FEE_LAMPORTS = 10_000;

let connection: Connection | undefined;

/** One shared devnet connection, separate from the app's mainnet one that reads token balances. */
export function devnetConnection(): Connection {
  return (connection ??= new Connection(DEVNET_RPC, 'confirmed'));
}
