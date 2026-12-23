import { aiModelStatus, createCodeProposal, isAuthorizedAIRequest } from './models.mjs';

const MAX_BODY_BYTES = 24576;

function send(res, status, value) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(value);
  }
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  if (req.body !== undefined) {
    const raw = JSON.stringify(req.body);
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return { error: 'payload_too_large' };
    return { value: req.body };
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return { error: 'payload_too_large' };
    chunks.push(chunk);
  }
  try {
    return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
  } catch {
    return { error: 'invalid_json' };
  }
}

export async function handleAIRequest(req, res, path) {
  if (path === '/api/ai/status') {
    if (req.method !== 'GET') {
      if (typeof res.setHeader === 'function') res.setHeader('Allow', 'GET');
      return send(res, 405, { error: 'method_not_allowed' });
    }
    return send(res, 200, aiModelStatus());
  }

  if (path !== '/api/ai/code-assist') return false;
  if (req.method !== 'POST') {
    if (typeof res.setHeader === 'function') res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'method_not_allowed' });
  }
  if (!isAuthorizedAIRequest(req.headers?.authorization)) {
    return send(res, 401, { error: 'unauthorized' });
  }
  if (!/^application\/json(?:\s*;|\s*$)/i.test(req.headers?.['content-type'] || '')) {
    return send(res, 415, { error: 'unsupported_media_type' });
  }

  const parsed = await readBody(req);
  if (parsed.error === 'payload_too_large') return send(res, 413, { error: parsed.error });
  if (parsed.error) return send(res, 400, { error: parsed.error });
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(key => !['prompt', 'context', 'language', 'provider'].includes(key))) {
    return send(res, 400, { error: 'invalid_input' });
  }

  try {
    const result = await createCodeProposal(body);
    return send(res, 200, result);
  } catch (error) {
    if (error?.code === 'invalid_input' || error?.code === 'invalid_provider') {
      return send(res, 400, { error: error.code });
    }
    if (error?.code === 'provider_not_available') {
      return send(res, 503, { error: error.code });
    }
    return send(res, 502, { error: 'model_provider_unavailable' });
  }
}
