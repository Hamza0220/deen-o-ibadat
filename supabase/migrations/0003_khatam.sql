-- Family khatam: a grown-up starts a shared reading of the whole Quran and shares one link; each person takes a
-- juz and marks it read. Run this in the Supabase SQL editor (same project as 0001_init.sql and 0002_itikaf.sql).
-- Only a title and first names are stored: no phone numbers, no email, nothing about children.

create table if not exists public.khatam_circles (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 60),
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  rounds_done integer not null default 0 check (rounds_done between 0 and 1000),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);

-- One row per juz that someone has taken in the current round. The primary key makes taking a juz atomic: two
-- people cannot hold the same juz.
create table if not exists public.khatam_juz (
  circle_id   uuid not null references public.khatam_circles(id) on delete cascade,
  juz         smallint not null check (juz between 1 and 30),
  first_name  text not null check (char_length(first_name) between 1 and 40),
  status      text not null default 'taken' check (status in ('taken', 'read')),
  taken_at    timestamptz not null default now(),
  read_at     timestamptz,
  primary key (circle_id, juz)
);

-- Private: only the server (service role) reads these. The starter keeps the circle's key to manage it; each reader
-- keeps a key for their own juz. Only SHA-256 hashes are stored.
create table if not exists public.khatam_secrets (
  circle_id         uuid primary key references public.khatam_circles(id) on delete cascade,
  admin_token_hash  text not null
);
create table if not exists public.khatam_juz_secrets (
  circle_id   uuid not null,
  juz         smallint not null,
  token_hash  text not null,
  primary key (circle_id, juz),
  foreign key (circle_id, juz) references public.khatam_juz(circle_id, juz) on delete cascade
);

alter table public.khatam_circles     enable row level security;
alter table public.khatam_juz         enable row level security;
alter table public.khatam_secrets     enable row level security;
alter table public.khatam_juz_secrets enable row level security;

drop policy if exists "read open khatam circles" on public.khatam_circles;
create policy "read open khatam circles" on public.khatam_circles
  for select to anon, authenticated using (status = 'open');

drop policy if exists "read khatam juz of open circles" on public.khatam_juz;
create policy "read khatam juz of open circles" on public.khatam_juz
  for select to anon, authenticated
  using (exists (select 1 from public.khatam_circles c where c.id = circle_id and c.status = 'open'));
-- khatam_secrets and khatam_juz_secrets: RLS on and no policies = no public access at all.

-- Let readers report a khatam, like the other community content.
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('iftar_event', 'question', 'answer', 'ayah', 'itikaf_listing', 'khatam_circle'));
