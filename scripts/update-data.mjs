// Refresh the saved price file (data/btc-gbp-daily.csv) from the open dataset, only if it passes the same safety checks the website uses.
//   node scripts/update-data.mjs        (then: node tests/forecast-backtest.mjs --write-validation, update README/data notes, node --test tests/*.test.js)
// Read-only public download. No keys, no accounts.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseCSV } from '../time-machine-engine.js';
import { checkHistory, LIVE_URL } from '../price-data.js';
const out = new URL('../data/btc-gbp-daily.csv', import.meta.url);
const old = parseCSV(readFileSync(out, 'utf8'));
const res = await fetch(LIVE_URL);
if (!res.ok) throw new Error('download failed: ' + res.status);
const live = parseCSV(await res.text());
const verdict = checkHistory(live, old);
if (!verdict.ok) { console.error('Refusing to update: the downloaded file failed a safety check (' + verdict.reason + ').'); process.exit(1); }
if (live.points.at(-1).date <= old.points.at(-1).date) { console.log('Already up to date (last day ' + old.points.at(-1).date + ').'); process.exit(0); }
const text = 'Date,BTC_GBP\n' + live.points.map(p => p.date + ',' + p.price).join('\n') + '\n';
writeFileSync(out, text);
console.log('Updated to ' + live.points.at(-1).date + ' (' + live.points.length + ' days). SHA-256 ' + createHash('sha256').update(text).digest('hex'));
console.log('Now record that SHA-256 and the last date in data/README.md, regenerate forecast-validation.js, and run the tests.');
