import test from 'node:test';
import assert from 'node:assert/strict';
import { handleErimarStyleBookStackSearch } from '../src/erimar-style-bookstack.mjs';

function responseMock() {
  return { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(code) { this.statusCode = code; return this; }, json(value) { this.body = value; return this; } };
}
const env = {
  MARK7_STYLE_RESEARCH_API_TOKEN: 'caller-token-' + 'x'.repeat(32),
  ERIMAR_STYLE_GATEWAY_URL: 'https://erimar-style.vercel.app',
  ERIMAR_APP7_GATEWAY_TOKEN: 'shared-style-token-' + 'y'.repeat(32)
};
const req = (body, token = env.MARK7_STYLE_RESEARCH_API_TOKEN, method = 'POST') => ({ method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body });

test('BookStack relay rejects unauthenticated callers', async () => {
  const res = responseMock(); let calls = 0;
  await handleErimarStyleBookStackSearch(req({ query: 'manual' }, 'wrong'), res, { env, fetcher: async () => { calls++; } });
  assert.equal(res.statusCode, 401); assert.equal(calls, 0);
});

test('BookStack relay validates a bounded query and rejects extra fields', async () => {
  const res = responseMock(); let calls = 0;
  await handleErimarStyleBookStackSearch(req({ query: 'manual', url: 'https://evil.test' }), res, { env, fetcher: async () => { calls++; } });
  assert.equal(res.statusCode, 400); assert.equal(calls, 0);
});

test('BookStack relay calls only the fixed ERIMAR STYLE Dify route', async () => {
  const res = responseMock(); let called;
  await handleErimarStyleBookStackSearch(req({ query: 'Cómo devolver un producto' }), res, {
    env,
    fetcher: async (url, init) => { called = { url, init }; return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: { answer: 'Consulta de prueba' } }) }; }
  });
  assert.equal(res.statusCode, 200);
  assert.equal(called.url, 'https://erimar-style.vercel.app/api/erimar-link-api?action=dify');
  assert.equal(called.init.redirect, 'error');
  assert.deepEqual(JSON.parse(called.init.body), { action: 'bookstack_search', query: 'Cómo devolver un producto' });
  assert.equal(res.body.readOnly, true);
});

test('BookStack relay fails closed without a valid HTTPS gateway', async () => {
  const res = responseMock(); let calls = 0;
  await handleErimarStyleBookStackSearch(req({ query: 'manual' }), res, { env: { ...env, ERIMAR_STYLE_GATEWAY_URL: 'http://localhost:3000' }, fetcher: async () => { calls++; } });
  assert.equal(res.statusCode, 503); assert.equal(calls, 0);
});

test('Vitrina relay uses its own dedicated token and never accepts the Style caller token', async () => {
  const vitrinaToken = 'vitrina-caller-' + 'z'.repeat(32);
  const scopedEnv = { ...env, MARK7_VITRINA_RESEARCH_API_TOKEN: vitrinaToken };
  const rejected = responseMock();
  let calls = 0;
  await handleErimarStyleBookStackSearch(req({ query: 'manual' }), rejected, {
    env: scopedEnv, caller: 'vitrina', fetcher: async () => { calls++; }
  });
  assert.equal(rejected.statusCode, 401);
  assert.equal(calls, 0);

  const accepted = responseMock();
  await handleErimarStyleBookStackSearch(req({ query: 'manual' }, vitrinaToken), accepted, {
    env: scopedEnv, caller: 'vitrina',
    fetcher: async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: { answer: 'Pública' } }) })
  });
  assert.equal(accepted.statusCode, 200);
  assert.equal(accepted.body.readOnly, true);
});
