-- Batch7 / Feature 109 — Granular notification preferences (mobile)
alter table profiles add column if not exists notification_prefs jsonb
  default '{"new_bid":true,"new_job_near":true,"bid_accepted":true,"job_reminders":true,"marketing":false,"weekly_digest":true}';
