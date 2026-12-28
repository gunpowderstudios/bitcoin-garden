# 🌱 The Bitcoin Garden

A friendly, **simulation-only** look at Bitcoin, with prices shown in your own currency (GBP, USD, EUR, CAD or AUD). Nothing here trades, holds or touches real money, and there are no accounts, keys or sign-ins.

## Try it
Open `index.html` in a browser, or enable **GitHub Pages** (repository **Settings → Pages → Deploy from a branch → main / root**). The site is at `https://gunpowderstudios.github.io/bitcoin-garden/`.

## What's on the site
**Today's Prices** (`index.html`): the live Bitcoin price (shown in pounds by default, or in your own currency: it is picked from your browser's time zone and language, nothing is sent anywhere, and the selector overrides it) (public, key-free tickers: Kraken, then CoinGecko, refreshed about every 30 seconds while the tab is visible; if neither responds the newest daily close is shown and labelled), a chart with 1H / 24H / 1W / 1M / 1Y / All tabs, and a history-based "weather forecast" of where an amount might end up: Rainy / Middle / Sunny reels for 1 month and 1 year (a tested range), and for 5 years three real, dated stretches of history with no forecast (see `FORECAST-MODEL.md`).

**What is Bitcoin?** (`what-is-bitcoin.html`): a beginner-friendly guide to Bitcoin's origins, how the network prevents double-spending, and a few stories from its early years.

**Time Machine** (`time-machine.html`) has three tabs:
- **🚀 Forward in time** (opens first): plant (or already own) an amount today and watch three gardens grow: *Tough Times*, *Middle Ground* and *Boom Times*. They are the 10th, 50th and 90th percentile of what happened after every past planting day. History, not a prediction.
- **🦖 Back in time**: buy once on a past date and hold to the newest price. One purchase, one fee, no selling.
- **✂️ Pruning**: plant today, choose a pruning level (tree worth ×1.5, ×2, ×3 or ×5 what you planted) and a horizon. Each time the tree reaches that level, a coin is pruned: what you planted is sold and kept in your pocket (fees included). It replays that rule from every past planting day, plays the three representative stretches, and compares pruning with simply holding, including how often pruning came out ahead. Holding usually wins in Bitcoin's history, and the page says so.

**The plant.** A shoot, then a small tree (pot worth 1.2× what you planted), then an oak (2×). Growth follows the value of the pot, never the calendar; a losing pot droops. Milestone coins ripen at 1.1×, 1.25×, 1.5×, 2×, 3×, 5×, 10× and 25× and drop to the ground. In Pruning, each coin is one really pruned. Animations respect `prefers-reduced-motion`; optional synthesised sound (Web Audio, no audio files) is on by default once the visitor first clicks.

## Safety and privacy
**This site does not trade real money.** Never enter a login, key, password, wallet address or account number into it. It has no private exchange connection, server, analytics or credential storage. Never put API keys into this repository, browser JavaScript, a screenshot or an AI chat. Real automated trading would need a secure private backend and a restricted key with no withdrawal permission; **do not add real trading to this static site.**

## Important limitations
- Prices are daily closes from a third-party GBP archive (`typedcypher/historical-bitcoin-prices`, GPL-3.0, from 2012). The live file is checked against the committed copy `data/btc-gbp-daily.csv` (see `data/README.md`); if the live file is unreachable or fails the check, that copy is used and the page says so. Prices are never invented, and pre-2014 prices are thin.
- A daily close is not proof an order could have filled. Fees are estimates; tax, slippage and outages are ignored.
- Overlapping windows and the early-years bias in the history are stated on the page. Past results do not predict future ones.
- Not an HMRC capital-gains calculation, and not investment advice.

## Code layout
Plain ES modules, no build step. Pure logic is unit tested (`npm test` in the repository root, Node 22): `time-machine-engine.js` (simulation: `hold`, `cashin`, plus an unused legacy `grow` rule; plant stages and coins), `forecast-engine.js` (percentile forecasts, the balanced range, real five-year stretches and `cashInForecast`), `forecast-validation.js` (generated test results shown on the page), `price-data.js` (live download plus safety check and saved copy), `live-price.js`, `price-ranges.js`. Page code: `garden.js` (Today's Prices), `time-machine.js`, `time-machine-plant.js`, `time-machine-race.js`, `time-machine-sound.js`. Bump the version in `version.json`, `package.json`, `bot/package.json`, `VERSION`, the HTML version tags, every `?v=` import query and the line below together; `tests/version-consistency.test.js` fails if any of them disagree. Check the forecast with `node tests/forecast-backtest.mjs` (offline, uses `data/`).

Version: **1.15.2** (displayed in the app from `version.json`).

## Sharing
Share the GitHub Pages link; each visitor runs their own simulation in their own browser.

## Cloudflare simulation Worker
`cloudflare/` holds the separate, owner-only paper-trading Worker (five-minute public Kraken price check, SQLite-backed Durable Object, virtual trades only, cannot place real orders). It imports only `bot/engine.js`, is independent of the site code above, and was not changed in v1.14.3. See `cloudflare/README.md`.

## Owner-only simulation dashboard
After deploying the new Worker, open `https://bitcoin-grower-bot.tim-c02.workers.dev/dashboard` to view persistent virtual balances, decisions and trades. Protect the Worker using Cloudflare Access (All traffic). Public GitHub Pages is a separate, browser-only demo for friends, not this owner dashboard. No live trading is supported.

## Monitoring (Cloudflare dashboard)
Protected Cloudflare dashboard adds up to seven days of stored price/portfolio snapshots, a progress indicator and up to 100 virtual trades. Real trading remains disabled.

## Navigation and future gardens
The public GitHub Pages app and Access-protected Cloudflare dashboard now have matching Demo Garden / My Garden navigation. This is navigation, **not a shared login or shared datastore**. Demo runs locally only while the browser tab is open and resets on reload; the single private Cloudflare Durable Object `simulation-v1` runs independent virtual checks. Do not place Cloudflare state or Kraken keys in the public app.

Future multi-user requirements: independently authenticated identities, separate per-user Durable Object IDs derived server-side from verified identity (never untrusted query strings), independent per-user budgets and rules, admin/owner isolation, rate limits, lifecycle and deletion, audit logging, and server-side authorization on every private endpoint. Each future live trader should initially own their own private deployment and restricted exchange keys in a secret store; never expose or share keys through GitHub or browsers. Do not implement shared live trading without security and regulatory review.

## Release notes (short)
- **1.15.2** Percentages back under the reels, taken from the engine. **1 month / 1 year:** each reel now says what its place in our range means: Rainy "about a 10% chance of ending up here or lower", Middle "about 50% above, 50% below", Sunny "about a 10% chance of ending up here or higher" (the 10th/50th/90th places the range is built on, not odds of that exact figure). The tested line also shows how often real results fell below Rainy and above Sunny (new `below` counts in the generated `forecast-validation.js`) against the 10% aim. **5 years:** still no percentages (about one separate stretch of history); the reel intro says so. **Versions:** 1.15.1 (another agent) left some files on 1.15.0 and the README out of step; all are 1.15.2 again, enforced by the version test.
- **1.15.0** Statistical-honesty review of the forecast (see `FORECAST-MODEL.md`). **Forecast:** five years no longer shows percentile ranges or "99% higher": it shows three real, dated stretches of history and says it is not a forecast; the reel "% chance" labels are gone (they counted raw history against adjusted thresholds); 1-month and 1-year text now says what the range is (Rainy ≈ low end, Sunny ≈ high end, aimed at 8 in 10) and shows how the range did in a rolling test across every year, not just 2023–26; results box labels raw-history numbers as raw. **Model:** the balanced model is kept after testing alternatives (volatility benchmark, ensemble) on every year with confidence intervals: none was provably better, so nothing was swapped. **Data:** the committed saved copy `data/btc-gbp-daily.csv` now exists (the old fallback pointed at a missing file); the live file is safety-checked against it and the saved copy is used if the live one is unreachable, short, future-dated or rewrites the past; `scripts/update-data.mjs` refreshes it. **Versions:** all version numbers were out of step (1.14.35 in places, 1.14.47 in others, mixed `?v=`); everything is 1.15.0 and `tests/version-consistency.test.js` keeps it so. **Tests/docs:** three tests that were already failing on main were fixed (describe wording, version, public price endpoints); new tests for data, checks, validation and versions; the backtest is now offline and rolling. Versions 1.14.36 to 1.14.47 (made by another agent) have no separate notes here; their changes are in the git history.
- **1.14.35** December 2026 facts refresh: updated energy comparisons, UK tax reporting dates, clearer historical simulation wording and word-boundary news excerpts.
- **1.14.3** Tidy-up, no interface changes: removed the retired gardener, the old Grower strategy's hidden settings and the compare toggle from the site; fixed leftover wording; refreshed the browser tests and this README.
- **1.14.34** Slot-machine sound replaced with the longer take (slots2), same timing.
- **1.14.33** New slot-machine sound (your second recording, used whole); reels now stop at 2.2s, 3.0s and 3.8s to match it.
- **1.14.32** Predict reels now play a slot-machine sound (your recording, trimmed to 3 seconds), with a Sound on/off button; skipped for reduced motion.
- **1.14.31** Predict button: three slot-machine reels spin and land on the rainy-day, middle and sunny-day outcomes for the chosen amount and time.
- **1.14.30** Sharper search titles and descriptions for Time Machine, What is Bitcoin and Bitcoin News.
- **1.14.29** Home page title now leads with "A Bitcoin Predictor Based on Real Historical Data" (search results); the What is Bitcoin description mentions it too.
- **1.14.28** "Read this page to me" now uses the Alba voice (Piper) from the Chapter & Verse reader, running on the reader's device (one-off ~60 MB download; credit: ALBA dataset, University of Edinburgh, CC BY 4.0); falls back to the browser voice if it can't start.
- **1.14.27** Plain-words answer to "What is the difference between crypto, coins and Bitcoin?".
- **1.14.26** "Should I buy other crypto?": our view, in plain words, in the beginner guide and on Buying & Taxes.
- **1.14.25** "Will someone steal my Bitcoin?": eight plain steps on Buying & Taxes and a question in the beginner guide.
- **1.14.24** The AI myth now covers hacking too.
- **1.14.23** Myths and facts: added "Clever AI will destroy Bitcoin".
- **1.14.22** A "Myths and facts" section in the beginner guide.
- **1.14.21** Home page description and sharing text now lead with "A Bitcoin predictor based on real historical data".
- **1.14.20** Simpler explanations for beginners: a village-notebook analogy ("The Bitcoin Kindergarten"), everyday-words notes on each step, a Big words glossary, common questions, a Stay scam-safe checklist, and bigger-text and read-aloud buttons on the guide pages.
- **1.14.19** The display currency is picked automatically from the visitor's browser (time zone, then language region): GBP, USD, EUR, CAD or AUD. A saved choice in the selector always wins. Wording now says "your currency".
- **1.14.18** The Gunpowder Studios footer link goes to the Apps page on every page (What is Bitcoin? gets the footer too).
- **1.14.17** Bigger 1200×630 sharing image and a calmer home page title.
- **1.14.16** SEO for bitcoingarden.co.uk: canonical links, Open Graph and Twitter tags, structured data, `sitemap.xml` and `robots.txt`.
- **1.14.15** Bitcoin News shows the daily top stories to everyone on opening; the button fetches the very latest from live feeds. The job now runs once a day.
- **1.14.14** Bitcoin News cards show the story's featured image (linked to the story; hidden if it fails to load).
- **1.14.13** Bitcoin News stories are published by the hourly Action to a one-commit `news-data` branch (overwritten each run), so `main` gets no news commits.
- **1.14.12** Bitcoin News waits for a big "Show me the news" button before loading.
- **1.14.11** Bitcoin News is now fed by a news file, refreshed once a day (about 07:00) by a GitHub Action (`.github/workflows/news.yml`, `scripts/fetch-news.mjs`) from public RSS feeds (CoinDesk, Cointelegraph, Bitcoin Magazine, Decrypt); the live feeds remain a fallback. Headline, link and a short summary only.
- **1.14.10** Version badge moved to the top right of every page header.
- **1.14.9** Bitcoin News tries a second free feed (CryptoCompare) when the first is down.
- **1.14.8** Added the What is Bitcoin? beginner guide.
- **1.14.7** Back in time quick dates are in date order (1 week, 1 month, 1 year, 5 years, very start); 2017, 2020 and 2022 removed.
- **1.14.6** Back in time shows the facts straight away: what your amount, planted on the chosen day, would be worth at the newest price (price then and now, Bitcoin owned, multiple). The animated journey is still below.
- **1.14.5** Back in time: quick date choices for 1 week, 1 month and 1 year ago.
- **1.14.2** Third tab renamed **Pruning**; coins are orange Bitcoin coins with a stem and leaf.
- **1.14.1** The third tab looks forward from today rather than back.
- **1.14.0** Third Time Machine tab added (then called Cash in).
- **1.13.x** Simpler friendlier garden: flat 2D shoot / small tree / oak; milestone coins; Forward in time opens first with Tough Times / Middle Ground / Boom Times; Back in time became a single buy-and-hold; plain-English forecast legend; "(or already own)" wording; version numbers and `?v=` cache-busters kept in step.
- **1.11.x** Today's Prices with chart range tabs; footer; Just hold.
- **1.9–1.10** Today's Prices forecast; sound on by default.
- **1.8** Time Machine introduced.
- **1.6–1.7** Cloudflare dashboard monitoring and shared navigation (the dashboard still says "Playground" in its nav; left alone).

## v1.14.4 · Bitcoin Chatter
Added a third public navigation tab after Time Machine. Displays up to 12 latest Bitcoin headlines from a public no-key, CORS-capable third-party news feed, linking to original publishers, with graceful failure handling. No Cloudflare deployment or trading logic changes.
