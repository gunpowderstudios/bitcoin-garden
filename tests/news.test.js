import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRss, pickLatest } from '../scripts/news-lib.js';
const xml = `<rss><channel>
<item><title><![CDATA[Bitcoin tops $100k &amp; keeps going]]></title><link>https://example.com/a</link><pubDate>Sun, 06 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Big <b>move</b></p>]]></description></item>
<item><title>Ethereum upgrade lands</title><link>https://example.com/b</link><pubDate>Sun, 06 Dec 2026 11:00:00 GMT</pubDate></item>
<item><title>Bitcoin tops $100k &amp; keeps going</title><link>https://example.com/c</link><pubDate>Sun, 06 Dec 2026 09:00:00 GMT</pubDate></item>
<item><title>BTC dips</title><link>http://insecure.example/d</link><pubDate>Sun, 06 Dec 2026 12:00:00 GMT</pubDate></item>
<item><title>Bitcoin ETF flows</title><link>https://example.com/e</link><pubDate>Sun, 06 Dec 2026 12:30:00 GMT</pubDate></item>
</channel></rss>`;
test('parseRss decodes, strips tags and drops non-https links', () => {
  const items = parseRss(xml, 'Test');
  assert.equal(items.length, 4);
  assert.equal(items[0].title, 'Bitcoin tops $100k & keeps going');
  assert.equal(items[0].description, 'Big move');
  assert.equal(items[0].source, 'Test');
});
test('pickLatest keeps only Bitcoin stories, newest first, without duplicates', () => {
  const out = pickLatest(parseRss(xml, 'Test'));
  assert.deepEqual(out.map(a => a.link), ['https://example.com/e', 'https://example.com/a']);
});
