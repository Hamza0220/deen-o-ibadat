# Testing, Demo Video and Submission

Deadline: **Sun 13 Dec 2026, 11:59 PM EST = Mon 14 Dec, 9:59 AM Karachi.** Plan to submit on **Sunday evening PKT**.

Judges score (1 to 5 each): **Useful, Works, Clear, Creative**, and the Quran track question: **"Does it bring people back to the Quran, and handle the text with care?"** No points for code, polish or English. (Source: build.launchgood.com/tracks, checked 7 Dec.)

---

## 1. Test cases

Run on: a real Android phone (Chrome), a laptop (Chrome or Edge), and if possible an iPhone (Safari). Mark each: Pass / Fail / Notes.

### 1.1 Tonight (Claude Code)
| ID | Test | Expected |
|---|---|---|
| T1 | First visit, set up 1 juz/night, English, preview | Tonight shows Night N with the correct juz range |
| T2 | `/tonight?night=1` and `?night=30` | Juz 1 and juz 30; no errors |
| T3 | `?night=0`, `?night=31`, `?night=abc` | Friendly message, falls back to preview picker |
| T4 | Key ayah card | Arabic right-to-left in the Quran font; translation labelled with translator; reference shown |
| T5 | Compare 5 random ayat with quran.com | Text matches exactly |
| T6 | Play ayah recitation | Human recitation of that exact ayah |
| T7 | Listen to brief | Plays, pauses, transcript visible |
| T8 | Night without a reviewed brief | Automatic content plus "brief is being prepared"; never empty |
| T9 | Change tonight's range, reload | Override kept for that night only |
| T10 | 30-night map | Marks nights done; no streak or guilt wording |
| T11 | Report an error on an ayah | Saved; thank-you shown |
| T12 | Offline after first visit (airplane mode) | Saved content shows with offline note |
| T13 | `npm run check:quran` after editing one letter in a content file | Check **fails** (proves the guard works); then undo the edit |

### 1.2 Iftar Table (Replit Agent)
| ID | Test | Expected |
|---|---|---|
| I1 | Create event with valid data | Public and admin links shown |
| I2 | Create with empty title / 600 people / past date | Clear error messages; nothing saved |
| I3 | Open public link on phone B, sign up for rice | Phone A updates without reload |
| I4 | Reserve an extra plate with no name | Works; no name shown; count goes up |
| I5 | Note with `<script>alert(1)</script>` | Shown as plain text, nothing runs |
| I6 | Admin link with wrong token | "Admin link is not valid"; no changes possible |
| I7 | Admin closes event | Public page shows "closed"; sign-up disabled |
| I8 | 25 quick sign-ups from one device | Rate limit message after the limit |
| I9 | Public page source / network tab | No admin token or hash visible anywhere |

### 1.3 Ask a Teacher (Replit Agent)
| ID | Test | Expected |
|---|---|---|
| A1 | Ask a valid question | Confirmation shown |
| A2 | Question shorter than 10 or longer than 500 characters | Clear error |
| A3 | Teacher logs in with the right passcode | Sees open questions |
| A4 | Wrong passcode 5 times | Locked for 15 minutes |
| A5 | Teacher answers | Answer appears live on `/ask` in another browser |
| A6 | Teacher hides a question | It never appears publicly |
| A7 | "Not a fatwa" notice | Visible on `/ask` and teacher page |
| A8 | Open questions before answering | Not visible to the public |

### 1.4 Whole app
| ID | Test | Expected |
|---|---|---|
| G1 | Light, Dark, Sepia themes | Readable everywhere; no white flash on load |
| G2 | Text size Extra large | Nothing overlaps or gets cut |
| G3 | Keyboard only (Tab, Enter, Space) | Every button and form usable; focus visible |
| G4 | Screen reader quick check (TalkBack or NVDA) | Headings and buttons read sensibly |
| G5 | 360 px wide screen | No sideways scrolling |
| G6 | `npm run lint` and `npm run build` | Pass |
| G7 | Search the code for keys | No secrets in the repository |
| G8 | Lighthouse (Chrome DevTools) on Home and Tonight | Note scores; fix big accessibility issues |

---

## 2. Testing with real people (Saturday 12 Dec)

**Consent is required** (event rule). Read this to each tester before starting:

> "This is a test of a Ramadan app we are building for a hackathon. If you agree, we will record your screen and voice while you use it, only to improve the app. We will not share the recording publicly. You can stop at any time. Is that okay?"

- Use **GiveFeedback** (free perk) or simply watch them use it.
- Do **not** test with anyone under 18.
- Give 3 tasks: "Find out what will be recited tonight", "Join this iftar and bring something", "Ask a teacher a question".
- Write down where they got stuck. Fix only the biggest problems before the freeze.

---

## 3. Demo video (4 minutes or less, upload to YouTube)

**Setup:** phone-sized browser window (or a real phone screen recording), clear voice, quiet room. Practise twice. Target **3:30**.

| Time | Show | Say (example) |
|---|---|---|
| 0:00 - 0:25 | Title card, then a real Reddit quote on screen | "Every Ramadan, millions stand in Taraweeh without understanding the recitation. One person wrote: 'I'm just pretending to pray.' Deen o Ibadat changes that." |
| 0:25 - 1:35 | **Tonight**: open the app, tonight's juz, press Listen, scroll key ayat with sources, play one recitation, show Family questions | "Before Taraweeh, you get a 3-minute brief of tonight's recitation: the themes, the key ayat, names to listen for. Every ayah comes unaltered from Quran Foundation, with its source. Then you put your phone away and pray." |
| 1:35 - 1:55 | Catch-up map | "Missed a night? No guilt, no streaks. Catch up in two minutes." |
| 1:55 - 2:40 | **Iftar Table**: create event on laptop, phone joins and brings rice, reserve an extra plate, laptop updates live | "Organisers see who brings what. Anyone can reserve an extra plate, with no questions and no labels." |
| 2:40 - 3:15 | **Ask a Teacher**: ask a question, the alim answers live | "Real, volunteer teachers answer questions. For learning, not fatwas." |
| 3:15 - 3:40 | About page: how we protect the text; principles | "Text is imported, never retyped, checked automatically against a second source, and reviewed by an alim. Free, no ads, no account." |
| 3:40 - 3:55 | Closing card with the name and link | "Deen o Ibadat. Your Ramadan, all in one place." |

**YouTube:** upload as **Unlisted** or **Public** (not Private, or judges cannot watch). VERIFY the portal accepts unlisted links. Add the live app link in the description.

---

## 4. Submission (portal → Submit)

The portal asks for: **live app link, YouTube demo, and notes**. Prepare everything in a text file first, then paste.

### 4.1 Notes template

```
What it is:
Deen o Ibadat is a free, ad-free Ramadan and Quran web app. Before Taraweeh, people get a short brief (text and audio) of tonight's recitation so they understand what they hear. It also helps communities share iftar (with dignified "extra plates") and lets people ask volunteer teachers questions.

Who it helps:
Non-Arabic speakers, busy workers, new Muslims, parents and families.

How we protect the Quran text:
- The Arabic text is imported from Quran Foundation, never retyped or generated by AI, and displayed unaltered.
- Automated checks run before every build (chapter and verse counts, order, checksums) and compare the text with a second source (Tarteel QUL); differences are reviewed by a person.
- Briefs reference ayat by key and never store their own copy of the text.
- Translation, tafsir and our notes are labelled separately. Briefs were reviewed by an alim.
- Every ayah has a "Report an error" button.

How judges can test:
- No login needed for Tonight, Iftar Table and asking questions.
- Teacher view: /ask/teacher, demo passcode: [WRITE HERE]
- Preview any night: /tonight?night=5

Tools, services and data used:
Claude Code (Tonight, foundation, integration), Replit Agent (Iftar Table, Ask a Teacher), Next.js, Tailwind CSS, Supabase, Quran Foundation Content API, Tarteel Quranic Universal Library, [fonts], [hosting], GiveFeedback (user testing).

What we reused from before the event:
Nothing. The project was started from a blank template at kickoff on 7 Dec 2026 (see git history).

Social reach (optional):
[links and numbers]
```

### 4.2 Final checklist
- [ ] Live link opens on a phone and a laptop, without login for the main flows
- [ ] Demo teacher passcode written in the notes; it works
- [ ] YouTube video is 4 minutes or less, unlisted or public, and plays
- [ ] Notes include the text-protection section and the tools list
- [ ] `CREDITS.md` and the About page are complete; the alim agreed to be named (or is not named)
- [ ] No secrets in the repository
- [ ] Submitted on **Sunday evening PKT**
- [ ] **No code changes after submitting** until winners are announced

---

## 5. Best Social Reach (bonus award)

- **Wed 9 Dec:** first post (LinkedIn, X, Instagram or WhatsApp channels) with a screenshot and the idea.
- **Fri 11 Dec:** short screen recording of Iftar Table working live.
- **Sat 12 Dec:** post the live link asking for feedback.
- Keep a note of every link and its numbers (views, likes, comments) for the submission. No bought views, bots or fake accounts (event rule).
