import { timingSafeEqual } from 'node:crypto';

const MAX_BODY_BYTES = 12 * 1024;
const MAX_RESPONSE_BYTES = 128 * 1024;
const MAX_QUERY_CHARS = 2000;

function send(res, status, value) {
  if (typeof res.status === 'function' && typeof res.json === 'function') return res.status(status).json(value);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.end(JSON.stringify(value));
}

function safeEqualBearer(header, expected) {
  if (typeof header !== 'string' || !header.startsWith('Bearer ') || typeof expected !== 'string' || expected.length < 32) return false;
  const received = Buffer.from(header.slice(7));
  const wanted = Buffer.from(expected);
  return received.length === wanted.length && received.length > 0 && timingSafeEqual(received, wanted);
}


function parseStyleBase(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) return null;
    return url.origin;
  } catch { return null; }
}

async function readBody(req) {
  if (req.body !== undefined) {
    let raw;
    try { raw = JSON.stringify(req.body); } catch { return { error: 'invalid_json' }; }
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
  try { return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) }; }
  catch { return { error: 'invalid_json' }; }
}

export async function handleErimarStyleBookStackSearch(req, res, { env = process.env, fetcher = fetch, caller = "style" } = {}) {
  res.setHeader?.('cache-control', 'no-store');
  res.setHeader?.('x-content-type-options', 'nosniff');
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }
  const expectedToken = caller === "vitrina" ? env.MARK7_VITRINA_RESEARCH_API_TOKEN : env.MARK7_STYLE_RESEARCH_API_TOKEN;
  if (!safeEqualBearer(req.headers?.authorization, expectedToken)) {
    return send(res, 401, { ok: false, error: 'unauthorized' });
  }
  if (!/^application\/json(?:\s*;|\s*$)/i.test(req.headers?.['content-type'] || '')) {
    return send(res, 415, { ok: false, error: 'unsupported_media_type' });
  }
  const base = parseStyleBase(env.ERIMAR_STYLE_GATEWAY_URL);
  const gatewayToken = env.ERIMAR_APP7_GATEWAY_TOKEN;
  if (!base || typeof gatewayToken !== 'string' || gatewayToken.length < 32) {
    return send(res, 503, { ok: false, error: 'style_gateway_not_configured' });
  }
  const parsed = await readBody(req);
  if (parsed.error === 'payload_too_large') return send(res, 413, { ok: false, error: parsed.error });
  if (parsed.error) return send(res, 400, { ok: false, error: parsed.error });
  const body = parsed.value;
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => key !== 'query') ||
      typeof body.query !== 'string' || !body.query.trim() || body.query.length > MAX_QUERY_CHARS) {
    return send(res, 400, { ok: false, error: 'invalid_query' });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetcher(`${base}/api/erimar-link-api?action=dify`, {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${gatewayToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ action: 'bookstack_search', query: body.query }),
      signal: controller.signal
    });
    const text = await response.text();
    if (Buffer.byteLength(text) > MAX_RESPONSE_BYTES) return send(res, 502, { ok: false, error: 'style_response_too_large' });
    let data;
    try { data = text ? JSON.parse(text) : {}; }
    catch { return send(res, 502, { ok: false, error: 'style_invalid_response' }); }
    if (!response.ok || data?.ok !== true) {
      return send(res, response.status >= 400 && response.status < 500 ? response.status : 502, {
        ok: false,
        error: typeof data?.error === 'string' ? data.error : 'style_gateway_error'
      });
    }
    return send(res, 200, { ok: true, tool: 'dify_bookstack_search', result: data.result, readOnly: true });
  } catch (error) {
    return send(res, error?.name === 'AbortError' ? 504 : 502, {
      ok: false,
      error: error?.name === 'AbortError' ? 'style_gateway_timeout' : 'style_gateway_unavailable'
    });
  } finally {
    clearTimeout(timer);
  }
}
