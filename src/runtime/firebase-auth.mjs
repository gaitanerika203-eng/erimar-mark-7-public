import { createPublicKey, verify as verifySignature } from 'node:crypto';

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwksCache = { keys: [], expiresAt: 0 };

function decodePart(part) {
  try { return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')); }
  catch { throw Object.assign(new Error('invalid_token'), { status: 401 }); }
}

async function signingKeys(fetchImpl, now) {
  if (jwksCache.expiresAt > now && jwksCache.keys.length) return jwksCache.keys;
  const response = await fetchImpl(JWKS_URL, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw Object.assign(new Error('identity_provider_unavailable'), { status: 503 });
  const payload = await response.json();
  if (!Array.isArray(payload.keys) || !payload.keys.length) throw Object.assign(new Error('identity_keys_unavailable'), { status: 503 });
  const cache = response.headers?.get?.('cache-control') || '';
  const seconds = Number(/max-age=(\d+)/i.exec(cache)?.[1] || 300);
  jwksCache = { keys: payload.keys, expiresAt: now + Math.min(Math.max(seconds, 60), 3600) * 1000 };
  return jwksCache.keys;
}

/** Verify Firebase ID tokens server-side. UID is always derived from the signed sub claim. */
export async function verifyFirebaseIdToken(authorization, projectId, {
  fetchImpl = globalThis.fetch,
  now = Date.now()
} = {}) {
  if (typeof projectId !== 'string' || !/^[a-z0-9-]{3,80}$/.test(projectId)) {
    throw Object.assign(new Error('firebase_project_not_configured'), { status: 503 });
  }
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
    throw Object.assign(new Error('authentication_required'), { status: 401 });
  }
  const token = authorization.slice(7).trim();
  if (token.length < 100 || token.length > 8192) throw Object.assign(new Error('invalid_token'), { status: 401 });
  const parts = token.split('.');
  if (parts.length !== 3) throw Object.assign(new Error('invalid_token'), { status: 401 });
  const header = decodePart(parts[0]);
  const claims = decodePart(parts[1]);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw Object.assign(new Error('invalid_token_algorithm'), { status: 401 });
  const keys = await signingKeys(fetchImpl, now);
  const jwk = keys.find(key => key.kid === header.kid && key.kty === 'RSA' && key.use === 'sig');
  if (!jwk) {
    jwksCache.expiresAt = 0;
    throw Object.assign(new Error('unknown_signing_key'), { status: 401 });
  }
  let valid = false;
  try {
    valid = verifySignature(
      'RSA-SHA256',
      Buffer.from(parts[0] + '.' + parts[1]),
      createPublicKey({ key: jwk, format: 'jwk' }),
      Buffer.from(parts[2], 'base64url')
    );
  } catch { valid = false; }
  if (!valid) throw Object.assign(new Error('invalid_token_signature'), { status: 401 });
  const seconds = Math.floor(now / 1000);
  if (claims.aud !== projectId ||
      claims.iss !== 'https://securetoken.google.com/' + projectId ||
      typeof claims.sub !== 'string' || claims.sub.length < 1 || claims.sub.length > 128 ||
      !Number.isFinite(claims.exp) || !Number.isFinite(claims.iat) || !Number.isFinite(claims.auth_time) ||
      claims.exp <= seconds || claims.iat > seconds + 60 || claims.auth_time > seconds + 60) {
    throw Object.assign(new Error('invalid_token_claims'), { status: 401 });
  }
  return Object.freeze({ uid: claims.sub, email: typeof claims.email === 'string' ? claims.email : undefined });
}

export function resetFirebaseJwksCache() { jwksCache = { keys: [], expiresAt: 0 }; }
