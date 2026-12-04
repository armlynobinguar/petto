import { Keypair, PublicKey, type Connection } from '@solana/web3.js';
import { describe, expect, it, vi } from 'vitest';
import { assetAccountSize, getCollectedPets, petMintFromUri } from './collection';
import { ASSET_V1_KEY, encodeCreateV1, MPL_CORE_PROGRAM_ID } from './core';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

describe('petMintFromUri', () => {
  it.each([
    [`https://playpetto.xyz/api/pet/${BONK}`, BONK],
    [`https://petto-git-feat.vercel.app/api/pet/${WIF}/`, WIF],
    [`http://localhost:5173/api/pet/${BONK}`, BONK],
  ])('reads the token mint from %s', (uri, mint) => expect(petMintFromUri(uri)).toBe(mint));

  it.each([
    'https://arweave.net/abc',
    `https://playpetto.xyz/api/pet/${BONK}/image.svg`,
    `https://playpetto.xyz/api/cg/${BONK}`,
    `https://playpetto.xyz/api/pet/${BONK}?x=1`,
    'https://playpetto.xyz/api/pet/0000000000000000000000000000000000',
    `ipfs://api/pet/${BONK}`,
  ])('ignores %s', (uri) => expect(petMintFromUri(uri)).toBeNull());
});

describe('assetAccountSize', () => {
  it('matches the account the Core program wrote on devnet (162 bytes)', () => {
    expect(assetAccountSize('Ember ($BONK)', `https://playpetto.xyz/api/pet/${BONK}`)).toBe(162);
  });
});

function assetData(owner: PublicKey, name: string, uri: string): Buffer {
  const strings = encodeCreateV1(name, uri).slice(2, -1);
  return Buffer.from([ASSET_V1_KEY, ...owner.toBytes(), 1, ...owner.toBytes(), ...strings, 0]);
}

describe('getCollectedPets', () => {
  const owner = Keypair.generate().publicKey;
  const account = (name: string, uri: string) => ({
    pubkey: Keypair.generate().publicKey,
    account: { data: assetData(owner, name, uri), executable: false, lamports: 1, owner: MPL_CORE_PROGRAM_ID },
  });

  it("asks for the wallet's Core assets and keeps only Petto pets", async () => {
    const getProgramAccounts = vi
      .fn()
      .mockResolvedValue([
        account('Pudding ($WIF)', `https://playpetto.xyz/api/pet/${WIF}`),
        account('Some other NFT', 'https://arweave.net/xyz'),
        account('Ember ($BONK)', `https://playpetto.xyz/api/pet/${BONK}`),
      ]);
    const pets = await getCollectedPets({ getProgramAccounts } as unknown as Connection, owner);

    expect(pets.map((p) => [p.name, p.mint])).toEqual([
      ['Ember ($BONK)', BONK],
      ['Pudding ($WIF)', WIF],
    ]);
    const [program, config] = getProgramAccounts.mock.calls[0];
    expect(program.toBase58()).toBe(MPL_CORE_PROGRAM_ID.toBase58());
    expect(config.filters).toEqual([{ memcmp: { offset: 0, bytes: '2' } }, { memcmp: { offset: 1, bytes: owner.toBase58() } }]);
  });

  it('skips accounts that fail to decode', async () => {
    const getProgramAccounts = vi.fn().mockResolvedValue([{ ...account('x', ''), account: { data: Buffer.from([1, 2, 3]) } }]);
    expect(await getCollectedPets({ getProgramAccounts } as unknown as Connection, owner)).toEqual([]);
  });
});
