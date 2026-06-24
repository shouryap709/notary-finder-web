-- Batch8 / Feature 120 — In-app messaging (mobile chat)
create table if not exists messages (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid references jobs(id),
  sender_id    uuid references profiles(id),
  recipient_id uuid references profiles(id),
  content      text not null,
  read_at      timestamptz,
  created_at   timestamptz default now()
);

create index if not exists messages_job_idx on messages(job_id);
create index if not exists messages_recipient_idx on messages(recipient_id);

alter table messages enable row level security;

create policy "participants read their messages"
  on messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "sender inserts their messages"
  on messages for insert
  with check (auth.uid() = sender_id);

create policy "recipient marks read"
  on messages for update
  using (auth.uid() = recipient_id);
