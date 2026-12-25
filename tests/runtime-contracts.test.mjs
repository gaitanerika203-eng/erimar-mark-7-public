import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProjectInput, validateTaskInput, validateCheckpoint, validateArtifact, validateIdempotencyKey, sha256 } from '../src/runtime/contracts.mjs';

test('project contracts reject unknown fields and malformed slugs', () => {
  assert.throws(() => validateProjectInput({ name:'Project', slug:'Bad Slug' }), /project_input_invalid/);
  assert.throws(() => validateProjectInput({ name:'Project', slug:'safe-slug', ownerUid:'spoofed' }), /project_fields_invalid/);
  assert.deepEqual(validateProjectInput({ name:'Store Builder', slug:'store-builder', template:'web-app' }), {
    name:'Store Builder', slug:'store-builder', description:'', template:'web-app'
  });
});
test('task contracts allowlisted and bounded', () => {
  assert.throws(() => validateTaskInput({ type:'shell', goal:'run anything' }), /task_input_invalid/);
  assert.throws(() => validateTaskInput({ type:'build', goal:'Build', ownerUid:'victim' }), /task_fields_invalid/);
  assert.equal(validateTaskInput({ type:'build', goal:'Build the app' }).type, 'build');
});
test('checkpoint snapshots are size bounded and hashed', () => {
  const checkpoint = validateCheckpoint({ label:'Initial', snapshot:{ files:['README.md'], version:1 } });
  assert.equal(checkpoint.sha256, sha256(JSON.stringify(checkpoint.snapshot)));
  assert.throws(() => validateCheckpoint({ label:'Too big', snapshot:{ data:'x'.repeat(70000) } }), /checkpoint_input_invalid/);
});
test('artifact contents get deterministic SHA-256 receipts and bounded size', () => {
  const artifact = validateArtifact({ name:'README.md', content:'hello', contentType:'text/markdown' });
  assert.equal(artifact.sha256, sha256('hello'));
  assert.throws(() => validateArtifact({ name:'bad.bin', content:'x', contentType:'application/octet-stream' }), /artifact_input_invalid/);
});
test('idempotency keys are mandatory and bounded', () => {
  assert.throws(() => validateIdempotencyKey('x'), /idempotency_key_required/);
  assert.equal(validateIdempotencyKey('mark7-task-0001'), 'mark7-task-0001');
});
