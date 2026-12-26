// Bitcoin Chatter — read-only, Bitcoin-specific public news. No accounts, secrets or trading.
// Several public, key-free news feeds, tried in order; the first that returns Bitcoin headlines wins.
const unix = n => Number.isFinite(Number(n)) && Number(n) > 0 ? new Date(Number(n) * 1000).toISOString() : '';
const firstArray = data => Array.isArray(data) ? data : data && typeof data === 'object' ? (Object.values(data).find(Array.isArray) || []) : [];
const SOURCES = [
  // Refreshed hourly by a GitHub Action from public RSS feeds (scripts/fetch-news.mjs) and published to the single-commit news-data branch, so the main branch stays clean.
  { name: 'news-data', url: 'https://raw.githubusercontent.com/gunpowderstudios/bitcoin-garden/news-data/news.json', pick: data => (data && data.articles) || [], stamp: data => data && data.updated },
  { name: 'cryptocurrency.cv', url: 'https://cryptocurrency.cv/api/bitcoin', pick: firstArray },
  { name: 'CryptoCompare', url: 'https://min-api.cryptocompare.com/data/v2/news/?lang=EN&categories=BTC', pick: data => firstArray(data && data.Data).map(a => ({
      title: a.title, link: a.url, description: a.body, pubDate: unix(a.published_on), source: (a.source_info && a.source_info.name) || a.source, image: a.imageurl })) }
];
const grid = document.getElementById('chatter-grid');
const status = document.getElementById('chatter-status');
const button = document.getElementById('chatter-refresh');

function element(tag, content = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}
function safeUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}
function cleanText(value) {
  const div = document.createElement('div');
  div.innerHTML = String(value || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  return (div.textContent || '').replace(/\s+/g, ' ').trim();
}
function excerpt(text, limit = 210) {
  if (text.length <= limit) return text;
  const prefix = text.slice(0, limit - 1);
  const boundary = prefix.lastIndexOf(' ');
  return (boundary > 0 ? prefix.slice(0, boundary) : prefix).trimEnd() + '…';
}
function publishedAt(article) {
  const date = new Date(article.pubDate || article.publishedAt || article.published || article.date || 0);
  return Number.isFinite(date.getTime()) && date.getFullYear() > 2010 ? date.getTime() : 0;
}
function bitcoinFocused(article) {
  const title = cleanText(article.title).toLowerCase();
  const summary = cleanText(article.description || article.summary).toLowerCase();
  const directlyAboutBitcoin = /\bbitcoin\b|\bbtc\b|\bxbt\b|\bsatoshi\b|\bbitcoin halving\b/.test(title);
  // A generic crypto headline that only mentions BTC in a tag or passing summary is not enough.
  if (!directlyAboutBitcoin) return false;
  // Exclude stories led by unrelated cryptocurrencies, even when Bitcoin is name-checked.
  const otherCoins = /\b(ethereum|ether|eth|solana|sol|xrp|ripple|dogecoin|doge|cardano|ada|bnb|altcoins?|meme coins?)\b/;
  if (otherCoins.test(title) && !/\bbitcoin\b/.test(title)) return false;
  // Reject obvious unrelated, multi-token price roundups.
  if (/\b(crypto prices today|top cryptocurrencies|altcoin roundup|market roundup)\b/.test(title)) return false;
  return Boolean(title && (summary || directlyAboutBitcoin));
}
function normalized(article) {
  const title = cleanText(article.title);
  const url = safeUrl(article.link || article.url);
  if (!url || !title || !bitcoinFocused(article)) return null;
  return { title, url, date: publishedAt(article), source: String(article.source || article.sourceName || new URL(url).hostname),
    summary: excerpt(cleanText(article.description || article.summary)), image: safeUrl(article.image || article.imageUrl || article.imageurl || article.thumbnail) };
}
function uniqueLatest(items) {
  const seen = new Set();
  return items.map(normalized).filter(Boolean).sort((a, b) => b.date - a.date).filter(article => {
    const key = article.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 90);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 12);
}
function render(article) {
  const card = element('article', '', 'chatter-story');
  if (article.image) { // featured image, linked to the story; quietly removed if it can't load
    const pic = element('a', '', 'chatter-pic');
    pic.href = article.url; pic.target = '_blank'; pic.rel = 'noopener noreferrer'; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = article.image; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => pic.remove());
    pic.append(img); card.append(pic);
  }
  const heading = element('h3');
  const link = element('a', article.title);
  link.href = article.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  heading.append(link);
  card.append(heading);
  const date = article.date ? ' · ' + new Date(article.date).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : '';
  card.append(element('div', article.source + date, 'chatter-meta'));
  if (article.summary) card.append(element('p', article.summary));
  return card;
}
// Opening the page shows the daily top stories (a file refreshed at about 7am by a GitHub Action). The button asks the live
// feeds for the very latest instead, and falls back to the daily stories if they are unavailable.
async function load(live = false) {
  button.disabled = true;
  button.textContent = 'Fetching the news…';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const daily = SOURCES[0], feeds = SOURCES.slice(1);
  try {
    let latest = [], stamp = null, from = '';
    for (const src of (live ? [...feeds, daily] : [daily, ...feeds])) {
      try {
        const response = await fetch(src.url, { signal: controller.signal, cache: 'no-store', credentials: 'omit' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        latest = uniqueLatest(src.pick(data));
        if (latest.length) { from = src === daily ? 'daily' : 'live'; const d = src.stamp && new Date(src.stamp(data)); stamp = d && Number.isFinite(d.getTime()) ? d : null; break; }
        console.warn('Bitcoin News: ' + src.name + ' returned no matching Bitcoin headlines');
      } catch (error) { console.warn('Bitcoin News: ' + src.name + ' failed:', error && error.message || error); }
    }
    if (!latest.length) throw new Error('No Bitcoin headlines from any source');
    grid.replaceChildren(...latest.map(render));
    const when = (stamp || new Date()).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
    status.textContent = from === 'daily' ? 'Today’s top ' + latest.length + ' Bitcoin stories · Updated ' + when : 'Latest ' + latest.length + ' Bitcoin stories, fetched live at ' + when;
  } catch {
    status.textContent = 'Bitcoin headlines are temporarily unavailable.';
    if (!grid.querySelector('.chatter-story')) grid.replaceChildren(element('p', 'Please try “Get the latest news”, or visit the publisher links below.'));
  } finally {
    clearTimeout(timer);
    button.disabled = false;
    button.textContent = '↻ Get the latest news';
  }
}
button.addEventListener('click', () => load(true));
load(false);
