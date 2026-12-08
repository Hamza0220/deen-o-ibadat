import Link from "next/link";
import {
  CalendarBlankIcon,
  CalendarCheckIcon,
  ClockIcon,
  ForkKnifeIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  LampIcon,
  MicrophoneStageIcon,
} from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { RamadanCountdown } from "@/components/ramadan/RamadanCountdown";

export const metadata = {
  title: "Ramadan welcome",
  description: "A countdown to the first night of Ramadan 1448, and everything to get ready in one place.",
};

/** Getting ready: links into the app, in the order a family might do them. Interface words only, no rulings. */
const PREPARE = [
  {
    href: "/tonight",
    Icon: CalendarBlankIcon,
    en: "Set your first night",
    ur: "پہلی رات کی تاریخ",
    text: "Tell the app when Taraweeh starts where you live, so Tonight opens the right juz each night.",
  },
  {
    href: "/tonight",
    Icon: MicrophoneStageIcon,
    en: "Choose your reciter",
    ur: "اپنے قاری کا انتخاب",
    text: "Mishary al-Afasy, Abdur-Rahman as-Sudais, al-Husary and more. Your choice is kept on this device.",
  },
  {
    href: "/tracker",
    Icon: CalendarCheckIcon,
    en: "Plan your khatam",
    ur: "ختم کا منصوبہ",
    text: "Keep track of the juz you read and the fasts you keep, gently and without pressure.",
  },
  {
    href: "/prayer",
    Icon: ClockIcon,
    en: "Sehri and Iftar times",
    ur: "سحری اور افطار",
    text: "Prayer times for where you are, with Sehri and Iftar for each day.",
  },
  {
    href: "/kids",
    Icon: LampIcon,
    en: "Bring the children",
    ur: "بچوں کو ساتھ لیں",
    text: "Noor World: the first ayat, the letters, qirat and namaz, one small step at a time.",
  },
  {
    href: "/duas",
    Icon: HandsPrayingIcon,
    en: "Duas and adhkar",
    ur: "دعائیں اور اذکار",
    text: "From the Quran and Sahih al-Bukhari, shown as written in the source.",
  },
  {
    href: "/zakat",
    Icon: HandCoinsIcon,
    en: "Zakat and fitrana",
    ur: "زکوٰۃ اور فطرانہ",
    text: "Work out what to give before Eid, then confirm the amounts with a scholar you trust.",
  },
  {
    href: "/iftar",
    Icon: ForkKnifeIcon,
    en: "Share an iftar",
    ur: "افطار بانٹیں",
    text: "Offer or find an iftar table in your community.",
  },
] as const;

/** Ramadan welcome: the countdown to the first night, then a calm list of ways to get ready. */
export default function RamadanPage() {
  return (
    <PageTransition>
      <RamadanCountdown variant="hero" />

      <section id="prepare" aria-labelledby="prepare-title" className="scroll-mt-24 pt-10">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Get ready</p>
            <h2 id="prepare-title" className="font-display-tight mt-1 text-2xl font-semibold sm:text-3xl">
              Welcome Ramadan, one step at a time
            </h2>
          </div>
          <p lang="ur" className="urdu-text text-xl text-muted">
            رمضان کی تیاری، قدم بہ قدم
          </p>
        </div>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PREPARE.map(({ href, Icon, en, ur, text }, index) => (
            <li key={en}>
              <Link href={href} className="neu-raised-sm neu-press group flex h-full flex-col gap-3 rounded-2xl p-5">
                <span className="flex items-center justify-between">
                  <span className="metal-gold grid h-11 w-11 place-items-center rounded-xl">
                    <Icon size={22} aria-hidden />
                  </span>
                  <span className="font-display-tight text-2xl font-semibold tabular-nums text-muted/50" aria-hidden>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="font-semibold leading-snug">
                  {en}
                  <span lang="ur" className="urdu-text block text-base font-normal text-muted">
                    {ur}
                  </span>
                </span>
                <span className="text-sm leading-6 text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-center text-xs leading-5 text-muted">
          The start of Ramadan depends on the moon sighting where you live. The dates here are an estimate until you set
          your own on the Tonight page. Your date stays on this device.
        </p>
      </section>
    </PageTransition>
  );
}
