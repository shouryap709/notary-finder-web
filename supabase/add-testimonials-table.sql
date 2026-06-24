-- Batch7 / Feature 94 — Customer testimonial submission
create table if not exists public_testimonials (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id),
  notary_id   uuid references profiles(id),
  content     text not null,
  approved    boolean default false,
  created_at  timestamptz default now()
);

-- Approved testimonials are publicly readable; anyone can submit (pending approval).
alter table public_testimonials enable row level security;

create policy "approved testimonials are public"
  on public_testimonials for select
  using (approved = true);

create policy "authenticated can submit testimonials"
  on public_testimonials for insert
  with check (auth.uid() = customer_id);
