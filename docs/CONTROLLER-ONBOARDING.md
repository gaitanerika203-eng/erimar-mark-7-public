# ERIMAR MARK 7 — Software Controller Blueprint

Status: IMPLEMENTED PROTOTYPE / read-only public GitHub connector. Dify, MCP, OpenAPI execution and private ERIMAR connectors remain planned or disabled. No production deployment, credentials, OAuth grants, repository permissions, or external integrations are changed by this branch.

## Purpose

MARK 7 is the policy-aware connector catalog and gateway for user-authorized software. Dify is an optional workflow/agent orchestration layer; it is not a dependency of the controller core. Private ERIMAR business logic remains in private services.

## Implemented in v0.4.0

- Dashboard at `/`.
- Connector catalog at `GET /api/connectors`.
- Public GitHub repository metadata at `GET /api/connectors/github/repository?owner=...&repo=...`.
- Public GitHub file/directory reader at `GET /api/connectors/github/contents?owner=...&repo=...&path=...`.
- Fixed upstream host (`api.github.com`), GET-only requests, input validation, path traversal rejection, response size cap, timeout, and safe error mapping.
- No GitHub token, OAuth, private repository access, write endpoints, deployment endpoints, or arbitrary URL proxy.

## Connector catalog

| Connector | State | Current scope |
|---|---|---|
| GitHub Public | Active | Public repository metadata and file reads only |
| OpenAPI / Swagger | Planned | Contract/import descriptor; no arbitrary API execution |
| MCP over HTTP | Planned | No live MCP client/server shipped |
| Dify | Planned | Future API/plugin integration; workspace URL and credentials not configured |
| ERIMAR Private Services | Disabled | STYLE, VITRINA, STUDIO and LINK API require separate private service endpoints and authorization |

## Software onboarding

For each software product, register its name, purpose, official API/MCP/OpenAPI documentation, owner, host, authentication, minimum scopes, data classes, approval requirement, test environment, health check and revocation process.

Never paste access tokens, passwords, private keys, recovery codes, or .env contents into chat, issues, commits, or this public repository. Store credentials only through the provider authorization flow or an approved secret manager. Use separate credentials per environment and integration.

## Dify integration

Dify can consume MARK 7 as an OpenAPI tool after a real HTTPS deployment exists and the OpenAPI server placeholder is replaced. This branch does not contain a native Dify Marketplace package and does not automatically connect a Dify workspace. MCP integration is planned and must not be represented as active.

## Human approval policy

Read-only public GitHub operations are available. Writes, deployments, billing, deletion, permission changes, private repository access and production operations remain disabled until each operation has a scoped authentication design, audit trail, tests and explicit human approval.

## Deployment and acceptance

- [ ] Run `npm test` on Node.js 22+.
- [ ] Start locally and verify `/healthz`, `/api/connectors`, and public GitHub lookup.
- [ ] Deploy only to a preview after explicit approval.
- [ ] Validate HTTPS, authentication/rate limits, tenant isolation and monitoring before public exposure.
- [ ] Import OpenAPI into the intended Dify workspace only after the actual deployed API URL is known.
- [ ] Test revocation and all approval gates before adding write-capable connectors.

This controller is not a general-purpose remote-code-execution service or unrestricted proxy.
