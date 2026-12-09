import { isSolanaAddress } from '../../../src/nft/address';
import type { PetMetadata } from '../../../src/nft/metadata';
import type { PetStats, Stage } from '../../../src/pet/engine';
import { ACCESSORIES, MOOD_LABEL, SPECIES, type AccessoryId, type Mood, type SpeciesId } from '../../../src/pet/species';

/**
 * What the extension shows about a pet, read from the public pet endpoint
 * (`/api/pet/{mint}`, the same live JSON a collected pet NFT points at).
 *
 * Nothing here trusts the answer: every field is checked, and an answer that
 * doesn't describe a pet is refused rather than half-drawn.
 */
export interface PetSummary {
  mint: string;
  /** "Ember" */
  name: string;
  species: SpeciesId;
  stage: Stage;
  mood: Mood;
  stats: PetStats;
  traits: string[];
  accessory: AccessoryId | null;
  /** "BONK", without the dollar sign. */
  symbol: string;
  tokenName: string;
  /** Today's numbers as the pet's description words them ("$1.3M", "+0.2%"), when it does. */
  liquidity?: string;
  volume24h?: string;
  change24h?: string;
  /** The pet's profile on Petto. */
  profileUrl: string;
}

export class BadPetError extends Error {}

const STAGES: Stage[] = ['Egg', 'Baby', 'Teen', 'Adult', 'Legend'];
const STAT_TRAITS: [keyof PetStats, string][] = [
  ['health', 'Health'],
  ['hunger', 'Hunger'],
  ['mood', 'Happiness'],
  ['family', 'Family'],
  ['energy', 'Energy'],
];

const byName = <K extends string>(table: Record<K, { name: string }>, name: unknown): K | undefined =>
  (Object.keys(table) as K[]).find((k) => table[k].name === name);

/** Reads a pet from `/api/pet/{mint}`'s JSON. `origin` is the Petto site it came from; the profile link must stay on it. */
export function summarize(json: unknown, origin: string): PetSummary {
  if (!json || typeof json !== 'object') throw new BadPetError('Not a pet');
  const meta = json as Partial<PetMetadata>;
  const attrs = new Map<string, unknown>();
  for (const a of Array.isArray(meta.attributes) ? meta.attributes : []) if (a && typeof a.trait_type === 'string') attrs.set(a.trait_type, a.value);

  const mint = attrs.get('Token mint');
  if (!isSolanaAddress(mint)) throw new BadPetError('No token mint');
  const species = byName(SPECIES, attrs.get('Species'));
  if (!species) throw new BadPetError('Unknown species');
  const mood = (Object.keys(MOOD_LABEL) as Mood[]).find((m) => MOOD_LABEL[m] === attrs.get('Mood'));
  if (!mood) throw new BadPetError('Unknown mood');
  const stage = STAGES.find((s) => s === attrs.get('Stage')) ?? 'Baby';

  const stats = {} as PetStats;
  for (const [key, trait] of STAT_TRAITS) {
    const v = Number(attrs.get(trait));
    stats[key] = Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0;
  }

  const traitText = attrs.get('Traits');
  const traits =
    typeof traitText === 'string' && traitText !== 'None'
      ? traitText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
  const accessory = byName(ACCESSORIES, attrs.get('Accessory')) ?? null;

  const description = typeof meta.description === 'string' ? meta.description : '';
  const tokenAttr = attrs.get('Token');
  const symbol = typeof tokenAttr === 'string' ? tokenAttr.replace(/^\$+/, '') : '';
  const name = /^(.+?) is a living pet/.exec(description)?.[1] ?? (typeof meta.name === 'string' ? meta.name.split(' the ')[0] : '');
  const tokenName = /for \$\S+ \((.*)\) on Solana\./.exec(description)?.[1] ?? symbol;
  const today = /liquidity (\S+), 24h volume (\S+), (\S+) today/.exec(description);

  return {
    mint,
    name: name || 'Your pet',
    species,
    stage,
    mood,
    stats,
    traits,
    accessory,
    symbol,
    tokenName,
    ...(today ? { liquidity: today[1], volume24h: today[2], change24h: today[3] } : {}),
    profileUrl: profileUrl(origin, mint),
  };
}

/** The pet's page on Petto. Built here, never taken from the answer, so a link can't point anywhere else. */
export function profileUrl(origin: string, mint: string): string {
  return `${new URL(origin).origin}/pet/${mint}`;
}
