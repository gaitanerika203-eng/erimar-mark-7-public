# ERIMAR MARK 7 PUBLIC · v0.4.0

![ERIMAR MARK 7 logo](assets/mark7-icon.png)

**Public, portable, privacy-conscious software controller prototype.** Commercial Matrix Gold identity. Separate from all private ERIMAR systems.

## Included
- Node.js 22 API and Spanish operator dashboard.
- Read-only connector catalog: GitHub Public is active; OpenAPI, MCP over HTTP and Dify are planned adapters; private ERIMAR services remain disabled until separately authorized.
- Real read-only GitHub public repository metadata and file lookup through a fixed GitHub API origin. No GitHub token is required.
- Existing SOMAX planning route and privacy-safe ephemeral telemetry.
- Human approval policy: no write, deployment, deletion, billing or permission-changing action is exposed.
- Node built-in tests; no dependencies, provider keys or paid services.

## Run locally
```bash
npm test
npm start
# Open http://localhost:3000
curl http://localhost:3000/healthz
curl http://localhost:3000/api/connectors
curl "http://localhost:3000/api/connectors/github/repository?owner=octocat&repo=Hello-World"
curl "http://localhost:3000/api/connectors/github/contents?owner=octocat&repo=Hello-World&path=README"
```

## API
- `GET /` — MARK 7 controller dashboard.
- `GET /healthz` — service health and operating mode.
- `GET /api/connectors` — connector catalog and active safety policy.
- `GET /api/connectors/github/repository?owner=OWNER&repo=REPO` — public repository metadata.
- `GET /api/connectors/github/contents?owner=OWNER&repo=REPO&path=PATH&ref=REF` — public file or directory contents.
- `GET /api/capabilities`, `GET /api/telemetry`, `POST /api/plan` — planning API.

## Important boundaries
This is a first operational slice, **not yet a production multi-tenant SaaS, general-purpose proxy, arbitrary MCP executor, or Dify Marketplace plugin**. GitHub access is public and read-only. No private repositories, Git writes, OAuth grants, external deployments, credentials, customer database, or persistent telemetry are supported. OpenAPI/MCP/Dify and private ERIMAR integrations are catalog entries only until implemented and separately authorized.

Never add provider tokens to this public repository. Do not turn this service into an unrestricted URL proxy or remote-code-execution endpoint. Before exposing it to public traffic, add authentication, rate limiting, tenant isolation, monitoring and a security review. Review [deployment guide](docs/DEPLOY.md), [controller onboarding](docs/CONTROLLER-ONBOARDING.md) and [privacy policy](PRIVACY.md).

**Rights reserved unless a separate LICENSE grants permission.** Marketplace eligibility and distribution rights must be reviewed separately. All production and external-service changes require explicit user authorization.
