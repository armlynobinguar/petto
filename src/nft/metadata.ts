import { fmtPct, fmtUsd, type Pet } from '../pet/engine';
import { ACCESSORIES, MOOD_LABEL, SPECIES } from '../pet/species';
import { isSolanaAddress } from './address';

/**
 * Metaplex-standard JSON metadata for a pet NFT.
 *
 * The NFT's URI points at `/api/pet/{mint}`, which rebuilds this from live
 * CoinGecko data on every (cached) request, so the collectible changes as
 * the token changes without re-minting.
 */
export const COLLECTION_NAME = 'Petto';
export const NFT_SYMBOL = 'PETTO';
/** Token Metadata caps names at 32 bytes; staying within it keeps every wallet happy. Names here are ASCII. */
export const MAX_ONCHAIN_NAME = 32;

export interface MetadataAttribute {
  trait_type: string;
  value: string | number;
  display_type?: 'number';
  max_value?: number;
}

export interface PetMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  external_url: string;
  attributes: MetadataAttribute[];
  properties: {
    category: 'image';
    files: { uri: string; type: string }[];
  };
  collection: { name: string; family: string };
}

export class MetadataError extends Error {}

/** Where a pet's metadata, card image and profile page live on a given site. */
export function petUrls(origin: string, mint: string) {
  if (!isSolanaAddress(mint)) throw new MetadataError(`Not a Solana mint address: ${String(mint)}`);
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    throw new MetadataError(`Not a valid origin: ${origin}`);
  }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') throw new MetadataError(`Origin must be http(s): ${origin}`);
  const root = base.origin;
  return {
    metadata: `${root}/api/pet/${mint}`,
    image: `${root}/api/pet/${mint}/image.svg`,
    page: `${root}/pet/${mint}`,
  };
}

/** Name stored on chain at mint time. It never changes, so it carries only what never changes either. */
export function onchainName(pet: Pet): string {
  const sym = pet.token.symbol.replace(/[^\w.-]/g, '').slice(0, 10) || 'TOKEN';
  const full = `${pet.name} ($${sym})`;
  return full.length <= MAX_ONCHAIN_NAME ? full : full.slice(0, MAX_ONCHAIN_NAME);
}

/** `$WIF`, never `$$WIF`: some tokens already put the dollar sign in their symbol. */
export const ticker = (symbol: string) => `$${symbol.replace(/^\$+/, '')}`;

const stat = (trait_type: string, v: number): MetadataAttribute => ({ trait_type, value: Math.round(v), display_type: 'number', max_value: 100 });

export function buildMetadata(pet: Pet, origin: string): PetMetadata {
  const urls = petUrls(origin, pet.token.address);
  const t = pet.token;
  const sp = SPECIES[pet.species];
  return {
    name: `${pet.name} the ${sp.name}`,
    symbol: NFT_SYMBOL,
    description:
      `${pet.name} is a living pet for ${ticker(t.symbol)} (${t.name}) on Solana. ` +
      `Right now it is ${MOOD_LABEL[pet.mood].toLowerCase()}: liquidity ${fmtUsd(t.liquidityUsd)}, ` +
      `24h volume ${fmtUsd(t.volume24h)}, ${fmtPct(t.change24h)} today. ` +
      'Its mood, stats and look follow the token live. Data by CoinGecko API.',
    image: urls.image,
    external_url: urls.page,
    attributes: [
      { trait_type: 'Species', value: sp.name },
      { trait_type: 'Rarity', value: sp.rarity },
      { trait_type: 'Stage', value: pet.stage },
      { trait_type: 'Mood', value: MOOD_LABEL[pet.mood] },
      stat('Health', pet.stats.health),
      stat('Hunger', pet.stats.hunger),
      stat('Happiness', pet.stats.mood),
      stat('Family', pet.stats.family),
      stat('Energy', pet.stats.energy),
      { trait_type: 'Traits', value: pet.traits.length ? pet.traits.join(', ') : 'None' },
      { trait_type: 'Accessory', value: pet.accessory ? ACCESSORIES[pet.accessory].name : 'None' },
      { trait_type: 'Token', value: ticker(t.symbol) },
      { trait_type: 'Token mint', value: t.address },
    ],
    properties: {
      category: 'image',
      files: [{ uri: urls.image, type: 'image/svg+xml' }],
    },
    collection: { name: COLLECTION_NAME, family: COLLECTION_NAME },
  };
}
