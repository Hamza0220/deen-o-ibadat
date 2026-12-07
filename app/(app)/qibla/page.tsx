import { PageTransition } from "@/components/app/PageTransition";
import { QiblaCompass } from "@/components/prayer/QiblaCompass";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Qibla direction" };

/** Direction of the Kaaba from the reader's city or location, with the phone compass where available. */
export default function QiblaPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Qibla"
        title="Find the Qibla"
        subtitle="Direction of the Kaaba from your city, calculated on your device."
      />
      <QiblaCompass />
    </PageTransition>
  );
}
