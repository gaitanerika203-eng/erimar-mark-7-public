# Deployment guide

- **Local / Ubuntu**: install Node.js 22+, run `npm test && npm start`, then open `http://localhost:3000`. For a public host, use a non-root service account, firewall and TLS reverse proxy.
- **Docker**: use the existing Compose template only after reviewing its bind address and resource limits. Docker CLI availability has not been verified in this task.
- **Render / Vercel / Netlify**: existing deployment adapters are templates. Review build settings, root directory, billing tier and environment before any deployment. No deployment was triggered by this branch.
- **Dify**: import `docs/openapi.yaml` as an OpenAPI tool only after MARK 7 has a verified HTTPS origin. This is not a native Dify Marketplace plugin; plugin packaging, compatibility and Marketplace review remain separate work.

## Current v0.4.0 runtime

The Node server exposes a dashboard, health check, connector catalog, read-only public GitHub repository/file lookup, planning API and ephemeral telemetry. GitHub requests are GET-only and use the fixed `api.github.com` host. The runtime does not accept arbitrary upstream URLs, access private repositories, write to GitHub, execute MCP tools, call external AI models or deploy software.

## Before public exposure

Add authentication, per-user authorization/tenant isolation, rate limiting, monitoring and a security review. Add credentials only through a managed secret store and never commit tokens or .env files. Each connector needs a documented owner, minimum scopes, data classification, revocation steps and isolated tests. Writes, deployments, billing, deletion and permission changes remain disabled until separately implemented and explicitly approved.
