import type { AccessoryId, Mood, SpeciesId } from './species';

/** Market snapshot for one token, normalised from CoinGecko onchain data. */
export interface TokenMarket {
  address: string;
  symbol: string;
  name: string;
  imageUrl?: string;
  priceUsd: number;
  change1h: number;
  change24h: number;
  volume24h: number;
  liquidityUsd: number;
  marketCapUsd: number;
  buys24h: number;
  sells24h: number;
  holders?: number;
  holdersChange24h?: number;
  /** % of supply held by the top 10 wallets. */
  top10HolderPct?: number;
  poolAddress?: string;
  poolCreatedAt?: string;
}

export type Stage = 'Egg' | 'Baby' | 'Teen' | 'Adult' | 'Legend';
export type Weather = 'sunny' | 'rain' | 'storm';

export interface PetStats {
  health: number;
  hunger: number;
  mood: number;
  family: number;
  energy: number;
}

export interface Pet {
  id: string;
  name: string;
  token: TokenMarket;
  species: SpeciesId;
  mood: Mood;
  stage: Stage;
  stats: PetStats;
  traits: string[];
  accessory: AccessoryId | null;
  ageDays: number;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const logScale = (v: number, lo: number, hi: number) => (v <= 0 ? 0 : clamp(((Math.log10(v) - lo) / (hi - lo)) * 100));

/** Small deterministic hash so the same token always gets the same rolls. */
export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const KEYWORDS: [SpeciesId, RegExp][] = [
  ['puppo', /(dog|doge|inu|shib|bork|woof|pup|bonk|wif)/i],
  ['kitto', /(cat|meow|kitty|neko|popcat|mew)/i],
  ['froggo', /(frog|pepe|ribbit|toad|lily|bog)/i],
  ['bunbun', /(bunny|bun|hop|usagi|kawaii|chan|cute)/i],
  ['draggo', /(dragon|drake|wyrm)/i],
];

export function poolAgeHours(t: TokenMarket): number {
  if (!t.poolCreatedAt) return Infinity;
  return (Date.now() - new Date(t.poolCreatedAt).getTime()) / 36e5;
}

/** Species comes from the token's name and symbol; Draggo is a rare roll for very early adopters. */
export function speciesFor(t: TokenMarket): SpeciesId {
  const text = `${t.name} ${t.symbol}`;
  if (poolAgeHours(t) < 1 && hash(t.address) % 100 === 0) return 'draggo';
  for (const [id, re] of KEYWORDS) if (re.test(text)) return id;
  return 'blobby';
}

export function statsFor(t: TokenMarket): PetStats {
  const trades = t.buys24h + t.sells24h;
  return {
    health: logScale(t.liquidityUsd, 3, 6), // $1K → 0, $1M → 100
    hunger: logScale(t.volume24h, 2, 6.2), // how well fed: $100 → 0, ~$1.6M → 100
    mood: clamp(50 + t.change24h * 1.5),
    family: t.holdersChange24h != null ? clamp(50 + t.holdersChange24h * 5) : logScale(t.holders ?? 0, 1, 5),
    energy: trades > 0 ? clamp((t.buys24h / trades) * 100) : 0,
  };
}

export function moodFor(t: TokenMarket, s: PetStats): Mood {
  if (t.liquidityUsd < 500) return 'ghost';
  if (s.health < 15) return 'critical';
  if (s.health < 35 || t.change24h < -30 || s.energy < 30) return 'sick';
  if (s.hunger < 30) return 'hungry';
  if (s.mood > 70 && s.energy > 55 && s.health > 60) return 'thriving';
  return 'happy';
}

export function stageFor(t: TokenMarket): Stage {
  const m = t.marketCapUsd;
  if (m >= 10_000_000) return 'Legend';
  if (m >= 1_000_000) return 'Adult';
  if (m >= 250_000) return 'Teen';
  return 'Baby';
}

export function traitsFor(t: TokenMarket, s: PetStats): string[] {
  const out: string[] = [];
  if (poolAgeHours(t) < 24 * 30 && s.health > 50 && t.change24h > -50) out.push('Diamond Paws');
  if (poolAgeHours(t) < 72) out.push('Early Adopter');
  if (s.family > 80) out.push('Crowd Pleaser');
  // Whales: the top 10 wallets hold a big slice of supply.
  if ((t.top10HolderPct ?? 0) >= 30) out.push('Whale Magnet');
  if ((t.holders ?? 0) > 10_000) out.push('Big Family');
  return out;
}

export function accessoryFor(stage: Stage, traits: string[]): AccessoryId | null {
  if (stage === 'Legend') return 'crown';
  if (traits.includes('Whale Magnet')) return 'shades';
  if (traits.includes('Early Adopter')) return 'cap';
  return null;
}

const PET_NAMES = ['Mochi', 'Noodle', 'Biscuit', 'Lily', 'Duchess', 'Pixel', 'Ember', 'Hops', 'Ramen', 'Pudding', 'Taro', 'Waffles'];

export function defaultName(t: TokenMarket): string {
  return PET_NAMES[hash(t.address) % PET_NAMES.length];
}

export function makePet(t: TokenMarket, name?: string): Pet {
  const stats = statsFor(t);
  const stage = stageFor(t);
  const traits = traitsFor(t, stats);
  const age = poolAgeHours(t);
  return {
    id: t.address,
    name: name ?? defaultName(t),
    token: t,
    species: speciesFor(t),
    mood: moodFor(t, stats),
    stage,
    stats,
    traits,
    accessory: accessoryFor(stage, traits),
    ageDays: Number.isFinite(age) ? Math.max(1, Math.floor(age / 24)) : 1,
  };
}

export function weatherFor(solChange24h: number): Weather {
  if (solChange24h <= -8) return 'storm';
  if (solChange24h < -1) return 'rain';
  return 'sunny';
}

/** One line in the pet's own voice, grounded in the data. */
export function petSays(p: Pet): string {
  const t = p.token;
  switch (p.mood) {
    case 'thriving':
      return `Best day ever! ${fmtPct(t.change24h)} today and new friends keep showing up.`;
    case 'happy':
      return 'Calm market, steady snacks. Life is good.';
    case 'hungry':
      return `Only ${fmtUsd(t.volume24h)} traded today… nobody is playing with me.`;
    case 'sick':
      return t.sells24h > t.buys24h
        ? `More people are selling me than buying (${t.sells24h} vs ${t.buys24h}). I feel weak.`
        : `My liquidity is thin (${fmtUsd(t.liquidityUsd)}). I need medicine.`;
    case 'critical':
      return 'Liquidity is almost gone. Please don’t let me fade.';
    case 'ghost':
      return 'The pool is gone. See you in the Graveyard.';
  }
}

export function fmtUsd(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  if (abs >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toPrecision(2)}`;
}

/**
 * A token price: like `fmtUsd` for a dollar or more, but small prices keep three significant
 * digits ($0.00000178), so day-to-day moves in a long-tail token stay visible.
 */
export function fmtPrice(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '$0';
  if (Math.abs(n) >= 1) return fmtUsd(n);
  // Three significant digits, written out in full (never 1.78e-6), trailing zeros dropped past the cents.
  const digits = Math.min(20, 2 - Math.floor(Math.log10(Math.abs(n))));
  const text = Math.abs(n)
    .toFixed(digits)
    .replace(/(\.\d\d\d*?)0+$/, '$1');
  return `${n < 0 ? '-' : ''}$${text}`;
}

export function fmtPct(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`;
}

export function fmtNum(n: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

export function shortAddr(a: string): string {
  return a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}
