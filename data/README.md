# Saved price history

`btc-gbp-daily.csv` is a saved copy of the daily Bitcoin price in pounds (BTC/GBP), one row per day, oldest first.

- **Why it exists:** the website downloads the live file first. If that download fails, or the live file fails a safety check (see `checkHistory` in `price-data.js`), the site uses this copy instead. It is also what the tests and `tests/forecast-backtest.mjs` run on, so they work offline.
- **Source:** the open "historical-bitcoin-prices" dataset by typedcypher (`data/daily_bitcoin_prices.csv`, GPL-3.0 licence), built from Kaggle Bitcoin price data and converted to pounds with daily exchange rates. Only the `Date` and `BTC_GBP` columns are kept here.
- **Last day in this file:** 2026-12-28
- **SHA-256:** `07a14660f376eb3e0e6bfcf4441a177bd1f992158b654fc03c8700b24a2dd172`
- **Refreshing:** `node scripts/update-data.mjs`, then record the new SHA-256 and last day above, run `node tests/forecast-backtest.mjs --write-validation`, then `node --test tests/*.test.js`. The weekly fact check does this.

If the file is more than a week old the page says so under "Where the prices come from".
