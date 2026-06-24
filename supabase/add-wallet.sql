-- Batch7 / Feature 99 — Customer wallet / credits
alter table profiles add column if not exists wallet_balance numeric default 0;

create table if not exists wallet_transactions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid references profiles(id),
  amount      numeric,
  reason      text,
  created_at  timestamptz default now()
);

alter table wallet_transactions enable row level security;

create policy "owners read their wallet transactions"
  on wallet_transactions for select
  using (auth.uid() = profile_id);

create policy "owners insert their wallet transactions"
  on wallet_transactions for insert
  with check (auth.uid() = profile_id);
