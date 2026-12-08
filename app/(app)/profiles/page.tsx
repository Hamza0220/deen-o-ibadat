import { PageTransition } from "@/components/app/PageTransition";
import { ProfilesManager } from "@/components/profiles/ProfilesManager";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Family profiles" };

/** Grown-ups and children who share this device. Everything stays in this browser. */
export default function ProfilesPage() {
  return (
    <PageTransition>
      <PageHeader
        eyebrow="Family · گھر والے"
        title="Who's using Deen o Ibadat?"
        subtitle="Give each person in the family a profile. Children get their own Noor World journey, so everyone keeps their own progress."
      />
      <ProfilesManager />
    </PageTransition>
  );
}
