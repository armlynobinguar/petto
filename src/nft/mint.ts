import { Keypair, Transaction, type Connection, type PublicKey } from '@solana/web3.js';
import type { Pet } from '../pet/engine';
import { assetAccountSize } from './collection';
import { createAssetInstruction } from './core';
import { MINT_FEE_LAMPORTS } from './devnet';
import { classifyMintError, MintError } from './errors';
import { onchainName, petUrls } from './metadata';

export interface MintWallet {
  publicKey: PublicKey | null;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
}

export interface MintResult {
  asset: string;
  signature: string;
}

/** Name and URI stored on chain for a pet. */
export function mintArgs(pet: Pet, origin: string) {
  return { name: onchainName(pet), uri: petUrls(origin, pet.token.address).metadata };
}

/** Lamports a mint costs: rent for the asset account plus the network fee. */
export async function mintCostLamports(connection: Connection, name: string, uri: string): Promise<number> {
  return (await connection.getMinimumBalanceForRentExemption(assetAccountSize(name, uri))) + MINT_FEE_LAMPORTS;
}

/**
 * Mints a pet as a Metaplex Core asset owned by the connected wallet.
 *
 * The asset's keypair is created in the browser, signs once and is thrown
 * away; the wallet signs as payer and owner. No server key is involved. The
 * URI is the live metadata endpoint, so the NFT follows the token from then on.
 *
 * Throws MintError with a kind the UI can explain.
 */
export async function mintPet(connection: Connection, wallet: MintWallet, pet: Pet, origin: string): Promise<MintResult> {
  const payer = wallet.publicKey;
  if (!payer || !wallet.signTransaction) throw new MintError('no-wallet', 'Connect a wallet that can sign transactions.');
  const { name, uri } = mintArgs(pet, origin);

  try {
    const [need, balance] = await Promise.all([mintCostLamports(connection, name, uri), connection.getBalance(payer)]);
    if (balance < need) throw new MintError('insufficient-sol', 'Not enough devnet SOL to mint.', need);

    const asset = Keypair.generate();
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: payer, blockhash, lastValidBlockHeight }).add(createAssetInstruction({ asset: asset.publicKey, payer, name, uri }));
    tx.partialSign(asset);

    const signed = await wallet.signTransaction(tx);
    const signature = await connection.sendRawTransaction(signed.serialize(), { preflightCommitment: 'confirmed' });
    const res = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
    if (res.value.err) throw new Error(`Transaction failed: ${JSON.stringify(res.value.err)}`);
    return { asset: asset.publicKey.toBase58(), signature };
  } catch (e) {
    if (e instanceof MintError) throw e;
    const kind = classifyMintError(e);
    throw new MintError(kind, e instanceof Error ? e.message : String(e));
  }
}
