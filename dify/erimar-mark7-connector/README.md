# ERIMAR MARK 7 — Dify Tool Connector (v0.1.1)

**Public connector, isolated planning API.** This native Dify tool sends `goal` and `kind` to a separately deployed, authorized HTTPS `POST /api/plan` endpoint. It returns a reference project plan. It **does not** invoke any proprietary SOMAX engine or run code, Git operations, deployment, or paid model requests.

## Source repository

- Monorepo: https://github.com/gaitanerika203-eng/erimar-mark-7-public
- Plugin directory: `dify/erimar-mark7-connector/`
- Public installation notes: https://github.com/gaitanerika203-eng/erimar-mark-7-public/blob/main/docs/DIFY-PUBLIC-INSTALL.md

## Hosted endpoint

- HTTPS origin: **https://erimar-mark7-dify-api.vercel.app**
- Health probe: https://erimar-mark7-dify-api.vercel.app/api/health (no secrets)
- Plan endpoint: `POST https://erimar-mark7-dify-api.vercel.app/api/plan` (bearer token required)
- Status: backend code is merged, but **planning remains disabled until per-installation credentials and distributed quotas are configured and production is updated**. A health 200 does not mean the Dify connector is ready.

The standalone public backend source is in `server/mark7-plan-api/`. Its implementation is reference planning only; private ERIMAR LINK API, STYLE, VITRINA and SOMAX are not bundled.

## Install in a Dify workspace

### Recommended current path: install the packaged plugin

1. Open the successful **Dify package workflow** in GitHub Actions: https://github.com/gaitanerika203-eng/erimar-mark-7-public/actions/workflows/dify-package-cloud.yml
2. Open a successful run and download artifact `erimar-mark7-dify-v0.1.1`.
3. Extract the artifact ZIP to obtain `erimar_mark7_connector-0.1.1.difypkg`.
4. In Dify, open **Plugins → Install Plugin → Local Package File** (the exact label may vary by Dify version) and upload the `.difypkg`.
5. Configure the plugin credentials for your own installation:
   - `api_base_url=https://erimar-mark7-dify-api.vercel.app`
   - `api_token=<your separately provisioned MARK7_DIFY_API_TOKEN>`

### Direct GitHub installation

Dify supports publishing plugins from an individual public GitHub repository. This plugin currently resides inside a subdirectory of the ERIMAR monorepo, so do **not** assume the monorepo URL is directly installable as a plugin root. A standalone repository mirror with `manifest.yaml` at its root is the next required packaging step before advertising a one-click GitHub install. Until that mirror exists, use the `.difypkg` route above.

## Enable the backend before testing

The API operator must first:
1. Enable the MARK 7 Dify endpoint with `MARK7_DIFY_ENABLED=true`.
2. Provision a unique, high-entropy `MARK7_DIFY_API_TOKEN` for each installation/user.
3. Configure shared Redis-backed tenant quotas.
4. Deploy the backend update to production.
5. Test an authenticated `POST /api/plan` and confirm `mode:"plan-only"` and `requires_human_approval:true`.

Do not publish tokens in GitHub, chat, screenshots or browser code. Never reuse `ADMIN_SECRET_KEY`, `CLIENT_SECRET_KEY`, `JWT_SECRET`, `LINK_MESH_TOKEN` or an ERIMAR STYLE AI key.

## Build locally

From the repository root, use the official Dify Plugin CLI:

```bash
dify plugin package ./dify/erimar-mark7-connector \
  -o ./erimar_mark7_connector-0.1.1.difypkg
```

## Verification and release

The GitHub Actions workflow validates YAML/Python, runs the plugin unit tests, downloads the official Dify Plugin CLI, creates the actual `.difypkg` and uploads it as a 7-day artifact. Install and authenticated end-to-end testing in a real Dify workspace, per-user token provisioning, and Marketplace submission are separate release steps.

## Security and privacy

The plugin sends the user's `goal` and optional `kind` to the configured MARK 7 API using a Dify secret credential. It does not store user input itself or call private ERIMAR systems. Dify and the configured API operator may have their own logging and retention policies. Review [PRIVACY.md](PRIVACY.md) before use. Do not send sensitive personal data, credentials, health information or payment records.
