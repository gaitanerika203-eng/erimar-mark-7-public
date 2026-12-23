# ERIMAR MARK 7 — isolated Dify HTTPS planning API

This directory contains the **public planning gateway**, not the private SOMAX engine, ERIMAR STYLE, ERIMAR LINK API, VITRINA or a general automation runtime.

## Endpoints

- `GET /api/health`: public health metadata only.
- `GET /api/capabilities`: public, read-only description of bounded planning capabilities and safety limits.
- `POST /api/plan`: requires `Authorization: Bearer <tenant-api-token>` and `Content-Type: application/json`. Example body: `{"goal":"Create a retail store","kind":"ecommerce"}`. Returns a `plan-only` plan with `requires_human_approval:true`.

The Dify connector's `list_capabilities` tool currently reports its tool manifest locally; it is not an API endpoint. The `generate_code_proposal` tool calls the separate App 7 AI endpoint. This planning service does not proxy Groq and does not receive the Groq provider key.

## Security / deployment

- Deploy as a **separate Vercel project** with Root Directory `server/mark7-plan-api`; Node 22.
- Start with `MARK7_DIFY_ENABLED=false`. Set `MARK7_DIFY_API_TOKEN` (32+ random characters) in the cloud secret manager. Do **not** reuse `ADMIN_SECRET_KEY`, `JWT_SECRET`, `LINK_MESH_TOKEN`, `CLIENT_SECRET_KEY` or a STYLE AI model key.
- For multiple installations, set `MARK7_DIFY_TOKENS_JSON` to secret records with unique tenant IDs and unique tokens. This is manual provisioning, not a self-service signup system.
- Set `MARK7_REDIS_REST_URL` and `MARK7_REDIS_REST_TOKEN` for atomic per-tenant distributed rate limits (default 20/min, max 60/min). **Without Redis, requests fail closed with 503.** Hosting and rate limits may have cost implications.
- Set `MARK7_DIFY_ENABLED=true` only after environment variables and a test tenant are ready, then redeploy and verify 401 without token / 200 with token.
- HTTPS only; no redirects or arbitrary execution from the planner.
- No plaintext secrets in the repository, Dify package or Marketplace submission. Never paste a token into an issue or chat.
- Do not publish a universal test token. Rotate compromised tokens.

## Verify

Run `npm test` from this directory. Configure the Dify provider's `api_base_url` to this HTTPS origin and `api_token` to the token provisioned for that workspace. The health route is public; planning still requires the Bearer token and available Redis quota.

The App 7 AI endpoint is separate. Configure optional `ai_api_base_url` and `ai_api_token` only after the App 7 Groq endpoint is enabled and verified. Keep `GROQ_API_KEY` only in App 7's host secret manager.
