# ERIMAR App 7 — Private Runtime Contract

## Scope

This is an optional, private, Firebase-authenticated project workspace. The public API remains a plan-only, portable API. Runtime storage is disabled unless `MARK7_RUNTIME_ENABLED=true`.

## Identity and isolation

The caller's Firebase ID token is verified with the Firebase Secure Token public signing keys, RS256 signature, exact audience/issuer, subject and time claims. The tenant owner is derived from the signed subject; caller-supplied owner IDs are not accepted. Every Mongo query includes `ownerUid`. The initial rate guard is per running process/instance; it is not a global WAF or distributed rate limiter.

MongoDB collections use the `mark7_` prefix in a dedicated database: projects, tasks, checkpoints and artifacts. Indexes enforce owner-scoped slugs and idempotency. Do not share a DB user, database or artifact bucket with Faro.

## Work lifecycle

A new task enters `pending_approval`. The owner must POST `{ "confirm": true }` to the approval route. Approval records `approved_waiting_worker`; it does not execute the task. The runtime reports `sandboxWorker: not_available` until a separate, reviewed sandbox worker is implemented and connected. This fail-closed behavior is deliberate.

## Artifact safety

Artifacts are plain text only, limited to 192 KiB, and stored with a SHA-256 digest. Checkpoint snapshots are JSON, limited to 64 KiB, and stored with their SHA-256 digest. These limits keep the initial runtime bounded; large binary bundles and source archives require a separately designed object-storage path.

## Production acceptance

Do not mark ready until actual Firebase tokens for at least two distinct owners are tested against a real isolated Mongo database, including cross-owner negative tests, duplicate idempotency requests, service restart, Mongo outage, backup/restore, and a full review of logs and retention. Build/test task execution remains disabled until an isolated worker exists.
