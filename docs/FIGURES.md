
# Figures

Diagrams accompanying the defensive publication *Erasable-Subject Proof-of-Authorship Vault*. Each figure is self-contained Mermaid and renders offline.

## Figure 1 — Layered architecture

The five composed layers. L2 is the single-writer append-only baseline (*Disclosure A*), included only to define the environment; L1, L3, L4, L5 and their composition are the claimed subject matter.

```mermaid
flowchart TB
  L1[L1 content hashing - SHA-256, canonical] --> L2
  L2[L2 single-writer append-only ledger - Disclosure A, NOT claimed]
  L2 --> L3[L3 per-disclosure prev_hash chain - CLAIMED]
  L2 --> L4[L4 erasable subject key - CLAIMED]
  L3 --> L5[L5 honesty-graded receipts + offline package - CLAIMED]
  L4 --> L5
  classDef base fill:#495057,color:#fff; classDef claim fill:#0b7285,color:#fff;
  class L2 base; class L3,L4,L5 claim;
```

**Caption.** Content hashing (L1) feeds both the ledger and the chain. The single-writer ledger (L2) is prior art. The three claimed layers — sequence chain (L3), erasable subject (L4), and honesty-graded portable proof (L5) — sit strictly above it.

## Figure 2 — The per-disclosure hash chain (L3)

```mermaid
flowchart LR
  G["genesis: sealed\nH0, prev=null"] --> A["amended\nH1, prev=H0"] --> E["exported\nH2, prev=H1"]
  classDef n fill:#0b7285,color:#fff; class G,A,E n;
```

**Caption.** Each event's `prev_hash` equals the previous event's `content_hash`; genesis is null. Verification asserts the linkage across the ordered sequence, detecting reordering, deletion, and splicing that per-row immutability alone cannot. Because links are over de-identified content digests, the chain survives subject erasure.

## Figure 3 — Erasure with retained priority (L4)

```mermaid
sequenceDiagram
  participant Creator
  participant Vault
  participant Keys
  Creator->>Keys: mint destroyable key (key_ref)
  Creator->>Keys: seal identity under key
  Creator->>Vault: seal event (de-identified snapshot + key_ref)
  Creator->>Keys: erasure request
  Keys->>Keys: crypto-shred - NULL key, stamp destroyed_at
  Note over Keys: identity IRRECOVERABLE
  Note over Vault: chain + timestamps STILL verify
```

**Caption.** Identity lives only under a destroyable per-subject key; the ledger holds only `key_ref` and de-identified digests. Crypto-shredding the key erases the person while the priority record — dates, ordering, content digests, timestamp grades — remains independently verifiable. This is right-to-erasure over an evidence chain with retained provable priority.

## Figure 4 — Honesty-graded timestamp receipt (L5)

```mermaid
flowchart TD
  D[content digest] --> M{method}
  M -->|tsa/ledger/ots| X[external anchor - injectable seam]
  M -->|none| N[no external call]
  X --> R{token?}
  R -->|yes| A1[anchored=true]
  R -->|no| A0[anchored=false - honest]
  N --> A0
  A1 --> HC["receiptHash = SHA-256(method|at|digest|token|anchored|note)"]
  A0 --> HC
  classDef c fill:#5f3dc4,color:#fff; class HC c;
```

**Caption.** The adapter never fabricates an anchor. The grade (`anchored` + note) is hash-committed into `receiptHash`, so flipping `false → true` to overstate evidence is detectable offline. Honesty becomes a tamper-evident property of the evidence, not a UI label.

## Figure 5 — Zero-trust offline verification (L5)

```mermaid
flowchart TD
  P[proof package] --> V1[recompute content hashes] --> V2{match?}
  V2 -->|no| F[FAIL content]
  V2 -->|yes| V3[verify prev_hash chain] --> V4{intact?}
  V4 -->|no| F2[FAIL sequence]
  V4 -->|yes| V5[verify receiptHashes] --> V6{intact?}
  V6 -->|no| F3[FAIL grade forged]
  V6 -->|yes| OK[VERIFIED + honest grade summary]
  classDef ok fill:#2b8a3e,color:#fff; classDef bad fill:#c92a2a,color:#fff;
  class OK ok; class F,F2,F3 bad;
```

**Caption.** A standalone verifier (browser `verify.html` and CLI) recomputes content hashes, the chain, and receipt integrity using SHA-256 only, then reports an honest anchored-vs-self-asserted summary. No trust in — and no contact with — the issuer is required; a clean package passes and any tamper fails.
