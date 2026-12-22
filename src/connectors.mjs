const MAX_FILE_BYTES = 64 * 1024;
const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export const connectorCatalog = Object.freeze([
  { id: 'github-public', name: 'GitHub Public', protocol: 'REST', status: 'active', access: 'read-only', scopes: [], description: 'Consulta metadatos y archivos de repositorios públicos. No necesita token.' },
  { id: 'openapi', name: 'OpenAPI / Swagger', protocol: 'OpenAPI', status: 'planned', access: 'per-connector', scopes: [], description: 'Importación de herramientas REST con contrato OpenAPI revisado.' },
  { id: 'mcp-http', name: 'MCP over HTTP', protocol: 'MCP', status: 'planned', access: 'per-connector', scopes: [], description: 'Conexión futura a servidores MCP HTTPS autorizados.' },
  { id: 'dify', name: 'Dify', protocol: 'API / Plugin', status: 'planned', access: 'per-workspace', scopes: [], description: 'Conexión futura con espacios Dify mediante API, plugin u OpenAPI.' },
  { id: 'erimar-private', name: 'ERIMAR Private Services', protocol: 'REST / MCP', status: 'disabled', access: 'explicit-approval', scopes: [], description: 'STYLE, VITRINA, STUDIO y servicios privados: requieren endpoints y autorización separados.' }
]);

function validateRepo(owner, repo) {
  if (typeof owner !== 'string' || !OWNER_RE.test(owner) || typeof repo !== 'string' || !REPO_RE.test(repo) || repo === '.' || repo === '..') {
    const error = new Error('invalid_repository');
    error.statusCode = 400;
    throw error;
  }
}

async function githubGet(url, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
      signal: AbortSignal.timeout(8000)
    });
  } catch {
    const error = new Error('github_unavailable');
    error.statusCode = 502;
    throw error;
  }
  if (response.status === 404) {
    const error = new Error('public_repository_or_file_not_found');
    error.statusCode = 404;
    throw error;
  }
  if (response.status === 403 || response.status === 429) {
    const error = new Error('github_rate_limited');
    error.statusCode = 429;
    throw error;
  }
  if (!response.ok) {
    const error = new Error('github_request_failed');
    error.statusCode = 502;
    throw error;
  }
  return response.json();
}

export async function readPublicRepository({ owner, repo, fetchImpl = fetch }) {
  validateRepo(owner, repo);
  const data = await githubGet(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, fetchImpl);
  if (data.private === true) {
    const error = new Error('public_repository_only');
    error.statusCode = 403;
    throw error;
  }
  return {
    connector: 'github-public',
    access: 'read-only',
    repository: {
      name: data.name,
      full_name: data.full_name,
      description: data.description ?? null,
      html_url: data.html_url,
      default_branch: data.default_branch,
      language: data.language ?? null,
      archived: Boolean(data.archived),
      stars: Number(data.stargazers_count) || 0,
      updated_at: data.updated_at
    }
  };
}

export async function readPublicFile({ owner, repo, path = '', ref, fetchImpl = fetch }) {
  validateRepo(owner, repo);
  if (typeof path !== 'string' || path.length > 500 || path.split('/').some(part => part === '.' || part === '..')) {
    const error = new Error('invalid_path');
    error.statusCode = 400;
    throw error;
  }
  if (ref !== undefined && (typeof ref !== 'string' || !ref.trim() || ref.length > 128)) {
    const error = new Error('invalid_ref');
    error.statusCode = 400;
    throw error;
  }
  const safePath = path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${safePath ? `/${safePath}` : ''}`;
  const url = ref ? `${endpoint}?ref=${encodeURIComponent(ref)}` : endpoint;
  const data = await githubGet(url, fetchImpl);
  if (Array.isArray(data)) {
    return { connector: 'github-public', access: 'read-only', type: 'directory', entries: data.slice(0, 100).map(item => ({ name: item.name, path: item.path, type: item.type, html_url: item.html_url })) };
  }
  if (!data || data.type !== 'file' || typeof data.content !== 'string') {
    const error = new Error('file_not_supported');
    error.statusCode = 415;
    throw error;
  }
  if (Number(data.size) > MAX_FILE_BYTES) {
    const error = new Error('file_too_large');
    error.statusCode = 413;
    throw error;
  }
  let content;
  try { content = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8'); }
  catch {
    const error = new Error('file_decode_failed');
    error.statusCode = 502;
    throw error;
  }
  return {
    connector: 'github-public',
    access: 'read-only',
    type: 'file',
    file: { name: data.name, path: data.path, html_url: data.html_url, size: Number(data.size) || Buffer.byteLength(content), content: content.slice(0, MAX_FILE_BYTES), truncated: content.length > MAX_FILE_BYTES }
  };
}
