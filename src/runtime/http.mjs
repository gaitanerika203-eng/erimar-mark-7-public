import { verifyFirebaseIdToken } from './firebase-auth.mjs';
import { getRuntimeStore } from './mongo-store.mjs';
import { makeId, validateArtifact, validateCheckpoint, validateId, validateIdempotencyKey, validateProjectInput, validateTaskInput } from './contracts.mjs';

const MAX_BODY_BYTES = 256 * 1024;
const rateWindows = new Map();
function enforceRateLimit(ownerUid, key, max = 60, windowMs = 60_000) {
  const now = Date.now(); const id = ownerUid + ':' + key;
  const recent = (rateWindows.get(id) || []).filter(ts => now - ts < windowMs);
  if (recent.length >= max) throw Object.assign(new Error('rate_limit_exceeded'), { status: 429 });
  recent.push(now); rateWindows.set(id, recent);
  if (rateWindows.size > 5000) rateWindows.clear();
}
const json = (res, status, body) => {
  if (typeof res.status === 'function' && typeof res.json === 'function') return res.status(status).json(body);
  res.statusCode = status;
  res.setHeader('content-type','application/json; charset=utf-8');
  res.setHeader('cache-control','no-store');
  res.setHeader('x-content-type-options','nosniff');
  res.end(JSON.stringify(body));
};
async function readBody(req) {
  if (req.body !== undefined) {
    const serialized = JSON.stringify(req.body);
    if (Buffer.byteLength(serialized) > MAX_BODY_BYTES) return { error: 'payload_too_large' };
    return { value: req.body };
  }
  const chunks=[]; let size=0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return { error: 'payload_too_large' };
    chunks.push(chunk);
  }
  try { return { value: chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {} }; }
  catch { return { error: 'invalid_json' }; }
}
function safeError(error) {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  const code = typeof error?.message === 'string' && /^[a-z0-9_]{3,80}$/.test(error.message) ? error.message : 'runtime_request_failed';
  return { status, body: { error: code } };
}
async function ownerFor(req, env) {
  return verifyFirebaseIdToken(req.headers?.authorization, env.MARK7_FIREBASE_PROJECT_ID, { fetchImpl: globalThis.fetch });
}
async function ensureProject(store, ownerUid, projectId) {
  return store.projects.findOne({ ownerUid, id: projectId });
}
async function executeRoute(req, path, env, ownerUid) {
  const store = await getRuntimeStore(env);
  const parts = path.split('/').filter(Boolean);
  if (path === '/api/runtime/projects' && req.method === 'GET') {
    const list = await store.projects.find({ ownerUid }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0 } }).sort({ updatedAt: -1 }).limit(50).toArray();
    return { status: 200, body: { projects: list } };
  }
  if (path === '/api/runtime/projects' && req.method === 'POST') {
    const parsed = await readBody(req); if(parsed.error) return {status:413,body:{error:parsed.error}};
    const input = validateProjectInput(parsed.value);
    const key = validateIdempotencyKey(req.headers?.['idempotency-key']);
    const existing = await store.projects.findOne({ ownerUid, idempotencyKey: key });
    if (existing) { if (existing.slug !== input.slug || existing.name !== input.name || existing.template !== input.template || existing.description !== input.description) return {status:409,body:{error:'idempotency_key_conflict'}}; const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, ...project } = existing; void _id; void _ownerUid; void _idem; return { status: 200, body: { project, reused: true } }; }
    const now = new Date();
    const doc = { id: makeId(), ownerUid, idempotencyKey: key, ...input, state: 'active', version: 1, createdAt: now, updatedAt: now };
    try { await store.projects.insertOne(doc); }
    catch (error) {
      if (error?.code === 11000) {
        const byKey = await store.projects.findOne({ ownerUid, idempotencyKey: key });
        if (byKey && byKey.slug === input.slug) { const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, ...project } = byKey; void _id; void _ownerUid; void _idem; return { status: 200, body: { project, reused: true } }; }
        return { status: 409, body: { error: 'project_slug_or_idempotency_conflict' } };
      }
      throw error;
    }
    const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, ...project } = doc; void _id; void _ownerUid; void _idem;
    return { status: 201, body: { project } };
  }
  if (parts[2] === 'projects' && parts.length >= 4) {
    const projectId = validateId(parts[3], 'project_id');
    const project = await ensureProject(store, ownerUid, projectId);
    if (!project) return { status: 404, body: { error: 'project_not_found' } };
    if (parts.length === 4 && req.method === 'GET') {
      const { _id, ownerUid: _ownerUid, ...value } = project; void _id; void _ownerUid;
      return { status: 200, body: { project: value } };
    }
    if (parts.length === 5 && parts[4] === 'tasks' && req.method === 'GET') {
      const list = await store.tasks.find({ ownerUid, projectId }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0 } }).sort({ createdAt: -1 }).limit(50).toArray();
      return { status: 200, body: { tasks: list } };
    }
    if (parts.length === 5 && parts[4] === 'tasks' && req.method === 'POST') {
      const parsed = await readBody(req); if(parsed.error) return {status:413,body:{error:parsed.error}};
      const input = validateTaskInput(parsed.value);
      const key = validateIdempotencyKey(req.headers?.['idempotency-key']);
      const now = new Date();
      const doc = {
        id: makeId(), ownerUid, projectId, ...input, idempotencyKey: key,
        status: 'pending_approval', approval: { required: true, approvedAt: null },
        execution: { enabled: false, state: 'sandbox_not_configured', note: 'No code is executed by this API.' },
        createdAt: now, updatedAt: now
      };
      try { await store.tasks.insertOne(doc); }
      catch (error) {
        if (error?.code === 11000) {
          const existing = await store.tasks.findOne({ ownerUid, idempotencyKey: key }, { projection: { _id: 0 } });
          if (existing && existing.projectId === projectId && existing.type === input.type && existing.goal === input.goal && JSON.stringify(existing.requirements || []) === JSON.stringify(input.requirements) && JSON.stringify(existing.metadata || {}) === JSON.stringify(input.metadata)) { const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, ...task } = existing; void _id; void _ownerUid; void _idem; return { status: 200, body: { task, reused: true } }; }
          return { status: 409, body: { error: 'idempotency_key_conflict' } };
        }
        throw error;
      }
      const { _id, ownerUid: _ownerUid, idempotencyKey: _idempotencyKey, ...task } = doc; void _id; void _ownerUid; void _idempotencyKey;
      await store.projects.updateOne({ ownerUid, id: projectId }, { $set: { updatedAt: now }, $inc: { version: 1 } });
      return { status: 201, body: { task } };
    }
    if (parts.length === 5 && parts[4] === 'checkpoints' && req.method === 'GET') {
      const list = await store.checkpoints.find({ ownerUid, projectId }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0, snapshot: 0 } }).sort({ createdAt: -1 }).limit(30).toArray();
      return { status: 200, body: { checkpoints: list } };
    }
    if (parts.length === 5 && parts[4] === 'checkpoints' && req.method === 'POST') {
      const parsed = await readBody(req); if(parsed.error) return {status:413,body:{error:parsed.error}};
      const input = validateCheckpoint(parsed.value);
      const key = validateIdempotencyKey(req.headers?.['idempotency-key']);
      const prior = await store.checkpoints.findOne({ ownerUid, idempotencyKey: key });
      if (prior) { if (prior.projectId !== projectId || prior.sha256 !== input.sha256 || prior.label !== input.label || prior.summary !== input.summary) return {status:409,body:{error:'idempotency_key_conflict'}}; const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, snapshot, ...checkpoint } = prior; void _id; void _ownerUid; void _idem; void snapshot; return { status: 200, body: { checkpoint, reused: true } }; }
      const now = new Date();
      const doc = { id: makeId(), ownerUid, projectId, idempotencyKey: key, ...input, createdAt: now };
      try { await store.checkpoints.insertOne(doc); } catch(error) { if(error?.code===11000) return {status:409,body:{error:'idempotency_key_conflict'}}; throw error; }
      const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, snapshot, ...checkpoint } = doc; void _id; void _ownerUid; void _idem; void snapshot;
      return { status: 201, body: { checkpoint } };
    }
    if (parts.length === 5 && parts[4] === 'artifacts' && req.method === 'GET') {
      const list = await store.artifacts.find({ ownerUid, projectId }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0, content: 0 } }).sort({ createdAt: -1 }).limit(30).toArray();
      return { status: 200, body: { artifacts: list } };
    }
    if (parts.length === 5 && parts[4] === 'artifacts' && req.method === 'POST') {
      const parsed = await readBody(req); if(parsed.error) return {status:413,body:{error:parsed.error}};
      const input = validateArtifact(parsed.value);
      const key = validateIdempotencyKey(req.headers?.['idempotency-key']);
      const prior = await store.artifacts.findOne({ ownerUid, idempotencyKey: key });
      if (prior) { if (prior.sha256 !== input.sha256 || prior.projectId !== projectId || prior.name !== input.name || prior.contentType !== input.contentType) return {status:409,body:{error:'idempotency_key_conflict'}}; const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, content, ...artifact } = prior; void _id; void _ownerUid; void _idem; void content; return {status:200,body:{artifact,reused:true}}; }
      const now = new Date();
      const doc = { id: makeId(), ownerUid, projectId, idempotencyKey: key, ...input, createdAt: now };
      try { await store.artifacts.insertOne(doc); } catch(error) { if(error?.code===11000) return {status:409,body:{error:'idempotency_key_conflict'}}; throw error; }
      const { _id, ownerUid: _ownerUid, idempotencyKey: _idem, content, ...artifact } = doc; void _id; void _ownerUid; void _idem; void content;
      return { status: 201, body: { artifact } };
    }
  }
  if (parts[2] === 'tasks' && ((parts.length === 4) || (parts.length === 5 && parts[4] === 'approve'))) {
    const taskId = validateId(parts[3], 'task_id');
    const task = await store.tasks.findOne({ ownerUid, id: taskId });
    if (!task) return { status: 404, body: { error: 'task_not_found' } };
    if (req.method === 'GET') {
      const { _id, ownerUid: _ownerUid, idempotencyKey: _idempotencyKey, ...value } = task; void _id; void _ownerUid; void _idempotencyKey;
      return { status: 200, body: { task: value } };
    }
    if (req.method === 'POST' && parts.length === 5 && parts[4] === 'approve') {
      const parsed = await readBody(req); if(parsed.error) return {status:413,body:{error:parsed.error}};
      if (Object.keys(parsed.value || {}).some(key => key !== 'confirm') || parsed.value?.confirm !== true) return { status: 400, body: { error: 'explicit_approval_required' } };
      if (task.status !== 'pending_approval') return { status: 409, body: { error: 'task_not_pending_approval' } };
      const now = new Date();
      const result = await store.tasks.findOneAndUpdate(
        { ownerUid, id: taskId, status: 'pending_approval' },
        { $set: { status: 'approved_waiting_worker', 'approval.approvedAt': now, updatedAt: now } },
        { returnDocument: 'after' }
      );
      const { _id, ownerUid: _ownerUid, idempotencyKey: _idempotencyKey, ...value } = result; void _id; void _ownerUid; void _idempotencyKey;
      return { status: 200, body: { task: value, execution: 'not_started', reason: 'sandbox_worker_not_available' } };
    }
  }
  if (parts[2] === 'checkpoints' && parts.length === 4 && req.method === 'GET') {
    const checkpointId = validateId(parts[3], 'checkpoint_id');
    const checkpoint = await store.checkpoints.findOne({ ownerUid, id: checkpointId }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0 } });
    if (!checkpoint) return { status: 404, body: { error: 'checkpoint_not_found' } };
    return { status: 200, body: { checkpoint } };
  }
  if (parts[2] === 'artifacts' && parts.length === 4 && req.method === 'GET') {
    const artifactId = validateId(parts[3], 'artifact_id');
    const artifact = await store.artifacts.findOne({ ownerUid, id: artifactId }, { projection: { _id: 0, ownerUid: 0, idempotencyKey: 0 } });
    if (!artifact) return { status: 404, body: { error: 'artifact_not_found' } };
    return { status: 200, body: { artifact } };
  }
  return { status: 404, body: { error: 'not_found' } };
}

export async function handleRuntimeRequest(req, res, path, env = process.env) {
  if (path === '/api/runtime/status' && req.method === 'GET') {
    return json(res, 200, {
      enabled: env.MARK7_RUNTIME_ENABLED === 'true',
      firebaseProjectConfigured: Boolean(env.MARK7_FIREBASE_PROJECT_ID),
      mongoConfigured: Boolean(env.MARK7_MONGODB_URI),
      persistence: env.MARK7_RUNTIME_ENABLED === 'true' && Boolean(env.MARK7_MONGODB_URI) ? 'configured_unverified' : 'setup_required',
      sandboxWorker: 'not_available',
      codeExecution: false,
      productionWrites: false
    });
  }
  if (!path.startsWith('/api/runtime/')) return false;
  try {
    const owner = await ownerFor(req, env);
    enforceRateLimit(owner.uid, req.method + ':' + path);
    const result = await executeRoute(req, path, env, owner.uid);
    return json(res, result.status, result.body);
  } catch (error) {
    const result = safeError(error);
    return json(res, result.status, result.body);
  }
}
