# NEXUS CELL — ERIMAR App 7 integration

## Scope
The supplied NEXUS CELL HTML game is being integrated as a static, same-origin App 7 game route. App 7 is the orchestration/driver integration layer; it does not replace the game's simulation engine or local physics.

## Game route
- Launcher: `/nexus-cell/`
- Game asset required: `public/nexus-cell/NEXUS-CELL-85.html`
- Bridge: `public/nexus-cell/app7-bridge.js`

`public/nexus-cell/NEXUS-CELL-85.html` is tracked in this branch and is the authoritative offline game. The App 7 home button opens that HTML directly; `/nexus-cell/` remains an optional launcher and `/nexus-cell/play.html` remains the fullscreen shell. The cover artwork is not a required runtime asset; both pages use CSS artwork so the game does not depend on a missing `cover.webp` file.

## AI integration contract
The bridge wraps the existing `Arena.botTarget` function without replacing local game physics. It sends a compact, bounded arena snapshot to same-origin `POST /api/nexus-cell/decision` no more often than once per 1.6 seconds. A valid response has this shape:

```json
{
  "schema": "erimar.nexus-cell.decision.v1",
  "owner": 2,
  "target": { "x": 1200, "y": 900 },
  "ttl_ms": 1800
}
```

Only steering coordinates are accepted. No remote split/eject/teleport, code execution, purchases, deployment or account actions are accepted. The response expires quickly. If the endpoint is unavailable, malformed, or times out, the original local bot controller remains active.

## Current runtime state
- `GET /api/nexus-cell/status` reports whether the driver route is configured.
- `POST /api/nexus-cell/decision` currently fails closed with `503 driver_bridge_not_configured`.
- Dify is not called directly from the browser. Dify API keys and provider credentials must remain server-side.
- The existing MARK 7 Dify API is plan-only; it is not an in-game tactical decision engine.
- The ERIMAR STYLE Dify bridge is for published Dify apps and requires the existing user authorization/approval flow. It is not a public anonymous game endpoint.

## Required next stage
Implement a private, authenticated ERIMAR STYLE/Driver endpoint that:
1. Authenticates an App 7 service identity and validates per-game/session limits.
2. Calls an explicitly selected Dify app/agent or approved model through the server-side driver controller.
3. Enforces read-only tactical output with a strict JSON schema and timeout.
4. Returns only a bounded target decision, never raw tools or secrets.
5. Falls back to local bot AI when Dify or any provider is unavailable.

Do not enable the remote route until per-session authorization, rate limits, provider budget controls and an end-to-end test are in place. Do not add API keys to this public repository or game HTML.
