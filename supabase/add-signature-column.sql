-- Batch7 / Feature 108 — Mobile signature capture for proof
alter table jobs add column if not exists signature_file_path text;
