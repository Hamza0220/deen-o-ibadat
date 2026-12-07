import { PageTransition } from "@/components/app/PageTransition";
import { RamadanTracker } from "@/components/tracker/RamadanTracker";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Khatam and fasts" };

/** Personal Ramadan progress: juz read towards a khatam, and fasts kept or to make up. */
export default function TrackerPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Tracker"
        title="Khatam and fasts"
        subtitle="Mark each juz you finish and each fast you keep. Private: saved on this device only."
      />
      <RamadanTracker />
    </PageTransition>
  );
}
