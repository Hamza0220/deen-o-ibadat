import Link from "next/link";
import { PageTransition } from "@/components/app/PageTransition";
import { NewKhatam } from "@/components/khatam/NewKhatam";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Start a family khatam" };

export default function NewKhatamPage() {
  return (
    <PageTransition>
      <Link href="/khatam" className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4">
        ← Family khatam
      </Link>
      <PageHeader
        eyebrow="Family khatam · مل کر ختم"
        title="Start a khatam"
        subtitle="Give it a name. You will get a link to share with your family."
      />
      <div className="max-w-2xl">
        <NewKhatam />
      </div>
    </PageTransition>
  );
}
