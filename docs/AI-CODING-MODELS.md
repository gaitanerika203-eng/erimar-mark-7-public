# MARK 7 — asynchronous AI coding model adapters

## What this adds

The public App 7 server can call three provider families through the unified Vercel AI SDK 7 API:

| Provider | Fixed model route | Free-use guard |
|---|---|---|
| OpenRouter | `openrouter/free` | Model router is free-only; no paid model fallback is configured |
| Groq | `openai/gpt-oss-120b` | Requires `MARK7_AI_GROQ_FREE_TIER_CONFIRMED=true` |
| Google AI Studio | `gemini-3.8-flash` | Requires `MARK7_AI_GOOGLE_FREE_TIER_CONFIRMED=true` |

Models are selected in server code, not supplied as arbitrary model IDs by the browser. The call uses `await generateText(...)`, is bounded by a 45-second timeout, one provider attempt, and a 2,048-token output cap.

## Endpoints

- `GET /api/ai/status`: returns provider readiness metadata without returning keys.
- `POST /api/ai/code-assist`: accepts JSON `{ "provider": "openrouter", "language": "javascript", "prompt": "...", "context": "..." }` with `Authorization: Bearer <MARK7_AI_API_TOKEN>`.
- The response is `mode: "code-proposal-only"` and `requires_human_approval: true`.

The endpoint does not access GitHub, read local project files, write files, run commands, create commits or deploy. Paste only the code context you are permitted to send to the selected provider. Codex remains the repository agent that actually inspects and edits files in its authenticated workspace. This endpoint supplements Codex with an interchangeable model for coding proposals; it is not itself a Codex runtime.

## Configuration

1. Keep `MARK7_AI_ENABLED=false` until the provider and token have been configured.
2. Generate a private random `MARK7_AI_API_TOKEN` with at least 32 characters and store it only in the host's encrypted environment-variable store.
3. Add the provider key to the matching server-side environment variable. Never expose it to browser JavaScript, Dify prompts, source control or logs.
4. For OpenRouter, the app pins `openrouter/free`. OpenRouter currently documents 20 requests/minute and 50 requests/day for free variants on accounts below its credit-purchase threshold. Its Free Models Router falls back only to free models. Limits and model availability can change.
5. For Groq and Google, check the exact account/project tier in the provider console before enabling the corresponding `*_FREE_TIER_CONFIRMED` flag. Google does not guarantee free-tier eligibility for every project. If the account is billed, do not enable that provider under this $0-first configuration.
6. Set `MARK7_AI_ENABLED=true` only after confirming the provider account has a zero-cost tier and the endpoint token is provisioned. Do not configure paid fallbacks or automatic retries.

## Validation

Run on Node.js 22.x:

```bash
npm test
node --test server/mark7-plan-api/test/*.test.cjs
python -m unittest discover -s dify/erimar-mark7-connector -p 'test_*.py' -v
```

Unit tests use fake credentials and do not call external models. To prove live model connectivity, run a single test request using a user-owned free-tier key in the secure host environment and verify provider usage/cost in its dashboard. Do not paste secrets into the chat.

## Safety

- Disabled by default; requires a separate bearer token.
- Provider keys remain on the server.
- OpenRouter is pinned to `openrouter/free`; provider selection cannot specify an arbitrary paid model.
- Groq and Google require operator confirmation that the specific account is on an eligible free tier.
- No paid-provider fallback, automatic failover, tool execution, filesystem access or deployment side effects.
- All generated code is a proposal; Codex or a human must inspect, test and apply changes on a feature branch.
