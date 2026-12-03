# Petto — your token, alive.

Petto turns any Solana token into a pet that lives off its live market data. Volume feeds it, new holders cheer it up, and when liquidity drains it gets sick. You can read a token's health at a glance — and you have a reason to come back every day.

Built for the **Long Tail** hackathon (CoinGecko × Superteam, Consumer Apps track).

## Features

- **My Bag Zoo** — connect a Solana wallet and every token you hold hatches into a pet.
- **Six species** — Puppo, Kitto, Froggo, Bunbun, Blobby and the legendary Draggo, picked from the token's name.
- **Live vital stats** — health (liquidity), hunger (24h volume), mood (price change), family (holders) and energy (buys vs sells).
- **Habitat & weather** — sun, rain or storm based on SOL's 24h move; napping when nobody trades; messes when sellers pile in.
- **Adopt & hatch** — trending and brand-new pools as eggs, with a wobble → crack → reveal → name flow.
- **Talk to your pet** — ask why it feels the way it does; answers come only from its real data.
- **Arena** — battle two pets on the last 24h; Season 1 leaderboard.
- **Graveyard** — memorials for pets whose pools died.
- **Browser extension page** — auto-detects Chrome, Brave, Edge, Firefox, Opera and Arc.

## Stack

React 19 · TypeScript · Vite · React Router · Solana wallet adapter (Wallet Standard) · CoinGecko onchain API.

## Getting started

Requires Node 22+ and [pnpm](https://pnpm.io) (`corepack enable` or `npm i -g pnpm`).

```bash
pnpm install
cp .env.example .env   # add your CoinGecko key
pnpm dev
```

Without a key the app runs on built-in sample data, so it always demos.

### Environment

| Variable            | Where       | Purpose                                                                     |
| ------------------- | ----------- | --------------------------------------------------------------------------- |
| `COINGECKO_API_KEY` | server only | CoinGecko key, added by the dev proxy / edge function. **Never commit it.** |
| `COINGECKO_PLAN`    | server only | `pro` (Analyst & paid plans) or `demo`                                      |
| `VITE_SOLANA_RPC`   | browser     | RPC used to read wallet token balances                                      |
| `VITE_USE_MOCK`     | browser     | `true` to force sample data                                                 |
| `VITE_EXT_*_URL`    | browser     | Store listings for the browser extension, once published                    |

The browser never sees the CoinGecko key: requests go to `/api/cg/*`, which the Vite dev server (locally) or `api/cg.ts` (Vercel Edge, in production) forwards with the key attached.

## Scripts

| Command          | What it does                            |
| ---------------- | --------------------------------------- |
| `pnpm dev`       | Dev server with the CoinGecko proxy     |
| `pnpm typecheck` | TypeScript check                        |
| `pnpm build`     | Typecheck + production build to `dist/` |
| `pnpm test`      | Unit tests (Vitest)                     |
| `pnpm preview`   | Serve the production build              |

## Deploy

Vercel: import the repo, set `COINGECKO_API_KEY` (and `COINGECKO_PLAN`) in project env vars. `vercel.json` routes `/api/cg/*` to the edge proxy and everything else to the SPA.

## Project structure

```
api/cg.ts              Edge proxy for CoinGecko (keeps the key server-side)
src/pet/               Species shapes, mood poses, the data → pet engine, chat replies
src/lib/               CoinGecko client, Solana helpers, data hooks, browser detection
src/components/        Pet renderer, habitat, UI kit, states, hatch modal, chat
src/pages/             Landing, Zoo, Pet profile, Adopt, Arena, Graveyard, Extension
src/data/mock.ts       Sample data (all tokens fictional)
```

## How data becomes a pet

See [docs/DATA.md](docs/DATA.md) for every stat, mood rule, trait and endpoint.

## Data attribution

Market data by [CoinGecko API](https://www.coingecko.com/en/api). Not financial advice — pets are for fun.
