
# Prior art

This defensive publication builds on well-known primitives and claims strictly above them. The references below are real and load-bearing; the delta table isolates exactly what is new.

## References

1. **RFC 3161 — Internet X.509 PKI Time-Stamp Protocol (TSP)** (Adams et al., IETF, 2001), and **RFC 5816** (ESSCertIDv2 update). Defines a Time-Stamp Authority that signs "this digest existed at this time." The strong-anchor method behind the `tsa` grade.
2. **OpenTimestamps** (Todd et al.) — a standard and toolset for scalable, blockchain-anchored timestamping via Merkle aggregation; the `ots` method. See the OpenTimestamps specification and calendar-server design.
3. **Certificate Transparency — RFC 6962** (Laurie, Langley, Kasper, IETF, 2013) and **RFC 9162 (CT 2.0)**. Append-only, gossip-audited Merkle logs with inclusion and consistency proofs — the canonical public append-only-log design (cf. Google **Trillian**).
4. **Merkle, R. C.**, "A Digital Signature Based on a Conventional Encryption Function," *CRYPTO '87* — Merkle trees / hash chains, the ancestor of chained tamper-evidence.
5. **Haber, S. & Stornetta, W. S.**, "How to Time-Stamp a Digital Document," *Journal of Cryptology* 3(2), 1991 — linked-hash timestamping, the intellectual root of chained document timestamping.
6. **NIST SP 800-88 Rev. 1**, *Guidelines for Media Sanitization* (2014) — cryptographic erase / crypto-shredding as a recognized sanitization technique.
7. **Boneh, D. & Lipton, R.**, "A Revocable Backup System," *USENIX Security 1996* — destroying keys to render data irrecoverable (crypto-shred lineage).
8. **Regulation (EU) 2016/679 (GDPR), Art. 17** — right to erasure; and **COPPA (15 U.S.C. §§6501–6506)** — deletion obligations for children's data. The legal drivers for L4.
9. **FIPS 180-4**, *Secure Hash Standard* (SHA-256) — the sole cryptographic primitive required to verify a proof package.
10. **RFC 8785 — JSON Canonicalization Scheme (JCS)** — deterministic JSON canonicalization; L1 uses a compatible sorted-key canonicalization so independent verifiers recompute identical digests.
11. **W3C Verifiable Credentials Data Model 2.0** (2025) — portable, holder-presented, cryptographically-verifiable claims; a portability comparator (but VC has no erasure-with-retained-priority or graded-honesty construct).

## Delta table

| Property | RFC 3161 | OpenTimestamps | CT / RFC 6962 | Haber–Stornetta | NIST 800-88 crypto-shred | Verifiable Credentials | **This disclosure** |
|---|---|---|---|---|---|---|---|
| Single-digest external time anchor | ✅ | ✅ | ➖ | ✅ | ❌ | ➖ | reused |
| Per-subject whole-sequence tamper-evidence | ❌ | ➖ | ✅ (public) | ➖ | ❌ | ❌ | ✅ (L3) |
| Right-to-erasure of the subject | ❌ | ❌ | ❌ | ❌ | ✅ (data only) | ➖ | ✅ (L4) |
| **Erasure + retained provable priority** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (L4 novelty) |
| **Graded, hash-committed evidentiary honesty** | ❌ | ➖ | ❌ | ❌ | ❌ | ❌ | ✅ (L5) |
| Zero-trust offline portable verifier | ➖ | ➖ | ➖ | ❌ | ❌ | ✅ (VC verify) | ✅ (L5) |
| Free of blockchain/public-permanence dependency | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |

Legend: ✅ present · ➖ partial/adjacent · ❌ absent.

## The honest novelty nub

Every ingredient here is old. Hash chains and linked-hash timestamping date to Haber–Stornetta (1991) and Merkle (1987); external time anchoring is RFC 3161 and OpenTimestamps; append-only public logs are Certificate Transparency; crypto-shredding is in NIST SP 800-88 and Boneh–Lipton (1996). What no reference combines is the **reconciliation of two requirements that appear mutually exclusive**: an *un-erasable* evidence chain (which by design resists deletion) and a *right-to-erasure over the subject* (which by law demands deletion), such that erasing the person leaves the **priority** — dates, ordering, content digests, and timestamp grades — independently verifiable. That is the L4 novelty. The second nub is **machine-recorded evidentiary honesty**: timestamping systems either present all anchors as equally trustworthy or fail when an anchor is unavailable; none makes the *downgrade* ("we did not anchor this — here is the honest grade") a first-class, hash-committed, offline-checkable property that travels with the artifact and cannot be silently upgraded (L5). Both nubs sit strictly above the single-writer append-only ledger of *Disclosure A*, which this publication treats as prior art and does not claim.
