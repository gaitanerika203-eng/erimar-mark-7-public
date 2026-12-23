# AGENTS.md — ERIMAR MARK 7 PUBLIC

## Required context
Before changing this repository, read:
- skills/mark7-public/SKILL.md
- skills/mark7-public/references/agent-contract.md
- skills/mark7-public/references/agent-state.schema.json
- dify/erimar-mark7-connector/README.md
- server/mark7-plan-api/README.md

These files are the source of truth for product boundaries, safety, Dify behavior and checkpoint format. Do not duplicate or weaken their rules.

## Project-specific instructions
- This repository is the PUBLIC App 7 / MARK 7 project. Do not access or import private ERIMAR STYLE, VITRINA, LINK API, operator systems, unrelated repositories or another tenant's data.
- The Dify plugin exposes five bounded tools: `check_api_health` (read-only), `list_capabilities` (local read-only manifest), `plan_project` (authenticated plan-only operation), `get_ai_status` (read-only) and `generate_code_proposal` (Groq proposal only).
- The plugin uses two separate credential pairs: `api_base_url` + `api_token` for the planning API, and optional `ai_api_base_url` + `ai_api_token` for App 7 AI. Never reuse tokens or expose `GROQ_API_KEY` to Dify.
- The planning API `POST /api/plan` requires a Dify secret-input Bearer token and Redis-backed per-tenant rate limiting. `GET /api/health` is read-only; a health 200 does not prove authenticated planning works.
- The App 7 AI endpoint `POST /api/ai/code-assist` is disabled by default, keeps Groq keys server-side and returns proposal-only output. It does not edit files or execute commands.
- Dify does not start Codex. Plans and code proposals must be handed to the user's authenticated Codex workspace manually. Do not claim a persistent Codex worker exists.
- Dify receives no arbitrary terminal, filesystem, Git write, database, deployment or payment permissions. Do not add these capabilities without a separate design, tests and explicit user authorization.
- Keep all work in a feature branch and propose a pull request. Do not merge, push to main, promote a deployment, change production domains, rotate credentials, enable paid services or alter billing.
- Do not request, print, commit, or include secrets. Never use credentials from ERIMAR STYLE, VITRINA or any other project. Use test-only fixtures locally.
- Do not loosen Bearer authentication, tenant isolation, Redis fail-closed behavior, HTTPS checks, no-store headers, payload limits or human approval requirements.
- Do not add hidden quotas, payment dependencies, background workers, external MCP calls or provider/model spending without explicit authorization.
- Preserve the plan-only default and human-approval gate for deployment and external side effects.
- App 7 uses Groq only (`openai/gpt-oss-120b`) for AI code proposals. No OpenRouter, Google provider, paid fallback or hosted Codex worker is included.

## Runtime and validation
- Target Node.js 22.x. The root application uses ESM; server/mark7-plan-api is a separate CommonJS Node 22 service. Dify plugin runtime is Python 3.12.
- Run:
  - `node --test tests/*.test.mjs`
  - `node --test server/mark7-plan-api/test/*.test.cjs`
  - `python -m unittest discover -s dify/erimar-mark7-connector -p 'test_*.py' -v`
- Report the actual Node and Python versions used. Do not claim validation in a runtime that was not used.
- Validate API methods: GET health, POST plan with test credentials, unauthenticated POST returns 401, missing/unavailable Redis returns 503, and quota excess returns 429. Never print real credentials.
- Dify package builds and local tests do not prove installation into a live Dify workspace. Record the installed workspace and actual run evidence separately.
- Keep previews and sandbox checks separate from production. Do not trigger additional deployment resources merely to obtain a green status.
- Report results as Comprobado / Pendiente / Propuesta / No disponible. State exact commit, branch, commands and test totals.

## Change discipline
Inspect files before editing. Make the smallest coherent change, add tests for behavior changes, and update docs where behavior changes. Do not overwrite user work or make unrelated refactors. Finish with a concise change summary and a reviewable PR; production remains untouched until the user explicitly approves it.
