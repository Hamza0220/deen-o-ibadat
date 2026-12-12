# Deen o Ibadat (دین و عبادت · Faith & Worship)

A free, ad-free, privacy-first **Ramadan and Quran companion** built by **Team MindForge** (Islamabad, Pakistan) for the **BuildGood Ramadan Global Buildathon 2026** (Quran Track).

> **Contributors & AI agents:** start with [`docs/README.md`](docs/README.md), [`docs/work-plan.md`](docs/work-plan.md), and [`CREDITS.md`](CREDITS.md).

---

## Core Principles

1. **Unaltered, cited religious text:** Every Quranic ayah, mushaf glyph, word-by-word meaning, translation, tafsir passage, and hadith is served unaltered from verified sources ([Quran Foundation](https://quran.foundation), [Tarteel QUL](https://qul.tarteel.ai), [Fawaz Ahmed Hadith API](https://github.com/fawazahmed0/hadith-api), [Qaf](https://qaf.ai)) with clear attribution and scholar gradings.
2. **Zero AI religious content & zero TTS:** No AI is ever used to write, translate, summarise, or explain Quran, hadith, tafsir, or rulings. Every recitation, letter recording, and Adhan alert is a real human voice.
3. **Private by default & multi-profile ready:** No account, no ads, no payments, and no tracking. Personal worship records stay on the user's own device (isolated per family profile at `/profiles`), with local JSON backup & restore and 7-day offline caching.

---

## Key Modules

- **Digital Mushaf (`/quran`):** 6 authentic layouts (including IndoPak 13-line Taj Company, IndoPak 15/16-line, Madani, and Tajweed V4), word-by-word meanings on tap, per-ayah Tafsir (Urdu & English Ibn Kathir), gapless multi-reciter audio with word highlighting, Hifz repeat (`3×`, `5×`, `∞`), auto-next-page playback, page & ayah bookmarks, copy/share, and ayah error reporting.
- **Tonight's Taraweeh (`/tonight`):** Before Taraweeh, explore tonight's juz, key vocabulary words making up most of the recitation, opening ayat with classical Qaf tafsir, sajdah alerts, family table conversation cards (with a children's toggle), gentle guilt-free catch-up, and 30-night completion synced with `/tracker`.
- **Prayer, Adhan & 30-Day Ramadan Timetable (`/prayer`, `/qibla`):** On-device calculation (`adhan-js`), live GPS or city selection, printable/copyable 30-day Sehri & Iftar timetable, licensed CC0 human Adhan alert, and a gentle pre-Sehri chime reminder (`15 / 20 / 30 min` before Fajr).
- **Duas, Daily Adhkar & Worship Tools (`/duas`, `/names`, `/hadith`, `/tasbeeh`, `/nights`, `/calendar`):** Verified Morning & Evening adhkar, After-Prayer adhkar, Dua al-Qunoot (Witr), Sehri & Iftar hadith, Quranic *Rabbana* duas, 99 Names of Allah, daily hadith, and digital tasbeeh.
- **Community & Family (`/iftar`, `/khatam`, `/ask`, `/itikaf`):** Live community Iftar Table (with dignified, unlabelled *extra plates*), shared-link Family Khatam 30-juz ring, Ask a Teacher (answered strictly by vetted human teachers, with Qaf classical book citations), and local mosque I'tikaf board.
- **Every Generation (`/asaan`, `/kids`, `/qaza`, `/zakat`, `/sehat`, `/eid`):** Asaan mode for elders (extra-large text and five simple buttons), Noor World for children (Noorani Qaida with human letter audio, Salah stages, Roza diary, Good Deeds chart), private Qaza & Fidya tracker, Zakat & Fitrana calculator, official Fasting & Health guidance links, and Eid ul Fitr guide.

---

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, `cacheComponents`, Partial Prefetching), React 19, TypeScript 5, Tailwind CSS 4
- **Data & Infrastructure:** Quran Foundation Content API, Qaf Classical Library API, Upstash Redis (shared API cache & rate limiting), Supabase (Postgres with Row-Level Security + Realtime for Iftar Table, Ask a Teacher, Family Khatam, and I'tikaf)

---

## Local Development

1. Copy `.env.example` to `.env.local` and fill in your server keys (never commit `.env.local`).
2. Run the Supabase SQL migrations in `supabase/migrations/` (`0001_init.sql`, `0002_itikaf.sql`, `0003_khatam.sql`) if testing live community tables (without Supabase keys, Iftar and Ask run in local browser demo mode).
3. Install and start:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Run checks before committing:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Full credits and licences for every data source, recording, font, and library are listed in [`CREDITS.md`](CREDITS.md) and in-app at `/about`.
