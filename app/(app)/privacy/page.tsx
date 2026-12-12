import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactBlock, LegalSection } from "@/components/ui/LegalSection";
import { SITE } from "@/lib/site";

export const metadata = { title: "Privacy Policy" };

/**
 * Privacy Policy. Follows the Quran Foundation Developer Privacy Policy
 * requirements (api-docs.quran.foundation/legal/developer-privacy) and
 * describes what the code actually does. Update it whenever data handling changes.
 */
export default function PrivacyPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow={`Effective ${SITE.policyDate}`}
        title="Privacy Policy"
        subtitle="Short version: most of what you do stays on your phone. We collect very little, never sell it and never use it for ads."
      />

      <div className="mx-auto grid max-w-3xl gap-6">
        <section aria-label="خلاصہ" className="neu-inset p-6">
          <p lang="ur" dir="rtl" className="urdu-text text-lg">
            خلاصہ: آپ کی ترتیبات، بُک مارک، تسبیح، ختم اور روزوں کا ریکارڈ اور آپ کی جگہ صرف آپ کے فون میں رہتے ہیں۔ صرف
            وہی چیز ہمارے سرور پر جاتی ہے جو آپ خود بھیجیں، جیسے سوال یا افطار میں شرکت۔ ہم کوئی ڈیٹا نہ بیچتے ہیں نہ اشتہار
            کے لیے استعمال کرتے ہیں۔
          </p>
        </section>

        <LegalSection id="who" title="1. Who we are">
          <p>
            {SITE.name} (&ldquo;the App&rdquo;) is a free Ramadan and Quran web app made by {SITE.team} ({SITE.city}) for
            the BuildGood Ramadan Global Buildathon 2026. It has no ads and no paid features.
          </p>
          <p>
            The App uses the Quran Foundation APIs to show Quran text, translations, tafsir, word meanings and
            recitation, the same content that powers Quran.com and QuranReflect. It is an independent app, not an
            official app of Quran Foundation, Quran.com or QuranReflect.
          </p>
        </LegalSection>

        <LegalSection id="device" title="2. What stays on your device">
          <p>
            These are saved only in your browser&apos;s storage on your own device. They are never sent to our servers,
            and you can delete them at any time with{" "}
            <Link href="/settings#clear-data">Settings → Clear my data on this device</Link>:
          </p>
          <ul>
            <li>Theme, text size, translation language and mushaf display choices.</li>
            <li>The last page you read and your bookmarks.</li>
            <li>Tasbeeh counts, khatam progress, Ramadan fasts and your taraweeh start date.</li>
            <li>
              Family profiles (a name or nickname and an icon, with no account or password) and each child&apos;s Noor
              World progress.
            </li>
            <li>
              Your place for prayer times: a city you choose, or your location rounded to about 1 km. Prayer times and the
              Qibla are calculated on your device. Your location is never sent to us.
            </li>
            <li>
              Offline cache and optional backup files: pages and mushaf fonts you open are cached in your browser for at
              most 7 days so you can read offline, and are removed when you clear device data. If you download a JSON
              backup of your settings and records, that file stays on your device and is never sent to our servers.
            </li>
          </ul>
          <p>
            Quran text and other public content are fetched from Quran Foundation by our server. No personal data about
            you is sent to Quran Foundation to do this.
          </p>
        </LegalSection>

        <LegalSection id="online" title="3. What we store online, and why">
          <p>Only when you choose to use these features, and only what is listed:</p>
          <ul>
            <li>
              <strong>Ask a question:</strong> your question (10 to 500 characters), an optional first name and an
              optional night number, so a volunteer teacher can answer it. Answered questions are shown publicly with
              the answer. Please do not include contact details or private information.
            </li>
            <li>
              <strong>Iftar planning:</strong> the event title, date, time, general area and headcount; and for each
              sign-up an optional first name, the food you bring, the number of plates and an optional short note, so the
              group can organise the meal. The organiser&apos;s private admin link is stored only as a one-way hash.
            </li>
            <li>
              <strong>Volunteer teachers:</strong> a display name and teacher type. Passcodes and sign-in sessions are
              stored only as one-way hashes.
            </li>
            <li>
              <strong>Reports:</strong> what you reported and your reason, so we can review it.
            </li>
            <li>
              <strong>Abuse protection:</strong> to limit how often forms can be sent, we keep a one-way, salted hash of
              your IP address for at most one hour. The IP address itself is never stored or logged.
            </li>
            <li>
              <strong>Library search:</strong> the words you type into the classical library search are sent to Qaf
              (qaf.ai) to find passages. No name or other identity is sent with them.
            </li>
          </ul>
          <p>We do not use analytics, tracking cookies or advertising tools.</p>
        </LegalSection>

        <LegalSection id="sensitive" title="4. Religious information is sensitive">
          <p>
            Information about a person&apos;s faith and religious practice is sensitive personal data under the GDPR
            and many other privacy laws, and deserves stronger protection. That is why your worship records (tasbeeh,
            khatam, fasts, bookmarks) never leave your device.
          </p>
          <p>
            A question or an iftar sign-up is sent only when you deliberately press &ldquo;Send&rdquo; or &ldquo;Sign
            up&rdquo; after reading what will be shared. Nothing is collected in the background.
          </p>
        </LegalSection>

        <LegalSection id="never" title="5. What we will never do">
          <ul>
            <li>Build advertising profiles or show ads.</li>
            <li>Sell, rent, mine or repurpose your data beyond the features described above.</li>
            <li>Use your questions or other content to train AI models.</li>
          </ul>
        </LegalSection>

        <LegalSection id="processors" title="6. Services that handle data for us">
          <ul>
            <li>
              Vercel: hosts the App. <a href="https://vercel.com/legal/privacy-policy">Privacy policy</a>
            </li>
            <li>
              Supabase: database for questions, iftar events and sign-ups.{" "}
              <a href="https://supabase.com/privacy">Privacy policy</a>
            </li>
            <li>
              Upstash: short-lived cache and the hashed abuse-protection counters.{" "}
              <a href="https://upstash.com/trust/privacy.pdf">Privacy policy</a>
            </li>
            <li>
              ThriveDesk: the &ldquo;Help and feedback&rdquo; chat on grown-up pages. If you open it and write to us, your
              messages (and anything you choose to type, such as a name or email) go to ThriveDesk so our team can reply.
              Replies come from people, never from AI. The chat is not shown in Noor World or Asaan mode.{" "}
              <a href="https://www.thrivedesk.com/our/privacy/">Privacy policy</a>
            </li>
            <li>
              YouTube: the Asma-ul-Husna video on the names page. Nothing loads from YouTube until you press its play
              button; then it plays from youtube-nocookie.com, YouTube&apos;s privacy-enhanced player.{" "}
              <a href="https://policies.google.com/privacy">Privacy policy (Google)</a>
            </li>
            <li>
              Quran Foundation: Quran content, fonts and recitation audio (your browser loads fonts and audio from its
              servers). <a href="https://quran.com/privacy">Privacy policy (Quran.com)</a>
            </li>
            <li>
              Qaf: classical library search. <a href="https://qaf.ai">qaf.ai</a>
            </li>
            <li>
              jsDelivr: delivers the hadith collection our server reads.{" "}
              <a href="https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net">Privacy policy</a>
            </li>
          </ul>
          <p>
            Each provider processes data under its own published terms and data processing agreement. They may not
            misuse any data, and the Quran text and other Quran Foundation content must be respected and never altered.
          </p>
        </LegalSection>

        <LegalSection id="security" title="7. How we protect data">
          <ul>
            <li>All traffic uses HTTPS (TLS). The database is encrypted at rest by Supabase.</li>
            <li>
              Only the App&apos;s server can read or write the database; secret keys are never sent to your browser.
              Access to the hosting and database accounts is limited to the team.
            </li>
            <li>Secret keys are rotated at least every 90 days, and at once if a leak is suspected.</li>
            <li>We respond to any security incident within 24 hours.</li>
          </ul>
          <p>These practices follow Quran Foundation Security Rule 6.9.</p>
        </LegalSection>

        <LegalSection id="rights" title="8. Your rights and choices">
          <ul>
            <li>
              Data on your device: delete it yourself with{" "}
              <Link href="/settings#clear-data">Settings → Clear my data on this device</Link>.
            </li>
            <li>
              Data stored online: email us to get a copy, correct it or delete it. Tell us which question or iftar it is
              (the text, date or link) so we can find it, because the App has no accounts.
            </li>
            <li>
              The App never asks you to sign in with a Quran Foundation or Quran.com account, so it holds no access
              tokens to your account and there is nothing to revoke.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="retention" title="9. How long we keep data">
          <ul>
            <li>Questions, answers, iftar events and sign-ups are kept while they are useful for the feature.</li>
            <li>When you ask us to delete something, we delete it from the live database within 30 days.</li>
            <li>Any copy in backups is wiped within 90 days.</li>
            <li>Hashed abuse-protection counters expire within one hour; cached public content within 7 days.</li>
          </ul>
        </LegalSection>

        <LegalSection id="children" title="10. Children">
          <p>
            The App is not directed at children under 13, and we do not knowingly collect personal data from anyone
            under 18. Please do not send a question or sign up for an iftar if you are under 18; ask a parent or
            guardian to do it. If we learn that we have data from someone under 18, we delete it. Parents are welcome to
            read the Quran with their children in the App: nothing is collected while reading. Noor World, the
            children&apos;s section, collects nothing either: a child&apos;s profile and progress are kept only on your
            device.
          </p>
        </LegalSection>

        <LegalSection id="transfers" title="11. International transfers">
          <p>
            Our providers may process data outside your country. We hold all data to the GDPR standard wherever it is
            processed and rely on safeguards such as the EU Standard Contractual Clauses included in our providers&apos;
            data processing agreements. We are responsible for following the data protection laws that apply where our
            users live.
          </p>
        </LegalSection>

        <LegalSection id="changes" title="12. Changes and contact">
          <p>
            If we make an important change, we will show a notice in the App and update the effective date at the top of
            this page.
          </p>
          <p>We answer every privacy question within 30 days:</p>
          <ContactBlock />
          <p>
            See also the <Link href="/terms">Terms of Use</Link> and <Link href="/about">About and credits</Link>.
          </p>
        </LegalSection>
      </div>
    </PageTransition>
  );
}
