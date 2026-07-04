# Reference implementation — illustrative, clean-room code

**This is clean-room, illustrative reference code accompanying a defensive publication.** It demonstrates the *disclosed mechanism* so the publication is enabling; it is **not** the production system, contains **no** proprietary code, **no** credentials, and **no** real service integrations. Every external dependency (timestamp anchoring, identity sealing) is an **injectable stub** with an honest default. Licensed **AGPL-3.0-or-later** plus commercial (contact gus@gusit.de).

The code is dependency-free — it imports only Node's built-in `node:crypto` — and runs fully offline on Node.js 18+:

```bash
node example.js          # full end-to-end demonstration
node verify.js pkg.json  # standalone offline verifier (or: node verify.js < pkg.json)
```

## Files

| File | Purpose |
|---|---|
| `core.js` | The mechanism. Five layers: (L1) deterministic SHA-256 content hashing with sorted-key canonicalization; (L2) an in-memory model of the single-writer, transaction-coupled, append-only ledger — *Disclosure A*, included to define the environment, **not** claimed; (L3) the per-disclosure `prev_hash` chain; (L4) `SubjectKeyRegistry` — a destroyable per-subject key with `sealIdentity` / `openIdentity` / `shred`; (L5) the honesty-graded `anchorTimestamp` adapter (with injectable external-anchor stub) and the portable `buildProofPackage` / `verifyPackage`. |
| `example.js` | Runnable end-to-end demo. Seals a genesis + amend, shows the chain links, proves an out-of-band state write is rejected, builds and verifies a clean package, demonstrates four tamper cases all failing (back-date, reorder, dropped genesis, grade-upgrade forgery), shows honest anchoring via an injected stub, then crypto-shreds the subject key and confirms identity is irrecoverable while the priority chain still verifies. |
| `verify.js` | The standalone, zero-trust, offline CLI verifier — the command-line twin of a browser `verify.html`. Reads a proof-package JSON (file arg or stdin), recomputes content hashes, the chain, and each receipt's self-integrity with SHA-256 only, and prints an honest verdict including the anchored-vs-self-asserted grade. Exit 0 = verified, 1 = tampered/invalid, 2 = usage/parse error. |
| `schema.sql` | Illustrative PostgreSQL DDL: the `subject_keys`, `authorship_state`, and `authorship_events` tables plus the three keystone triggers (immutability, transaction-local insert marker, single-writer state guard). Generic prior art, not a drop-in migration — the identity column type is left as an obvious placeholder. |

## Notes

- **AES-256-GCM** appears in `core.js` only to make the crypto-shred demo runnable; a production build injects its platform-standard sealing primitive. Crypto-shred itself is just destroying the key (a NULL write).
- Empirically-tuned constants (anchor retry/back-off, batch-root cadence) are **withheld as trade secret** and are unnecessary to run or verify the mechanism.
- The `verify.js` logic is intentionally identical to the browser verifier so a third party can verify a package on an air-gapped machine.