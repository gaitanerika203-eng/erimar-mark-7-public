import { createHash, randomUUID } from 'node:crypto';

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const ID = /^[A-Za-z0-9_-]{8,80}$/;
const IDEM = /^[A-Za-z0-9_.:-]{8,100}$/;

export function safeObject(value, label = 'payload') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Object.assign(new Error(label + '_invalid'), { status: 400 });
  return value;
}
export function validateProjectInput(value) {
  const body = safeObject(value);
  const allowed = new Set(['name','slug','description','template']);
  if (Object.keys(body).some(key => !allowed.has(key))) throw Object.assign(new Error('project_fields_invalid'), { status: 400 });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const template = typeof body.template === 'string' ? body.template.trim() : 'web-app';
  if (name.length < 2 || name.length > 80 || !SLUG.test(slug) || description.length > 1000 ||
      !['web-app','api','library','automation'].includes(template)) {
    throw Object.assign(new Error('project_input_invalid'), { status: 400 });
  }
  return { name, slug, description, template };
}
export function validateTaskInput(value) {
  const body = safeObject(value, 'task');
  const allowed = new Set(['type','goal','requirements','metadata']);
  if (Object.keys(body).some(key => !allowed.has(key))) throw Object.assign(new Error('task_fields_invalid'), { status: 400 });
  const type = body.type;
  const goal = typeof body.goal === 'string' ? body.goal.trim() : '';
  const requirements = body.requirements === undefined ? [] : body.requirements;
  if (!['plan','build','test','repair'].includes(type) || goal.length < 3 || goal.length > 2000 ||
      !Array.isArray(requirements) || requirements.length > 30 ||
      requirements.some(item => typeof item !== 'string' || item.length > 300)) {
    throw Object.assign(new Error('task_input_invalid'), { status: 400 });
  }
  const metadata = body.metadata === undefined ? {} : safeObject(body.metadata, 'metadata');
  if (JSON.stringify(metadata).length > 4000) throw Object.assign(new Error('task_metadata_too_large'), { status: 413 });
  return { type, goal, requirements, metadata };
}
export function validateId(value, label='id') {
  if (typeof value !== 'string' || !ID.test(value)) throw Object.assign(new Error(label + '_invalid'), { status: 400 });
  return value;
}
export function validateIdempotencyKey(value) {
  if (typeof value !== 'string' || !IDEM.test(value)) throw Object.assign(new Error('idempotency_key_required'), { status: 400 });
  return value;
}
export function makeId() { return randomUUID(); }
export function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
export function validateCheckpoint(value) {
  const body = safeObject(value, 'checkpoint');
  const allowed = new Set(['label','summary','snapshot']);
  if (Object.keys(body).some(key => !allowed.has(key))) throw Object.assign(new Error('checkpoint_fields_invalid'), { status: 400 });
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
  const snapshot = body.snapshot === undefined ? {} : safeObject(body.snapshot, 'snapshot');
  const serialized = JSON.stringify(snapshot);
  if (label.length < 2 || label.length > 80 || summary.length > 1000 || serialized.length > 64000) {
    throw Object.assign(new Error('checkpoint_input_invalid'), { status: 413 });
  }
  return { label, summary, snapshot, sha256: sha256(serialized) };
}
export function validateArtifact(value) {
  const body = safeObject(value, 'artifact');
  const allowed = new Set(['name','contentType','content']);
  if (Object.keys(body).some(key => !allowed.has(key))) throw Object.assign(new Error('artifact_fields_invalid'), { status: 400 });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const contentType = typeof body.contentType === 'string' ? body.contentType : 'text/plain';
  const content = typeof body.content === 'string' ? body.content : '';
  if (!name || name.length > 120 || !['text/plain','text/javascript','text/typescript','text/html','text/css','application/json','text/markdown'].includes(contentType) || Buffer.byteLength(content,'utf8') > 192 * 1024) {
    throw Object.assign(new Error('artifact_input_invalid'), { status: 413 });
  }
  return { name, contentType, content, sha256: sha256(content) };
}
