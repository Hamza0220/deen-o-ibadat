import { PageTransition } from "@/components/app/PageTransition";
import { TonightRedirect } from "@/components/tonight/TonightRedirect";

export const metadata = { title: "Tonight" };

/** Opens tonight's night (from the Taraweeh start date on this device, or a preview of night 1). */
export default function TonightPage() {
  return (
    <PageTransition>
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Tonight</p>
        <h1 className="font-display-tight mt-2 text-4xl font-semibold sm:text-5xl">Opening tonight&apos;s brief…</h1>
      </header>
      <TonightRedirect />
    </PageTransition>
  );
}
