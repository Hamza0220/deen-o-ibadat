# Technical Specification: Deen o Ibadat

How the app is built. Read with `work-plan.md` (who owns what) and `screens-and-flows.md` (what each screen shows).

> **Next.js 16 has breaking changes.** Before writing code, read the matching guide in `node_modules/next/dist/docs/`. Examples already checked on 7 Dec: `middleware` is now called **`proxy`** (`proxy.ts`, exported function `proxy`); the web manifest is `app/manifest.ts`; `NEXT_PUBLIC_` variables are **inlined at build time**, so they must be set before `npm run build`.

---

## 1. Stack

| Layer | Choice | Version (from `package.json`) |
|---|---|---|
| Framework | Next.js App Router | 16.5.0 |
| UI | React | 19.3.1 |
| Styling | Tailwind CSS | 4.3.3 |
| Language | TypeScript (strict) | 5.x |
| Database and live updates | Supabase (Postgres + Realtime) | `@supabase/supabase-js` (added in the foundation) |
| Validation | `zod` (added in the foundation) | |
| Server-only guard | `server-only` package (added in the foundation) | |
| Quran data | Quran Foundation Content API (primary), Tarteel QUL (second source) | |
| Hosting | Vercel or Replit Deployments | |

Only Claude Code adds packages (see `work-plan.md` Section 3). Replit Agent writes package requests in `work-plan.md` Section 8.

---

## 2. Folder structure (target)

```
app/
  layout.tsx              # shell: fonts, theme, TabBar            (Claude Code)
  globals.css             # design tokens                          (Claude Code)
  page.tsx                # Home                                   (Claude Code)
  manifest.ts             # PWA manifest                           (Claude Code)
  tonight/                # Tonight, Catch-up, Family              (Claude Code)
  settings/               # Settings                               (Claude Code)
  about/                  # About, credits, privacy                (Claude Code)
  iftar/                  # Iftar Table pages                      (Replit Agent)
    page.tsx              #   /iftar
    new/page.tsx          #   /iftar/new
    [id]/page.tsx         #   /iftar/[id]
    [id]/admin/page.tsx   #   /iftar/[id]/admin?token=...
  ask/                    # Ask a Teacher pages                    (Replit Agent)
    page.tsx              #   /ask
    teacher/page.tsx      #   /ask/teacher
  api/
    iftar/...             # Iftar route handlers                   (Replit Agent)
    ask/...               # Ask route handlers                     (Replit Agent)
    report/route.ts       # Error reports for ayat                 (Claude Code)
components/
  ui/                     # shared components                      (Claude Code)
  tonight/                #                                        (Claude Code)
  iftar/                  #                                        (Replit Agent)
  ask/                    #                                        (Replit Agent)
lib/
  types.ts                # shared types                           (Claude Code)
  supabase/browser.ts     # anon client: reads + realtime          (Claude Code)
  supabase/server.ts      # service-role client, server only       (Claude Code)
  security/               # tokens, hashing, rate limit helpers    (Claude Code)
  quran/                  # loading content, pace logic            (Claude Code)
  storage.ts              # localStorage helpers                   (Claude Code)
content/
  quran/                  # generated, checked Quran JSON          (Claude Code, never hand-edited)
  briefs/                 # night briefs (reviewed JSON)           (Claude Code)
scripts/
  fetch-quran.mjs         # downloads Quran data                   (Claude Code)
  check-quran.mjs         # verifies the text                      (Claude Code)
supabase/
  migrations/             # SQL                                    (Replit Agent, reviewed by Claude Code)
public/
  audio/briefs/           # recorded brief narration               (lead)
docs/                     # these documents
```

---

## 3. Rendering and data rules

1. **Server Components by default.** Use a Client Component (`"use client"`) only for interactive parts (forms, audio player, live lists, theme switcher).
2. **All writes go through Route Handlers** (`app/api/**/route.ts`) on the server. The browser never writes to the database directly.
3. **Reads:** public data can be read with the anon key from the browser (protected by row-level security) or on the server.
4. **Live updates:** the browser subscribes with Supabase Realtime (`postgres_changes`) using the anon key. Realtime respects row-level security, so users only receive rows they are allowed to read.
5. **Secrets** (`SUPABASE_SERVICE_ROLE_KEY`, `QF_CLIENT_SECRET`, `TOKEN_PEPPER`) are only read in server files that `import "server-only"`.
6. **Quran content** is read from the checked JSON in `content/quran/` at build time. The app does not call the Quran API at runtime.

---

## 4. Routes

### 4.1 Pages

| Route | Owner | Type | Notes |
|---|---|---|---|
| `/` | Claude Code | Server + small client parts | Home |
| `/tonight` | Claude Code | Server page + client player | `?night=5` for preview |
| `/settings` | Claude Code | Client | localStorage |
| `/about` | Claude Code | Server | Static |
| `/iftar` | Replit Agent | Server | Start page |
| `/iftar/new` | Replit Agent | Client form | |
| `/iftar/[id]` | Replit Agent | Server first load + client live list | |
| `/iftar/[id]/admin` | Replit Agent | Client | Needs `?token=` |
| `/ask` | Replit Agent | Server first load + client form and live list | |
| `/ask/teacher` | Replit Agent | Client | Passcode session |

### 4.2 API (Route Handlers)

All request and response bodies are JSON. Errors return `{ "error": { "code": "...", "message": "..." } }` with a matching HTTP status. Validate every body with `zod`. Never echo raw user input into HTML.

| Method and path | Owner | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/iftar/events` | Replit | `{ title, date, time, area, headcount }` | `201 { id, adminToken }` (the token is shown once) | 400 invalid, 429 rate limit |
| `GET /api/iftar/events/[id]` | Replit | | `200 { event, signups }` | 404 |
| `PATCH /api/iftar/events/[id]` | Replit | `{ token, title?, date?, time?, area?, headcount?, status? }` | `200 { event }` | 400, 403 bad token, 404 |
| `POST /api/iftar/events/[id]/signups` | Replit | `{ firstName?, category, plates?, note? }` | `201 { signup }` | 400, 404, 409 event closed, 429 |
| `DELETE /api/iftar/signups/[signupId]` | Replit | `{ token }` | `204` | 403, 404 |
| `POST /api/ask/questions` | Replit | `{ body, firstName?, night? }` | `201 { id }` | 400, 429 |
| `POST /api/ask/teacher/login` | Replit | `{ passcode }` | `200` + httpOnly session cookie | 401, 429 (locked) |
| `POST /api/ask/teacher/logout` | Replit | | `204` | |
| `GET /api/ask/teacher/questions` | Replit | (cookie) | `200 { questions }` open ones | 401 |
| `POST /api/ask/answers` | Replit | `{ questionId, body }` (cookie) | `201 { answer }` | 400, 401, 404 |
| `POST /api/ask/questions/[id]/hide` | Replit | `{ reason }` (cookie) | `204` | 401, 404 |
| `POST /api/report` | Claude Code | `{ targetType, targetId, reason }` | `201` | 400, 429 |

---

## 5. Database (Supabase)

Replit Agent writes this as `supabase/migrations/0001_init.sql`; Claude Code reviews it at the daily merge. The SQL below is the agreed design.

**Key security decision:** secrets (admin token hashes, teacher passcode hashes) are stored in **separate tables that the public cannot read**. Row-level security cannot hide single columns, so a secret in a public table would leak.

```sql
-- 0001_init.sql
create extension if not exists pgcrypto;  -- for gen_random_uuid()

-- ---------- Iftar Table ----------
create table public.iftar_events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 80),
  event_date  date not null,
  event_time  text not null check (char_length(event_time) between 1 and 40),
  area        text not null check (char_length(area) between 2 and 80),
  headcount   int  not null check (headcount between 1 and 500),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);

-- Not readable by the public (no policies): only the server (service role) uses it.
create table public.iftar_event_secrets (
  event_id          uuid primary key references public.iftar_events(id) on delete cascade,
  admin_token_hash  text not null
);

create table public.iftar_signups (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.iftar_events(id) on delete cascade,
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  category    text not null check (category in ('main', 'rice_bread', 'dates_drinks', 'dessert', 'extra_plate')),
  plates      int  not null default 1 check (plates between 1 and 20),
  note        text check (note is null or char_length(note) <= 120),
  created_at  timestamptz not null default now()
);
create index iftar_signups_event_idx on public.iftar_signups(event_id);

-- ---------- Ask a Teacher ----------
create table public.teachers (
  id            uuid primary key default gen_random_uuid(),
  display_name  text not null check (char_length(display_name) between 2 and 60),
  teacher_type  text not null check (teacher_type in ('qari', 'hafiz', 'alim')),
  vetted        boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Not readable by the public.
create table public.teacher_secrets (
  teacher_id     uuid primary key references public.teachers(id) on delete cascade,
  passcode_hash  text not null
);

create table public.questions (
  id          uuid primary key default gen_random_uuid(),
  night       int  check (night is null or night between 1 and 30),
  first_name  text check (first_name is null or char_length(first_name) between 1 and 40),
  body        text not null check (char_length(body) between 10 and 500),
  status      text not null default 'open' check (status in ('open', 'answered', 'hidden')),
  created_at  timestamptz not null default now()
);

create table public.answers (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references public.questions(id) on delete cascade,
  teacher_id   uuid not null references public.teachers(id),
  body         text not null check (char_length(body) between 2 and 2000),
  created_at   timestamptz not null default now()
);
create index answers_question_idx on public.answers(question_id);

-- ---------- Shared ----------
create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  target_type  text not null check (target_type in ('iftar_event', 'question', 'answer', 'ayah')),
  target_id    text not null check (char_length(target_id) <= 64),  -- a uuid, or an ayah key like '4:36'
  reason       text not null check (char_length(reason) between 1 and 500),
  created_at   timestamptz not null default now()
);

create table public.rate_limits (
  bucket        text not null,          -- e.g. 'ask:' || hashed IP
  window_start  timestamptz not null,
  hits          int not null default 0,
  primary key (bucket, window_start)
);

-- ---------- Row-level security ----------
alter table public.iftar_events        enable row level security;
alter table public.iftar_event_secrets enable row level security;
alter table public.iftar_signups       enable row level security;
alter table public.teachers            enable row level security;
alter table public.teacher_secrets     enable row level security;
alter table public.questions           enable row level security;
alter table public.answers             enable row level security;
alter table public.reports             enable row level security;
alter table public.rate_limits         enable row level security;

-- Public (anon) can only READ these. There are no insert/update/delete policies:
-- all writes happen in Route Handlers with the service role key, which bypasses RLS.
create policy "read events"  on public.iftar_events  for select to anon, authenticated using (true);
create policy "read signups" on public.iftar_signups for select to anon, authenticated using (true);
create policy "read vetted teachers" on public.teachers for select to anon, authenticated using (vetted);
create policy "read answered questions" on public.questions for select to anon, authenticated using (status = 'answered');
create policy "read answers of answered questions" on public.answers for select to anon, authenticated
  using (exists (select 1 from public.questions q where q.id = question_id and q.status = 'answered'));
-- iftar_event_secrets, teacher_secrets, reports, rate_limits: RLS on, no policies = no public access.

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.iftar_events, public.iftar_signups, public.questions, public.answers;
```

**Teacher dashboard and live data:** teachers are not Supabase users, so the dashboard fetches open questions from `GET /api/ask/teacher/questions` every 10 to 15 seconds (polling). Public users get live answers through Realtime.

**Seed data** (`supabase/migrations/0002_seed.sql`, written only after the alim provides text and consent): one teacher row and about 10 answered questions. The teacher's passcode hash is generated by a small script, never typed into SQL in plain text.

---

## 6. Protecting the Quran text (judges ask about this)

### 6.1 Rules
1. The Arabic text is **never typed by hand and never generated or edited by AI.** It is downloaded by `scripts/fetch-quran.mjs` from the official source.
2. The app **displays the text exactly as stored**: no string replacements, no trimming inside the text, no automatic "fixes". Only CSS styling.
3. Briefs store **only ayah keys** (like `"4:36"`), never their own copy of the Arabic. The text always comes from the checked Quran files, so a brief cannot contain altered text.
4. Translation, tafsir excerpts and our own notes are stored and shown **separately and labelled**.

> **Update (7 Dec, Quran Foundation Developer Terms):** website content must be refreshed from the API at least every 7 days, and Quran Foundation content or raw API data must NOT be stored in a repository or downloadable file (that counts as redistribution). So: Quran text is fetched on the server and cached for at most 7 days (`lib/quran/verses.ts`), and **no Quran JSON is committed to the repo**. The script below is kept only for local checks; its output folder must stay git-ignored.

### 6.2 `scripts/fetch-quran.mjs` (run by Claude Code, locally)
- Authenticates with the Quran Foundation API using `QF_CLIENT_ID` / `QF_CLIENT_SECRET` (prefer the official SDK `@quranjs/api`, which handles authentication; **VERIFY** the current flow in the Developer Console docs).
- Downloads for every juz: verse key, surah, ayah, Uthmani text, the chosen translations (English and Urdu, IDs recorded), and per-ayah recitation audio paths for one reciter (ID recorded).
- Writes `content/quran/juz-01.json` ... `juz-30.json` and `content/quran/meta.json`.

`content/quran/juz-NN.json` shape:
```json
{
  "juz": 5,
  "range": { "start": "4:24", "end": "4:147" },
  "verses": [
    {
      "key": "4:24",
      "surah": 4,
      "ayah": 24,
      "textUthmani": "...exact text from the source...",
      "translations": { "en": "...", "ur": "..." },
      "audioPath": "..."
    }
  ]
}
```

`content/quran/meta.json` shape:
```json
{
  "source": "Quran Foundation Content API",
  "fetchedAt": "2026-12-08T10:00:00Z",
  "script": "uthmani",
  "translations": { "en": { "id": 0, "name": "VERIFY" }, "ur": { "id": 0, "name": "VERIFY" } },
  "reciter": { "id": 0, "name": "VERIFY" },
  "counts": { "chapters": 114, "verses": 0 },
  "checksums": { "juz-01.json": "sha256..." }
}
```

### 6.3 `scripts/check-quran.mjs` (runs before every build)
Fails the build if any check fails:
1. 114 chapters present.
2. Each chapter's verse count equals the count reported by the API's chapters list (and the total matches the source; the Hafs mushaf total is commonly given as 6,236, **VERIFY** against the source).
3. No empty text, no duplicate verse keys, verses in order, every juz file continuous with the next.
4. The SHA-256 checksum of every content file equals the value in `meta.json` (catches accidental edits).
5. **Second-source comparison** with Tarteel QUL: compare the same script type; if encodings differ, compare the letter skeleton after removing diacritics. Any difference is **reported for a person to review, never changed automatically.**

`package.json` will get: `"check:quran": "node scripts/check-quran.mjs"` and `"prebuild": "npm run check:quran"`.

### 6.4 Briefs `content/briefs/night-NN.json`
```json
{
  "night": 5,
  "juz": 5,
  "status": "reviewed",
  "themes": ["...", "...", "..."],
  "keyAyat": [
    { "key": "4:36", "why": "Why this ayah matters, in one sentence." }
  ],
  "tafsirNotes": [
    { "key": "4:36", "text": "Short excerpt or summary", "kind": "excerpt", "source": "VERIFY tafsir name" }
  ],
  "listenFor": ["..."],
  "takeaway": "...",
  "familyQuestions": ["...", "...", "..."],
  "audio": { "en": "/audio/briefs/night-05-en.mp3", "ur": null, "transcript": "..." },
  "reviewedBy": "Name (with permission)",
  "reviewedAt": "2026-12-09"
}
```
- `kind` is `"excerpt"` (quoted from the source) or `"summary"` (written by the team from the source, labelled "Summary by our team based on [source]").
- Only `"status": "reviewed"` briefs are shown as briefs. Drafts fall back to automatic content.

### 6.5 Audio
- **Quranic Arabic: human recitation only** (paths from the API). **Never text-to-speech for Quran.**
- Brief narration: recorded files in `public/audio/briefs/`. If none, the browser's speech synthesis may read the **English** brief, labelled "Computer voice".

---

## 6.6 Quran Foundation Developer Terms: rules we must follow (read 7 Dec 2026, terms dated 2026-11-20)

Source: https://api-docs.quran.foundation/legal/developer-terms/

1. **Never modify the Quran text.** Presentation changes (themes, colours, playback speed) are fine.
2. **Cache or store Quran Foundation content for at most 1 week** (`lib/quran/verses.ts` expires within 7 days).
3. **No offline copies built from regular API responses.** Offline storage is only allowed through the Content Sync APIs (sync at least every 7 days). For the MVP: no service-worker or IndexedDB copies of Quran text, translations or tafsir.
4. **Audio** (verses.quran.com, audio.qurancdn.com, quranicaudio.com, etc.) is Quran Foundation content: stream it from their URLs, never rehost it, and **credit Quran Foundation and the reciter** wherever audio plays.
5. **Fonts and Mushaf images** from Quran Foundation may be cached or bundled, with an active Developer Console account and a visible credit to Quran Foundation. Never offer them separately.
6. **No redistribution:** no Quran data in the repository, no download/export of raw data, no API of our own that serves it.
7. **Snippets must keep their original context and meaning.** Every ayah chosen for a page is reviewed by the alim.
8. **Summaries derived from Quran Foundation content** (e.g. tafsir summaries in briefs) follow the same rules: cite the source, never alter the meaning.
9. **No AI training** on Quran Foundation content.
10. **Public Privacy Policy and Terms of Use pages are required** (`/privacy`, `/terms`), following the Quran Foundation Developer Privacy Policy Requirements: https://api-docs.quran.foundation/legal/developer-privacy
11. **Security:** TLS, least-privilege, secrets only on the server, rotate secrets if exposed, report any suspected breach to Quran Foundation within 24 hours. Access tokens and rate-limit values are confidential: never log or share them.
12. **Credit Quran Foundation** in a reasonably accessible place (footer, About page, under each ayah).

## 7. Night and pace logic (`lib/quran/pace.ts`)

- Settings: `taraweehStart` (local date of the first Taraweeh night), `pace` (`"juz-per-night"` or `"custom"`).
- **Night number:** `night = days between taraweehStart and today + 1`, where the day changes at **12:00 noon local time** (so at 1 AM after Taraweeh the app still shows the night just prayed).
- Outside nights 1 to 30, the app is in **preview mode** and shows a night picker (`/tonight?night=N`).
- `juz-per-night`: night N shows juz N (night 30 shows juz 30; if Ramadan has 29 nights, the last night is still selectable).
- **Override:** a per-night custom range `{ start: "4:24", end: "4:80" }` stored in localStorage replaces the default for that night only.

Unit tests (Node's built-in `node:test`, no extra packages): night calculation around noon, month boundaries, overrides, preview mode.

---

## 8. Device storage (`lib/storage.ts`)

Versioned keys, JSON values, wrapped in try/catch (storage can be full or blocked):

| Key | Value |
|---|---|
| `dio:v1:settings` | `{ theme, textSize, translationLang, pace, taraweehStart }` |
| `dio:v1:progress` | `{ nightsDone: number[] }` |
| `dio:v1:overrides` | `{ [night]: { start, end } }` |

Nothing personal is sent to a server from these.

---

## 9. Theme, fonts, layout
- Theme stored in settings and applied as `data-theme` on `<html>`. Avoid a flash of the wrong theme on load (see `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`).
- Text size applied as a CSS variable scale on `<html>`.
- Arabic blocks: `lang="ar" dir="rtl"`; Urdu blocks: `lang="ur" dir="rtl"`; page stays `lang="en"`.

---

## 10. Security checklist

| Area | Rule |
|---|---|
| Secrets | Only in `.env.local` / Replit Secrets / host settings. Never in code, never in chat, never committed (`.env*` is in `.gitignore`) |
| Server-only code | Files using secrets start with `import "server-only"` |
| Admin tokens | 32 random bytes (`crypto.randomBytes`), base64url; store **SHA-256(token + TOKEN_PEPPER)** in `iftar_event_secrets`; compare with `crypto.timingSafeEqual` |
| Teacher passcodes | Hash with `crypto.scrypt` and a random salt per teacher; store `salt:hash` in `teacher_secrets` |
| Teacher session | httpOnly, Secure, SameSite=Lax cookie with a signed random session id; 12-hour expiry |
| Brute force | Lock passcode login for 15 minutes after 5 failures (`rate_limits`) |
| Rate limits | Questions: 5 per 10 minutes per IP. Sign-ups: 20 per 10 minutes per IP. Events: 5 per hour per IP. IPs are stored only as SHA-256(IP + TOKEN_PEPPER) |
| Input | `zod` validation on the server; length limits as in the SQL; plain text only; React escapes output; never use `dangerouslySetInnerHTML` for user text |
| Privacy | First names only; no phone, no email, no exact address; no analytics that track individuals |
| Children | No accounts, no personal data collection |
| Headers | Basic security headers in `next.config.ts` (Claude Code) |

---

## 11. Environment variables (`.env.example`)

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server only

# Security
TOKEN_PEPPER=                     # long random string, server only

# Quran Foundation (only for scripts/fetch-quran.mjs, run locally)
QF_CLIENT_ID=
QF_CLIENT_SECRET=
```

`NEXT_PUBLIC_` values are baked in at build time: set them in the host **before** building.

Supabase key names: older projects show **anon** and **service_role** keys; newer projects may show **publishable** and **secret** keys (VERIFY on the Supabase dashboard). Use the anon/publishable key for `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the service_role/secret key for `SUPABASE_SERVICE_ROLE_KEY`.

---

## 12. Coding conventions
- TypeScript strict; no `any` without a comment explaining why.
- Components: PascalCase files in `components/`; one component per file.
- Comments explain **why**, not what.
- Every async action handles loading and error states.
- `npm run lint` and `npm run build` must pass before pushing.
- Commit messages: `type(scope): summary`, for example `feat(iftar): live sign-up list`, `fix(tonight): night count at noon`.

---

## 13. Deployment
- **Vercel:** import the GitHub repository, add the environment variables, deploy. Every push to `master` redeploys.
- **Replit Deployments (alternative):** build command `npm run build`, run command `npm run start` (Next.js must listen on the port Replit gives; **VERIFY** on Replit, e.g. `next start -H 0.0.0.0 -p $PORT`).
- Before submitting: open the live link on a phone and on a laptop, run flows F1 to F12 from `screens-and-flows.md`.
