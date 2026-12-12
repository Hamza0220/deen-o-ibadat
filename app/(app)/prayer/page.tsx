import { PageTransition } from "@/components/app/PageTransition";
import { AdhanSettingsCard } from "@/components/prayer/AdhanAlerts";
import { PrayerTimes } from "@/components/prayer/PrayerTimes";
import { RamadanTimetable } from "@/components/prayer/RamadanTimetable";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Prayer times" };

/** Today's prayer times, 30-day Ramadan timetable, and alerts calculated on the device for the reader's city. */
export default function PrayerPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Prayer times"
        title="Namaz, Sehri and Iftar"
        subtitle="Calculated on your device for your city. Choose your city or use your location."
      />
      <PrayerTimes />
      <RamadanTimetable className="mt-8" />
      <AdhanSettingsCard className="mt-8" />
    </PageTransition>
  );
}
