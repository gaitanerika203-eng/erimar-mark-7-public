import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyFirebaseIdToken, resetFirebaseJwksCache } from '../src/runtime/firebase-auth.mjs';

function tokenFor(projectId, uid, privateKey, kid='test-kid', exp=Math.floor(Date.now()/1000)+600) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg:'RS256', typ:'JWT', kid });
  const payload = encode({
    aud: projectId,
    iss: 'https://securetoken.google.com/' + projectId,
    sub: uid,
    iat: Math.floor(Date.now()/1000),
    exp,
    auth_time: Math.floor(Date.now()/1000)
  });
  const input = header + '.' + payload;
  return input + '.' + sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url');
}

test('Firebase identity is derived only from a valid RS256 signed token', async () => {
  resetFirebaseJwksCache();
  const projectId = 'erimar-test-project';
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format:'jwk' }), kid:'test-kid', alg:'RS256', use:'sig' };
  const fetchImpl = async url => {
    assert.equal(url, 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    return new Response(JSON.stringify({ keys:[jwk] }), { status:200, headers:{ 'content-type':'application/json', 'cache-control':'public, max-age=300' } });
  };
  const token = tokenFor(projectId, 'firebase-uid-123', privateKey);
  const owner = await verifyFirebaseIdToken('Bearer ' + token, projectId, { fetchImpl });
  assert.equal(owner.uid, 'firebase-uid-123');
});

test('Firebase identity rejects wrong project, altered signature and missing bearer', async () => {
  resetFirebaseJwksCache();
  const projectId = 'erimar-test-project';
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format:'jwk' }), kid:'test-kid', alg:'RS256', use:'sig' };
  const fetchImpl = async () => new Response(JSON.stringify({ keys:[jwk] }), { status:200, headers:{ 'cache-control':'max-age=300' } });
  const token = tokenFor(projectId, 'owner-1', privateKey);
  await assert.rejects(() => verifyFirebaseIdToken(token, projectId, { fetchImpl }), /authentication_required/);
  await assert.rejects(() => verifyFirebaseIdToken('Bearer ' + token, 'another-project', { fetchImpl }), /invalid_token_claims/);
  const tampered = token.slice(0, -3) + 'abc';
  await assert.rejects(() => verifyFirebaseIdToken('Bearer ' + tampered, projectId, { fetchImpl }), /invalid_token_signature/);
});
