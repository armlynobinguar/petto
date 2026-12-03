# How market data becomes a pet

Every pet is computed from live CoinGecko onchain data for one Solana token. The mapping lives in [`src/pet/engine.ts`](../src/pet/engine.ts) and is covered by tests in [`src/pet/engine.test.ts`](../src/pet/engine.test.ts).

## Vital stats (0–100)

| Stat   | Source field                                                                                  | Formula                                                 |
| ------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Health | Pool liquidity, `total_reserve_in_usd` (token) or `reserve_in_usd` (pool)                     | Log scale: $1K → 0, $1M → 100                           |
| Hunger | 24h volume, `volume_usd.h24`                                                                  | Log scale: $100 → 0, ~$1.6M → 100 (higher = better fed) |
| Mood   | 24h price change of the top pool, `price_change_percentage.h24`                               | 50 + change × 1.5                                       |
| Family | Holder change (`holdersChange24h`) when known, else holder count from `/info` `holders.count` | 50 + change × 5, or log scale 10 → 0, 100K → 100        |
| Energy | 24h buys and sells of the top pool, `transactions.h24`                                        | Buys ÷ (buys + sells) × 100                             |

## Mood (checked in this order)

1. **Ghost**: liquidity under $500. The pool is effectively dead.
2. **Critical**: health under 15.
3. **Sick**: health under 35, a 24h drop worse than −30%, or energy under 30 (sellers dominate).
4. **Hungry**: hunger under 30 (nobody trading).
5. **Thriving**: mood over 70, energy over 55 and health over 60.
6. **Happy**: everything else.

## Species

Matched on the token's name and symbol: dog words (`dog`, `inu`, `bonk`, `wif`…) → Puppo, cat words → Kitto, frog words (`frog`, `pepe`, `lily`…) → Froggo, bunny and cute words → Bunbun, dragon words → Draggo, anything else → Blobby. A token adopted in its pool's first hour has a 1% deterministic chance (hash of the address) to hatch a legendary Draggo.

## Evolution stage

From market cap (`market_cap_usd`, falling back to `fdv_usd`, which brand-new pools need): Baby < $250K ≤ Teen < $1M ≤ Adult < $10M ≤ Legend.

## Traits and accessories

| Trait          | Rule                                                           | Accessory      |
| -------------- | -------------------------------------------------------------- | -------------- |
| Diamond Paws   | Pool younger than 30 days, health > 50, 24h change above −50%  | —              |
| Early Adopter  | Pool younger than 72 hours                                     | Early bird cap |
| Crowd Pleaser  | Family stat > 80                                               | —              |
| Whale Magnet   | Top 10 holders own ≥ 30% of supply (`distribution_percentage`) | Whale shades   |
| Big Family     | More than 10,000 holders                                       | —              |
| (Legend stage) | —                                                              | Gold crown     |

## Habitat

| Element | Rule                                                                     |
| ------- | ------------------------------------------------------------------------ |
| Weather | SOL 24h change from `/simple/price`: ≤ −8% storm, < −1% rain, else sunny |
| Napping | 24h volume under $5K                                                     |
| Messes  | sells ÷ buys, rounded down, up to 3                                      |

## Endpoints used

All requests go through `/api/cg/*` (Vite proxy locally, [`api/cg.ts`](../api/cg.ts) on Vercel) so the API key stays on the server.

| Endpoint                                                | Used for                  | Client cache |
| ------------------------------------------------------- | ------------------------- | ------------ |
| `/onchain/networks/solana/tokens/multi/{addresses}`     | Zoo pets (30 per call)    | 30 s         |
| `/onchain/networks/solana/tokens/{address}`             | Pet profile, token lookup | 30 s         |
| `/onchain/networks/solana/tokens/{address}/info`        | Holders, top-10 share     | 10 min       |
| `/onchain/networks/solana/trending_pools`, `/new_pools` | Adopt eggs                | 60 s         |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour`      | 24h chart                 | 5 min        |
| `/simple/price?ids=solana`                              | Habitat weather           | 60 s         |

Live data refreshes every 60 seconds while the tab is visible. Responses are also kept in `sessionStorage`, and the edge proxy shares them for the same lifetimes.

Data by [CoinGecko API](https://www.coingecko.com/en/api).
