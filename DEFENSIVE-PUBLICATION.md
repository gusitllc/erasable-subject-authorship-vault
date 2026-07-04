# Erasable-Subject Proof-of-Authorship Vault

### Hash-chained single-writer authorship ledger with honesty-graded timestamp receipts and a zero-trust, offline, portable verification package

| Field | Value |
|---|---|
| **Document type** | Technical Defensive Publication (public prior art) |
| **Title** | Erasable-Subject Proof-of-Authorship Vault: Hash-Chained Single-Writer Ledger with Honesty-Graded Timestamp Receipts and Zero-Trust Offline Verification Package |
| **Author** | Gustavo Assuncao, PhD |
| **Publisher** | Gus IT LLC (Florida, USA) |
| **Publication date** | 2026-07-03 |
| **Version** | 1.0 |
| **Classification** | Public |
| **License** | AGPL-3.0-or-later + commercial (contact gus@gusit.de) |
| **Deposit channel** | Public Git repository (tagged, signed) with third-party immutable snapshots (Software Heritage, Internet Archive) to fix the publication date |
| **Field** | docs-designs / IP-Shield — proof-of-authorship, tamper-evident ledgers, privacy-preserving evidence |

---

## Abstract

This document discloses, as enabling public prior art, an **erasable-subject proof-of-authorship vault**. The vault records *who conceived what, when* in a form that a third party can verify offline, that stays provable after the creator's identity has been erased, and that is honest on its face about the evidentiary strength of every timestamp it carries. The mechanism does **not** claim the underlying transaction-coupled single-writer append-only ledger — that primitive is treated here as previously disclosed prior art (referred to throughout as *Disclosure A*, the single-writer baseline). Instead, this publication claims, strictly above that baseline, the composition of four techniques: (1) a **per-disclosure `prev_hash` chain** that makes the *sequence* of authorship events tamper-evident, not just each row; (2) an **erasable subject** — a destroyable per-subject key that crypto-shreds identity while the priority chain and its timestamps stay verifiable; (3) **honesty-graded timestamp receipts** whose `anchored:false` grade is recorded truthfully and hash-committed so it cannot be silently upgraded; and (4) a **portable, zero-trust, offline proof package and verifier**. The publication is intended to bar patent monopolies over these four techniques and their combination.

---

## 1. Executive summary

### 1.1 Thesis

Existing digital-notarization and timestamping systems force an unacceptable trilemma on anyone who wants to prove authorship of an idea. A creator can have (a) a tamper-evident, externally-anchored record; or (b) the ability to erase their personal data under privacy law; or (c) an honest, self-describing artifact — but no deployed product gives all three at once, and none reconciles the first two at all. A tamper-evident evidence chain is, by construction, *supposed to be un-erasable*; a right-to-erasure regime is, by construction, *supposed to make personal data disappear*. The two look mutually exclusive. They are not.

This publication discloses a mechanism that resolves the conflict. The **subject's identity** and the **priority record** are separated cryptographically: identity lives only behind a destroyable per-subject key, while the priority record is a de-identified, hash-chained sequence of events anchored to external time. Destroying the key erases the person; the chain — dates, content digests, ordering, timestamp grades — survives and still verifies. The creator keeps a provable *"I conceived this, on this date, before you"* even after exercising the legal right to be forgotten. We call this **right-to-erasure over an evidence chain with retained provable priority**.

The second disclosed idea is **machine-recorded evidentiary honesty**. A timestamp is only as strong as its anchor. A self-asserted server timestamp is weak evidence; an RFC 3161 authority token or a public-ledger inclusion proof is strong. Most systems either quietly present all timestamps as equally trustworthy, or fail loudly when an anchor is unavailable. The disclosed adapter does neither: it emits a receipt that *records the truth* — `anchored:false` when no external anchor was obtained — and it **hash-commits that grade into the receipt itself**, so the grade cannot be silently upgraded after the fact. Downgraded honesty travels with the evidence and is re-checkable offline.

### 1.2 Contributions (each claimed strictly above the single-writer baseline)

1. **Sequence tamper-evidence via a per-disclosure `prev_hash` chain.** The baseline ledger makes each *row* immutable; this contribution makes the *ordered sequence* (conceived → amended → exported) tamper-evident as a whole, detecting reordering, deletion, and splicing that per-row immutability alone cannot.
2. **Erasable subject with retained priority.** A destroyable per-subject key encrypts identity; crypto-shredding it renders identity irrecoverable while the de-identified chain and its timestamps remain verifiable. Erasure is reconciled with an un-erasable evidence chain.
3. **Honesty-graded, hash-committed timestamp receipts.** A config-driven anchor adapter never fabricates an anchor it did not obtain; it grades each receipt (`anchored` true/false, method, note) and folds the grade into a `receiptHash`, making dishonest upgrades detectable offline.
4. **Zero-trust, portable, offline proof package + verifier.** A self-contained bundle plus a standalone verifier (browser `verify.html` and CLI) recompute content hashes, the chain, and receipt integrity using SHA-256 only — no trust in, and no contact with, the issuing server.

The **combination** of (1)–(4) over a single-writer append-only ledger is itself disclosed as a distinct contribution.

### 1.3 What is *not* claimed

The transaction-coupled single-writer append-only primitive (immutability trigger + transaction-local marker + state guard) is **acknowledged prior art** — *Disclosure A* — and is not claimed here. SHA-256, Merkle trees, RFC 3161, OpenTimestamps, certificate-transparency logs, and generic crypto-shredding are pre-existing building blocks; this publication claims neither them individually nor their textbook use, only the specific compositions in §7.

---

## 2. Problem and prior-art inadequacy

### 2.1 The concrete problem

Students, independent researchers, and outside creators routinely lose priority disputes over ideas because their evidence of conception is weak, alterable, or destroyed. The evidentiary core of nearly every "they stole my idea" dispute — inventorship challenges, trade-secret misappropriation, copyright authorship, provisional-priority contests — is a credible, dated, tamper-evident record of *who conceived what, when*. The people who most need such a record are also the people most likely to be minors, to be subject to GDPR/COPPA, and to later want their personal data deleted. A protection tool that cannot honor a deletion request is unusable for exactly its target population.

### 2.2 Why existing approaches are inadequate

**RFC 3161 Time-Stamp Authorities.** A TSA signs *"this digest existed at this time."* It is strong for a *single* digest at a *single* time but says nothing about a *sequence* of related events, nothing about *identity*, and offers no story for erasure. It also presents a binary: you either got a token or you did not — there is no first-class, portable notion of "we could not anchor, and here is the honest downgrade."

**OpenTimestamps (OTS) and Bitcoin-anchored proofs.** OTS provides excellent, low-cost, publicly-verifiable timestamping by aggregating digests into a Merkle tree anchored in a blockchain. But the anchor is *global and permanent*: once a digest is in the tree and the tree is in the chain, it is there forever. This is precisely the property that makes erasure impossible. OTS also has no concept of subject identity, no per-creator key, and no graded honesty — an unconfirmed OTS proof is simply "pending," not a first-class honest downgrade committed into the artifact.

**Certificate Transparency (CT) logs and append-only Merkle logs (e.g. Trillian).** CT provides append-only, gossip-audited Merkle logs with inclusion and consistency proofs — a superb primitive for *sequence* integrity. But CT logs are *public and permanent by design*; their whole security model depends on nothing ever being removed. They are the opposite of erasable. They also carry no per-subject key and no honesty grading of external anchoring, because the log *is* the anchor.

**Blockchain "proof-of-existence" and NFT-style notarization products.** These publish a content hash on-chain. They inherit the blockchain's permanence (no erasure), typically conflate the wallet/identity with the record, and market on-chain presence as uniformly strong evidence without distinguishing an actually-witnessed anchor from a self-published transaction.

**Crypto-shredding / crypto-erase (NIST SP 800-88 style).** Destroying a key to render data irrecoverable is well known. What is *not* addressed by the general technique is how to crypto-shred a **subject inside a tamper-evident, externally-anchored, ordered evidence chain** such that the person disappears but the *priority* — dates, ordering, content digests, timestamp grades — remains independently verifiable. Naïvely, crypto-shredding an entry either breaks the chain (destroying priority) or leaves identifying material in the very digests that must stay stable.

### 2.3 The gap this publication fills

No deployed system reconciles **an un-erasable evidence chain** with **a right-to-erasure over the subject**, and none records **evidentiary honesty as machine-checkable, hash-committed metadata** that travels with a portable, offline-verifiable proof. Those are the two gaps, and the four contributions of §1.2 close them.

---

## 3. The mechanism in detail

The vault is a composition of five layers. Layer L2 (the single-writer append-only ledger) is *Disclosure A* — included for completeness and to define the environment, but not claimed. Layers L1, L3, L4, L5 and their composition are the subject of this disclosure.

```mermaid
flowchart TB
  subgraph L1[L1 - Deterministic content hashing]
    C1[canonicalize snapshot - sorted keys]
    C2[content_hash = SHA-256 of canonical form]
    C1 --> C2
  end
  subgraph L2[L2 - Single-writer append-only ledger - Disclosure A, NOT claimed]
    S1[immutability trigger: UPDATE/DELETE rejected]
    S2[transaction-local marker on INSERT]
    S3[state guard: status change needs matching marker]
    S1 --- S2 --- S3
  end
  subgraph L3[L3 - Per-disclosure prev_hash chain - CLAIMED]
    H1[prev_hash i = content_hash of event i-1]
    H2[genesis prev_hash = null]
    H1 --- H2
  end
  subgraph L4[L4 - Erasable subject - CLAIMED]
    K1[per-subject destroyable key]
    K2[identity sealed under key]
    K3[crypto-shred = NULL key, keep tombstone + chain]
    K1 --> K2 --> K3
  end
  subgraph L5[L5 - Honesty-graded receipts + zero-trust package - CLAIMED]
    T1[anchor adapter: anchored true/false honestly]
    T2[grade hash-committed into receiptHash]
    T3[portable package]
    T4[offline verifier: recompute all with SHA-256]
    T1 --> T2 --> T3 --> T4
  end
  C2 --> S2
  C2 --> H1
  K2 --> S2
  T2 --> S2
  S2 --> T3
```

### 3.1 L1 — Deterministic content hashing

Each authorship event commits to a **de-identified snapshot** — the title digest, body digest(s), and the claimed conceived-on date, but never raw personal data. The snapshot is hashed after a **deterministic canonicalization** (recursively sorted object keys, preserved array order), so that the same logical content always yields the same digest regardless of serializer or property order. This determinism is load-bearing: it is precisely what lets an *independent* verifier, who never saw the issuer's serializer, recompute the identical `content_hash`. Keeping identity out of the snapshot is what later makes erasure possible without breaking the chain (§3.4).

### 3.2 L2 — Single-writer append-only ledger (Disclosure A; environment only)

For completeness: the baseline ledger enforces, at the database boundary, three properties via triggers. (i) **Immutability** — a `BEFORE UPDATE OR DELETE` trigger on the event table raises an exception; corrections are new rows, never mutations. (ii) A **transaction-local marker** — an `AFTER INSERT` trigger stamps a session-local, transaction-scoped setting naming the `(user_id, disclosure_id, event_type)` just written, using an ASCII Unit-Separator (`chr(31)`) delimiter so a literal pipe in an identifier can never mis-split it; the marker is discarded on `COMMIT`/`ROLLBACK` and is invisible to other sessions. (iii) A **state guard** — a `BEFORE UPDATE OF status` trigger on the current-state table rejects any status transition not accompanied by a matching marker in the *same* transaction. The net effect is that there is exactly one legitimate write path (a single application "seal" function); raw SQL, admin tools, or a second session cannot forge a proven authorship state. **This is prior art and is not claimed.** The contributions below sit strictly on top of it.

### 3.3 L3 — Per-disclosure `prev_hash` chain (claimed)

The baseline makes each *row* immutable but does not, by itself, make the *ordered sequence* tamper-evident. If an adversary with write access could append rows freely, per-row immutability would not detect a deletion of an intermediate event, a reordering, or a splice. L3 closes this by linking events for a given disclosure into a chain: each event's `prev_hash` equals the `content_hash` of the immediately preceding event for that disclosure; the genesis event carries `prev_hash = null`.

```mermaid
flowchart LR
  G["genesis (sealed)\ncontent_hash = H0\nprev_hash = null"]
  --> A["amended\ncontent_hash = H1\nprev_hash = H0"]
  --> E["exported\ncontent_hash = H2\nprev_hash = H1"]
  classDef n fill:#0b7285,color:#fff,stroke:#083b44;
  class G,A,E n;
```

A verifier walks the ordered events and asserts `prev_hash[i] === content_hash[i-1]` (with a null genesis). This is a *Merkle-light* construction: it delivers whole-sequence tamper-evidence without the overhead of a full tree, which suits the small per-disclosure event counts (typically a handful of events per idea). Any deletion of an interior event, any reordering, and any splice of a foreign event breaks the linkage and is detected. Crucially, because each link is over the **content hash of a de-identified snapshot**, the chain remains intact and verifiable even after L4 erases the subject.

### 3.4 L4 — Erasable subject with retained priority (claimed)

This is the reconciliation of erasure with an un-erasable chain, and the heart of the disclosure.

Identity is never placed in the snapshot or the chain. Instead, each subject has a **destroyable per-subject key**. The creator's identifying payload (legal name, email, date of birth, etc.) is encrypted under that key and stored separately from the ledger. Each event carries only a `key_ref` — an opaque pointer to the key — and the de-identified snapshot.

```mermaid
sequenceDiagram
  participant Creator
  participant Vault as Vault (ledger)
  participant Keys as Subject key store
  Creator->>Keys: mint destroyable key (key_ref)
  Creator->>Keys: seal identity payload under key
  Creator->>Vault: seal event (de-identified snapshot, key_ref, receipt)
  Note over Vault: chain + timestamps commit; NO identity in the chain
  Creator->>Keys: request erasure (right to be forgotten)
  Keys->>Keys: crypto-shred: NULL key material, stamp destroyed_at
  Note over Keys: identity now IRRECOVERABLE (tombstone remains)
  Note over Vault: chain + content hashes + timestamp grades STILL verify
```

On an erasure request the key material is destroyed (set to null) and a non-identifying `destroyed_at` tombstone is stamped; the `key_ref` row survives as a tombstone and every ledger event survives untouched. The identifying payload, encrypted only under the now-destroyed key, is irrecoverable — satisfying GDPR Art. 17 / COPPA-style deletion. Yet the **priority record is fully intact**: the ordered chain, the content digests, and the honesty-graded timestamps all still recompute and verify. A previously-exported proof package continues to pass verification after erasure, because the package never contained identity in the first place. This yields the disclosed property: **right-to-erasure over an evidence chain with retained provable priority.**

A subtlety worth stating: because the snapshot deliberately holds only *digests* of the title and body plus a date, erasing the subject does not require rewriting or re-hashing any event — which would be impossible under the L2 immutability trigger and would break the L3 chain. Erasure touches only the key store, never the ledger. This clean separation (identity in a shreddable key store; priority in an immutable chain of de-identified digests) is the design invariant that makes the two legally-opposed requirements coexist.

### 3.5 L5 — Honesty-graded receipts and the zero-trust offline package (claimed)

**Honesty-graded anchor adapter.** A timestamp's evidentiary weight depends entirely on its anchor. The disclosed adapter is *config-driven* over methods (`tsa` = RFC 3161 authority token; `ledger` = anchor the digest/root to a public immutable ledger; `ots` = OpenTimestamps; `none` = self-asserted). Critically, the external anchoring call is an **isolated, injectable seam**, and the adapter **never fabricates an anchor it did not obtain**. When no external anchor is returned, it emits a receipt that records the truth: `anchored:false`, plus a human-readable note that the timestamp is self-asserted with limited evidentiary strength.

```mermaid
flowchart TD
  D[content digest to timestamp] --> M{configured method}
  M -->|tsa/ledger/ots| X[call external anchor - injectable seam]
  M -->|none| N[no external call]
  X --> R{token returned?}
  R -->|yes| A1[anchored = true, token set]
  R -->|no| A0[anchored = false - HONEST downgrade]
  N --> A0
  A1 --> HC["receiptHash = SHA-256(method | at | digest | token | anchored | note)"]
  A0 --> HC
  HC --> OUT[receipt travels with the event]
  classDef c fill:#5f3dc4,color:#fff; class HC,OUT c;
```

The decisive move is that the **grade is committed into the receipt hash**: `receiptHash = SHA-256(method | timestamp | contentDigest | token | anchored-flag | note)`. Because the `anchored` flag and the note are inside the hash, an adversary who later flips `anchored:false → true` (to overstate the evidence) invalidates the receipt's self-integrity, and the offline verifier detects the forgery. Honesty is thus not a UI courtesy — it is a *tamper-evident, portable property of the evidence itself*.

**Portable, zero-trust, offline package + verifier.** The deliverable a creator hands an attorney, court, or employer is a self-contained bundle: the full ordered event chain (each with `content_hash`, `prev_hash`, honesty-graded receipt, and de-identified snapshot) and nothing that requires trusting or contacting the issuer. A standalone verifier — a browser `verify.html` and an equivalent CLI — recomputes, using SHA-256 only: (1) each event's `content_hash` from its snapshot (content integrity); (2) the `prev_hash` chain (sequence integrity); (3) each receipt's self-integrity (grade integrity); and (4) an **honesty summary** reporting how many timestamps were externally anchored versus self-asserted — reported truthfully, never inflated. A clean package passes; any edited snapshot, reordered or dropped event, forged receipt, or upgraded grade fails.

```mermaid
flowchart TD
  P[proof package JSON] --> V1[recompute content_hash per event]
  V1 --> V2{all match?}
  V2 -->|no| F[FAIL: content tampered]
  V2 -->|yes| V3[verify prev_hash chain]
  V3 --> V4{links intact?}
  V4 -->|no| F2[FAIL: sequence tampered]
  V4 -->|yes| V5[verify each receiptHash]
  V5 --> V6{receipts intact?}
  V6 -->|no| F3[FAIL: grade/receipt forged]
  V6 -->|yes| OK[VERIFIED + honest grade summary]
  classDef ok fill:#2b8a3e,color:#fff; classDef bad fill:#c92a2a,color:#fff;
  class OK ok; class F,F2,F3 bad;
```

---

## 4. Data model

Three stores cooperate. Only the shapes and invariants are disclosed; empirically-tuned parameters are withheld.

**`subject_keys`** — the erasable-subject key store.

| Column | Type | Notes |
|---|---|---|
| `key_ref` | text (PK) | opaque pointer used by events; survives erasure as a tombstone |
| `user_id` | text | owner (isolation) |
| `enc_key` | bytea | sealed key material; **NULL once crypto-shredded** |
| `created_at` | timestamptz | |
| `destroyed_at` | timestamptz | non-null tombstone after erasure |

**`authorship_state`** — current status per disclosure; fail-closed.

| Column | Type | Notes |
|---|---|---|
| `disclosure_id` | text (PK) | |
| `user_id` | text | isolation |
| `status` | text | **defaults to a non-proven value** (e.g. `SEALED_PENDING`); never defaults proven |
| `updated_at` | timestamptz | guarded by the single-writer state trigger |

**`authorship_events`** — the immutable, append-only, hash-chained log.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint identity | monotonic |
| `user_id` | text | isolation |
| `key_ref` | text → `subject_keys` | erasable-subject anchor |
| `disclosure_id` | text | groups a chain |
| `event_type` | text | `sealed` / `amended` / `exported` / … |
| `content_hash` | text | `SHA-256(canonical(de-identified snapshot))` |
| `prev_hash` | text | prior event's `content_hash`; **null at genesis** (L3) |
| `trusted_timestamp` | jsonb | honesty-graded receipt (L5) |
| `snapshot` | jsonb | de-identified content (digests, conceived_on) — **no PII** |
| `created_at` | timestamptz | |

**Invariants.** (i) `authorship_events` grants exclude standing `UPDATE`/`DELETE`; the immutability trigger is the backstop. (ii) A status transition requires a same-transaction event insert (Disclosure A). (iii) `prev_hash` linkage holds across the ordered chain (L3). (iv) `snapshot` contains no identity; identity lives only under `enc_key` (L4). (v) A receipt's `receiptHash` binds its grade (L5). Withheld constants — e.g. anchor retry/back-off timings, batch-root cadence for the `ledger` method, and index fill factors — are marked **[WITHHELD — trade secret]** and are not required to practice the disclosed mechanism.

---

## 5. Worked example

The accompanying `example.js` runs the full flow offline (`node example.js`), with output confirming each property. Narratively:

1. **Seal genesis + amend.** A student seals disclosure `d1` (genesis, `prev_hash = null`), then amends it (`prev_hash` = genesis `content_hash`). The state moves `SEALED_PENDING → SEALED` — but only because each transition rode a matching event insert.
2. **Out-of-band forgery rejected.** A raw attempt to set status `PROVEN` with no accompanying event (`rawStateWrite`) is rejected by the state guard — the single-writer keystone (Disclosure A) holds.
3. **Build proof package.** A portable package is assembled from the two events; it contains no identity.
4. **Offline verify (clean).** The verifier recomputes content hashes, chain, and receipts: **PASS**, reporting `0 anchored, 2 self-asserted` — an honest grade because the demo used the honest default anchor stub.
5. **Tamper detection.** Four mutations each **FAIL**: a back-dated snapshot (content-hash mismatch), a reordered chain, a dropped genesis (broken linkage), and a *grade-upgrade forgery* that flips `anchored:false → true` (broken `receiptHash`).
6. **Honest anchoring.** Injecting an anchor stub that returns a token flips `anchored:true` — truthfully, only because a token was actually obtained.
7. **Crypto-shred.** The subject key is destroyed: identity becomes irrecoverable (`openIdentity` throws), yet the previously-exported package **still verifies**. Priority survives erasure.

The observed transcript establishes enablement: a competent engineer can reproduce every claimed property from the disclosure and the reference code, with SHA-256 as the only cryptographic dependency.

---

## 6. Prior-art delta

| Capability | RFC 3161 TSA | OpenTimestamps | CT / Merkle log | Blockchain notary | Crypto-shred (generic) | **This disclosure** |
|---|---|---|---|---|---|---|
| Single-digest timestamp | ✅ | ✅ | ➖ | ✅ | ➖ | ✅ (reused) |
| **Whole-sequence tamper-evidence per subject** | ❌ | ➖ (global tree) | ✅ (global, public) | ❌ | ❌ | ✅ **per-disclosure chain (L3)** |
| **Right-to-erasure of the subject** | ❌ | ❌ (permanent) | ❌ (permanent) | ❌ (permanent) | ✅ (data only) | ✅ **key-shred (L4)** |
| **Erasure WITH retained provable priority** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ **the core novelty (L4)** |
| **Machine-recorded evidentiary honesty (graded, hash-committed)** | ❌ | ➖ (pending≠graded) | ❌ | ❌ | ❌ | ✅ **honesty grade (L5)** |
| **Zero-trust offline portable verifier** | ➖ | ➖ | ➖ | ❌ | ❌ | ✅ **package + verifier (L5)** |
| Depends on a blockchain / public permanence | no | yes | yes | yes | no | **no** |

**The honest novelty nub.** Timestamping, append-only logs, hash chains, and crypto-shredding are each old. What is new is (a) reconciling an *un-erasable* evidence chain with *erasure of the subject* so priority survives the deletion, and (b) making *evidentiary honesty* a tamper-evident, hash-committed, offline-checkable property of the artifact. Both are claimed strictly above the single-writer baseline of Disclosure A. No surveyed system offers either.

---

## 7. Claims

*The following are disclosed as public prior art to prevent third-party patenting; they are drafted in claim form for clarity of scope, not as an application. Each claim presupposes, but does not claim, the transaction-coupled single-writer append-only ledger of Disclosure A.*

**Independent claim 1.** A computer-implemented method for maintaining a proof-of-authorship record over an append-only, single-writer, transaction-coupled event ledger, the method **characterized by** the combination of: (a) linking, per disclosure, each authorship event to the immediately preceding event of that disclosure by storing in each event a prior-hash equal to a content hash of the preceding event, a genesis event carrying a null prior-hash, such that reordering, deletion, or splicing of events in the sequence is detectable; (b) encrypting an identifying payload of a subject under a destroyable per-subject key referenced from each event by an opaque key reference, and, upon an erasure request, destroying the key material while retaining the key-reference tombstone and all events, whereby the subject's identity becomes irrecoverable while the linked sequence and its timestamps remain verifiable; (c) generating, for each event, a timestamp receipt that records truthfully whether an external timestamp anchor was obtained and commits that record into a self-integrity hash over the receipt; and (d) producing a portable proof package and an offline verifier that recompute, using only a hash function, the content hashes, the said linkage, and the said receipt self-integrity without contacting or trusting the issuing system.

**2.** The method of claim 1, wherein the content hash of each event is computed over a de-identified snapshot that excludes personal data and includes content digests and a conceived-on date, such that destruction of the per-subject key in step (b) requires no modification or re-hashing of any event.

**3.** The method of claim 1, wherein each content hash is computed after a deterministic canonicalization that recursively sorts object keys and preserves array order, enabling an independent verifier to recompute identical hashes without access to the issuer's serializer.

**4.** The method of claim 1, wherein the linkage of step (a) forms a per-disclosure hash chain whose verification asserts, for each non-genesis event, equality of its prior-hash to the content hash of its predecessor.

**5.** The method of claim 1, wherein destroying the key material in step (b) comprises setting the stored key material to null and stamping a non-identifying destruction timestamp, leaving the event ledger unaltered.

**6.** The method of claim 1, wherein a previously-exported proof package continues to pass verification after the erasure of step (b), the package containing no identifying payload.

**7.** The method of claim 1, wherein the timestamp receipt of step (c) records an anchoring method selected from a configurable set including at least a trusted-timestamp-authority method, a public-ledger method, an aggregated-timestamp method, and a self-asserted method.

**8.** The method of claim 1, wherein the self-integrity hash of step (c) is computed over at least the anchoring method, the timestamp, the committed content digest, any external token, a boolean indicating whether an external anchor was obtained, and a human-readable grade note.

**9.** The method of claim 8, wherein altering the boolean or the grade note after generation invalidates the self-integrity hash, whereby a downward-to-upward grade upgrade is detectable by the offline verifier.

**10.** The method of claim 1, wherein the step of obtaining an external anchor is performed by an injectable adapter that, absent a returned token, causes the receipt to record that no external anchor was obtained rather than fabricating one.

**11.** The method of claim 1, wherein the offline verifier of step (d) additionally reports a count of externally-anchored versus self-asserted timestamps in the package and does not represent a self-asserted timestamp as externally anchored.

**12.** The method of claim 1, wherein the offline verifier is provided both as a browser document executing client-side and as a command-line program, both recomputing identical results from identical inputs.

**13.** The method of claim 1, wherein a status transition of a current-state record is permitted only within a transaction that has appended a matching authorship event for the same subject and disclosure, and wherein an out-of-band status write lacking such a matching append is rejected.

**14.** The method of claim 1, wherein each authorship event and the current-state record are filtered by an owner identifier such that a subject can access only its own disclosures.

**15.** The method of claim 1, wherein the proof package is verifiable by a party having no network access to the issuing system and no credential of the issuing system.

**16.** A system comprising one or more processors and storage configured to perform the method of any of claims 1–15, comprising the subject-key store, the current-state store, and the append-only hash-chained event store of the disclosed data model.

**17.** A non-transitory computer-readable medium storing instructions that, when executed, cause a processor to perform the method of any of claims 1–15, including the deterministic canonicalization, the per-disclosure linkage, the honesty-graded receipt generation, and the offline package verification.

---

## Appendix A — Threat model and how the mechanism answers it

| Adversary capability | Mitigation (layer) |
|---|---|
| Edit the content of a sealed event | Content-hash mismatch at verify (L1/L5) |
| Reorder / delete / splice events | Broken `prev_hash` linkage at verify (L3) |
| Forge a proven status via raw SQL | State guard rejects unmarked transition (L2, Disclosure A) |
| Present a self-asserted timestamp as anchored | Grade committed into `receiptHash`; upgrade detected (L5) |
| Recover an erased subject's identity | Key material destroyed; ciphertext irrecoverable (L4) |
| Break priority by exercising erasure | Chain/timestamps de-identified; survive erasure (L3+L4) |
| Coerce the issuer to lie during verification | Verifier is offline and needs no issuer trust (L5) |

## Appendix B — Reference implementation notes

The accompanying clean-room reference (`core.js`, `example.js`, `verify.js`, `schema.sql`) is dependency-free (Node.js `node:crypto` only), offline-runnable, and uses injectable stubs for external anchoring and identity sealing. It intentionally models the L2 single-writer discipline in memory (a transaction-local marker object) to demonstrate — without claiming — the environment on which L3–L5 sit. AES-256-GCM is used only to make the crypto-shred demonstration runnable; a production deployment injects its platform-standard sealing primitive. No production code, credentials, or proprietary algorithms are included.

## Appendix C — Deposit and dating

To fix the publication date for prior-art purposes, this document and its reference code are committed to a public version-controlled repository under a signed, dated tag, and mirrored to third-party immutable archives (Software Heritage; Internet Archive). The mechanism itself, applied to its own disclosure, would seal this document's content hash into an honesty-graded receipt — a self-referential demonstration of the disclosed technique.

## Appendix D — Empirically-tuned constants

All empirically-tuned operational constants — external-anchor retry counts and back-off intervals, `ledger`-method batch-root cadence, verifier resource caps, and storage index fill factors — are **[WITHHELD — trade secret]**. None is necessary to practice or verify the disclosed mechanism; the claims and reference implementation are complete and enabling without them.

---

*Published 2026-07-03 by Gustavo Assuncao, PhD, Gus IT LLC (Florida, USA). Dual-licensed AGPL-3.0-or-later and commercial. This is a defensive publication intended to establish public prior art.*