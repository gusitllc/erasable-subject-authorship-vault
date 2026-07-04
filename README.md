# Erasable-Subject Proof-of-Authorship Vault

**A dated, enabling defensive publication (public prior art).** This repository discloses a mechanism for proving *who conceived what, when* in a way that (1) is tamper-evident across the whole sequence of events, (2) survives the creator exercising their legal right to be forgotten, (3) is honest on its face about how strong each timestamp really is, and (4) can be verified by anyone, offline, with no trust in the issuing server.

> **Purpose:** to establish strong, public, dated prior art over the disclosed mechanism and its four component techniques, so that no third party can obtain a patent monopoly over them. This is a *defensive publication*, not a product pitch and not a patent application.

## What is disclosed

The vault layers four techniques on top of an already-known transaction-coupled single-writer append-only ledger (referred to as *Disclosure A*, and **explicitly not claimed here**):

1. **Per-disclosure `prev_hash` chain (L3)** — each authorship event links to the previous one, making the *ordered sequence* (sealed → amended → exported) tamper-evident as a whole, not just row-by-row. Detects reordering, deletion, and splicing.
2. **Erasable subject with retained priority (L4)** — identity lives only behind a destroyable per-subject key; crypto-shredding it makes the person irrecoverable while the de-identified priority chain and its timestamps stay verifiable. This reconciles an *un-erasable* evidence chain with a *right to erasure* — the core novelty.
3. **Honesty-graded timestamp receipts (L5)** — a config-driven anchor adapter never fabricates an anchor it did not obtain; it records `anchored:false` truthfully and **hash-commits the grade** so it cannot be silently upgraded.
4. **Zero-trust, portable, offline proof package + verifier (L5)** — a standalone `verify.html` / CLI recomputes the chain, content hashes, and receipt integrity using SHA-256 only, without contacting or trusting the issuer.

The two headline novelties — **right-to-erasure over an evidence chain with retained provable priority** and **machine-recorded evidentiary honesty** — are, to the author's knowledge, offered by no notarization, timestamping, or blockchain product. See the delta table in [docs/PRIOR-ART.md](docs/PRIOR-ART.md).

## Repository layout

| Path | What it is |
|---|---|
| [DEFENSIVE-PUBLICATION.md](DEFENSIVE-PUBLICATION.md) | The full ~5,000-word disclosure: mechanism, data model, worked example, prior-art delta, and 17 claims. |
| [docs/FIGURES.md](docs/FIGURES.md) | The five architecture/flow diagrams with captions. |
| [docs/PRIOR-ART.md](docs/PRIOR-ART.md) | Real references, the delta table, and the honest novelty nub. |
| [docs/OPEN-SOURCE-APP.md](docs/OPEN-SOURCE-APP.md) | How the reference maps to a deployable app and an AKS deployment sketch. |
| [src/](src/) | Clean-room, dependency-free, offline-runnable Node.js (ESM) reference implementation. |
| [src/README.md](src/README.md) | Illustrative-code notice and a file-by-file guide. |

## Run the reference (offline, no dependencies)

The reference uses only Node's built-in `node:crypto` — no `npm install`, no network, no credentials.

```bash
cd src
node example.js        # end-to-end demo: seal, chain, tamper-detect, crypto-shred, honesty grade
node verify.js pkg.json   # standalone zero-trust offline verifier (exit 0 = verified, 1 = tampered)
```

`example.js` walks all seven properties and prints PASS/FAIL for each: the hash chain links, an out-of-band forgery is rejected, a clean package verifies, four kinds of tampering fail, a timestamp grade is recorded honestly, and — after the subject key is crypto-shredded — the identity is irrecoverable **yet the priority chain still verifies**.

## License

**Dual-licensed:**

- **AGPL-3.0-or-later** — free and open, with network copyleft: if you run a modified version as a service, you must publish your modifications. See the AGPL text.
- **Commercial license** — for organizations that cannot accept AGPL terms, a commercial license is available from **Gus IT LLC (Florida, USA)**. Contact **gus@gusit.de**.

Publishing under a copyleft license *and* as dated public prior art is deliberate: it maximizes adoption while barring downstream patent capture of the disclosed techniques.

## Authorship and dating

Authored by **Gustavo Assuncao, PhD**, published by **Gus IT LLC (Florida, USA)** on **2026-07-03**. The publication date is fixed by a signed, dated tag in this public repository and by mirrors in third-party immutable archives (Software Heritage, Internet Archive).

## Citation

> Assuncao, G. (2026). *Erasable-Subject Proof-of-Authorship Vault: Hash-Chained Single-Writer Ledger with Honesty-Graded Timestamp Receipts and Zero-Trust Offline Verification Package.* Defensive Publication v1.0, Gus IT LLC. 2026-07-03.

---

*This document is prior art. It is intended to be found by patent examiners and searchers. If you are evaluating a patent claim touching erasable authorship records, honesty-graded timestamps, or offline proof verification, this disclosure predates and describes the mechanism.*