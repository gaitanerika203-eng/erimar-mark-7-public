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
- Preserve the native Dify connector in dify/erimar-mark7-connector/ and the standalone plan-only API in server/mark7-plan-api/.
- The Dify connector calls the configured HTTPS API using POST /api/plan and a Dify secret-input Bearer token. GET /api/health is only a health check. A health 200 does not prove authenticated planning works.
- The current API returns plans only. It does not call Codex, execute generated code, mutate Git, create pull requests, deploy, or make payments. Never claim otherwise.
- Codex is used as a development agent through the user's authenticated Codex workspace connected to this repository. A plan produced by Dify must be handed to Codex as task input; no direct Dify-to-Codex runtime integration exists unless separately implemented, authorized and verified.
- Keep all work in a feature branch and propose a pull request. Do not merge, push to main, promote a deployment, change production domains, rotate credentials, enable paid services or alter billing.
- Do not request, print, commit, or include secrets. Never use credentials from ERIMAR STYLE, VITRINA or any other project. Use test-only fixtures locally.
- Do not loosen Bearer authentication, tenant isolation, Redis-backed rate limiting, HTTPS checks, fail-closed behavior, no-store headers, payload limits or human approval requirements.
- Do not add hidden quotas, payment dependencies, background workers, external MCP calls or provider/model spending without explicit authorization.
- Preserve the plan-only default and the human-approval gate for deployment and external side effects.
- For AI coding proposals, read docs/AI-CODING-MODELS.md. App 7 uses Groq only (`openai/gpt-oss-120b`) through the Vercel AI SDK 7. The `/api/ai/code-assist` endpoint is disabled by default, keeps keys server-side and returns proposal-only output. It does not edit files or execute commands.
- Do not add OpenRouter or Google providers or any model fallback. Keep Groq behind `GROQ_API_KEY` and the explicit free-tier operator confirmation flag. Codex CLI/SDK can use Groq through the documented custom Responses provider configuration; do not claim that App 7 already hosts a Codex worker.

## Runtime and validation
- Target Node.js 22.x. The root application uses ESM; server/mark7-plan-api is a separate CommonJS Node 22 service.
- Run:
  - node --test tests/*.test.mjs  # includes the AI model router tests
  - node --test server/mark7-plan-api/test/*.test.cjs
  - python -m unittest discover -s dify/erimar-mark7-connector -p 'test_*.py' -v
- Report the actual Node and Python versions used. Do not claim Node 22 validation when another version was used.
- Validate API behavior with method-correct HTTP requests: GET /api/health; POST /api/plan with JSON and test credentials. Verify unauthenticated POST returns 401 and missing/unavailable Redis fails closed. Never print real credentials.
- Keep previews and sandbox checks separate from production. Do not trigger additional deployment resources merely to obtain a green status.
- Report results as Comprobado / Pendiente / Propuesta / No disponible. State the exact commit, branch, commands and test totals.

## Change discipline
Inspect files before editing. Make the smallest coherent change, add tests for behavior changes, and update docs where behavior changes. Do not overwrite user work or make unrelated refactors. Finish with a concise change summary and a reviewable PR; production remains untouched until the user explicitly approves it.
