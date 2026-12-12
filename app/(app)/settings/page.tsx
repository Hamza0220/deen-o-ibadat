import Link from "next/link";
import { InstallApp } from "@/components/app/InstallApp";
import { AsaanStartSwitch } from "@/components/asaan/AsaanStartSwitch";
import { PageTransition } from "@/components/app/PageTransition";
import { MushafLinesToggle } from "@/components/quran/MushafLinesToggle";
import { TranslationToggle } from "@/components/tonight/TranslationToggle";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextSizeSwitcher } from "@/components/ui/TextSizeSwitcher";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { BackupDeviceData } from "@/components/settings/BackupDeviceData";
import { ClearDeviceData } from "@/components/settings/ClearDeviceData";
import { HijriOffsetControl } from "@/components/calendar/HijriOffsetControl";

export const metadata = { title: "Settings" };

const LEGAL_LINKS = [
  ["/about", "About and credits"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Use"],
] as const;

/** Device-only preferences. Nothing here is sent to a server. */
export default function SettingsPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Settings"
        title="Make it comfortable"
        subtitle="These choices are saved on this device only."
      />
      <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <section aria-labelledby="theme-title" className="neu-raised p-6">
          <h2 id="theme-title" className="font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-muted">Sepia is gentle on the eyes if dark mode feels harsh.</p>
          <ThemeSwitcher className="mt-4" />
        </section>
        <section aria-labelledby="size-title" className="neu-raised p-6">
          <h2 id="size-title" className="font-semibold">Text size</h2>
          <p className="mt-1 text-sm text-muted">Applies to the whole app, including Quran text.</p>
          <TextSizeSwitcher className="mt-4" />
        </section>
        <section id="asaan" aria-labelledby="asaan-title" className="neu-raised scroll-mt-24 p-6">
          <h2 id="asaan-title" className="font-semibold">
            Asaan mode{" "}
            <span lang="ur" className="urdu-text font-normal text-muted">
              آسان موڈ
            </span>
          </h2>
          <div className="mt-2">
            <AsaanStartSwitch />
          </div>
        </section>
        <section aria-labelledby="translation-title" className="neu-raised p-6">
          <h2 id="translation-title" className="font-semibold">Translation</h2>
          <p className="mt-1 text-sm text-muted">
            Shown under the Arabic everywhere: ayat, the mushaf pages, tafsir and the daily hadith. Urdu by default.
          </p>
          <TranslationToggle className="mt-4 self-start" />
        </section>
        <section aria-labelledby="mushaf-title" className="neu-raised p-6">
          <h2 id="mushaf-title" className="font-semibold">Mushaf</h2>
          <p className="mt-1 text-sm text-muted">Thin lines under each line of the page, like a printed IndoPak mushaf.</p>
          <MushafLinesToggle className="mt-4" />
        </section>
        <section aria-labelledby="hijri-title" className="neu-raised p-6">
          <h2 id="hijri-title" className="font-semibold">Islamic dates</h2>
          <p className="mt-1 text-sm text-muted">
            Dates are calculated. If your local moon sighting started the month a day later or earlier, match it here.
          </p>
          <HijriOffsetControl className="mt-4" />
        </section>
        <section aria-label="Install the app" className="neu-raised p-6">
          <InstallApp />
        </section>
        <section id="clear-data" aria-labelledby="clear-title" className="neu-raised scroll-mt-24 p-6">
          <h2 id="clear-title" className="font-semibold">Your data on this device</h2>
          <p className="mt-1 text-sm text-muted">
            Settings, bookmarks, tasbeeh, khatam, fasts, family profiles and Noor World progress stay only in this
            browser. Download a private backup file to keep them safe, restore an earlier backup, or clear everything.
          </p>
          <BackupDeviceData />
          <ClearDeviceData />
        </section>
        <section aria-labelledby="legal-title" className="neu-raised p-6">
          <h2 id="legal-title" className="font-semibold">About and policies</h2>
          <p className="mt-1 text-sm text-muted">Who made this app, where its content comes from, and how we treat your data.</p>
          <ul className="mt-4 grid gap-2 text-sm font-semibold">
            {LEGAL_LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-accent underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageTransition>
  );
}
