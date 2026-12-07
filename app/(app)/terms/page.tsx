import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactBlock, LegalSection } from "@/components/ui/LegalSection";
import { SITE } from "@/lib/site";

export const metadata = { title: "Terms of Use" };

/** Terms of Use (required by the Quran Foundation Developer Terms). */
export default function TermsPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow={`Effective ${SITE.policyDate}`}
        title="Terms of Use"
        subtitle="Plain rules for a free app: what it gives you, what it is not, and how to use it respectfully."
      />

      <div className="mx-auto grid max-w-3xl gap-6">
        <LegalSection id="agree" title="1. Using the App">
          <p>
            By using {SITE.name} (&ldquo;the App&rdquo;), made by {SITE.team}, you agree to these terms and to our{" "}
            <Link href="/privacy">Privacy Policy</Link>. The App is free, has no ads, and takes no payments or
            donations.
          </p>
        </LegalSection>

        <LegalSection id="religious" title="2. Religious content">
          <ul>
            <li>
              Quran text, translations, tafsir, word meanings and recitation come from Quran Foundation. Hadith come from
              the collections named on each page. They are shown unaltered, with their source.
            </li>
            <li>
              We never use AI to write, translate, summarise or explain Quran, hadith, tafsir or religious rulings.
            </li>
            <li>
              Nothing in the App is a fatwa. Answers from volunteer teachers are their own short guidance. For a ruling
              on your situation, ask a qualified scholar you trust.
            </li>
            <li>
              Prayer, sehri and iftar times are calculated from your location and the method you choose. They can
              differ by a few minutes from your local mosque; follow your mosque when in doubt, and keep a margin for
              sehri. The Qibla direction depends on your phone&apos;s compass, which metal and magnets can disturb.
            </li>
          </ul>
        </LegalSection>

        <LegalSection id="conduct" title="3. Be respectful">
          <ul>
            <li>Ask sincere questions and write kindly. No abuse, hate, spam or mockery of any faith.</li>
            <li>Do not post phone numbers, emails, home addresses or anyone&apos;s private details.</li>
            <li>Do not send a question or sign up for an iftar if you are under 18.</li>
            <li>
              Do not try to break, overload or scrape the App. We may hide content or block abuse to keep the App safe.
            </li>
            <li>If you see something wrong or harmful, please use the Report button.</li>
          </ul>
        </LegalSection>

        <LegalSection id="iftar" title="4. Iftar gatherings">
          <p>
            The App only helps a group decide who brings what. The organiser is responsible for the gathering, including
            the place, food safety and allergies. The App never handles money.
          </p>
        </LegalSection>

        <LegalSection id="content" title="5. Content and licences">
          <ul>
            <li>
              Quran Foundation content is used under the{" "}
              <a href="https://api-docs.quran.foundation/legal/developer-terms/">Quran Foundation Developer Terms</a>. Do
              not copy it out of the App in bulk or redistribute it; use Quran Foundation&apos;s own services for that.
            </li>
            <li>
              Every other source (hadith collections, library passages, the 13-line mushaf layout, fonts and code
              libraries) is credited on the <Link href="/about">About and credits</Link> page and remains under its own
              licence.
            </li>
            <li>Questions and answers you write stay yours; you allow us to show them in the App.</li>
          </ul>
        </LegalSection>

        <LegalSection id="warranty" title="6. No warranty">
          <p>
            We work hard to keep the App accurate and available, but it is provided &ldquo;as is&rdquo;, without
            warranties. To the extent the law allows, {SITE.team} is not liable for losses from using the App or from it
            being unavailable. If you find a mistake, especially in religious content, please tell us and we will fix it
            quickly.
          </p>
        </LegalSection>

        <LegalSection id="changes" title="7. Changes and contact">
          <p>
            We may update these terms. Important changes will be shown in the App, and the effective date above will
            change. Questions about these terms:
          </p>
          <ContactBlock />
        </LegalSection>
      </div>
    </PageTransition>
  );
}
