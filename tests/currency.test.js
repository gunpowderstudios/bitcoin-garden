import test from 'node:test';
import assert from 'node:assert/strict';
import { detectCurrency } from '../currency.js';
test('detectCurrency prefers the time zone, then the language region, else GBP', () => {
  assert.equal(detectCurrency('Europe/London', ['en-US']), 'GBP');
  assert.equal(detectCurrency('America/New_York', ['en-GB']), 'USD');
  assert.equal(detectCurrency('America/Toronto', ['en-US']), 'CAD');
  assert.equal(detectCurrency('Australia/Sydney', []), 'AUD');
  assert.equal(detectCurrency('Europe/Paris', ['fr-FR']), 'EUR');
  assert.equal(detectCurrency('Asia/Tokyo', ['en-AU']), 'AUD');
  assert.equal(detectCurrency('Asia/Tokyo', ['de-DE']), 'EUR');
  assert.equal(detectCurrency('', []), 'GBP');
  assert.equal(detectCurrency('Asia/Tokyo', ['ja-JP']), 'GBP');
});
