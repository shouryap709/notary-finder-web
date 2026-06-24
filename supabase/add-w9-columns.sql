-- Batch7 / Feature 96 — W-9 tax info collection
alter table profiles add column if not exists w9_collected_at timestamptz;
alter table profiles add column if not exists tax_id_last4    text;
-- NOTE: only the last 4 digits of the tax ID are stored in plaintext.
-- The full value must be hashed/encrypted server-side before persistence.
