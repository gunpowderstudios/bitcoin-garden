// Bitcoin News — pure helpers for turning public RSS feeds into a small news.json (no network, no secrets).
export const FEEDS = [
  { source: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { source: 'Cointelegraph', url: 'https://cointelegraph.com/rss/tag/bitcoin' },
  { source: 'Bitcoin Magazine', url: 'https://bitcoinmagazine.com/.rss/full/' },
  { source: 'Decrypt', url: 'https://decrypt.co/feed' }
];
const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&');
const strip = s => decode(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (block, name) => { const m = block.match(new RegExp('<' + name + '\\b[^>]*>([\\s\\S]*?)</' + name + '>', 'i')); return m ? m[1] : ''; };
// The article's featured image, from the usual RSS places (media tags, enclosure, or the first <img> in the body). https only.
function imageOf(block) {
  const tries = [/<media:content\b[^>]*\burl=["']([^"']+)["']/i, /<media:thumbnail\b[^>]*\burl=["']([^"']+)["']/i,
    /<enclosure\b[^>]*\burl=["']([^"']+)["'][^>]*type=["']image\//i, /<enclosure\b[^>]*type=["']image\/[^"']*["'][^>]*\burl=["']([^"']+)["']/i];
  for (const re of tries) { const m = block.match(re); if (m) return decode(m[1]).trim(); }
  const m = decode(block).match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
  return m ? m[1].trim() : '';
}
function excerpt(text, limit = 220) {
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1);
  const boundary = prefix.lastIndexOf(' ');
  return (boundary > 0 ? prefix.slice(0, boundary) : prefix).trimEnd() + '…';
}
export function parseRss(xml, source) {
  const items = String(xml || '').match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return items.map(block => {
    const date = new Date(strip(tag(block, 'pubDate')) || strip(tag(block, 'dc:date')));
    return { title: strip(tag(block, 'title')), link: strip(tag(block, 'link')), description: excerpt(strip(tag(block, 'description'))),
      pubDate: Number.isFinite(date.getTime()) ? date.toISOString() : '', source, image: /^https:\/\//.test(imageOf(block)) ? imageOf(block) : '' };
  }).filter(a => a.title && /^https:\/\//.test(a.link));
}
export function isBitcoinStory(a) {
  const title = a.title.toLowerCase();
  if (!/\bbitcoin\b|\bbtc\b|\bsatoshi\b/.test(title)) return false;
  if (/\b(crypto prices today|top cryptocurrencies|altcoin roundup|market roundup)\b/.test(title)) return false;
  return true;
}
export function pickLatest(articles, limit = 30) {
  const seen = new Set();
  return articles.filter(isBitcoinStory).filter(a => a.pubDate).sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate)).filter(a => {
    const key = a.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 90);
    if (seen.has(key)) return false; seen.add(key); return true;
  }).slice(0, limit);
}
