# ERIMAR MARK 7 — Dify Tool Connector (v0.2.0)

**Public Dify tool plugin for App 7.** It exposes bounded service tools to Dify agents and workflows. It is not a model provider, arbitrary terminal, repository writer, Codex executor or deployment agent.

## Tools exposed to Dify

| Tool | Purpose | Side effects |
|---|---|---|
| `check_api_health` | Check the separate MARK 7 planning API | Read-only |
| `list_capabilities` | Read the connector's declared tools and safety limits | Read-only |
| `plan_project` | Create a bounded project plan through the isolated MARK 7 API | Plan only; human approval required |
| `get_ai_status` | Check App 7's Groq code-assistant status | Read-only; no model call |
| `generate_code_proposal` | Ask App 7's fixed Groq model for a code proposal | Proposal only; no repository writes or command execution |

## Provider credentials

Required credentials:

- `api_base_url`: dedicated MARK 7 planning API HTTPS origin, currently documented as `https://erimar-mark7-dify-api.vercel.app`.
- `api_token`: a per-installation `MARK7_DIFY_API_TOKEN` with at least 32 characters, stored in Dify's secret credential field.

Optional credentials to enable the Groq proposal tools:

- `ai_api_base_url`: the App 7 application origin that serves `/api/ai/status` and `/api/ai/code-assist`.
- `ai_api_token`: the separate App 7 `MARK7_AI_API_TOKEN` (at least 32 characters), stored as a Dify secret.

**Never put `GROQ_API_KEY` in Dify.** The Groq provider key remains only in App 7's server-side secret manager. App 7's Groq endpoint is available only when `MARK7_AI_ENABLED=true`, a valid `MARK7_AI_API_TOKEN`, `GROQ_API_KEY`, and `MARK7_AI_GROQ_FREE_TIER_CONFIRMED=true` are configured. The last flag is an operator attestation, not a provider-enforced billing cap. Confirm the Groq account's actual Free plan and limits before enabling it.

Planning API and App 7 AI tokens are different secrets. Do not reuse credentials from ERIMAR STYLE, VITRINA, or other services.

## Install in Dify

Build a package from the repository root with Python 3.12 and the official Dify Plugin CLI:

```bash
dify version
dify plugin package ./dify/erimar-mark7-connector
```

Install the generated `.difypkg` in a test workspace, or install from the public GitHub repository if your Dify workspace plan and administrator permissions support it. For Dify Cloud, GitHub and local-package installation are documented for Professional and Team workspaces. Self-hosted Dify can use its plugin manager.

The repository workflow `.github/workflows/dify-package-cloud.yml` also builds an installable `.difypkg` artifact when triggered by a matching pull request or manual dispatch. Confirm the Actions run succeeded and download the artifact from that run; a successful commit alone is not a package.

## Run / debug against your Dify workspace

1. In Dify, open Plugins → Debug and copy the remote debug host/port and key for the workspace.
2. Keep these values only in a local `.env` file. Do not commit them or paste them into chat.
3. In `dify/erimar-mark7-connector/.env`, set `INSTALL_METHOD=remote`, `REMOTE_INSTALL_URL=host:port`, and `REMOTE_INSTALL_KEY=...`.
4. From the connector directory, install the dependency and launch:

```bash
python -m pip install -r requirements.txt
python -m main
```

5. Confirm that the connector loads and the five tools appear in a Dify Agent or Workflow. Run them with synthetic, non-sensitive values first.

Remote debugging requires a Dify workspace that exposes plugin debugging and the workspace-specific debug credentials. Do not share those credentials.

## Test tools in order

1. `check_api_health`: public health check only; a 200 does not prove that planning is enabled.
2. `list_capabilities`: lists the five bounded tools and their safety modes.
3. `plan_project`: requires a valid per-installation planning token, `MARK7_DIFY_ENABLED=true`, and available Redis-backed quotas. It returns `mode:plan-only` and `requires_human_approval:true`; unavailable Redis fails closed with 503.
4. `get_ai_status`: checks Groq availability without spending model tokens.
5. `generate_code_proposal`: sends prompt/context to App 7. A live call requires the App 7 endpoint to be enabled and uses the available Groq account quota.

## Integration boundary

Dify invokes only the tools listed above. The plugin does not expose arbitrary shell, terminal, filesystem, Git write, PR creation, database, payment or deployment operations. It does not start Codex or run generated code. Plans and Groq responses are handed manually to the user's authenticated Codex workspace; Codex remains a separate development runtime with its own approval settings.

All code proposals are untrusted suggestions. Review them before applying them.

## Network security

The plugin accepts only bare HTTPS origins on port 443, disables redirects, uses fixed API paths, applies input/response limits and a 15-second timeout. URL validation alone cannot prevent DNS rebinding or private-network access. The Dify host/operator must also enforce private-address egress restrictions. Configure only service origins that the workspace owner has authorized.

See `PRIVACY.md` and the repository's `AGENTS.md`.
