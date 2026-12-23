# App 7: Dify → Codex → Sandbox → PR

## Purpose and current boundary

This is the supported manual handoff between the existing MARK 7 Dify planning tool and Codex. It lets Dify prepare a bounded project plan and lets Codex use that plan while working in this GitHub repository. It is not an automated Dify-to-Codex runtime bridge.

Current components:
- Dify native tool: dify/erimar-mark7-connector/.
- Dedicated planning API: server/mark7-plan-api/.
- Codex repository instructions: root AGENTS.md, which points to the canonical MARK 7 Skill and agent contract.
- Isolated validation: local/temporary sandbox with Node 22 and Python test commands below.
- Delivery: feature branch and reviewable pull request. Production promotion is a separate human-approved operation.

The current Dify API is plan-only. It does not start Codex, run code, write to GitHub, open PRs, trigger deployment, or invoke the private SOMAX runtime. Do not represent the handoff as automatic.

## 1. Configure and test Dify

1. Build/download the native .difypkg from the repository's dify-package-cloud.yml workflow. The workflow is manually triggerable; confirm that the run actually produced the artifact before attempting installation.
2. Install the package into a test Dify workspace.
3. Configure the provider's HTTPS API base URL to the dedicated MARK 7 planning API origin. For the currently documented hosted endpoint, this is https://erimar-mark7-dify-api.vercel.app.
4. Add the per-installation API Bearer token as a Dify secret credential. Never paste it into prompts, GitHub issues, source files or chat.
5. The API operator must provision the gateway token and Redis REST URL/token in the host's secret manager. The service is expected to return 503 when distributed rate limiting is unavailable. Do not set the gateway enabled until both authentication and Redis quota configuration have been verified.
6. Invoke plan_project with non-sensitive test data, e.g. goal Create a demo inventory dashboard, kind web-app.
7. Confirm the result contains mode: plan-only and requires_human_approval: true. A health check alone is insufficient.

Relevant API methods:
- GET /api/health: health metadata only, no proof of token validity.
- POST /api/plan: JSON request plus Authorization: Bearer …; requires gateway enabled, configured token and Redis.
- GET /api/plan: expected 405 with Allow: POST; this is not a failure of the POST handler.

## 2. Hand the Dify plan to Codex

1. Open the Codex workspace authenticated to the user's own GitHub account.
2. Open repository gaitanerika203-eng/erimar-mark-7-public.
3. Work on a dedicated feature branch, not main. The branch associated with this handoff implementation is feat/app7-codex-dify-handoff.
4. Codex must read root AGENTS.md plus the canonical Skill and agent contract before touching files.
5. Copy the non-sensitive plan JSON from Dify into the Codex task as task context. Ask Codex to implement only the approved scope and to report files changed, tests, branch and commit.
6. Codex makes edits in its connected repo workspace and creates a reviewable PR. The Dify plan itself does not authorize external side effects or production release.

Suggested Codex task:

Read AGENTS.md and all linked MARK 7 guidance. Treat the following Dify plan as requirements only, not authorization to deploy. Implement it on a new feature branch in this repository. Preserve the Dify connector, Bearer authentication, Redis fail-closed quota, tenant isolation, plan-only mode and human approval. Run the root Node tests, isolated API tests and Dify connector tests. Do not change main, production, secrets, billing or external services. Open a reviewable PR and report exact evidence.

## 3. Sandbox validation

Use a disposable/local sandbox, not the production domain:
  node --version
  node --test tests/*.test.mjs
  node --test server/mark7-plan-api/test/*.test.cjs
  python -m unittest discover -s dify/erimar-mark7-connector -p 'test_*.py' -v

Expected runtime target: Node 22.x. Record the actual version printed by node --version; fail the Node-version gate when it is not 22.x. Use only fake credentials and mocked Redis in unit tests. For a live authenticated test, enter the real token only into the host's secret store and make the request from a controlled runner; never print it.

Minimum API checks in a disposable environment:
- Health GET → 200.
- Plan POST without token → 401.
- Plan POST with a test token but no Redis → 503 (fail closed).
- Plan POST with a test token and mocked/controlled Redis allowance → 200 plan-only response.
- Request over quota → 429.

A green local test suite does not prove the production gateway is enabled or that Dify has been installed/configured.

## 4. Release boundary

- Feature branch and PR: permitted after review.
- Merge to main: requires separate explicit approval.
- Dify workspace installation and real credentials: workspace owner/operator action.
- Vercel/Render production deployment, domain promotion, billing or secret changes: separate explicit approval.
- Do not deploy to production as part of this workflow.

## 5. Status reporting

Use these labels:
- Comprobado: exact command/request and evidence.
- Pendiente: needs Dify workspace credentials, Redis provisioning, user action or Codex UI validation.
- No disponible: no authorized connector/runtime exists.
- Propuesta: an architectural improvement not implemented yet.

Never say Codex is called by Dify unless a real authorized request/response trace proves that integration.


## 6. Optional asynchronous coding model assistant

App 7 also includes a separate code-proposal API documented in `docs/AI-CODING-MODELS.md`. It uses Vercel AI SDK 7 with OpenRouter, Groq and Google providers. The OpenRouter model is pinned to `openrouter/free`; Groq and Google remain unavailable until the operator confirms the exact provider account is entitled to free-tier use. The feature is disabled by default and protected by a dedicated server-side Bearer token.

`POST /api/ai/code-assist` returns code proposals only. It does not write repository files, run shell commands, create commits or publish. To apply a proposal, pass the non-sensitive result to Codex in its authenticated repository workspace, review the changes on a feature branch and run the tests.
