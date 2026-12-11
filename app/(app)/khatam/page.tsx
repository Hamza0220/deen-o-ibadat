import Link from "next/link";
import { PlusIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { MyKhatams } from "@/components/khatam/MyKhatams";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = {
  title: "Family khatam",
  description: "Read the whole Quran together: share one link, and each person takes a juz.",
};

const STEPS = [
  ["Start", "Give your khatam a name. You get a link to share."],
  ["Share", "Send the link to family and friends on WhatsApp or any app."],
  ["Take a juz", "Each person takes a free juz with their first name."],
  ["Mark it read", "When the 30 pieces of the ring are gold, the khatam is complete."],
] as const;

/** Family khatam: one shared link, 30 juz, everyone sees who reads what. Separate from the personal tracker. */
export default function KhatamPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Family khatam · مل کر ختم"
        title="Read the whole Quran together"
        subtitle="Start a khatam, share one link, and let each person take a juz. Everyone sees the ring fill as the juz are read."
      />

      <ol className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="neu-raised p-5">
            <span className="metal-gold grid size-9 place-items-center rounded-full text-sm font-semibold">{i + 1}</span>
            <p className="mt-3 font-semibold">{title}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{text}</p>
          </li>
        ))}
      </ol>

      <Link
        href="/khatam/new"
        className="metal-gold inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-6 font-semibold"
      >
        <PlusIcon size={18} weight="bold" aria-hidden />
        Start a family khatam
      </Link>

      <section aria-labelledby="mine-title" className="mt-10">
        <h2 id="mine-title" className="font-display-tight mb-4 text-2xl font-semibold">
          My khatams{" "}
          <span lang="ur" className="urdu-text text-xl font-normal text-muted">
            میرے ختم
          </span>
        </h2>
        <MyKhatams />
      </section>

      <p className="mt-10 text-xs leading-5 text-muted">
        Only the khatam&apos;s name and first names are stored, for adults. Your own reading is in{" "}
        <Link href="/tracker" className="underline underline-offset-4">
          Khatam and fasts
        </Link>
        , which stays on this device.
      </p>
    </PageTransition>
  );
}
