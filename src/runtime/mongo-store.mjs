import { MongoClient } from 'mongodb';

let clientPromise;
let storePromise;
function connectionString(value) {
  if (typeof value !== 'string' || !value.trim()) throw Object.assign(new Error('runtime_database_not_configured'), { status: 503 });
  let url;
  try { url = new URL(value); } catch { throw Object.assign(new Error('runtime_database_url_invalid'), { status: 503 }); }
  if (!['mongodb:','mongodb+srv:'].includes(url.protocol)) throw Object.assign(new Error('runtime_database_url_invalid'), { status: 503 });
  if (process.env.NODE_ENV === 'production' && ['localhost','127.0.0.1','::1'].includes(url.hostname)) throw Object.assign(new Error('runtime_database_localhost_forbidden'), { status: 503 });
  if (process.env.NODE_ENV === 'production' && url.protocol === 'mongodb:' &&
      url.searchParams.get('tls') !== 'true' && url.searchParams.get('ssl') !== 'true') {
    throw Object.assign(new Error('runtime_database_tls_required'), { status: 503 });
  }
}
export async function getRuntimeStore(env = process.env) {
  if (env.MARK7_RUNTIME_ENABLED !== 'true') throw Object.assign(new Error('runtime_disabled'), { status: 503 });
  connectionString(env.MARK7_MONGODB_URI);
  if (!clientPromise) {
    const client = new MongoClient(env.MARK7_MONGODB_URI, {
      appName: 'ERIMAR-MARK7-Runtime',
      maxPoolSize: 5,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      retryWrites: true
    });
    clientPromise = client.connect().then(() => client).catch(error => { clientPromise = undefined; throw error; });
  }
  const client = await clientPromise;
  if (!storePromise) {
    const db = client.db(env.MARK7_MONGODB_DATABASE || 'erimar_mark7');
    const projects = db.collection('mark7_projects');
    const tasks = db.collection('mark7_tasks');
    const checkpoints = db.collection('mark7_checkpoints');
    const artifacts = db.collection('mark7_artifacts');
    storePromise = (async () => {
      await Promise.all([
        projects.createIndex({ ownerUid: 1, slug: 1 }, { unique: true, name: 'owner_slug_unique' }),
        projects.createIndex({ ownerUid: 1, idempotencyKey: 1 }, { unique: true, name: 'owner_project_idem_unique' }),
        projects.createIndex({ ownerUid: 1, updatedAt: -1 }, { name: 'owner_projects_updated' }),
        tasks.createIndex({ ownerUid: 1, idempotencyKey: 1 }, { unique: true, name: 'owner_task_idem_unique' }),
        tasks.createIndex({ ownerUid: 1, projectId: 1, createdAt: -1 }, { name: 'project_tasks_recent' }),
        tasks.createIndex({ ownerUid: 1, status: 1, createdAt: 1 }, { name: 'owner_tasks_status' }),
        checkpoints.createIndex({ ownerUid: 1, projectId: 1, createdAt: -1 }, { name: 'project_checkpoints_recent' }),
        checkpoints.createIndex({ ownerUid: 1, idempotencyKey: 1 }, { unique: true, name: 'owner_checkpoint_idem_unique' }),
        artifacts.createIndex({ ownerUid: 1, projectId: 1, createdAt: -1 }, { name: 'project_artifacts_recent' }),
        artifacts.createIndex({ ownerUid: 1, idempotencyKey: 1 }, { unique: true, name: 'owner_artifact_idem_unique' }),
        artifacts.createIndex({ ownerUid: 1, id: 1 }, { unique: true, name: 'owner_artifact_id_unique' })
      ]);
      return Object.freeze({ projects, tasks, checkpoints, artifacts });
    })().catch(error => { storePromise = undefined; throw error; });
  }
  return storePromise;
}
export async function closeRuntimeStoreForTests() {
  const client = await clientPromise?.catch(() => undefined);
  storePromise = undefined; clientPromise = undefined;
  await client?.close();
}
