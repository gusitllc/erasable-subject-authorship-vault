/**
 * verify.js — standalone, zero-trust, offline proof-package verifier (CLI).
 * ==========================================================================
 * The command-line twin of the browser-based public/verify.html. A third party
 * (attorney, court, employer) runs THIS against a proof package with no access
 * to — and no trust in — the issuing server. It recomputes the content hashes,
 * the prev_hash chain, and each timestamp receipt's self-integrity using
 * SHA-256 only (node:crypto), then prints an honest verdict INCLUDING the
 * evidentiary grade (how many timestamps were externally anchored vs merely
 * self-asserted). It never upgrades a self-asserted receipt to "anchored".
 *
 * Usage:
 *   node verify.js path/to/proof-package.json
 *   node verify.js < proof-package.json        (read from stdin)
 *
 * Exit code 0 = verified; 1 = tampered / invalid; 2 = usage/parse error.
 */

import { readFileSync } from 'node:fs';
import { verifyPackage } from './core.js';

function readInput(argv) {
  const path = argv[2];
  if (path) { return readFileSync(path, 'utf8'); }
  // stdin fallback
  try { return readFileSync(0, 'utf8'); } catch { return ''; }
}

function main() {
  let raw;
  try {
    raw = readInput(process.argv);
    if (!raw.trim()) {
      console.error('usage: node verify.js <proof-package.json>  (or pipe JSON on stdin)');
      process.exit(2);
    }
  } catch (err) {
    console.error('could not read input:', err.message);
    process.exit(2);
  }

  let pkg;
  try { pkg = JSON.parse(raw); }
  catch (err) { console.error('invalid JSON:', err.message); process.exit(2); }

  const verdict = verifyPackage(pkg);
  const bar = '─'.repeat(60);
  console.log(bar);
  console.log('Erasable-Subject Proof-of-Authorship Vault — OFFLINE VERIFIER');
  console.log(bar);
  console.log('disclosure_id :', pkg.disclosure_id || '(none)');
  console.log('algorithm     :', pkg.algorithm || '(unspecified)');
  console.log('events        :', Array.isArray(pkg.events) ? pkg.events.length : 0);

  if (!verdict.ok) {
    console.log('\nRESULT: NOT VERIFIED');
    console.log('reason:', verdict.reason);
    process.exit(1);
  }

  console.log('\nRESULT: VERIFIED (offline, zero trust in issuer)');
  console.log('detail:', verdict.reason);
  console.log(`evidentiary grade: ${verdict.anchored_events} externally anchored, ` +
    `${verdict.self_asserted_events} self-asserted`);
  if (verdict.self_asserted_events > 0) {
    console.log('note: self-asserted timestamps carry limited evidentiary weight — ' +
      'the package records this honestly and does not overstate it.');
  }
  process.exit(0);
}

main();
