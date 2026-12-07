import { PageTransition } from "@/components/app/PageTransition";
import { QuranSearch } from "@/components/quran/QuranSearch";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Search the Quran" };

/** Find an ayah by a word in Urdu, Arabic or English, or by its number. */
export default function SearchPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Search"
        title="Search the Quran"
        subtitle="Type a word in Urdu, Arabic or English, or an ayah number like 2:255."
      />
      <QuranSearch />
      <p className="mt-8 text-xs text-muted">
        Arabic text and translations (Urdu: Fatah Muhammad Jalandhari, English: Saheeh International) from Quran
        Foundation.
      </p>
    </PageTransition>
  );
}
