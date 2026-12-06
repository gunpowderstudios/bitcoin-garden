// Run by the scheduled GitHub Action (and by hand: node scripts/fetch-news.mjs). Public RSS only; no keys or accounts.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { FEEDS, parseRss, pickLatest } from './news-lib.js';
const out = process.argv[2] || 'news-out/news.json'; // not inside the site, so nothing is added to the repository history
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
if (!articles.length) { console.error('No Bitcoin stories found; not publishing.'); process.exit(1); }
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ updated: new Date().toISOString(), articles }, null, 1) + '\n');
console.log('Wrote ' + out + ' with ' + articles.length + ' stories');
