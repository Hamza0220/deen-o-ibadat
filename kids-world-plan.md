# Kids World ("Noor World"): plan for review

Status: plan only, nothing built yet. Please read, change what you want, then we build.

## The idea

A separate, magical part of the App at `/kids`. A child opens it and feels they have stepped into a new world:
a calm night sky, a glowing crescent, and floating glass islands. Each island is one thing a Muslim child should
know. They travel from island to island, listen, tap, answer small questions and collect stars.

Look: the App's neumorphism (soft raised buttons) plus glassmorphism (frosted glass islands), with brighter
colours than the adult App: night blue, lantern gold, soft teal and rose. Big rounded buttons, large text, Urdu
first with English, recitation audio on everything. All illustrations are original SVG/CSS (crescent, stars,
lanterns, gardens, rivers, a mosque silhouette).

## Rules we keep (non-negotiable)

1. **No AI religious text.** Every ayah comes from Quran Foundation, every hadith from the Hadith API, shown
   unaltered with its reference. We only write UI words ("Tap to listen", "Well done!") and quiz questions whose
   answers are the source text itself.
2. **Simple explanations for children are written by people.** If you want a short child-friendly explanation
   under an ayah, the team or a scholar writes it, and we show it labelled "Explained by ...". Until then the
   island shows the ayah, its Urdu translation and word-by-word meanings.
3. **No pictures of any prophet, angel or person's face**, and no depiction of Allah. Prophets appear as names in
   calligraphy cards only.
4. **No music.** Sounds are only Quran recitation and soft UI clicks.
5. **No data from children.** No forms, no sign-up, no names, nothing sent to a server. Stars and progress stay on
   the device (`dio:v1:kids-*`), and "Clear my data" in Settings removes them. (BuildGood rule: no data from minors.)
6. **Hope before fear.** Jannah is shown with joy. The warning about Jahannam is gentle and short, always paired
   with Allah's mercy and forgiveness, so children are motivated, not frightened.

## The islands (each reference is checked against the source before it goes in)

| # | Island | What the child learns | Sources (by reference) |
| --- | --- | --- | --- |
| 1 | **Why are we here?** / ہم دنیا میں کیوں آئے؟ | We were created to worship Allah | Quran 51:56 |
| 2 | **Be a help to people** / لوگوں کے کام آنا | Good words and kindness to others | Quran 2:83, 49:13; Sahih al-Bukhari 13 (wish for your brother what you wish for yourself) |
| 3 | **Our Prophets** / ہمارے انبیاء | The prophets named in the Quran, as name cards | Quran 6:83–86, 4:163 (lists of prophets) |
| 4 | **The Last Prophet ﷺ** / آخری نبی ﷺ | Muhammad ﷺ is the last prophet, a mercy to the worlds | Quran 33:40, 21:107 |
| 5 | **Learn the Quran** / قرآن سیکھیں | Al-Fatiha and the last 10 short surahs: listen, word-by-word highlight, repeat each ayah, then recite along | Quran text, word meanings and Mishary al-Afasy recitation with word timings (already in the App) |
| 6 | **The Garden of Jannah** / جنت کا باغ | What Allah has promised the good | Quran 3:133, 47:15, 98:7–8 |
| 7 | **The Warning** / خبردار | Protect yourself and your family from the Fire, and turn to Allah | Quran 66:6, then 39:53 (do not despair of Allah's mercy) |
| 8 | **My little duas** / میری چھوٹی دعائیں | Duas for sleeping, eating and waking | From Sahih al-Bukhari, numbers to be confirmed from the API |

### Inside an island

1. A big title card and an "Listen" button (recitation of the ayah).
2. The ayah in large Quran script, then its Urdu translation (English on toggle).
3. Word-by-word: tap any Arabic word to hear it and see its Urdu meaning.
4. "For parents": the full tafsir (Ibn Kathir, Urdu) in a closed section, for a parent to read with the child.
5. A tiny quiz (2–3 questions) such as "Listen and choose the right ayah" or "Which surah is this?".
   Every answer is source text, never AI text.
6. A star when finished. Stars light up the island on the map.

## Learn the Quran (the biggest island)

- Short surahs list with progress rings.
- Player: plays one ayah, highlights each word as it is recited (we already have word timings), repeats 1/3/5
  times, slower or normal speed, then "Your turn" (a pause for the child to recite).
- A "memorised" tick the parent can set. All saved on the device.

## Screens and components

- `app/(kids)/kids/page.tsx`: the world map (islands on a night sky, parallax stars, respects reduced motion).
- `app/(kids)/kids/[island]/page.tsx`: one island.
- `app/(kids)/kids/quran/[surah]/page.tsx`: the surah player.
- `components/kids/`: `WorldMap`, `Island`, `StarMeter`, `KidsAyah`, `WordTap`, `KidsQuiz`, `SurahPlayer`,
  `ProphetCard`, `ParentsCorner`.
- `lib/kids.ts`: island list (titles and references only) and on-device progress.
- Its own simple layout (no adult sidebar), a big "Back to the map" button, and a "Grown-ups" link back to the
  main App.

## Build order (2–3 days)

1. Day 1: world map, island page, ayah + word-tap + listen, islands 1–4, on-device stars.
2. Day 2: Learn the Quran player (word highlight, repeat, your turn), islands 5–7.
3. Day 3: quizzes, duas island, polish (animations, sounds, mobile, accessibility), testing.

## Questions for you

1. Name: "Noor World" / "نور کی دنیا", or something else?
2. Who can write short child-friendly explanations (rule 2), or do we launch with ayat + translation only?
3. Any island to add or drop? (Ideas: Salah steps, wudu steps, the 5 pillars, good manners.)
4. Which duas for island 8? We will show them only from Sahih al-Bukhari.
