import type { Mood, SpeciesId } from '../pet/species';

/** Where the visitor is opening Petto from, which changes the last step. */
export interface TourContext {
  /** A phone or tablet. */
  mobile: boolean;
  /** Already running as an installed app (home screen / standalone window). */
  standalone: boolean;
}

export interface TourAction {
  label: string;
  /** In-app route, or a special action the walkthrough handles itself. */
  to: string | 'install' | 'close';
}

export interface TourStep {
  id: string;
  title: string;
  body: string;
  /** Pet shown on the step's card. */
  species: SpeciesId;
  mood: Mood;
  /** Background of the pet's stage. */
  bg: string;
  actions?: TourAction[];
}

const BASE: TourStep[] = [
  {
    id: 'alive',
    title: 'EVERY TOKEN IS A PET',
    body: 'Paste any Solana token and it hatches into a pet. Its species is picked from the token itself, so the same token is always the same pet.',
    species: 'kitto',
    mood: 'thriving',
    bg: 'var(--mint)',
  },
  {
    id: 'feed',
    title: 'THE MARKET FEEDS IT',
    body: 'Trading volume keeps it fed. New holders cheer it up. If liquidity drains it gets sick, and a dead token becomes a ghost. One look tells you how the token is doing.',
    species: 'froggo',
    mood: 'hungry',
    bg: 'var(--pink)',
  },
  {
    id: 'talk',
    title: 'ASK IT ANYTHING',
    body: 'Every pet remembers its last 30 days. Ask why it is sad or how last Tuesday went, and it answers from real CoinGecko data, showing what it used.',
    species: 'puppo',
    mood: 'happy',
    bg: 'var(--sky)',
  },
];

/** The walkthrough, ending with the next thing worth doing on this device. */
export function tourSteps(ctx: TourContext): TourStep[] {
  const last: TourStep =
    ctx.mobile && !ctx.standalone
      ? {
          id: 'home',
          title: 'KEEP IT ON YOUR HOME SCREEN',
          body: 'Add Petto to your home screen and it opens like an app. Share a token link from any app to Petto and its pet hatches straight away.',
          species: 'bunbun',
          mood: 'thriving',
          bg: 'var(--cream)',
          actions: [
            { label: 'ADD TO HOME SCREEN', to: 'install' },
            { label: 'HATCH MY ZOO', to: '/zoo' },
          ],
        }
      : ctx.mobile
        ? {
            id: 'zoo',
            title: 'HATCH YOUR ZOO',
            body: 'Connect your wallet to see your whole bag as a zoo, or adopt a trending token to start.',
            species: 'bunbun',
            mood: 'thriving',
            bg: 'var(--cream)',
            actions: [
              { label: 'HATCH MY ZOO', to: '/zoo' },
              { label: 'ADOPT ONE', to: '/adopt' },
            ],
          }
        : {
            id: 'everywhere',
            title: 'MEET PETS WHERE YOU TRADE',
            body: 'Hatch your wallet into a zoo here, and add the browser extension to see a pet next to every token on X, DEX Screener, pump.fun and more.',
            species: 'draggo',
            mood: 'thriving',
            bg: 'var(--cream)',
            actions: [
              { label: 'HATCH MY ZOO', to: '/zoo' },
              { label: 'GET THE EXTENSION', to: '/extension' },
            ],
          };
  return [...BASE, last];
}
