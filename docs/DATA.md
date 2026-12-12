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

## Tips and actions from posts (Blinks)

Every pet is a [Solana Action](https://solana.com/docs/advanced/actions), so a post that links to it can be a **Blink**: Blink-aware wallets and extensions unfold the link into the pet's card with buttons, and people act without leaving the post. Like the NFTs, it all runs on devnet.

| Endpoint                            | Function                                        | Returns                                                  | Cache     |
| ----------------------------------- | ----------------------------------------------- | -------------------------------------------------------- | --------- |
| `/actions.json`                     | [`public/actions.json`](../public/actions.json) | Which site paths have an Action behind them              | 5 min     |
| `GET /api/actions/pet/{mint}`       | [`api/action.ts`](../api/action.ts)             | The pet's card and buttons (`ActionGetResponse`)         | edge 30 s |
| `POST /api/actions/pet/{mint}?do=…` | [`api/action.ts`](../api/action.ts)             | A transaction for the fan to sign (`ActionPostResponse`) | none      |
| `GET /api/pet/{mint}/fans`          | [`api/fans.ts`](../api/fans.ts)                 | The pet's fan wall                                       | edge 15 s |

- **Which links unfold**: `actions.json` maps `/pet/*` and `/s/*` to the pet's Action, so the share link posted to X is the Blink. Anyone can also open it on [dial.to](https://dial.to) from the share sheet ("TRY IT") or the fan wall. X shows Blinks only through clients that support them, and only for Actions registered with Dialect's registry.
- **The card** is the pet's live PNG share card, the title in its mood, what it would say right now and today's move, volume and liquidity.
- **Buttons**: _Cheer_ (free, only the network fee), _Tip 0.01 / 0.05 / 0.1 SOL_, _Tip_ any amount from 0.001 to 5 SOL, and _Collect as NFT_. A ghost takes a flower or a keepsake NFT, never tips. After the transaction lands, the Blink swaps to the pet thanking the fan in its own voice.
- **The transactions** ([`src/actions/transactions.ts`](../src/actions/transactions.ts)) are built on the server with a fresh devnet blockhash and signed only by the fan, who pays. Each one sends to the **tip jar** (a Petto devnet wallet, `PETTO_TIP_JAR` to change it): the tip itself, or zero lamports for a cheer or collect. Each carries a memo signed by the fan, `petto:1:{cheer|tip|collect}:{mint}`. A collect also mints the Core NFT exactly like the app; its one-off asset keypair signs on the server and is thrown away. No server key holds anything.
- **The fan wall** ([`src/actions/feed.ts`](../src/actions/feed.ts)) reads the jar's last 300 transactions on devnet, keeps those whose memo names the pet, and checks up to 25 of them on chain before they count: the transaction succeeded, carries the memo and really sent to the jar. The fan is the wallet that signed the transfer, and a tip counts the lamports that moved, never what a memo claims. It shows cheers, SOL tipped, fans, today's count, the biggest tipper and the latest eight, each linked to the explorer.
- **The app uses the same Action**: the fan wall's CHEER and TIP buttons POST to the pet's Action and sign what comes back ([`src/actions/client.ts`](../src/actions/client.ts)), so the app tests the Blink every time it's used.
- **Headers**: every answer, errors and preflights included, carries open CORS, `X-Action-Version: 2.4` and `X-Blockchain-Ids` for devnet. Bad input is a 400 with `{ "message": … }` that the Blink shows; a pet that can't load keeps its card with the buttons off.
- **The chat** knows the fan wall too: "who cheered you?", "how much did people tip you?".

## Memory and the diary

Every pet remembers its last 30 days ([`src/pet/history.ts`](../src/pet/history.ts)). The profile loads the token's daily candles for its main pool and CoinGecko's holder chart in parallel, and rebuilds each day:

- **Price and move**: the day's close, against the previous close.
- **Mood**: from the day's move and volume, with the same volume scale as HUNGER. A fall of 15% or more is a sick day, under about $1.8K of volume is a hungry day, and a rise of 10% or more on busy volume is a thriving day. The rest are happy. Liquidity and buy/sell counts only exist for today, so past days are never critical or ghosts.
- **Stage**: today's market cap scaled by that day's price, against the usual thresholds.
- **Holders**: the last holder count on or before that day. CoinGecko skips some days.

From those days come the moments worth remembering: the best and worst day (a move of 5% or more), the latest new high after the first week, the biggest feast and the quietest day, evolving or shrinking a stage, and holder milestones (100, 500, 1,000 … 1,000,000). The diary shows today's line, then the five latest moments, dated. A strip of 30 squares shows each day's mood.

Sample pets, and pets without a pool, get a steady made-up month that ends at today's price, labelled "sample month".

## The pet chat

The chat ([`src/pet/talk/`](../src/pet/talk)) answers only from the token's data, the pet's 30-day memory and the rules on this page. Nothing is generated by a language model, so it can't make numbers up.

- **Topics**: about 25, from "why do you feel like this?", "who cheered you?", "what would cheer you up?" and "what does health mean?" to price, market cap, liquidity, volume, buys and sells, whales, holders, best and worst days, streaks, evolving, age, traits, the weather and memories. Keywords allow for typos ("liquidty", "holdrs"). Requests for advice ("should I buy?") are always refused first.
- **Time**: "today", "yesterday", "this week", "this month", "last 3 days", "on Dec 3", "last Monday" and "4 days ago" are answered from the memory. A day past the last 30 says so.
- **Why and what would help**: the pet names the rule behind its mood (thin liquidity, a big fall, mostly sells, little volume) with the numbers, and what would have to change, for example "liquidity above $11K (now $5K)".
- **Follow-ups**: "why?", "tell me more" and "and yesterday?" carry on from the last answer. A question with two topics ("price and holders?") gets both, in the order asked.
- **Where it came from**: under each answer, "Based on" lists the data used: live market numbers, 24h buys and sells, holder count, top-10 share, the 30 daily candles, the holder chart, SOL's price, the fan wall, or Petto's rules.
- **Voice**: each species has a few sounds and actions in its personality ("_wags tail_", "Mrrp.", "Ribbit!"). They open about one reply in three, chosen deterministically, and unwell pets drop the bouncy ones.
- **Memory of the conversation**: the chat is kept for the tab session, so a reload doesn't wipe it.

## Seasons and leaderboards

A season is a calendar month in UTC; Season 1 is December 2026 ([`src/season/calendar.ts`](../src/season/calendar.ts)). Points only count what happened inside the season, so every pet starts each month from zero. The rules live in [`src/season/score.ts`](../src/season/score.ts):

| Part       | Rule                                                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Good days  | Every day of the season scores by its mood from the 30-day memory: thriving 30, happy 20, hungry 5, sick 0                             |
| Glow-up    | From the season's first daily close to its last: 2 points per % up, capped at 300; a fall costs 1 point per %, down to −100            |
| Milestones | Evolving +100 (once a season, so a pet bobbing across a stage line can't farm it), a new monthly high +50, each holder milestone +75   |
| Fans       | Each cheer +10, tip +25 and collect +50 sent from the pet's Blink or fan wall, checked on devnet exactly like the fan wall checks them |

A total never goes below zero. Equal points share a rank (1, 2, 2, 4); the bigger glow-up goes first within a shared rank.

**Who is on the board.** [`api/season.ts`](../api/season.ts) (an Edge Function) builds the board: every pet that got a cheer, tip or collect this season, then today's trending Solana pools, up to 20 pets. So a single cheer puts any pet on the board. Each pet is scored from its pool's daily candles (`ohlcv/day`, 31 days), the same ones its memory uses. The board is shared at the edge for ten minutes, so CoinGecko sees at most about 22 requests per ten minutes however many people look.

**Trainers.** The same function reads the tip jar's devnet history for the season (up to 1,000 signatures, 200 checked actions) and ranks each wallet by the points its actions gave pets, ties going to the bigger tipper. Each trainer row names the pet they backed most. If devnet is busy, the pets board still loads and trainers come back on the next refresh.

**On a pet's profile.** A ranked pet's season card and chat quote the board's own numbers. A pet off the board is scored in the browser from its 30-day memory and this season's fan counts (the fan wall reports them apart), so its points can include holder milestones the board doesn't fetch.

Without a CoinGecko key the app shows a sample season: the sample pets scored by the same rules from their made-up months, with no trainers.

## The browser extension

The extension (in [`extension/`](../extension), Manifest V3 for Chrome, Edge, Brave and Arc) shows pets on the sites people already use: X, DEX Screener, Birdeye, Solscan, pump.fun, CoinGecko and GeckoTerminal. It runs nowhere else, and each site can be switched off from its popup.

**Finding tokens.** The content script reads the page's text and links:

- **Mints:** any whole base58 word of 32 to 44 characters that decodes to 32 bytes. Programs and quote tokens (SOL, USDC, USDT) are skipped. Links to token pages on explorers and launchpads count too, so a shortened `Dez…263` link still gets its pet.
- **$TICKERs:** cashtags like `$BONK`, but not prices (`$5`), money or chains (`$USD`, `$SOL`). A ticker becomes a pet only if exactly one mint is known for it. Sources are tried from the most to the least trusted, and the first that knows the symbol decides: your watchlist, a short list of long-standing tokens, pets already found on the page, then today's trending pools. If that source knows two mints, there is no badge: a wrong pet is worse than none.
- **Token pages:** a pump.fun coin, a Birdeye or Solscan token, or a DEX Screener or GeckoTerminal pair puts the pet in the page's corner. A pair is turned into its base token with the pool endpoint.

Editors (like X's compose box), form fields and code are never read. A badge only appears once a real pet comes back, so wallets and programs never get one.

**Fetching pets.** Every request comes from the extension's service worker and goes to Petto's public endpoints only: `/api/pet/{mint}` (the same live JSON a collected pet's NFT points at), and `/api/cg` for pools and trending pools. No key is in the extension. The worker:

- asks for each pet once, however many tabs and badges want it, and keeps it for 60 s (the edge cache's lifetime). Addresses that aren't pets are remembered for 30 minutes.
- runs at most 3 requests at a time and gives up on any that takes over 8 s.
- after a rate limit, pauses **every** request until `retry-after` has passed (30 s if missing, 5 minutes at most).
- while paused or failing, shows the last pet it saw for up to 30 minutes, marked as the last check-up (dashed border). With nothing to show, a token page's corner says the pet is napping and tries again, after the rate limit or a minute later.

Each page looks up at most 40 mints and shows at most 60 badges.

**What is stored.** Only the popup's switches and your watchlist (up to 30 pets), in `chrome.storage.sync`. The extension keeps no history of the pages you visit, and sends nothing but the mints it finds.

**Building it.** `pnpm ext:build` bundles it into `extension/dist` for _Load unpacked_. `pnpm ext:build --origin http://localhost:5173` points a build at `pnpm dev`.

## Endpoints used

All app requests go through `/api/cg/*` (Vite proxy locally, [`api/cg.ts`](../api/cg.ts) on Vercel) so the API key stays on the server. The NFT and share endpoints call CoinGecko server-side through the same allow-list.

| Endpoint                                                      | Used for                  | Client cache |
| ------------------------------------------------------------- | ------------------------- | ------------ |
| `/onchain/networks/solana/tokens/multi/{addresses}`           | Zoo pets (30 per call)    | 30 s         |
| `/onchain/networks/solana/tokens/{address}`                   | Pet profile, token lookup | 30 s         |
| `/onchain/networks/solana/tokens/{address}/info`              | Holders, top-10 share     | 10 min       |
| `/onchain/networks/solana/trending_pools`, `/new_pools`       | Adopt eggs                | 60 s         |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour`            | 24h chart                 | 5 min        |
| `/onchain/networks/solana/pools/{pool}/ohlcv/day`             | 30-day memory and diary   | 5 min        |
| `/onchain/networks/solana/tokens/{address}/holders_chart`     | Holders over 30 days      | 1 h          |
| `/simple/price?ids=solana`                                    | Habitat weather           | 60 s         |
| `/onchain/networks/solana/tokens/{address}` and `/info`       | NFT metadata and card     | edge 30 s    |
| `/onchain/networks/solana/tokens/{address}` and `/info`       | Share page and share card | edge 30 s    |
| `trending_pools`, `tokens/multi` and `pools/{pool}/ohlcv/day` | Season board              | edge 10 min  |
| `/onchain/networks/solana/tokens/{address}` and `/info`       | Extension badges and card | 60 s         |
| `/onchain/networks/solana/pools/{pool}`                       | Extension, pair pages     | 1 day        |
| `/onchain/networks/solana/trending_pools`                     | Extension, $TICKERs       | 10 min       |

Live data refreshes every 60 seconds while the tab is visible. Responses are also kept in `sessionStorage`, and the edge proxy shares them for the same lifetimes. Adopt shows one egg per token: CoinGecko can list a token trending in two pools twice, so the first (higher-ranked) pool wins.

### When data won't load

Lists fall back to sample data rather than an empty page: the zoo with no wallet, the eggs, the season board. Each says so in a banner. A pet page never does: only the sample pets have a stand-in, so any other address that fails to load gets an error that says why ([`src/lib/petError.ts`](../src/lib/petError.ts)):

| Cause                                              | What the page says         | Try again? |
| -------------------------------------------------- | -------------------------- | ---------- |
| Not 32–44 base58 characters                        | That isn't a token address | No         |
| CoinGecko answers 404 (no Solana pool yet)         | We couldn't find this pet  | No         |
| CoinGecko answers 429, or the network/server fails | This pet is napping        | Yes        |

### Wallet balances

The zoo reads the connected wallet's SPL Token and Token-2022 balances on mainnet with `getTokenAccountsByOwner`. Public mainnet RPCs refuse that call from a browser: `api.mainnet-beta.solana.com` answers 403 to any request with an `Origin` header, and publicnode blocks the method. So the browser posts it to [`api/rpc.ts`](../api/rpc.ts), which forwards only that read to `SOLANA_RPC` (server-side, comma-separated, default the public endpoint). `VITE_SOLANA_RPC` and `VITE_SOLANA_RPC_FALLBACKS` can name RPCs that allow browser calls; the proxy is always tried last.

Data by [CoinGecko API](https://www.coingecko.com/en/api).
