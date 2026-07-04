/**
 * core.js — Erasable-Subject Proof-of-Authorship Vault (clean-room reference)
 * ==========================================================================
 * CLEAN-ROOM, DEPENDENCY-FREE (node:crypto only), OFFLINE-RUNNABLE reference
 * implementation accompanying the defensive publication
 *   "Erasable-Subject Proof-of-Authorship Vault: Hash-Chained Single-Writer
 *    Ledger with Honesty-Graded Timestamp Receipts and Zero-Trust Offline
 *    Verification Package"
 *   Gustavo Assuncao, PhD — Gus IT LLC (Florida, USA) — 2026-07-03.
 *
 * This file demonstrates the DISCLOSED MECHANISM, not any production system.
 * It contains no proprietary code, no credentials, and no external providers.
 * Every external dependency (timestamp anchoring, secret sealing) is an
 * INJECTABLE STUB with an honest default. License: AGPL-3.0-or-later.
 *
 * The five composed layers (each disclosed in the publication):
 *   L1  Deterministic content hashing + canonicalization  (SHA-256 only).
 *   L2  Append-only, single-writer, transaction-coupled event ledger — an
 *       in-memory model of the DB trigger discipline (immutability + a
 *       transaction-local marker that gates the state transition).
 *   L3  Per-disclosure prev_hash CHAIN over that ledger (sequence tamper-
 *       evidence, above the per-row immutability of L2).
 *   L4  Erasable subject: a destroyable per-subject key crypto-shreds identity
 *       while the de-identified priority chain stays fully verifiable.
 *   L5  Honesty-graded timestamp receipts (anchored:false recorded truthfully,
 *       the grade itself hash-committed) + a zero-trust offline proof package
 *       and verifier.
 */

import crypto from 'node:crypto';

/* ======================================================================== *
 * L1 — Deterministic content hashing (pure; a third party re-runs this)     *
 * ======================================================================== */

/** SHA-256 hex of a UTF-8 string — the canonical content digest. */
export function sha256Hex(str) {
  return crypto.createHash('sha256').update(String(str), 'utf8').digest('hex');
}

/**
 * Deterministic JSON canonicalization: object keys sorted recursively; array
 * order preserved (order is meaningful). This is what lets an independent
 * verifier who never saw our serializer recompute an identical digest.
 */
export function canonicalize(value) {
  if (value === null || typeof value !== 'object') { return JSON.stringify(value); }
  if (Array.isArray(value)) { return `[${value.map(canonicalize).join(',')}]`; }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
}

/** Canonical content hash of a de-identified snapshot (never raw PII). */
export function contentHash(snapshot) {
  return sha256Hex(canonicalize(snapshot));
}

/* ======================================================================== *
 * L5a — Honesty-graded timestamp-anchor adapter (config-driven seam)        *
 * ======================================================================== */

/**
 * Produce a timestamp receipt for a content digest. The receipt ALWAYS carries
 * a locally-verifiable self-integrity hash; it sets anchored:true ONLY when the
 * injected external anchor actually returned a token. The honest grade
 * (anchored + method + note) is folded into receiptHash, so the evidentiary
 * grade cannot be silently upgraded after the fact — tampering with the grade
 * breaks the receipt's self-integrity, which the offline verifier detects.
 *
 * @param {string} contentDigest  the SHA-256 the receipt commits to
 * @param {object} opts
 * @param {string} [opts.method='none']  'tsa' | 'ledger' | 'ots' | 'none'
 * @param {(m:string,d:string,t:string) => Promise<{anchored:boolean, token:?string}>} [opts.anchorExternally]
 *        INJECTABLE stub. Default honestly returns { anchored:false }.
 * @param {() => string} [opts.now]  injectable clock (ISO string) for tests
 */
export async function anchorTimestamp(contentDigest, opts = {}) {
  const method = opts.method || 'none';
  const now = opts.now || (() => new Date().toISOString());
  const anchorExternally = opts.anchorExternally || defaultAnchorStub;
  const at = now();

  const external = await anchorExternally(method, contentDigest, at);
  const anchored = !!(external && external.anchored);
  const token = (external && external.token) || null;
  const note = anchored
    ? `externally anchored via ${method}`
    : 'self-asserted timestamp (external anchor not obtained — evidentiary strength limited)';

  // The GRADE itself is committed into the receipt hash: method, timestamp,
  // digest, token AND the anchored flag + note. A later attempt to flip
  // anchored:false → true (to overstate evidence) invalidates receiptHash.
  const receiptHash = sha256Hex(
    `${method}|${at}|${contentDigest}|${token || ''}|${anchored ? 1 : 0}|${note}`,
  );
  return { method, at, contentDigest, anchored, token, note, receiptHash };
}

/** Honest default: never fabricate an anchor we did not obtain. */
async function defaultAnchorStub() {
  return { anchored: false, token: null };
}

/**
 * Re-verify a receipt's SELF-INTEGRITY offline (no server, no network). This is
 * the portion any third party can check with SHA-256 alone. Validating an actual
 * TSA token / ledger inclusion proof is a separate, anchor-specific step that a
 * verifier performs against the external witness when anchored === true.
 */
export function verifyReceipt(receipt) {
  if (!receipt || typeof receipt !== 'object') { return false; }
  const recomputed = sha256Hex(
    `${receipt.method}|${receipt.at}|${receipt.contentDigest}|` +
    `${receipt.token || ''}|${receipt.anchored ? 1 : 0}|${receipt.note}`,
  );
  return recomputed === receipt.receiptHash;
}

/* ======================================================================== *
 * L4 — Destroyable per-subject key (crypto-shred, injectable seal)          *
 * ======================================================================== */

/**
 * A minimal key registry. Each subject (student) gets one destroyable key. The
 * seal/open use node:crypto AES-256-GCM purely to make the demo runnable — a
 * production build injects the platform's standard sealing primitive instead.
 * Crypto-shred = NULL the key material; the key_ref tombstone and every ledger
 * row survive, so identity becomes irrecoverable while priority stays provable.
 */
export class SubjectKeyRegistry {
  constructor() { this._keys = new Map(); /* keyRef -> {material|null, destroyedAt} */ }

  mint(keyRef) {
    if (!this._keys.has(keyRef)) {
      this._keys.set(keyRef, { material: crypto.randomBytes(32), destroyedAt: null });
    }
    return keyRef;
  }

  /** Encrypt an identity payload under the subject key. */
  sealIdentity(keyRef, plaintextObj) {
    const rec = this._keys.get(keyRef);
    if (!rec || !rec.material) { throw new Error('key destroyed or missing'); }
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', rec.material, iv);
    const pt = Buffer.from(JSON.stringify(plaintextObj), 'utf8');
    const ct = Buffer.concat([cipher.update(pt), cipher.final()]);
    return { iv: iv.toString('hex'), ct: ct.toString('hex'), tag: cipher.getAuthTag().toString('hex') };
  }

  /** Decrypt — throws once the key is crypto-shredded (identity irrecoverable). */
  openIdentity(keyRef, blob) {
    const rec = this._keys.get(keyRef);
    if (!rec || !rec.material) { throw new Error('identity irrecoverable: key crypto-shredded'); }
    const decipher = crypto.createDecipheriv('aes-256-gcm', rec.material, Buffer.from(blob.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(blob.tag, 'hex'));
    const pt = Buffer.concat([decipher.update(Buffer.from(blob.ct, 'hex')), decipher.final()]);
    return JSON.parse(pt.toString('utf8'));
  }

  /** CRYPTO-SHRED: destroy the key material, keep the tombstone. Irreversible. */
  shred(keyRef) {
    const rec = this._keys.get(keyRef);
    if (!rec) { return { ok: false, error: 'no such key' }; }
    rec.material = null;
    rec.destroyedAt = new Date().toISOString();
    return { ok: true, keyRef, destroyedAt: rec.destroyedAt };
  }

  isDestroyed(keyRef) {
    const rec = this._keys.get(keyRef);
    return !rec || rec.material === null;
  }
}

/* ======================================================================== *
 * L2 + L3 — Append-only single-writer transaction-coupled hash-chain ledger *
 * ======================================================================== */

/**
 * In-memory model of the DB trigger discipline disclosed in the publication.
 *
 * Two invariants are enforced structurally, mirroring the three DB triggers:
 *   (a) IMMUTABILITY — events are append-only; there is NO public update/delete
 *       path (models fn_authorship_log_immutable's BEFORE UPDATE/DELETE reject).
 *   (b) SINGLE-WRITER, TRANSACTION-COUPLED — a status transition on the state
 *       row is permitted ONLY inside a transaction that has just appended a
 *       matching event. We model the DB's transaction-local GUC marker with a
 *       per-transaction marker object created by _begin(); a raw state write
 *       with no marker is REJECTED (models fn_authorship_state_guard).
 *   (c) On top of (a)+(b), each event links to the previous via prev_hash — the
 *       CHAIN (L3) that makes the SEQUENCE tamper-evident, not just each row.
 *
 * The marker is namespaced to (userId, disclosureId) and, like the DB GUC, is
 * discarded when the transaction ends — a concurrent write cannot borrow it.
 */
export class AuthorshipVault {
  constructor({ clock } = {}) {
    this._events = [];                 // append-only log (immutable rows)
    this._state = new Map();           // disclosureId -> { userId, status }
    this._clock = clock || (() => new Date().toISOString());
  }

  /** The DEFAULT state is fail-closed: SEALED_PENDING, never a "proven" value. */
  _ensureState(userId, disclosureId) {
    if (!this._state.has(disclosureId)) {
      this._state.set(disclosureId, { userId, status: 'SEALED_PENDING' });
    }
    return this._state.get(disclosureId);
  }

  /** Latest event for a disclosure, or null (genesis). */
  _tip(userId, disclosureId) {
    for (let i = this._events.length - 1; i >= 0; i--) {
      const e = this._events[i];
      if (e.user_id === userId && e.disclosure_id === disclosureId) { return e; }
    }
    return null;
  }

  /**
   * THE ONLY WRITER (models apps/.../lib/vault.js). Appends an authorship event
   * AND transitions state in ONE atomic step, so the state guard's precondition
   * (a matching event was appended in this transaction) always holds. Any code
   * path that tries to move state without going through seal() is rejected by
   * _guardedStateWrite below.
   *
   * @param {object} p
   * @param {string} p.userId
   * @param {string} p.disclosureId
   * @param {string} p.eventType  'sealed' | 'amended' | 'exported' | ...
   * @param {object} p.snapshot   de-identified content (title+body digests, conceived_on)
   * @param {object} p.receipt    honesty-graded timestamp receipt (from anchorTimestamp)
   * @param {string} p.keyRef     destroyable per-subject key reference (tombstone-safe)
   * @param {string} [p.newStatus='SEALED']
   */
  seal({ userId, disclosureId, eventType, snapshot, receipt, keyRef, newStatus = 'SEALED' }) {
    if (!userId || !disclosureId || !eventType) {
      throw new Error('userId, disclosureId, eventType required');
    }
    const txn = this._begin();                           // transaction-local marker holder
    const prev = this._tip(userId, disclosureId);
    const cHash = contentHash(snapshot || {});
    const prevHash = prev ? prev.content_hash : null;    // L3: chain link
    const event = Object.freeze({
      id: this._events.length + 1,
      user_id: userId,
      key_ref: keyRef || null,                           // erasable-subject anchor
      disclosure_id: disclosureId,
      event_type: eventType,
      content_hash: cHash,
      prev_hash: prevHash,
      trusted_timestamp: receipt || null,
      snapshot: snapshot || {},
      created_at: this._clock(),
    });
    this._events.push(event);                            // (a) append-only
    txn.mark(userId, disclosureId);                      // (b) set the marker
    this._guardedStateWrite(txn, userId, disclosureId, newStatus);
    this._end(txn);
    return event;
  }

  /** Begin a transaction — mints a fresh, isolated marker holder. */
  _begin() {
    let marker = null;
    return {
      mark(u, d) { marker = `${u}${d}`; },        // chr(31) Unit-Separator delimiter
      read() { return marker; },
    };
  }

  _end(_txn) { /* marker holder goes out of scope — models GUC discard on COMMIT */ }

  /**
   * The STATE GUARD (models fn_authorship_state_guard). A status change is
   * allowed ONLY if this transaction's marker matches (userId, disclosureId).
   * Called by seal() with a valid marker. Also invoked by rawStateWrite() with
   * NO marker to demonstrate the rejection of an out-of-band forgery attempt.
   */
  _guardedStateWrite(txn, userId, disclosureId, newStatus) {
    const st = this._ensureState(userId, disclosureId);
    if (st.status === newStatus) { return; }             // no-op, guard not needed
    const expected = `${userId}${disclosureId}`;
    if (!txn || txn.read() !== expected) {
      throw new Error(
        `forbidden authorship status write — no matching authorship event appended ` +
        `in this transaction for (user_id=${userId}, disclosure_id=${disclosureId}). ` +
        `The ONLY writer is the vault seal path.`,
      );
    }
    st.status = newStatus;
  }

  /**
   * RED-TEAM helper: an out-of-band attempt to move state WITHOUT sealing an
   * event (e.g. raw SQL / admin tool). Has no transaction marker ⇒ REJECTED.
   */
  rawStateWrite(userId, disclosureId, newStatus) {
    const emptyTxn = { read() { return null; } };
    this._guardedStateWrite(emptyTxn, userId, disclosureId, newStatus);
  }

  /** Read the ordered (oldest-first) event chain for one disclosure. */
  listEvents(userId, disclosureId) {
    return this._events.filter((e) => e.user_id === userId && e.disclosure_id === disclosureId);
  }

  status(disclosureId) { return this._state.get(disclosureId)?.status || null; }
}

/* ======================================================================== *
 * L3 verifier — chain integrity (duplicated by the offline verifier)        *
 * ======================================================================== */

/**
 * Verify an ordered (oldest-first) event chain: prev_hash[i] must equal
 * content_hash[i-1]; genesis prev_hash is null. Returns { ok, brokenAt, reason }.
 */
export function verifyChain(events) {
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!ev || typeof ev.content_hash !== 'string' || ev.content_hash.length === 0) {
      return { ok: false, brokenAt: i, reason: 'missing content_hash' };
    }
    const expectedPrev = i === 0 ? null : events[i - 1].content_hash;
    const actualPrev = ev.prev_hash == null || ev.prev_hash === '' ? null : ev.prev_hash;
    if (actualPrev !== expectedPrev) {
      return { ok: false, brokenAt: i, reason: 'prev_hash does not link to prior event' };
    }
  }
  return { ok: true, brokenAt: -1 };
}

/* ======================================================================== *
 * L5b — Portable proof package + ZERO-TRUST offline verifier                *
 * ======================================================================== */

const PACKAGE_VERSION = '1.0';

/**
 * Build a portable, offline-verifiable proof package for one disclosure. It
 * contains ONLY what a verifier needs and NOTHING that requires trusting the
 * issuing server: the full de-identified event chain (content_hash + prev_hash
 * + honesty-graded receipt + snapshot). It deliberately contains NO subject
 * identity — the package survives crypto-shred of the subject key intact.
 */
export function buildProofPackage(vault, userId, disclosureId) {
  const events = vault.listEvents(userId, disclosureId);
  if (!events.length) { return { ok: false, error: 'no sealed events for this disclosure' }; }
  const pkg = {
    package_version: PACKAGE_VERSION,
    disclosure_id: disclosureId,
    algorithm: 'sha256',
    generated_at: new Date().toISOString(),
    events: events.map((e) => ({
      event_type: e.event_type,
      content_hash: e.content_hash,
      prev_hash: e.prev_hash || null,
      timestamp_receipt: e.trusted_timestamp || null,
      snapshot: e.snapshot || {},
      created_at: e.created_at,
    })),
  };
  return { ok: true, package: pkg };
}

/**
 * ZERO-TRUST OFFLINE VERIFY. Given ONLY a proof package, recompute everything
 * from its own contents + SHA-256:
 *   1. content integrity — each event's content_hash === sha256(canonical(snapshot));
 *   2. chain integrity   — prev_hash[i] === content_hash[i-1] (genesis null);
 *   3. receipt integrity — each timestamp receipt's self-hash validates;
 *   4. HONESTY SURFACE   — report per-event anchored grade; NEVER upgrade it.
 * A tampered package (edited snapshot, reordered/edited event, forged receipt,
 * or a grade flipped from anchored:false->true) FAILS; a clean one PASSES.
 * This is the exact logic a standalone verify.html / verify.js runs, no server.
 */
export function verifyPackage(pkg) {
  if (!pkg || !Array.isArray(pkg.events) || pkg.events.length === 0) {
    return { ok: false, reason: 'package has no events' };
  }
  // 1. content hashes
  for (let i = 0; i < pkg.events.length; i++) {
    const recomputed = contentHash(pkg.events[i].snapshot || {});
    if (recomputed !== pkg.events[i].content_hash) {
      return { ok: false, reason: `event ${i} content_hash does not match its snapshot (tampered)` };
    }
  }
  // 2. chain
  const chain = verifyChain(pkg.events);
  if (!chain.ok) {
    return { ok: false, reason: `hash chain broken at event ${chain.brokenAt}: ${chain.reason}` };
  }
  // 3. receipts
  for (let i = 0; i < pkg.events.length; i++) {
    const r = pkg.events[i].timestamp_receipt;
    if (r && !verifyReceipt(r)) {
      return { ok: false, reason: `event ${i} timestamp receipt failed integrity check (tampered)` };
    }
  }
  // 4. honesty surface — verifier reports the grade truthfully, never inflates it
  const anchored = pkg.events.filter((e) => e.timestamp_receipt?.anchored).length;
  return {
    ok: true,
    events: pkg.events.length,
    anchored_events: anchored,
    self_asserted_events: pkg.events.length - anchored,
    reason: 'content hashes + chain + receipt integrity verified offline',
  };
}
