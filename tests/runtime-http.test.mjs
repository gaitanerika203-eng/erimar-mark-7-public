import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRuntimeRequest } from '../src/runtime/http.mjs';

test('private runtime fails closed without an authenticated Firebase session', async () => {
  const req = { method:'GET', headers:{} };
  let status; let body;
  const res = { setHeader(){}, status(code){status=code;return this;}, json(value){body=value;return value;}, end(value){body=JSON.parse(value);} };
  await handleRuntimeRequest(req, res, '/api/runtime/projects', {
    MARK7_RUNTIME_ENABLED:'true',
    MARK7_FIREBASE_PROJECT_ID:'erimar-test-project',
    MARK7_MONGODB_URI:'mongodb://127.0.0.1:27017/?directConnection=true'
  });
  assert.equal(status,401);
  assert.deepEqual(body,{error:'authentication_required'});
});

test('runtime status never claims an unverified sandbox is available', async () => {
  let status; let body;
  const res = { setHeader(){}, status(code){status=code;return this;}, json(value){body=value;return value;}, end(value){body=JSON.parse(value);} };
  await handleRuntimeRequest({method:'GET',headers:{}},res,'/api/runtime/status',{MARK7_RUNTIME_ENABLED:'true',MARK7_FIREBASE_PROJECT_ID:'project-x',MARK7_MONGODB_URI:'mongodb+srv://example'});
  assert.equal(status,200);
  assert.equal(body.sandboxWorker,'not_available');
  assert.equal(body.codeExecution,false);
  assert.equal(body.persistence,'configured_unverified');
});
