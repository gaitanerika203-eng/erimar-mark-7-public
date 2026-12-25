import test from 'node:test';
import assert from 'node:assert/strict';
import { aiModelStatus, createCodeProposal, createTaskProposal, GROQ_MODEL_ID, isAuthorizedAIRequest } from '../src/ai/models.mjs';
import { handleAIRequest } from '../src/ai/http.mjs';
import vercelHandler from '../api/index.mjs';

const API_TOKEN = 'test-mark7-ai-token-01234567890123456789';
const VITRINA_TOKEN = 'test-mark7-vitrina-token-01234567890123456789';
const GROQ_KEY = 'test-groq-key-01234567890123456789';

const freeGroqEnv = {
  MARK7_AI_ENABLED: 'true',
  MARK7_AI_API_TOKEN: API_TOKEN,
  GROQ_API_KEY: GROQ_KEY,
  MARK7_AI_GROQ_FREE_TIER_CONFIRMED: 'true'
};

test('MARK 7 AI router is disabled and has no alternative providers by default', () => {
  const status = aiModelStatus({});
  assert.equal(status.enabled, false);
  assert.equal(status.authConfigured, false);
  assert.equal(status.provider.id, 'groq');
  assert.equal(status.provider.available, false);
  assert.equal(status.safety.openRouterEnabled, false);
  assert.equal(status.safety.googleProviderEnabled, false);
  assert.equal(status.safety.paidProviderFallback, false);
  assert.equal(JSON.stringify(status).includes('API_KEY'), false);
});

test('Groq is available only when App 7, auth, key and free-tier confirmation are all configured', () => {
  const missingFlag = aiModelStatus({
    MARK7_AI_ENABLED: 'true', MARK7_AI_API_TOKEN: API_TOKEN, GROQ_API_KEY: GROQ_KEY
  });
  assert.equal(missingFlag.provider.available, false);
  const missingKey = aiModelStatus({
    MARK7_AI_ENABLED: 'true', MARK7_AI_API_TOKEN: API_TOKEN,
    MARK7_AI_GROQ_FREE_TIER_CONFIRMED: 'true'
  });
  assert.equal(missingKey.provider.available, false);
  const ready = aiModelStatus(freeGroqEnv);
  assert.equal(ready.provider.available, true);
  assert.equal(ready.provider.model, GROQ_MODEL_ID);
});

test('AI status reports Groq, Codex and MAREB truthfully without enabling unconnected execution', () => {
  const disabled = aiModelStatus({});
  assert.equal(disabled.pillars.groq.available, false);
  assert.equal(disabled.pillars.codex.available, false);
  assert.equal(disabled.pillars.codex.runtimeConnected, false);
  assert.equal(disabled.pillars.mareb.available, false);
  assert.equal(disabled.pillars.mareb.writesEnabled, false);

  const configured = aiModelStatus({
    ...freeGroqEnv,
    ERIMAR_STYLE_GATEWAY_URL: 'https://erimar-style.vercel.app',
    ERIMAR_APP7_GATEWAY_TOKEN: 'gateway-token-' + 'a'.repeat(32),
    MARK7_STYLE_RESEARCH_API_TOKEN: 'caller-token-' + 'b'.repeat(32)
  });
  assert.equal(configured.pillars.groq.available, true);
  assert.equal(configured.pillars.codex.runtimeConnected, false);
  assert.equal(configured.pillars.mareb.status, 'configured-unverified');
  assert.equal(configured.pillars.mareb.bookstackSearchConfigured, true);
  assert.equal(configured.pillars.mareb.writesEnabled, false);
  const serialized = JSON.stringify(configured);
  assert.equal(serialized.includes(GROQ_KEY), false);
  assert.equal(serialized.includes('gateway-token-'), false);
});

test('API token uses constant-time digest comparison and requires a 32-character Bearer token', () => {
  const env = { MARK7_AI_API_TOKEN: API_TOKEN };
  assert.equal(isAuthorizedAIRequest(`Bearer ${API_TOKEN}`, env), true);
  assert.equal(isAuthorizedAIRequest(API_TOKEN, env), false);
  assert.equal(isAuthorizedAIRequest('Bearer short', env), false);
  assert.equal(isAuthorizedAIRequest('Bearer wrong-token-01234567890123456789', env), false);
  assert.equal(isAuthorizedAIRequest(`Bearer ${API_TOKEN}`, {}), false);
});

test('Groq code proposal uses the fixed GPT-OSS model and asynchronous Groq endpoint', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    calls.push({ url: String(input), body: JSON.parse(init.body || '{}') });
    const payload = {
      id: 'chatcmpl-test', object: 'chat.completion', created: 1,
      model: GROQ_MODEL_ID,
      choices: [{ index: 0, message: { role: 'assistant', content: 'Mock ERIMAR code proposal' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
    };
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await createCodeProposal({
      prompt: 'Write a small JavaScript helper', language: 'javascript'
    }, freeGroqEnv);
    assert.equal(result.provider, 'groq');
    assert.equal(result.model, GROQ_MODEL_ID);
    assert.equal(result.proposal, 'Mock ERIMAR code proposal');
    assert.equal(result.requires_human_approval, true);
    assert.equal(result.repository_writes, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(calls[0].body.model, GROQ_MODEL_ID);
    assert.equal(calls[0].body.provider, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Code assist is unavailable until Groq free-tier confirmation is explicit', async () => {
  const env = { MARK7_AI_ENABLED: 'true', MARK7_AI_API_TOKEN: API_TOKEN, GROQ_API_KEY: GROQ_KEY };
  await assert.rejects(
    createCodeProposal({ prompt: 'Write a helper' }, env),
    error => error.code === 'provider_not_available'
  );
});

test('Code-assist endpoint rejects unauthenticated requests before model invocation', async () => {
  const req = {
    method: 'POST',
    headers: { authorization: 'Bearer invalid-token-00000000000000000000000000000000', 'content-type': 'application/json' },
    body: { prompt: 'Improve this code' }
  };
  let response;
  let statusCode;
  const res = {
    setHeader() {},
    status(code) { statusCode = code; return this; },
    json(value) { response = value; return value; },
    end(value) { response = JSON.parse(value); }
  };
  await handleAIRequest(req, res, '/api/ai/code-assist');
  assert.equal(statusCode, 401);
  assert.deepEqual(response, { error: 'unauthorized' });
});

test('Code-assist endpoint rejects attempts to select another provider', async () => {
  const req = {
    method: 'POST',
    headers: { authorization: `Bearer ${API_TOKEN}`, 'content-type': 'application/json' },
    body: { prompt: 'Improve this code', provider: 'openrouter' }
  };
  let response;
  let statusCode;
  const res = {
    setHeader() {},
    status(code) { statusCode = code; return this; },
    json(value) { response = value; return value; },
    end(value) { response = JSON.parse(value); }
  };
  const previousToken = process.env.MARK7_AI_API_TOKEN;
  process.env.MARK7_AI_API_TOKEN = API_TOKEN;
  try {
    await handleAIRequest(req, res, '/api/ai/code-assist');
  } finally {
    if (previousToken === undefined) delete process.env.MARK7_AI_API_TOKEN;
    else process.env.MARK7_AI_API_TOKEN = previousToken;
  }
  assert.equal(statusCode, 400);
  assert.deepEqual(response, { error: 'invalid_input' });
});

test('Code-assist endpoint enforces POST', async () => {
  const req = { method: 'GET', headers: {} };
  let response;
  const headers = {};
  const res = {
    setHeader(name, value) { headers[name] = value; },
    end(value) { response = JSON.parse(value); }
  };
  await handleAIRequest(req, res, '/api/ai/code-assist');
  assert.equal(res.statusCode, 405);
  assert.equal(headers.Allow, 'POST');
  assert.deepEqual(response, { error: 'method_not_allowed' });
});

test('Vercel serverless route exposes Groq status without exposing secrets', async () => {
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
  assert.equal(body.provider.id, 'groq');
  assert.equal(body.enabled, false);
  assert.equal(headers['cache-control'], 'no-store');
});

test('Vercel serverless route keeps code assist protected', async () => {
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


const vitrinaGroqEnv = {
  ...freeGroqEnv,
  MARK7_AI_VITRINA_ENABLED: 'true',
  MARK7_AI_VITRINA_TOKEN: VITRINA_TOKEN
};

test('Vitrina proposal capability requires the separate flag and dedicated token', () => {
  assert.equal(aiModelStatus(freeGroqEnv).vitrinaProposalEnabled, false);
  assert.equal(aiModelStatus({ ...freeGroqEnv, MARK7_AI_VITRINA_ENABLED: 'true' }).vitrinaProposalEnabled, false);
  assert.equal(aiModelStatus(vitrinaGroqEnv).vitrinaAuthConfigured, true);
  assert.equal(aiModelStatus(vitrinaGroqEnv).vitrinaProposalEnabled, true);
});

test('Vitrina marketing proposal is generated by the fixed Groq model and remains proposal-only', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    calls.push({ url: String(input), body: JSON.parse(init.body || '{}') });
    return new Response(JSON.stringify({
      id: 'chatcmpl-vitrina-test', object: 'chat.completion', created: 1,
      model: GROQ_MODEL_ID,
      choices: [{ index: 0, message: { role: 'assistant', content: 'Plan comercial de prueba' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 12, completion_tokens: 8, total_tokens: 20 }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await createTaskProposal({
      task: 'marketing',
      prompt: 'Diseña un plan de marketing para mi tienda',
      context: 'Tienda de prueba; un producto disponible; moneda COP.',
      language: 'es'
    }, vitrinaGroqEnv);
    assert.equal(result.provider, 'groq');
    assert.equal(result.task, 'marketing');
    assert.equal(result.proposal, 'Plan comercial de prueba');
    assert.equal(result.mode, 'proposal-only');
    assert.equal(result.requires_human_approval, true);
    assert.equal(result.external_actions, false);
    assert.equal(result.repository_writes, false);
    assert.equal(result.command_execution, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(calls[0].body.model, GROQ_MODEL_ID);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Vitrina proposal API requires its dedicated enable flag and allowlisted task', async () => {
  const request = {
    method: 'POST',
    headers: { authorization: `Bearer ${VITRINA_TOKEN}`, 'content-type': 'application/json' },
    body: { task: 'marketing', prompt: 'Prepara una propuesta comercial' }
  };
  function responseCapture() {
    let statusCode;
    let body;
    return {
      res: {
        setHeader() {},
        status(code) { statusCode = code; return this; },
        json(value) { body = value; return value; },
        end(value) { body = JSON.parse(value); }
      },
      read: () => ({ statusCode, body })
    };
  }
  const disabled = responseCapture();
  await handleAIRequest(request, disabled.res, '/api/ai/proposal', { ...freeGroqEnv, MARK7_AI_VITRINA_TOKEN: VITRINA_TOKEN });
  assert.equal(disabled.read().statusCode, 503);
  assert.deepEqual(disabled.read().body, { error: 'vitrina_proposal_not_available' });

  const invalidTask = responseCapture();
  await handleAIRequest({ ...request, body: { task: 'send_whatsapp', prompt: 'Send a message' } },
    invalidTask.res, '/api/ai/proposal', vitrinaGroqEnv);
  assert.equal(invalidTask.read().statusCode, 400);
  assert.deepEqual(invalidTask.read().body, { error: 'invalid_input' });
});


test('Vitrina assistant proposal accepts trusted application rules and remains proposal-only', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    calls.push({ url: String(input), body: JSON.parse(init.body || '{}') });
    return new Response(JSON.stringify({
      id: 'chatcmpl-vitrina-assistant-test', object: 'chat.completion', created: 1,
      model: GROQ_MODEL_ID,
      choices: [{ index: 0, message: { role: 'assistant', content: 'Respuesta de asistencia de prueba' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 7, total_tokens: 17 }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await createTaskProposal({
      task: 'assistant',
      prompt: 'Responde a la consulta del cliente',
      context: 'El cliente pregunta por el estado del pedido; no se adjuntó una orden.',
      language: 'es',
      application_instructions: 'Responde amable y brevemente. Si falta información, no inventes.'
    }, vitrinaGroqEnv);
    assert.equal(result.provider, 'groq');
    assert.equal(result.task, 'assistant');
    assert.equal(result.proposal, 'Respuesta de asistencia de prueba');
    assert.equal(result.requires_human_approval, true);
    assert.equal(result.external_actions, false);
    assert.equal(result.repository_writes, false);
    assert.equal(result.command_execution, false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.model, GROQ_MODEL_ID);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Vitrina proposal endpoint accepts application instructions only behind auth and the separate feature flag', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    id: 'chatcmpl-vitrina-endpoint-test', object: 'chat.completion', created: 1,
    model: GROQ_MODEL_ID,
    choices: [{ index: 0, message: { role: 'assistant', content: 'Respuesta propuesta' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 6, completion_tokens: 4, total_tokens: 10 }
  }), { status: 200, headers: { 'content-type': 'application/json' } });
  try {
    const request = {
      method: 'POST',
      headers: { authorization: `Bearer ${VITRINA_TOKEN}`, 'content-type': 'application/json' },
      body: {
        task: 'assistant',
        prompt: 'Responde al cliente',
        context: 'Contexto de prueba',
        application_instructions: 'No inventes datos.'
      }
    };
    let statusCode;
    let body;
    const res = {
      setHeader() {},
      status(code) { statusCode = code; return this; },
      json(value) { body = value; return value; },
      end(value) { body = JSON.parse(value); }
    };
    await handleAIRequest(request, res, '/api/ai/proposal', vitrinaGroqEnv);
    assert.equal(statusCode, 200);
    assert.equal(body.task, 'assistant');
    assert.equal(body.requires_human_approval, true);
    assert.equal(body.external_actions, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('General App 7 token cannot authenticate the Vitrina proposal endpoint', async () => {
  const request = {
    method: 'POST',
    headers: { authorization: `Bearer ${API_TOKEN}`, 'content-type': 'application/json' },
    body: { task: 'marketing', prompt: 'Prepare a proposal' }
  };
  let statusCode;
  let body;
  const res = {
    setHeader() {},
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return value; },
    end(value) { body = JSON.parse(value); }
  };
  await handleAIRequest(request, res, '/api/ai/proposal', vitrinaGroqEnv);
  assert.equal(statusCode, 401);
  assert.deepEqual(body, { error: 'unauthorized' });
});
