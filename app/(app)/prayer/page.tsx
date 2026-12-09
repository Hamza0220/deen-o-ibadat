import { PageTransition } from "@/components/app/PageTransition";
import { AdhanSettingsCard } from "@/components/prayer/AdhanAlerts";
import { PrayerTimes } from "@/components/prayer/PrayerTimes";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Prayer times" };

/** Today's prayer times, Sehri and Iftar, calculated on the device for the reader's city. */
export default function PrayerPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Prayer times"
        title="Namaz, Sehri and Iftar"
        subtitle="Calculated on your device for your city. Choose your city or use your location."
      />
      <PrayerTimes />
      <AdhanSettingsCard className="mt-8" />
    </PageTransition>
  );
}
