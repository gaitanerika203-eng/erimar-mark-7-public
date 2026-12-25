# ERIMAR MARK 7 PUBLIC · v0.3.0

![ERIMAR MARK 7 logo](assets/mark7-icon.png)

**Public, portable planning API with an optional private owner-scoped project runtime.** Commercial Matrix Gold identity. Private runtime remains disabled unless explicitly configured.

## Included
- Original ChatGPT/Codex public agent skill and icon, preserved from v0.2.1.
- Executable Node.js 22 planning API: `/healthz`, `/api/capabilities`, `/api/plan`, `/api/telemetry`.
- SOMAS → SOMAX → TROPIC → MCI → MCSIPIM → AttentiCI route representation, with **plan-only** semantics.
- SOMAX capability normalization/deduplication and allowlisted privacy-safe AttentiCI metrics.
- Ubuntu, Docker Compose, Vercel, Netlify, Render deployment adapters.
- Async coding-assistant adapter through Vercel AI SDK 7 using Groq only (`openai/gpt-oss-120b`); Codex CLI/SDK can be configured to use the same Groq model. Disabled by default; server-side keys only.
- Private runtime API for Firebase-authenticated projects, tasks, checkpoints and SHA-256 artifact receipts using a dedicated MongoDB database; disabled by default.
- Node built-in tests and `.env.example`; no provider keys or paid services are committed.

## Test locally
```bash
npm test
npm start
curl http://localhost:3000/healthz
curl -H 'Content-Type: application/json' -d '{"goal":"Create a store", "capabilities":["architecture","testing"]}' http://localhost:3000/api/plan
```

## Usage limits
The public planning API remains lightweight and plan-only. The optional private runtime now supports owner-scoped project metadata, approval-gated task records, checkpoints and bounded text artifacts in MongoDB when configured. It is not yet a complete autonomous build platform: no isolated sandbox worker is shipped or connected, so approving a build/test/repair task records approval but does not execute code. Runtime telemetry remains process-local; runtime records are tenant-scoped in MongoDB. Do not enable the private runtime until Firebase and MongoDB configuration, backups, database access controls and a real two-owner isolation test are completed.

Read [deployment guide](docs/DEPLOY.md), [AI coding models](docs/AI-CODING-MODELS.md) and [privacy policy](PRIVACY.md). The AI coding assistant only drafts code proposals; the private runtime stores projects and work records but does not write source files, execute commands, run builds or deploy. All external provider use and production changes require explicit configuration and approval.

**Rights reserved unless a separate LICENSE grants permission.** Marketplace eligibility and distribution rights must be reviewed separately.

For a user-owned Dify HTTP/OpenAPI tool after deployment, start from [OpenAPI draft](docs/openapi.yaml), replace its placeholder server URL, and validate against the actual runtime. This is not a Dify-native Marketplace package.
