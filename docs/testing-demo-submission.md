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

### 1.5 Ramadan extras (added 10 to 11 Dec)
| ID | Test | Expected |
|---|---|---|
| X1 | `/asaan`: open each of the five buttons; Quran, press Listen | Large text; recitation moves to the next ayah by itself |
| X2 | Settings → "Open Asaan mode on start", then open the app | It opens in Asaan mode |
| X3 | `/kids/nekiyan`: tick three stickers for two different children | Each child keeps their own stickers, after a reload too |
| X4 | `/qaza`: add 3 missed fasts, tick one made up; fidya for 30 days | "2 fasts left"; fidya total = days × kg × price |
| X5 | `/khatam/new` on a laptop, open the link on a phone, take juz 7, mark it read | Laptop shows it within 30 seconds; ring shows 1 of 30 |
| X6 | Two phones take the same free juz at once | The second gets "Someone has just taken juz N" |
| X7 | Starter: close the khatam | It is deleted; the link shows "not found" |
| X8 | `/sehat`: open every link | Each opens the organisation's own page in a new tab |
| X9 | `/eid`: switch "One day ahead / behind" | Days to Eid change by one; the setting matches the calendar page |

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
| 0:00 - 0:20 | Title card, then a real Reddit quote on screen | "Every Ramadan, millions stand in Taraweeh without understanding the recitation. One person wrote: 'I'm just pretending to pray.' Deen o Ibadat changes that." |
| 0:20 - 1:10 | **Tonight**: open the app, tonight's juz, press Listen, scroll key ayat with sources, show Family questions | "Before Taraweeh, you get a 3-minute brief of tonight's recitation: the themes, the key ayat, names to listen for. Every ayah comes unaltered from Quran Foundation, with its source. Then you put your phone away and pray." |
| 1:10 - 1:20 | Catch-up map | "Missed a night? No guilt, no streaks. Catch up in two minutes." |
| 1:20 - 1:50 | **Iftar Table**: phone joins and brings rice, reserves an extra plate, laptop updates live | "Organisers see who brings what. Anyone can reserve an extra plate, with no questions and no labels." |
| 1:50 - 2:15 | **Family khatam**: start one, phone opens the link and takes juz 7, marks it read, the ring fills | "One link for the whole family. Each person takes a juz, and everyone sees the Quran being completed together." |
| 2:15 - 2:35 | **Asaan mode**: big buttons, Quran one ayah at a time with recitation | "For our elders: large text, five big buttons, and the Quran one ayah at a time." |
| 2:35 - 2:55 | **Noor World**: the map, then good deeds stickers and the 30-day board | "Children get their own world: no ads, no music, and their stickers stay on the device." |
| 2:55 - 3:15 | **Ask a Teacher**: ask a question, the alim answers live | "Real, volunteer teachers answer questions. For learning, not fatwas." |
| 3:15 - 3:35 | Quick scroll: missed fasts, zakat, Eid, fasting and health; then About: how we protect the text | "Missed fasts, zakat, Eid, and official health links, each with its source. Text is imported, never retyped, and checked. Free, no ads, no account." |
| 3:35 - 3:50 | Closing card with the name and link | "Deen o Ibadat. Your Ramadan, all in one place." |

**YouTube:** upload as **Unlisted** or **Public** (not Private, or judges cannot watch). VERIFY the portal accepts unlisted links. Add the live app link in the description.

---

## 4. Submission (portal → Submit)

The portal asks for: **live app link, YouTube demo, and notes**. Prepare everything in a text file first, then paste.

### 4.1 Notes template

```
What it is:
Deen o Ibadat is a free, ad-free Ramadan and Quran web app. Before Taraweeh, people get a short brief (text and audio) of tonight's recitation so they understand what they hear. It also helps communities share iftar (with dignified "extra plates") and lets people ask volunteer teachers questions. Families can read the whole Quran together with one shared link (family khatam); elders get Asaan mode (large text, five big buttons); children get Noor World with a good deeds chart that stays on the device. There are also pages for missed fasts and fidya, zakat and fitrana, Eid ul Fitr, and links to official health guidance on fasting.

Who it helps:
Non-Arabic speakers, busy workers, new Muslims, elders, parents and families.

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
- Elders: /asaan · Family khatam: /khatam · Children: /kids and /kids/nekiyan · Also /qaza, /zakat, /eid, /sehat

Tools, services and data used:
Claude Code (Tonight, foundation, integration, Ramadan extras), Replit Agent (Iftar Table, Ask a Teacher), Next.js, Tailwind CSS, Supabase, Upstash Redis (rate limits), Quran Foundation Content API, Tarteel Quranic Universal Library, Hadith API by Fawaz Ahmed (via jsDelivr), Phosphor Icons, [fonts], [hosting], GiveFeedback (user testing). Health links go to WHO EMRO, Dubai Health Authority, the British Islamic Medical Association and Diabetes UK; we do not copy their content.

What we reused from before the event:
Nothing. The project was started from a blank template at kickoff on 7 Dec 2026 (see git history).

Social reach (optional):
[links and numbers]
```

### 4.2 Check-in update (draft; Hamza posts it himself)

```
Since the last check-in we added: Asaan mode for elders (large text, five big buttons, Quran one ayah at a time
with continuous recitation); a good deeds sticker chart for children in Noor World (kept on the device); missed
fasts (qaza) and a fidya calculator; family khatam (one shared link, each person takes a juz, first names only,
for adults); an Eid ul Fitr page; and a fasting and health page that links only to official guidance. Every ayah
and hadith is shown unaltered from its source with gradings; fiqh figures are marked for scholar review.
```

### 4.3 Final checklist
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
