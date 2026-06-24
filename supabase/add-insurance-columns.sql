-- Batch7 / Feature 104 — Notary E&O insurance
alter table profiles add column if not exists insurance_file_path  text;
alter table profiles add column if not exists insurance_expires_at date;
