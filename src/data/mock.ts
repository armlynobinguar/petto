import type { TokenMarket } from '../pet/engine';
import type { SpeciesId } from '../pet/species';

/** Sample data for demos and when no API key is configured. All tokens are fictional. */
const hoursAgo = (h: number) => new Date(Date.now() - h * 36e5).toISOString();

export const MOCK_TOKENS: TokenMarket[] = [
  { address: 'MoCHi1111111111111111111111111111111111111', symbol: 'MOCHI', name: 'Mochi', priceUsd: 0.0042, change1h: 1.2, change24h: 12.4, volume24h: 1_200_000, liquidityUsd: 482_000, marketCapUsd: 640_000, buys24h: 1840, sells24h: 1120, holders: 8214, holdersChange24h: 5.2, poolCreatedAt: hoursAgo(24 * 30) },
  { address: 'BoRKy2222222222222222222222222222222222222', symbol: 'BORKY', name: 'Borky Dog', priceUsd: 0.018, change1h: 3.1, change24h: 38.2, volume24h: 2_400_000, liquidityUsd: 910_000, marketCapUsd: 3_100_000, buys24h: 3120, sells24h: 1650, holders: 12_480, holdersChange24h: 9.1, poolCreatedAt: hoursAgo(24 * 44) },
  { address: 'ZaPCaT33333333333333333333333333333333333', symbol: 'ZAPCAT', name: 'Zap Cat', priceUsd: 0.0009, change1h: -0.4, change24h: 3.1, volume24h: 2_000_000, liquidityUsd: 214_000, marketCapUsd: 420_000, buys24h: 900, sells24h: 820, holders: 4120, holdersChange24h: 1.1, poolCreatedAt: hoursAgo(80) },
  { address: 'LiLYPaD4444444444444444444444444444444444', symbol: 'LILYPAD', name: 'Lilypad Frog', priceUsd: 0.0031, change1h: 0.8, change24h: 6.4, volume24h: 380_000, liquidityUsd: 131_000, marketCapUsd: 290_000, buys24h: 640, sells24h: 510, holders: 2380, holdersChange24h: 2.4, poolCreatedAt: hoursAgo(9) },
  { address: 'NooDL55555555555555555555555555555555555', symbol: 'NOODL', name: 'Noodle', priceUsd: 0.00021, change1h: -6.2, change24h: -18.4, volume24h: 61_000, liquidityUsd: 38_000, marketCapUsd: 88_000, buys24h: 210, sells24h: 630, holders: 3140, holdersChange24h: -1.3, poolCreatedAt: hoursAgo(24 * 12) },
  { address: 'HoPPY66666666666666666666666666666666666', symbol: 'HOPPY', name: 'Hoppy Bunny', priceUsd: 0.0012, change1h: 0.2, change24h: 1.9, volume24h: 24_000, liquidityUsd: 96_000, marketCapUsd: 150_000, buys24h: 120, sells24h: 98, holders: 1180, holdersChange24h: 0.4, poolCreatedAt: hoursAgo(24 * 5) },
];

export const MOCK_HOT_EGGS: TokenMarket[] = [
  { address: 'NoODLe7777777777777777777777777777777777', symbol: 'NOODL2', name: 'Noodle Soup', priceUsd: 0.0001, change1h: 9.4, change24h: 44, volume24h: 310_000, liquidityUsd: 86_000, marketCapUsd: 120_000, buys24h: 980, sells24h: 420, poolCreatedAt: hoursAgo(0.7) },
  { address: 'KiTTyK8888888888888888888888888888888888', symbol: 'MEOWDY', name: 'Meowdy Cat', priceUsd: 0.0007, change1h: 2.2, change24h: 18, volume24h: 520_000, liquidityUsd: 214_000, marketCapUsd: 390_000, buys24h: 1210, sells24h: 760, poolCreatedAt: hoursAgo(3) },
  { address: 'ToADz99999999999999999999999999999999999', symbol: 'TOADZ', name: 'Toadz', priceUsd: 0.0002, change1h: -1.1, change24h: 7, volume24h: 140_000, liquidityUsd: 61_000, marketCapUsd: 90_000, buys24h: 300, sells24h: 260, poolCreatedAt: hoursAgo(9) },
  { address: 'WoOFr1010101010101010101010101010101010', symbol: 'WOOFR', name: 'Woofr Inu', priceUsd: 0.0019, change1h: 4.4, change24h: 22, volume24h: 880_000, liquidityUsd: 402_000, marketCapUsd: 760_000, buys24h: 2010, sells24h: 1100, poolCreatedAt: hoursAgo(26) },
  { address: 'GLoRP1212121212121212121212121212121212', symbol: 'GLORP', name: 'Glorp', priceUsd: 0.00005, change1h: 0.3, change24h: -2, volume24h: 45_000, liquidityUsd: 29_000, marketCapUsd: 41_000, buys24h: 140, sells24h: 150, poolCreatedAt: hoursAgo(14) },
];

export const MOCK_SOL_CHANGE = -4.2;

export interface Grave {
  pet: string;
  ticker: string;
  species: SpeciesId;
  cause: 'RUGGED' | 'SLOW BLEED' | 'ABANDONED';
  lived: string;
  peak: string;
  epitaph: string;
  respects: number;
}

export const MOCK_GRAVES: Grave[] = [
  { pet: 'Biscuit', ticker: '$WOOFER', species: 'puppo', cause: 'RUGGED', lived: '6 hours', peak: '$90K', epitaph: 'Gone before the first walk', respects: 503 },
  { pet: 'Whiskers', ticker: '$MEOWZA', species: 'kitto', cause: 'SLOW BLEED', lived: '41 days', peak: '$3.2M', epitaph: 'Nine lives, zero buyers', respects: 128 },
  { pet: 'Croaky', ticker: '$BOGGED', species: 'froggo', cause: 'RUGGED', lived: '2 days', peak: '$1.4M', epitaph: 'Leapt, never landed', respects: 312 },
  { pet: 'Cotton', ticker: '$FLUFFY', species: 'bunbun', cause: 'ABANDONED', lived: '9 days', peak: '$220K', epitaph: 'Waited for holders who never came', respects: 47 },
  { pet: 'Pixel', ticker: '$BLIPBLOP', species: 'blobby', cause: 'ABANDONED', lived: '15 days', peak: '$410K', epitaph: 'Nobody came to trade', respects: 61 },
  { pet: 'Ember', ticker: '$SCORCH', species: 'draggo', cause: 'SLOW BLEED', lived: '70 days', peak: '$12M', epitaph: 'Hoarded everything except liquidity', respects: 990 },
];

export const MOCK_LEADERBOARD = [
  { rank: 1, name: 'degenbeto.sol', pet: 'Draggo · Legend', pts: 9420 },
  { rank: 2, name: 'ana.sol', pet: 'Duchess · Adult', pts: 8115 },
  { rank: 3, name: 'noodlemaxi.sol', pet: 'Big Noodle · Adult', pts: 7902 },
  { rank: 4, name: 'mika.sol', pet: 'Hops · Teen', pts: 6388 },
  { rank: 5, name: 'bowlgang.sol', pet: 'Ramen · Teen', pts: 5940 },
];

export const MOCK_QUESTS = [
  { name: 'Check on 3 pets', reward: '+20', done: true },
  { name: 'Adopt a pool under 1h old', reward: '+50', done: false },
  { name: 'Visit the Graveyard', reward: '+10', done: false },
  { name: 'Clean 5 messes', reward: 'HAT', done: false },
];
