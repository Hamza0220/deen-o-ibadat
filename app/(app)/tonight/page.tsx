import { MoonStarsIcon } from "@phosphor-icons/react/ssr";
import { PageTransition } from "@/components/app/PageTransition";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Tonight" };

/** Placeholder until the Tonight brief is built (step 3 of the plan). */
export default function TonightPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Tonight"
        title="Tonight's brief"
        subtitle="Understand tonight's Taraweeh recitation in about three minutes, before you pray."
      />
      <EmptyState
        icon={<MoonStarsIcon size={28} weight="light" />}
        title="Being built next"
        message="Nightly briefs with real ayat, translation and recitation audio are the next part we are building."
        action={<Button href="/dashboard" variant="neu">Back to Home</Button>}
      />
    </PageTransition>
  );
}
