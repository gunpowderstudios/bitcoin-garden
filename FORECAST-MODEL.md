# Forecast model (v1.15.2)

This is an educational simulator, not a calibrated forecast or an investment recommendation. Where evidence is thin, the site says so and shows less, not more.

## What the page shows
| Horizon | What the reels show | Method |
|---|---|---|
| 1 month, 1 year | **Rainy / Middle / Sunny**: the low, middle and high values of a range for the amount planted | The "balanced" range (below) |
| 5 years | The same three reels, but each is a **real, dated stretch of history** (for example "Jan 2018 to Jan 2023"), picked at the 10th / 50th / 90th place of the real five-year results | **History only, no forecast.** Only about one separate five-year stretch exists (about two since 2014), so no range can be tested |

The reels briefly dropped their "% chance" labels in 1.15.0. From 1.15.2 they are back as the shares the range is built on (about 10% at or below Rainy, 50% above Middle, 10% at or above Sunny), for 1 month and 1 year only, with the tested tail rates shown beside them. The old percentages (removed in 1.15.0) counted raw history against thresholds the model had already adjusted, so they could not be read as odds (for the 1-year, 2017 default they read roughly 7% / 73% / 20%, while the real test hit-rates were different).

## The balanced range (1 month, 1 year)
- Source: the daily BTC/GBP file in `data/` (see `data/README.md`), checked against the live file.
- Take every completed historical stretch of the chosen length that starts on or after the chosen year ("history since": 2014, 2017 default, 2020). Compute the 10/25/50/75/90th percentiles of log growth for **all** of them and for the **latest 1,095 starting days**; average the two sets of log percentiles; then shift all five down by **half of the blended median log growth** (towards "no change"), exponentiate, and scale by the amount.
- The shift exists because the history contains Bitcoin's boom years. Half is a judgement, not a fitted constant: the sensitivity test showed 0.5 to 0.75 score about the same, so no sharper value is claimed.
- Rainy ≈ 10th, Middle ≈ 50th, Sunny ≈ 90th. We **aim** for about 8 in 10 real outcomes between Rainy and Sunny. The page shows how often that happened in the test below.
- Results box: the headline, middle and range are the adjusted model. "Higher in N of every 100" and "best/worst past period" are **raw history** and are labelled that way.

## How it is tested (every year, not one holdout)
`node tests/forecast-backtest.mjs` (offline; add `--write-validation` to regenerate `forecast-validation.js`, which feeds the sentence on the page).
- Rolling monthly forecast dates across all available years. Each forecast uses **only prices up to that date**; it is then scored against what really happened.
- Score: mean pinball (quantile) loss over five log-growth percentiles (lower is better; coverage alone would reward very wide ranges).
- Uncertainty: 95% moving-block bootstrap interval on the loss difference against "balanced" (seeded). `*` marks an interval that excludes zero.
- Windows overlap heavily: about 11, 8 and 5 separate years sit behind the 2014, 2017 and 2020 one-year lines. These are **not** independent tests.

Models compared: **historical** (the original percentile range), **balanced** (homepage), **volatility** (benchmark: zero growth, normal shape, scaled by the last 365 days' daily volatility) and **ensemble** (balanced and volatility averaged). Loss differences are "model minus balanced", so negative means better than balanced.

| History since | Horizon | Forecast dates | Balanced: real results inside Rainy–Sunny | Balanced loss | historical − balanced | volatility − balanced | ensemble − balanced |
|---|---|---:|---|---:|---|---|---|
| 2014 | 1 month | 152 | 0.82 (124/152) | 0.0549 | +0.0001 [-0.0006, +0.0010] | +0.0002 [-0.0014, +0.0017] | -0.0002 [-0.0011, +0.0005] |
| 2014 | 1 year | 129 | 0.74 (95/129) | 0.2878 | +0.0348 [-0.0010, +0.0748] | -0.0017 [-0.0558, +0.0436] | -0.0098 [-0.0343, +0.0113] |
| 2017 | 1 month | 115 | 0.87 (100/115) | 0.0576 | +0.0018 [-0.0005, +0.0041] | -0.0003 [-0.0029, +0.0029] | -0.0006 [-0.0019, +0.0009] |
| 2017 | 1 year | 93 | 0.91 (85/93) | 0.2059 | +0.0349 [-0.0093, +0.0872] | +0.0019 [-0.0383, +0.0396] | -0.0128 [-0.0292, +0.0041] |
| 2020 | 1 month | 79 | 0.80 (63/79) | 0.0504 | +0.0009 [-0.0014, +0.0034] | -0.0014 [-0.0034, +0.0005] | -0.0009 [-0.0019, +0.0000] |
| 2020 | 1 year | 56 | 0.84 (47/56) | 0.2488 | +0.0938 [+0.0088, +0.2024] * | -0.0794 [-0.2124, +0.0198] | -0.0643 [-0.1312, -0.0185] * |

Reading it:
- The balanced range scores better than the original historical range in all six rows, but the difference is clearly separate from zero (`*`) in only one (2020, one year, the thinnest sample). It is a consistent small edge, not a proven one.
- Inside-range rate for the balanced range runs from about 74% to 91% against an aim of 80%: broadly honest, sometimes too wide, and clearly dependent on which years are in the sample.
- A very simple volatility model scores about the same as the balanced range at both horizons, but at 1 year its own 80% range holds only 56–71% of results, so it is too narrow.
- **Adoption rule (written before the run):** replace the homepage model only if the candidate is no worse in all six rows and its interval excludes zero in at least half of them. The ensemble was lower in all six but excluded zero in only one, so it was **not adopted**. The model was left unchanged rather than swapped on a result that is not provable. Revisit as data grows.

## An earlier, narrower test
v1.14.44 judged the model on one holdout (forecast dates from 2023, about 36–48 monthly dates, about 3 separate years, all in one rising market) after trying several variants. That holdout still said 100% of one-year outcomes fell inside the range and no outcome beat the 75th percentile. That is a sign the range was wide in that period, not proof of calibration. It is superseded by the rolling test above.

## Data
- `data/btc-gbp-daily.csv`: committed copy (source, licence, checksum and refresh steps in `data/README.md`). Tests check it is gap-free, ordered and matches its recorded checksum.
- On every page load the live file is downloaded and compared with the saved copy (`checkHistory` in `price-data.js`). It is used only if it has enough rows, no future dates, no lost history, and past prices that agree with the saved copy (median within 2%, 99% of days within 10%). Otherwise the saved copy is used and the page says why. A good copy is cached in the browser for up to an hour.
- Known limits: one third-party dataset built from a Kaggle price feed and converted to pounds with daily exchange rates (so GBP moves are inside the returns); 32 days of identical consecutive prices in 2012–2015 (outside the default history); pre-2014 prices are thin and excluded by every history choice.

## What this cannot tell you
- Bitcoin is one asset that survived and grew, observed after it became famous. Its past is not a random draw from "all possible futures".
- Volatility has fallen a lot since the early years and may keep changing.
- With about 9 separate years of one-year history, the 10th and 90th percentiles are close to the most extreme few results seen.
- Fees, tax and costs are ignored.
- Do not use this to claim calibration, predictability or future profit. Re-run `tests/forecast-backtest.mjs` as new data arrives.
