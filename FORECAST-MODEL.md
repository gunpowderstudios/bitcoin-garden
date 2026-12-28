# Homepage forecast model (v1.14.44)

This is an educational simulator, not a calibrated forecast or an investment recommendation.

## Model
- Source: `https://raw.githubusercontent.com/typedcypher/historical-bitcoin-prices/main/data/daily_bitcoin_prices.csv` (GBP daily closes; evaluation snapshot through 2026-12-28).
- Original: sort all completed historical H-day growth ratios since the selected year, take 10/25/50/75/90 percentiles. For the homepage only, at horizons of 30 or 365 days, the new balanced model combines full-history and recent-history quantiles in equal proportions in log-return space. Recent means the latest 1,095 eligible starting calendar days whose outcomes are already known. Each blended log quantile is shifted down by half of the blended median log return (if the median is negative, it is shifted upward toward zero instead); exponentiate and scale by the entered amount. This retains the log-space spread while shrinking assumed growth toward no change. The forecast fan uses the same method for each intermediate duration. If fewer than 150 recent observations are available, fall back to full-history quantiles for that component.
- The five-year horizon and Time Machine continue to use the original historical percentiles. Too little history for a meaningful separate five-year holdout evaluation.
- The three percentages beneath the reels are measured historical frequencies against the displayed lower and upper thresholds (below / inside / above), NOT predicted probabilities. The balanced model is not constrained to cover 80% of the original sample. Its middle estimate is not necessarily the original historical median.
- A trailing 365-day arithmetic moving average is drawn on the 1Y and All historical price charts; it is not used as an extrapolated price target.

## Evaluation
Run `node tests/forecast-backtest.mjs /path/to/daily_bitcoin_prices.csv` in the repository (Node 20+). The script filters the CSV to the dated snapshot, evaluates monthly-spaced forecast origins and uses only completed windows on each origin date. Development cases have an outcome before 2023-01-01; holdout cases have origin on or after 2023-01-01 and an observed outcome by the snapshot date. Cases straddling the cutoff are excluded. The chronological split has overlapping forecast horizons, especially for one-year predictions; it is not a set of independent tests. Historical best/worst results still refer to actual historical windows, not adjusted model forecasts.

Candidate changes included zero/half drift, recent three/five-year histories, and blends. The selected blend with half drift gave the best development quantile score among these candidates on the default 2017 sample at both supported horizons, then improved the reserved holdout range scores. Evaluation metric: mean pinball loss across five log-return quantiles (lower is better); coverage alone rewards excessively wide ranges. It does not mean the model's midpoint became more accurate.

Default 2017 history:
| Horizon | Development original / balanced score | Holdout original / balanced score | Holdout inside original / balanced | Holdout middle mean absolute log error original / balanced |
|---|---:|---:|---:|---:|
| 30 days | .07096 / .06878 | .04259 / .04125 | 44/47 / 43/47 | .10462 / .10480 |
| 365 days | .29773 / .25047 | .17398 / .16183 | 36/37 / 37/37 | .50894 / .53861 |

The balanced ranges had roughly 3% and 7% lower holdout quantile loss, respectively. The median estimate's holdout absolute log error was slightly worse at both default horizons. Over-coverage (all 37 one-year outcomes inside the range) is a warning that the interval was conservative in that particular market period, not proof of future reliability. Sensitivity tests for both alternative starting years and both supported horizons also showed lower holdout quantile loss. Do not use this small, overlapping retrospective result to claim calibration, predictability or future profit. Reevaluate on genuinely new data as it becomes available.
