import { PageTransition } from "@/components/app/PageTransition";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextSizeSwitcher } from "@/components/ui/TextSizeSwitcher";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

export const metadata = { title: "Settings" };

/** Device-only preferences. Nothing here is sent to a server. */
export default function SettingsPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Settings"
        title="Make it comfortable"
        subtitle="These choices are saved on this device only."
      />
      <div className="grid max-w-2xl gap-6">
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
      </div>
    </PageTransition>
  );
}
