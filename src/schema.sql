-- schema.sql — Erasable-Subject Proof-of-Authorship Vault (illustrative DDL)
-- ==========================================================================
-- CLEAN-ROOM, ILLUSTRATIVE PostgreSQL DDL accompanying the defensive
-- publication. It demonstrates the DISCLOSED runtime half of the mechanism:
-- an append-only, single-writer, transaction-coupled, hash-CHAINED authorship
-- ledger with an erasable subject key. It is generic prior art, not a
-- production migration; identifiers are illustrative and self-contained.
--
-- The three triggers are the keystone. They enforce, at the database boundary
-- (independent of any application code):
--   (1) IMMUTABILITY  — authorship_events is append-only (UPDATE/DELETE reject).
--   (2) INSERT MARKER — every event insert stamps a TRANSACTION-LOCAL marker
--       naming (user_id, disclosure_id, event_type); it is discarded on
--       COMMIT/ROLLBACK and invisible to any other session.
--   (3) STATE GUARD   — a status transition is allowed ONLY when THIS
--       transaction stamped a matching marker, i.e. only when a matching event
--       was appended in the same transaction. Raw SQL / admin tools / a second
--       session cannot forge a "proven" status.
-- On top of (1)-(3) the prev_hash column makes the SEQUENCE tamper-evident, and
-- key_ref points at a destroyable per-subject key so identity can be crypto-
-- shredded while the priority chain and its timestamps remain verifiable.
--
-- NOTE: (1) and (2)/(3) together are the previously-disclosed single-writer
-- baseline ("Disclosure A") — reproduced here to define the environment, NOT
-- claimed by the accompanying publication. The prev_hash chain (L3), the
-- erasable subject key (L4), and the honesty-graded receipt stored in
-- trusted_timestamp (L5) are the claimed additions.

CREATE SCHEMA IF NOT EXISTS vault;

-- ── Destroyable per-subject key (crypto-shred target) ──────────────────────
-- enc_key holds sealed key material; crypto-shred sets it NULL and stamps
-- destroyed_at, leaving the key_ref TOMBSTONE and every ledger row intact.
CREATE TABLE IF NOT EXISTS vault.subject_keys (
  key_ref      TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  enc_key      BYTEA,                       -- NULL once crypto-shredded
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  destroyed_at TIMESTAMPTZ                  -- non-NULL tombstone after erasure
);

-- ── Current authorship state per disclosure (fail-closed default) ──────────
CREATE TABLE IF NOT EXISTS vault.authorship_state (
  disclosure_id TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  -- NEVER defaults to a "proven" value — fail-closed, like a locked gate.
  status        TEXT NOT NULL DEFAULT 'SEALED_PENDING',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Immutable, append-only, hash-CHAINED authorship event log ──────────────
-- Replace <IDENTITY> with `BIGINT GENERATED ALWAYS AS IDENTITY` (or BIGSERIAL)
-- in a real deployment; left as a marker so this file is obviously not a
-- drop-in migration.
CREATE TABLE IF NOT EXISTS vault.authorship_events (
  id                BIGINT /* <IDENTITY> */ NOT NULL,
  user_id           TEXT NOT NULL,
  key_ref           TEXT REFERENCES vault.subject_keys(key_ref),
  disclosure_id     TEXT NOT NULL,
  event_type        TEXT NOT NULL,              -- sealed | amended | exported | ...
  content_hash      TEXT NOT NULL,              -- sha256(canonical(de-identified snapshot))
  prev_hash         TEXT,                       -- prior event's content_hash; NULL at genesis (L3)
  trusted_timestamp JSONB,                      -- honesty-graded receipt (L5): anchored true|false
  snapshot          JSONB NOT NULL,             -- de-identified content (digests, conceived_on); NO PII
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_events_disc  ON vault.authorship_events (disclosure_id, created_at);
CREATE INDEX IF NOT EXISTS ix_events_user  ON vault.authorship_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_events_key   ON vault.authorship_events (key_ref);

-- ── (1) Immutability: block UPDATE and DELETE on the event log ─────────────
CREATE OR REPLACE FUNCTION vault.fn_events_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION
    'vault.authorship_events is append-only: % is forbidden (corrections are new rows)', TG_OP
    USING ERRCODE = 'integrity_constraint_violation';
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_events_immutable ON vault.authorship_events;
CREATE TRIGGER trg_events_immutable
  BEFORE UPDATE OR DELETE ON vault.authorship_events
  FOR EACH ROW EXECUTE FUNCTION vault.fn_events_immutable();

-- ── (2) Insert marker: stamp a TRANSACTION-LOCAL proof of the append ───────
-- chr(31) (ASCII Unit Separator) is the delimiter so a literal '|' in any id
-- can never mis-segment the marker. is_local = TRUE ⇒ lifetime is THIS
-- transaction only (auto-discarded on COMMIT/ROLLBACK, invisible elsewhere).
CREATE OR REPLACE FUNCTION vault.fn_events_mark() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config(
    'vault.event_txn',
    COALESCE(NEW.user_id,'') || chr(31) || COALESCE(NEW.disclosure_id,'') || chr(31) || COALESCE(NEW.event_type,''),
    TRUE
  );
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_events_mark ON vault.authorship_events;
CREATE TRIGGER trg_events_mark
  AFTER INSERT ON vault.authorship_events
  FOR EACH ROW EXECUTE FUNCTION vault.fn_events_mark();

-- ── (3) State guard: single-writer keystone ────────────────────────────────
-- A status change is permitted ONLY when this transaction stamped a marker for
-- the SAME (user_id, disclosure_id). No matching event insert ⇒ no marker ⇒
-- REJECTED. current_setting(..., TRUE) returns NULL (not an error) when unset.
CREATE OR REPLACE FUNCTION vault.fn_state_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE marker TEXT; expected TEXT;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    marker   := current_setting('vault.event_txn', TRUE);
    expected := COALESCE(NEW.user_id,'') || chr(31) || COALESCE(NEW.disclosure_id,'');
    IF marker IS NULL OR marker = ''
       OR split_part(marker, chr(31), 1) <> split_part(expected, chr(31), 1)
       OR split_part(marker, chr(31), 2) <> split_part(expected, chr(31), 2) THEN
      RAISE EXCEPTION
        'vault: forbidden authorship status write — no matching authorship_events insert in this transaction for (user_id=%, disclosure_id=%)',
        NEW.user_id, NEW.disclosure_id
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_state_guard ON vault.authorship_state;
CREATE TRIGGER trg_state_guard
  BEFORE UPDATE OF status ON vault.authorship_state
  FOR EACH ROW EXECUTE FUNCTION vault.fn_state_guard();

-- ── Least-privilege: remove standing UPDATE/DELETE on the event log ────────
-- The immutability trigger is the backstop; revoking the privilege means it
-- never even has to fire on ordinary application traffic.
-- REVOKE UPDATE, DELETE ON vault.authorship_events FROM <app_role>;
