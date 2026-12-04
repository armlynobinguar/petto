import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import { describe, expect, it } from 'vitest';
import { ASSET_V1_KEY, createAssetInstruction, decodeAsset, encodeCreateV1, MPL_CORE_PROGRAM_ID } from './core';

const URI = 'https://playpetto.xyz/api/pet/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

/**
 * An AssetV1 account written by the Core program on devnet when the
 * CreateV1 below was simulated (4 Dec 2026): owner and update authority are
 * the payer, name "Ember ($BONK)", uri URI, no plugins.
 */
const DEVNET_ASSET_HEX =
  '018961a695b607913a8297e8bb68bcf2fd4fcafe67484d61d577fa6373cb3042d4018961a695b607913a8297e8bb68bcf2fd4fcafe67484d61d577fa6373cb3042d4' +
  '0d000000456d626572202824424f4e4b294a00000068747470733a2f2f706c6179706574746f2e78797a2f6170692f7065742f44657a58415a387a37506e726e524a' +
  '6a7a337758426f52676978436136786a6e42375961423170504232363300';
const DEVNET_PAYER = 'AFHDcHmasoZo1eRuxGg9CYiDuFk5miRLxDyDjrheY7Rd';

const hex = (s: string) => Uint8Array.from(s.match(/../g)!.map((b) => parseInt(b, 16)));

describe('encodeCreateV1', () => {
  it('lays out CreateV1 args as Borsh', () => {
    const data = encodeCreateV1('Ab', 'u');
    // discriminator 0, AccountState 0, "Ab", "u", plugins None
    expect([...data]).toEqual([0, 0, 2, 0, 0, 0, 0x41, 0x62, 1, 0, 0, 0, 0x75, 0]);
  });

  it('counts string lengths in UTF-8 bytes', () => {
    const data = encodeCreateV1('é', '');
    expect([...data.slice(2, 6)]).toEqual([2, 0, 0, 0]);
  });
});

describe('createAssetInstruction', () => {
  const asset = Keypair.generate().publicKey;
  const payer = Keypair.generate().publicKey;
  const ix = createAssetInstruction({ asset, payer, name: 'Ember ($BONK)', uri: URI });

  it('targets Metaplex Core', () => {
    expect(ix.programId.toBase58()).toBe('CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d');
  });

  it('passes the accounts in Core order, with the program id for absent ones', () => {
    const none = MPL_CORE_PROGRAM_ID.toBase58();
    expect(ix.keys.map((k) => [k.pubkey.toBase58(), k.isSigner, k.isWritable])).toEqual([
      [asset.toBase58(), true, true],
      [none, false, false],
      [none, false, false],
      [payer.toBase58(), true, true],
      [payer.toBase58(), false, false],
      [none, false, false],
      [SystemProgram.programId.toBase58(), false, false],
      [none, false, false],
    ]);
  });

  it('carries the name and live metadata URI', () => {
    expect(Buffer.from(ix.data).includes(Buffer.from(URI))).toBe(true);
    expect([...ix.data.subarray(0, 2)]).toEqual([0, 0]);
  });
});

describe('decodeAsset', () => {
  it('reads an asset the Core program wrote on devnet', () => {
    expect(decodeAsset(hex(DEVNET_ASSET_HEX))).toEqual({
      owner: DEVNET_PAYER,
      updateAuthority: DEVNET_PAYER,
      name: 'Ember ($BONK)',
      uri: URI,
    });
  });

  it('reads assets with no update authority', () => {
    const owner = new PublicKey(DEVNET_PAYER).toBytes();
    const name = new TextEncoder().encode('x');
    const data = Uint8Array.from([ASSET_V1_KEY, ...owner, 0, name.length, 0, 0, 0, ...name, 0, 0, 0, 0]);
    expect(decodeAsset(data)).toEqual({ owner: DEVNET_PAYER, updateAuthority: null, name: 'x', uri: '' });
  });

  it('ignores accounts that are not assets', () => {
    const bytes = hex(DEVNET_ASSET_HEX);
    bytes[0] = 5; // CollectionV1
    expect(decodeAsset(bytes)).toBeNull();
  });

  it('returns null for truncated or garbled data', () => {
    const bytes = hex(DEVNET_ASSET_HEX);
    expect(decodeAsset(bytes.slice(0, 80))).toBeNull();
    expect(decodeAsset(new Uint8Array())).toBeNull();
    const badTag = bytes.slice();
    badTag[33] = 9;
    expect(decodeAsset(badTag)).toBeNull();
  });

  it('round-trips what encodeCreateV1 writes', () => {
    const args = encodeCreateV1('Mochi ($WIF)', URI);
    // Asset = key + owner + Address(update authority) + the same name/uri Borsh strings.
    const owner = new PublicKey(DEVNET_PAYER).toBytes();
    const strings = args.slice(2, -1);
    const data = Uint8Array.from([ASSET_V1_KEY, ...owner, 1, ...owner, ...strings, 0]);
    expect(decodeAsset(data)).toMatchObject({ name: 'Mochi ($WIF)', uri: URI });
  });
});
