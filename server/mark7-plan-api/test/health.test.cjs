'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const health = require('../api/health.js');

function response() {
  return {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    end(body) { this.body = body; }
  };
}

test('health endpoint returns public plan-only health metadata', () => {
  const res = response();
  health({ method: 'GET' }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), {
    ok: true,
    service: 'mark7-plan-api',
    mode: 'plan-only'
  });
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('health endpoint rejects non-GET methods', () => {
  const res = response();
  health({ method: 'POST' }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'GET');
  assert.deepEqual(JSON.parse(res.body), { error: 'method_not_allowed' });
});
