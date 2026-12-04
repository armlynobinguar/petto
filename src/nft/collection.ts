import { Connection, PublicKey } from '@solana/web3.js';
import { isSolanaAddress } from './address';
import { decodeAsset, MPL_CORE_PROGRAM_ID } from './core';

/**
 * The Petto collection: Core assets whose URI is a Petto pet metadata
 * endpoint (`https://<site>/api/pet/<token mint>`).
 *
 * A Metaplex Core collection account would need its authority to co-sign
 * every mint, which means a server-held key. Petto mints are signed by the
 * user alone, so membership is defined by the metadata URI instead, and the
 * JSON carries `collection: { name: "Petto" }` for wallets that group by it.
 */
export interface CollectedPet {
  /** Address of the NFT (Core asset). */
  asset: string;
  /** The token mint the pet follows. */
  mint: string;
  name: string;
  uri: string;
}

const PET_URI = /^https?:\/\/[^/]+\/api\/pet\/([1-9A-HJ-NP-Za-km-z]{32,44})\/?$/;

/** The token mint a Petto metadata URI follows, or null if the URI isn't one. */
export function petMintFromUri(uri: string): string | null {
  const m = PET_URI.exec(uri);
  return m && isSolanaAddress(m[1]) ? m[1] : null;
}

/** Bytes of a new asset account with no plugins: key, owner, update authority, name, uri, seq. */
export function assetAccountSize(name: string, uri: string): number {
  const enc = new TextEncoder();
  return 1 + 32 + 33 + 4 + enc.encode(name).length + 4 + enc.encode(uri).length + 1;
}

/** ASSET_V1_KEY (1) as base58, for the memcmp filter on the account's first byte. */
const KEY_ASSET_V1 = '2';

/**
 * Petto pets owned by a wallet on the given cluster. One getProgramAccounts
 * call filtered on the Core asset key and owner, then kept if the URI is a
 * Petto pet's.
 */
export async function getCollectedPets(connection: Connection, owner: PublicKey): Promise<CollectedPet[]> {
  const accounts = await connection.getProgramAccounts(MPL_CORE_PROGRAM_ID, {
    filters: [{ memcmp: { offset: 0, bytes: KEY_ASSET_V1 } }, { memcmp: { offset: 1, bytes: owner.toBase58() } }],
  });
  const out: CollectedPet[] = [];
  for (const { pubkey, account } of accounts) {
    const a = decodeAsset(account.data);
    const mint = a && petMintFromUri(a.uri);
    if (a && mint) out.push({ asset: pubkey.toBase58(), mint, name: a.name, uri: a.uri });
  }
  return out.sort((x, y) => x.name.localeCompare(y.name));
}
