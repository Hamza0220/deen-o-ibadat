import Link from "next/link";
import { RamadanCountdown } from "@/components/ramadan/RamadanCountdown";
import type { ReactNode } from "react";
import {
  ArrowRightIcon,
  BuildingsIcon,
  StarFourIcon,
  BookmarkSimpleIcon,
  BookOpenTextIcon,
  CalendarCheckIcon,
  CalendarDotsIcon,
  ChatsCircleIcon,
  CheckIcon,
  ClockIcon,
  CompassIcon,
  FootprintsIcon,
  ForkKnifeIcon,
  HandCoinsIcon,
  HandsPrayingIcon,
  HandTapIcon,
  HeadphonesIcon,
  HeartIcon,
  LampIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  MedalIcon,
  MicrophoneStageIcon,
  MoonStarsIcon,
  MosqueIcon,
  ScrollIcon,
  SealCheckIcon,
  ShieldCheckIcon,
  SparkleIcon,
  SunHorizonIcon,
  TextAaIcon,
  TranslateIcon,
  UsersFourIcon,
  UsersThreeIcon,
  WaveformIcon,
} from "@phosphor-icons/react/ssr";
import { Logo } from "@/components/brand/Logo";
import { KhatamRing } from "@/components/khatam/KhatamRing";
import { LandingListen } from "@/components/landing/LandingListen";
import { Stars } from "@/components/kids/Scenery";
import { SupportChat } from "@/components/support/SupportChat";
import { Siraj } from "@/components/kids/Siraj";
import { ProfileAvatar } from "@/components/profiles/ProfileAvatar";
import { AyahBlock } from "@/components/quran/AyahBlock";
import { Button } from "@/components/ui/Button";
import { IconBadge } from "@/components/ui/IconBadge";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { getRecitationRange } from "@/lib/quran/recitation";
import { RECITER } from "@/lib/quran/tonight";
import { getVerses, type Verse } from "@/lib/quran/verses";

/* ---------------------------------------------------------------------
   Landing page: ONE continuous story in light "dawn" colours.
   Hero = Breathe-style layout + Quran.com-style ayah backdrop.
   Each full-screen panel = a real problem, our answer, and a related ayah: Taraweeh first, then the
   Quran, daily worship, community, Noor World for children and family profiles, all in the same flow.
   All Quran text comes from the API (never typed by hand).
   --------------------------------------------------------------------- */

// Keys chosen for their meaning; the text itself always comes from the source.
const HERO_KEYS = ["97:1", "97:2", "97:3", "97:4", "97:5"]; // Surah Al-Qadr
const STORY_KEYS = {
  reflect: "38:29",
  capacity: "2:286",
  ease: "94:5",
  feeding: "76:8",
  askKnowledge: "16:43",
  preserved: "15:9",
  ramadan: "2:185",
  easyQuran: "54:17",
  prayerTimes: "4:103",
  read: "96:1",
  family: "25:74",
  qadr: "97:3",
  zakat: "9:103",
  itikaf: "2:187",
  parents: "17:24",
  recite: "35:29",
  goodDeeds: "99:7",
} as const;

export default async function LandingPage() {
  const storyKeys = Object.values(STORY_KEYS);
  const [hero, story, heroAudio, storyAudio] = await Promise.all([
    getVerses(HERO_KEYS),
    getVerses(storyKeys),
    // Human recitation (Quran Foundation, one file per ayah). A failed fetch only hides the Listen button.
    getRecitationRange(HERO_KEYS[0], HERO_KEYS[HERO_KEYS.length - 1]).catch(() => []),
    Promise.all(storyKeys.map((key) => getRecitationRange(key, key).catch(() => []))),
  ]);
  const byKey = new Map(story.map((v) => [v.key, v]));
  const v = (key: string) => byKey.get(key);
  const audioByKey = new Map<string, string[]>(storyKeys.map((key, i) => [key, storyAudio[i].map((r) => r.url)]));
  const a = (key: string) => audioByKey.get(key) ?? [];
  const heroUrls = heroAudio.map((r) => r.url);

  return (
    <div className="dawn-page min-h-svh pb-24 md:pb-0">
      <a
        href="#story"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-raised focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <TopNav />
      <Hero backdrop={hero} listen={heroUrls} />

      {/* The welcome to Ramadan: a countdown to the first night (on the device, no data sent) */}
      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
        <RamadanCountdown variant="band" />
      </div>

      <main id="story">
        <Story
          eyebrow="Taraweeh"
          icon={<MoonStarsIcon size={26} weight="light" />}
          title={<>&ldquo;I&apos;m just pretending to pray.&rdquo;</>}
          problem="Words of a Reddit user, and of many others every Ramadan: standing for an hour without understanding the recitation."
          answer="Before Taraweeh, a three-minute brief of tonight's portion: the themes, the key ayat with their sources, the names and stories to listen for, and the words you will hear most often, with their meanings. Then put the phone away and pray."
          visual={
            <MockLink href="/tonight" label="Open tonight's brief">
              <TonightMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.reflect)}
          listen={a(STORY_KEYS.reflect)}
          action={{ href: "/tonight", label: "Open tonight's brief" }}
        />
        <Story
          reverse
          eyebrow="Tired and busy"
          icon={<HeadphonesIcon size={26} weight="light" />}
          title="Too tired to read? Listen."
          problem="Sehri, work, a long commute, iftar to prepare. Many people say they have no energy left to sit and read."
          answer="Every brief has an audio version with a transcript, for the bus, the kitchen, or the walk to the masjid."
          visual={
            <MockLink href="/tonight" label="Open tonight's audio brief">
              <AudioMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.capacity)}
          listen={a(STORY_KEYS.capacity)}
          action={{ href: "/tonight", label: "Listen to tonight's brief" }}
        />
        <Story
          eyebrow="No guilt"
          icon={<CalendarCheckIcon size={26} weight="light" />}
          title="Missed a night? Catch up in two minutes."
          problem="Falling behind turns into guilt, and guilt makes it harder to start again."
          answer="No streaks, no points, no red marks. A calm map of the thirty nights and a two-minute catch-up whenever you return."
          visual={
            <MockLink href="/tracker" label="See your nights and fasts">
              <NightsMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.ease)}
          listen={a(STORY_KEYS.ease)}
          action={{ href: "/tracker", label: "See your nights and fasts" }}
        />
        <Story
          id="quran"
          reverse
          eyebrow="The Quran"
          icon={<BookOpenTextIcon size={26} weight="light" />}
          title="The whole Quran, in a language you understand."
          problem="An ayah you half-remember and can't find. A mushaf you can read but not follow."
          answer="A full mushaf with Urdu and English translation, recitation with the words lighting up, bookmarks, and search in Urdu, Arabic or English."
          visual={<QuranMock />}
          verse={v(STORY_KEYS.easyQuran)}
          listen={a(STORY_KEYS.easyQuran)}
          action={{ href: "/quran", label: "Open the Quran" }}
        />
        <Story
          id="daily"
          eyebrow="Every day"
          icon={<SunHorizonIcon size={26} weight="light" />}
          title="Every prayer, every day, in one calm place."
          problem="Prayer times in one app, the qibla in another, a tasbeeh counter in a third, and ads in all of them."
          answer="Prayer, Sehri and Iftar times for your city, the qibla, the Islamic calendar, tasbeeh, duas from the Quran and Sahih al-Bukhari, the 99 Names, a daily hadith, khatam and fasts, missed fasts and fidya, zakat, Eid, and links to official health guidance. One app, no ads."
          visual={<DailyMock />}
          verse={v(STORY_KEYS.prayerTimes)}
          listen={a(STORY_KEYS.prayerTimes)}
          action={{ href: "/more", label: "See every tool" }}
        />
        <Story
          id="asaan"
          reverse
          eyebrow="Asaan mode · for elders"
          icon={<TextAaIcon size={26} weight="light" />}
          title="Large text, five big buttons."
          problem="Small text, crowded screens and tiny icons keep many grandparents away from apps they would love to use."
          answer="Asaan mode is its own simple screen: prayer times, Sehri and Iftar, the Quran one ayah at a time with continuous recitation, a tasbeeh counter and duas, all in large Urdu and English. One switch in Settings opens it on start."
          visual={<AsaanMock />}
          verse={v(STORY_KEYS.parents)}
          listen={a(STORY_KEYS.parents)}
          action={{ href: "/asaan", label: "Open Asaan mode" }}
        />
        <Story
          id="nights"
          reverse
          eyebrow="Ramadan nights"
          icon={<StarFourIcon size={26} weight="light" />}
          title="Know which night is Laylat al-Qadr to look for."
          problem="The three tens, the odd nights, Shab-e-Barat and what to say on them are scattered across a dozen websites, and not all of them say how strong the narration is."
          answer="The thirty nights in three colours, with the date of each odd night of the last ten, the dua of Laylat al-Qadr, and the middle night of Sha'ban. Every ayah and hadith is shown from its source, with the scholars' gradings."
          visual={
            <MockLink href="/nights" label="See the Ramadan nights">
              <NightsGuideMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.qadr)}
          listen={a(STORY_KEYS.qadr)}
          action={{ href: "/nights", label: "See the nights" }}
        />
        <Story
          id="giving"
          eyebrow="Zakat and fitrana"
          icon={<HandCoinsIcon size={26} weight="light" />}
          title="Give what is due, and know why."
          problem="Gold but no silver? Only savings? Fitrana for a whole household? Most calculators assume one kind of wealth, and few say what the Quran and the Sunnah say about giving and withholding."
          answer="A zakat calculator that works for gold, silver, cash and goods in any mix, a fitrana calculator, and the ayat and hadith on what zakat gives you, what withholding it means, and why fitrana is enjoined, each cited. We never take or move money."
          visual={
            <MockLink href="/zakat" label="Open the zakat calculator">
              <GivingMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.zakat)}
          listen={a(STORY_KEYS.zakat)}
          action={{ href: "/zakat", label: "Open the calculators" }}
        />
        <Story
          id="itikaf"
          reverse
          eyebrow="I'tikaf"
          icon={<BuildingsIcon size={26} weight="light" />}
          title="Find a mosque. See who is sitting."
          problem="I'tikaf is a quiet act, and it is hard to know which mosque nearby hosts it, or that others are sitting too."
          answer="A board where a mosque says it hosts I'tikaf and adults say they are sitting, by area and dates, with only a first name if they wish. Beside it, the virtue and the rules from the hadith."
          visual={
            <MockLink href="/itikaf" label="Open the I'tikaf board">
              <ItikafMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.itikaf)}
          listen={a(STORY_KEYS.itikaf)}
          action={{ href: "/itikaf", label: "Open the board" }}
        />
        <Story
          id="iftar"
          reverse
          eyebrow="Iftar Table"
          icon={<ForkKnifeIcon size={26} weight="light" />}
          title="No one should break their fast alone."
          problem="Community iftars end up with ten trays of rice and no dates, and some people quietly stay away."
          answer="Share one link. See who brings what, and keep extra plates that anyone can reserve, with no questions and no labels."
          visual={
            <MockLink href="/iftar" label="Open Iftar Table">
              <IftarMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.feeding)}
          listen={a(STORY_KEYS.feeding)}
          action={{ href: "/iftar", label: "Start an iftar table" }}
        />
        <Story
          id="khatam"
          eyebrow="Family khatam"
          icon={<UsersFourIcon size={26} weight="light" />}
          title="Read the whole Quran together."
          problem="A family wants to finish the Quran together in Ramadan, but who is reading which juz gets lost in a group chat."
          answer="Start a khatam and share one link. Each person takes a juz with their first name and marks it read, and everyone sees the ring of thirty fill with gold. Only first names are stored, for adults."
          visual={
            <MockLink href="/khatam" label="Open family khatam">
              <KhatamMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.recite)}
          listen={a(STORY_KEYS.recite)}
          action={{ href: "/khatam", label: "Start a family khatam" }}
        />
        <Story
          id="ask"
          eyebrow="Ask a Teacher"
          icon={<ChatsCircleIcon size={26} weight="light" />}
          title="Ask the people of knowledge."
          problem="A question comes up during the brief, and there is no one to ask."
          answer="Volunteer, vetted teachers answer questions about the recitation. For learning, not fatwas."
          visual={
            <MockLink href="/ask" label="Ask a teacher">
              <AskMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.askKnowledge)}
          listen={a(STORY_KEYS.askKnowledge)}
          action={{ href: "/ask", label: "Ask a question" }}
        />
        <Story
          id="kids"
          reverse
          eyebrow="Noor World · for children"
          icon={<LampIcon size={26} weight="light" />}
          title="A world of light, made for your children."
          problem="Children learn best one small step at a time, but most apps are loud, full of ads, or start far too far ahead."
          answer="Noor World is their own space, separate from the app: the first ayat, the Arabic letters, reciting with a Qari in tajweed colours, and how to pray, step by step from the hadith. Siraj the lantern guides them. A roza diary lights a star for every fast and unlocks badges, separately for each child, and there is no music and no ads."
          visual={
            <MockLink href="/kids" label="Open Noor World">
              <KidsMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.read)}
          listen={a(STORY_KEYS.read)}
          action={{ href: "/kids", label: "Open Noor World" }}
        />
        <Story
          id="nekiyan"
          eyebrow="Good deeds chart · for children"
          icon={<HeartIcon size={26} weight="light" />}
          title="A sticker for every good deed."
          problem="Children want to take part in Ramadan, and they love to see their effort add up."
          answer="Eight stickers a day, for Taraweeh, salah, reading and learning a surah, helping at iftar, sadqa, dua and kindness. A thirty-day board fills up through Ramadan and opens an Eid card. Each child has their own chart, kept on your device."
          visual={
            <MockLink href="/kids/nekiyan" label="Open the good deeds chart">
              <NekiyanMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.goodDeeds)}
          listen={a(STORY_KEYS.goodDeeds)}
          action={{ href: "/kids/nekiyan", label: "Open the chart" }}
        />
        <Story
          id="family"
          eyebrow="Family profiles"
          icon={<UsersThreeIcon size={26} weight="light" />}
          title="One phone, the whole family."
          problem="Parents and children share one device, and everyone's progress ends up mixed together."
          answer="Add a profile for each grown-up and child. Every child keeps their own Noor World journey. No accounts and no passwords: profiles stay on your device."
          visual={
            <MockLink href="/profiles" label="Set up family profiles">
              <FamilyMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.family)}
          listen={a(STORY_KEYS.family)}
          action={{ href: "/profiles", label: "Set up profiles" }}
        />
        <Story
          id="promise"
          reverse
          eyebrow="Our promise"
          icon={<ShieldCheckIcon size={26} weight="light" />}
          title="The words of Allah, handled with care."
          problem="Some apps mix translation with commentary, or show text that nobody checked."
          answer="Arabic comes unaltered from a verified source, is checked automatically, and every brief is reviewed by an alim. Every ayah has a “Report an error” button."
          visual={
            <MockLink href="/about" label="How we protect the text">
              <CareMock />
            </MockLink>
          }
          verse={v(STORY_KEYS.preserved)}
          listen={a(STORY_KEYS.preserved)}
          action={{ href: "/about", label: "How we protect the text" }}
        />
        <FinalCall verse={v(STORY_KEYS.ramadan)} listen={a(STORY_KEYS.ramadan)} />
      </main>

      <SiteFooter />
      <SupportChat />
      <MobileCta />
    </div>
  );
}

/* ------------------------------ Navigation ------------------------------ */

function TopNav() {
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-6">
      <nav
        aria-label="Main"
        className="glass mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full py-2 pl-3.5 pr-2 sm:pl-5"
      >
        <Link href="/" aria-label="Deen o Ibadat home" className="shrink-0 whitespace-nowrap rounded-full">
          <Logo />
        </Link>
        <ul className="hidden items-center gap-0.5 text-sm font-medium text-muted lg:flex">
          {[
            ["#story", "Taraweeh"],
            ["#quran", "Quran"],
            ["#daily", "Every day"],
            ["#nights", "Nights"],
            ["#giving", "Zakat"],
            ["#iftar", "Iftar Table"],
            ["#ask", "Ask a Teacher"],
            ["#family", "Family"],
          ].map(([href, label]) => (
            <li key={href}>
              <a href={href} className="rounded-full px-3 py-2 transition-colors hover:bg-raised hover:text-text">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {/* Noor World for children: its own highlighted entry, never hidden */}
          <a
            href="#kids"
            className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#0b1026,#3d2f72)] px-2.5 text-sm sm:px-3.5 font-semibold text-[#fff8e6] ring-1 ring-[#f5c451]/40 transition-transform hover:-translate-y-0.5"
          >
            <LampIcon size={18} weight="duotone" className="text-[#f5c451]" aria-hidden />
            Kids
          </a>
          <Button href="/dashboard" variant="gold" className="whitespace-nowrap rounded-full px-4 sm:px-5">
            Open<span className="hidden sm:inline"> app</span>
          </Button>
        </div>
      </nav>
    </header>
  );
}

/* --------------------------------- Hero --------------------------------- */

function Hero({ backdrop, listen }: { backdrop: Verse[]; listen: string[] }) {
  return (
    <section aria-labelledby="hero-title" className="relative flex min-h-svh flex-col overflow-hidden px-4 pt-28 sm:px-6">
      {/* Quran.com-style backdrop: Surah Al-Qadr, unaltered, very faint */}
      {backdrop.length > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4" aria-hidden="true">
          <p lang="ar" dir="rtl" translate="no" className="ayah-backdrop max-w-6xl text-[clamp(2.2rem,6.2vw,5.8rem)]">
            {backdrop.map((verse) => verse.textUthmani).join(" ")}
          </p>
        </div>
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center text-center">
        <p className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          <MoonStarsIcon size={16} weight="light" aria-hidden />
          Ramadan companion · Free
        </p>
        <h1
          id="hero-title"
          className="font-display-tight mt-7 max-w-3xl text-[clamp(3rem,7.5vw,6.2rem)] font-semibold text-balance"
        >
          Understand every night of <span className="text-accent">Taraweeh.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-muted text-pretty">
          Three minutes before you pray. Then put your phone away, stand with your imam, and recognise what you hear.
        </p>
        <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Button href="/dashboard" variant="gold" size="lg" className="rounded-full">
            Open tonight&apos;s brief
            <ArrowRightIcon size={18} weight="bold" aria-hidden />
          </Button>
          <Button href="#story" variant="glass" size="lg" className="rounded-full">
            See how it works
          </Button>
        </div>

        {/* Floating glass widgets (desktop), like the Breathe reference. Both work: the left one recites the
            surah in the backdrop, the right one opens tonight's brief. */}
        {listen.length > 0 && (
          <div className="float-slow absolute -left-16 top-[64%] hidden w-72 xl:block">
            <LandingListen urls={listen} label="Surah Al-Qadr" reciter={RECITER.name} variant="glass" />
          </div>
        )}
        <Link
          href="/tonight"
          aria-label="Open tonight's brief"
          className="float-slow absolute -right-16 top-[64%] hidden w-60 rounded-3xl [animation-delay:1.5s] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent xl:block"
        >
          <span className="glass block rounded-3xl p-4 text-left transition-transform hover:-translate-y-0.5" aria-hidden>
            <span className="block text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-accent">Tonight</span>
            <span className="font-display-tight mt-1 block text-2xl font-semibold">Tonight&apos;s brief</span>
            <span className="neu-inset mt-3 block h-2 overflow-hidden rounded-full">
              <span className="block h-full w-1/6 rounded-full bg-gradient-to-r from-[#e2b04a] to-[#b97f21]" />
            </span>
            <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-muted">
              Open it <ArrowRightIcon size={12} weight="bold" />
            </span>
          </span>
        </Link>
      </div>

      {/* Stats bar */}
      <div className="relative z-10 mx-auto mb-8 mt-12 w-full max-w-3xl">
        <dl className="glass grid grid-cols-3 divide-x divide-[color:var(--border)] rounded-3xl px-2 py-4 text-center">
          {[
            ["30", "nights, one brief each"],
            ["3 min", "to read or listen"],
            ["0", "ads, accounts or streaks"],
          ].map(([value, label]) => (
            <div key={label} className="px-2">
              <dt className="sr-only">{label}</dt>
              <dd className="font-display-tight text-3xl font-semibold sm:text-4xl">{value}</dd>
              <dd className="mt-1 text-xs leading-4 text-muted sm:text-sm">{label}</dd>
            </div>
          ))}
        </dl>
        {backdrop.length > 0 && (
          <p className="mt-3 text-center text-xs text-muted">
            In the background: Surah Al-Qadr (97:1–5), the Night of Decree.
          </p>
        )}
        {listen.length > 0 && (
          <LandingListen
            urls={listen}
            label="Surah Al-Qadr"
            reciter={RECITER.name}
            className="mx-auto mt-3 max-w-sm xl:hidden"
          />
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Story -------------------------------- */

function Story({
  id,
  eyebrow,
  icon,
  title,
  problem,
  answer,
  visual,
  verse,
  listen = [],
  action,
  reverse = false,
}: {
  /** Anchor for the navigation */
  id?: string;
  eyebrow: string;
  icon: ReactNode;
  title: ReactNode;
  problem: string;
  answer: string;
  visual: ReactNode;
  verse?: Verse;
  /** The ayah's recitation (one file per ayah); empty hides the Listen button */
  listen?: string[];
  /** Optional link straight into that part of the app */
  action?: { href: string; label: string };
  reverse?: boolean;
}) {
  return (
    <section id={id} className="story-section flex min-h-svh scroll-mt-20 items-center px-4 py-24 sm:px-6" aria-label={eyebrow}>
      <div className="reveal mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className={reverse ? "lg:order-2" : ""}>
          <div className="flex items-center gap-3">
            <IconBadge>{icon}</IconBadge>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
          </div>
          <h2 className="font-display-tight mt-6 text-[clamp(2.4rem,5vw,4rem)] font-semibold text-balance">{title}</h2>
          <p className="mt-5 max-w-lg leading-7 text-muted text-pretty">{problem}</p>
          <p className="mt-4 max-w-lg text-lg leading-8 text-pretty">
            <span className="font-semibold text-accent">Our answer: </span>
            {answer}
          </p>
          <div className="mt-8">{visual}</div>
          {action && (
            <Button href={action.href} variant="neu" className="mt-6 rounded-full">
              {action.label}
              <ArrowRightIcon size={16} weight="bold" aria-hidden />
            </Button>
          )}
        </div>
        <div className={reverse ? "lg:order-1" : ""}>
          {verse ? <AyahBlock verse={verse} showActions={false} /> : <VerseUnavailable />}
          {verse && (
            <LandingListen urls={listen} label={`Quran ${verse.key}`} reciter={RECITER.name} className="mt-4 max-w-sm" />
          )}
        </div>
      </div>
    </section>
  );
}

function VerseUnavailable() {
  return (
    <p className="neu-inset px-5 py-6 text-sm text-muted">
      This ayah could not be loaded right now. We never show Quran text we could not fetch from the source.
    </p>
  );
}

/* --------------------------- Small UI previews --------------------------- */

/** Every preview opens the part of the app it shows. The preview itself is a picture; the link carries the name. */
function MockLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="group block w-fit max-w-full rounded-[1.75rem] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-reduce:transition-none"
    >
      {children}
    </Link>
  );
}

function TonightMock() {
  return (
    <ul className="neu-raised max-w-md space-y-2.5 p-4" aria-label="What a nightly brief contains">
      {[
        { Icon: BookOpenTextIcon, t: "Three themes", s: "In plain language" },
        { Icon: SealCheckIcon, t: "Key ayat", s: "Arabic, translation, source" },
        { Icon: WaveformIcon, t: "Listen for", s: "Names and stories in the recitation" },
      ].map(({ Icon, t, s }) => (
        <li key={t} className="neu-inset flex items-center gap-3 px-3.5 py-3">
          <Icon size={20} weight="light" className="shrink-0 text-accent" aria-hidden />
          <div>
            <p className="text-sm font-semibold">{t}</p>
            <p className="text-xs text-muted">{s}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function AudioMock() {
  return (
    <div className="neu-raised flex max-w-md items-center gap-4 p-4" aria-hidden="true">
      <span className="metal-gold grid h-12 w-12 shrink-0 place-items-center rounded-full">
        <HeadphonesIcon size={20} weight="regular" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Night 5 · audio brief</p>
        <div className="neu-inset mt-2 h-2 overflow-hidden rounded-full">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#e2b04a] to-[#b97f21]" />
        </div>
      </div>
      <span className="text-xs tabular-nums text-muted">3:00</span>
    </div>
  );
}

function NightsMock() {
  return (
    <div className="neu-raised max-w-md p-5" aria-hidden="true">
      <div className="grid grid-cols-10 gap-2">
        {Array.from({ length: 30 }, (_, i) => (
          <span
            key={i}
            className={
              i < 4 || i === 6
                ? "aspect-square rounded-full bg-gradient-to-br from-[#e2b04a] to-[#b97f21]"
                : "neu-inset aspect-square rounded-full"
            }
          />
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">Welcome back. Night 6 is ready in two minutes.</p>
    </div>
  );
}

/** The three tens in three colours, with the odd nights of the last ten marked */
function NightsGuideMock() {
  const tens = ["#1f9d6b", "#d9962b", "#7a4fd1"];
  return (
    <div className="neu-raised max-w-md p-5" aria-hidden="true">
      <div className="grid grid-cols-10 gap-2">
        {Array.from({ length: 30 }, (_, i) => {
          const odd = i >= 20 && (i + 1) % 2 === 1;
          return (
            <span
              key={i}
              className="relative grid aspect-square place-items-center rounded-full"
              style={{ background: tens[Math.floor(i / 10)], opacity: odd ? 1 : 0.55 }}
            >
              {odd && <StarFourIcon size={12} weight="fill" className="text-white" />}
            </span>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted">
        {["First ten", "Middle ten", "Last ten · odd nights"].map((t, i) => (
          <li key={t} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: tens[i] }} /> {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A zakat reading that works for a household with gold but no silver */
function GivingMock() {
  return (
    <div className="neu-raised max-w-md p-5" aria-hidden="true">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Gold only · 8 tola</p>
      <dl className="mt-3 grid gap-2 text-sm">
        {[
          ["Gold held", "93.3 g"],
          ["Gold nisab", "87.48 g"],
          ["Zakat due (2.5%)", "2.33 g of gold"],
        ].map(([k, v]) => (
          <div key={k} className="neu-inset flex items-center justify-between px-3 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted">Any mix of gold, silver, cash and goods, with the steps shown.</p>
    </div>
  );
}

function ItikafMock() {
  return (
    <div className="neu-raised max-w-md p-5" aria-hidden="true">
      <p className="text-sm font-semibold">Near you · Gulshan</p>
      <ul className="mt-3 grid gap-2 text-sm">
        {[
          ["Masjid Noor", "Hosting · last ten nights"],
          ["Ahmed", "Sitting · 21 to 29 Ramadan"],
          ["Masjid Rahma", "Hosting · full ten days"],
        ].map(([who, what]) => (
          <li key={who} className="neu-inset px-3 py-2">
            <span className="font-semibold">{who}</span>
            <span className="block text-xs text-muted">{what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function IftarMock() {
  return (
    <div className="neu-raised max-w-md p-5" aria-hidden="true">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Friday iftar · Masjid Noor</p>
        <span className="text-xs font-semibold text-success">14 of 20 covered</span>
      </div>
      <div className="neu-inset mt-3 h-2 overflow-hidden rounded-full">
        <div className="h-full w-[70%] rounded-full bg-gradient-to-r from-[#e2b04a] to-[#b97f21]" />
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
        {["Mains · 3", "Rice · 2", "Dates · 1", "Extra plates · 6"].map((x) => (
          <li key={x} className="neu-inset px-3 py-2 font-medium">{x}</li>
        ))}
      </ul>
    </div>
  );
}

function AskMock() {
  return (
    <div className="max-w-md space-y-3" aria-hidden="true">
      <div className="neu-raised rounded-2xl rounded-bl-md p-4 text-sm">
        Why is this surah recited on so many nights?
      </div>
      <div className="glass ml-8 rounded-2xl rounded-br-md p-4 text-sm">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
          <SealCheckIcon size={14} weight="fill" /> Aalim · volunteer teacher
        </p>
        <p className="mt-1.5 text-muted">A short, sourced answer, written by a real teacher.</p>
      </div>
    </div>
  );
}

function CareMock() {
  return (
    <ul className="grid max-w-md gap-2.5 sm:grid-cols-2">
      {["Imported, never retyped", "Checked automatically", "Reviewed by an alim", "Clearly labelled"].map((x) => (
        <li key={x} className="neu-raised-sm flex items-center gap-2 px-3.5 py-3 text-sm font-semibold">
          <CheckIcon size={16} weight="bold" className="shrink-0 text-accent" aria-hidden />
          {x}
        </li>
      ))}
    </ul>
  );
}

/** Each line opens that part of the Quran reader */
function QuranMock() {
  const press = "transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent";
  return (
    <div className="neu-raised max-w-md p-4">
      <Link
        href="/search"
        className={`neu-inset flex items-center gap-2.5 rounded-full px-4 py-3 text-sm text-muted ${press}`}
      >
        <MagnifyingGlassIcon size={18} weight="light" className="text-accent" aria-hidden />
        Search the Quran
        <span className="ml-auto text-xs">Urdu · Arabic · English</span>
      </Link>
      <ul className="mt-3 space-y-2.5">
        {[
          { Icon: TranslateIcon, t: "Translation beside every ayah", s: "Urdu and English", href: "/quran" },
          { Icon: WaveformIcon, t: "Listen word by word", s: "The words light up as it is recited", href: "/quran" },
          { Icon: BookmarkSimpleIcon, t: "Bookmarks", s: "Continue where you stopped", href: "/quran" },
        ].map(({ Icon, t, s, href }) => (
          <li key={t}>
            <Link href={href} className={`neu-inset flex items-center gap-3 px-3.5 py-3 ${press}`}>
              <Icon size={20} weight="light" className="shrink-0 text-accent" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">{t}</span>
                <span className="block text-xs text-muted">{s}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DailyMock() {
  const tools = [
    { Icon: ClockIcon, t: "Prayer times", href: "/prayer" },
    { Icon: CompassIcon, t: "Qibla", href: "/qibla" },
    { Icon: CalendarDotsIcon, t: "Calendar", href: "/calendar" },
    { Icon: HandTapIcon, t: "Tasbeeh", href: "/tasbeeh" },
    { Icon: HandsPrayingIcon, t: "Duas", href: "/duas" },
    { Icon: SparkleIcon, t: "99 Names", href: "/names" },
    { Icon: ScrollIcon, t: "Hadith", href: "/hadith" },
    { Icon: HandCoinsIcon, t: "Zakat", href: "/zakat" },
  ];
  return (
    <ul className="grid max-w-md grid-cols-4 gap-2.5" aria-label="Daily tools in the app">
      {tools.map(({ Icon, t, href }) => (
        <li key={t}>
          <Link
            href={href}
            className="neu-raised-sm neu-press flex h-full flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="metal-gold grid h-10 w-10 place-items-center rounded-xl">
              <Icon size={20} aria-hidden />
            </span>
            <span className="text-[0.7rem] font-semibold leading-tight">{t}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A small window into Noor World: its own night sky, kept the same in every theme. */
function KidsMock() {
  const stages = [
    { Icon: BookOpenTextIcon, hue: "#ffcf7a", label: "First ayat" },
    { Icon: MicrophoneStageIcon, hue: "#7fe0c8", label: "Recite with the Qari" },
    { Icon: FootprintsIcon, hue: "#9fe3a8", label: "How to pray" },
    { Icon: LockKeyIcon, hue: "#d9d6e8", label: "Opens next" },
  ];
  return (
    <div className="relative isolate max-w-md overflow-hidden rounded-[1.75rem] p-5 text-[#fff8e6] shadow-[0_24px_48px_-28px_rgba(11,16,38,0.9)] ring-1 ring-[#f5c451]/30">
      <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,#0b1026_0%,#1b1d52_50%,#3d2f72_85%,#8f5a86_100%)]" />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={28} />
      <div className="flex items-center gap-3">
        <Siraj gradientId="siraj-landing" className="kw-float w-10 shrink-0" style={{ animationDuration: "3.2s" }} />
        <div>
          <p className="font-semibold">Noor World</p>
          <p lang="ur" className="urdu-text text-sm leading-[2] text-[#f5c451]">
            نور کی دنیا
          </p>
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-2" aria-label="A few of the stages">
        {stages.map(({ Icon, hue, label }, i) => (
          <li key={label} className="flex flex-col items-center gap-1.5 text-center">
            <span
              className="grid size-12 place-items-center rounded-full text-[#2a2350] shadow-[inset_0_2px_0_rgba(255,255,255,0.55),inset_0_-3px_0_rgba(0,0,0,0.15)]"
              style={{ background: hue }}
            >
              <Icon size={22} weight="duotone" aria-hidden />
            </span>
            <span className="text-[0.68rem] font-semibold leading-tight text-white/85">
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-2xl bg-white/10 px-3 py-2 text-xs leading-5 text-white/80 ring-1 ring-white/15">
        Listen, repeat and learn: Urdu and English side by side, a guided tour, and progress that stays on your device.
      </p>
    </div>
  );
}

function FamilyMock() {
  const family = [
    { name: "Ammi", avatar: "moon", kind: "Grown-up" },
    { name: "Abbu", avatar: "book", kind: "Grown-up" },
    { name: "Sara", avatar: "star", kind: "3 of 16 stages" },
    { name: "Ali", avatar: "bird", kind: "1 of 16 stages" },
  ] as const;
  return (
    <ul className="neu-raised grid max-w-md grid-cols-2 gap-2.5 p-4 sm:grid-cols-4" aria-label="Example family profiles">
      {family.map((p) => (
        <li key={p.name} className="neu-inset flex flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center">
          <ProfileAvatar avatar={p.avatar} size="md" />
          <span className="text-sm font-semibold">{p.name}</span>
          <span className="text-[0.68rem] leading-tight text-muted">{p.kind}</span>
        </li>
      ))}
    </ul>
  );
}

/** Asaan mode: the five big buttons, in large Urdu and English */
function AsaanMock() {
  const buttons = [
    { Icon: ClockIcon, en: "Prayer times", ur: "نماز کے اوقات", href: "/asaan/namaz" },
    { Icon: SunHorizonIcon, en: "Sehri and Iftar", ur: "سحری اور افطار", href: "/asaan/roza" },
    { Icon: BookOpenTextIcon, en: "Quran", ur: "قرآن", href: "/asaan/quran" },
    { Icon: HandTapIcon, en: "Tasbeeh", ur: "تسبیح", href: "/asaan/tasbeeh" },
    { Icon: HandsPrayingIcon, en: "Duas", ur: "دعائیں", href: "/asaan/duain" },
  ];
  return (
    <ul className="neu-raised grid max-w-md gap-2.5 p-4" aria-label="Asaan mode buttons">
      {buttons.map(({ Icon, en, ur, href }) => (
        <li key={en}>
          <Link
            href={href}
            className="neu-inset flex items-center gap-4 px-4 py-3 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="metal-gold grid size-12 shrink-0 place-items-center rounded-2xl">
              <Icon size={26} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
              <span className="text-lg font-semibold sm:text-xl">{en}</span>
              <span lang="ur" className="urdu-text text-lg sm:ms-auto sm:text-xl">
                {ur}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Family khatam: the same ring the app shows, with example names */
function KhatamMock() {
  const names = ["Ammi", "Abbu", "Sara", "Ali", "Nani", "Hamza"];
  const juz = Array.from({ length: 24 }, (_, i) => ({
    juz: i + 1,
    first_name: names[i % names.length],
    status: i < 18 ? ("read" as const) : ("taken" as const),
  }));
  return (
    <div className="neu-raised grid max-w-md items-center gap-4 p-5 sm:grid-cols-[auto_1fr]" aria-hidden="true">
      <KhatamRing juz={juz} mine={new Set([19])} size={150} />
      <ul className="grid gap-2 text-sm">
        {[
          ["Juz 18", "Read by Hamza"],
          ["Juz 19", "Sara is reading"],
          ["Juz 25", "Free · take it"],
        ].map(([n, who]) => (
          <li key={n} className="neu-inset px-3 py-2">
            <span className="font-semibold">{n}</span>
            <span className="block text-xs text-muted">{who}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Good deeds chart: a day of stickers in Noor World's night sky */
function NekiyanMock() {
  const stickers = [
    { Icon: MoonStarsIcon, hue: "#c9a7ff", on: true },
    { Icon: MosqueIcon, hue: "#7fd3ff", on: true },
    { Icon: BookOpenTextIcon, hue: "#ffd86b", on: true },
    { Icon: MedalIcon, hue: "#5fd3a0", on: false },
    { Icon: ForkKnifeIcon, hue: "#ff9e7a", on: true },
    { Icon: HandCoinsIcon, hue: "#f39bb0", on: false },
    { Icon: HandsPrayingIcon, hue: "#9fe3a8", on: true },
    { Icon: HeartIcon, hue: "#ffcf7a", on: true },
  ];
  return (
    <div
      className="relative isolate max-w-md overflow-hidden rounded-[1.75rem] p-5 text-[#fff8e6] shadow-[0_24px_48px_-28px_rgba(11,16,38,0.9)] ring-1 ring-[#f5c451]/30"
      aria-hidden="true"
    >
      <span className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,#0b1026_0%,#1b1d52_55%,#3d2f72_100%)]" />
      <Stars className="pointer-events-none absolute inset-0 -z-10" count={22} />
      <div className="flex items-center justify-between">
        <p className="font-semibold">Sara · Day 12 of Ramadan</p>
        <span className="text-xs font-semibold text-[#f5c451]">6 of 8</span>
      </div>
      <ul className="mt-4 grid grid-cols-4 gap-2.5">
        {stickers.map(({ Icon, hue, on }, i) => (
          <li
            key={i}
            className="grid aspect-square place-items-center rounded-2xl"
            style={
              on
                ? { background: hue, color: "#2a2350", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.55), inset 0 -3px 0 rgba(0,0,0,0.15)" }
                : { background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.45)" }
            }
          >
            <Icon size={26} weight={on ? "duotone" : "regular"} />
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1">
        {Array.from({ length: 30 }, (_, i) => (
          <span key={i} className={`aspect-square rounded-[3px] ${i < 11 ? "bg-[#f5c451]" : "bg-white/15"}`} />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Final call ------------------------------ */

function FinalCall({ verse, listen }: { verse?: Verse; listen: string[] }) {
  return (
    <section className="story-section flex min-h-svh items-center px-4 py-24 sm:px-6" aria-labelledby="final-title">
      <div className="reveal mx-auto w-full max-w-3xl text-center">
        {verse && <AyahBlock verse={verse} variant="glass" align="center" showActions={false} />}
        {verse && (
          <LandingListen
            urls={listen}
            label={`Quran ${verse.key}`}
            reciter={RECITER.name}
            className="mx-auto mt-4 max-w-sm text-left"
          />
        )}
        <h2 id="final-title" className="font-display-tight mt-12 text-[clamp(2.4rem,5vw,4rem)] font-semibold text-balance">
          Make this Ramadan the one you understood.
        </h2>
        <p className="mt-4 leading-7 text-muted">
          Ramadan 2027 is expected to begin around 8 February. Set your pace now and preview any night.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button href="/dashboard" variant="gold" size="lg" className="rounded-full">
            Open the app
            <ArrowRightIcon size={18} weight="bold" aria-hidden />
          </Button>
          <Button href="/kids" variant="neu" size="lg" className="rounded-full">
            <LampIcon size={18} weight="duotone" aria-hidden />
            Noor World for kids
          </Button>
          <Button href="/iftar" variant="neu" size="lg" className="rounded-full">
            Start an iftar
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- Footer -------------------------------- */

function SiteFooter() {
  return (
    <footer className="px-4 pb-10 sm:px-6">
      <div className="gold-rule mx-auto max-w-6xl" aria-hidden />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 pt-8 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
            Built for the Ramadan Global Buildathon 2026 by team MindForge. Quran text and translations from Quran
            Foundation and Quran.com.
          </p>
          <nav aria-label="About and policies" className="mt-3">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
              <li>
                <Link href="/about" className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
                  About and credits
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
                  Terms
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <ThemeSwitcher />
      </div>
    </footer>
  );
}

/* Mobile: app-style sticky call to action */
function MobileCta() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      <div className="glass flex items-center gap-3 rounded-full p-2 pl-5">
        <p className="flex-1 text-sm font-semibold">Tonight&apos;s brief is ready</p>
        <Button href="/dashboard" variant="gold" className="rounded-full">
          Open
          <ArrowRightIcon size={16} weight="bold" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
