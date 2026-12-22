import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const ignored = readFileSync(new URL('../.vercelignore', import.meta.url), 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean);

test('Vercel upload excludes the native Dify Python plugin source', () => {
  assert.ok(ignored.includes('dify/'));
});

test('Vercel forwards health and API paths to the Node adapter', () => {
  assert.deepEqual(vercel.rewrites, [
    { source: '/healthz', destination: '/api/index?__path=/healthz' },
    { source: '/api/:path*', destination: '/api/index?__path=/api/:path*' }
  ]);
});
