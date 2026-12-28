import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { parseCSV, describeData, dayNumber } from '../time-machine-engine.js';
import { checkHistory } from '../price-data.js';
const root = new URL('../', import.meta.url);
const csv = fs.readFileSync(new URL('data/btc-gbp-daily.csv', root), 'utf8');
const saved = parseCSV(csv);
const copy = (fn) => ({ points: saved.points.map(p => ({ ...p })).filter(fn || (() => true)) });

test('the saved price file is valid, in date order, gap-free and matches its recorded checksum', () => {
  const info = describeData(saved.points);
  assert.ok(saved.points.length > 5400); assert.equal(saved.rejected, 0); assert.ok(info.maxGap <= 1, 'gaps: ' + info.gaps.length);
  assert.ok(saved.points.every((p, i) => i === 0 || p.date > saved.points[i - 1].date));
  const readme = fs.readFileSync(new URL('data/README.md', root), 'utf8');
  assert.ok(readme.includes(crypto.createHash('sha256').update(csv).digest('hex')), 'data/README.md must record this file’s SHA-256');
  assert.ok(readme.includes(saved.points.at(-1).date), 'data/README.md must name the last date in the file');
});
test('the saved file passes its own safety check; a copy with the latest week still passes', () => {
  assert.equal(checkHistory(saved, saved, '2027-01-05').ok, true);
  assert.equal(checkHistory(copy((p, i) => true), copy((p) => p.date < '2026-12-01'), '2027-01-05').ok, true);
});
test('a live file that is short, future-dated, truncated or rewrites the past is rejected', () => {
  const today = saved.points.at(-1).date;
  assert.equal(checkHistory({ points: saved.points.slice(-500) }, saved, today).ok, false);                       // too short
  assert.equal(checkHistory(copy(p => p.date >= '2015-01-01'), saved, today).ok, false);                          // lost early history
  const future = copy(); future.points.push({ date: '2030-01-01', price: 1 }); assert.equal(checkHistory(future, saved, today).ok, false);
  const scaled = { points: saved.points.map(p => ({ ...p, price: p.price * 1.5 })) }; assert.equal(checkHistory(scaled, saved, today).ok, false); // prices disagree
  const fewer = copy((p, i) => !(p.date >= '2020-01-01' && p.date < '2020-06-01')); assert.equal(checkHistory(fewer, saved, today).ok, false); // missing days
});
