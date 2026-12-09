import type { ReactNode } from "react";
import { SourcedHadith } from "@/components/hadith/SourcedHadith";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { getHadith, type HadithCollection } from "@/lib/hadith";
import { getVerses } from "@/lib/quran/verses";

/**
 * Why zakat is given, what the sources say about withholding it, and what they say about fitrana. Interface words
 * are ours; the ayat and the hadith are fetched from Quran Foundation and the Hadith API and shown unaltered with
 * their gradings. The order is on purpose: the reward first, then the warning, then the open door of Allah's
 * mercy. Please have this reviewed by a scholar before launch.
 */

type Ref = { collection: HadithCollection; number: number };

async function load(ayat: string[], hadith: Ref[]) {
  const [verses, hadiths] = await Promise.all([
    ayat.length ? getVerses(ayat).catch(() => []) : Promise.resolve([]),
    Promise.all(hadith.map((r) => getHadith(r.collection, r.number).catch(() => null))),
  ]);
  return { verses, hadiths };
}

function Block({
  id,
  title,
  urdu,
  intro,
  tone,
  children,
}: {
  id: string;
  title: string;
  urdu: string;
  intro: string;
  tone?: "warm" | "plain";
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <h2 id={`${id}-title`} className="font-display-tight text-3xl font-semibold">
        {title}{" "}
        <span lang="ur" dir="rtl" className="urdu-text text-2xl font-normal text-muted">
          {urdu}
        </span>
      </h2>
      <p className="mb-5 mt-1 max-w-3xl text-muted">{intro}</p>
      <div className={tone === "warm" ? "rounded-[var(--radius-card)] bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] p-3 sm:p-5" : ""}>
        {children}
      </div>
    </section>
  );
}

function Failed() {
  return <p className="neu-inset p-6 text-sm text-muted">This section could not be loaded. Please try again.</p>;
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 lg:grid-cols-2 lg:items-start">{children}</div>;
}

/** The good that zakat brings */
export async function ZakatBenefits() {
  const { verses, hadiths } = await load(["9:103", "2:277", "30:39"], [
    { collection: "bukhari", number: 1410 },
    { collection: "bukhari", number: 1397 },
  ]);
  return (
    <Block
      id="benefits"
      title="What zakat gives you"
      urdu="زکوٰۃ دینے کے فائدے"
      intro="Purity, growth and reward: in the words of the Quran and the Prophet ﷺ."
    >
      {verses.length === 0 && !hadiths.some(Boolean) ? (
        <Failed />
      ) : (
        <Grid>
          {verses.map((v) => (
            <AyahBlock key={v.key} verse={v} />
          ))}
          {hadiths.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
        </Grid>
      )}
    </Block>
  );
}

/** What the sources say about withholding it, with the open door of mercy after */
export async function ZakatWithheld() {
  const { verses, hadiths } = await load(["9:34", "9:35", "3:180", "39:53"], [
    { collection: "bukhari", number: 1403 },
    { collection: "bukhari", number: 1402 },
  ]);
  const mercy = verses.find((v) => v.key === "39:53");
  const warnings = verses.filter((v) => v.key !== "39:53");
  return (
    <Block
      id="withheld"
      title="If zakat is withheld"
      urdu="زکوٰۃ نہ دینے کا نقصان"
      intro="The sources speak strongly about this, so it is shown exactly as it is. Read it to pay what is owed, and then read the last ayah: Allah's mercy is open."
      tone="warm"
    >
      {verses.length === 0 && !hadiths.some(Boolean) ? (
        <Failed />
      ) : (
        <div className="grid gap-6">
          <Grid>
            {warnings.map((v) => (
              <AyahBlock key={v.key} verse={v} />
            ))}
            {hadiths.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}
          </Grid>
          {mercy && (
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">The door is open</h3>
              <AyahBlock verse={mercy} />
            </div>
          )}
        </div>
      )}
    </Block>
  );
}

/** Is fitrana obligatory, when, and what the hadith say if it is late */
export async function FitranaObligation() {
  const { hadiths } = await load([], [
    { collection: "bukhari", number: 1503 },
    { collection: "abudawud", number: 1609 },
  ]);
  return (
    <Block
      id="fitrana-ruling"
      title="Is fitrana obligatory?"
      urdu="کیا فطرانہ لازم ہے؟"
      intro="The Prophet ﷺ enjoined it on every Muslim, and set when it is to be paid. Here are the two hadith, with what each says about the time and about being late."
    >
      {!hadiths.some(Boolean) ? (
        <Failed />
      ) : (
        <div className="grid gap-5">
          <Grid>{hadiths.map((h) => (h ? <SourcedHadith key={`${h.collection}${h.number}`} hadith={h} /> : null))}</Grid>
          <ul className="max-w-3xl list-disc space-y-2 ps-5 text-sm leading-6">
            <li>
              The first hadith uses the word <em>enjoined</em>, and scholars of the schools therefore treat fitrana as
              obligatory on the Muslim who has food beyond what he and his family need for Eid.
            </li>
            <li>
              The second says it is a purification for the one who fasted, and that paid before the Eid prayer it is
              accepted as zakat, and after it, as ordinary sadaqah.
            </li>
            <li>
              If it was missed, scholars generally say to pay it as soon as you can. Ask your imam about your case.
            </li>
          </ul>
        </div>
      )}
    </Block>
  );
}
