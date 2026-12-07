# Screens and User Flows: Deen o Ibadat

Every screen of the app: what it is for, who builds it, what is on it, every state (loading, empty, error), and the exact words to show. Builders: follow this so the app feels like **one product**, not separate pieces.

Related: `product-plan.md` (why), `work-plan.md` (who), `technical-spec.md` (how).

---

## 0. Global design

### 0.1 Feeling
Calm, warm, respectful. Like a quiet masjid at night: deep night colours, warm gold light, plenty of space. **No** confetti, badges, streaks, points, leaderboards, countdown pressure or guilt wording.

### 0.2 Colours (design tokens in `app/globals.css`, owned by Claude Code)

| Token | Light theme | Dark theme | Use |
|---|---|---|---|
| `--bg` | `#FAF7F0` (paper) | `#0F1424` (night) | Page background |
| `--surface` | `#FFFFFF` | `#182036` | Cards |
| `--text` | `#1E2230` | `#EDEAE2` | Main text |
| `--muted` | `#5B6070` | `#A7ABB8` | Secondary text |
| `--accent` | `#B07D1E` (lamp gold) | `#E2B04A` | Buttons, highlights |
| `--accent-contrast` | `#FFFFFF` | `#0F1424` | Text on accent |
| `--border` | `#E6E1D6` | `#2A3350` | Card borders |
| `--success` | `#2F7D55` | `#5CC48E` | "Saved", "covered" |
| `--danger` | `#B3261E` | `#F2867E` | Errors only |

A third **sepia** theme (`--bg: #F4ECD8`, `--text: #3B3024`) helps readers who find dark mode hard (some users with astigmatism said so). All text must meet **WCAG AA contrast** (4.5:1 for body text). VERIFY each pair with a contrast checker before final polish.

### 0.3 Typography

| Use | Font | Notes |
|---|---|---|
| Interface (English) | Geist (already in the project) | 16 px minimum body size |
| Quran Arabic | A proper Uthmani Quran font | **VERIFY the licence.** Always `lang="ar" dir="rtl"`, larger size (about 1.6x body), generous line height |
| Urdu | Noto Nastaliq Urdu (open licence, VERIFY) | `lang="ur" dir="rtl"`, line height about 2 |

Users can change text size in Settings (Small, Normal, Large, Extra large).

### 0.4 Layout and navigation
- **Mobile first.** Design for a 360 px wide phone, then enlarge.
- **Bottom tab bar on phones** (top bar on desktop) with 4 tabs: **Home**, **Tonight**, **Iftar**, **Ask**.
- A small **Settings** icon (gear) in the top-right of every page; **About** is linked from Settings and the footer.
- Touch targets at least 44 x 44 px.
- Every page has one `h1`, a short subtitle, and content in cards.

### 0.5 Shared components (`components/ui/`, built by Claude Code, reused by everyone)

| Component | What it is |
|---|---|
| `Button` | Variants: primary (gold), secondary (outline), quiet (text). Sizes: normal, large. Shows a spinner when `loading` |
| `Card` | Rounded surface with padding and border |
| `PageHeader` | `h1` title + subtitle + optional back link |
| `Notice` | Calm info box. Variants: info, gentle-warning. Used for "not a fatwa" and "put your phone away" |
| `EmptyState` | Icon, one-line message, optional action button |
| `ErrorState` | "Something went wrong" + Try again button |
| `Spinner` / `Skeleton` | Loading states |
| `TextField`, `TextArea`, `Select` | Labelled inputs with character counters and error text |
| `TabBar` | The bottom navigation |

### 0.6 Words and tone
- Short, kind, plain English. Explain Arabic terms once in brackets, for example "Taraweeh (night prayer in Ramadan)".
- Never "You missed...", "You failed...", "Hurry...". Use "Welcome back", "Whenever you're ready".
- Religious content always shows its **source**.

### 0.7 Accessibility (every screen)
- All inputs have visible labels. Errors are written in text, not only colour.
- Everything works with a keyboard; visible focus ring.
- Images and icons have text alternatives; decorative ones are hidden from screen readers.
- Respect "reduce motion" settings.
- Audio always has a transcript.

---

## 1. Home `/` (Claude Code)

**Purpose:** In one glance: what tonight holds, and the three things you can do.

**Layout (top to bottom):**
1. Greeting: "Ramadan Mubarak" (or "Assalamu alaikum" outside Ramadan) and the night: "Night 5 of Ramadan" (or "Preview mode" in December, see 2.6).
2. **Tonight card** (largest): "Tonight: Juz 5" + "Listen to tonight's brief (3 min)" button + "Read" link.
3. **Iftar Table card:** "Share iftar with your community" + "Find or start an iftar" button.
4. **Ask a Teacher card:** "Have a question about tonight's recitation?" + "Ask a teacher" button.
5. Small line of principles: "Free. No ads. No account. Your data stays on your phone."

**States:** First visit with no pace set: the Tonight card says "Set up in 20 seconds" and opens onboarding.

---

## 2. Tonight `/tonight` (Claude Code)

### 2.1 Onboarding (first visit only, 3 short steps)
1. **"How much does your masjid recite each night?"**
   - 1 juz per night (most common)
   - I'll set it each night
   - (later) My masjid's schedule
2. **"Which translation would you like?"** English or Urdu (from the verified source).
3. **"When did Taraweeh start?"** Date picker (default: expected first night of Ramadan 2027), plus "Just show me a preview" for testing.

Saved on the device only. Can be changed in Settings.

### 2.2 Tonight main view

**Header:** "Night 5 · Juz 5" and the range "An-Nisa 4:24 to 4:147" (from the content data). Link: "Different at your masjid? Change tonight's range".

**Tabs or sections (in this order):**

1. **Brief** (default)
   - **Listen** button (big): plays the audio brief; shows duration; pause/resume; speed 1x / 1.25x.
   - **Themes tonight** (3 bullets, plain language).
   - **Key ayat** (5 to 7 cards). Each card: Arabic text (RTL, Quran font), translation (labelled with translator name), a short tafsir note (labelled "Tafsir: [source]"), reference "4:36", a play button for the recitation of that ayah, and a small "Report an error" link.
   - **Listen for** (names and stories to notice in the recitation, e.g. "Listen for the name Musa").
   - **One takeaway** (one sentence).
   - **Sources** (always visible at the bottom): "Text and translation: [source]. Tafsir: [source]. Reviewed by: [teacher name, with permission]."
2. **Family**: 3 questions for iftar or sehri; "Read aloud" button; a kid-friendly version if available.
3. **All ayat tonight**: the full list of ayat for tonight's range (Arabic + translation), loaded in pages.

**Notice at the top of the Brief (always):**
> "Read or listen before Taraweeh. Once the prayer starts, put your phone away and listen to the imam."

**Footer note:** "Study aid based on [source]. Not a replacement for tafsir or a fatwa."

**States:**
- Loading: skeleton cards.
- A night with no hand-written brief yet: show the automatic content (ayat + translation + tafsir excerpt) with a calm note "A short brief for this night is being prepared." Never show an empty page.
- Offline: show cached content and "You are offline. Showing what was saved."
- Audio failed: "Audio is not available right now. You can read the brief below."

### 2.3 Change tonight's range
A sheet with two pickers: "Starts at" and "Ends at" (surah and ayah), and "Reset to Juz 5". Applies to tonight only.

### 2.4 Catch-up (section on Tonight, P1)
- A **30-night map**: 30 small circles. Filled = "listened or read". No numbers, no "streak", no red marks.
- Tapping a past night opens its **2-minute catch-up**: 3 key ayat + the takeaway.
- Wording: "Welcome back. Here is what you missed, in 2 minutes."

### 2.5 Report an error (from any ayah)
A short form: what is wrong (text, translation, tafsir note, audio), optional comment. Saved for the team to check; we forward real issues to the content source. Message after sending: "Thank you. We will check this carefully."

### 2.6 Preview mode (needed for December and for judges)
Because Ramadan has not started, a small selector "Preview any night: [1-30]" is shown when the date is outside Ramadan. Judges must be able to see any night without setup.

---

## 3. Iftar Table (Replit Agent)

### 3.1 `/iftar` (start page)
- `PageHeader`: "Iftar Table" / "Share iftar so no one eats alone."
- Primary button: **Start an iftar**.
- Secondary: "Have a link? Open it" (paste field).
- Short explanation in 3 steps: Create, Share the link, See who brings what.

### 3.2 `/iftar/new` (create event)
Fields:
| Field | Rules |
|---|---|
| Title | Required, 3 to 80 characters. Placeholder "Friday iftar at Masjid Noor" |
| Date | Required, today or later |
| Time | Required (free text such as "Maghrib, about 6:05 PM") |
| Area | Required, 2 to 80 characters. Helper text: "General area only, e.g. 'Gulshan Block 5'. Share the exact address privately." |
| Expected people | Required, 1 to 500 |

On success, show a card with:
- **Public link** (copy button, share button): `/iftar/[id]`
- **Admin link** (copy button) with a warning: "Keep this private. Anyone with this link can edit or close the event."

### 3.3 `/iftar/[id]` (public event page)
- Title, date, time, area.
- **Progress:** "12 of 20 people covered" with a calm progress bar.
- **Needs by category** (cards): Mains, Rice or bread, Dates and drinks, Dessert, **Extra plates**. Each card shows who is bringing what (first names only) and a "+ I'll bring this" button.
- **Extra plates card** text: "Anyone can take a plate. No questions, no names needed." Button: "Reserve a plate".
- Sign-up sheet: first name (optional for extra plates), category, optional note (max 120 characters).
- Live: new sign-ups appear without reloading, with a gentle highlight.
- Footer: "Report this event" link.

**States:** Event closed: "This iftar is closed. JazakAllahu khair to everyone who helped." Not found: "We couldn't find this iftar. Check the link."

### 3.4 `/iftar/[id]/admin?token=...` (admin)
- Edit event details, close or reopen the event, remove a sign-up.
- Wrong or missing token: "This admin link is not valid."

---

## 4. Ask a Teacher (Replit Agent)

### 4.1 `/ask`
- `PageHeader`: "Ask a Teacher" / "Volunteer teachers answer questions about the Quran and Ramadan."
- `Notice` (always visible): "For learning only, not a fatwa. For rulings, please ask a qualified mufti."
- **Ask form:** question (required, 10 to 500 characters, counter), first name (optional), "About night" (optional 1-30). Button "Send question".
- After sending: "Your question was sent. Answers appear below when a teacher replies." No account, no email.
- **Answered questions** list, newest first. Each item: the question, the answer, teacher name + badge (Qari, Hafiz, Aalim), time, "Report" link.
- **Live session banner** (when a teacher is online): "A teacher is answering live now." (optional P1)

**States:** No answers yet: "No answers yet. Be the first to ask." (Seed data should prevent this in the demo.)

### 4.2 `/ask/teacher`
- Passcode login (one field). Wrong passcode: "That passcode is not right." Lock after 5 wrong tries for 15 minutes.
- After login: open questions (oldest first), answer box under each, "Hide" button (with reason) for inappropriate questions, list of my answers.
- Reminder at the top: "Please keep answers short and clear. Mention when scholars differ."

---

## 5. Settings `/settings` (Claude Code)
- Theme: Light, Dark, Sepia, Follow my device.
- Text size: Small, Normal, Large, Extra large.
- Translation language: English, Urdu.
- Pace and Taraweeh start date (re-run onboarding).
- "Clear my data on this device" (with confirmation).
- Links: About, Credits, Privacy.

---

## 6. About `/about` (Claude Code)
- What the app is and why (2 short paragraphs).
- **Our principles:** free, no ads, no account, data on your device, sources cited, not a fatwa, use before and after prayer.
- **How we protect the Quran text** (from `technical-spec.md` Section 6).
- **Credits:** data sources, tools (Claude Code, Replit Agent), the reviewing alim (with permission), team MindForge.
- **Privacy:** what is stored on the device, what is stored online (iftar sign-ups, questions), and that nothing is sold or used for ads.

---

## 7. Main user flows (for testing and the demo)

| # | Flow | Steps | Expected result |
|---|---|---|---|
| F1 | First visit to Tonight | Home → Set up → choose 1 juz/night, English, preview → Tonight | Tonight's brief shows within 2 seconds on a normal connection |
| F2 | Listen to the brief | Tonight → Listen | Audio plays; transcript visible; can pause |
| F3 | Check a key ayah | Tonight → key ayah card → play recitation | Human recitation plays for that ayah only |
| F4 | Change tonight's range | Tonight → Change → pick range → Save | Ayat list updates; other nights unchanged |
| F5 | Catch up | Tonight → 30-night map → past night | 2-minute catch-up opens; no guilt wording |
| F6 | Create an iftar | Iftar → Start → fill form → Create | Public and admin links shown |
| F7 | Join an iftar | Open public link on a second phone → I'll bring rice | First phone updates live |
| F8 | Reserve a plate | Public link → Reserve a plate | Count updates; no name required |
| F9 | Ask a question | Ask → type → Send | Confirmation shown; question appears for teachers |
| F10 | Teacher answers | /ask/teacher → passcode → answer | Answer appears live on /ask |
| F11 | Report an error | Any ayah → Report | Report saved; thank-you message |
| F12 | Settings | Settings → Dark + Large text | Whole app updates and remembers the choice |

---

## 8. Copy checklist (words to avoid)
Do not use: "streak", "points", "hasanat earned", "leaderboard", "you missed", "you failed", "hurry", "only X left!", "premium", "upgrade", "donate".
