import test from 'node:test';
import assert from 'node:assert/strict';
import { aiModelStatus, createCodeProposal, isAuthorizedAIRequest, isValidProvider } from '../src/ai/models.mjs';
import { handleAIRequest } from '../src/ai/http.mjs';
import vercelHandler from '../api/index.mjs';

const API_TOKEN = 'test-mark7-ai-token-01234567890123456789';

test('AI model router is disabled and discloses no provider secrets by default', () => {
  const status = aiModelStatus({});
  assert.equal(status.enabled, false);
  assert.equal(status.authConfigured, false);
  assert.equal(status.mode, 'code-proposal-only');
  assert.equal(status.safety.paidModelFallback, false);
  assert.ok(status.providers.every(provider => provider.available === false));
  assert.equal(JSON.stringify(status).includes('API_KEY'), false);
});

test('OpenRouter status is only available through its free model router', () => {
  const status = aiModelStatus({
    MARK7_AI_ENABLED: 'true',
    MARK7_AI_API_TOKEN: API_TOKEN,
    OPENROUTER_API_KEY: 'or-test-key-012345678901'
  });
  const provider = status.providers.find(item => item.id === 'openrouter');
  assert.equal(provider.model, 'openrouter/free');
  assert.equal(provider.available, true);
  assert.equal(provider.pricing, 'free-model-router-only');
});

test('Groq and Google require explicit confirmation of free-tier eligibility', () => {
  const base = {
    MARK7_AI_ENABLED: 'true',
    MARK7_AI_API_TOKEN: API_TOKEN,
    GROQ_API_KEY: 'groq-test-key-012345678901',
    GOOGLE_GENERATIVE_AI_API_KEY: 'google-test-key-012345678901'
  };
  const blocked = aiModelStatus(base);
  assert.equal(blocked.providers.find(item => item.id === 'groq').available, false);
  assert.equal(blocked.providers.find(item => item.id === 'google').available, false);
  const enabled = aiModelStatus({
    ...base,
    MARK7_AI_GROQ_FREE_TIER_CONFIRMED: 'true',
    MARK7_AI_GOOGLE_FREE_TIER_CONFIRMED: 'true'
  });
  assert.equal(enabled.providers.find(item => item.id === 'groq').available, true);
  assert.equal(enabled.providers.find(item => item.id === 'google').available, true);
});

test('API token uses constant-time digest comparison and requires Bearer format', () => {
  const env = { MARK7_AI_API_TOKEN: API_TOKEN };
  assert.equal(isAuthorizedAIRequest(`Bearer ${API_TOKEN}`, env), true);
  assert.equal(isAuthorizedAIRequest(API_TOKEN, env), false);
  assert.equal(isAuthorizedAIRequest('Bearer wrong-token-01234567890123456789', env), false);
  assert.equal(isAuthorizedAIRequest(`Bearer ${API_TOKEN}`, {}), false);
});

test('model allowlist excludes arbitrary providers and paid model identifiers', () => {
  assert.equal(isValidProvider('openrouter'), true);
  assert.equal(isValidProvider('groq'), true);
  assert.equal(isValidProvider('google'), true);
  assert.equal(isValidProvider('anthropic'), false);
  assert.equal(isValidProvider('openrouter/paid-model'), false);
});

test('code-assist endpoint rejects unauthenticated requests before model invocation', async () => {
  const req = { method: 'POST', headers: { authorization: 'Bearer invalid-token-00000000000000000000' }, body: { prompt: 'Improve this code' } };
  let response;
  const res = {
    setHeader() {},
    end(value) { response = JSON.parse(value); }
  };
  await handleAIRequest(req, res, '/api/ai/code-assist');
  assert.deepEqual(response, { error: 'unauthorized' });
});

test('code-assist endpoint enforces method-correct POST', async () => {
  const req = { method: 'GET', headers: {} };
  let statusCode;
  let response;
  const res = {
    setHeader() {},
    end(value) { response = JSON.parse(value); }
  };
  await handleAIRequest(req, res, '/api/ai/code-assist');
  statusCode = res.statusCode;
  assert.equal(statusCode, 405);
  assert.deepEqual(response, { error: 'method_not_allowed' });
});


test('Vercel serverless route exposes the AI status adapter without exposing secrets', async () => {
  let statusCode;
  let body;
  const headers = {};
  const req = { method: 'GET', url: '/api/index?__path=%2Fapi%2Fai%2Fstatus', headers: {} };
  const res = {
    setHeader(name, value) { headers[name] = value; },
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return value; }
  };
  await vercelHandler(req, res);
  assert.equal(statusCode, 200);
  assert.equal(body.mode, 'code-proposal-only');
  assert.equal(body.enabled, false);
  assert.equal(headers['cache-control'], 'no-store');
});

test('Vercel serverless route keeps the code-assist endpoint protected', async () => {
  let statusCode;
  let body;
  const req = {
    method: 'POST',
    url: '/api/index?__path=%2Fapi%2Fai%2Fcode-assist',
    headers: { 'content-type': 'application/json' },
    body: { prompt: 'Review this code' }
  };
  const res = {
    setHeader() {},
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return value; }
  };
  await vercelHandler(req, res);
  assert.equal(statusCode, 401);
  assert.deepEqual(body, { error: 'unauthorized' });
});


test('all three model adapters call their expected async provider endpoints with mocked responses', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    const payload = url.includes('generativelanguage.googleapis.com')
      ? { candidates: [{ content: { parts: [{ text: 'Mock code proposal' }], role: 'model' }, finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 } }
      : { id: 'chatcmpl-test', object: 'chat.completion', created: 1, model: 'mock-model', choices: [{ index: 0, message: { role: 'assistant', content: 'Mock code proposal' }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } };
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const env = {
    MARK7_AI_ENABLED: 'true',
    MARK7_AI_API_TOKEN: API_TOKEN,
    OPENROUTER_API_KEY: 'fake-openrouter-key-for-unit-tests',
    GROQ_API_KEY: 'fake-groq-key-for-unit-tests',
    GOOGLE_GENERATIVE_AI_API_KEY: 'fake-google-key-for-unit-tests',
    MARK7_AI_GROQ_FREE_TIER_CONFIRMED: 'true',
    MARK7_AI_GOOGLE_FREE_TIER_CONFIRMED: 'true'
  };
  try {
    for (const [provider, expectedModel, expectedUrl] of [
      ['openrouter', 'openrouter/free', 'https://openrouter.ai/api/v1/chat/completions'],
      ['groq', 'openai/gpt-oss-120b', 'https://api.groq.com/openai/v1/chat/completions'],
      ['google', 'gemini-3.8-flash', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent']
    ]) {
      const result = await createCodeProposal({ provider, prompt: 'Write a small JavaScript helper', language: 'javascript' }, env);
      assert.equal(result.model, expectedModel);
      assert.equal(result.proposal, 'Mock code proposal');
      assert.equal(result.requires_human_approval, true);
      assert.equal(calls.at(-1), expectedUrl);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
