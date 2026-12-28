// Rolling-origin evaluation of the homepage forecast ranges. Uses ONLY the data file in this repo by default, so it runs offline.
//   node tests/forecast-backtest.mjs [path/to/csv] [--write-validation]
// For every monthly forecast date since each "history since" choice, a forecast is made using prices up to that date only,
// then scored against what really happened. Models compared (all use the same dates):
//   historical  the original range (percentiles of past growth)
//   balanced    the model on the homepage (full + recent history, half the growth removed)
//   volatility  benchmark: zero growth, normal-shaped, scaled by the last 365 days' daily volatility
//   ensemble    average of balanced and volatility (tested, NOT adopted)
// Score = mean pinball (quantile) loss over the 10/25/50/75/90 percentiles, in log-growth terms; lower is better.
// Uncertainty = 95% moving-block bootstrap interval on the loss difference against "balanced" (seeded, reproducible).
// Windows overlap heavily, so these are NOT independent tests: ~9 separate years sit behind each one-year result.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseCSV, dayNumber } from '../time-machine-engine.js';
import { forecast, FORECAST_PERCENTILES, MIN_SAMPLES } from '../forecast-engine.js';

const args = process.argv.slice(2), write = args.includes('--write-validation');
const file = args.find(a => !a.startsWith('--')) || new URL('../data/btc-gbp-daily.csv', import.meta.url).pathname;
const { points } = parseCSV(readFileSync(file, 'utf8'));
const lastDate = points.at(-1).date;
const P = FORECAST_PERCENTILES.map(p => p / 100), Z = [-1.2815516, -0.6744898, 0, 0.6744898, 1.2815516];
const lp = points.map(p => Math.log(p.price));
const pin = (obs, q) => q.reduce((s, x, j) => s + (obs >= x ? P[j] * (obs - x) : (1 - P[j]) * (x - obs)), 0) / q.length;
function volatility(i, L = 365) { // sample std-dev of the last L daily log changes ending at i
  const a = Math.max(1, i - L + 1); let n = 0, m = 0, s = 0;
  for (let k = a; k <= i; k++) { const r = lp[k] - lp[k - 1]; n++; const d = r - m; m += d / n; s += d * (r - m); }
  return Math.sqrt(s / (n - 1));
}
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function bootstrap(diffs, block, B = 2000, seed = 12345) {
  const r = rng(seed), n = diffs.length, nb = Math.ceil(n / block), out = [];
  for (let b = 0; b < B; b++) { let s = 0, c = 0; for (let k = 0; k < nb; k++) { const st = Math.floor(r() * n); for (let j = 0; j < block && c < n; j++, c++) s += diffs[(st + j) % n]; } out.push(s / n); }
  out.sort((x, y) => x - y); return [out[Math.floor(B * 0.025)], out[Math.floor(B * 0.975)]];
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

const SINCE = ['2014-01-01', '2017-01-01', '2020-01-01'], HORIZONS = [30, 365];
const results = [], validation = {};
for (const since of SINCE) for (const h of HORIZONS) {
  const history = points.filter(p => p.date >= since), hl = history.map(p => Math.log(p.price));
  const rows = { historical: [], balanced: [], volatility: [], ensemble: [] }, origins = [];
  for (let i = h + MIN_SAMPLES - 1; i + h < history.length; i += 30) {
    const origin = history[i], outcome = history[i + h];
    if (dayNumber(outcome.date) - dayNumber(origin.date) !== h) continue;
    const obs = hl[i + h] - hl[i], known = history.slice(0, i + 1), gi = points.findIndex(p => p.date === origin.date);
    const q = {};
    for (const m of ['historical', 'balanced']) { const f = forecast(known, { since, horizonDays: h, method: m, amount: 1, steps: 1 }); q[m] = FORECAST_PERCENTILES.map(p => Math.log(f.end['p' + p])); }
    if (gi < 366) continue;
    const s = volatility(gi) * Math.sqrt(h); q.volatility = Z.map(z => z * s);
    q.ensemble = q.balanced.map((x, j) => (x + q.volatility[j]) / 2);
    for (const m in rows) rows[m].push({ loss: pin(obs, q[m]), obs, q: q[m] });
    origins.push(origin.date);
  }
  const n = origins.length, block = h === 30 ? 3 : 12, base = rows.balanced.map(r => r.loss);
  const entry = { since, horizonDays: h, origins: n, first: origins[0], last: origins.at(-1), models: {} };
  for (const m in rows) {
    const r = rows[m], covered = r.filter(x => x.obs >= x.q[0] && x.obs <= x.q[4]).length;
    const below = FORECAST_PERCENTILES.map((_, j) => r.filter(x => x.obs < x.q[j]).length / n);
    const diffs = r.map((x, k) => x.loss - base[k]);
    entry.models[m] = { meanLoss: +mean(r.map(x => x.loss)).toFixed(5), covered, coverage: +(covered / n).toFixed(3), shareBelowEachPercentile: below.map(x => +x.toFixed(2)), lossMinusBalanced: m === 'balanced' ? null : +mean(diffs).toFixed(5), ci95: m === 'balanced' ? null : bootstrap(diffs, block).map(x => +x.toFixed(5)) };
  }
  results.push(entry);
  (validation[since] ??= {})[h] = { n, covered: entry.models.balanced.covered, below: [0, 2, 4].map(j => rows.balanced.filter(x => x.obs < x.q[j]).length), first: entry.first, last: entry.last, years: Math.max(1, Math.round((dayNumber(entry.last) - dayNumber(entry.first)) / 365)) };
}
console.log(JSON.stringify({ data: { file: file.split('/').slice(-2).join('/'), lastDate }, method: 'rolling monthly origins, all years, expanding history', results }, null, 2));
if (write) {
  writeFileSync(new URL('../forecast-validation.js', import.meta.url),
`// GENERATED by tests/forecast-backtest.mjs --write-validation. Do not edit by hand.
// How often real outcomes landed between the Rainy (10th) and Sunny (90th) values of the balanced model, using rolling monthly forecast
// dates from every year (each forecast uses only earlier prices). [since][horizonDays] = { n, covered, below: [n below Rainy, n below Middle, n below Sunny], first, last, years }.
// Forecast dates overlap, so \`years\` (about how many separate years they span) is the honest sample size.
export const VALIDATION = ${JSON.stringify(validation)};
export const VALIDATION_DATA_END = ${JSON.stringify(lastDate)};
`);
  console.error('wrote forecast-validation.js');
}
