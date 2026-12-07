# Deen o Ibadat: Work Plan and Division of Work

Team: **MindForge** | Lead: Hamza | Track: **Quran**
Deadline: **Sun 13 Dec 2026, 11:59 PM EST = Mon 14 Dec, 9:59 AM Karachi (PKT)**

> **Update, 7 Dec:** all work now happens locally with Claude Code in this folder. Replit Agent built the first Iftar Table and Ask a Teacher screens; they are merged. Section 0 below is the current plan. Sections 2 to 6, 8 and 10 describe the old Replit split and are kept only as history.

The full product plan (problem evidence, features, content rules, judging) is in `product-plan.md` in this folder (the lead's original copy: `E:\hackathon\buildathon\06-mvp-plan-deen-o-ibadat.md`).

---

## 0. Current plan (updated 7 Dec)

### 0.1 Services we use (every buildathon perk, each where it improves a feature)

| Service | What it does for us | Status |
|---|---|---|
| **Quran Foundation API** | Quran text, mushaf layouts, fonts, translations, tafsir, recitation audio | Live |
| **Upstash Redis** | Shared cache of API answers, so pages open fast on every server (kept 1 day; the QF limit is 7 days) | Live |
| **QAF API** | Search of 8,000+ classical Arabic books (tafsir, hadith, fiqh). Shows sources, with book and page, next to questions in Ask a Teacher and in Tonight's "go deeper". Text shown unaltered; never translated or summarised by AI. Server-only key; 2,500 searches a week, so answers are cached in Redis | Key needed (`QAF_API_KEY`) |
| **Tarteel QUL** | Downloadable Quran data: the 13-line IndoPak layout (needs a QUL sign-in to download; licence "not yet confirmed" on 7 Dec). Word meanings and recitation timings turned out to be in the Quran Foundation API, so they come from there | Waiting for the 13-line download |
| **Supabase** | Database and live updates for Iftar Table and Ask a Teacher | Project needed |
| **Vercel** | Public link (functions run in Washington, next to Redis) | At the end of phase 7 |
| **GitHub** | Code backup; pushed as we go (repo `deen-o-ibadat`) | Remote to connect |

### 0.2 Phases

| # | Phase | What "done" means | Status |
|---|---|---|---|
| 1 | Landing and app shell | Light premium landing, sidebar and tab bar, page transitions, full-width grid on every page | Done |
| 2 | Quran reader | 6 mushaf layouts, surah headings, ruled lines, last page remembered, Redis cache | Done |
| 3 | **Tonight** | Tonight's juz, key ayat with Urdu and English translation, recitation audio with reciter credit, short tafsir, QAF classical tafsir passages, Taraweeh start date | Done |
| 4 | Backend: Iftar Table and Ask a Teacher | Supabase tables and security rules, API routes, teacher passcode login, live updates; QAF sources attached by teachers and a public library search; answers only from human teachers | Code done; goes live when the Supabase keys are added (see below) |
| 5 | Reader extras with QUL | 13-line IndoPak, tap a word for its meaning, ayah highlight while listening | Tap a word (Urdu + English) and ayah/word highlight while listening: done (Quran Foundation data). 13-line IndoPak: waiting for the QUL file |
| 6 | Catch-up and family cards | Missed nights summary, family questions for after Taraweeh | |
| 7 | Trust pages and launch | `/privacy`, `/terms`, `/about` (QF requirement), `CREDITS.md`, deploy to Vercel, test with people (with consent) | |
| 8 | Polish, video, submit | Feature freeze Saturday evening, demo video (4 minutes or less), submission notes | |

### Phase 4: how to switch on the live database

The code works in two modes. Without Supabase keys it is a local demo (data stays in the browser). With the keys it is live for everyone.

1. Supabase dashboard → **SQL Editor** → New query → paste all of `supabase/migrations/0001_init.sql` → **Run**.
2. Supabase → **Project Settings → API**: copy the Project URL, the anon (publishable) key and the service_role (secret) key into `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). `TOKEN_PEPPER` is already filled with a random value. Never paste keys in chat.
3. Restart `npm run dev` (the `NEXT_PUBLIC_` values are read at start).
4. Add a teacher on your own computer: `node scripts/create-teacher.mjs "Display name" alim`. It prints a passcode once; give it to the teacher privately.

QAF (classical books) is already live: Tonight shows classical tafsir passages for the night's first ayah, Ask has a library search, and teachers can attach up to 3 passages to an answer. The server re-reads each attached passage from Qaf, so stored text is exactly what Qaf publishes.


### 0.3 Timeline (Karachi time)

| Day | Work |
|---|---|
| Mon 7 Dec | Phases 1 and 2 finished; start phase 3 |
| Tue 8 Dec | Phase 3 finished |
| Wed 9 Dec | Phase 4 (Supabase project and QAF key needed by today) |
| Thu 10 Dec | Phases 5 and 6 |
| Fri 11 Dec | Phase 7: trust pages, deploy, tests with people |
| Sat 12 Dec | Fixes and polish; **feature freeze in the evening** |
| Sun 13 Dec | Demo video, final push, **submit on Sunday evening PKT**. No code changes after |

### 0.4 Rules that do not change
- Quran text, hadith and tafsir always come from the source, unaltered and cited. AI never writes, translates or summarises them.
- Keys live only in `.env.local` (and later in Vercel settings). Never in chat, never in git.
- Caches of Quran Foundation content last at most 7 days.

**All project documents (in `docs/`):**
| File | What it covers |
|---|---|
| `README.md` | Index of the docs |
| `product-plan.md` | The why: problem evidence, features, rules, judging |
| `work-plan.md` | This file: who builds what, folders, branches, prompts, timeline |
| `screens-and-flows.md` | Every screen, its states and words; the main user flows |
| `technical-spec.md` | Stack, folders, routes, API contracts, database SQL, Quran text protection, security |
| `git-replit-guide.md` | Step-by-step for the lead: accounts, Replit, daily merge, deploy (Roman Urdu) |
| `testing-demo-submission.md` | Test cases, consent, demo video script, submission notes |

---

## 1. The golden rules

1. **One shared codebase.** There is one project. GitHub is the bridge between the local copy and Replit.
2. **Each builder owns folders.** Only edit files you own (Section 3). Shared files are changed only by Claude Code.
3. **Each builder works on its own branch** (Section 4). Merge into `master` once a day.
4. **Pull before you start, push when you stop.**
5. **Never touch the Quran text pipeline** (`lib/quran/`, `content/`, `scripts/`) from Replit. The Quran text must stay exactly as the official source gives it.
6. **No secrets in code.** Keys live in `.env.local` (local) and **Replit Secrets** (Replit). Never commit them.
7. **No payments, no donations, no AI-written Quran text, hadith or rulings.** (Event rules.)

---

## 2. Who builds what

| Module | Owner | Priority | Route |
|---|---|---|---|
| **Foundation**: layout, design tokens, navigation, shared UI components, shared types, Supabase client | Claude Code | P0, first | (all) |
| **Tonight**: Quran content pipeline, text checks, tonight's brief, audio | Claude Code | P0 | `/tonight` |
| **Iftar Table**: events, dish sign-ups, extra plates, live updates | **Replit Agent** | P0 | `/iftar` |
| **Ask a Teacher**: questions, answers, teacher passcode login, live updates, reports | **Replit Agent** | P1 | `/ask` |
| **Catch-up** and **Family cards** | Claude Code | P1 | `/tonight` (sections) |
| **About / Credits page** | Claude Code | P1 | `/about` |
| Integration, final merge, README, CREDITS.md, deployment checks | Claude Code + lead | P0 | (all) |
| Testing with real people, demo video, alim review, submission | **Lead (Hamza)** | P0 | (all) |

Why this split: the Quran text is the most sensitive part and what judges check ("handle the text with care"), so it stays in one place with automated checks. Iftar Table and Ask a Teacher are separate, database-driven features that do not touch Quran text, so they can be built in parallel on Replit.

---

## 3. Folder ownership

| Path | Owner | Notes |
|---|---|---|
| `app/layout.tsx`, `app/globals.css`, `app/page.tsx` | Claude Code | Shared shell and home page |
| `components/ui/**` | Claude Code | Shared buttons, cards, headers. **Replit reuses, does not edit** |
| `lib/types.ts`, `lib/supabase/**` | Claude Code | Shared types and the Supabase client |
| `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs` | Claude Code | Need a new package? Write it in Section 8 ("Requests") instead |
| `app/tonight/**`, `components/tonight/**` | Claude Code | |
| `lib/quran/**`, `content/**`, `scripts/**` | Claude Code | **Never edited on Replit** |
| `app/about/**` | Claude Code | |
| `app/iftar/**`, `components/iftar/**` | **Replit Agent** | |
| `app/ask/**`, `components/ask/**`, `app/api/ask/**` | **Replit Agent** | |
| `app/api/iftar/**` | **Replit Agent** | |
| `supabase/migrations/**` | **Replit Agent** | SQL for tables and row-level security |
| `.replit`, `replit.nix`, `replit.md` | **Replit Agent** | Replit's own config files |
| `docs/**` | Both (append only) | Add notes; don't delete the other's notes |

If you must change a file you don't own, **stop** and write a request in Section 8.

---

## 4. Branches

| Branch | Who | Purpose |
|---|---|---|
| `master` | Merged code only | Always runs. This is what gets deployed |
| `setup/project-foundation` | Claude Code | Foundation (Day 1) |
| `feature/tonight` | Claude Code | Tonight, Catch-up, Family |
| `feature/iftar-table` | Replit Agent | Iftar Table |
| `feature/ask-teacher` | Replit Agent | Ask a Teacher |

**Daily merge (around 9 PM Karachi):** each builder pushes its branch; the lead (with Claude Code's help) merges into `master`, runs `npm run build`, and fixes conflicts. Next morning everyone pulls `master` into their branch.

---

## 5. Getting the project onto Replit

**Recommended: through GitHub (two-way sync)**
1. Claude Code finishes the foundation and it is committed.
2. The lead creates a **private** GitHub repository and pushes this project to it.
3. On Replit: **Import from GitHub** and pick that repository.
4. In Replit: open the Git pane, create branch `feature/iftar-table`.
5. Add secrets in **Replit Secrets** (Section 7).

**Uploading a zip instead** (Claude Code prepared `E:\hackathon\buildathon\deen-o-ibadat-replit.zip`) works for a first look, but it makes a separate copy that cannot be merged back easily. Step-by-step: `git-replit-guide.md` Hissa 2. If you upload:
- Do **not** include `node_modules/` or `.next/` (Replit reinstalls them).
- Do include the hidden `.git/` folder, so the history comes along.
- Before Day 2 ends, connect the Replit project to the GitHub repository, or the two copies will drift apart.

**Running on Replit:** install with `npm install`, run with `npm run dev`. If the preview does not open, run the dev server on all interfaces: `npx next dev -H 0.0.0.0 -p 3000`. (VERIFY on Replit: port and preview settings can differ.)

---

## 6. Instructions for Replit Agent (copy these prompts)

### 6.0 Context prompt (send first, once)

```
You are working on "Deen o Ibadat", a Next.js 16 (App Router, TypeScript, Tailwind CSS v4) web app for a Ramadan hackathon. Another builder (Claude Code) works on the same project from a separate copy, and we merge through Git.

Before writing any code:
1. Read docs/work-plan.md fully and follow it. Also read docs/technical-spec.md (routes, API contracts, database SQL, security) and docs/screens-and-flows.md (screens, states and words) for your modules.
2. This Next.js version has breaking changes. Read the relevant guide in node_modules/next/dist/docs/ before writing code.

Hard rules:
- Only create or edit files in the folders Section 3 assigns to "Replit Agent": app/iftar/**, components/iftar/**, app/api/iftar/**, app/ask/**, components/ask/**, app/api/ask/**, supabase/migrations/**, and Replit's own config files.
- Do NOT edit app/layout.tsx, app/globals.css, app/page.tsx, components/ui/**, lib/**, content/**, scripts/**, package.json, package-lock.json, next.config.ts, tsconfig.json or eslint.config.mjs. If you need a change there, add a line under "Requests" in docs/work-plan.md and stop.
- Reuse the shared components in components/ui/ and the Supabase client in lib/supabase/. Match the existing design.
- Never put secrets in code. Read keys from environment variables (Replit Secrets).
- No payments, donations, ads, streaks, leaderboards or points of any kind.
- Never generate or display Quran verses, hadith or religious rulings. These modules do not show Quran text.
- Work on your own Git branch as named in Section 4. Commit small, clear steps.
- If components/ui/ or lib/supabase/ do not exist yet, the shared foundation has not arrived. Start with the database migration (supabase/migrations/0001_init.sql, exactly as in docs/technical-spec.md Section 5) and your API route handlers. Build the pages after the foundation is pulled in.
- All database writes go through your Route Handlers using the service role key on the server. The browser only reads (anon key) and subscribes to Realtime.
- Use our Supabase project through the environment variables. Do NOT create a Replit database, Replit Auth, Replit Object Storage or Replit AI Integrations, and do not publish or deploy the app. These cost credits and we do not need them.
- Keep each task small and finish it before starting the next. Do not refactor or "improve" code outside your task.
```

### 6.1 Iftar Table prompt (branch `feature/iftar-table`)

```
Build the Iftar Table module at /iftar, following docs/work-plan.md Section 9.1.

A community organiser creates an iftar event and shares a link; people sign up to bring food or claim "extra plates", and everyone sees what is still needed, live.

Requirements:
1. Create event (title, date, time, general area only - never a full street address, expected headcount). After creating, show two links: a public share link and a private admin link containing an unguessable admin token.
2. Public event page: show needs by category (mains, rice or bread, dates and drinks, dessert, extra plates) and progress such as "12 of 20 plates covered".
3. Sign-up: first name only (no phone, no email), pick a category, optional short note.
4. Extra plates: anyone can claim a plate with no reason and no label such as "poor" or "needy".
5. Live updates: when someone signs up in another browser, the page updates without reloading (Supabase Realtime).
6. Admin page (needs the admin token): edit or close the event, remove an entry.
7. A "Report" button on events that saves a report.
8. Database: write SQL migrations in supabase/migrations/ for the tables in Section 9.1, with row-level security so the public can read events and insert sign-ups, but only token holders can edit or delete. Validate all input on the server; limit text length; never render user input as HTML.
9. Mobile-first, accessible (labels, contrast, keyboard), works in light and dark themes using the shared design tokens.

When done, list what you built, how to test it, and anything you could not finish.
```

### 6.2 Ask a Teacher prompt (branch `feature/ask-teacher`)

```
Build the Ask a Teacher module at /ask, following docs/work-plan.md Section 9.2.

People ask questions about the Quran and Ramadan; volunteer, vetted teachers answer. Answers are public so everyone benefits.

Requirements:
1. Ask form: first name (optional), question text (max 500 characters), optional "night" number (1-30).
2. Public list of answered questions, newest first, with the teacher's name and type badge (Qari, Hafiz or Aalim).
3. Teacher view at /ask/teacher: login with a passcode. Verify the passcode on the server against a hash stored in the database (never store or compare plain passcodes in the browser). Teachers see open questions, write answers, and can hide inappropriate questions.
4. Live updates: new answers appear for users without reloading (Supabase Realtime).
5. A clear notice on every page: "For learning only, not a fatwa. For rulings, ask a qualified mufti."
6. No AI-generated answers anywhere.
7. A "Report" button on questions and answers.
8. Seed data: support adding a few sample questions with real answers from our teacher (the lead will provide the text), so judges never see an empty page.
9. Database: SQL migrations in supabase/migrations/ for the tables in Section 9.2 with row-level security: public can insert questions and read answered ones; only verified teachers (through a server route using the service role key) can answer or hide. Rate-limit question submissions.
10. Mobile-first, accessible, shared design tokens.

When done, list what you built, how to test it, and anything you could not finish.
```

---

## 7. Environment variables

| Name | Used by | Where it lives | Public? |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Iftar, Ask | `.env.local` and Replit Secrets | Safe in browser |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Iftar, Ask | `.env.local` and Replit Secrets | Safe in browser (protected by row-level security) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server routes only (teacher answers, admin edits) | `.env.local` and Replit Secrets | **Never** in browser code |
| `TOKEN_PEPPER` | Hashing admin tokens and IPs (server routes) | `.env.local` and Replit Secrets (same value) | **Never** in browser code |
| `QF_ENV`, `QF_CLIENT_ID`, `QF_CLIENT_SECRET` | Quran Foundation API (server) | `.env.local`, later Vercel | **Never** in browser code |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared cache (server) | `.env.local`, later Vercel | **Never** in browser code |
| `QAF_API_KEY` | Classical sources search (server) | `.env.local`, later Vercel | **Never** in browser code |

A `.env.example` file (no real values) will list these names. The real values are never pasted into chat or committed.

---

## 8. Requests (Replit Agent and Claude Code write here)

Format: `- [date] [who] request ... (status)`

- (none yet)

---

## 9. Module contracts

### 9.1 Iftar Table data

The full SQL (tables, checks, row-level security, Realtime) is in **`technical-spec.md` Section 5**. Use it exactly. Tables: `iftar_events`, `iftar_event_secrets` (admin token **hash**, not readable by the public), `iftar_signups`, plus shared `reports` and `rate_limits`. API routes: `technical-spec.md` Section 4.2.

> Correction (7 Dec): an earlier version of this section put `admin_token` inside the public events table. That would leak it, because row-level security cannot hide single columns. Secrets now live in separate private tables.

Done when: create event, sign up from a second browser, claim an extra plate, see live updates, admin can close the event, and no token or hash is visible in the browser (test I9).

### 9.2 Ask a Teacher data

Full SQL in **`technical-spec.md` Section 5**. Tables: `teachers` (public name and type only), `teacher_secrets` (passcode **hash**, private), `questions`, `answers`, plus shared `reports` and `rate_limits`. Teachers are not Supabase users: login is a passcode checked by a Route Handler, which sets an httpOnly session cookie. The teacher dashboard polls for open questions every 10 to 15 seconds; public users get answers live through Realtime.

Done when: a user asks, a teacher logs in with a passcode, answers, and the answer appears live for the user. The "not a fatwa" notice is visible. Tests A1 to A8 in `testing-demo-submission.md` pass.

### 9.3 Shared pieces (made by Claude Code in the foundation)
- Routes in the navigation: `/` (home), `/tonight`, `/iftar`, `/ask`, `/about`
- Design tokens (colours, fonts, spacing) in `app/globals.css`
- UI components in `components/ui/`: Button, Card, PageHeader, Notice, EmptyState
- Supabase browser and server clients in `lib/supabase/`
- Shared types in `lib/types.ts`

---

## 10. Day-by-day timeline (old Replit split; the current timeline is in Section 0.3)

| Day | Claude Code (local) | Replit Agent | Lead (Hamza) |
|---|---|---|---|
| **Mon 7 Dec** | Foundation: layout, design, nav, UI components, Supabase client, `.env.example`, README, CREDITS | (waits for foundation) | Create private GitHub repo, Supabase project, Quran Foundation Developer Console app. Message the alim. Import the project into Replit |
| **Tue 8 Dec** | Quran content pipeline and text checks | Iftar Table: database, create event, sign-up | Share secrets in Replit Secrets and `.env.local` |
| **Wed 9 Dec** | Tonight page: brief, audio, first flagship briefs | Iftar Table: live updates, extra plates, admin | Alim reviews the first briefs. First public post (Best Social Reach) |
| **Thu 10 Dec** | Catch-up and Family cards | Ask a Teacher: questions, teacher login, answers | Attend Amanah Sessions, 6:00 PM PKT |
| **Fri 11 Dec** | Merge both modules, fix conflicts, polish, About page | Ask a Teacher: live updates, reports, seed data | Alim writes answers to 10 sample questions |
| **Sat 12 Dec** | Bug fixes, accessibility, final deploy checks. **Feature freeze in the evening** | Bug fixes only | Test with real people (with consent, GiveFeedback). Alim live session for the video. Record the demo video (4 minutes or less) and upload to YouTube |
| **Sun 13 Dec** | Final checks only | Nothing new | **Submit on Sunday evening PKT** (well before the deadline). No code changes after |

Daily merge around **9 PM PKT**.

---

## 11. Definition of done (every module)

- Works on a phone-sized screen and on desktop
- No errors in `npm run build`
- No secrets in the code
- Labels on all inputs; usable with a keyboard; readable in light and dark themes
- Empty states and loading states are handled
- Tested in two browsers at once (for live features)
- What was built, and with which tool, is noted for `CREDITS.md`

---

## 12. Credits and disclosure (event rule)

`CREDITS.md` will list: Claude Code and Replit Agent (which modules each built), Next.js, Tailwind, Supabase, Quran Foundation APIs, Tarteel QUL, the open Hadith API by Fawaz Ahmed (Sahih al-Bukhari in Arabic, Urdu and English; Muhsin Khan English; the Urdu translator is not named by the source), fonts, audio sources, and the alim's review (with his permission).
