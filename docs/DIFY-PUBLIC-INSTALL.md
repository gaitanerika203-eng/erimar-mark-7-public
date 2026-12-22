# ERIMAR MARK 7 Dify connector — public installation guide

**Plugin:** `erimar_mark7_connector` · **Version:** `0.1.1`  
**Source:** https://github.com/gaitanerika203-eng/erimar-mark-7-public/tree/main/dify/erimar-mark7-connector

## 1. What it does

This is a native Dify tool plugin that calls the independently hosted MARK 7 planning API. It submits `goal` and `kind` and returns a reference plan. It is not an adapter for importing another user's private Dify plugins, accounts, API keys, or workspace data. It does not run code, deploy projects, write Git repositories, or access private ERIMAR STYLE/SOMAX systems.

## 2. Install now: packaged plugin

1. Open [Dify package workflow](https://github.com/gaitanerika203-eng/erimar-mark-7-public/actions/workflows/dify-package-cloud.yml).
2. Choose a successful run and download artifact `erimar-mark7-dify-v0.1.1`.
3. Extract the ZIP and locate `erimar_mark7_connector-0.1.1.difypkg`.
4. In your Dify workspace, open **Plugins → Install Plugin → Local Package File** and upload it.
5. Configure the two provider credentials:
   - `api_base_url`: `https://erimar-mark7-dify-api.vercel.app`
   - `api_token`: the unique MARK 7 bearer token issued to your installation.

If the workflow has no successful run or the artifact is missing, do not treat the package as available; use the local CLI build below or wait for a successful workflow.

## 3. Direct GitHub install: current limitation

Dify documents three plugin distribution routes: Marketplace, individual public GitHub repository, and local `.difypkg` file. The plugin code is currently nested inside the ERIMAR MARK 7 monorepo at `dify/erimar-mark7-connector/`. A repository-based installer generally expects a plugin repository root; this monorepo URL must **not** be advertised as directly installable until verified against the target Dify version.

To enable a dependable one-click GitHub install, publish a dedicated public repository whose root contains the contents of `dify/erimar-mark7-connector/` (including `manifest.yaml`, `provider/`, `tools/`, `main.py`, `README.md` and `PRIVACY.md`). Keep it as a source mirror of this canonical directory and tag each tested release. Marketplace listing is a separate submission/review process.

## 4. Backend requirements — not currently guaranteed live

The hosted API is documented at `https://erimar-mark7-dify-api.vercel.app`, but the API must be enabled and production must run the current backend before customer installs can succeed.

The operator must configure, in the MARK 7 backend secret manager:
- `MARK7_DIFY_ENABLED=true`
- `MARK7_DIFY_API_TOKEN` or `MARK7_DIFY_TOKENS_JSON` with distinct per-installation tokens
- `MARK7_REDIS_REST_URL`
- `MARK7_REDIS_REST_TOKEN`
- optional request limit `MARK7_DIFY_REQUESTS_PER_MINUTE` (use the implementation's supported setting)

Do not put any of these secrets in the plugin repository, a Dify prompt, frontend code or public issue. Production deployment is separately required; a source merge or Preview deployment does not activate the API.

## 5. Configure the plugin

In Dify's plugin credential dialog, enter:
- `api_base_url=https://erimar-mark7-dify-api.vercel.app`
- `api_token=<token issued specifically to this Dify workspace/tenant>`

These are not `DIFY_API_KEY` and not the ERIMAR STYLE credentials. Never share one tenant's token with another tenant. If the API operator has not issued a token and confirmed production activation, do not attempt a live customer run.

## 6. Test safely

Use a test workspace and non-sensitive prompt:
- `goal`: `Create a demo ecommerce website`
- `kind`: `ecommerce`

Expected successful response semantics: `mode=plan-only` and `requires_human_approval=true`. This verifies plan generation only, not execution.

## 7. Local packaging fallback

From the monorepo root, with the official Dify Plugin CLI installed:

```bash
dify plugin package ./dify/erimar-mark7-connector \
  -o ./erimar_mark7_connector-0.1.1.difypkg
```

## 8. Privacy boundary

The plugin sends `goal` and optional `kind` to the endpoint configured by the workspace. It does not give ERIMAR access to the installing user's Dify workspace, other users' plugins, or private credentials. Every user must authorize their own API connection. See [plugin PRIVACY.md](../dify/erimar-mark7-connector/PRIVACY.md).
