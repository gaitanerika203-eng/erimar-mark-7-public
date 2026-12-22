# ERIMAR MARK 7 — Software Controller Blueprint

Status: PROPOSAL / documentation-only. No production deployment, credentials, OAuth grants, repository permissions, or external integrations are changed by this document.

## Purpose

Turn MARK 7 into the controlled integration plane for ERIMAR applications and user-authorized software. Dify is the workflow/agent orchestration layer; MARK 7 is the policy-aware connector gateway and integration catalog. Private ERIMAR business logic remains in private services.

## Architecture

1. Dify workspace: agents and workflows; connect tools through Marketplace plugins, OpenAPI (Swagger), or HTTP MCP servers.
2. MARK 7 public API: exposes only explicitly allowlisted, authenticated operations. Current v0.3.0 API is plan-only; do not treat it as an execution gateway.
3. Private ERIMAR services: MAREB, SOMAX, VITRINA, STYLE, STUDIO and LINK API remain private. Expose narrow service endpoints rather than repository contents or internal source code.
4. Connector registry: each integration declares owner, service, scopes, endpoints, data classes, allowed actions, approval requirement, health check, and revocation procedure.
5. Approval/audit: read-only actions may run within granted scopes; writes, deployments, billing, deletion, permission changes and production operations require explicit human approval.

## Software onboarding — operator procedure

For each software product, create one integration record:
- Name and purpose.
- Official API/MCP/OpenAPI documentation URL.
- Where it runs and its owner.
- Authentication method (OAuth preferred; scoped service token only if OAuth is unavailable).
- Minimum scopes required.
- Read-only actions first; write actions disabled until separately approved.
- Data categories accessed and retention rules.
- Test environment and health-check procedure.
- Revocation owner and steps.

Never paste access tokens, passwords, private keys, recovery codes, or .env contents into chat, issues, commits, or this public repository. Store credentials only in the connected provider's authorization flow or an approved secret manager. Use separate credentials per environment and per integration.

## GitHub repository access

1. In GitHub, open Settings → Applications / GitHub Apps or the relevant OAuth authorization flow for the connector.
2. Grant access only to the specific repositories needed (start with MARK 7 PUBLIC; do not grant all repositories unless required).
3. Prefer read-only Contents and Metadata permissions for discovery. Add Pull requests / Issues only if the workflow needs them.
4. Never grant Administration, Actions write, Secrets, Deployments, or repository write access by default.
5. For automated changes, use a dedicated branch and pull request. Require review before merge.
6. Revoke the GitHub App installation or OAuth authorization when no longer needed.

The exact screen names can vary by GitHub integration. Review the permission summary shown by GitHub before confirming.

## Dify setup

### Option A — install the MARK 7 plugin
Use Dify workspace → Integrations → Plugins → Install from GitHub and provide the public repository URL plus a version/tag, if the plugin manifest/package is accepted by the current Dify version. Alternatively install a verified local .difypkg package. Confirm plugin compatibility and signature requirements in the target workspace.

### Option B — import the MARK 7 OpenAPI tool
Use Dify workspace → Integrations → Tools → Swagger/OpenAPI. Import docs/openapi.yaml, replace its placeholder server URL with the verified deployed HTTPS API origin, then configure the required authentication in Dify. Test /healthz, /api/capabilities, and /api/plan. Do not enable writes: current API contract is plan-only.

### Option C — connect an HTTP MCP server
Only after a real, authenticated HTTP MCP endpoint exists. In Dify → Integrations → Tools → MCP, add its HTTPS URL, name and stable identifier; authorize it and import only the needed tools. The current MARK 7 repository does not claim to ship a live MCP server.

## Connector lifecycle

DISCOVER → REVIEW DOCS & LICENSE → REQUEST MINIMUM SCOPES → REGISTER CONNECTOR → AUTHORIZE IN PROVIDER → IMPORT INTO DIFY → TEST READ-ONLY → APPROVE WRITE SCOPES → MONITOR → ROTATE / REVOKE.

## Initial integration sequence

1. GitHub: read-only repository metadata, README and selected file access.
2. Dify: install/import MARK 7 connector and verify credentials.
3. ERIMAR LINK API: narrow health/capabilities endpoint; no private repository exposure.
4. VITRINA / STYLE / STUDIO: service-level APIs only, each separately authorized.
5. Render / Vercel / Netlify: status/read-only first; deployment actions remain approval-gated.

## Current verified limitations

- MARK 7 PUBLIC v0.3.0 README describes a Node.js 22 plan-only API.
- The current src/server.mjs exposes health, capabilities, telemetry and plan routes; it does not execute deployments or arbitrary software actions.
- The deployment guide describes adapters as templates and states that private ERIMAR integrations, live MCP workers and persistent telemetry are not included.
- docs/openapi.yaml uses a placeholder server URL. It must not be imported for live use until the real HTTPS origin and authentication contract are verified.
- A native Dify plugin package and a live deployed API are separate acceptance checks. Do not infer either from source files alone.

## Acceptance checklist

- [ ] Plugin or OpenAPI tool installs in the intended Dify workspace.
- [ ] API origin resolves over HTTPS and health check passes.
- [ ] Authentication rejects missing/invalid credentials.
- [ ] GitHub access is restricted to selected repositories and minimum scopes.
- [ ] Read-only test succeeds without exposing private source or secrets.
- [ ] Every write/deploy/delete/permission operation is approval-gated.
- [ ] Revocation is tested and documented.
- [ ] No paid service or billing plan is activated without explicit approval.

## Non-goals

This blueprint does not grant access to third-party accounts, connect user software automatically, deploy services, create tokens, change repository permissions, or make MARK 7 a general-purpose remote code execution service.