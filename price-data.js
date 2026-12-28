// Bitcoin Garden — shared historical BTC/GBP price loader.
// Live source first, checked against the saved copy at ./data/btc-gbp-daily.csv (committed to this repo).
// If the live file looks wrong or can't be reached, the saved copy is used. Prices are never invented.
import { parseCSV, dayNumber } from './time-machine-engine.js?v=1.15.0';

export const LIVE_URL = 'https://raw.githubusercontent.com/typedcypher/historical-bitcoin-prices/main/data/daily_bitcoin_prices.csv';
export const LOCAL_URL = './data/btc-gbp-daily.csv';
export const SOURCE_TEXT = 'Daily Bitcoin prices in pounds (BTC/GBP) come from the open “historical-bitcoin-prices” dataset by typedcypher (GPL-3.0 licence), which is built from Kaggle Bitcoin price data and converted to pounds using daily exchange rates (the previous day’s rate is reused at weekends).';

/**
 * Safety check for a freshly downloaded price file. `candidate` and `reference` are parseCSV() results
 * (`reference` is the saved copy, or null). Returns { ok, reason }. Pure, so it can be tested without a browser.
 * Rules: enough rows; not future-dated; starts about as early as the saved copy; has not lost history;
 * and the days both files share must agree (median within 2%, 99% of days within 10%).
 */
export function checkHistory(candidate, reference, today = new Date().toISOString().slice(0, 10)) {
  const pts = candidate?.points || [];
  if (pts.length < 1000) return { ok: false, reason: 'only ' + pts.length + ' daily prices' };
  if (pts.at(-1).date > today && dayNumber(pts.at(-1).date) - dayNumber(today) > 2) return { ok: false, reason: 'it contains future dates' };
  if (!reference?.points?.length) return { ok: true, reason: '' };
  const ref = reference.points;
  if (pts.length < ref.length * 0.99) return { ok: false, reason: 'it has fewer days than the saved copy (' + pts.length + ' against ' + ref.length + ')' };
  if (dayNumber(pts[0].date) > dayNumber(ref[0].date) + 31) return { ok: false, reason: 'it starts later than the saved copy' };
  const mine = new Map(pts.map(p => [p.date, p.price]));
  const diffs = [];
  for (const r of ref) { const v = mine.get(r.date); if (v !== undefined) diffs.push(Math.abs(v / r.price - 1)); }
  if (diffs.length < ref.length * 0.9) return { ok: false, reason: 'it is missing many days that the saved copy has' };
  diffs.sort((a, b) => a - b);
  const median = diffs[Math.floor(diffs.length / 2)], within10 = diffs.filter(x => x <= 0.1).length / diffs.length;
  if (median > 0.02 || within10 < 0.99) return { ok: false, reason: 'its past prices disagree with the saved copy' };
  return { ok: true, reason: '' };
}

async function fetchText(url, ms = 15000) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-cache', signal: ctl.signal });
    if (!r.ok) throw new Error('server answered ' + r.status);
    return await r.text();
  } finally { clearTimeout(timer); }
}
const lastDay = d => d.points.at(-1).date;
const staleNote = (data, today) => dayNumber(today) - dayNumber(lastDay(data)) > 7 ? ' Prices on file end on ' + lastDay(data) + '.' : '';

// Cache a checked copy for fast repeat visits. Refresh at most hourly; the page shows the date of the data.
const CACHE_KEY = 'garden-history-v1';
let pending;
export function loadHistory() {
  if (!pending) pending = readHistory().catch(e => { pending = null; throw e; });
  return pending;
}
async function loadSaved() { return parseCSV(await fetchText(LOCAL_URL, 6000)); }
async function checkedLive(reference) {
  const csv = await fetchText(LIVE_URL, 10000);
  const data = parseCSV(csv);
  const verdict = checkHistory(data, reference);
  return { csv, data, verdict };
}
async function readHistory() {
  const today = new Date().toISOString().slice(0, 10);
  let saved, cached;
  try {
    saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (saved && typeof saved.csv === 'string' && Number.isFinite(saved.at)) {
      cached = { ...parseCSV(saved.csv) };
      if (!cached.points.length) cached = null;
      else cached.note = SOURCE_TEXT + ' Checked copy downloaded ' + new Date(saved.at).toISOString().slice(0, 10) + '.' + staleNote(cached, today);
    }
  } catch { cached = null; }
  const refreshCache = async () => {
    const reference = await loadSaved().catch(() => null);
    const { csv, verdict } = await checkedLive(reference);
    if (verdict.ok) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ csv, at: Date.now() })); } catch {} }
    else { try { localStorage.removeItem(CACHE_KEY); } catch {} }
  };
  if (cached) {
    if (Date.now() - saved.at > 3600000) refreshCache().catch(() => {});
    return cached;
  }
  const [localResult, liveResult] = await Promise.allSettled([loadSaved(), checkedLive(null)]);
  const local = localResult.status === 'fulfilled' ? localResult.value : null;
  const live = liveResult.status === 'fulfilled' ? liveResult.value : null;
  if (live) {
    const verdict = checkHistory(live.data, local, today);
    if (verdict.ok && (!local || lastDay(live.data) >= lastDay(local))) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ csv: live.csv, at: Date.now() })); } catch {}
      return { ...live.data, source: 'live', note: SOURCE_TEXT + ' Loaded live from GitHub and checked against the saved copy on this site.' + staleNote(live.data, today) };
    }
    if (local) return { ...local, source: 'saved', note: SOURCE_TEXT + (verdict.ok ? ' The saved copy on this site is newer than the live file (to ' + lastDay(local) + ').' : ' The live file failed a safety check (' + verdict.reason + '), so this site’s saved copy (to ' + lastDay(local) + ') is being used.') + staleNote(local, today) };
  }
  if (local) return { ...local, source: 'saved', note: SOURCE_TEXT + ' Could not reach the live file, so this site’s saved copy (to ' + lastDay(local) + ') is being used.' + staleNote(local, today) };
  throw live ? new Error('the live price file failed a safety check and there is no saved copy') : (liveResult.reason || new Error('no price history available'));
}
