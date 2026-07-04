
# From reference to open-source application

This note sketches how the clean-room reference maps to a deployable open-source application and how it would run in a Kubernetes/AKS environment. It is illustrative; nothing here is required to practice the disclosed mechanism.

## Mapping the reference to an app

The reference (`core.js`, `example.js`, `verify.js`, `schema.sql`) is the algorithmic core. A real application wraps it in a thin, standards-compliant service:

| Reference artifact | Application component | Responsibility |
|---|---|---|
| `core.js` L2 model | `lib/vault.js` (single writer) + Postgres triggers (`schema.sql`) | The only path that seals an event + transitions state, in one transaction. |
| `core.js` L1/L3 | `lib/hash.js` | Deterministic canonicalization + content/chain hashing, shared byte-for-byte with the verifier. |
| `core.js` L4 | `lib/subject-keys.js` + `subject_keys` table | Mint/seal/open/shred a destroyable per-subject key; erasure endpoint. |
| `core.js` L5 anchor | `lib/timestamp-anchor.js` | Config-driven adapter over `tsa` / `ledger` / `ots` / `none`; honest `anchored:false` default; the external call is an injectable seam. |
| `buildProofPackage` / `verifyPackage` | `lib/vault-export.js` + `public/verify.html` + `bin/verify` (CLI) | Portable package builder and the zero-trust offline verifier, browser and CLI. |

The service exposes a small HTTP surface: `POST /disclosures`, `POST /vault/seal`, `POST /vault/export`, `POST /vault/verify` (read-only, also runnable fully offline), `POST /erasure`, and `GET /health` (returning real metrics: chain-integrity %, anchor reachability, count of self-asserted vs anchored receipts). Every data route requires authentication; every mutation requires a capability; reads are owner-scoped so a creator sees only their own disclosures. The verifier is deliberately **also** shippable as a single static HTML file with no network calls, so a court or attorney can verify a package on an air-gapped laptop.

## Configuration (twelve-factor)

All behavior-controlling values are environment/config-driven, never hardcoded: `TIMESTAMP_ANCHOR` (`tsa|ledger|ots|none`), anchor endpoint/credentials (secret-mounted), feature flags for each surface, and jurisdiction toggles. The reference's honest default (`none` → `anchored:false`) means a fresh deployment is *safe and truthful* before any anchor is wired — it never overstates evidence it cannot back.

## Deployment sketch (AKS)

```mermaid
flowchart LR
  U[creator / attorney] --> ING[Ingress / TLS]
  ING --> SVC[vault service - stateless pods]
  SVC --> PG[(PostgreSQL - triggers enforce single-writer + immutability)]
  SVC -. injectable seam .-> TSA[external anchor: RFC3161 TSA / OTS / ledger]
  SVC --> KV[(secret store - anchor creds, seal keys)]
  V[static verify.html / CLI] -. offline, no server .-> PKG[proof package file]
```

- **Namespace & image.** A single stateless service image, horizontally scalable; the database enforces the load-bearing invariants (immutability, single-writer state guard) so app replicas need no coordination.
- **Database.** PostgreSQL with the three triggers from `schema.sql`; standing `UPDATE`/`DELETE` on the event table revoked. Backups of the event store are safe because the store holds no identity — only de-identified digests and `key_ref` pointers.
- **Secrets.** Anchor credentials and key-sealing material mounted from the platform secret store; never baked into the image, never logged.
- **Erasure path.** `POST /erasure` crypto-shreds the subject key (NULLs material, stamps `destroyed_at`) in one transaction; the event ledger is untouched, so no immutability trigger is violated and priority is retained.
- **Verifier distribution.** `verify.html` is published as an immutable static asset and can be downloaded, checksummed, and run offline; the CLI (`bin/verify`) is distributed with the source. Both recompute identical results from a package.
- **Health & drift.** `/health` reports chain-integrity percentage and anchor reachability; a scheduled job re-verifies a sample of chains and alerts on any break.

## Licensing

The application, like this disclosure, is dual-licensed **AGPL-3.0-or-later** (network-copyleft: hosted modifications must be shared) plus a **commercial** option from Gus IT LLC for organizations that cannot accept AGPL terms. Contact gus@gusit.de.
