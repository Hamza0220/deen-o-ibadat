# Product Plan: Deen o Ibadat (Faith & Worship)

> Copied into the project on 7 Dec 2026 from the lead's notes so that every builder (including Replit Agent) can read it. Division of work: see `work-plan.md`. Screens: `screens-and-flows.md`. Technical details: `technical-spec.md`.

Team: **MindForge** | Track: **Quran** | Build window: **Mon 7 Dec to Sun 13 Dec 2026** | **Submissions close Sun 13 Dec, 11:59 PM EST** (about 9:59 AM Mon 14 Dec in Pakistan time)

> **Correction (7 Dec):** an earlier version of this plan used 14 Dec as the end date. The official site, FAQ and terms say **13 Dec**. See Section 0.

> Status: planning document. Items marked **VERIFY** are things I could not confirm and must be checked before relying on them.

---

## 0. Official requirements (read first)

Checked on 7 Dec 2026 against the live official pages: [How it works](https://build.launchgood.com/guide), [Tracks and judging](https://build.launchgood.com/tracks), [FAQ](https://build.launchgood.com/faq), [Terms](https://build.launchgood.com/terms).

### Web app or mobile app? A live WEB app.
- The app must be **live at a public link** that judges can open. A free host is fine. An app that only runs on your own computer cannot be judged.
- So we build a **mobile-friendly web app (PWA)**. A native mobile app is not needed (and app-store review would take too long anyway).

### Dates
- Kickoff Mon 7 Dec (live, online). Submissions close **Sun 13 Dec, 11:59 PM EST**. Winners are announced the following week.
- **Confirmed by the builder portal home page:** submission is due **Mon 14 Dec 2026, 04:59 UTC**, which is **11:59 PM EST on Sun 13 Dec** (9:59 AM Mon 14 Dec in Karachi). Older pages that said 11 Dec or "14 Dec" are out of date.
- The portal says **build week starts at kickoff**. Do not start the app itself before kickoff (planning, research, API access requests and teacher outreach are fine).

### What to submit
- Live app link
- A way for judges to sign in: no sign-in needed, or a test account (email and password) with sample data
- Demo video of **4 minutes or less**, as a **YouTube** link (the portal submission form asks for a YouTube demo)
- A short note, and the tools, AI, services and datasets you used
- Optional: social reach links and numbers (Best Social Reach bonus)

### How judges score
Each judge scores five questions from 1 to 5 with a reason. **No points for code, polish or English.**
1. **Useful:** does a real person need this?
2. **Works:** did we see it work?
3. **Clear:** does the demo explain it?
4. **Creative:** is it a fresh take?
5. **Quran track question:** does it bring people back to the Quran, and handle the text with care?

Quran track "what stands out": keeps people coming back after the first week, treats the text with care, and tells the judges **how you guard against mistakes in the text** (now or in a later version).

Bonus awards: **Best Design** (each judge gives one heart) and **Best Social Reach** (share the app publicly during the week and report links and numbers).

### Other official points
- New project started at kickoff. Top finalists are checked, so keep the git history.
- Code and app stay frozen after the deadline until winners are announced.
- The Quran track is in partnership with Quran Foundation. Their **Developer Console** (https://quran.com/developers) lets you create an app yourself and get testing credentials; there is also a Next.js starter and a JavaScript SDK (`@quranjs/api`). Their terms ask you to **display Quran content unaltered** and follow attribution and source-rights rules.
- Quran Foundation holds a session called **Amanah Sessions** on **Thu 10 Dec, 1:00 PM GMT (6:00 PM in Karachi)**, about the responsibility of building for the Quran. Worth attending, because judges score "care with the text".
- Official advice: keep the app small, one real person with one real need, get one flow working, then make it better.

### What this changes in our plan
1. **Web app (PWA)**, deployed publicly (for example Vercel).
2. **7 days, not 8** (see Section 11).
3. **Scope:** "Works" and "Clear" are scored, so one flawless flow (Tonight) beats many half-working modules. Judges may test at any hour, so a live teacher session cannot be required; build Ask a Teacher as an async queue with seeded sample answers and show the live session in the video.
4. The core flow needs **no login**. If a teacher or admin login exists, give judges a test account.
5. Add a clear "how we guard the text" section (Section 8.3a).
6. Share publicly mid-week for Best Social Reach.

---

## 1. One-line pitch

A free, ad-free Ramadan and Quran platform that helps people understand each night's Taraweeh recitation with an audio brief, ask volunteer teachers questions live, stay consistent without guilt, and share iftar through a community table.

**Tagline:** "Ramadan ki har raat, ek hi jagah." / "Your Ramadan, all in one place."

**Form text (already decided):**
```
Deen o Ibadat (Faith & Worship): a free, ad-free Ramadan and Quran platform that helps people understand Taraweeh with a nightly audio brief, ask volunteer teachers live, stay consistent without guilt, and share iftar through a community table.
```

---

## 2. The problem (evidence from real users)

Source: about 25 Reddit threads read in December 2026. This is **not a survey**. Reddit skews English-speaking and Western, and Urdu / Pakistani users are under-represented. Some threads were locked or deleted.

| # | Problem | Evidence |
|---|---|---|
| 1 | **Taraweeh is not understood** (strongest, repeats every year) | "I'm just pretending to pray" ([thread](https://www.reddit.com/r/islam/comments/3aot1l/how_can_i_concentrate_during_taraweeh_if_i_dont/)); "a form of pain to stand 1h30 without something to focus on" ([thread](https://www.reddit.com/r/islam/comments/1j8mfiu/using_a_translation_during_taraweeh/)); a comment advises "Figure out what the Imam is reading that night and read the translation beforehand" |
| 2 | **Consistency, overwhelm and guilt** | Falling behind makes restarting harder ([thread](https://reddit.com/r/islam/comments/1rxx0d8/why_is_it_so_hard_to_stay_consistent_with_the)); "all or nothing" mentality ([thread](https://www.reddit.com/r/MuslimLounge/comments/1jaj3zh/need_advice_this_ramadan/)); one user recalculated the khatam plan by hand after every missed day |
| 3 | **Tiredness and no time in Ramadan** | 1h15 commute plus sehri leaves no energy for Taraweeh ([thread](https://www.reddit.com/r/Muslim/comments/1r9p0l9/i_struggle_with_being_regular_in_taraweeh_every/)); "too tired to focus on reading, listening helped" ([thread](https://www.reddit.com/r/progressive_islam/comments/1blnu4z/im_a_dad_ramadan_is_hard/)); request for a translation **audiobook** to hear while travelling ([thread](https://www.reddit.com/r/UAETeenagers/comments/1szum32/seeking_feedback_what_would_make_you_switch_to_a/)) |
| 4 | **Hifz forgetting, revision overwhelm, need for a teacher** | [Forgot hifz](https://www.reddit.com/r/Hifdh/comments/1sixoks/forgot_hifz/), [revision feels overwhelming](https://www.reddit.com/r/Hifdh/comments/1khfizj/revision_feels_so_overwhelming/); many advise "get a teacher for accountability" |
| 5 | **Distrust: ads, paywalls, lost progress** | Heavy ads incl. inappropriate ads; subscription felt like a "guilt trap" ([thread](https://www.reddit.com/r/islam/comments/17vbxp5/is_this_app_guilt_trapping_me/)); progress/translation lost after updates ([thread](https://reddit.com/r/islam/comments/1j368w6/best_apps_to_track_quran_reading_progress)); translation and tafsir mixed without labels |
| 6 | **Gamification discomfort** | Hasanat counter, leaderboard, timer felt "cheap" or anxiety-inducing to some ([thread](https://www.reddit.com/r/Hijabis/comments/1j81c2y/unpopular_opinion/)). Others like it, so keep it optional or absent |
| 7 | **Small issues** | Dark mode hurts astigmatism, no multi-device sync, wish for literal translation, kids see Quran as a task (audio by other kids helped, [thread](https://www.reddit.com/r/MuslimParenting/comments/1t706d7/getting_kids_to_finish_the_quran/)) |

Note: some comments in these threads made claims about specific apps' ownership and data practices. These were **not verified** and are not used in our pitch.

---

## 3. What already exists (and how we differ)

Findings from app-store and web searches (mostly Apple App Store listings, not independently verified):

| Area | Existing apps | Gap we target |
|---|---|---|
| Follow the imam live | [Zikrist](https://apps.apple.com/app/id6819815358) (listens and shows the ayah) | No "understand tonight **before** you pray" |
| Taraweeh at home / scroll | [Al Quran Taraweeh Ramadan 2026](https://apps.apple.com/us/app/-/id6757691464) (home Taraweeh rakat count), [Quran Autoscroll](https://apps.apple.com/us/app/-/id6737747329) | No meaning preview, no audio brief |
| Hifz revision | 9+ apps (Sadr, HeifzLoop, Itqan Ayah, Haafidh, Retain Quran, Tarteel) | Crowded, so revision is **P2** here |
| Khatam / reading plans | Quran.com plans, [Quranic Reminders](https://apps.apple.com/us/app/id6753224515) (community khatmas) | We add guilt-free auto catch-up and tie it to Taraweeh |
| Reflection journals | Tadabbur, QuranReflect, QuranNotes, Tafakkur | Crowded, so we keep only a one-line takeaway |
| Deaf users | Tebyan (Arabic), Malaysian and Indonesian apps | Out of scope |
| Many all-in-one Ramadan apps | Sadiq, Ramadani, Muslim & Quran Ramadan 2026 | Naming and positioning must be distinct |

**Our differentiators:**
1. Meaning **before** the prayer, per night, with audio (nobody found doing this).
2. Live access to volunteer teachers.
3. Iftar community table with dignified "extra plates".
4. Guilt-free, ad-free, account-free, data stays on device.

I did **not** research Ramadan-specific iftar potluck apps. **VERIFY** by searching "iftar potluck" on both app stores.

---

## 4. Design principles (from the evidence)

1. **Never used during prayer.** Reading translations during Taraweeh is a disputed matter among scholars (some call it makruh). The app is used **before and after** only. Show a short note: "Put your phone away once the prayer starts."
2. **No guilt.** No streaks, leaderboards, hasanat counters, or "you missed X" messages. Missed night means "2-minute catch-up".
3. **Free and ad-free.** No payments. No accounts for the core flow.
4. **Local-first data.** Personal progress stored on the device (localStorage / IndexedDB).
5. **Audio-first option.** Everything important can be listened to (tired users, commuters, kitchen).
6. **Source transparency.** Every brief shows its source. Translation and tafsir are clearly labelled and never blended.
7. **Respect for scholarly difference.** Where the topic is disputed, show "scholars differ" and point to a qualified teacher. No fatwas from the app.
8. **Accessible.** Light, dark and sepia themes; adjustable font size; good contrast.

---

## 5. BuildGood rules compliance (must pass)

| Rule | How we comply |
|---|---|
| Start a new project at kickoff | Create the repo on 7 Dec, make the first commit with a timestamp, keep full git history |
| Declare reused code, AI tools, services, data | Keep `CREDITS.md`: libraries, APIs, data sources, AI tools used and for what |
| Quran/hadith from reliable sources, cited | Use verified sources only; show citation on every brief |
| No made-up sayings, no AI answers as religious rulings | No AI-generated ayat, hadith or fatwas. AI is allowed only to help format drafts from supplied source text, with human review (see Section 8) and disclosure |
| No donations or payments | None. Iftar Table handles **food only**. Teachers are volunteers |
| No fake campaigns / misleading about money | Not applicable; no money flows |
| Ask before testing with real people / collecting data | Get consent from testers and volunteer teachers; collect first names only |
| Extra care with children's data | No child accounts; no data collection from under-18s; no private 1-to-1 video with minors |
| No hidden instructions aimed at the screening AI | Never put prompts in the app, README or submission aimed at AI |
| No code changes after the submission deadline | Freeze the repo at submission; tag the release |
| Don't interfere with others / fake reach | Not applicable |
| Give credit | `CREDITS.md` and an About screen |

**Resolved:** deadline (Sun 13 Dec, 11:59 PM EST = Mon 14 Dec 04:59 UTC, confirmed on the portal home page) and judging criteria are in Section 0.

---

## 6. Product scope

### Priority levels
- **P0**: must exist for a convincing demo
- **P1**: should exist; strengthens the story
- **P2**: roadmap slide only if time runs out

| Module | Priority | Summary |
|---|---|---|
| **Tonight** (Taraweeh brief) | P0 | Pace setting, tonight's range, brief (text and audio), family questions |
| **Iftar Table** | P0 | Community potluck: events, dish sign-ups, extra plates |
| **Ask a Teacher** | P1 | Question queue plus nightly live session |
| **Catch-up plan** | P1 | Missed a night? 2-minute catch-up, 30-night map |
| **Family cards** | P1 | Part of Tonight: 3 discussion questions, kid-friendly audio |
| **Samjho** (word by word) | P2 | Word meanings from the API for tonight's key ayat |
| **Revision** (hifz) | P2 | Simple spaced-repetition cards; crowded space, keep minimal |
| **Reflect** | P2 | One-line takeaway per night, stored locally |

**Cut line:** judges score "Works" and "Clear", and the organisers advise keeping the app small. If time is short, drop P2 completely, then reduce Ask a Teacher to an async question queue (no live chat), then Catch-up. **Tonight is the one flow that must be flawless**; Iftar Table comes next.

---

## 7. Feature specifications

### 7.1 Tonight (P0)

**User story:** "As a non-Arabic speaker, I want to know what will be recited tonight so I can understand it when I stand in prayer."

**Flow:**
1. First launch: choose **pace**:
   - 1 juz per night
   - Custom (user types start and end for tonight)
   - "My mosque's schedule" (admin-entered, later)
2. Home screen shows **"Tonight: Juz X"** (or the custom range) with the Hijri night number.
3. Tap **Brief** to see:
   - 3 themes in plain language
   - 5 to 7 key ayat: Arabic, translation, short tafsir excerpt (each labelled and sourced)
   - Stories and names to listen for (prophets, events)
   - One takeaway
   - Source line: "Source: [tafsir name], [translator]"
4. **Listen** button plays the audio brief (Section 8.4).
5. **Family** tab shows 3 discussion questions for iftar or sehri.
6. A note: "Put your phone away once prayer starts."
7. Adjust tonight's range with a simple slider if the mosque differs.

**Acceptance criteria:**
- Works for all 30 nights with at least ayat plus translation plus a tafsir excerpt pulled from verified data.
- At least **5 flagship nights** have a fully written, reviewed brief.
- Works offline after first load.
- No account needed.

### 7.2 Iftar Table (P0)

**User story:** "As a community organiser, I want to see who brings what so there is enough food and no one eats alone."

**Flow:**
1. Organiser creates an event: title, date, time, general area (not a full address), expected headcount. Gets a share link plus an admin link.
2. Page shows needs by category: mains, rice or bread, dates and drinks, dessert, **extra plates**.
3. A visitor adds their first name and picks what they will bring (or number of extra plates).
4. **Extra plates:** a counter anyone can claim, with **no labels** like "poor" or "needy". Claiming does not require a reason.
5. The page shows a live status: "12 of 20 plates covered".
6. Admin can close or edit the event.

**Privacy and safety:**
- First name only; no phone or email on the public page.
- Do not show the exact address publicly; the organiser shares it privately or shows it only to confirmed attendees.
- Report button on events.

**Acceptance criteria:** create event, sign up, claim extra plate, live updates between two browsers.

### 7.3 Ask a Teacher (P1)

**User story:** "I want to ask a real teacher a question about tonight's recitation and get a clear answer."

**Model (realistic):**
- **Nightly live session:** a fixed 20-minute slot (for example after Taraweeh), staffed by volunteer teachers.
- **Question queue** outside the session; teachers answer when available; answers are visible to everyone (saves teachers' time).
- Teachers have a **vetted badge** and a type: Qari / Hafiz / Aalim. Only people you or a mosque have personally vetted.

**Boundaries:**
- Label: "For learning only, not a fatwa. For rulings, ask a qualified mufti."
- No payment, no fees.
- No AI answers presented as scholarly answers.
- Report button and basic moderation; block abusive messages.
- No private 1-to-1 video with under-18s.

**MVP tech:** text chat with realtime updates. Voice or video later (Jitsi or LiveKit).

**Acceptance criteria:** a user submits a question; a teacher (logged in by passcode) answers; the answer appears live on the user's screen.

**Biggest risk:** teacher supply (see Section 14). Start outreach on Day 1.

**Judging risk:** judges may open the app when no teacher is online. Seed a few real sample questions with answers so the screen is never empty, and show the live session in the demo video.

### 7.4 Catch-up plan (P1)

- A 30-night map showing which nights are done.
- Missed a night: a "2-minute catch-up" card with 3 key ayat and the takeaway.
- No guilt wording, no counters. Progress is stored locally.

### 7.5 Family cards (P1)

- 3 questions per night, for example "What do you think this story teaches?"
- Kid-friendly audio option (use real recordings or the API's audio, **not** synthesized Quran).

### 7.6 P2 modules (only if time allows)
- **Samjho:** word-by-word from the Quran API for the key ayat.
- **Revision:** a minimal card-based review using a standard spaced-repetition algorithm.
- **Reflect:** a one-line takeaway saved locally.

---

## 8. Content plan (the hardest part)

### 8.1 Sources
- **Quran text, translation, tafsir, word-by-word, audio URLs:** Quran Foundation Content API v4 (docs: https://api-docs.quran.foundation/). Access is **self-serve**: create an app in the Developer Console (https://quran.com/developers) to get testing credentials, and keep the client secret server-side. Do this on **Day 1 right after kickoff**. **VERIFY** the content and usage requirements (attribution, source rights, and what needs production permission).
- **Second source and fallback:** Tarteel's **Quranic Universal Library (QUL)**, offered free on the portal Perks page (script, translations, tafsir, recitations, word-by-word). Use it for the second-source text comparison in Section 8.3a and as a fallback if the API is down. **VERIFY** the licence of each resource you download.
- Other portal perks: **Qaf API** (classical Arabic books: tafsir, hadith, fiqh) is optional, for teachers or deeper study later. **PayGood API** is **not used**, because the rules forbid payments or donations during the event. **LaunchGood API** is for the Social Good track and is not needed.
- **Tafsir:** pick one or two established tafsirs available through the API (for example an abridged Ibn Kathir, if available). **VERIFY** licences.
- **Fonts:** use a proper Uthmani Quran font. **VERIFY** licence.

### 8.2 Content pipeline
1. A build-time script fetches ayat, translation and tafsir by juz and writes static JSON into the repo (so the app doesn't depend on the API at runtime and no keys reach the browser).
2. For every night, the app can always show: ayat list plus translation plus tafsir excerpt (automatic, verified).
3. For **5 flagship nights**, write a human-reviewed brief (themes, key ayat, takeaway, family questions).

### 8.3 How the flagship briefs are written (honest process)
- Draft from the **supplied tafsir text only** (summarise, do not invent).
- AI may be used to **format and summarise** the supplied text. This must be **declared in CREDITS.md**.
- Every brief is **reviewed by you and, if possible, a volunteer teacher** before it ships.
- Each brief shows its source. Anything that is not clearly supported is removed.
- Never generate ayat, hadith, or rulings with AI.
- Label briefs: "Study aid based on [source]. Not a replacement for tafsir or a fatwa."

### 8.3a How we guard against mistakes in the Quran text (judges ask this)
- The Arabic text is **never typed by hand and never written or edited by AI**. A script fetches it from the official source and stores it as static JSON.
- **Automated checks** in the build script: surah and ayah counts match the source; no empty or duplicated ayat; a stored checksum so any accidental change is caught.
- **Second-source comparison:** compare the text against a second dataset and review any differences.
- Translation, tafsir and our own study notes are **labelled separately** and never mixed.
- Every ayah shows its reference (surah:ayah) and source, plus a **"Report an error"** button.
- Flagship briefs are reviewed by a person (and a teacher if possible) before they ship.
- Honest statement for the submission: "Text is imported, not retyped. We check it automatically and welcome corrections."

### 8.4 Audio
- **Arabic Quran:** use **human recitation audio only** (URLs from the API). **Never use text-to-speech for Quranic Arabic.**
- **Translation / brief narration:** for MVP, the browser's built-in speech synthesis (Web Speech API) can read the English or Urdu brief. Quality varies by device. Better: record yourself or a volunteer for the flagship nights.
- Provide a transcript for every audio.

---

## 9. Technical architecture

| Layer | Choice | Reason |
|---|---|---|
| App | **Next.js (App Router) + TypeScript + Tailwind** | You already know Next.js |
| PWA | Service worker plus manifest | Offline, installable, no app store needed |
| Local data | localStorage / IndexedDB | Pace, progress, settings stay on the device |
| Backend | **Supabase** (Postgres + Realtime) | For Iftar Table and Ask a Teacher only |
| Hosting | **Vercel** (free tier) | Fast deploy |
| Content | Static JSON generated at build time | No runtime key exposure |
| Audio | API audio URLs plus Web Speech API for brief narration | See Section 8.4 |

### Data model (Supabase)
```
events        (id, title, date, time, area, headcount, admin_token, created_at)
dishes        (id, event_id, first_name, category, note, created_at)   -- category: main | rice_bread | dates_drinks | dessert | extra_plate
questions     (id, night, text, first_name, status, created_at)         -- status: open | answered | hidden
answers       (id, question_id, teacher_id, text, created_at)
teachers      (id, name, type, vetted, passcode_hash)                   -- type: qari | hafiz | alim
reports       (id, target_type, target_id, reason, created_at)
```

### Security basics
- Admin and teacher access through unguessable tokens or passcodes (no passwords stored in plain text).
- Row-level security: public can read events and answered questions, insert dishes and questions; only token holders can edit.
- Rate-limit submissions; sanitise all user text; no HTML in user input.
- No secrets in the client bundle. Keep API credentials server-side or in the build script.

### Folder sketch
```
/app                 pages: /, /tonight, /iftar, /ask, /about
/components          UI
/content             generated JSON (nights, briefs)
/scripts             fetch-content.ts (build-time)
/lib                 pace.ts, storage.ts, supabase.ts
CREDITS.md
README.md
```

---

## 10. Pace logic (which part is recited tonight)

- Default: **1 juz per night**, night N maps to juz N (adjust for 29 or 30 nights).
- Custom: user enters the start (surah:ayah) and end for tonight.
- Many mosques differ, so a visible **"Change tonight's range"** control is always available.
- Future: a mosque admin publishes the schedule, which the community can follow.

**Open question:** the app cannot know what the imam recites tonight. That is why the user sets the pace once and can adjust any night.

---

## 11. Day-by-day schedule (7 to 13 Dec)

Parallel track every day: **teacher outreach** and **content review**. Everything is done by Sat 12 Dec; Sunday is only for submitting and buffer.

| Day | Date | Goals | Output |
|---|---|---|---|
| 1 | Mon 7 Dec | **Kickoff (the portal says build week starts at kickoff, so do not start the app before it).** Create the repo and make the first commit (proof of a new project). Set up Next.js, Tailwind, PWA, and deploy an empty app to a public URL. Create the Quran Foundation Developer Console app and get test credentials. Decide sources and licences. Start outreach to 3 to 5 volunteer teachers | Repo and public URL live, API access requested, teachers contacted |
| 2 | Tue 8 Dec | Content pipeline: fetch ayat, translation and tafsir for all 30 juz into JSON, with the text checks (Section 8.3a). Pace setting. Tonight screen with ayat list and human recitation audio | Tonight works for all 30 nights (automatic content) |
| 3 | Wed 9 Dec | Write and review the flagship briefs. Brief UI, audio brief, family questions, offline mode. **Share a first public post** (Best Social Reach) | 3 to 5 flagship nights ready |
| 4 | Thu 10 Dec | Iftar Table: Supabase setup, create event, sign-ups, extra plates, live updates | Iftar Table works end to end |
| 5 | Fri 11 Dec | Ask a Teacher as an async queue (seeded sample answers, teacher login by passcode, optional live chat). Catch-up map | Q&A works; app feels like one product |
| 6 | Sat 12 Dec | Polish, accessibility, themes. **Test with real people (with consent).** Fix bugs. README, CREDITS.md, AI and tools disclosure. Record the demo video (4 minutes or less). Add the judges' test account if any login exists. **Feature freeze** | Submission-ready build |
| 7 | Sun 13 Dec | Final checks, **submit early** (deadline 11:59 PM EST, which is about 9:59 AM Mon 14 Dec in Pakistan). Tag the release. No code changes after submission | Submitted |

Plan to submit well before the deadline: the portal may be busy, and the time difference is easy to get wrong.

---

## 12. Demo script (about 3 minutes; official limit is 4 minutes)

1. **Problem (20 s):** "Millions stand through Taraweeh without understanding a word. Real users say it feels like pretending to pray."
2. **Tonight (60 s):** open the app, show tonight's juz, play the 2-minute audio brief, show key ayat with sources, show the family questions. Mention: "Used before and after prayer, never during."
3. **Iftar Table (45 s):** create an event, add a dish from a second device, claim an extra plate, show it update live.
4. **Ask a Teacher (45 s):** ask a question, a volunteer teacher answers live.
5. **Principles (15 s):** free, ad-free, no accounts, data stays on your device, all sources cited.
6. **Close (15 s):** "Ramadan, all in one place."

---

## 13. Submission checklist

- [ ] New project started at kickoff (git history proves it)
- [ ] `CREDITS.md`: libraries, APIs, data, fonts, AI tools and how they were used
- [ ] All Quran and tafsir content cited; nothing AI-invented
- [ ] No payments, no donations
- [ ] Test users gave consent; no data collected from minors
- [ ] No hidden prompts aimed at the screening AI
- [ ] Demo video recorded
- [ ] README with setup steps and the problem and solution
- [ ] App is **live at a public link** (web app)
- [ ] Judges can get in: no login needed, or a test account (email and password) with sample data in the submission
- [ ] Demo video is **4 minutes or less** and uploaded to **YouTube**
- [ ] Short note plus the list of tools, AI, services and datasets used
- [ ] Social reach links and numbers added (optional bonus)
- [ ] Text-safeguards statement included (Section 8.3a)
- [ ] Submitted before **Sun 13 Dec, 11:59 PM EST**
- [ ] No changes after submission until winners are announced

---

## 14. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Not enough volunteer teachers** | Ask a Teacher feels empty | **Confirmed 7 Dec: one alim (family member) has been identified; get his consent and agree his time.** Recruit 1 to 2 more if possible; scheduled sessions instead of 24/7; seeded answers; fall back to a question queue |
| API credentials delayed | Content blocked | Apply Day 1; bundle open data as fallback |
| Content licences unclear | Cannot ship data | Check licences on Day 1; prefer clearly licensed sources |
| Writing 30 briefs takes too long | Missed scope | Automatic content for all nights; hand-written briefs for 5 flagship nights only |
| Accuracy or sensitivity of religious content | Reputation and rule violation | Cite everything; human review; teacher review; "not a fatwa" labels; no AI-invented content |
| TTS mispronounces or sounds poor | Weak audio | Use human audio for Quran; record the flagship briefs; provide transcripts |
| Too much scope for one builder | Unfinished demo | P0/P1/P2 with a firm cut line |
| Privacy mistakes | Rule breach | First name only; no minors' data; no public addresses |
| Name clash with existing apps | Confusion | Keep "Deen o Ibadat (Faith & Worship)" visible; check store availability (**VERIFY**) |
| Unknown judging criteria | Mis-aimed demo | Ask mentors on Discord on Day 1 |

---

## 15. Open items to VERIFY

1. (Resolved) Deadline and judging criteria are in Section 0. Top 10 projects go to the finals
2. Quran Foundation content and usage requirements (attribution, unaltered display, production permissions)
3. Licences: Quran text dataset, translation, tafsir, fonts, audio
4. Whether Ramadan-specific iftar potluck apps already exist
5. App-store and domain availability of the name
6. Volunteer teachers: who, when, and consent
7. Whether the hackathon allows the teacher live-session test with real users (ask organisers)

---

## 16. Reference links

- Research threads: see Section 2 links
- Existing apps: [Zikrist](https://apps.apple.com/app/id6819815358), [Quran Autoscroll](https://apps.apple.com/us/app/-/id6737747329), [Al Quran Taraweeh Ramadan 2026](https://apps.apple.com/us/app/-/id6757691464), [Quranic Reminders](https://apps.apple.com/us/app/id6753224515), [HeifzLoop](https://apps.apple.com/app/id6764522907), [Sadr](https://play.google.com/store/apps/details?id=app.sadr)
- API docs: https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/verses-by-verse-key/
- Quran.com reading plans: https://quran.com/beyond-ramadan
- Event rules: see `02-build-responsibly-and-fair-play.md` in this folder
