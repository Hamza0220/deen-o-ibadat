import { PageTransition } from "@/components/app/PageTransition";
import { TasbeehCounter } from "@/components/tasbeeh/TasbeehCounter";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Tasbeeh" };

/** A digital tasbeeh: tap to count, with a target and a gentle vibration. */
export default function TasbeehPage() {
  return (
    <PageTransition>
      <PageHeader eyebrow="Tasbeeh" title="Count your dhikr" subtitle="Tap the circle. It vibrates when you reach the target." />
      <TasbeehCounter />
    </PageTransition>
  );
}
