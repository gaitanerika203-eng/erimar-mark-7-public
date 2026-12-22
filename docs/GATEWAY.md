# ERIMAR MARK 7 Gateway

## Purpose

A private control-plane boundary for App 7. The public MARK 7 repository does not
hold provider credentials and does not impersonate the private ERIMAR STYLE
gateway. It can report whether an authenticated HTTPS relay to ERIMAR STYLE has
been configured.

## Initial endpoints

- `GET /api/gateway/status`: safe readiness metadata only.
- `GET /api/gateway/providers`: allowlisted provider readiness metadata.

The first version is deliberately read-only. It does not initiate OAuth, call
Render/Netlify/Vercel, store tokens, deploy, or change production.

## Required secure configuration

Set these only in the server's secret manager (never in Git):

- `ERIMAR_STYLE_GATEWAY_URL`: HTTPS base URL for the verified ERIMAR STYLE
  gateway integration contract.
- `ERIMAR_APP7_GATEWAY_TOKEN`: App 7-specific shared token, at least 32
  characters, issued by ERIMAR STYLE and scoped only to App 7.

Do not reuse a browser session cookie, provider token, or general-purpose
MAREB/SOMAX secret as this token.

## Before enabling relay calls

1. Inspect and verify the actual ERIMAR STYLE gateway route and request schema.
2. Add a dedicated App 7 identity and narrow provider scopes.
3. Confirm callback URLs and CSRF/state validation for each provider.
4. Keep provider tokens inside the existing trusted gateway/secret store.
5. Add read-only connection checks and tests before any write operation.
6. Keep deployments and production mutations behind explicit human approval.

Render may use a server-side API token rather than OAuth; do not pretend all
providers share one OAuth flow. Netlify and Vercel authorization must follow
their actual provider-specific contracts.

## Current limitation

The ERIMAR STYLE gateway's real URL, request schema, callback contract and
App 7 service identity have not yet been verified. Therefore this foundation
does not make external connections and reports providers as disconnected.
