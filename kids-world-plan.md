# Noor World (نور کی دنیا): detailed plan, v4

Status: v4 is built (8 Dec). Section 00 is the newest; section 0 is v3; sections 1 to 10 are the v2 plan, kept
for the story and design ideas. Where they differ, the newer section wins.

## 00. What changed in v4 (built)

Hamza asked for Noor World to be its own, prominent section (not a line in the sidebar), qirat and namaz
learning, a guided tour for children, profiles for children and grown-ups, and a landing page that shows
everything in one continuous flow.

- **16 stages** (lib/kids/stages.ts, numbers come from the order): two qirat stages (recite Al-Ikhlas,
  recite Al-Fatiha) and two namaz stages (how to pray, words of the prayer) were added along the path.
- **Qirat**: listen and repeat 1, 3 or 5 times, normal or slow speed, a "your turn" pause after each time;
  Quran Foundation's tajweed colours with the rule names only (no explanations: "ask your teacher").
- **Namaz, from the hadith only**: the order comes from Sahih al-Bukhari 757 and 789; each dhikr is cut by
  position from the hadith API text (never typed), with its source, grading and a "full hadith" disclosure.
  Postures are faceless pictograms. Rak'ahs, hand position and fiqh details: "learn from parents or teacher".
  The source gives no Urdu meaning for ruku, qawmah, sajdah, jalsah and salam: the card says so.
- **Profiles** (lib/profiles.ts, /profiles): grown-ups and children, a name and an icon, on the device only.
  Each child has their own progress (dio:v1:kids-progress:<id>); the first child keeps earlier progress.
  Noor World asks "who is learning today?" when there are child profiles.
- **Guided tour** (components/kids/KidsTour.tsx): Siraj points at one thing at a time in English and Urdu, on
  the map and in a stage; opens by itself the first time, "?" shows it again.
- **Placement**: Noor World left the More list. It has a night-sky card at the top of the sidebar, a Kids
  button in the phone's top bar, a card on the dashboard and the More page, and a Kids pill and a full panel
  on the landing page (with Quran, daily tools and family profiles panels, all in the same story flow).
- **Scholar review needed**: the choice and order of the namaz hadith, the five missing meanings, the tajweed
  rule names, and the ayat chosen for the new landing panels (54:17, 4:103, 96:1, 25:74).

## 0. What changed in v3 (built)

Hamza asked for a world that starts from the very basics, helps children learn the Quran step by step, lets them
hear the Urdu translation, and uses only short ayat. So the islands became **12 stages on one path**, and each
stage opens only after the one before it is finished.

- **Gate:** the door opens on Bismillah (1:1) instead of 14:1, because it is the first thing a child learns.
  Buttons: "Listen" (Mishary al-Afasy) and "ترجمہ" (Urdu voice).
- **Map:** a vertical path from night (top) to dawn (bottom). Each stage is a round clay medallion with a
  Phosphor icon and its number: done (gold ring and a check), current (pulse ring, "Start here", Siraj the
  lantern), locked (grey with a lock). A sticky glass bar holds the Noor meter (finished stages out of 12), the
  door (watch the gate again) and the link for parents.
- **Stages (every ayah is 9 words or fewer):**

| # | Stage | Quran |
| --- | --- | --- |
| 1 | Bismillah | 1:1 |
| 2 | Allah is One | 112:1–4 |
| 3 | Arabic letters: all 29 letters with names, the 14 Noorani letters, and the opening letters of 10 surahs as recited | 38:1, 50:1, 68:1, 20:1, 36:1, 40:1, 2:1, 10:1, 27:1, 19:1 (first word only) |
| 4 | Surah Al-Fatiha | 1:1–7 |
| 5 | Why are we here? | 51:56 |
| 6 | Our Prophet ﷺ | 21:107, 68:4 |
| 7 | Be kind | 93:9, 93:10 |
| 8 | Surah Al-Kawthar | 108:1–3 |
| 9 | Surah Al-Asr | 103:1–3 |
| 10 | Jannah | 88:10, 55:46 |
| 11 | Surah An-Nas | 114:1–6 |
| 12 | Surah Al-Falaq | 113:1–5 |

- **Inside a stage:** one card per ayah (word highlight while it is recited, "تلاوت سنیں" and "ترجمہ سنیں"
  buttons, Urdu and English text), then the words card, one question, and "Noor collected".
  The letters stage has: the letters grid, the Noorani tiles, and "which letter did you hear?".
- **Removed for now:** the hadith islands (five pillars, iman, kindness hadith), the prophets' mountain, the
  warning lighthouse and the dua tent. They return only after a scholar picks the texts.
- **Urdu voice:** Shamshad Ali Khan, streamed from everyayah.com (`media-src` allows it). Licence not yet
  confirmed; credited on every card, in CREDITS.md and on /about.
- **Needs a scholar's review:** the choice and order of stages, and the stage titles and one-line explanations
  (interface text written by us, not religious text).

## 1. The story

The whole world is built on one ayah:

> Quran 14:1: a Book revealed "that you might bring mankind out of darknesses into the light".
> (Also 2:257: Allah brings the believers "out of darknesses into the light".)

The child arrives in darkness: a quiet, dim place with one small lamp and a great closed door. They open the
door, the light of Islam pours in, the darkness lifts and a beautiful world appears at dawn. Every lesson the
child finishes adds more noor (light) to the world. When every island is lit, the sun rises fully over Noor
World. The child does not just read that Islam is light: they watch their own world fill with it.

The Quran text of 14:1 and 2:257 is shown and recited from the source, with its Urdu translation. The darkness
is abstract (night, haze, shadows); no people are shown.

## 2. The journey, screen by screen

```
Gate of Noor  ──►  Dawn reveal  ──►  World map  ──►  Island  ──►  Lesson cards  ──►  Noor collected
 (entrance)        (14:1 recited)    (12 islands)    (landmark)   (listen, words,    (the island's lantern
                                                                   quiz)              lights up on the map)
```

### 2.1 Gate of Noor (entrance): about 8 seconds, the "wow" moment

| Beat | What the child sees | How it is made |
| --- | --- | --- |
| 1. Darkness | Deep indigo, slow drifting dust, one small flickering lamp beside a tall carved door of wood and brass with an Islamic star (girih) pattern. A soft glow on the handle: "Tap the door / دروازہ کھولیں". | Skeuomorphism: wood grain, brass bevels, real-feeling shadows, all SVG/CSS. |
| 2. The door opens | The handle turns, the two doors swing open in 3D, a thin line of gold light becomes a flood. | Spatial UI: CSS 3D (perspective, rotateY). Liquid glass light rays (conic gradients, blur, glints). |
| 3. Light fills the world | Rays sweep out, the dust turns into stars, the darkness lifts upward like a curtain, and a dawn valley appears below, in depth. | Four parallax layers (sky, far hills, islands, foreground) that move with the pointer or tilt. |
| 4. The ayah | A glass plaque rises with 14:1 in Quran script, recited by Mishary al-Afasy, with the Urdu translation. Button: "Enter Noor World / نور کی دنیا میں داخل ہوں". | The tap on the door counts as the user gesture, so the recitation may play. |
| 5. Into the world | The camera glides down into the world map. | View transition and transform (scale and translate only). |

- First visit: the full scene. Later visits: a short 1-second version, plus "Open the door again" on the map.
- A "Skip" button is always visible. With reduced motion turned on, the scene is a gentle crossfade.

### 2.2 World map: rich, alive, but calm

- One floating valley at dawn with 12 islands joined by a glowing path in journey order. Each island has its own
  clay-style landmark (a lantern tower, a palace of five pillars, a mountain path, a garden, a lighthouse...).
- **Siraj the Lantern** (a small glowing lantern, no face) floats beside the next island to visit and bobs
  gently to guide the child.
- **Noor meter** at the top: a crescent that fills with gold as islands are finished. Unvisited islands sit in
  soft haze; finished ones glow, their lanterns lit, and the haze above them clears.
- Pinch or drag to look around on touch screens. Every island is also a big labelled button, so the map works
  with taps, keyboard and screen readers.
- When all islands are lit: sunrise over the valley, gold sparkles and "ماشاءاللہ! Your world is full of noor".

### 2.3 Inside an island: very simple, one thing at a time

Every island uses the same four cards, with big swipe or Next buttons:

1. **Listen / سنیں**: the landmark, the island's ayah or hadith in large text, one big play button, and the Urdu
   translation (English on toggle).
2. **Words / الفاظ**: tap any Arabic word to hear it and see its Urdu meaning (word-by-word data from Quran
   Foundation, already in the App).
3. **Remember / یاد کریں**: 2 or 3 playful questions (section 5).
4. **Noor collected / نور مل گیا**: a clay star flies up into the Noor meter and the island lights up.

**For parents** is a closed drawer on the Listen card with the full tafsir (Ibn Kathir, Urdu) to read with the
child.

## 3. Design language: every style has one job

| Style | Where | Why |
| --- | --- | --- |
| Skeuomorphism | The Gate of Noor door, lamps, the brass Noor meter, the Quran book on Quran Garden | Feels real and precious: you are holding something special. |
| Liquid glass | Light rays, the ayah plaques, the top bar, the lesson card frames | Light passing through glass is the visual form of noor. |
| Spatial UI | Parallax depth on the map, 3D door, camera moves between map and island | Makes it a world you step into, not a page you read. |
| Maximalism (controlled) | The world map only: stars, lanterns, rivers, gardens, small moving details | Rich enough to explore again and again. |
| Claymorphism | Island landmarks, stars, badges, the big child buttons | Soft, friendly, touchable shapes children love. |
| Minimalism | Every lesson card | One idea per screen, big text, lots of space: easy for a 6-year-old. |
| Neo-brutalism | Quiz answers and feedback: thick borders, bold blocks, chunky shadows, "Correct!" | Clear, energetic game feedback. |

Colours: night indigo `#0B1026` to dawn violet, noor gold `#F5C451`, soft teal `#3CC6B4`, rose `#F39BB0`, clay
pastels. Fonts: the App's Quran fonts for Arabic, Noto Nastaliq Urdu at larger sizes, a rounded display face for
English titles.

## 4. The islands (every reference is checked against the source before it goes in)

| # | Island and landmark | What the child learns | Sources |
| --- | --- | --- | --- |
| 0 | **Gate of Noor**: the door | From darkness into light | Quran 14:1, 2:257 |
| 1 | **Allah is One** / اللہ ایک ہے: a star-filled dome | Who Allah is | Quran 112:1–4 (Surah Al-Ikhlas) |
| 2 | **Why are we here?** / ہم کیوں آئے؟: the lantern tower | We were created to worship Allah | Quran 51:56 |
| 3 | **Five Pillars Palace** / اسلام کے پانچ ستون: five clay pillars | The five pillars, in the order of the hadith | Sahih al-Bukhari 8 |
| 4 | **Garden of Iman** / ایمان کا باغ: six trees | What faith is (hadith of Jibreel) | Sahih al-Bukhari 50 |
| 5 | **Prophets' Mountain** / انبیاء کا پہاڑ: name tablets on a path | The prophets named in the Quran | Quran 6:83–86, 4:163 |
| 6 | **The Last Prophet ﷺ** / آخری نبی ﷺ: a green dome on a hill | Muhammad ﷺ is the last prophet, a mercy, of great character | Quran 33:40, 21:107, 68:4 |
| 7 | **Kindness Village** / نیکی کی بستی: houses with open doors | Good words and helping people | Quran 2:83, 49:13; Sahih al-Bukhari 13 |
| 8 | **Quran Garden** / قرآن کا باغ: a glowing open book | Al-Fatiha and the last 10 surahs (105–114) | Quran text, word meanings, recitation with word timings |
| 9 | **Gardens of Jannah** / جنت کے باغ: rivers, fruit trees | What Allah promises the good | Quran 3:133, 47:15, 98:7–8 |
| 10 | **Lighthouse of Warning** / خبرداری کا مینار | Protect yourself and family from the Fire, and never lose hope in Allah's mercy | Quran 66:6, then 39:53 |
| 11 | **Dua Tent** / دعاؤں کا خیمہ | Duas for sleeping, waking and eating | Sahih al-Bukhari (numbers chosen with you) |

**Quran Garden** is the biggest island: a list of surahs with progress rings, and a player that highlights each
word as it is recited, repeats an ayah 1, 3 or 5 times, has a slower speed and a "Your turn" pause to recite
along. A parent can tick "memorised". All of this is saved on the device.

**Later (phase 2, needs scholar-written steps):** Wudu steps, Salah steps, good manners, the 99 Names for kids.

## 5. Quizzes: every answer is source text

- **Listen and choose**: hear an ayah, pick its text from three.
- **Complete the ayah**: one word is missing; pick it from word tiles (words from Quran Foundation).
- **Put them in order**: the five pillars or the six articles of faith, in the order the hadith gives.
- **Find the name**: tap the prophet's name you hear.

No timers, no losing lives, no leaderboards. A wrong answer gets a gentle "Try again" and the right answer is
then shown.

## 6. Islamic guidelines (non-negotiable)

1. No AI-written religious text. Ayat from Quran Foundation, hadith from the Hadith API, shown unaltered with
   references. We write only interface words and quiz prompts.
2. Simple explanations for children are written by people (the team or a scholar) and labelled with who wrote
   them. Until then, each island shows the ayah or hadith with its translation and word meanings.
3. No pictures of any prophet, companion, angel or human face, and no depiction of Allah. Prophets appear only as
   calligraphy name tablets. Siraj the Lantern has no face.
4. No music. Sounds are only Quran recitation (plus gentle vibration on phones for taps).
5. Hope before fear. Jannah is joyful. The warning is short and gentle, and always followed by 39:53 (Allah's
   mercy).
6. No data from children: no names, no forms, no accounts, nothing sent. Progress lives on the device
   (`dio:v1:kids-progress`), and Settings → "Clear my data" removes it.

## 7. Easy for children

- Touch targets at least 56 px. Big text: Quran 1.6 times and Urdu 1.3 times the adult size.
- One action per screen, icons with words, Urdu first with English underneath.
- Always a big "Back to the map" button; nothing deeper than 2 taps from the map.
- Works offline once visited (later, with the PWA); fast on low-cost phones.

## 8. How it is built

- **Routes**: a separate route group with its own layout and no adult sidebar.
  - `app/(kids)/kids/page.tsx`: the Gate of Noor, then the map.
  - `app/(kids)/kids/[island]/page.tsx`: one island.
  - `app/(kids)/kids/quran/[surah]/page.tsx`: the surah player.
  - A small "Grown-ups" link goes back to the main App.
- **Data**: `lib/kids/islands.ts` holds ids, Urdu and English titles, colours, landmark, source references and
  quiz definitions (references only, no religious text). The server fetches the text with the existing
  `getVerses` and `getHadith` (cached as before).
- **Components** (`components/kids/`):
  - Scene: `NoorGate`, `DawnReveal`, `WorldMap`, `IslandLandmark` (one SVG per island).
  - Map and progress: `Siraj`, `NoorMeter`.
  - Lessons and games: `LessonCards`, `KidsAyah`, `WordTap`, `Quiz*`, `SurahPlayer`, `ParentsDrawer`.
- **Animation**: CSS 3D transforms, keyframes, the Web Animations API and the View Transitions the App already
  uses. No new library. Only `transform` and `opacity` are animated, so it stays smooth. Reduced motion is
  respected everywhere.
- **Art**: original inline SVG and CSS gradients, no image files to download.
- **Budget**: the first screen paints in under 2.5 s on a mid-range phone; kids JavaScript under about 120 KB
  gzipped; each island loads when it is opened.
- **Accessibility**: every scene has a text description, focus is always visible, AA contrast, and Urdu is
  correctly set right to left. The current security headers (CSP) already allow everything this needs.

## 9. Schedule (deadline Mon 14 Dec, 9:59 AM)

| Day | Work |
| --- | --- |
| Wed 9 Dec | Gate of Noor and dawn reveal, world map with Noor meter and Siraj, on-device progress, island template with its 4 cards, islands 1, 2 and 7 |
| Thu 10 Dec | Quran Garden player, islands 3–6 and 9–11, quizzes |
| Fri 11 Dec | Polish: timing of every animation, mobile and tablet, accessibility, speed; parents drawer; full test |
| Sat 12 – Sun 13 Dec | Whole-App testing with consenting testers, demo video (Noor World as the highlight), submission |

If time runs short, phase-2 islands stay out and islands 3–6 keep their quiz to one question each; the Gate of
Noor, the map and Quran Garden are never cut.

## 10. Questions for you

1. Name: "Noor World / نور کی دنیا"? (Or "Noor Nagri / نور نگری", or your idea.)
2. Who can write short child-friendly explanations (rule 2)? If no one, we launch with ayat and translations.
3. Which duas for the Dua Tent? (We will show only ones from Sahih al-Bukhari.)
