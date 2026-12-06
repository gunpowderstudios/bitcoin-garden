// Run by the scheduled GitHub Action (and by hand: node scripts/fetch-news.mjs). Public RSS only; no keys or accounts.
import { writeFileSync, existsSync } from 'node:fs';
import { FEEDS, parseRss, pickLatest } from './news-lib.js';
const all = [];
for (const feed of FEEDS) {
  try {
    const res = await fetch(feed.url, { headers: { 'user-agent': 'BitcoinGardenNews/1.0 (+https://gunpowderstudios.github.io/bitcoin-garden/)', accept: 'application/rss+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = parseRss(await res.text(), feed.source);
    console.log(feed.source + ': ' + items.length + ' items');
    all.push(...items);
  } catch (e) { console.warn(feed.source + ' failed: ' + (e && e.message || e)); }
}
const articles = pickLatest(all);
if (!articles.length) { console.error('No Bitcoin stories found; leaving news.json as it is.'); process.exit(existsSync('news.json') ? 0 : 1); }
writeFileSync('news.json', JSON.stringify({ updated: new Date().toISOString(), articles }, null, 1) + '\n');
console.log('Wrote news.json with ' + articles.length + ' stories');
