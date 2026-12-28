import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VALIDATION, VALIDATION_DATA_END } from '../forecast-validation.js';
import { SINCE_CHOICES } from '../forecast-engine.js';
import { parseCSV } from '../time-machine-engine.js';
const { points } = parseCSV(fs.readFileSync(new URL('../data/btc-gbp-daily.csv', import.meta.url), 'utf8'));

test('the test results shown on the page cover every history choice and horizon, and are plausible', () => {
  for (const since of Object.values(SINCE_CHOICES)) for (const h of [30, 365]) {
    const v = VALIDATION[since]?.[h];
    assert.ok(v, 'missing ' + since + ' ' + h);
    assert.ok(v.n >= 30 && v.covered <= v.n && v.years >= 1);
    assert.ok(v.covered / v.n > 0.6 && v.covered / v.n < 0.98, 'coverage ' + v.covered / v.n);
    assert.ok(v.last <= VALIDATION_DATA_END);
  }
});
test('validation numbers were made from the data file in this repo (regenerate with tests/forecast-backtest.mjs --write-validation)', () => {
  assert.equal(VALIDATION_DATA_END, points.at(-1).date);
});

test('validation records the tested share below Rainy, Middle and Sunny', async () => {
  const { VALIDATION } = await import('../forecast-validation.js');
  for (const since in VALIDATION) for (const h in VALIDATION[since]) {
    const v = VALIDATION[since][h];
    assert.equal(v.below.length, 3);
    assert.ok(v.below[0] <= v.below[1] && v.below[1] <= v.below[2] && v.below[2] <= v.n);
  }
});
