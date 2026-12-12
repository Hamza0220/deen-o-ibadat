import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactBlock, LegalSection } from "@/components/ui/LegalSection";
import { RECITER, TAFSIRS } from "@/lib/quran/tonight";
import { TRANSLATIONS } from "@/lib/quran/verses";
import { SITE } from "@/lib/site";

export const metadata = { title: "About and credits" };

/** What the App is, the rules it keeps, and everyone whose work it uses. Keep in step with CREDITS.md. */
export default function AboutPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow={SITE.team}
        title="About and credits"
        subtitle="A calm companion for Ramadan and the Quran, built on trusted sources."
      />

      <div className="mx-auto grid max-w-3xl gap-6">
        <LegalSection id="what" title="What this is">
          <p>
            {SITE.name} helps you read and understand the Quran through Ramadan: the mushaf in the layout you grew up
            with, tonight&apos;s taraweeh portion, translation and tafsir in Urdu or English, prayer and iftar times,
            duas, and small tools like a tasbeeh and a khatam tracker. It was built by {SITE.team} for the BuildGood
            Ramadan Global Buildathon 2026.
          </p>
          <p lang="ur" dir="rtl" className="urdu-text text-lg">
            دین و عبادت رمضان اور قرآن کے لیے ایک پُرسکون ساتھی ہے: آپ کا مانوس مصحف، تراویح کا آج کا حصہ، اردو یا انگریزی
            ترجمہ اور تفسیر، نماز اور افطار کے اوقات، دعائیں، تسبیح اور ختم کا ریکارڈ۔
          </p>
        </LegalSection>

        <LegalSection id="principles" title="Our principles">
          <ul>
            <li>Free, with no ads, no payments and no donations.</li>
            <li>No account needed. Your worship records stay on your device.</li>
            <li>Every ayah, translation, tafsir and hadith is shown unaltered, with its source.</li>
            <li>No AI writes, translates, summarises or explains religious text. Nothing here is a fatwa.</li>
            <li>A tool for before and after prayer, never a reason to look at a phone during it.</li>
          </ul>
        </LegalSection>

        <LegalSection id="quran-text" title="How we protect the Quran text">
          <ul>
            <li>The Quran text is never typed or edited by us: it comes from the Quran Foundation API.</li>
            <li>Each mushaf is drawn with the font made for it, and shown only once that font has loaded.</li>
            <li>Content is refreshed from the source at least every 7 days, as Quran Foundation requires.</li>
            <li>No Quran data is stored in our code repository.</li>
          </ul>
        </LegalSection>

        <LegalSection id="credits" title="Credits: content">
          <ul>
            <li>
              <a href="https://quran.foundation">Quran Foundation</a> (Quran.com): Quran text, mushaf layouts and fonts,
              translations ({TRANSLATIONS.ur.name}, Urdu; {TRANSLATIONS.en.name}, English), tafsir ({TAFSIRS.ur.name};{" "}
              {TAFSIRS.en.name}), Urdu and English word-by-word meanings, ruku data, and recitation by {RECITER.name} (by default) or the reciter you
              choose, such as Abdur-Rahman as-Sudais, Mahmoud Khalil al-Husary or Abdul Basit. Every recitation is a human voice.
            </li>
            <li>
              <a href="https://qul.tarteel.ai">Quranic Universal Library</a> by Tarteel: page and line layout of the
              IndoPak 13-line Taj Company mushaf (the words themselves still come from Quran Foundation).
            </li>
            <li>
              <a href="https://github.com/fawazahmed0/hadith-api">Hadith API</a> by Fawaz Ahmed (public domain):
              Arabic, Urdu and English hadith with gradings (Sahih al-Bukhari, Sunan Abi Dawud, Sunan an-Nasa&apos;i, Jami&apos;
              at-Tirmidhi), linked to{" "}
              <a href="https://sunnah.com">sunnah.com</a>.
            </li>
            <li>
              <a href="https://everyayah.com">EveryAyah</a>: Urdu translation audio read by Shamshad Ali Khan, played in
              Noor World so children can hear what an ayah means.
            </li>
            <li>
              Letter names in the Noorani Qaida (Alif, Ba, Ta…) read by{" "}
              <a href="https://commons.wikimedia.org/wiki/Special:ListFiles/Ruaa_GHAREEB">Ruaa GHAREEB</a>, via Wikimedia
              Commons (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), in the trimmed MP3
              copies made by <a href="https://amalkit.com/arabic-alphabet">AmalKit</a> under the same licence. A real
              person&apos;s voice, never text-to-speech.
            </li>
            <li>
              Prayer-time adhan recording:{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg">Beautiful adhan</a> by Adam-synagda
              via Wikimedia Commons (<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>, public
              domain). A real person&apos;s voice, never text-to-speech.
            </li>
            <li>
              The 99 names recited in one recording:{" "}
              <a href="https://www.youtube.com/watch?v=ta_tTZrarE0">&ldquo;Asma-ul-Husna (99 Names of Allah)&rdquo;</a>{" "}
              by <a href="https://www.youtube.com/@eAlimvideo">eAlim</a>, played in YouTube&apos;s own player on the names
              page. The recording stays with eAlim; the App does not copy it.
            </li>
            <li>
              <a href="https://qaf.ai">Qaf</a>: search across classical books of tafsir, hadith and fiqh. Passages are
              shown unaltered and untranslated.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="tools" title="Credits: software and tools">
          <ul>
            <li>
              <a href="https://github.com/batoulapps/adhan-js">Adhan</a> by Batoul Apps (MIT): prayer times and the Qibla
              direction.
            </li>
            <li>Next.js, React, Tailwind CSS, Zod, Supabase and Upstash, each under its own licence.</li>
            <li>Phosphor Icons (MIT). Fonts: Amiri Quran, Cormorant Garamond, Montserrat and Noto Nastaliq Urdu (SIL OFL).</li>
            <li>
              <a href="https://www.thrivedesk.com">ThriveDesk</a> (BuildGood perk): the &ldquo;Help and feedback&rdquo;
              live chat on grown-up pages, answered by our team only (its AI agent is switched off). Not shown in Noor
              World or Asaan mode.
            </li>
            <li>
              AI tools: Claude Code (Anthropic) and Replit Agent helped write and review the app&apos;s code and interface
              text. They were not used to produce any Quran, hadith, tafsir or religious ruling.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="contact" title="Contact">
          <p>Found a mistake, especially in religious content? Please tell us and we will fix it quickly.</p>
          <ContactBlock />
          <p>
            <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Use</Link>
          </p>
        </LegalSection>
      </div>
    </PageTransition>
  );
}
