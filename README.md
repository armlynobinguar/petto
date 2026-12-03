<div align="center">

<img src="public/og.png" alt="Petto — Your token, alive." width="720" />

# Petto

**Your token, alive.** Any Solana token becomes a virtual pet that lives off its live CoinGecko market data.

[![CI](https://github.com/armlynobinguar/petto/actions/workflows/ci.yml/badge.svg)](https://github.com/armlynobinguar/petto/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-petto--dusky.vercel.app-111111?logo=vercel&logoColor=white)](https://petto-dusky.vercel.app)
[![Powered by CoinGecko API](https://img.shields.io/badge/powered%20by-CoinGecko%20API-8DC63F?logo=coingecko&logoColor=white)](https://www.coingecko.com/en/api)
[![Solana](https://img.shields.io/badge/Solana-mainnet-9945FF?logo=solana&logoColor=white)](https://solana.com)
<br />
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![pnpm](https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)

[**Live demo**](https://petto-dusky.vercel.app) · [How data becomes a pet](docs/DATA.md) · [Report a bug](https://github.com/armlynobinguar/petto/issues)

Built for the **Long Tail** hackathon by CoinGecko × Superteam (Consumer Apps track).

</div>

---

## Contents

- [Why Petto](#why-petto)
- [Screenshots](#screenshots)
- [Features](#features)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Code tour](#code-tour)
- [Project structure](#project-structure)
- [Testing and quality](#testing-and-quality)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Attribution](#attribution)

## Why Petto

Long-tail tokens are hard to read and easy to forget. Liquidity, volume, holders and buy pressure live in charts most people never open, and rugs show up in that data before the crash.

Petto turns those numbers into a pet you can read at a glance:

| When the token…              | …the pet                        |
| ---------------------------- | ------------------------------- |
| has deep liquidity           | is healthy                      |
| trades a lot                 | is well fed                     |
| is up on the day             | is in a good mood               |
| gains holders                | grows its family                |
| has more buyers than sellers | has energy                      |
| loses its liquidity          | gets sick, then becomes a ghost |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/landing.png" alt="Landing page with a thriving orange Kitto" /><p align="center"><b>Landing</b></p></td>
    <td width="50%"><img src="docs/images/pet.png" alt="Pet profile for BONK: a Legend Puppo with live vital stats, diary and chat" /><p align="center"><b>Pet profile</b> — live BONK data</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/zoo.png" alt="My Bag Zoo with habitat weather, pets and quests" /><p align="center"><b>My Bag Zoo</b></p></td>
    <td width="50%"><img src="docs/images/adopt.png" alt="Adopt page listing live trending Solana pools as eggs" /><p align="center"><b>Adopt</b> — live trending pools</p></td>
  </tr>
</table>

## Features

| Feature                | What it does                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| **My Bag Zoo**         | Connect a Solana wallet (Phantom, Solflare, Backpack…) and every token you hold hatches into a pet.  |
| **Six species**        | Puppo, Kitto, Froggo, Bunbun, Blobby and the legendary Draggo, picked from the token's name.         |
| **Live vital stats**   | Health, hunger, mood, family and energy, refreshed every 60 seconds from CoinGecko onchain data.     |
| **Habitat & weather**  | Sun, rain or storm from SOL's 24h move; naps when nobody trades; messes when sellers pile in.        |
| **Evolution & traits** | Baby → Teen → Adult → Legend by market cap; Whale Magnet when the top 10 holders own 30%+ of supply. |
| **Adopt & hatch**      | Trending and brand-new pools as eggs, with a wobble → crack → reveal → name flow.                    |
| **Talk to your pet**   | Ask why it feels the way it does; every answer comes from its real data.                             |
| **24h chart**          | Hourly price candles on every pet profile.                                                           |
| **Arena**              | Best-of-three battles on the last 24h of price, volume and buy pressure.                             |
| **Graveyard**          | Memorials for pets whose pools died.                                                                 |
| **Browser extension**  | Install page that detects Chrome, Brave, Edge, Firefox, Opera and Arc.                               |

## How it works

```mermaid
flowchart LR
  subgraph Browser
    UI[React app]
    Engine[Pet engine<br/>src/pet/engine.ts]
    Cache[(Request cache<br/>memory + sessionStorage)]
  end
  Wallet[Solana wallet] -->|token mints| UI
  RPC[Solana RPC<br/>+ fallbacks] -->|token accounts| UI
  UI -->|/api/cg/*| Cache
  Cache -->|miss| Proxy[Edge proxy<br/>api/cg.ts]
  Proxy -->|x-cg-pro-api-key| CG[CoinGecko<br/>onchain API]
  CG --> Proxy --> Cache --> Engine --> UI
```

1. **Find the tokens.** The connected wallet's token mints come from a Solana RPC, with fallback endpoints if the primary is busy.
2. **Fetch market data.** The app calls `/api/cg/*`. The edge proxy adds the API key on the server, so the key never reaches the browser, and only allow-listed read-only paths are forwarded.
3. **Cache it.** Each endpoint has its own freshness (30 seconds for prices, 10 minutes for holder data), shared across components and kept across reloads.
4. **Turn data into a pet.** The engine maps each number to a stat, picks a mood, a species, an evolution stage and traits. The full rules are in [docs/DATA.md](docs/DATA.md).

## Quick start

**Requirements:** Node 22+ and [pnpm](https://pnpm.io) (`corepack enable` or `npm i -g pnpm`).

```bash
git clone https://github.com/armlynobinguar/petto.git
cd petto
pnpm install
cp .env.example .env   # then add your CoinGecko key
pnpm dev               # http://localhost:5173
```

No key? The app runs on built-in sample data, so it always demos.

### Environment

```dotenv
# Server only: used by the Vite dev proxy and api/cg.ts. Never commit it.
COINGECKO_API_KEY=CG-xxxxxxxxxxxxxxxxxxxx
COINGECKO_PLAN=pro            # "pro" for Analyst/paid plans, "demo" for a free key

# Browser
VITE_SOLANA_RPC=https://api.mainnet-beta.solana.com
VITE_SOLANA_RPC_FALLBACKS=https://solana-rpc.publicnode.com
VITE_USE_MOCK=false           # "true" forces sample data
```

| Variable                    | Where   | Purpose                                                     |
| --------------------------- | ------- | ----------------------------------------------------------- |
| `COINGECKO_API_KEY`         | Server  | Added to requests by the proxy. **Never commit it.**        |
| `COINGECKO_PLAN`            | Server  | `pro` (pro-api.coingecko.com) or `demo` (api.coingecko.com) |
| `VITE_SOLANA_RPC`           | Browser | Primary RPC for reading wallet token balances               |
| `VITE_SOLANA_RPC_FALLBACKS` | Browser | Comma-separated RPCs tried in order if the primary fails    |
| `VITE_USE_MOCK`             | Browser | `true` to always use sample data                            |
| `VITE_EXT_*_URL`            | Browser | Browser-extension store listings, once published            |

## Code tour

### Data → pet stats

Every stat is a 0–100 score from one market number. Log scales keep a $10K pool and a $10M pool on the same bar.

```ts
// src/pet/engine.ts
export function statsFor(t: TokenMarket): PetStats {
  const trades = t.buys24h + t.sells24h;
  return {
    health: logScale(t.liquidityUsd, 3, 6), // $1K → 0, $1M → 100
    hunger: logScale(t.volume24h, 2, 6.2), // $100 → 0, ~$1.6M → 100
    mood: clamp(50 + t.change24h * 1.5),
    family: t.holdersChange24h != null ? clamp(50 + t.holdersChange24h * 5) : logScale(t.holders ?? 0, 1, 5),
    energy: trades > 0 ? clamp((t.buys24h / trades) * 100) : 0,
  };
}
```

### Stats → mood

Rules run top to bottom, so the most urgent state wins.

```ts
export function moodFor(t: TokenMarket, s: PetStats): Mood {
  if (t.liquidityUsd < 500) return 'ghost';
  if (s.health < 15) return 'critical';
  if (s.health < 35 || t.change24h < -30 || s.energy < 30) return 'sick';
  if (s.hunger < 30) return 'hungry';
  if (s.mood > 70 && s.energy > 55 && s.health > 60) return 'thriving';
  return 'happy';
}
```

### Making a pet from any token

```ts
import { getToken } from './lib/coingecko';
import { makePet } from './pet/engine';

const bonk = await getToken('DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
const pet = makePet(bonk, 'Ember');
// → { species: 'puppo', stage: 'Legend', mood: 'happy', traits: ['Whale Magnet', …], accessory: 'crown', … }
```

### Rendering it

```tsx
import { PetSvg } from './components/PetSvg';

<PetSvg species={pet.species} mood={pet.mood} accessory={pet.accessory} size={180} title={`${pet.name}, ${pet.mood}`} />;
```

### Live data in a component

`useLive` loads, falls back to sample data on failure, and refreshes quietly every 60 seconds while the tab is visible.

```tsx
import { useZoo } from './lib/data';
import { useWalletMints } from './wallet/useWalletMints';

function MyZoo() {
  const wallet = useWalletMints(); // mints held by the connected wallet
  const zoo = useZoo(wallet.mints); // Pet[] with loading / error / demo flags
  if (zoo.loading) return <LoadingPets />;
  return zoo.data!.map((pet) => <PetCard key={pet.id} pet={pet} />);
}
```

### Adding a CoinGecko endpoint

1. Allow the path in the edge proxy:

   ```ts
   // api/cg.ts
   const ALLOWED = [/^onchain\/networks\/solana\//, /^simple\/price$/];
   ```

2. Give it a cache lifetime in `ttlFor` (client) and `edgeTtl` (edge):

   ```ts
   // src/lib/cache.ts
   if (path.endsWith('/info')) return 10 * 60_000;
   ```

3. Add a pure parser in `src/lib/coingecko.ts`, record a real response in `src/lib/__fixtures__/`, and test the parser against it.

## Project structure

```
api/
  cg.ts                 Edge proxy: allow-list, server-side API key, per-endpoint edge cache
docs/
  DATA.md               Every stat, mood rule, trait and endpoint
src/
  pet/                  Species shapes, mood poses, data → pet engine, chat, battles (+ tests)
  lib/                  CoinGecko client + parsers, request cache, data hooks, Solana helpers
  components/           Pet renderer, habitat, sparkline, UI kit, states, hatch modal, chat
  pages/                Landing, Zoo, Pet profile, Adopt, Arena, Graveyard, Extension
  wallet/               Wallet provider, connect button, held-token hook
  data/mock.ts          Sample data (all tokens fictional)
```

## Testing and quality

```bash
pnpm typecheck          # TypeScript
pnpm lint               # ESLint (CI runs with --max-warnings 0)
pnpm format:check       # Prettier
pnpm test               # Vitest: engine, species, chat, cache, parsers
pnpm build              # production bundle in dist/
```

The parser tests run against real responses recorded from the CoinGecko API:

```ts
// src/lib/coingecko.test.ts
it('reads holder count and top-10 share', () => {
  const h = parseHolders(info);
  expect(h.count).toBeGreaterThan(1_000_000);
  expect(h.top10Pct).toBeCloseTo(40.55, 1);
});
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs all of the above on every pull request and fails if a `.env` file is ever committed.

## Deployment

Petto is deployed on Vercel: **https://petto-dusky.vercel.app**

```bash
vercel link
vercel env add COINGECKO_API_KEY production   # paste the key when prompted
vercel env add COINGECKO_PLAN production      # pro
vercel deploy --prod
```

[`vercel.json`](vercel.json) routes `/api/cg/*` to the edge proxy and everything else to the single-page app. [`.vercelignore`](.vercelignore) keeps local env files out of uploads.

## Roadmap

- [x] **Day 1:** live CoinGecko data, caching, tests, CI, Vercel deploy
- [ ] **Day 2:** pets minted as Solana NFTs; holder growth for every Zoo pet
- [ ] **Day 3:** living NFT metadata and share images
- [ ] **Day 4:** AI pet chat grounded in trades and top traders
- [ ] **Day 5:** Blinks and SOL tips
- [ ] **Day 6:** database, season leaderboard, automatic Graveyard
- [ ] **Day 7:** browser extension (toolbar popup + badge on token pages)
- [ ] **Day 8:** polish, mobile, onboarding
- [ ] **Day 9:** production launch and submission

## Attribution

Market data **[Powered by CoinGecko API](https://www.coingecko.com/en/api)**. Wallet connection via the [Solana Wallet Adapter](https://github.com/anza-xyz/wallet-adapter).

Petto is a hackathon project. Nothing here is financial advice; pets are for fun.
