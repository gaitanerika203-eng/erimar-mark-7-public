# App 7: Dify tools → Groq proposals → Codex handoff → PR

## Purpose and boundary

The Dify connector exposes bounded App 7 tools to Dify agents and workflows. It is not an automated Dify-to-Codex runtime bridge.

Tools:
- `check_api_health`: read-only health probe for the isolated planning API.
- `list_capabilities`: read-only discovery of the connector's declared tools and safety boundary.
- `plan_project`: authenticated, per-installation, Redis-quota-protected, plan-only operation.
- `get_ai_status`: read-only status of App 7's Groq proposal API.
- `generate_code_proposal`: sends a bounded prompt to App 7; App 7 calls the fixed Groq model and returns a proposal only.

Components:
- Dify native plugin: `dify/erimar-mark7-connector/`.
- Dedicated planning API: `server/mark7-plan-api/`.
- App 7 Groq API: `/api/ai/status` and protected `POST /api/ai/code-assist`.
- Codex repository instructions: root `AGENTS.md` and canonical MARK 7 skill/agent contract.

Dify does not start Codex, run code, write files, mutate Git, create pull requests, deploy or invoke the private SOMAX runtime. Plans and Groq code proposals require human review.

## 1. Configure provider credentials in Dify

Required:
1. `api_base_url=https://erimar-mark7-dify-api.vercel.app` (planning API origin only).
2. `api_token`: a separately provisioned `MARK7_DIFY_API_TOKEN`, at least 32 characters, stored as a Dify secret input.

Optional Groq proposal integration:
1. `ai_api_base_url`: the App 7 application origin that serves `/api/ai/status` and `/api/ai/code-assist`.
2. `ai_api_token`: the separate App 7 `MARK7_AI_API_TOKEN`, at least 32 characters, stored as a Dify secret input.

Never give Dify the raw `GROQ_API_KEY`. It remains in App 7's secret manager. App 7 must independently have `MARK7_AI_ENABLED=true`, its app token, the Groq API key, and `MARK7_AI_GROQ_FREE_TIER_CONFIRMED=true`. Confirm actual Groq Free eligibility first; this flag is not a billing cap.

The planning and App 7 AI tokens must be independently generated and provisioned. Do not reuse ERIMAR STYLE, VITRINA or unrelated service credentials.

## 2. Package and install

Use Python 3.12 and the official Dify Plugin CLI.

From the repository root:
```bash
dify version
dify plugin package ./dify/erimar-mark7-connector
```

The command produces an installable `.difypkg`. The repository workflow `.github/workflows/dify-package-cloud.yml` also builds the artifact on a matching pull request. Confirm that the workflow succeeded and that the artifact exists.

Install the package or public GitHub repository in a test Dify workspace, subject to the workspace plan and administrator permissions. Dify Cloud's GitHub/local-package installation is documented for Professional and Team workspaces; self-hosted Dify can use its plugin manager.

## 3. Run/debug in the target Dify workspace

1. Open Plugins → Debug in the intended Dify workspace and copy that workspace's remote debug host/port and key.
2. Store them only in the local `dify/erimar-mark7-connector/.env`; do not commit or share these values.
3. Set `INSTALL_METHOD=remote`, `REMOTE_INSTALL_URL=host:port`, and `REMOTE_INSTALL_KEY=...`.
4. From the connector directory run:
```bash
python -m pip install -r requirements.txt
python -m main
```
5. Confirm that the plugin loads and that all five tools appear in a Dify Agent or Workflow.

The Dify workspace owner must provide the debug values. Do not claim that the plugin is live in a workspace until it has actually connected and run.

## 4. Test the tools in order

Use synthetic non-sensitive content:
1. `check_api_health` → `ok:true`, `mode:plan-only`.
2. `list_capabilities` → the bounded tools and explicit safety flags.
3. `plan_project` → `mode:plan-only` and `requires_human_approval:true`. A 503 when the gateway is disabled or Redis is unavailable is expected; do not bypass fail-closed behavior.
4. `get_ai_status` → `provider.id:groq`, `mode:code-proposal-only`; no inference is performed.
5. `generate_code_proposal` → one proposal-only response from Groq. A live call requires the App 7 endpoint to be enabled and uses the Groq account's available quota.

A health 200 does not prove authenticated planning or Groq proposal generation is configured.

## 5. Hand off to Codex

1. Open Codex authenticated to the user's own GitHub account and authorized repository.
2. Supply the Dify plan or Groq proposal as task context, not as authorization to deploy.
3. Ask Codex to read `AGENTS.md`, work on a feature branch, run the repository tests and open a reviewable PR.
4. Review the diff and evidence before any merge.

There is no persistent Codex worker exposed as a Dify tool in this release. A future Codex worker requires a separately authorized runtime, isolated workspace, bounded Git permissions and explicit approval.

## 6. Release boundary

- A feature branch and draft PR are permitted.
- Merging to main requires separate explicit approval.
- Installing the plugin and entering credentials in Dify requires the workspace owner/operator.
- Vercel/Render deployment, domain promotion, billing or secret changes require separate explicit approval.
- Do not deploy to production as part of this workflow.

## 7. Status reporting

Use: Comprobado / Pendiente / No disponible / Propuesta. A green package build is not proof that the plugin has been installed in a real Dify workspace. Never state that Dify called Codex unless an authenticated runtime trace proves it.
