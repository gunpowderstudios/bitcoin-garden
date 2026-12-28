// Bitcoin Garden — shared historical BTC/GBP price loader (v1.13.2).
// Live source first, then an optional saved copy at ./data/btc-gbp-daily.csv. Prices are never invented.
import { parseCSV } from './time-machine-engine.js?v=1.14.40';

export const LIVE_URL = 'https://raw.githubusercontent.com/typedcypher/historical-bitcoin-prices/main/data/daily_bitcoin_prices.csv';
export const LOCAL_URL = './data/btc-gbp-daily.csv';
export const SOURCE_TEXT = 'Daily Bitcoin prices in pounds (BTC/GBP) come from the open “historical-bitcoin-prices” dataset by typedcypher (GPL-3.0 licence), which is built from Kaggle Bitcoin price data and converted to pounds using daily exchange rates (the previous day’s rate is reused at weekends).';

async function fetchText(url, ms = 15000) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-cache', signal: ctl.signal });
    if (!r.ok) throw new Error('server answered ' + r.status);
    return await r.text();
  } finally { clearTimeout(timer); }
}

// Cache validated CSV for fast repeat visits. Refresh at most hourly; stale data is clearly dated by the UI.
const CACHE_KEY = 'garden-history-v1';
let pending;
export function loadHistory() {
  if (!pending) pending = readHistory().catch(e => { pending = null; throw e; });
  return pending;
}
async function readHistory() {
  let saved, cached;
  try {
    saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (saved && typeof saved.csv === 'string' && Number.isFinite(saved.at)) {
      cached = { ...parseCSV(saved.csv), note: SOURCE_TEXT + ' Saved history, downloaded ' + new Date(saved.at).toISOString().slice(0,10) + '.' };
      if (!cached.points.length) cached = null;
    }
  } catch {}
  async function refresh() {
    const csv = await fetchText(LIVE_URL, 10000);
    const data = parseCSV(csv);
    if (!data.points.length) throw Error('Empty price history');
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({csv,at:Date.now()})); } catch {}
    return { ...data, note: SOURCE_TEXT + ' Loaded live from GitHub.' };
  }
  if (cached) {
    if (Date.now() - saved.at > 3600000) refresh().catch(() => {});
    return cached;
  }
  try { return await refresh(); }
  catch(e) {
    try { return { ...parseCSV(await fetchText(LOCAL_URL, 4000)), note: SOURCE_TEXT + ' Saved copy from this site.' }; }
    catch { throw e; }
  }
}
