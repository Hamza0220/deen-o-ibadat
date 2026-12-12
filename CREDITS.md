# Credits

Deen o Ibadat is built by Team MindForge (Islamabad, Pakistan) for the BuildGood Ramadan Global Buildathon 2026.
This file matches the in-app page at `/about`. Keep the two in step.

## Content

| Source | What we use | Terms |
| --- | --- | --- |
| [Quran Foundation](https://quran.foundation) (Quran.com) | Quran text, mushaf layouts and fonts, Urdu and English translations, tafsir, word-by-word meanings, ruku data, recitation audio | [Developer Terms](https://api-docs.quran.foundation/legal/developer-terms/). Served through the API, cached at most 7 days, never stored in this repository |
| [Quranic Universal Library](https://qul.tarteel.ai) by Tarteel | Page and line layout of the IndoPak 13-line (Taj Company) mushaf, in `data/mushaf/indopak-13-taj.json` (word ids and line positions only, no Quran text) | Licence not yet confirmed on QUL; used with credit |
| [Hadith API](https://github.com/fawazahmed0/hadith-api) by Fawaz Ahmed | Arabic, Urdu and English hadith with gradings (Sahih al-Bukhari, Sunan Abi Dawud, Sunan an-Nasa'i, Jami' at-Tirmidhi), linked to [sunnah.com](https://sunnah.com); Noor World's prayer stages quote them unaltered | Public domain (Unlicense) |
| [EveryAyah](https://everyayah.com) | Urdu translation audio read by Shamshad Ali Khan, streamed in Noor World (the kids section) so children can hear the meaning | Licence not yet confirmed; used with credit, streamed and never stored |
| Ruaa GHAREEB, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/Special:ListFiles/Ruaa_GHAREEB) | The 29 letter names (Alif … Ya, and Hamza) in `public/audio/letters/01.mp3` … `29.mp3`, in the trimmed MP3 copies made by [AmalKit](https://amalkit.com/arabic-alphabet); played first in the Noorani Qaida's letters lesson | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These audio files stay under the same licence |
| Adam-synagda, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg) | Recorded human Adhan in `public/audio/adhan/adhan.mp3` (MP3 transcode of `Beautiful_adhan.ogg`); played for prayer-time alerts | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (Public Domain Dedication) |
| [eAlim](https://www.youtube.com/@eAlimvideo) | "[Asma-ul-Husna (99 Names of Allah)](https://www.youtube.com/watch?v=ta_tTZrarE0)", embedded on `/names` in YouTube's no-cookie player, loaded only when pressed | YouTube embed; the recording is not copied |
| [Qaf](https://qaf.ai) | Search across classical books of tafsir, hadith and fiqh, shown unaltered | Qaf terms |

The exact translation, tafsir and reciter names are listed on the `/about` page, read from `lib/quran/verses.ts` and
`lib/quran/tonight.ts`.
Readers can choose any reciter Quran Foundation offers (for example Abdur-Rahman as-Sudais); the list comes from its
`/resources/recitations` endpoint. Noor World's letter names are Ruaa GHAREEB's recordings (above); the Noorani letters can also be
heard in the Qari's own reading of the surah openings (see `LETTER_VOICE` in `lib/kids/stages.ts`). No text-to-speech is
used anywhere.

## Software

- [Adhan](https://github.com/batoulapps/adhan-js) by Batoul Apps (MIT): prayer times and Qibla direction.
- Next.js, React, Tailwind CSS, Zod, Supabase and Upstash client libraries, each under its own licence.
- [Phosphor Icons](https://phosphoricons.com) (MIT).
- [ThriveDesk](https://www.thrivedesk.com) (BuildGood perk): the "Help and feedback" live chat on grown-up pages,
  answered by our team only (its AI agent, NEO, is switched off). Not shown in Noor World or Asaan mode.
- Fonts: Amiri Quran, Cormorant Garamond, Montserrat, Noto Nastaliq Urdu (SIL Open Font License). Mushaf fonts are
  loaded from Quran Foundation.

## AI tools

Claude Code (Anthropic) and Replit Agent helped write and review the code and interface text.
No AI was used to write, translate, summarise or explain any Quran, hadith, tafsir or religious ruling. All religious
text is shown unaltered from the sources above.
