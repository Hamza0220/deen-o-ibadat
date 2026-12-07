-- Deen o Ibadat: database schema (Supabase / Postgres).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
--
-- Design (docs/technical-spec.md §5):
-- * The public (anon key) can only READ a few tables. Every write goes through
--   our Route Handlers, which use the service role key on the server.
-- * Secrets (admin token hashes, teacher passcode hashes, session hashes) live
--   in separate tables with RLS on and NO policies, so the public can never
--   read them. Row-level security cannot hide single columns.
-- * Rate limits use Upstash Redis (lib/cache/redis.ts), not a table.
-- * Plain text only. No emails, phone numbers or addresses are collected.

create extension if not exists pgcrypto;  -- gen_random_uuid()

-- ---------- Iftar Table ----------
create table if not exists public.iftar_events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 80),
  event_date  date not null,
  event_time  text not null check (char_length(event_time) between 1 and 40),
  area        text not null check (char_length(area) between 2 and 80),
  headcount   int  not null check (headcount between 1 and 500),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);

-- Private: only the server (service role) reads it.
create table if not exists public.iftar_event_secrets (
  event_id          uuid primary key references public.iftar_events(id) on delete cascade,
  admin_token_hash  text not null
);

create table if not exists public.iftar_signups (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.iftar_events(id) on delete cascade,
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  category    text not null check (category in ('main', 'rice_bread', 'dates_drinks', 'dessert', 'extra_plate')),
  plates      int  not null default 1 check (plates between 1 and 20),
  note        text check (note is null or char_length(note) <= 120),
  created_at  timestamptz not null default now()
);
create index if not exists iftar_signups_event_idx on public.iftar_signups(event_id);

-- ---------- Ask a Teacher ----------
create table if not exists public.teachers (
  id            uuid primary key default gen_random_uuid(),
  display_name  text not null check (char_length(display_name) between 2 and 60),
  teacher_type  text not null check (teacher_type in ('qari', 'hafiz', 'alim')),
  vetted        boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Private: scrypt "salt:hash" of the teacher's passcode.
create table if not exists public.teacher_secrets (
  teacher_id     uuid primary key references public.teachers(id) on delete cascade,
  passcode_hash  text not null
);

-- Private: signed-in teacher sessions (only a hash of the cookie value is stored).
create table if not exists public.teacher_sessions (
  token_hash   text primary key,
  teacher_id   uuid not null references public.teachers(id) on delete cascade,
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now()
);
create index if not exists teacher_sessions_expiry_idx on public.teacher_sessions(expires_at);

create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  night       int  check (night is null or night between 1 and 30),
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  body        text not null check (char_length(body) between 10 and 500),
  status      text not null default 'open' check (status in ('open', 'answered', 'hidden')),
  created_at  timestamptz not null default now()
);
create index if not exists questions_status_idx on public.questions(status, created_at);

create table if not exists public.answers (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references public.questions(id) on delete cascade,
  teacher_id   uuid not null references public.teachers(id),
  body         text not null check (char_length(body) between 2 and 2000),
  -- Classical passages the teacher attached, copied from the Qaf API by the
  -- server (never typed by the client): [{ id, title, url, turathUrl, text, pages, book, author }].
  sources      jsonb not null default '[]'::jsonb
               check (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 3),
  created_at   timestamptz not null default now()
);
create index if not exists answers_question_idx on public.answers(question_id);
create index if not exists answers_teacher_idx on public.answers(teacher_id);

-- ---------- Shared ----------
create table if not exists public.reports (
  id           uuid primary key default gen_random_uuid(),
  target_type  text not null check (target_type in ('iftar_event', 'question', 'answer', 'ayah')),
  target_id    text not null check (char_length(target_id) <= 64),  -- a uuid, or an ayah key like '4:36'
  reason       text not null check (char_length(reason) between 1 and 500),
  created_at   timestamptz not null default now()
);

-- ---------- Row-level security ----------
alter table public.iftar_events        enable row level security;
alter table public.iftar_event_secrets enable row level security;
alter table public.iftar_signups       enable row level security;
alter table public.teachers            enable row level security;
alter table public.teacher_secrets     enable row level security;
alter table public.teacher_sessions    enable row level security;
alter table public.questions           enable row level security;
alter table public.answers             enable row level security;
alter table public.reports             enable row level security;

-- Public (anon) can only READ these. No insert/update/delete policies exist:
-- all writes happen in Route Handlers with the service role, which bypasses RLS.
drop policy if exists "read events" on public.iftar_events;
create policy "read events" on public.iftar_events
  for select to anon, authenticated using (true);

drop policy if exists "read signups" on public.iftar_signups;
create policy "read signups" on public.iftar_signups
  for select to anon, authenticated using (true);

drop policy if exists "read vetted teachers" on public.teachers;
create policy "read vetted teachers" on public.teachers
  for select to anon, authenticated using (vetted);

drop policy if exists "read answered questions" on public.questions;
create policy "read answered questions" on public.questions
  for select to anon, authenticated using (status = 'answered');

drop policy if exists "read answers of answered questions" on public.answers;
create policy "read answers of answered questions" on public.answers
  for select to anon, authenticated
  using (exists (select 1 from public.questions q where q.id = question_id and q.status = 'answered'));

-- iftar_event_secrets, teacher_secrets, teacher_sessions, reports:
-- RLS on and no policies = no public access at all.

-- ---------- Realtime ----------
-- Browsers subscribe with the anon key; RLS above decides which rows they see.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'iftar_events') then
    alter publication supabase_realtime add table public.iftar_events;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'iftar_signups') then
    alter publication supabase_realtime add table public.iftar_signups;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'questions') then
    alter publication supabase_realtime add table public.questions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'answers') then
    alter publication supabase_realtime add table public.answers;
  end if;
end $$;
