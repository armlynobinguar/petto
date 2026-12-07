import { Buffer } from 'buffer';
import { PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js';

/**
 * Just enough of Metaplex Core to mint and read pet NFTs, on top of the
 * @solana/web3.js the app already ships.
 *
 * The official client (@metaplex-foundation/mpl-core) needs the Umi
 * framework and a second copy of the Solana stack in the bundle. Petto only
 * needs one instruction (CreateV1) and one account layout (AssetV1), so they
 * are encoded here and pinned by tests against the program's Borsh layout.
 */
export const MPL_CORE_PROGRAM_ID = new PublicKey('CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d');

/** Instruction index of CreateV1 in the Core program. */
const CREATE_V1 = 0;
/** DataState::AccountState: the asset lives in its own account. */
const ACCOUNT_STATE = 0;

const utf8 = new TextEncoder();

function u32le(n: number): number[] {
  return [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
}

/** Borsh string: u32 little-endian byte length, then UTF-8 bytes. */
function borshString(s: string): number[] {
  const bytes = utf8.encode(s);
  return [...u32le(bytes.length), ...bytes];
}

/** CreateV1 args: { data_state, name, uri, plugins: Option<Vec<_>> = None }. */
export function encodeCreateV1(name: string, uri: string): Uint8Array {
  return Uint8Array.from([CREATE_V1, ACCOUNT_STATE, ...borshString(name), ...borshString(uri), 0]);
}

export interface CreateAssetArgs {
  /** New keypair's address for the asset; it must sign the transaction. */
  asset: PublicKey;
  /** Pays rent and becomes owner and update authority. */
  payer: PublicKey;
  name: string;
  uri: string;
}

/**
 * Creates a Core asset owned by the payer. Optional accounts we don't use
 * (collection, authority, update authority, log wrapper) are passed as the
 * program id, which is how Core marks an account as absent.
 */
export function createAssetInstruction({ asset, payer, name, uri }: CreateAssetArgs): TransactionInstruction {
  const none = { pubkey: MPL_CORE_PROGRAM_ID, isSigner: false, isWritable: false };
  return new TransactionInstruction({
    programId: MPL_CORE_PROGRAM_ID,
    keys: [
      { pubkey: asset, isSigner: true, isWritable: true },
      none, // collection
      none, // authority (defaults to payer)
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: payer, isSigner: false, isWritable: false }, // owner
      none, // update authority (defaults to authority)
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      none, // log wrapper
    ],
    data: Buffer.from(encodeCreateV1(name, uri)),
  });
}

/** Key::AssetV1, the first byte of every Core asset account. */
export const ASSET_V1_KEY = 1;

export interface CoreAsset {
  owner: string;
  /** Update authority address, or null when the asset has none. Collection-managed assets report the collection. */
  updateAuthority: string | null;
  name: string;
  uri: string;
}

const b58 = (bytes: Uint8Array) => new PublicKey(bytes).toBase58();

/**
 * Reads the fixed head of an AssetV1 account: key, owner, update authority,
 * name and uri. Plugins after it are ignored. Returns null for anything
 * that isn't a well-formed asset.
 */
export function decodeAsset(data: Uint8Array): CoreAsset | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let at = 0;
  const take = (n: number) => {
    if (at + n > data.length) throw new RangeError('truncated');
    const out = data.subarray(at, at + n);
    at += n;
    return out;
  };
  const str = () => {
    const lenAt = at;
    take(4);
    const len = view.getUint32(lenAt, true);
    return new TextDecoder('utf-8', { fatal: true }).decode(take(len));
  };
  try {
    if (take(1)[0] !== ASSET_V1_KEY) return null;
    const owner = b58(take(32));
    // UpdateAuthority: 0 = None, 1 = Address(Pubkey), 2 = Collection(Pubkey).
    const tag = take(1)[0];
    if (tag > 2) return null;
    const updateAuthority = tag === 0 ? null : b58(take(32));
    return { owner, updateAuthority, name: str(), uri: str() };
  } catch {
    return null;
  }
}
