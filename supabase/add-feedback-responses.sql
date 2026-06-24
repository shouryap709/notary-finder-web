-- Batch7 / Feature 103 — In-app feedback widget (also used by mobile feature 110)
create table if not exists feedback_responses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references profiles(id),
  score       int,
  comment     text,
  page_url    text,
  created_at  timestamptz default now()
);

alter table feedback_responses enable row level security;

create policy "anyone authenticated can submit feedback"
  on feedback_responses for insert
  with check (true);
