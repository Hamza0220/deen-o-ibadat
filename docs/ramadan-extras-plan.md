# Ramadan extras: plan in phases

Written 10 Dec 2026. Deadline: Mon 14 Dec 2026, 9:59 AM Karachi time (portal: Sun 13 Dec, 11:59 PM ET).

Goal (Hamza's words): help grown-ups, children and elders in one all-in-one app, with every feature on **its own page**, never mixed into one dashboard, and a complete, professional look.

## Rules every phase follows

- **Separate pages.** Each feature gets its own route, its own header, its own entry on the More page and the
  landing page. The Home dashboard only links to it; it does not embed it.
- **One design system.** Same `PageHeader`, cards, spacing and type scale as the rest of the app, but each feature
  has its own accent colour and its own icon, so it is recognisable at a glance.
- **Content from sources only.** Quran and hadith shown unaltered and cited. Fiqh figures and rules are flagged for
  scholar review. Health information is official links only, never our own medical advice.
- **Children.** Everything stays on the device, per child profile. No chat, no community, no text-to-speech, no
  faces. Hope before fear.
- **No payments**, no ads, no donations handled by the app (BuildGood rule).
- **Every breakpoint.** Checked at 320, 375, 768, 1024 and 1440 px, light and dark, with keyboard and screen reader.
- **Done means:** `tsc`, `eslint` and `next build` pass, no console errors, checked in the browser.

---

## Phase 1: Asaan mode, for elders

**Route:** `/asaan` (its own simple layout, without the sidebar, rail or tab bar)
**Accent:** warm cream and deep green, very high contrast (WCAG AAA for text)

What it is: a calm, simple version of the app for grandparents and anyone who finds small text hard.

- Five large buttons, each at least 72 px tall, with an icon, an English and an Urdu label:
  1. Next prayer, with the time left (in large numbers)
  2. Sehri and iftar countdown
  3. Listen to the Quran (Qari recitation, large Arabic text, one ayah per screen)
  4. Tasbeeh (one big tap area)
  5. Duas (sehri, iftar and Laylat al-Qadr, large text)
- Text starts at 22 px; Arabic at 40 px. No animation. Nothing hidden behind gestures.
- "Back to the full app" link at the top; a switch in Settings: "Open Asaan mode when this device starts the app".
- The start switch is per device (an elder's own phone), not per profile. "Full app" turns it off for that visit.
- Entry points: More page and sidebar ("Family and app"), Settings; landing page in Phase 6.
- Status (10 Dec): done. Routes `/asaan`, `/asaan/namaz`, `/asaan/roza`, `/asaan/quran`, `/asaan/quran/[surah]`
  (9 surahs, continuous recitation following the Qari), `/asaan/tasbeeh`, `/asaan/duain`.

Why: research found most Islamic apps are hard for older users; larger text is a feature people look for.

## Phase 2: Good deeds chart, for children (Noor World)

**Route:** `/kids/nekiyan` (its own page in Noor World, separate from the roza diary)
**Accent:** Noor World night sky, clay buttons

- A daily card with sticker buttons: "I prayed Taraweeh", "I read a surah from Juz Amma", "I memorised a surah",
  "I helped at iftar", "I gave sadqa", "I said my dua at iftar".
- A 30-day sticker board per child, a gentle week view, and an end-of-Ramadan **Eid card** badge that the child can
  open on Eid day.
- Per child profile, on the device only, like the roza diary. A missed day takes nothing away.
- Its own card on the Noor World map, next to the roza diary card.
- Status (10 Dec): done. Eight stickers (also "I prayed my salah" and "I was kind to someone"), today's count and
  the total, the week strip, the 30-day board from the Taraweeh start date, a sticker book, and the Eid card (opens
  from the day after 29 fasts; counts only the Ramadan days). Brothers and sisters are listed when there are two or
  more children.

## Phase 3: Missed fasts (qaza) and fidya

**Route:** `/qaza` (Ramadan group)
**Accent:** calm teal

- Per grown-up profile: mark the days missed and why (illness, travel, monthly period, pregnancy or nursing, other).
  The reason is private and stays on the device.
- "I made it up" tick for each day, with a progress bar: "4 of 7 made up".
- Fidya calculator for those who cannot fast at all (same food quantities as fitrana, editable).
- A sources section: the ayat on fasting and making up days (2:184, 2:185) and the hadith, shown unaltered, with a
  clear note that the schools differ (for example on pregnancy and nursing) and that a scholar should be asked.
- Flagged for scholar review.
- Status (11 Dec): done. List per grown-up profile (or the device's own), five reasons (private, changeable), made-up
  ticks with "n fasts left" and a progress bar, and "add from your Ramadan tracker" for days marked missed there.
  Fidya calculator reuses the fitrana fields. Sources: 2:184, 2:185, Tirmidhi 787, Abu Dawud 2408, Bukhari 1950,
  Bukhari 4505 (texts and gradings checked against the Hadith API). Abu Dawud 2318 left out: graded Shadh.

## Phase 4: Family khatam

**Routes:** `/khatam` (list), `/khatam/new`, `/khatam/[id]` (shared link), separate from the personal tracker at `/tracker`
**Accent:** gold

- A grown-up starts a khatam for family or friends and shares one link.
- 30 juz shown as a ring; anyone with the link takes a juz, then marks it read. Everyone sees who has which juz.
- Only a first name or nickname; the owner token is shown once and only its hash is stored (same pattern as Iftar
  Table and the I'tikaf board). Rate limited. Adults only.
- Supabase migration `0003_khatam.sql` (Hamza runs it in the SQL editor).
- "Read this juz" opens the juz in our Quran reader.
- Status (11 Dec): built. Routes `/khatam`, `/khatam/new`, `/khatam/[id]`; API `POST /api/khatam`,
  `GET|PATCH /api/khatam/[id]` (starter: next khatam once 30 are read, or close and delete),
  `POST /api/khatam/[id]/juz` (take, atomic), `PATCH /api/khatam/[id]/juz/[n]` (read, not read, give back).
  Each juz holder gets their own key; the starter also gets a private manager link (`?key=`). "Read juz n" opens
  `/tonight/n`. Tested live on Supabase (11 Dec): create, take, mark read, 409 on a taken juz, 403 on a wrong
  key, close and delete.

## Phase 5: Small pages

- **`/sehat` Fasting and health:** links to official guidance (WHO EMRO, British Islamic Medical Association,
  Dubai Health Authority), with "talk to your doctor before fasting if you are elderly, diabetic or on medicine".
  No advice written by us.
- **`/eid` Eid ul Fitr:** fitrana reminder before the Eid prayer (links to the calculator), the Sunnah of Eid from
  the hadith (sourced), and the date from our Hijri calendar.
- Status (11 Dec): built.
  - `/sehat`: six official links, each checked to open (WHO EMRO x2, Dubai Health Authority PDF, BIMA x2,
    Diabetes UK), a "talk to your doctor first" notice, a link to `/qaza`, and 2:185 ("Allah intends ease").
  - `/eid`: days to Eid ul Fitr from our Hijri calendar with the moon-sighting shift, a fitrana card that links
    to the calculator, and the morning of Eid in eight sourced steps: Bukhari 1509, Abu Dawud 1609 (Hasan),
    Bukhari 953, Quran 2:185, Bukhari 974, Bukhari 956, Bukhari 986, Abu Dawud 2433 (Sahih; also Muslim 1164).
    Abu Dawud is used for the six fasts of Shawwal because the API numbers Sahih Muslim differently from
    sunnah.com, so a Muslim link would open the wrong hadith. For the alim to review.

## Phase 6: Bring it together

- Landing page: one section each for Asaan mode, family khatam and the children's good deeds chart.
- More page and sidebar entries with their own icons; `lib/nav.ts` groups.
- Full responsive and accessibility pass of every new page.
- `next build`, commit, Hamza pushes. Update the BuildGood check-in and the demo script.
- Status (11 Dec): landing sections added for Asaan mode (17:24), family khatam (35:29) and the good deeds chart
  (99:7), each with a preview; the "Every day" panel now names missed fasts, Eid and health links. More and the
  sidebar read `lib/nav.ts`, so `/khatam`, `/sehat` and `/eid` appear there. 320 px check of every new page: no
  sideways scrolling, every button and link named; added a missing `h1` to the Asaan home and the good deeds page.
  `docs/testing-demo-submission.md`: tests X1 to X9, a new demo timeline (3:50), notes and tools updated, and a
  check-in draft for Hamza to post.

---

## Order and timing

| Day | Work |
|---|---|
| Thu 10 Dec | Phase 1 (Asaan mode), Phase 2 (good deeds chart) |
| Fri 11 Dec | Phase 3 (qaza and fidya) |
| Sat 12 Dec | Phase 4 (family khatam) |
| Sun 13 Dec | Phase 5, Phase 6, final checks, demo video |
| Mon 14 Dec | Submit before 9:59 AM Karachi time. No code changes after the deadline. |

If time runs short, Phase 5 is dropped first, then Phase 4. Phases 1 to 3 need no database and are safe.

## Needs from Hamza

- Run `0002_itikaf.sql` and later `0003_khatam.sql` in Supabase.
- Ask the alim to review: qaza and fidya rules and figures, the Eid Sunnah selection, and the earlier zakat and
  fitrana figures.
- Licensed human recordings for the 99 names and the adhan, if he finds them.
