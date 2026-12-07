import { PageTransition } from "@/components/app/PageTransition";
import { IslamicCalendar } from "@/components/calendar/IslamicCalendar";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Islamic calendar" };

/** Hijri calendar with both Eids. Dates are worked out in the browser, so the page itself is static. */
export default function CalendarPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Islamic calendar · اسلامی کیلنڈر"
        title="Hijri dates and Eid"
        subtitle="Today's Islamic date, how many days until Eid ul Fitr and Eid ul Adha, and every month of the Hijri year."
      />
      <IslamicCalendar />
    </PageTransition>
  );
}
