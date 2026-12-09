-- I'tikaf community board: mosques that host I'tikaf and adults who are sitting in it.
-- Run this in the Supabase SQL editor (same project as 0001_init.sql). Only first names, a mosque name and a
-- general area are stored: no phone numbers, no street addresses, and nothing about children.

create table if not exists public.itikaf_listings (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('mosque', 'sitting')),
  mosque      text not null check (char_length(mosque) between 3 and 80),
  area        text not null check (char_length(area) between 2 and 80),
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  start_date  date not null,
  end_date    date not null,
  note        text check (note is null or char_length(note) <= 120),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now(),
  check (end_date >= start_date and end_date <= start_date + 40)
);
create index if not exists itikaf_listings_area_idx on public.itikaf_listings(lower(area), start_date);

-- Private: only the server (service role) reads it. The owner keeps the token to take their listing down.
create table if not exists public.itikaf_secrets (
  listing_id        uuid primary key references public.itikaf_listings(id) on delete cascade,
  admin_token_hash  text not null
);

alter table public.itikaf_listings enable row level security;
alter table public.itikaf_secrets  enable row level security;

drop policy if exists "read open itikaf listings" on public.itikaf_listings;
create policy "read open itikaf listings" on public.itikaf_listings
  for select to anon, authenticated using (status = 'open');
-- itikaf_secrets: RLS on and no policies = no public access at all.

-- Let readers report a listing, like the other community content.
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('iftar_event', 'question', 'answer', 'ayah', 'itikaf_listing'));
