import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { capabilities, metrics, plan } from './core.mjs';
import { connectorCatalog, readPublicRepository, readPublicFile } from './connectors.mjs';

const json = (res, code, data) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(JSON.stringify(data));
};
const asyncRoute = (res, operation) => operation
  .then(data => json(res, 200, data))
  .catch(error => json(res, Number(error.statusCode) || 500, { error: error.message || 'internal_error' }));

export const handler = async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.searchParams.get('__path') || url.pathname;
  if (req.method === 'GET' && path === '/') {
    const { readFileSync } = await import('node:fs');
    const dashboard = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    return res.end(dashboard);
  }
  if (req.method === 'GET' && path === '/healthz') return json(res, 200, { status: 'ok', mode: 'plan-only+read-only-connectors' });
  if (req.method === 'GET' && path === '/api/capabilities') return json(res, 200, { capabilities, providers: ['Ubuntu', 'Docker', 'Vercel', 'Netlify', 'Render'], connector_mode: 'read-only-first' });
  if (req.method === 'GET' && path === '/api/connectors') return json(res, 200, { connectors: connectorCatalog, policy: { writes_enabled: false, external_deployments_enabled: false, approval_required_for_sensitive_actions: true } });
  if (req.method === 'GET' && path === '/api/connectors/github/repository') {
    return asyncRoute(res, readPublicRepository({ owner: url.searchParams.get('owner'), repo: url.searchParams.get('repo') }));
  }
  if (req.method === 'GET' && path === '/api/connectors/github/contents') {
    return asyncRoute(res, readPublicFile({ owner: url.searchParams.get('owner'), repo: url.searchParams.get('repo'), path: url.searchParams.get('path') ?? '', ref: url.searchParams.get('ref') ?? undefined }));
  }
  if (req.method === 'GET' && path === '/api/telemetry') return json(res, 200, metrics());
  if (req.method === 'POST' && path === '/api/plan') {
    let data = '', size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 8192) { json(res, 413, { error: 'too_large' }); req.destroy(); return; }
      data += chunk;
    });
    req.on('end', () => {
      if (size > 8192) return;
      try { json(res, 200, plan(JSON.parse(data))); }
      catch { json(res, 400, { error: 'invalid_input' }); }
    });
    return;
  }
  return json(res, 404, { error: 'not_found' });
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  http.createServer(handler).listen(Number(process.env.PORT || 3000), '0.0.0.0');
}

// Vercel Node entrypoint compatibility: expose the HTTP handler as the default export.
export default handler;
