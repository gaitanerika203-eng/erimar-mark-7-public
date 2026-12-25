# Deployment guide (templates only)

- **Ubuntu**: install Node 22+, run `npm test && npm start`, configure firewall and TLS reverse proxy, avoid running as root.
- **Docker**: run `docker compose up --build` on a controlled host; service binds to `127.0.0.1:3000` and needs TLS proxy for public use. Docker CLI availability was not verified here.
- **Render**: import `render.yaml` and review available billing/plan settings. Automatic deployment is disabled.
- **Vercel**: use `api/index.mjs` with `vercel.json` as serverless adapter; telemetry remains ephemeral and non-global.
- **Netlify**: use `netlify/functions/mark7.mjs` and `public/index.html`; function metrics remain ephemeral and non-global.
- **Dify**: these files are NOT a native Dify Marketplace plugin yet. A proper SDK package, validated plugin manifest, tests, license compatibility and Marketplace approval are needed. Alternatively, connect an independently deployed HTTPS API as a Dify tool after authorization.

SOMAX is a request normalizer and deduplicator. SOMAS, TROPIC, MCI, MCSIPIM and AttentiCI names define planned stages; no real remote agent, worker queue, automatic CI/CD, payments, external AI model or connected database is shipped. The implementation is intentionally limited to plan-only actions.

Before public service: add per-user auth/tenant isolation, rate limiting, persistent encrypted state with retention, deployment rollback, monitoring and security review. Never log secrets or customer content.

## Private persistent project runtime

The runtime is separate from the public planning API and is **disabled by default**. For a private deployment, set these variables in the host secret manager:

- `MARK7_RUNTIME_ENABLED=true`
- `MARK7_FIREBASE_PROJECT_ID=<Firebase project that issues the user's ID tokens>`
- `MARK7_MONGODB_URI=<dedicated MongoDB connection URI with TLS>`
- `MARK7_MONGODB_DATABASE=erimar_mark7`

The browser sends a Firebase ID token as `Authorization: Bearer ...`. The server verifies its RS256 signature against Google's Firebase Secure Token public keys and derives the tenant UID from the signed `sub` claim. A UID supplied in JSON is rejected by the request contracts. The runtime creates indexes for owner+slug and owner+idempotency key, and separates projects, tasks, checkpoints and artifacts into App 7 collections. Use a database/user dedicated to App 7; do not reuse Faro's storage or permissions.

Private routes:
- `GET /api/runtime/status` — safe configuration status only; it does not test Mongo connectivity.
- `GET|POST /api/runtime/projects` — list/create the authenticated owner's projects.
- `GET /api/runtime/projects/:id` — read one owner-scoped project.
- `GET|POST /api/runtime/projects/:id/tasks` — list/create approval-gated tasks.
- `GET|POST /api/runtime/projects/:id/checkpoints` — list/save bounded snapshots; `GET /api/runtime/checkpoints/:id` retrieves a snapshot.
- `GET|POST /api/runtime/projects/:id/artifacts` — list/save bounded text artifacts (192 KiB maximum per artifact); `GET /api/runtime/artifacts/:id` retrieves one artifact.
- `GET /api/runtime/tasks/:id` and `POST /api/runtime/tasks/:id/approve` — inspect and explicitly approve a task.

Project, task, checkpoint and artifact creation require `Idempotency-Key`. Task approval changes the record to `approved_waiting_worker`; it does **not** execute code. The sandbox worker is currently unavailable and `MARK7_CODE_EXECUTION_ENABLED` must remain false. Never use `eval`, `node:vm` or unsandboxed shell commands as a substitute.

Before enabling:
1. Create a dedicated MongoDB database/user with TLS, least-privilege access, backup and restore procedure.
2. Configure the Firebase project ID matching the app's ID tokens.
3. Test two real Firebase users and prove that project/task/checkpoint/artifact reads and writes cannot cross owners.
4. Test duplicate idempotency keys, restarts, database outage and restore from backup.
5. Keep build/test execution disabled until a separate sandbox worker has isolation, resource limits, no host secrets, bounded network access and kill/timeout handling.

The runtime does not add a second OMNI service, does not reuse Faro credentials, and does not trigger paid model providers. Its configuration status is not proof of a live DB connection or production readiness.
