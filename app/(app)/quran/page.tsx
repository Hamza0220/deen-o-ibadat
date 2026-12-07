import { BookOpenTextIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Quran" };

/** Placeholder until the Quran reader with mushaf layouts is built (step 2 of the plan). */
export default function QuranPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Quran"
        title="Read the Quran"
        subtitle="Choose the mushaf you read from: 16-line, 15-line, 13-line or Madani."
      />
      <EmptyState
        icon={<BookOpenTextIcon size={28} weight="light" />}
        title="Being built next"
        message="The reader with every mushaf layout is the next part we are building."
        action={<Button href="/dashboard" variant="neu">Back to Home</Button>}
      />
    </PageTransition>
  );
}
