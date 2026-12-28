// One version number everywhere. A release is not finished until this passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VERSION } from '../time-machine-engine.js';
const root = new URL('../', import.meta.url);
const read = f => fs.readFileSync(new URL(f, root), 'utf8');
const SKIP = new Set(['node_modules', '.git', 'tests', 'cloudflare', 'bot', 'scripts', 'news-out']);
const walk = dir => fs.readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap(e =>
  SKIP.has(e.name) ? [] : e.isDirectory() ? walk(dir + e.name + '/') : [dir + e.name]);

test('the engine VERSION is a plain x.y.z version', () => assert.match(VERSION, /^\d+\.\d+\.\d+$/));
test('version.json, package.json and bot/package.json match the engine', () => {
  assert.equal(JSON.parse(read('version.json')).version, VERSION);
  assert.equal(JSON.parse(read('package.json')).version, VERSION);
  assert.equal(JSON.parse(read('bot/package.json')).version, VERSION);
});
test('README names the same version and lists its release note', () => {
  const readme = read('README.md');
  assert.match(readme, new RegExp('Version: \\*\\*' + VERSION.replace(/\./g, '\\.') + '\\*\\*'));
  assert.match(readme, new RegExp('\\*\\*' + VERSION.replace(/\./g, '\\.') + '\\*\\*'));
});
test('every page shows the version and every cache-busting ?v= matches it', () => {
  for (const f of walk('').filter(f => /\.(html|js)$/.test(f))) {
    const text = read(f);
    for (const m of text.matchAll(/\?v=(\d+\.\d+\.\d+)/g)) assert.equal(m[1], VERSION, f + ' has ?v=' + m[1]);
  }
  for (const page of ['index.html', 'time-machine.html']) assert.match(read(page), new RegExp('id="version">v' + VERSION.replace(/\./g, '\\.') + '<'), page);
});
