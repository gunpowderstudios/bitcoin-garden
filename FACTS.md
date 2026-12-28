# Facts to keep fresh (weekly check)

The Bitcoin Garden states real-world facts that go out of date. A weekly review (a scheduled task) checks each item below against its primary source, updates the page when a figure has clearly changed, and bumps the version. Anything that is a judgement call is left alone and reported instead.

Rule of thumb: always cite the source and the date a figure was published; never make a figure look newer than its source. Keep "our view, not advice" wording. Never add promises, referral links, or prices-as-advice.

| Page | Fact | Primary source to check |
|---|---|---|
| green-garden.html | Bitcoin mining electricity (138 TWh, 0.54% of global use), energy mix (renewables 42.6%, 52.4% with nuclear, gas 38.2%), emissions (39.8 Mt CO₂e), curtailed load (888 GWh), e-waste (2.3 kt), 48% survey coverage | Cambridge Centre for Alternative Finance, Digital Mining Industry Report (newer edition?) and the Cambridge Bitcoin Electricity Consumption Index |
| green-garden.html | Data-centre electricity (415 TWh in 2024, 2030 projection) and EV electricity (180 TWh in 2024) | IEA Energy and AI; IEA Global EV Outlook (newer edition?) |
| green-garden.html | The five countries named as promising for renewable mining, and "page updated" date | Check each country's claims are still accurate, and any new national mining rules or bans |
| what-is-bitcoin.html | 21 million cap, halving "roughly every four years", 100 million sats per bitcoin | bitcoin.org / protocol (next halving date; supply mined so far) |
| what-is-bitcoin.html | FCA statement: no UK crypto ATMs registered, so any are illegal | FCA website and consumer warnings |
| what-is-bitcoin.html | History items (Jan 2009, 22 May 2010 pizza, 2013 Waves Coffee ATM) | Stable history; only re-verify if challenged |
| buy-bitcoin.html | Provider fees and example (Coinbase minimum fee, Revolut rates, "checked" dates), FCA registration status of named providers | Each provider's published fee page; FCA Register |
| buy-bitcoin.html | UK tax: CGT rates and £3,000 allowance from 6 April 2026, Cryptoasset Reporting Framework from 2026 (first reports 2027) | gov.uk (HMRC cryptoassets manual, CGT rates); Autumn/Spring budget changes |
| all pages | Any country, law or regulator mentioned (UK FCA, El Salvador, bans, ETF/legal status) | Government or regulator pages; reputable news |
| data/btc-gbp-daily.csv | Saved price copy is current (a week old is fine, more is stale) | Run `node scripts/update-data.mjs`; if it updated, record the new SHA-256 and last day in `data/README.md`, run `node tests/forecast-backtest.mjs --write-validation`, then `node --test tests/*.test.js` and commit with a version bump |
| FORECAST-MODEL.md | The test table still describes the shipped model | Re-run `node tests/forecast-backtest.mjs`; if the table or the 1-year result changed materially, update the doc |

## After each review
Add one line to the log below: date, what was checked, what changed (or "no change").

## Log
- (none yet)
