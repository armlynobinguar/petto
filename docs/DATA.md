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

## Collectible pets (Solana devnet NFTs)

Any live pet can be minted as a [Metaplex Core](https://developers.metaplex.com/core) NFT on Solana devnet from its profile ("Collect this pet"). The NFT's URI points at a live metadata endpoint, so the collectible changes as the token changes, with no re-minting.

| Endpoint                    | Function                                  | Returns                                | Edge cache        |
| --------------------------- | ----------------------------------------- | -------------------------------------- | ----------------- |
| `/api/pet/{mint}`           | [`api/pet.ts`](../api/pet.ts)             | Metaplex JSON: name, image, attributes | 30 s (token data) |
| `/api/pet/{mint}/image.svg` | [`api/pet-image.ts`](../api/pet-image.ts) | 600×600 SVG pet card                   | 30 s (token data) |

- **Data**: each request loads `/onchain/networks/solana/tokens/{mint}` (with `top_pools`) and `/tokens/{mint}/info`, and builds the pet with the same engine as the app ([`src/pet/engine.ts`](../src/pet/engine.ts)). Holder info is optional, as in the app.
- **Attributes**: Species, Rarity, Stage, Mood, the five vital stats (0–100), Traits, Accessory, Token and Token mint. Built by [`src/nft/metadata.ts`](../src/nft/metadata.ts).
- **Image**: the card ([`src/nft/card.ts`](../src/nft/card.ts)) draws the same pet art as the app, with the mood colour, name, ticker, stage and stats. Token names are escaped, and the SVG is served with a `default-src 'none'` CSP.
- **Safety**: the mint must be a valid Solana address (checked before any upstream call). Upstream calls go through the same allow-list as `/api/cg` ([`api/_lib/coingecko.ts`](../api/_lib/coingecko.ts)). Successes are cached at the edge for the token data's lifetime; errors (bad mint 400, unknown token 404, rate limit 503 with `Retry-After`) are never cached.
- **Absolute URLs** follow the request host, so preview deployments point at themselves.

### Minting

- **Program**: Metaplex Core `CreateV1`, encoded with the app's existing `@solana/web3.js` ([`src/nft/core.ts`](../src/nft/core.ts)) instead of the Umi-based client, which would add a second Solana stack to the bundle. The layout is pinned by tests against an account the Core program wrote on devnet.
- **Signing**: a fresh asset keypair is made in the browser and signs once; the connected wallet signs as payer and owner. No server-held keys.
- **On chain**: name `"{pet name} ($TICKER)"` and URI `https://{site}/api/pet/{mint}`. Rent is about 0.0023 devnet SOL.
- **Cluster**: devnet (`VITE_SOLANA_DEVNET_RPC`, default `https://api.devnet.solana.com`). Short wallets are sent to the [faucet](https://faucet.solana.com).

### Collected pets in the zoo

A Core collection account would need its authority to co-sign every mint (a server key), so Petto defines its collection by URI instead: any Core asset whose URI is a `/api/pet/{mint}` endpoint. The zoo finds them with one `getProgramAccounts` call on devnet (filtered on the asset key and owner), then shows each with its pet's live state.

## Sharing on X

Any pet can be shared from its profile ("SHARE ON X"), from `/pet/{mint}#share`, or from a collected pet in the zoo. The share sheet previews the card, lets you edit the post, and opens X's composer filled in. Nothing is posted until you press Post on X.

| Endpoint                     | Function                                      | Returns                                           | Edge cache        |
| ---------------------------- | --------------------------------------------- | ------------------------------------------------- | ----------------- |
| `/s/{mint}`                  | [`api/share.ts`](../api/share.ts)             | HTML with the pet's preview tags, then a redirect | 30 s (token data) |
| `/api/share/{mint}/card.png` | [`api/share-image.ts`](../api/share-image.ts) | 1200×630 PNG share card                           | 30 s (token data) |

- **Why a share page**: X reads `twitter:`/`og:` tags from the HTML and never runs JavaScript, so the app's own pages can't carry a per-pet preview. `/s/{mint}` serves those tags (title in the pet's mood, its quote, the PNG card) and sends people on to `/pet/{mint}` with a meta refresh. It is `noindex`.
- **Why PNG**: X doesn't show SVG previews. The card ([`src/share/card.ts`](../src/share/card.ts)) is laid out as a plain element tree and drawn with [`@vercel/og`](https://vercel.com/docs/og-image-generation) at the edge, using the app's own fonts from [`public/fonts`](../public/fonts). The pet art is the same drawing as the app and the NFT, embedded as an SVG image.
- **The post** ([`src/share/text.ts`](../src/share/text.ts)) leads with one line per mood built from the live numbers (today's change and volume when thriving, sells vs buys when sick), then a call to action, the CoinGecko credit and `#Petto #Solana`. It is measured the way X measures posts ([`src/share/xlength.ts`](../src/share/xlength.ts): links 23, emoji 2, CJK 2) and extras are dropped until it fits with the link.
- **Failures**: if the pet can't be loaded, the share page still previews (with the site image) and still redirects, and the card endpoint redirects to `/og.png`. Neither is cached, so the real card appears as soon as it can be drawn. A bad address gets a 404 page that goes home.
- **Safety**: same mint check and CoinGecko allow-list as the NFT endpoints. Token names and symbols are escaped in the HTML and clipped on the card.

## Endpoints used

All app requests go through `/api/cg/*` (Vite proxy locally, [`api/cg.ts`](../api/cg.ts) on Vercel) so the API key stays on the server. The NFT and share endpoints call CoinGecko server-side through the same allow-list.

| Endpoint                                                | Used for                  | Client cache |
| ------------------------------------------------------- | ------------------------- | ------------ |
| `/onchain/networks/solana/tokens/multi/{addresses}`     | Zoo pets (30 per call)    | 30 s         |
| `/onchain/networks/solana/tokens/{address}`             | Pet profile, token lookup | 30 s         |
| `/onchain/networks/solana/tokens/{address}/info`        | Holders, top-10 share     | 10 min       |
| `/onchain/networks/solana/trending_pools`, `/new_pools` | Adopt eggs                | 60 s         |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour`      | 24h chart                 | 5 min        |
| `/simple/price?ids=solana`                              | Habitat weather           | 60 s         |
| `/onchain/networks/solana/tokens/{address}` and `/info` | NFT metadata and card     | edge 30 s    |
| `/onchain/networks/solana/tokens/{address}` and `/info` | Share page and share card | edge 30 s    |

Live data refreshes every 60 seconds while the tab is visible. Responses are also kept in `sessionStorage`, and the edge proxy shares them for the same lifetimes.

Data by [CoinGecko API](https://www.coingecko.com/en/api).
