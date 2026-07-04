/**
 * example.js — end-to-end demonstration of the disclosed mechanism.
 * ==========================================================================
 * Run:  node example.js
 * No network, no credentials, no external services. node:crypto only.
 *
 * Walks the seven claims of the defensive publication:
 *   1. seal genesis + amend  → append-only, single-writer, hash-chained.
 *   2. raw out-of-band state write → REJECTED (single-writer guard).
 *   3. build a portable proof package.
 *   4. offline verify a CLEAN package → PASS.
 *   5. tamper detection: edited snapshot, reordered chain, forged/upgraded grade → FAIL.
 *   6. honesty grading: anchored:false recorded truthfully; a real anchor stub flips it.
 *   7. crypto-shred the subject key → identity irrecoverable, priority chain still verifies.
 */

import {
  AuthorshipVault, SubjectKeyRegistry, anchorTimestamp,
  buildProofPackage, verifyPackage, contentHash, sha256Hex,
} from './core.js';

const ok = (b) => (b ? 'PASS' : 'FAIL');
const line = (t) => console.log(`\n=== ${t} ===`);

// Deterministic clock so the demo output is stable.
let tick = 0;
const clock = () => `2026-07-03T00:00:${String(tick++).padStart(2, '0')}.000Z`;

const USER = 'student-42';
const DISC = 'disclosure-abc';

// ---- setup: subject key + vault -------------------------------------------
const keys = new SubjectKeyRegistry();
const keyRef = keys.mint('key-student-42');
const vault = new AuthorshipVault({ clock });

// The IDENTITY payload is sealed under the destroyable key. The vault snapshot
// is DE-IDENTIFIED — it references the identity only through key_ref, never PII.
const identityBlob = keys.sealIdentity(keyRef, {
  legal_name: 'A. Student', email: 'student@example.edu', dob: '2011-05-01',
});

// ---- 1. seal genesis + amend ----------------------------------------------
line('1. seal genesis, then amend (append-only, single-writer, chained)');

const snap1 = {
  title_digest: sha256Hex('Self-cooling water bottle'),
  body_digest: sha256Hex('A bottle that cools its contents using...'),
  conceived_on: '2026-06-30',
  version: 1,
};
const receipt1 = await anchorTimestamp(contentHash(snap1), { method: 'none', now: clock });
const e1 = vault.seal({ userId: USER, disclosureId: DISC, eventType: 'sealed',
  snapshot: snap1, receipt: receipt1, keyRef });

const snap2 = { ...snap1, body_digest: sha256Hex('...revised claim adds a peltier element'), version: 2 };
const receipt2 = await anchorTimestamp(contentHash(snap2), { method: 'none', now: clock });
const e2 = vault.seal({ userId: USER, disclosureId: DISC, eventType: 'amended',
  snapshot: snap2, receipt: receipt2, keyRef });

console.log('genesis prev_hash:', e1.prev_hash, '(expect null)');
console.log('amend   prev_hash === genesis content_hash:', ok(e2.prev_hash === e1.content_hash));
console.log('vault status:', vault.status(DISC));

// ---- 2. out-of-band forgery rejected --------------------------------------
line('2. raw out-of-band state write is REJECTED (single-writer keystone)');
let rejected = false;
try {
  vault.rawStateWrite(USER, DISC, 'PROVEN');
} catch (err) {
  rejected = true;
  console.log('rejected as expected:', err.message.split('.')[0]);
}
console.log('single-writer guard held:', ok(rejected));

// ---- 3. build a portable proof package ------------------------------------
line('3. build portable proof package');
const built = buildProofPackage(vault, USER, DISC);
console.log('package built:', ok(built.ok), '| events:', built.package.events.length);
const pkg = built.package;

// ---- 4. offline verify a clean package ------------------------------------
line('4. offline verify CLEAN package (zero trust in issuer)');
const clean = verifyPackage(pkg);
console.log('verdict:', ok(clean.ok), '|', clean.reason);
console.log(`honesty: ${clean.anchored_events} anchored, ${clean.self_asserted_events} self-asserted`);

// ---- 5. tamper detection --------------------------------------------------
line('5. tamper detection (each mutation must FAIL)');

// 5a. edit a snapshot (content no longer matches its committed hash)
const t1 = structuredClone(pkg);
t1.events[0].snapshot.conceived_on = '2020-01-01'; // back-date attempt
console.log('5a back-dated snapshot detected:', ok(!verifyPackage(t1).ok));

// 5b. reorder the chain
const t2 = structuredClone(pkg);
[t2.events[0], t2.events[1]] = [t2.events[1], t2.events[0]];
console.log('5b reordered chain detected:', ok(!verifyPackage(t2).ok));

// 5c. drop the genesis event (break the chain)
const t3 = structuredClone(pkg);
t3.events = [t3.events[1]];
console.log('5c dropped-genesis detected:', ok(!verifyPackage(t3).ok));

// 5d. HONESTY forgery: flip anchored:false -> true to overstate evidence
const t4 = structuredClone(pkg);
t4.events[0].timestamp_receipt.anchored = true;
t4.events[0].timestamp_receipt.note = 'externally anchored via tsa';
console.log('5d grade-upgrade forgery detected:', ok(!verifyPackage(t4).ok));

// ---- 6. honesty grading with a REAL (stubbed) anchor ----------------------
line('6. honesty grading — an injected anchor stub flips anchored to true HONESTLY');
const anchoredReceipt = await anchorTimestamp(contentHash(snap1), {
  method: 'tsa',
  now: clock,
  // injectable stub standing in for an RFC3161 TSA / OpenTimestamps client
  anchorExternally: async () => ({ anchored: true, token: 'stub-tsa-token-xyz' }),
});
console.log('receipt.anchored:', anchoredReceipt.anchored, '(honestly true only because the stub returned a token)');
console.log('receipt.note   :', anchoredReceipt.note);

// ---- 7. crypto-shred: erase identity, keep provable priority ---------------
line('7. crypto-shred subject key — identity gone, priority chain still verifies');

// before: identity is recoverable
const before = keys.openIdentity(keyRef, identityBlob);
console.log('identity before shred:', before.legal_name);

const shred = keys.shred(keyRef);
console.log('shredded at:', shred.destroyedAt, '| key destroyed:', ok(keys.isDestroyed(keyRef)));

// identity now irrecoverable
let irrecoverable = false;
try { keys.openIdentity(keyRef, identityBlob); }
catch (err) { irrecoverable = true; console.log('identity after shred:', err.message); }
console.log('identity irrecoverable:', ok(irrecoverable));

// BUT: the previously-exported proof package STILL verifies — priority survives erasure
const afterShred = verifyPackage(pkg);
console.log('priority chain still verifies AFTER erasure:', ok(afterShred.ok), '|', afterShred.reason);

line('summary');
console.log('Right-to-erasure over an evidence chain WITH retained provable priority: demonstrated.');
console.log('Machine-recorded evidentiary honesty (anchored:false, hash-committed): demonstrated.');
